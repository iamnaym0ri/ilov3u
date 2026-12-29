import Ilov3uKit
import UIKit
import WidgetKit

// The widget "latest from them": which of the things a partner sends to look at (a drawing, a little note, a photo) came last,
// and the one small picture of a photo that waits for the widget. Target membership: App, Widgets, NotificationService.
//
// - Read from the core's store on this phone. A drawing and a note are painted from it each time and never written anywhere.
// - A photo is far too large for a widget: one small copy of the newest one waits in the App Group (readable after the first unlock, never
//   backed up). It is made only while the widget is on a Home Screen, and goes as soon as something newer comes, the photo is deleted,
//   notifications or the chat's previews are locked, or the space ends.

enum LatestFromThem {
    /// The widget's kind on every Home Screen; it never changes.
    static let kind = "LatestFromThemWidget"

    struct Note: Equatable {
        var title: String?
        var text: String
        /// Its paper (papers.json), the plain one of its colour where this phone doesn't know that yet, and its hand.
        var paper = "butter"
        var colour = "butter"
        var font = "tidy"
    }

    struct Photo {
        /// Which picture of its message.
        var part: Int
        var caption: String?
        var small: MediaFile?
        var full: MediaFile
    }

    enum What {
        case drawing(LoveNoteDrawing)
        case note(Note)
        case photo(Photo)
    }

    struct Thing {
        let id: String
        let at: Date
        let what: What

        var photo: Photo? {
            if case .photo(let photo) = what { return photo }
            return nil
        }
    }

    // MARK: which one (the pure part)

    /// What an item shows on the widget, or nil. Nothing of this person's own; nothing seen once, hidden as a spoiler, deleted, put away, or still
    /// waiting for its time; no video. Every other kind (a letter, an answer to the day's question, a jar note, a signal) never
    /// gets here: `newest` doesn't ask for them, and this says no as well.
    static func thing(_ item: CoreItem, now: Date = Date()) -> Thing? {
        guard !item.mine, item.state == "open", !item.viewOnce, TimeInterval(item.visibleAt ?? 0) <= now.timeIntervalSince1970,
              let json = item.body, let body = (try? JSONSerialization.jsonObject(with: Data(json.utf8))) as? [String: Any],
              let what = item.kind == "note" ? note(body) : item.kind == "chat" ? picture(body, item) : nil else { return nil }
        return Thing(id: item.id.lowercased(), at: Date(timeIntervalSince1970: TimeInterval(time(item))), what: what)
    }

    /// When it came: a note that waited for the morning came then.
    static func time(_ item: CoreItem) -> Int64 { max(item.visibleAt ?? 0, item.createdAt) }

    private static func note(_ body: [String: Any]) -> What? {
        let title = said(body["title"]), text = said(body["text"])
        guard title != nil || text != nil else { return nil }
        var note = Note(title: text == nil ? nil : title, text: text ?? title ?? "")
        note.colour = body["colour"] as? String ?? note.colour
        note.paper = body["paper"] as? String ?? note.colour
        note.font = body["font"] as? String ?? note.font
        return .note(note)
    }

    private static func picture(_ body: [String: Any], _ item: CoreItem) -> What? {
        guard body["type"] as? String == "image", body["spoiler"] as? Bool != true else { return nil }
        if let raw = body["drawing"] as? [String: Any] {
            // "let their drawings onto my screen" is off: one drawn over a screen stays in the app
            guard let drawing = LoveNoteDrawing(raw), drawing.on == nil || DrawnPrefs.allowed else { return nil }
            return .drawing(drawing)
        }
        let files = CoreHost.mediaFiles(item.media), album = body["album"] as? [[String: Any]] ?? []
        for (place, entry) in album.enumerated() where entry["type"] as? String != "video" {
            let part = entry["part"] as? Int ?? place
            guard let full = files.first(where: { $0.part == part && $0.role == "full" && $0.mime.hasPrefix("image/") }) else { continue }
            // words that are hidden, or that have emoji of their own, stay in the chat
            let isPlain = body["spoilerCaption"] as? Bool != true && (body["emoji"] as? [String: Any] ?? [:]).isEmpty
            return .photo(Photo(part: part, caption: isPlain ? said(body["text"]) : nil, small: files.first { $0.part == part && $0.role == "thumb" }, full: full))
        }
        return nil
    }

    /// Only as much as a widget could ever show.
    private static func said(_ value: Any?) -> String? {
        let text = (value as? String ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        return text.isEmpty ? nil : String(text.prefix(600))
    }

    /// The newest of some items that may be shown.
    static func newest(_ items: [CoreItem], now: Date = Date()) -> Thing? {
        for item in items.sorted(by: { (time($0), $0.place) > (time($1), $1.place) }) {
            if let thing = thing(item, now: now) { return thing }
        }
        return nil
    }

    // MARK: from the store

    /// The newest thing in the store, nil when there's none (in the last 480 chat items and 40 notes). Throws when the store can't be read.
    static func newest(_ host: CoreHost, now: Date = Date()) throws -> Thing? {
        var best = newest(try host.core.itemsWhere(kinds: ["note"], since: nil, limit: 40, before: nil), now: now)
        var before: UInt64?
        for _ in 0..<16 {
            // a few at a time: a drawing's strokes are long
            let page = try host.core.itemsWhere(kinds: ["chat"], since: nil, limit: 30, before: before)
            guard let oldest = page.first else { break }
            if let found = newest(page, now: now) {
                if best == nil || found.at > (best?.at ?? .distantPast) { best = found }
                break
            }
            // everything before that was sent before the note we have
            if let best, TimeInterval(time(oldest)) < best.at.timeIntervalSince1970 { break }
            before = oldest.place
        }
        return best
    }

    /// Notifications are locked, or the chat's previews hidden: a closed envelope and nothing else.
    static func isHidden(_ host: CoreHost) -> Bool { LoveNotes.locked(host) || ChatPreviews.hidden }

    // MARK: small values in the App Group (dates, a switch and one id, no words)

    private static let placedKey = "latest.placed", largeKey = "latest.large", checkedKey = "latest.checked", blurredKey = "latest.blurred"

    /// The widget says it's on a Home Screen (it does so at least every hour); without it no photo is kept.
    static func isHere(isLarge: Bool, now: Date = Date()) {
        DrawnPrefs.defaults?.set(now, forKey: placedKey)
        if isLarge { DrawnPrefs.defaults?.set(now, forKey: largeKey) }
    }
    static var isPlaced: Bool { isRecent(placedKey) }
    /// A larger one is there too: the small picture that comes with a photo looks soft on it.
    static var isLarge: Bool { isRecent(largeKey) }
    private static func isRecent(_ key: String) -> Bool {
        (DrawnPrefs.defaults?.object(forKey: key) as? Date).map { abs($0.timeIntervalSinceNow) < 4 * 86_400 } ?? false
    }

    /// iOS's Sensitive Content Warnings are on, as the app last saw it: then only the app keeps a photo, after iOS has looked at it.
    static var isChecked: Bool {
        get { DrawnPrefs.defaults?.bool(forKey: checkedKey) ?? false }
        set { DrawnPrefs.defaults?.set(newValue, forKey: checkedKey) }
    }
    /// The photo iOS found sensitive: it's never kept.
    static var blurred: String? {
        get { DrawnPrefs.defaults?.string(forKey: blurredKey) }
        set { DrawnPrefs.defaults?.set(newValue, forKey: blurredKey) }
    }

    // MARK: the photo's small copy

    /// `middle`: what the picture is about, 0 to 1 from its top left corner; nil: nobody has looked yet.
    struct Kept {
        let url: URL
        let middle: CGPoint?
        let isSharp: Bool
    }

    /// Tests keep theirs elsewhere.
    nonisolated(unsafe) static var testFolder: URL?

    private static var folder: URL? {
        let fm = FileManager.default
        guard var dir = testFolder ?? fm.containerURL(forSecurityApplicationGroupIdentifier: ChatPreviews.appGroup)?
            .appendingPathComponent("Library/Application Support/latest", isDirectory: true) else { return nil }
        if !fm.fileExists(atPath: dir.path) {
            try? fm.createDirectory(at: dir, withIntermediateDirectories: true, attributes: [.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication])
            var values = URLResourceValues()
            values.isExcludedFromBackup = true
            try? dir.setResourceValues(values)
        }
        return dir
    }

    private static func names() -> [String] {
        folder.flatMap { try? FileManager.default.contentsOfDirectory(atPath: $0.path) } ?? []
    }

    /// The file's name says it all: item_part_x_y_sharp.jpg (x and y in hundredths, or -1).
    static func kept(_ thing: Thing) -> Kept? {
        guard let photo = thing.photo, let folder else { return nil }
        for name in names() {
            let bits = name.replacingOccurrences(of: ".jpg", with: "").components(separatedBy: "_")
            guard bits.count == 5, bits[0] == thing.id, bits[1] == String(photo.part), let x = Double(bits[2]), let y = Double(bits[3]) else { continue }
            return Kept(url: folder.appendingPathComponent(name), middle: x < 0 ? nil : CGPoint(x: x / 100, y: y / 100), isSharp: bits[4] == "sharp")
        }
        return nil
    }

    /// Makes the small copy of `picture`; it takes the place of whatever was kept before.
    @discardableResult
    static func keep(_ picture: URL, of thing: Thing, middle: CGPoint? = nil, isSharp: Bool) -> Bool {
        guard let photo = thing.photo, UUID(uuidString: thing.id) != nil, let folder else { return false }
        let fm = FileManager.default, made = temporary("jpg")
        defer { try? fm.removeItem(at: made) }
        guard CoreHost.thumbnail(of: picture, edge: isSharp ? 1000 : CoreHost.thumbnailEdge, to: made) != nil else { return false }
        try? fm.setAttributes([.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication], ofItemAtPath: made.path)
        let spot = middle.map { "\(Int(($0.x * 100).rounded()))_\(Int(($0.y * 100).rounded()))" } ?? "-1_-1"
        let name = "\(thing.id)_\(photo.part)_\(spot)_\(isSharp ? "sharp" : "small").jpg", place = folder.appendingPathComponent(name)
        try? fm.removeItem(at: place)
        guard (try? fm.moveItem(at: made, to: place)) != nil else { return false }
        for old in names() where old != name { try? fm.removeItem(at: folder.appendingPathComponent(old)) }
        return true
    }

    /// Everything but this thing's copy goes; without one, everything.
    static func tidy(keeping thing: Thing? = nil) {
        guard let folder else { return }
        for name in names() where thing?.photo == nil || !name.hasPrefix("\(thing?.id ?? "")_") {
            try? FileManager.default.removeItem(at: folder.appendingPathComponent(name))
        }
    }

    static func temporary(_ ending: String) -> URL {
        FileManager.default.temporaryDirectory.appendingPathComponent("latest-\(UUID().uuidString).\(ending)")
    }

    /// Gets the picture that comes with a photo (about 30 KB) and keeps it; never the photo itself.
    static func fetchSmall(_ thing: Thing, host: CoreHost, timeout: TimeInterval) -> Bool {
        guard !isChecked, let small = thing.photo?.small, small.size > 0, small.size <= CoreHost.pushThumbnailMaxBytes else { return false }
        let file = temporary("jpg")
        defer { try? FileManager.default.removeItem(at: file) }
        guard (try? host.downloadMedia(small, to: file, timeout: timeout)) != nil else { return false }
        return keep(file, of: thing, isSharp: false)
    }

    /// Off (request 630): making it takes 4 to 14 MB on top of what the extension already has, and nobody has measured that on an iPhone yet
    /// (it should stay under 20 MB in all). Until the app is opened, a larger widget shows the small picture, a little softer.
    static let isSharpInExtension = false

    /// The same from the photo itself, for a larger widget. Only a JPEG: iOS makes it small while it reads it, any other kind would first
    /// be unpacked whole, too much for an extension. (What iPhones send is one; the app takes care of the rest.)
    static func fetchSharp(_ thing: Thing, host: CoreHost, timeout: TimeInterval) -> Bool {
        guard isSharpInExtension, !isChecked, let full = thing.photo?.full, full.mime == "image/jpeg", full.size > 0, full.size <= 8 * 1024 * 1024 else { return false }
        let file = temporary("jpg")
        defer { try? FileManager.default.removeItem(at: file) }
        guard (try? host.downloadMedia(full, to: file, timeout: timeout)) != nil else { return false }
        return keep(file, of: thing, isSharp: true)
    }

    // MARK: when something changes

    /// Notifications or the chat's previews were locked or unlocked.
    static func lockChanged(isHidden: Bool) {
        if isHidden { tidy() }
        WidgetCenter.shared.reloadTimelines(ofKind: kind)
    }

    /// It belongs to the space: gone with it.
    static func forget() {
        tidy()
        for key in [placedKey, largeKey, checkedKey, blurredKey] { DrawnPrefs.defaults?.removeObject(forKey: key) }
        WidgetCenter.shared.reloadTimelines(ofKind: kind)
    }
}
