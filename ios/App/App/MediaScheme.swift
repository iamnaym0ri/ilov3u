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
/// `ilov3u-media://item/<id>/calm`: a film for behind a page, made small and silent (round 13; ViewerCalmFilm.swift).
/// `ilov3u-media://stage/<id>/full|thumb`: a picked file on its way (round 13; StageFiles.swift says where it lies).
///
/// Opened copies are kept in Caches/Media (complete file protection: unreadable while the phone is
/// locked; never backed up), pictures and films each with a room of their own (MediaBudget), the least recently used first
/// out. A view-once file is opened into a temporary file, served, and removed at once.
///
/// Round 13: whoever waits for a download hears how far it is (`watch`); a film is handed to the page in pieces of 2 MB, and
/// one asked for in one go only when it's small (the page would hold all of it in its memory: that's what made the app load
/// itself again). The app's films are played by its own viewer, from the opened file (ViewerFilm.swift).
final class MediaScheme: NSObject, WKURLSchemeHandler {
    static let scheme = MediaAddress.scheme
    /// Everything opened was just removed (signing out): whoever still shows some of it closes.
    static let forgotten = Notification.Name("love.ilov3u.media.forgotten")
    /// The app's own page: the only origin that may read these with fetch().
    static let pageOrigin = "capacitor://localhost"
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
    /// One download per object at a time: whoever comes second waits for the first, and hears of it too.
    private final class Fetch {
        let group = DispatchGroup()
        var fraction = 0.0
        var watchers: [(Double) -> Void] = []
        init(_ watch: ((Double) -> Void)?) {
            group.enter()
            if let watch { watchers.append(watch) }
        }
    }
    /// Over everything below.
    private static let opening = NSLock()
    private static var inFlight: [String: Fetch] = [:]
    /// The files this run of the app has opened, by address: found again without asking the core.
    private static var known: [String: (object: String, mime: String)] = [:]
    /// What's on screen in the viewer: never trimmed away under it.
    private static var inUse: [String: Int] = [:]

    override init() {
        super.init()
        // What an app that was ended in the middle left in the temporary folder.
        work.async { MediaScheme.sweep() }
    }

    /// How temporary copies are called: a view-once file while it's shown ("once-…"), one on its way to Photos or the share sheet ("out-…").
    private static let leftovers = ["once-", "out-"]
    private static func sweep() {
        let fm = FileManager.default
        for name in (try? fm.contentsOfDirectory(atPath: fm.temporaryDirectory.path)) ?? [] where leftovers.contains(where: { name.hasPrefix($0) }) {
            try? fm.removeItem(at: fm.temporaryDirectory.appendingPathComponent(name))
        }
    }

    static func cacheFolder() -> URL {
        let dir = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0].appendingPathComponent("Media", isDirectory: true)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true, attributes: [.protectionKey: FileProtectionType.complete])
        return dir
    }

    /// Removes an object's opened copy (view-once seen, or an item deleted).
    static func forget(_ object: String) {
        guard object.range(of: "^[A-Za-z0-9_-]{22}$", options: .regularExpression) != nil else { return }
        opening.withLock { known = known.filter { $0.value.object != object } }
        let path = cacheFolder().appendingPathComponent(object)
        try? FileManager.default.removeItem(at: path)
        try? FileManager.default.removeItem(at: path.appendingPathExtension("calm"))
    }

    /// Everything opened on this phone (signing out, deleting what's on this phone).
    static func forgetAll() {
        opening.withLock { known = [:] }
        try? FileManager.default.removeItem(at: cacheFolder())
        sweep()
        DispatchQueue.main.async { NotificationCenter.default.post(name: forgotten, object: nil) }
    }

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        let request = task.request
        let one = Serving(task)
        serving[ObjectIdentifier(task)] = one
        work.async { [self] in
            do {
                let found = try MediaScheme.find(request.url)
                defer { if found.temporary { try? FileManager.default.removeItem(at: found.url) } }
                try serve(one, request, mime: found.mime, path: found.url)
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

    /// One file ready to be read.
    struct Found {
        let url: URL
        let mime: String
        /// View once: whoever asked removes it.
        let temporary: Bool
        /// Its name in the cache, when it's kept there.
        let object: String?
    }

    /// Any of the page's addresses, opened. Never on the main thread: it may have to come down first; `watch` hears how far
    /// that is (0 to 1, on any thread).
    static func find(_ url: URL?, watch: ((Double) -> Void)? = nil) throws -> Found {
        if case .stage(let id, let role)? = MediaAddress(url) {
            guard let file = StageFiles.file(id, role: role) else { throw MediaError.noFile }
            return Found(url: file.url, mime: file.mime, temporary: false, object: nil)
        }
        let (file, path, temporary) = try open(url, watch: watch)
        if case .item(_, "calm", _)? = MediaAddress(url), !temporary, file.mime.hasPrefix("video/") {
            let size = (try? path.resourceValues(forKeys: [.fileSizeKey]))?.fileSize ?? 0
            if UInt64(size) > ViewerCalmFilm.most {
                let calm = path.appendingPathExtension("calm")
                try ViewerCalmFilm.make(from: path, mime: file.mime, to: calm)
                return Found(url: calm, mime: "video/mp4", temporary: false, object: nil)
            }
        }
        return Found(url: path, mime: file.mime, temporary: temporary, object: temporary ? nil : file.object)
    }

    /// The same when it's on the phone already, else nil, at once. Not on the main thread (it looks at the disk).
    static func ready(_ url: URL?) -> Found? {
        guard let address = MediaAddress(url) else { return nil }
        if case .stage = address { return try? find(url) }
        guard let url, let had = opening.withLock({ known[url.absoluteString] }) else { return nil }
        let path = cacheFolder().appendingPathComponent(had.object)
        guard FileManager.default.fileExists(atPath: path.path) else { return nil }
        return Found(url: path, mime: had.mime, temporary: false, object: had.object)
    }

    /// The viewer has it open, or no longer.
    static func use(_ object: String?, _ on: Bool) {
        guard let object else { return }
        opening.withLock {
            let count = (inUse[object] ?? 0) + (on ? 1 : -1)
            inUse[object] = count > 0 ? count : nil
        }
    }

    /// The item's file, opened: from the cache, or downloaded and opened now (a view-once file into a
    /// temporary file, `true`, for the caller to remove). Also CorePlugin.mediaSensitivity's (phase 6b).
    static func open(_ url: URL?, watch: ((Double) -> Void)? = nil) throws -> (MediaFile, URL, Bool) {
        guard let url, case .item(let id, let role, let part)? = MediaAddress(url), let plugin = CorePlugin.current else { throw MediaError.noFile }
        let (file, viewOnce) = try plugin.mediaFile(item: id, role: role == "thumb" ? role : "full", part: part)
        let fm = FileManager.default
        if viewOnce {
            let temp = fm.temporaryDirectory.appendingPathComponent("once-\(UUID().uuidString)")
            try plugin.download(file, to: temp, progress: watch)
            try? fm.setAttributes([.protectionKey: FileProtectionType.complete], ofItemAtPath: temp.path)
            return (file, temp, true)
        }
        let cached = cacheFolder().appendingPathComponent(file.object)
        // One download per object: a second request for it waits for the first.
        opening.lock()
        if let fetch = inFlight[file.object] {
            if let watch { fetch.watchers.append(watch) }
            let fraction = fetch.fraction
            opening.unlock()
            watch?(fraction)
            fetch.group.wait()
        } else {
            let fetch = Fetch(watch)
            inFlight[file.object] = fetch
            opening.unlock()
            defer {
                opening.withLock { inFlight[file.object] = nil }
                fetch.group.leave()
            }
            if !fm.fileExists(atPath: cached.path) {
                let part = cached.appendingPathExtension("part")
                try plugin.download(file, to: part) { fraction in
                    let watchers: [(Double) -> Void] = opening.withLock { () -> [(Double) -> Void] in
                        // (A hundred words about it are enough.)
                        guard fraction >= fetch.fraction + 0.01 || fraction >= 1 else { return [] }
                        fetch.fraction = fraction
                        return fetch.watchers
                    }
                    watchers.forEach { $0(fraction) }
                }
                try? fm.removeItem(at: cached)
                try fm.moveItem(at: part, to: cached)
                try? fm.setAttributes([.protectionKey: FileProtectionType.complete], ofItemAtPath: cached.path)
                trim(keeping: file.object)
            }
        }
        guard fm.fileExists(atPath: cached.path) else { throw MediaError.noFile }
        try? (cached as NSURL).setResourceValue(Date(), forKey: .contentAccessDateKey)
        opening.withLock { known[url.absoluteString] = (file.object, file.mime) }
        return (file, cached, false)
    }

    /// Keeps the opened copies in their rooms (MediaBudget), least recently used out first.
    private static func trim(keeping: String) {
        let fm = FileManager.default
        let keys: Set<URLResourceKey> = [.fileSizeKey, .contentAccessDateKey, .contentModificationDateKey]
        guard let files = try? fm.contentsOfDirectory(at: cacheFolder(), includingPropertiesForKeys: Array(keys)) else { return }
        let kept = files.compactMap { url -> MediaBudget.Kept? in
            guard ["", "calm"].contains(url.pathExtension), let v = try? url.resourceValues(forKeys: keys) else { return nil }
            return MediaBudget.Kept(name: url.lastPathComponent, size: UInt64(v.fileSize ?? 0), used: v.contentAccessDate ?? v.contentModificationDate ?? .distantPast)
        }
        let busy = opening.withLock { Set(inUse.keys) }.union([keeping])
        for name in MediaBudget.out(kept, busy: busy) { try? fm.removeItem(at: cacheFolder().appendingPathComponent(name)) }
    }

    /// Serves the file (or the asked range) in chunks.
    private func serve(_ one: Serving, _ request: URLRequest, mime: String, path: URL) throws {
        let handle = try FileHandle(forReadingFrom: path)
        defer { try? handle.close() }
        let size = UInt64((try FileManager.default.attributesOfItem(atPath: path.path)[.size] as? NSNumber)?.int64Value ?? 0)
        var start: UInt64 = 0
        var length = size
        var status = 200
        switch MediaRange.answer(request.value(forHTTPHeaderField: "Range"), size: size, film: mime.hasPrefix("video/")) {
        case .whole: break
        case .part(let from, let to):
            start = from
            length = to - from + 1
            status = 206
        case .outside: return finish(one, request, status: 416)
        case .tooLarge: return finish(one, request, status: 413)
        }
        var headers = [
            "Content-Type": mime,
            "Content-Length": String(length),
            "Accept-Ranges": "bytes",
            "Cache-Control": "no-store",
            "Access-Control-Allow-Origin": MediaScheme.pageOrigin,
        ]
        if status == 206 { headers["Content-Range"] = "bytes \(start)-\(start + length - 1)/\(size)" }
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
