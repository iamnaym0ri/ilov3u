import SwiftUI
import WidgetKit

// The Note jar widget's timeline: the jar's new notes and the lock, from the core's store on this
// phone (phase 4b: nothing from a plain route), read again about every half hour and whenever the
// app or a push reloads the widgets.

struct AppEntry: TimelineEntry {
    let date: Date
    /// False until the app has been opened once and handed the widgets their key.
    let isSetUp: Bool
    /// New notes in this person's jar (the core's store), nil when unknown.
    var jarFresh: Int? = nil
    /// Locked notifications: the widgets show no words and no counts of the notes.
    var locked: Bool = false
}

struct AppProvider: TimelineProvider {
    func placeholder(in context: Context) -> AppEntry {
        AppEntry(date: Date(), isSetUp: true, jarFresh: 2)
    }

    func getSnapshot(in context: Context, completion: @escaping (AppEntry) -> Void) {
        if context.isPreview {
            completion(placeholder(in: context))
            return
        }
        completion(Self.entry(now: Date()))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<AppEntry>) -> Void) {
        let now = Date()
        completion(Timeline(entries: [Self.entry(now: now)], policy: .after(now.addingTimeInterval(30 * 60))))
    }

    static func entry(now: Date) -> AppEntry {
        let core = Self.core()
        return AppEntry(date: now, isSetUp: AppAPI.isSetUp, jarFresh: core.fresh, locked: core.locked)
    }

    /// The jar's new notes and the lock, from the core's store (one host for both).
    static func core() -> (fresh: Int?, locked: Bool) {
        guard let host = RustCore.extensionHost() else { return (nil, false) }
        let locked = RustCore.snapshot(host)?.locked ?? false
        return (locked ? nil : RustCore.jarFresh(host), locked)
    }
}
