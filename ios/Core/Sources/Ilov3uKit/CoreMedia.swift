import Foundation
import ImageIO

/// Sealed files (ENCRYPTION.md section 3, "Media"; phase 4b) over CoreHost: each file is sealed on
/// the phone with its own key (the core's streaming `sealFile`, constant memory), uploaded through a
/// short signed link (`POST /api/media`, then a PUT of the sealed bytes), and named by a `media`
/// item whose sealed body carries the file's reference: its key, hash and sizes. The server keeps
/// ciphertext at `spaces/<space id>/<object id>` and never sees a key.
///
/// A photo travels as two files: the full picture and a small thumbnail sealed on its own, so the
/// widgets and notification extensions only ever download and decode the thumbnail.
///
/// A chat message carries its own files (phase 5a): an album's photos and videos, a voice note, a
/// sticker, each with its `part` (its place in the message) and role, uploaded first with
/// `uploadMedia` (outside the core's queue) and named by the message item when it's sent.
///
/// Keys stay native: `pageMedia` gives the page an item's files without their references.
public struct MediaFile: Equatable {
    /// The stored object's id (22 characters).
    public let object: String
    /// The reference as JSON ({key, hash, size, sealed_size}): native code only.
    public let reference: String
    /// "full" or "thumb".
    public let role: String
    /// Its place in a message that carries several (an album's photo, phase 5a); 0 otherwise.
    public let part: Int
    public let mime: String
    public let width: Int?
    public let height: Int?
    public let duration: Double?
    /// The plain size, from the reference.
    public let size: UInt64
}

public enum MediaError: Error, Equatable {
    case noFile
    case tooBig
    case server(Int)
    case noLink
}

extension CoreHost {
    /// The largest file a person sends (the server takes sealed objects up to 256 MiB).
    public static let mediaMaxBytes: UInt64 = 200 * 1024 * 1024
    /// A thumbnail's longest edge, in pixels.
    public static let thumbnailEdge = 360

    /// An item's files, read from its media JSON (none for an item without any).
    public static func mediaFiles(_ media: String?) -> [MediaFile] {
        guard let data = media?.data(using: .utf8),
              let root = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let files = root["files"] as? [[String: Any]] else { return [] }
        return files.compactMap { f in
            guard let object = f["object"] as? String, let ref = f["ref"] as? [String: Any],
                  let refData = try? JSONSerialization.data(withJSONObject: ref) else { return nil }
            return MediaFile(object: object, reference: String(decoding: refData, as: UTF8.self), role: f["role"] as? String ?? "full",
                             part: max(0, f["part"] as? Int ?? 0), mime: f["mime"] as? String ?? "application/octet-stream", width: f["width"] as? Int, height: f["height"] as? Int,
                             duration: f["duration"] as? Double, size: (ref["size"] as? NSNumber)?.uint64Value ?? 0)
        }
    }

    /// What the page may know of an item's files: everything but the references (no key leaves
    /// native code).
    public static func pageMedia(_ media: String?) -> [[String: Any]] {
        mediaFiles(media).map { f in
            var out: [String: Any] = ["object": f.object, "role": f.role, "part": f.part, "mime": f.mime, "size": f.size]
            if let w = f.width { out["width"] = w }
            if let h = f.height { out["height"] = h }
            if let d = f.duration { out["duration"] = d }
            return out
        }
    }

    /// Seals `plain` and uploads it; returns the entry for the item's media (`files[]`), which
    /// carries the reference. `extras` adds role, mime and dimensions. The sealed copy is removed.
    public func uploadMedia(_ plain: URL, extras: [String: Any], timeout: TimeInterval = 600) throws -> [String: Any] {
        let fm = FileManager.default
        guard let size = (try? fm.attributesOfItem(atPath: plain.path)[.size] as? NSNumber)?.uint64Value else { throw MediaError.noFile }
        if size > CoreHost.mediaMaxBytes { throw MediaError.tooBig }
        let sealed = fm.temporaryDirectory.appendingPathComponent("seal-\(UUID().uuidString)")
        defer { try? fm.removeItem(at: sealed) }
        let reference = try sealFile(input: plain.path, output: sealed.path)
        let sealedSize = (try fm.attributesOfItem(atPath: sealed.path)[.size] as? NSNumber)?.intValue ?? 0
        let device = try core.status().deviceId
        let (status, body) = perform(CoreRequest(id: 0, method: "POST", path: "/media", body: #"{"size":\#(sealedSize)}"#), device: device)
        guard status == 200, let answer = try? JSONSerialization.jsonObject(with: body) as? [String: Any],
              let object = answer["id"] as? String, let upload = answer["upload"] as? [String: Any],
              let link = (upload["url"] as? String).flatMap(URL.init(string:)) else { throw MediaError.server(Int(status)) }
        var request = URLRequest(url: link, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: timeout)
        request.httpMethod = upload["method"] as? String ?? "PUT"
        for (name, value) in upload["headers"] as? [String: String] ?? [:] { request.setValue(value, forHTTPHeaderField: name) }
        let done = DispatchSemaphore(value: 0)
        var put = 0
        URLSession.shared.uploadTask(with: request, fromFile: sealed) { _, response, _ in
            put = (response as? HTTPURLResponse)?.statusCode ?? 0
            done.signal()
        }.resume()
        done.wait()
        guard (200..<300).contains(put) else {
            // Take the row back (nothing was stored); a failure here is swept within a day.
            _ = perform(CoreRequest(id: 0, method: "DELETE", path: "/media/\(object)", body: nil), device: device)
            throw MediaError.server(put)
        }
        var entry = extras
        entry["object"] = object
        entry["ref"] = try JSONSerialization.jsonObject(with: Data(reference.utf8))
        return entry
    }

    // MARK: one step at a time, for sends that outlive the app (the app's SendJobs.swift)

    /// A file, sealed to `output` with a key of its own: its reference (key, hash, sizes) and the sealed size.
    public static func seal(_ plain: URL, to output: URL) throws -> (reference: String, bytes: Int64) {
        let fm = FileManager.default
        guard let size = (try? fm.attributesOfItem(atPath: plain.path)[.size] as? NSNumber)?.uint64Value else { throw MediaError.noFile }
        if size > mediaMaxBytes { throw MediaError.tooBig }
        try? fm.removeItem(at: output)
        let reference = try sealFile(input: plain.path, output: output.path)
        guard let sealed = (try? fm.attributesOfItem(atPath: output.path)[.size] as? NSNumber)?.int64Value, sealed > 0 else { throw MediaError.noFile }
        return (reference, sealed)
    }

    /// Where a sealed file of `bytes` may go: the server's name for it and a link to put it there. Needs the session.
    public func askForLink(bytes: Int64) throws -> (object: String, link: SendParcel.Link) {
        let device = try core.status().deviceId
        let (status, body) = perform(CoreRequest(id: 0, method: "POST", path: "/media", body: #"{"size":\#(bytes)}"#), device: device)
        guard status == 200 else { throw MediaError.server(Int(status)) }
        guard let answer = try? JSONSerialization.jsonObject(with: body) as? [String: Any],
              let object = answer["id"] as? String, let upload = answer["upload"] as? [String: Any],
              let url = upload["url"] as? String, URL(string: url) != nil else { throw MediaError.noLink }
        let link = SendParcel.Link(url: url, method: upload["method"] as? String ?? "PUT", headers: upload["headers"] as? [String: String] ?? [:], at: Date().timeIntervalSince1970)
        return (object, link)
    }

    /// The items of one kind this very phone wrote since `since` (seconds), as SendRules asks for them.
    public func writtenHere(since: Int64, kind: String = "chat") throws -> [SendRules.Written] {
        let device = try core.status().deviceId
        return try core.itemsWhere(kinds: [], since: since, limit: nil, before: nil).filter { $0.mine && $0.authorDevice == device && ($0.kind ?? "chat") == kind }.map { item in
            let body = item.body.flatMap { try? JSONSerialization.jsonObject(with: Data($0.utf8)) as? [String: Any] }
            return SendRules.Written(id: item.id, place: Int64(clamping: item.place), clientId: body?["clientId"] as? String, state: item.state)
        }
    }

    /// The newest place in this phone's store, -1 in an empty one.
    public func newestPlace() throws -> Int64 {
        try core.itemsWhere(kinds: [], since: nil, limit: 1, before: nil).last.map { Int64(clamping: $0.place) } ?? -1
    }

    /// Seals and uploads each file, then sends the `media` item that names them (its body: caption
    /// and the like). Returns the item's id once its requests went. (The app splits the two: the
    /// uploads off the core's queue, then `sendUploaded` on it; phase 5a.)
    @discardableResult
    public func sendMedia(kind: String = "media", body: [String: Any], files: [(URL, [String: Any])], visibleAt: Int64? = nil, viewOnce: Bool = false) throws -> String {
        let entries = try files.map { try uploadMedia($0.0, extras: $0.1) }
        return try sendUploaded(kind: kind, body: body, entries: entries, visibleAt: visibleAt, viewOnce: viewOnce)
    }

    /// Sends an item naming files already sealed and uploaded (`uploadMedia`'s entries, in order).
    @discardableResult
    public func sendUploaded(kind: String, body: [String: Any], entries: [[String: Any]], visibleAt: Int64? = nil, viewOnce: Bool = false) throws -> String {
        let media = entries.isEmpty ? nil : String(decoding: try JSONSerialization.data(withJSONObject: ["files": entries]), as: UTF8.self)
        let json = String(decoding: try JSONSerialization.data(withJSONObject: body), as: UTF8.self)
        let id = try core.send(kind: kind, json: json, media: media, visibleAt: visibleAt, viewOnce: viewOnce)
        try drive()
        return id
    }

    /// Takes back uploads no item will name (a send that failed or was cancelled): the server drops
    /// the objects now (a failure here is swept within a day).
    public func discardUploads(_ entries: [[String: Any]]) {
        let device = try? core.status().deviceId
        for entry in entries {
            guard let object = entry["object"] as? String, object.range(of: "^[A-Za-z0-9_-]{22}$", options: .regularExpression) != nil else { continue }
            _ = perform(CoreRequest(id: 0, method: "DELETE", path: "/media/\(object)", body: nil), device: device)
        }
    }

    /// Downloads one object (a five-minute link from `GET /api/media/:id`) and opens it into
    /// `output`, checking its size, padding and hash. Nothing is left at `output` on failure.
    public func downloadMedia(_ file: MediaFile, to output: URL, timeout: TimeInterval = 120, progress: ((Double) -> Void)? = nil) throws {
        let fm = FileManager.default
        let sealed = fm.temporaryDirectory.appendingPathComponent("open-\(UUID().uuidString)")
        defer { try? fm.removeItem(at: sealed) }
        try downloadSealed(file, to: sealed, timeout: timeout, progress: progress)
        try? fm.removeItem(at: output)
        try openFile(mediaRef: file.reference, input: sealed.path, output: output.path)
    }

    /// Downloads one object as it's stored, still sealed, to `output` (request 491: the love note's
    /// widget picture is kept sealed on the phone and opened only to be shown). Its size is checked
    /// when it's opened (`openFile` with the item's reference). Nothing is left at `output` on failure.
    public func downloadSealed(_ file: MediaFile, to output: URL, timeout: TimeInterval = 120, progress: ((Double) -> Void)? = nil) throws {
        let fm = FileManager.default
        let device = try core.status().deviceId
        let (status, body) = perform(CoreRequest(id: 0, method: "GET", path: "/media/\(file.object)", body: nil), device: device, timeout: min(timeout, 20))
        guard status == 200, let answer = try? JSONSerialization.jsonObject(with: body) as? [String: Any],
              let link = (answer["url"] as? String).flatMap(URL.init(string:)) else {
            throw status == 200 ? MediaError.noLink : MediaError.server(Int(status))
        }
        let done = DispatchSemaphore(value: 0)
        var fetched = false
        var code = 0
        try? fm.removeItem(at: output)
        let task = URLSession.shared.downloadTask(with: URLRequest(url: link, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: timeout)) { url, response, _ in
            code = (response as? HTTPURLResponse)?.statusCode ?? 0
            if let url, (200..<300).contains(code) {
                fetched = (try? fm.moveItem(at: url, to: output)) != nil
            }
            done.signal()
        }
        let watching = progress.map { told in task.progress.observe(\.fractionCompleted) { now, _ in told(min(1, max(0, now.fractionCompleted))) } }
        task.resume()
        done.wait()
        watching?.invalidate()
        guard fetched else { throw MediaError.server(code) }
    }

    /// The largest thumbnail a notification takes (a thumbnail is a few tens of KB; this bounds a
    /// malformed reference, so an extension never downloads a full picture).
    public static let pushThumbnailMaxBytes: UInt64 = 1024 * 1024

    /// A chat photo's notification picture (phase 5a): the opened item's first thumbnail only,
    /// downloaded and opened into a temporary `.jpg` for a notification attachment. Never the full
    /// picture, and nothing of a photo to see once: nil then, or when the item has no thumbnail,
    /// it's too big, or the download fails.
    public func pushThumbnail(itemId: String, timeout: TimeInterval = 8) -> URL? {
        guard let item = try? core.openItem(id: itemId), item.state == "open", !item.viewOnce,
              let thumb = CoreHost.mediaFiles(item.media).filter({ $0.role == "thumb" }).min(by: { $0.part < $1.part }),
              thumb.size > 0, thumb.size <= CoreHost.pushThumbnailMaxBytes else { return nil }
        let output = FileManager.default.temporaryDirectory.appendingPathComponent("push-thumb-\(UUID().uuidString).jpg")
        do {
            try downloadMedia(thumb, to: output, timeout: timeout)
            return output
        } catch {
            return nil
        }
    }

    /// A thumbnail of a picture file (JPEG, longest edge `edge`), decoded at that size only: ImageIO
    /// never holds the full picture. Nil for anything it can't read.
    public static func thumbnail(of picture: URL, edge: Int = thumbnailEdge, to output: URL) -> (width: Int, height: Int)? {
        guard let source = CGImageSourceCreateWithURL(picture as CFURL, [kCGImageSourceShouldCache: false] as CFDictionary) else { return nil }
        let options: [CFString: Any] = [
            kCGImageSourceCreateThumbnailFromImageAlways: true,
            kCGImageSourceCreateThumbnailWithTransform: true,
            kCGImageSourceShouldCacheImmediately: false,
            kCGImageSourceThumbnailMaxPixelSize: edge,
        ]
        guard let image = CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary),
              let dest = CGImageDestinationCreateWithURL(output as CFURL, "public.jpeg" as CFString, 1, nil) else { return nil }
        CGImageDestinationAddImage(dest, image, [kCGImageDestinationLossyCompressionQuality: 0.78] as CFDictionary)
        guard CGImageDestinationFinalize(dest) else { return nil }
        return (image.width, image.height)
    }

    /// A picture's pixel size without decoding it.
    public static func pictureSize(_ picture: URL) -> (width: Int, height: Int)? {
        guard let source = CGImageSourceCreateWithURL(picture as CFURL, [kCGImageSourceShouldCache: false] as CFDictionary),
              let props = CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [CFString: Any],
              let w = props[kCGImagePropertyPixelWidth] as? Int, let h = props[kCGImagePropertyPixelHeight] as? Int else { return nil }
        let orientation = props[kCGImagePropertyOrientation] as? Int ?? 1
        return orientation >= 5 ? (h, w) : (w, h)
    }
}
