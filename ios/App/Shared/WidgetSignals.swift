import Foundation
import WidgetKit

// Which signals the "little signals" widget shows: chosen in the app's signal selector, apart for the small widget (four) and the
// medium one (six), and kept in the App Group as ids only, never a name or a word. An id is one of the seven's key
// ("hug") or the item id of a signal the two of them made. Target membership: App (ToolsPlugin) and Widgets.

struct WidgetSignals: Equatable {
    /// Empty: nothing was ever chosen.
    var four: [String] = []
    var six: [String] = []

    /// The widget's kind on every Home Screen so far; it never changes.
    static let kind = "ThinkingOfYouWidget"
    /// The seven, in the order an empty place takes them (shared/taps.js).
    static let seven = ["thinking", "love", "hug", "kiss", "miss", "night", "eat"]

    private static let key = "widgetSignals"
    /// What the widgets themselves keep: how the last presses went, and which note the jar gave last (ids and times).
    static let momentsKey = "signalsWidget.moments"
    static let pulledKey = "noteJar.pulled"

    // MARK: kept

    static func saved(in defaults: UserDefaults? = AppGroup.defaults) -> WidgetSignals {
        let kept = defaults?.dictionary(forKey: key) ?? [:]
        return WidgetSignals(four: clean(kept["four"] as? [Any] ?? [], most: 4), six: clean(kept["six"] as? [Any] ?? [], most: 6))
    }

    /// Saves what is given; a list left out stays as it was. Returns what's saved now.
    @discardableResult
    static func save(four: [Any]?, six: [Any]?, in defaults: UserDefaults? = AppGroup.defaults) -> WidgetSignals {
        var now = saved(in: defaults)
        if let four { now.four = clean(four, most: 4) }
        if let six { now.six = clean(six, most: 6) }
        defaults?.set(["four": now.four, "six": now.six], forKey: key)
        return now
    }

    /// They belong to the space: gone with it (signing out, leaving, "delete what's on this phone").
    static func forget() {
        for name in [key, momentsKey, pulledKey] { AppGroup.defaults?.removeObject(forKey: name) }
        WidgetCenter.shared.reloadTimelines(ofKind: kind)
    }

    // MARK: the pure part

    /// Only strings, none empty or longer than 80, none twice, and no more than the widget has places.
    static func clean(_ list: [Any], most: Int) -> [String] {
        var kept: [String] = []
        for case let id as String in list where kept.count < most && !id.isEmpty && id.count <= 80 && !kept.contains(id) {
            kept.append(id)
        }
        return kept
    }

    /// What stands in each of a widget's places. An id that isn't there just now (deleted, hidden, notifications locked, a store that
    /// can't be read) leaves its place to the next free one of the seven; the saved choice stays, so it comes back by itself.
    static func places(_ chosen: [String], count: Int, own: [String]) -> [String] {
        let there = Set(seven + own)
        var places: [String?] = chosen.prefix(count).map { there.contains($0) ? $0 : nil }
        while places.count < count { places.append(nil) }
        let taken = Set(places.compactMap { $0 })
        var free = seven.filter { !taken.contains($0) }
        return places.compactMap { place -> String? in
            if let place { return place }
            return free.isEmpty ? nil : free.removeFirst()
        }
    }
}
