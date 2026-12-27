// What a drawing's card on the lock screen is painted from (request 539): its strokes in a small file of
// its own in the App Group, named by the opaque id the card carries. The notification extension writes
// it before it asks for the card, and the card reads only this file: never the core's store, which
// another process may hold, nor a setting. No file, no drawing: the card is a small neutral heart.
//
// The file never leaves this phone and isn't backed up. It goes when the drawing is wiped off or deleted
// for both, when drawings are switched off, notifications locked or previews hidden, on sign-out, and
// after 13 hours (a card lives 12 at most). Swiping a card away deletes nothing.
import Foundation

enum DrawnCards {
    struct Card {
        let item: String
        let at: Date
        let drawing: LoveNoteDrawing
    }

    static let life: TimeInterval = 13 * 3600
    /// The tests' own folder (their host has no App Group).
    static var testFolder: URL?

    static var folder: URL? {
        guard let dir = testFolder ?? FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: "group.love.ilov3u.app")?
            .appendingPathComponent("Library/Application Support/drawn-cards", isDirectory: true) else { return nil }
        if !FileManager.default.fileExists(atPath: dir.path) {
            try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true,
                                                     attributes: [.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication])
            var made = dir
            var values = URLResourceValues()
            values.isExcludedFromBackup = true
            try? made.setResourceValues(values)
        }
        return dir
    }

    /// Only an id we could have made up ourselves names a file.
    private static func file(_ opaque: String) -> URL? {
        UUID(uuidString: opaque).flatMap { folder?.appendingPathComponent("\($0.uuidString).json") }
    }

    /// `drawing`: the item's own `drawing` object (its strokes).
    static func write(_ opaque: String, item: String, drawing: [String: Any], now: Date = Date()) -> Bool {
        purge(now: now)
        guard let to = file(opaque), LoveNoteDrawing(drawing) != nil,
              let data = try? JSONSerialization.data(withJSONObject: ["item": item, "at": now.timeIntervalSince1970, "drawing": drawing] as [String: Any]) else { return false }
        return (try? data.write(to: to, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])) != nil
    }

    static func read(_ opaque: String, now: Date = Date()) -> Card? { file(opaque).flatMap { card(at: $0, now: now) } }

    private static func card(at url: URL, now: Date) -> Card? {
        guard let data = try? Data(contentsOf: url), let body = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any],
              let item = body["item"] as? String, let at = (body["at"] as? NSNumber)?.doubleValue, now.timeIntervalSince1970 - at < life,
              let raw = body["drawing"] as? [String: Any], let drawing = LoveNoteDrawing(raw) else { return nil }
        return Card(item: item, at: Date(timeIntervalSince1970: at), drawing: drawing)
    }

    private static var files: [URL] {
        guard let folder else { return [] }
        return ((try? FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil)) ?? []).filter { $0.lastPathComponent != DrawnNow.name }
    }

    static func forget(_ opaque: String) { file(opaque).map { try? FileManager.default.removeItem(at: $0) } }

    static func forgetAll() { for url in files { try? FileManager.default.removeItem(at: url) } }

    /// The cards of the items `gone` says are gone.
    static func forget(where gone: (String) -> Bool) {
        for url in files { if let card = card(at: url, now: Date()), gone(card.item) { try? FileManager.default.removeItem(at: url) } }
    }

    /// Past their 13 hours, or unreadable.
    static func purge(now: Date = Date()) {
        for url in files where card(at: url, now: now) == nil { try? FileManager.default.removeItem(at: url) }
    }
}

/// A drawing put on the screen by hand (request 542): one of theirs, again ("put it on my screen"), or the
/// test drawing, which is nobody's and is never in the chat or the store. The wallpaper's intent and the
/// widget show it until something newer comes, it's wiped off, or its time is over. One file, beside the cards'.
enum DrawnNow {
    struct Now {
        let item: String
        let at: Date
        let until: Date?
        let drawing: LoveNoteDrawing
    }

    static let name = "now.json"
    /// The test drawing's item: no item of anybody's.
    static let test = "test-drawing"
    static let testLife: TimeInterval = 120

    private static var file: URL? { DrawnCards.folder?.appendingPathComponent(name) }

    static func put(_ item: String, drawing: [String: Any], until: Date? = nil, now: Date = Date()) -> Bool {
        guard let file, LoveNoteDrawing(drawing) != nil else { return false }
        var body: [String: Any] = ["item": item, "at": now.timeIntervalSince1970, "drawing": drawing]
        if let until { body["until"] = until.timeIntervalSince1970 }
        guard let data = try? JSONSerialization.data(withJSONObject: body) else { return false }
        return (try? data.write(to: file, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])) != nil
    }

    static func read(now: Date = Date()) -> Now? {
        guard let file, let data = try? Data(contentsOf: file), let body = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any],
              let item = body["item"] as? String, let at = (body["at"] as? NSNumber)?.doubleValue,
              let raw = body["drawing"] as? [String: Any], let drawing = LoveNoteDrawing(raw) else { return nil }
        let until = (body["until"] as? NSNumber).map { Date(timeIntervalSince1970: $0.doubleValue) }
        if let until, until <= now { return nil }
        return Now(item: item, at: Date(timeIntervalSince1970: at), until: until, drawing: drawing)
    }

    static func forget() { file.map { try? FileManager.default.removeItem(at: $0) } }
}
