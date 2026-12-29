// The Rust core (ios/Core: Ilov3uCore.xcframework and its uniffi bindings; ENCRYPTION.md §10).
// The app and all three extensions link it, and this file is in all four targets.
//
// In an extension (and in the app's background work for a notification action) the core runs
// through CoreHost's extension mode: the app's store and store key (the shared Keychain group),
// never the account keys, never a new store, and the device's narrow extension key for the few
// calls it makes (ENCRYPTION.md §6). The API root is the one the app left in the App Group.
import Foundation

// The core's widget snapshot: plain Foundation, outside the #if below, so the card labs build it
// without the core.

/// The widgets' view of the core (Engine::widget_snapshot, v3; RustCore.snapshot in Core.swift): the
/// latest from each person, the newest note or letter each way for the Notes widget, the signals the
/// two of them named and the chat's unread count; no words and no name when notifications are
/// locked.
struct CoreSnapshot: Decodable {
    struct Latest: Decodable {
        var id: String?
        var kind: String?
        var text: String?
        var signal: String?
        /// Unix seconds.
        var at: Double?
    }
    /// A note or letter (items.rs latest_note): with locked notifications, only id, at, opened.
    struct Note: Decodable {
        var id: String?
        /// "note" or "letter".
        var kind: String?
        var title: String?
        var text: String?
        var truncated: Bool?
        /// Unix seconds.
        var at: Double?
        /// The other person opened it, and when; their reaction.
        var opened: Bool?
        var openedAt: Double?
        var reaction: String?
    }
    var v: Int?
    var joined: Bool?
    var fromPartner: Latest?
    var fromMe: Latest?
    var latestNote: Note?
    var sentNote: Note?
    var partnerName: String?
    var locked: Bool?
    /// The Con widget (phase 4b): the space's "together since" (a day, "2024-02-14") and its next
    /// meeting (an instant, ISO 8601, with the zone it was set in and an optional place). Sealed
    /// items like any other (items.rs space_value): the newest set by either person; nil when
    /// cleared, never set, or while notifications are locked.
    struct Together: Decodable { var since: String? }
    struct Meeting: Decodable { var at: String?; var zone: String?; var place: String? }
    var together: Together?
    var meeting: Meeting?
    /// The Signals widget's catalogue past the seven (phase 5a): the space's `signal_kind` items,
    /// oldest first (items.rs signal_catalogue). While locked, only `id` and `sound`.
    struct NamedSignal: Decodable, Hashable {
        var id: String
        var name: String?
        var emoji: String?
        var sound: String?
        /// Its own colour, "#rrggbb"; older ones have none and take their sound's.
        var colour: String?
        var mine: Bool?
    }
    var signals: [NamedSignal]?
    /// The chat's unread messages on this phone.
    var unread: Int?
}

#if canImport(Ilov3uKit)
import Ilov3uKit

enum RustCore {
    /// The core's version, from the Rust side.
    static var version: String { coreVersion() }

    /// The API hosts this build may use: a Release build only its Info.plist's list (ilov3u.love,
    /// from Config/Base.xcconfig; QC F7); a Debug build any https host or a simulator's local server.
    static var allowedApiHosts: [String]? {
        #if DEBUG
        return nil
        #else
        return CoreHostConfig.configuredApiHosts()
        #endif
    }

    /// The core for this process's extension work, or nil until the app has set it up (its store,
    /// the API root and the extension key).
    static func extensionHost() -> CoreHost? {
        // Release: the production root, pinned (phase 6a); Debug: the one the app left in the App Group.
        guard let base = CoreHostConfig.extensionApiBase(allowedHosts: allowedApiHosts), let key = AppKeychain.extensionKey() else { return nil }
        guard let host = try? CoreHost(config: .appExtension(apiBase: base)) else { return nil }
        host.token = key
        return host
    }

    /// The core's space is joined on this phone: signals and replies go through it.
    static func joined(_ host: CoreHost) -> Bool { (try? host.core.status().joined) == true }

    /// The widgets' view of the core (CoreSnapshot, above).
    typealias Snapshot = CoreSnapshot

    static func snapshot(_ host: CoreHost? = extensionHost()) -> Snapshot? {
        guard let host, let json = try? host.core.widgetSnapshot() else { return nil }
        return try? JSONDecoder().decode(Snapshot.self, from: Data(json.utf8))
    }

    /// This person's day ("YYYY-MM-DD", the phone's time zone): the jar's draws count by it.
    static func today(_ date: Date = Date()) -> String {
        let format = DateFormatter()
        format.locale = Locale(identifier: "en_US_POSIX")
        format.calendar = Calendar(identifier: .gregorian)
        format.timeZone = .current
        format.dateFormat = "yyyy-MM-dd"
        return format.string(from: date)
    }

    /// New notes waiting in this person's jar (the core's jar summary), or nil when the store
    /// can't say.
    static func jarFresh(_ host: CoreHost? = extensionHost()) -> Int? {
        guard let host, let json = try? host.core.jarSummary(day: today()),
              let summary = try? JSONSerialization.jsonObject(with: Data(json.utf8)) as? [String: Any] else { return nil }
        return (summary["fresh"] as? NSNumber)?.intValue
    }

    /// Marks the partner's note or letter opened from an extension (a card, the widget's peel):
    /// the opened mark, sent with the device's extension key when it can go now. True when the
    /// mark is in the store (it goes later with the app otherwise).
    @discardableResult
    static func markOpened(_ id: String, host: CoreHost? = extensionHost(), timeout: TimeInterval = 8) -> Bool {
        guard let host else { return false }
        do {
            if let mark = try host.core.markOpened(parent: id) {
                _ = try? host.sendQueued(itemId: mark, timeout: timeout)
            }
            return true
        } catch {
            return false
        }
    }

    /// A signal from a widget button or a notification action, sealed and sent by the core in this
    /// process (`answers`: the signal it answers, for "… back"). Throws when it didn't go.
    static func sendSignal(_ key: String, answers: String? = nil, host: CoreHost) throws {
        var body: [String: Any] = ["signal": key]
        if let answers { body["answers"] = answers }
        let json = String(decoding: try JSONSerialization.data(withJSONObject: body), as: UTF8.self)
        try host.sendFromExtension(kind: "signal", json: json)
    }

    /// A comfort for the partner's feeling, from a feeling note's button (the Us v2 SPEC section 7):
    /// the free "thinking of you" heart, carrying which comfort it is, so it arrives in its own words
    /// ("{name} says i love you ♡"). Throws when it didn't go.
    static func sendComfort(_ comfort: String, host: CoreHost) throws {
        let json = String(decoding: try JSONSerialization.data(withJSONObject: ["signal": "thinking", "comfort": comfort]), as: UTF8.self)
        try host.sendFromExtension(kind: "signal", json: json)
    }

    /// A signal the two of them named (a `signal_kind` item's id), from the widget: its words travel
    /// inside the item (name, emoji, sound, colour), read from the store, so the partner's phone words it
    /// even before it has the catalogue item. Throws when there's no such signal or it didn't go.
    static func sendNamedSignal(_ id: String, host: CoreHost) throws {
        let json = String(decoding: try JSONSerialization.data(withJSONObject: try namedSignal(id, host: host)), as: UTF8.self)
        try host.sendFromExtension(kind: "signal", json: json)
    }

    /// A signal from the widget (one of the seven's key, or the id of one the two of them named), sealed and waiting in the store. Returns its
    /// item: `CoreHost.sendQueued` sends it, and a second try sends the very same one, so it can't arrive twice.
    static func queueSignal(_ id: String, host: CoreHost) throws -> String {
        let isTap = AppSignals.all[id] != nil
        let body: [String: Any] = isTap ? ["signal": id] : try namedSignal(id, host: host)
        let json = String(decoding: try JSONSerialization.data(withJSONObject: body), as: UTF8.self)
        return try host.core.send(kind: "signal", json: json, media: nil, visibleAt: nil, viewOnce: false)
    }

    private static func namedSignal(_ id: String, host: CoreHost) throws -> [String: Any] {
        guard let item = try host.core.openItem(id: id), item.kind == "signal_kind", item.state == "open",
              let data = item.body?.data(using: .utf8),
              let words = try JSONSerialization.jsonObject(with: data) as? [String: Any],
              let name = words["name"] as? String, !name.isEmpty else { throw CoreHostError.badInput("no such signal") }
        var body: [String: Any] = ["signal": id, "name": name, "sound": words["sound"] as? String ?? "thinking"]
        if let emoji = words["emoji"] as? String { body["emoji"] = emoji }
        if let colour = words["colour"] as? String { body["colour"] = colour }
        return body
    }

    /// A notification's Reply, through the core in the app's background: a text message
    /// (items.rs check_chat), answering the message the notification was for.
    /// A reaction on one of the partner's items from a notification ("♡ love it": `heart`), sealed
    /// and sent from here like a reply.
    static func react(_ itemId: String, reaction: String, host: CoreHost) throws {
        guard let id = try host.core.react(parent: itemId, reaction: reaction) else { return }
        // Items go to /mls/send; this waited for the old path, so every heart counted as failed.
        guard try host.sendQueued(itemId: id).contains("/mls/send") else { throw CoreHostError.stalled }
    }

    /// lists/101 "light one back 🕯" from a candle's notification: a cream candle in the partner's
    /// shrine and its notice, the two items src/lib/shrine.js lightCandle sends.
    /// (seq 327, point 2): the candle is lit once its item is stored: the core's outbox sends it, and its
    /// notice, with the normal retry (now if the network answers, else when the app next runs). Only
    /// a candle that couldn't even be stored throws ("your candle didn't light"), so a failed send
    /// never invites a second tap and a second candle. Returns the two ids.
    @discardableResult
    static func lightCandle(host: CoreHost) throws -> (pin: String, notice: String?) {
        guard CandleLimit.allows() else { throw CandleLimit.Reached() }
        let at = Int64(Date().timeIntervalSince1970 * 1000)
        func json(_ body: [String: Any]) throws -> String { String(decoding: try JSONSerialization.data(withJSONObject: body), as: UTF8.self) }
        let pin = try host.core.send(kind: "pin", json: try json(["type": "note", "ledge": "candle", "candle": "cream", "board": false, "setAt": at]), media: nil, visibleAt: nil, viewOnce: false)
        _ = try? host.sendQueued(itemId: pin)
        let notice = try? host.core.send(kind: "shrine_notice", json: try json(["part": "pin", "action": "lit", "ref": pin, "type": "candle", "setAt": at]), media: nil, visibleAt: nil, viewOnce: false)
        if let notice { _ = try? host.sendQueued(itemId: notice) }
        CandleLimit.lit()
        return (pin, notice)
    }

    /// lists/101: a candle's and an offering's notice get these categories, with their buttons
    /// (Notifications.swift); the rest of the shrine stays SHRINE.
    static let ledgeCategories: [String: String] = ["candle": "SHRINE_CANDLE", "offering": "SHRINE_OFFERING"]

    /// build 6: a candle's or an offering's buttons only on a notice this phone opened and shows in its
    /// words. With locked notifications, or a push that couldn't be opened, it keeps the neutral words
    /// and no buttons: "light one back" or "say thank you" would give away what it is.
    static func ledgeCategory(noticeType: String?, opened: Bool, locked: Bool) -> String? {
        guard opened, !locked, let noticeType else { return nil }
        return ledgeCategories[noticeType]
    }

    /// A shrine notice's `type` (none for a plain pin) and `ref` (what it's about), read from the store.
    static func shrineNotice(_ id: String, host: CoreHost) -> (type: String?, ref: String)? {
        guard let item = try? host.core.openItem(id: id), item.kind == "shrine_notice",
              let data = item.body?.data(using: .utf8),
              let body = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any],
              let ref = body["ref"] as? String, !ref.isEmpty else { return nil }
        return (body["type"] as? String, ref)
    }

    /// request 525: whether a notice is about a drawing: it says so, or its pin is one.
    static func aboutDrawing(_ notice: (type: String?, ref: String), host: CoreHost) -> Bool {
        if notice.type == "drawing" { return true }
        guard notice.type == nil, let item = try? host.core.openItem(id: notice.ref), item.kind == "pin",
              let data = item.body?.data(using: .utf8),
              let body = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any] else { return false }
        return body["type"] as? String == "drawing"
    }

    static func reply(_ text: String, replyTo: String?, host: CoreHost) throws {
        var body: [String: Any] = ["type": "text", "text": text]
        if let replyTo { body["replyTo"] = replyTo }
        let json = String(decoding: try JSONSerialization.data(withJSONObject: body), as: UTF8.self)
        try host.sendFromExtension(kind: "chat", json: json)
    }

    /// How the last push went, without any content (a debug screen and the simulator run read it).
    static func recordPush(_ handled: CoreHost.PushHandled, appGroup: String = "group.love.ilov3u.app") {
        let record: [String: Any] = [
            "at": Date().timeIntervalSince1970,
            "seconds": handled.seconds,
            "rounds": handled.rounds,
            "peakMB": Double(handled.peakMemory) / 1_048_576,
            "opened": handled.outcome?.opened ?? false,
            "failure": handled.failure ?? "",
        ]
        UserDefaults(suiteName: appGroup)?.set(record, forKey: "lastPush")
    }
}
#endif

/// lists/83: one candle a day without plus, wherever it's lit (shared/limits.js candleAllowed): the
/// ledge in the app, or "light one back" on the lock screen. The app tells this side whether limits
/// are on and whether this person has plus, and the day it last lit one; this side writes that day
/// too. With limits off (every build today) nothing is written and every candle lights.
enum CandleLimit {
    struct Reached: Error {}
    private static let key = "limits"
    private static var defaults: UserDefaults? { UserDefaults(suiteName: "group.love.ilov3u.app") }
    static func today(_ now: Date = Date()) -> String {
        let parts = Calendar.current.dateComponents([.year, .month, .day], from: now)
        return String(format: "%04d-%02d-%02d", parts.year ?? 0, parts.month ?? 0, parts.day ?? 0)
    }
    static func remember(on: Bool, plus: Bool, candleDay: String?) {
        var value = defaults?.dictionary(forKey: key) ?? [:]
        value["on"] = on
        value["plus"] = plus
        if let candleDay { value["candleDay"] = candleDay }
        defaults?.set(value, forKey: key)
    }
    static func allows(_ now: Date = Date()) -> Bool {
        guard let value = defaults?.dictionary(forKey: key), value["on"] as? Bool == true, value["plus"] as? Bool != true else { return true }
        return value["candleDay"] as? String != today(now)
    }
    static func lit(_ now: Date = Date()) {
        guard var value = defaults?.dictionary(forKey: key), value["on"] as? Bool == true else { return }
        value["candleDay"] = today(now)
        defaults?.set(value, forKey: key)
    }
}
