import AVFoundation
import Foundation
import Ilov3uKit
import UIKit
import WebKit

/// The page's sealed files (phase 4b): `ilov3u-media://item/<item id>/<role>[/<part>]` (role
/// "full" or "thumb"; part, a chat message's file by its place in it, phase 5a) in an <img>,
/// <video>, <audio> or fetch(). The page only ever holds that address
/// (src/lib/media.js maps `media:<item id>` to it); this handler finds the item's file in the core,
/// downloads its sealed bytes through a five-minute link, opens them with the key the item carries,
/// and serves them, with ranges for video. Keys never reach the page.
///
/// Opened copies are kept in Caches/Media (complete file protection: unreadable while the phone is
/// locked; never backed up), at most `cacheBytes`, oldest first out. A view-once file is opened
/// into a temporary file, served, and removed at once.
final class MediaScheme: NSObject, WKURLSchemeHandler {
    static let scheme = "ilov3u-media"
    /// The app's own page: the only origin that may read these with fetch().
    static let pageOrigin = "capacitor://localhost"
    static let cacheBytes: UInt64 = 300 * 1024 * 1024
    private static let chunk = 512 * 1024

    private let work = DispatchQueue(label: "love.ilov3u.media", qos: .userInitiated, attributes: .concurrent)
    /// The requests on their way. WebKit starts and stops one on the main thread, and an answer to one it has stopped is a
    /// crash; so whether it's still wanted is only asked, and every answer only given, there too, in one go (`tell`).
    private final class Serving {
        let task: WKURLSchemeTask
        var stopped = false
        init(_ task: WKURLSchemeTask) { self.task = task }
    }
    /// Main thread only.
    private var serving: [ObjectIdentifier: Serving] = [:]
    /// One download per object at a time.
    private static let opening = NSLock()
    private static var inFlight: [String: DispatchGroup] = [:]

    static func cacheFolder() -> URL {
        let dir = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0].appendingPathComponent("Media", isDirectory: true)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true, attributes: [.protectionKey: FileProtectionType.complete])
        return dir
    }

    /// Removes an object's opened copy (view-once seen, or an item deleted).
    static func forget(_ object: String) {
        guard object.range(of: "^[A-Za-z0-9_-]{22}$", options: .regularExpression) != nil else { return }
        try? FileManager.default.removeItem(at: cacheFolder().appendingPathComponent(object))
    }

    /// Everything opened on this phone (signing out, deleting what's on this phone).
    static func forgetAll() {
        try? FileManager.default.removeItem(at: cacheFolder())
    }

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        let request = task.request
        let one = Serving(task)
        serving[ObjectIdentifier(task)] = one
        work.async { [self] in
            do {
                let (file, path, temporary) = try MediaScheme.open(request.url)
                defer { if temporary { try? FileManager.default.removeItem(at: path) } }
                try serve(one, request, file: file, path: path)
            } catch {
                finish(one, request, status: (error as? MediaError) == .noFile ? 404 : 502)
            }
        }
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {
        serving.removeValue(forKey: ObjectIdentifier(task))?.stopped = true
    }

    /// Gives WebKit one piece of the answer, unless it has stopped asking: then false, and nothing more is read. `last`: it's
    /// the end of it. Never called from the main thread.
    private func tell(_ one: Serving, last: Bool = false, _ say: @escaping (WKURLSchemeTask) -> Void) -> Bool {
        DispatchQueue.main.sync {
            guard !one.stopped else { return false }
            say(one.task)
            if last {
                one.stopped = true
                serving[ObjectIdentifier(one.task)] = nil
            }
            return true
        }
    }

    /// The item's file, opened: from the cache, or downloaded and opened now (a view-once file into a
    /// temporary file, `true`, for the caller to remove). Also CorePlugin.mediaSensitivity's (phase 6b).
    static func open(_ url: URL?) throws -> (MediaFile, URL, Bool) {
        guard let url, url.scheme == MediaScheme.scheme, url.host == "item" else { throw MediaError.noFile }
        let parts = url.path.split(separator: "/").map(String.init)
        guard parts.count >= 1, UUID(uuidString: parts[0]) != nil, let plugin = CorePlugin.current else { throw MediaError.noFile }
        let role = parts.count > 1 && parts[1] == "thumb" ? "thumb" : "full"
        let part = parts.count > 2 ? max(0, min(Int(parts[2]) ?? 0, 63)) : 0
        let (file, viewOnce) = try plugin.mediaFile(item: parts[0].lowercased(), role: role, part: part)
        let fm = FileManager.default
        if viewOnce {
            let temp = fm.temporaryDirectory.appendingPathComponent("once-\(UUID().uuidString)")
            try plugin.download(file, to: temp)
            return (file, temp, true)
        }
        let cached = MediaScheme.cacheFolder().appendingPathComponent(file.object)
        // One download per object: a second request for it waits for the first.
        MediaScheme.opening.lock()
        if let group = MediaScheme.inFlight[file.object] {
            MediaScheme.opening.unlock()
            group.wait()
        } else {
            let group = DispatchGroup()
            group.enter()
            MediaScheme.inFlight[file.object] = group
            MediaScheme.opening.unlock()
            defer {
                MediaScheme.opening.lock()
                MediaScheme.inFlight[file.object] = nil
                MediaScheme.opening.unlock()
                group.leave()
            }
            if !fm.fileExists(atPath: cached.path) {
                let part = cached.appendingPathExtension("part")
                try plugin.download(file, to: part)
                try? fm.removeItem(at: cached)
                try fm.moveItem(at: part, to: cached)
                try? fm.setAttributes([.protectionKey: FileProtectionType.complete], ofItemAtPath: cached.path)
                MediaScheme.trim(keeping: cached)
            }
        }
        guard fm.fileExists(atPath: cached.path) else { throw MediaError.noFile }
        try? (cached as NSURL).setResourceValue(Date(), forKey: .contentAccessDateKey)
        return (file, cached, false)
    }

    /// Keeps the cache under `cacheBytes`, least recently used out first.
    private static func trim(keeping: URL) {
        let fm = FileManager.default
        let keys: [URLResourceKey] = [.fileSizeKey, .contentAccessDateKey, .contentModificationDateKey]
        guard let files = try? fm.contentsOfDirectory(at: cacheFolder(), includingPropertiesForKeys: keys) else { return }
        var entries = files.compactMap { url -> (URL, UInt64, Date)? in
            guard let v = try? url.resourceValues(forKeys: Set(keys)) else { return nil }
            return (url, UInt64(v.fileSize ?? 0), v.contentAccessDate ?? v.contentModificationDate ?? .distantPast)
        }
        var total = entries.reduce(0) { $0 + $1.1 }
        entries.sort { $0.2 < $1.2 }
        for (url, size, _) in entries where total > cacheBytes && url != keeping {
            try? fm.removeItem(at: url)
            total -= size
        }
    }

    /// Serves the file (or the asked range) in chunks.
    private func serve(_ one: Serving, _ request: URLRequest, file: MediaFile, path: URL) throws {
        let handle = try FileHandle(forReadingFrom: path)
        defer { try? handle.close() }
        let size = UInt64((try FileManager.default.attributesOfItem(atPath: path.path)[.size] as? NSNumber)?.int64Value ?? 0)
        var start: UInt64 = 0
        var end: UInt64 = size == 0 ? 0 : size - 1
        var status = 200
        if let range = request.value(forHTTPHeaderField: "Range"), size > 0,
           let match = range.range(of: #"^bytes=(\d*)-(\d*)$"#, options: .regularExpression) {
            let spec = range[match].dropFirst(6).split(separator: "-", omittingEmptySubsequences: false)
            let a = UInt64(spec.first ?? "")
            let b = spec.count > 1 ? UInt64(spec[1]) : nil
            if let a { start = a; end = min(b ?? end, size - 1) } else if let b { start = size - min(b, size); end = size - 1 }
            guard start <= end, start < size else { return finish(one, request, status: 416) }
            status = 206
        }
        let length = size == 0 ? 0 : end - start + 1
        var headers = [
            "Content-Type": file.mime,
            "Content-Length": String(length),
            "Accept-Ranges": "bytes",
            "Cache-Control": "no-store",
            "Access-Control-Allow-Origin": MediaScheme.pageOrigin,
        ]
        if status == 206 { headers["Content-Range"] = "bytes \(start)-\(end)/\(size)" }
        guard let url = request.url,
              let response = HTTPURLResponse(url: url, statusCode: status, httpVersion: "HTTP/1.1", headerFields: headers) else { throw MediaError.noFile }
        guard tell(one, { $0.didReceive(response) }) else { return }
        try? handle.seek(toOffset: start)
        var left = length
        while left > 0 {
            // (After the head there's no other status to give: a file that can't be read any more ends here, short.)
            guard let data = try? handle.read(upToCount: Int(min(UInt64(MediaScheme.chunk), left))), !data.isEmpty else { break }
            guard tell(one, { $0.didReceive(data) }) else { return }
            left -= UInt64(data.count)
        }
        if left > 0 {
            _ = tell(one, last: true) { $0.didFailWithError(URLError(.networkConnectionLost)) }
        } else {
            _ = tell(one, last: true) { $0.didFinish() }
        }
    }

    private func finish(_ one: Serving, _ request: URLRequest, status: Int) {
        guard let url = request.url,
              let response = HTTPURLResponse(url: url, statusCode: status, httpVersion: "HTTP/1.1",
                                             headerFields: ["Content-Length": "0", "Access-Control-Allow-Origin": MediaScheme.pageOrigin]) else {
            _ = tell(one, last: true) { $0.didFailWithError(URLError(.badURL)) }
            return
        }
        _ = tell(one, last: true) {
            $0.didReceive(response)
            $0.didFinish()
        }
    }

    /// A video's first frame as a small JPEG (its thumbnail), or nil.
    static func poster(of video: URL) -> (url: URL, width: Int, height: Int)? {
        let generator = AVAssetImageGenerator(asset: AVURLAsset(url: video))
        generator.appliesPreferredTrackTransform = true
        generator.maximumSize = CGSize(width: CoreHost.thumbnailEdge, height: CoreHost.thumbnailEdge)
        guard let image = try? generator.copyCGImage(at: .zero, actualTime: nil),
              let data = UIImage(cgImage: image).jpegData(compressionQuality: 0.78) else { return nil }
        let out = FileManager.default.temporaryDirectory.appendingPathComponent("poster-\(UUID().uuidString).jpg")
        guard (try? data.write(to: out, options: .completeFileProtection)) != nil else { return nil }
        return (out, image.width, image.height)
    }
}
