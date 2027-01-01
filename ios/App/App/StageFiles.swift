import Foundation
import Ilov3uKit

/// The files of what was picked and isn't sent yet (SendJobs.swift), in Caches/Stage/<pick id>/: `original.*` as the picker
/// gave it, `ready.*` made small and cleaned, `thumb.jpg` its picture for the tray and the chat, `small.jpg` the smaller one
/// that is sent along. The page sees them at `ilov3u-media://stage/<pick id>/full` and `…/thumb` (MediaScheme.open asks here).
///
/// Complete file protection, like every opened file of the app; only while a sent one still has to be sealed it's readable
/// with the phone locked too (`loosen`), so it can go on. Never in a backup. Gone once sent and the page has started again,
/// at once for something to see once, and with everything else when signing out.
enum StageFiles {
    static func folder() -> URL {
        FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0].appendingPathComponent("Stage", isDirectory: true)
    }

    /// One pick's folder, or nil for anything that isn't a pick's id (nothing else becomes part of a path).
    static func folder(_ id: String) -> URL? {
        guard UUID(uuidString: id) != nil else { return nil }
        return folder().appendingPathComponent(id, isDirectory: true)
    }

    static func make(_ id: String) -> URL? {
        guard let folder = folder(id) else { return nil }
        do {
            try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true, attributes: [.protectionKey: FileProtectionType.complete])
            return folder
        } catch {
            return nil
        }
    }

    /// `original` or `ready`, whatever its ending.
    static func find(_ id: String, _ name: String) -> URL? {
        guard let folder = folder(id), let names = try? FileManager.default.contentsOfDirectory(atPath: folder.path) else { return nil }
        return names.first { $0.hasPrefix(name + ".") && !$0.hasSuffix(".part") }.map { folder.appendingPathComponent($0) }
    }

    /// For MediaScheme: a pick's finished file (role "full") or its small picture ("thumb"), once it's there.
    static func file(_ id: String, role: String) -> (url: URL, mime: String)? {
        guard let url = find(id, role == "thumb" ? "thumb" : "ready") else { return nil }
        return (url, mime(url))
    }

    static func mime(_ url: URL) -> String {
        switch url.pathExtension.lowercased() {
        case "jpg", "jpeg": return "image/jpeg"
        case "png": return "image/png"
        case "gif": return "image/gif"
        case "mp4", "m4v": return "video/mp4"
        case "mov", "qt": return "video/quicktime"
        default: return "application/octet-stream"
        }
    }

    static func bytes(_ url: URL) -> Int64 {
        ((try? FileManager.default.attributesOfItem(atPath: url.path))?[.size] as? NSNumber)?.int64Value ?? 0
    }

    /// Readable with the phone locked (`true`: a sent one, until it's sealed), or complete protection again.
    static func loosen(_ id: String, _ isLoose: Bool) {
        guard let folder = folder(id) else { return }
        let kind: FileProtectionType = isLoose ? .completeUntilFirstUserAuthentication : .complete
        let fm = FileManager.default
        // The folder too: what's made in it from now on is the same.
        try? fm.setAttributes([.protectionKey: kind], ofItemAtPath: folder.path)
        for name in (try? fm.contentsOfDirectory(atPath: folder.path)) ?? [] {
            try? fm.setAttributes([.protectionKey: kind], ofItemAtPath: folder.appendingPathComponent(name).path)
        }
    }

    /// Once sent: the finished file and its small picture lie where MediaScheme looks for the sent item's files, so nobody's
    /// own film is ever fetched back from the server. (A copy costs no room: the two share it until one goes.)
    static func give(_ id: String, _ parcels: [SendParcel]) {
        let fm = FileManager.default
        for parcel in parcels {
            guard let object = parcel.object, object.range(of: "^[A-Za-z0-9_-]{22}$", options: .regularExpression) != nil,
                  let own = find(id, parcel.role == "thumb" ? "small" : "ready") else { continue }
            let place = MediaScheme.cacheFolder().appendingPathComponent(object)
            guard !fm.fileExists(atPath: place.path), (try? fm.copyItem(at: own, to: place)) != nil else { continue }
            try? fm.setAttributes([.protectionKey: FileProtectionType.complete], ofItemAtPath: place.path)
        }
    }

    static func remove(_ id: String) {
        guard let folder = folder(id) else { return }
        try? FileManager.default.removeItem(at: folder)
    }

    /// Everything but `keeping`.
    static func tidy(keeping: Set<String>) {
        for name in (try? FileManager.default.contentsOfDirectory(atPath: folder().path)) ?? [] where !keeping.contains(name) { remove(name) }
    }

    static func forgetAll() { try? FileManager.default.removeItem(at: folder()) }
}
