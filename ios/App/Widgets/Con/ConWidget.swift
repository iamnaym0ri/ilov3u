import SwiftUI
import WidgetKit

// The "Next con" widget: a ticket counting down to the next time the two of them meet.
// Same kind as before ("NextConWidget"), so a widget already on a Home Screen keeps working.
//
// Data (phase 4b): the space's sealed "next meeting" and "together since" items, from the core's
// store on this phone (Shared/Core.swift, `widgetSnapshot()`); nothing comes from a plain route. A
// meeting is the ticket; its time is the doors-open clock on the day. With locked notifications
// the widget shows a neutral face.
//
// Timeline: the countdown only changes at midnights (a day goes by, a meeting's day starts or
// ends; the 48-hour clock also starts at a midnight) and at the meeting's time, so there is an
// entry at each of those for the next two weeks; everything in between moves by itself (system
// timers). The Lock Screen ring adds an entry an hour in the last 48 hours. A new meeting reloads
// the widget (the app, and the widgets' push); otherwise it reads the store again every hour.

struct ConWidget: Widget {
    static let kind = "NextConWidget"

    var body: some WidgetConfiguration {
        // A new meeting wakes it with the widgets' push (iOS 26, Notes/NotesWidgetPush.swift; the
        // render lab builds without the core and the Notes folder).
        #if canImport(Ilov3uKit)
        if #available(iOS 26.0, *) {
            return base.pushHandler(NotesWidgetPushHandler.self)
        } else {
            return base
        }
        #else
        return base
        #endif
    }

    private var base: some WidgetConfiguration {
        StaticConfiguration(kind: Self.kind, provider: ConWidgetProvider()) { entry in
            ConWidgetView(entry: entry)
        }
        .configurationDisplayName("Next meeting")
        .description("A ticket to the next time you two meet, counting down live.")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge,
                            .accessoryRectangular, .accessoryCircular, .accessoryInline])
        .contentMarginsDisabled()
    }
}

struct ConWidgetEntry: TimelineEntry {
    enum State: Equatable {
        case ready
        /// The app hasn't handed the widgets their key yet.
        case notSetUp
        /// Set up, but the phone's space isn't joined yet (first moments).
        case waiting
        /// Locked notifications: a neutral face, nothing about the two of them.
        case locked
    }

    let date: Date
    let feed: ConWidgetFeed
    let state: State
    var relevance: TimelineEntryRelevance?

    /// Which day together this entry's day is ("together since" is day 1), when it's set and not in the future.
    var togetherDays: Int? {
        guard state == .ready, let since = feed.togetherSince else { return nil }
        let days = since.days(to: ConWidgetDay(containing: date))
        return days >= 0 ? days + 1 : nil
    }
}

enum ConWidgetTimeline {
    static let horizonDays = 14

    /// The moments the widget needs a fresh face: now, every midnight for two weeks, any
    /// doors-open time, and (Lock Screen ring only) each hour of the last 48 before a con.
    static func dates(for feed: ConWidgetFeed, from now: Date, ringHours: Bool) -> [Date] {
        let today = ConWidgetDay(containing: now)
        let horizon = today.adding(horizonDays).start
        var dates = [now]
        for offset in 1...horizonDays { dates.append(today.adding(offset).start) }
        for event in feed.events {
            if let doors = event.opensAt, doors > now, doors < horizon { dates.append(doors) }
        }
        if ringHours, let next = feed.events.first(where: { $0.start > now }) {
            let left = next.start.timeIntervalSince(now)
            if left <= 48 * 3600 + 3600 {
                var hour = next.start.addingTimeInterval(-48 * 3600)
                while hour < next.start.addingTimeInterval(-3600) {
                    if hour > now { dates.append(hour) }
                    hour.addTimeInterval(3600)
                }
                // The last hour runs as a live mm:ss clock.
                dates.append(next.start.addingTimeInterval(-3600))
            }
        }
        return Array(Set(dates)).sorted()
    }

    static func entries(for feed: ConWidgetFeed, state: ConWidgetEntry.State, from now: Date, ringHours: Bool) -> [ConWidgetEntry] {
        guard state == .ready else { return [ConWidgetEntry(date: now, feed: feed, state: state)] }
        return dates(for: feed, from: now, ringHours: ringHours).map { date in
            ConWidgetEntry(date: date, feed: feed, state: state, relevance: relevance(feed, at: date))
        }
    }

    /// For Smart Stacks: up top while a con is on or about to start.
    static func relevance(_ feed: ConWidgetFeed, at date: Date) -> TimelineEntryRelevance {
        let moment = ConWidgetMoment(events: feed.events, at: date)
        let until = moment.today.adding(1).start.timeIntervalSince(date)
        switch moment.countdown {
        case .today?, .on?: return TimelineEntryRelevance(score: 100, duration: until)
        case .hours?: return TimelineEntryRelevance(score: 70, duration: until)
        case .days(let days)? where days <= 7: return TimelineEntryRelevance(score: 30, duration: until)
        default: return TimelineEntryRelevance(score: 5, duration: until)
        }
    }
}

struct ConWidgetProvider: TimelineProvider {
    func placeholder(in context: Context) -> ConWidgetEntry {
        ConWidgetEntry(date: Date(), feed: .sample(Date()), state: .ready)
    }

    func getSnapshot(in context: Context, completion: @escaping (ConWidgetEntry) -> Void) {
        let now = Date()
        if context.isPreview {
            completion(ConWidgetEntry(date: now, feed: .sample(now), state: .ready))
            return
        }
        let (feed, state) = Self.current(now: now)
        completion(ConWidgetEntry(date: now, feed: feed, state: state))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<ConWidgetEntry>) -> Void) {
        let family = context.family
        Task {
            let now = Date()
            let (feed, state) = Self.current(now: now)
            let entries = ConWidgetTimeline.entries(for: feed, state: state, from: now, ringHours: family == .accessoryCircular)
            completion(Timeline(entries: entries, policy: .after(now.addingTimeInterval(60 * 60))))
        }
    }

    /// The next meeting and "together since", from the core's store on this phone.
    static func current(now: Date) -> (ConWidgetFeed, ConWidgetEntry.State) {
        ConWidgetDay.utcOffset = TimeInterval(TimeZone.current.secondsFromGMT(for: now))
        #if canImport(Ilov3uKit)
        guard let host = RustCore.extensionHost() else { return (ConWidgetFeed(events: []), .notSetUp) }
        guard let snapshot = RustCore.snapshot(host), snapshot.joined == true else { return (ConWidgetFeed(events: []), .waiting) }
        return Self.feed(snapshot, now: now)
        #else
        return (ConWidgetFeed(events: []), .notSetUp)
        #endif
    }

    /// The feed and state for a core snapshot: nothing while notifications are locked.
    static func feed(_ snapshot: CoreSnapshot, now: Date) -> (ConWidgetFeed, ConWidgetEntry.State) {
        guard let feed = ConWidgetFeed.fromCore(snapshot, now: now) else { return (ConWidgetFeed(events: []), .locked) }
        return (feed, .ready)
    }
}

extension ConWidgetFeed {
    /// For the widget gallery: three made-up events, placed around today.
    static func sample(_ now: Date) -> ConWidgetFeed {
        let today = ConWidgetDay(containing: now)
        func event(_ id: String, _ title: String, _ from: Int, _ days: Int, _ venue: String, _ tags: [String], hers: Bool) -> ConWidgetEvent {
            ConWidgetEvent(id: id, title: title, first: today.adding(from), last: today.adding(from + days - 1),
                           venue: venue, city: "", tags: tags, hers: hers, link: nil, opensAt: nil)
        }
        return ConWidgetFeed(events: [
            event("sample-fair", "Spring Fair", 9, 3, "Riverside Hall", ["music", "food"], hers: true),
            event("sample-comics", "Comic Weekend", 16, 3, "City Expo Centre", ["comics", "games"], hers: true),
            event("sample-market", "Craft Market", 24, 2, "Hall 2, City Expo Centre", ["crafts", "artist alley"], hers: false),
        ])
    }
}
