// A love note drawn by hand (request 491; src/world/draw/ink.js): the newest one from the partner,
// for the Love note widgets (Widgets/LoveNote) and the notification extension.
//
// - What it is comes from the core's store (sealed at rest): the chat photo whose body carries
//   `drawing` (its strokes, timing and paper), mine or not, its state. Nothing is copied out.
// - Its picture (the photo's thumbnail) is kept here still sealed, as the server holds it: the
//   notification extension or the app downloads it into the App Group, and the widget opens it
//   (with the key in the item, in the store) into memory only while it draws. No plain picture is
//   written anywhere, and a drawing deleted for both is gone from the store, so the widget shows it
//   no more and the sealed copy goes at the next look.
// - With locked notifications, no picture is kept and the widgets stay neutral.
import Foundation
import UIKit
#if canImport(Ilov3uKit)
import Ilov3uKit
#endif

/// A love note's strokes, decoded for drawing: page units (1000 wide), each stroke its ink, size and points.
struct LoveNoteDrawing {
    struct Stroke { let ink: Int; let size: Int; let points: [CGPoint] }
    static let page: CGFloat = 1000
    /// The page's inks (src/world/draw/ink.js INKS) and line widths.
    static let inks: [UInt32] = [0x46304F, 0xF0649A, 0x4FA3EA, 0x4CB87C, 0xF7C63E, 0xA66C4C, 0xFFF3E2]
    static let sizes: [CGFloat] = [9, 24]
    /// The papers' colours (ink.js PAPERS).
    static let papers: [String: UInt32] = ["cream": 0xFFF6EA, "blush": 0xFFEEF1, "lined": 0xFFFAF4, "dots": 0xFFFBFD, "night": 0x2E1C26]

    var paper: String
    var strokes: [Stroke]

    /// From the item's `drawing` (its bottom layer first, then its strokes); nil when there's nothing to draw.
    init?(_ drawing: [String: Any]) {
        func decode(_ list: Any?) -> [Stroke] {
            guard let list = list as? [[Any]] else { return [] }
            return list.compactMap { raw in
                let n = raw.compactMap { ($0 as? NSNumber)?.intValue }
                guard n.count >= 4, n.count == raw.count, (n.count - 4) % 3 == 0 else { return nil }
                var x = n[2], y = n[3]
                var points = [CGPoint(x: x, y: y)]
                var i = 4
                while i + 2 < n.count {
                    x += n[i]; y += n[i + 1]
                    points.append(CGPoint(x: x, y: y))
                    i += 3
                }
                return Stroke(ink: min(max(n[0] >> 1, 0), Self.inks.count - 1), size: n[0] & 1, points: points)
            }
        }
        strokes = decode(drawing["under"]) + decode(drawing["strokes"])
        guard !strokes.isEmpty else { return nil }
        paper = drawing["paper"] as? String ?? "cream"
    }

    /// Where the ink is, padded by the lines' widths (page units).
    var bounds: CGRect {
        var box = CGRect.null
        for stroke in strokes {
            let pad = Self.sizes[stroke.size] / 2
            for p in stroke.points { box = box.union(CGRect(x: p.x - pad, y: p.y - pad, width: pad * 2, height: pad * 2)) }
        }
        return box.isNull ? CGRect(x: 0, y: 0, width: Self.page, height: Self.page) : box
    }

    static func color(_ hex: UInt32) -> UIColor {
        UIColor(red: CGFloat((hex >> 16) & 0xFF) / 255, green: CGFloat((hex >> 8) & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
    }

    /// One stroke as a smooth line through its points (midpoint curves), in `scale` × page units from `origin`.
    static func path(_ stroke: Stroke, scale: CGFloat, origin: CGPoint) -> CGPath {
        let path = CGMutablePath()
        let pts = stroke.points.map { CGPoint(x: ($0.x - origin.x) * scale, y: ($0.y - origin.y) * scale) }
        guard let first = pts.first else { return path }
        path.move(to: first)
        if pts.count == 1 { path.addLine(to: CGPoint(x: first.x + 0.01, y: first.y)); return path }
        for i in 1..<pts.count {
            let mid = CGPoint(x: (pts[i - 1].x + pts[i].x) / 2, y: (pts[i - 1].y + pts[i].y) / 2)
            path.addQuadCurve(to: mid, control: pts[i - 1])
        }
        path.addLine(to: pts[pts.count - 1])
        return path
    }
}

/// The newest love note from the partner, as the widgets show it.
struct LoveNote {
    let id: String
    let at: Date
    let drawing: LoveNoteDrawing
    /// The sealed thumbnail's reference and object (native only; never leaves this phone's processes).
    #if canImport(Ilov3uKit)
    let thumb: MediaFile?
    #endif
}

enum LoveNotes {
    /// The widgets' kind (Widgets/LoveNote/LoveNoteWidget.swift).
    static let kind = "LoveNoteWidget"
    /// How far back the store is looked through for the newest one (the last chat items learned).
    static let lookBack: UInt32 = 150

    /// The App Group folder where the sealed pictures wait (readable after the first unlock, like
    /// the partner's picture copy; never backed up).
    static var folder: URL? {
        guard let container = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: "group.love.ilov3u.app") else { return nil }
        var dir = container.appendingPathComponent("Library/Application Support/love-notes", isDirectory: true)
        if !FileManager.default.fileExists(atPath: dir.path) {
            try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true,
                                                     attributes: [.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication])
            var values = URLResourceValues()
            values.isExcludedFromBackup = true
            try? dir.setResourceValues(values)
        }
        return dir
    }

    static func sealedFile(_ id: String) -> URL? {
        guard UUID(uuidString: id) != nil else { return nil }
        return folder?.appendingPathComponent("\(id.lowercased()).sealed")
    }

    /// Every kept picture goes (sign-out, leaving, the store erased).
    static func forget() {
        guard let dir = folder else { return }
        try? FileManager.default.removeItem(at: dir)
    }

    /// The pictures of every drawing but `keep` go.
    static func prune(keeping keep: String?) {
        guard let dir = folder, let names = try? FileManager.default.contentsOfDirectory(atPath: dir.path) else { return }
        let kept = keep.map { "\($0.lowercased()).sealed" }
        for name in names where name != kept { try? FileManager.default.removeItem(at: dir.appendingPathComponent(name)) }
    }

    #if canImport(Ilov3uKit)
    /// The newest love note from the partner in the store, still open; nil when there's none.
    static func newest(_ host: CoreHost) -> LoveNote? {
        guard let items = try? host.core.itemsWhere(kinds: ["chat"], since: nil, limit: lookBack, before: nil) else { return nil }
        for item in items.sorted(by: { $0.place > $1.place }) {
            if let note = note(item) { return note }
        }
        return nil
    }

    /// One item as a love note from the partner, or nil (mine, gone, to be seen once, or not a drawing).
    static func note(_ item: CoreItem) -> LoveNote? {
        guard !item.mine, item.state == "open", !item.viewOnce, item.kind == "chat",
              let text = item.body, text.contains("\"drawing\""),
              let body = try? JSONSerialization.jsonObject(with: Data(text.utf8)) as? [String: Any],
              body["type"] as? String == "image", let raw = body["drawing"] as? [String: Any],
              let drawing = LoveNoteDrawing(raw) else { return nil }
        let thumb = CoreHost.mediaFiles(item.media).filter { $0.role == "thumb" }.min(by: { $0.part < $1.part })
        return LoveNote(id: item.id, at: Date(timeIntervalSince1970: TimeInterval(item.createdAt)), drawing: drawing, thumb: thumb)
    }

    /// Notifications are locked on this phone: no picture is kept or shown.
    static func locked(_ host: CoreHost) -> Bool { (try? host.core.lockedNotifications()) ?? true }

    /// Keeps `note`'s picture sealed in the App Group (downloaded once) and lets the others go:
    /// whether it's there now, and with `open`, a temporary opened copy for a notification (the
    /// system moves an attachment's file into its own store).
    @discardableResult
    static func keep(_ note: LoveNote, host: CoreHost, timeout: TimeInterval, open: Bool = false) -> (kept: Bool, opened: URL?) {
        prune(keeping: note.id)
        guard let thumb = note.thumb, thumb.size > 0, thumb.size <= CoreHost.pushThumbnailMaxBytes,
              let file = sealedFile(note.id) else { return (false, nil) }
        if !FileManager.default.fileExists(atPath: file.path) {
            let part = file.appendingPathExtension("part")
            do {
                try host.downloadSealed(thumb, to: part, timeout: timeout)
                try? FileManager.default.removeItem(at: file)
                try FileManager.default.moveItem(at: part, to: file)
            } catch {
                try? FileManager.default.removeItem(at: part)
                return (false, nil)
            }
        }
        guard open else { return (true, nil) }
        let out = FileManager.default.temporaryDirectory.appendingPathComponent("love-note-\(UUID().uuidString).jpg")
        return (true, (try? openFile(mediaRef: thumb.reference, input: file.path, output: out.path)) != nil ? out : nil)
    }

    /// The kept picture, opened into memory (a temporary file that goes at once): nil when there's none.
    static func picture(_ note: LoveNote) -> UIImage? {
        guard let thumb = note.thumb, let file = sealedFile(note.id), FileManager.default.fileExists(atPath: file.path) else { return nil }
        let out = FileManager.default.temporaryDirectory.appendingPathComponent("love-note-\(UUID().uuidString).jpg")
        defer { try? FileManager.default.removeItem(at: out) }
        guard (try? openFile(mediaRef: thumb.reference, input: file.path, output: out.path)) != nil,
              let data = try? Data(contentsOf: out) else { return nil }
        return UIImage(data: data)
    }

    /// The app's look after the store changed (a note came, one was deleted, the lock changed): the
    /// newest one's picture kept sealed, the others gone. True when the widgets should draw again.
    static func refresh(_ host: CoreHost, timeout: TimeInterval = 15) -> Bool {
        let isLocked = locked(host)
        let note = isLocked ? nil : newest(host)
        var shown = isLocked ? "locked" : note?.id ?? "none"
        if let note {
            if keep(note, host: host, timeout: timeout).kept { shown += ":picture" }
        } else {
            prune(keeping: nil)
        }
        return remember(shown)
    }

    /// What the widgets were last told about (an id, "none" or "locked", and whether the picture is
    /// kept): true when it changed.
    @discardableResult
    static func remember(_ shown: String) -> Bool {
        let defaults = UserDefaults(suiteName: "group.love.ilov3u.app")
        let changed = defaults?.string(forKey: "loveNoteShown") != shown
        defaults?.set(shown, forKey: "loveNoteShown")
        // When (the simulator run reads it: a note sent, to its picture here and the widgets asked).
        if changed { defaults?.set(Date().timeIntervalSince1970, forKey: "loveNoteShownAt") }
        return changed
    }
    #endif
}
