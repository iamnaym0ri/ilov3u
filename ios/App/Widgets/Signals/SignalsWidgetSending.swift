import Foundation
import Ilov3uKit
import WidgetKit

// What happens when a signal is pressed: the core in the widget's own process seals it and sends it with the phone's
// extension key (ENCRYPTION.md §6), and how it went is remembered in the App Group for the timeline the system reloads
// straight after. Every signal has its own moment, with its own beginning and end: a reload in the middle of it (a push, the other
// size, a second signal) draws the same thing again.

/// One press, as the widget shows it for a little while.
struct SignalsWidgetMoment: Codable, Hashable {
    enum State: String, Codable { case sending, sent, failed }

    /// The signal's key, or an own signal's id.
    var id: String
    var at: Date
    var state: State
    /// The item that carries it, once it waits in the store. A second try sends this one, never another.
    var item: String?
    /// The item is from an earlier press, whose "tap again" was over when this one began.
    var isEarlier = false

    static let sendingFor: TimeInterval = 30
    /// About six seconds on the screen: the reload takes a moment.
    static let sentFor: TimeInterval = 7
    static let failedFor: TimeInterval = 10 * 60

    /// What it looks like at a time. A press that never came to an end (the system stopped the widget) didn't go, as far as anyone knows.
    func shown(at now: Date) -> State? {
        let age = now.timeIntervalSince(at)
        guard age > -5 else { return nil }
        switch state {
        case .sending: return age < Self.sendingFor ? .sending : (age < Self.failedFor ? .failed : nil)
        case .sent: return age < Self.sentFor ? .sent : nil
        case .failed: return age < Self.failedFor ? .failed : nil
        }
    }

    /// When that changes.
    var changes: [Date] {
        switch state {
        case .sending: return [at.addingTimeInterval(Self.sendingFor), at.addingTimeInterval(Self.failedFor)]
        case .sent: return [at.addingTimeInterval(Self.sentFor)]
        case .failed: return [at.addingTimeInterval(Self.failedFor)]
        }
    }
}

enum SignalsWidgetMemory {
    private static let lock = NSLock()

    static func moments() -> [SignalsWidgetMoment] {
        guard let data = AppGroup.defaults?.data(forKey: WidgetSignals.momentsKey) else { return [] }
        return (try? JSONDecoder().decode([SignalsWidgetMoment].self, from: data)) ?? []
    }

    private static func keep(_ moments: [SignalsWidgetMoment]) {
        guard let data = try? JSONEncoder().encode(moments) else { return }
        AppGroup.defaults?.set(data, forKey: WidgetSignals.momentsKey)
    }

    /// A press begins. Nil when the same signal is on its way already, or went a moment ago: a double tap is one signal. If the
    /// one before it didn't go, its item comes along.
    static func begin(_ id: String, now: Date = Date()) -> SignalsWidgetMoment? {
        lock.lock(); defer { lock.unlock() }
        let all = moments(), last = all.first { $0.id == id }
        switch last?.shown(at: now) {
        case .sending: return nil
        case .sent where now.timeIntervalSince(last?.at ?? now) < 3: return nil
        default: break
        }
        var press = SignalsWidgetMoment(id: id, at: now, state: .sending)
        if let last, last.state != .sent {
            press.item = last.item
            press.isEarlier = last.isEarlier || last.shown(at: now) != .failed
        }
        // One that didn't go is remembered for as long as its item waits, however long ago that was.
        keep(all.filter { $0.id != id && ($0.shown(at: now) != nil || ($0.state != .sent && $0.item != nil)) } + [press])
        return press
    }

    private static func change(_ id: String, _ change: (inout SignalsWidgetMoment) -> Void) {
        lock.lock(); defer { lock.unlock() }
        var all = moments()
        guard let i = all.firstIndex(where: { $0.id == id }) else { return }
        change(&all[i])
        keep(all)
    }

    static func carry(_ id: String, item: String) {
        change(id) { moment in
            moment.item = item
            moment.isEarlier = false
        }
    }

    static func finish(_ id: String, sent: Bool, now: Date = Date()) {
        change(id) { moment in
            moment.at = now
            moment.state = sent ? .sent : .failed
        }
    }

    /// The app has sent what a widget couldn't: those that "didn't go" and whose item no longer waits are over.
    static func settle(waiting: Set<String>, now: Date) {
        lock.lock(); defer { lock.unlock() }
        let all = moments()
        let left = all.filter { moment in
            guard moment.state != .sent, moment.shown(at: now) != .sending, let item = moment.item else { return true }
            return waiting.contains(item)
        }
        if left.count != all.count { keep(left) }
    }
}

enum SignalsWidgetSender {
    /// Sends one signal and remembers how it went. Never throws: the widget shows it.
    static func send(_ id: String) async {
        guard let press = SignalsWidgetMemory.begin(id) else { return }
        // Another signal doesn't wait for this one.
        let went = await WidgetStore.run { deliver(press) }
        SignalsWidgetMemory.finish(id, sent: went)
        if went, SignalsWidgetSignal(rawValue: id) != nil { LocalStore.markTapSent(id) }
        // Nothing else happens before the widget may say so: the timeline that follows reads the store that is open already.
        // The system reloads the widget that was pressed; a second one, of the other size, wouldn't know.
        WidgetCenter.shared.reloadTimelines(ofKind: SignalsWidget.kind)
    }

    /// True only when the server has it: nothing of it waits in the store any more.
    private static func deliver(_ press: SignalsWidgetMoment) -> Bool {
        guard let host = WidgetStore.host(), RustCore.joined(host) else { return false }
        do {
            let item: String
            if let old = press.item, try waits(old, host) {
                try host.core.sendAgain(id: old)
                item = old
            } else if press.item != nil, !press.isEarlier {
                // "tap again" was still there, and the app had sent it meanwhile
                return true
            } else {
                item = try RustCore.queueSignal(press.id, host: host)
                SignalsWidgetMemory.carry(press.id, item: item)
            }
            _ = try? host.sendQueued(itemId: item, timeout: 12)
            return try !waits(item, host)
        } catch {
            return false
        }
    }

    private static func waits(_ item: String, _ host: CoreHost) throws -> Bool {
        try host.core.sending().contains { $0.id == item }
    }
}
