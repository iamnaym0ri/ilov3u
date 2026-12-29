import Foundation
import Ilov3uKit
import WidgetKit

// The widget's timeline, all from this phone: the partner's name, the signals the two of them made and the partner's latest
// signal from the core's store, and how the last presses went (the App Group). The store is opened once per timeline. What
// ends by itself ("sent", "tap again", "mochi: a hug") has an entry at the moment it ends.

struct SignalsWidgetEntry: TimelineEntry {
    var date: Date
    var tiles: [SignalsWidgetItem]
    /// The partner's name, when the store says it.
    var name: String?
    /// False until the app has been opened once on this phone and the two of them are joined.
    var isSetUp = true
    var moments: [SignalsWidgetMoment] = []
    /// Theirs, for six hours: "a hug".
    var received: String?

    func state(of tile: SignalsWidgetItem) -> SignalsWidgetMoment.State? { moments.last { $0.id == tile.id }?.shown(at: date) }
}

/// What the store says, read once.
struct SignalsWidgetFacts {
    var name: String?
    var isSetUp = false
    var catalogue: [SignalsWidgetNamed] = []
    var received: (said: String, until: Date)?
    /// Items of this phone still on their way; nil when the store can't say.
    var waiting: Set<String>?

    static let shownFor: TimeInterval = 6 * 3600

    static func read(now: Date = Date()) -> SignalsWidgetFacts {
        var facts = SignalsWidgetFacts()
        facts.isSetUp = AppAPI.isSetUp
        guard facts.isSetUp, let host = WidgetStore.host() else { return facts }
        // A store that can't be read just now (the phone was only just turned on) isn't the same as not being joined.
        if let status = try? host.core.status(), !status.joined { facts.isSetUp = false }
        facts.waiting = (try? host.core.sending()).map { Set($0.map(\.id)) }
        guard let snapshot = RustCore.snapshot(host) else { return facts }
        facts.name = snapshot.partnerName.flatMap { $0.isEmpty ? nil : $0 }
        facts.catalogue = SignalsWidgetNamed.catalogue(snapshot)
        if snapshot.locked != true { facts.received = latest(host, now: now) }
        return facts
    }

    /// Their latest signal, also when a message came after it. Nothing while notifications are locked.
    private static func latest(_ host: CoreHost, now: Date) -> (said: String, until: Date)? {
        guard let items = try? host.core.itemsWhere(kinds: ["signal"], since: nil, limit: 40, before: nil),
              let item = items.filter({ !$0.mine && $0.state == "open" }).max(by: { $0.place < $1.place }) else { return nil }
        let until = Date(timeIntervalSince1970: TimeInterval(item.createdAt)).addingTimeInterval(shownFor)
        guard until > now, let text = item.body,
              let body = try? JSONSerialization.jsonObject(with: Data(text.utf8)) as? [String: Any],
              let key = body["signal"] as? String else { return nil }
        guard let said = SignalsWidgetSignal(rawValue: key)?.said ?? body["name"] as? String, !said.isEmpty else { return nil }
        return (said, until)
    }
}

struct SignalsWidgetProvider: TimelineProvider {
    func placeholder(in context: Context) -> SignalsWidgetEntry {
        SignalsWidgetEntry(date: Date(), tiles: SignalsWidgetItem.tiles([], count: Self.count(context), catalogue: []))
    }

    func getSnapshot(in context: Context, completion: @escaping (SignalsWidgetEntry) -> Void) {
        var entry = Self.entry(context, facts: SignalsWidgetFacts.read(), moments: [], at: Date())
        // The gallery always shows it as it will look.
        if context.isPreview {
            entry.isSetUp = true
            entry.received = nil
        }
        completion(entry)
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<SignalsWidgetEntry>) -> Void) {
        let now = Date()
        let facts = SignalsWidgetFacts.read(now: now)
        if let waiting = facts.waiting { SignalsWidgetMemory.settle(waiting: waiting, now: now) }
        let moments = SignalsWidgetMemory.moments().sorted { $0.at < $1.at }
        var dates = moments.flatMap(\.changes)
        if let received = facts.received { dates.append(received.until) }
        let entries = ([now] + Set(dates).filter { $0 > now }.sorted()).map { Self.entry(context, facts: facts, moments: moments, at: $0) }
        // The app and every push reload it; this is for a name or a signal that came without either, and for a press that
        // never came to an end.
        var next = now.addingTimeInterval(facts.isSetUp ? 3 * 3600 : 15 * 60)
        for moment in moments where moment.shown(at: now) == .sending { next = min(next, moment.changes[0].addingTimeInterval(1)) }
        completion(Timeline(entries: entries, policy: .after(next)))
    }

    private static func count(_ context: Context) -> Int { context.family == .systemMedium ? 6 : 4 }

    private static func entry(_ context: Context, facts: SignalsWidgetFacts, moments: [SignalsWidgetMoment], at date: Date) -> SignalsWidgetEntry {
        let count = Self.count(context), chosen = WidgetSignals.saved()
        return SignalsWidgetEntry(date: date, tiles: SignalsWidgetItem.tiles(count == 6 ? chosen.six : chosen.four, count: count, catalogue: facts.catalogue),
                                  name: facts.name, isSetUp: facts.isSetUp, moments: moments,
                                  received: facts.received.flatMap { $0.until > date ? $0.said : nil })
    }
}
