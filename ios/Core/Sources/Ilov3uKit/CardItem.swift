import Foundation

/// What a notification card shows (ios/App/NotificationContent), read from the core's store: a
/// little note, a letter, a jar note or a signal. The push only says which item; the words come
/// from the item the notification service extension opened (CoreHost.handlePush), or that the
/// card fetches (a long letter: CoreHost.fetchFromExtension).
///
/// With locked notifications on (ENCRYPTION.md decision 5), `CardItem.locked` is all a card gets
/// until Face ID says it's this person: no kind, no words, no name.
public struct CardItem: Equatable {
    public enum Kind: String, Equatable { case note, letter, jar, signal }

    public var id: String
    public var kind: Kind
    public var title: String?
    public var text: String
    /// The writer's name ("your partner" when the phone doesn't know it).
    public var from: String
    /// A letter's own kind: "birthday", "open_when" or "note".
    public var letterKind: String?
    public var openWhen: String?
    public var paper: String?
    /// When it was written.
    public var writtenAt: Date
    /// A dated letter that isn't open yet.
    public var lockedUntil: Date?
    /// The words aren't on this phone yet (a long letter: fetch it).
    public var waiting: Bool
    /// A jar note's feelings, and the line the jar's paper shows for them.
    public var feelings: [String]
    /// A signal's key, and the signal it answers.
    public var signal: String?
    public var answers: String?
    public var mine: Bool

    /// The jar paper's line for a note's feelings (src/shared/jar.js jarLabel).
    public var jarLabel: String {
        let labels = [
            "happy": "for the cute days", "content": "for the comfy days", "excited": "for the can’t-sit-still days",
            "sad": "for the heavy days", "angry": "for the grr days", "anxious": "for the 47-tabs-open days",
            "overwhelmed": "for the too-loud days", "playful": "for the little-menace days",
        ]
        return (feelings.count == 1 ? labels[feelings[0]] : nil) ?? "a little note, just for u"
    }

    public var isSealedByDate: Bool { (lockedUntil ?? .distantPast) > Date() }

    /// The card for a store item, or nil when it isn't one a card shows (a chat message, a
    /// reaction or opened mark, a deleted or viewed item). An item still waiting for its words
    /// has no kind yet (the kind is sealed with them): `kind` is the notification's word for it.
    public static func from(_ item: CoreItem, partnerName: String?, kind hint: String? = nil, now: Date = Date()) -> CardItem? {
        guard ["open", "waiting", "held"].contains(item.state) else { return nil }
        guard let raw = item.kind ?? (item.state == "open" ? nil : hint), let kind = Kind(rawValue: raw) else { return nil }
        let body = (item.body.flatMap { try? JSONSerialization.jsonObject(with: Data($0.utf8)) } as? [String: Any]) ?? [:]
        let text = { (key: String) -> String? in
            guard let value = (body[key] as? String)?.trimmingCharacters(in: .whitespacesAndNewlines), !value.isEmpty else { return nil }
            return value
        }
        let name = partnerName?.trimmingCharacters(in: .whitespacesAndNewlines)
        let visible = item.visibleAt.map { Date(timeIntervalSince1970: TimeInterval($0)) }
        return CardItem(
            id: item.id,
            kind: kind,
            title: text("title"),
            text: text("text") ?? "",
            from: item.mine ? "you" : ((name?.isEmpty == false ? name : nil) ?? "your partner"),
            letterKind: kind == .letter ? (text("kind") ?? "note") : nil,
            openWhen: text("openWhen"),
            paper: text("paper"),
            writtenAt: Date(timeIntervalSince1970: TimeInterval(item.createdAt)),
            lockedUntil: visible.flatMap { $0 > now ? $0 : nil },
            waiting: item.state != "open",
            feelings: (body["feelings"] as? [String]) ?? [],
            signal: text("signal"),
            answers: text("answers"),
            mine: item.mine)
    }

    /// The card for `id` from the store, or nil (see `from`). It doesn't look at locked
    /// notifications: ask `isLocked` first, and with them on, load only after Face ID.
    public static func load(id: String, core: Core, partnerName: String?, kind hint: String? = nil) throws -> CardItem? {
        guard let item = try core.openItem(id: id) else { return nil }
        return from(item, partnerName: partnerName, kind: hint)
    }

    /// Locked notifications are on (or the store can't say): the card shows nothing until Face ID.
    public static func isLocked(_ core: Core) -> Bool {
        (try? core.lockedNotifications()) ?? true
    }

    /// The neutral words a locked card shows (the push's own fallback).
    public static let lockedWords = "something new ♡"
}
