import SwiftUI
import WidgetKit
#if canImport(Ilov3uKit)
import Ilov3uKit
#endif

// The Stats widget (phase 5c, optional, free): this week's counts for each of them, the streak of
// days both sent something and the days together. Counts only, worked out on this phone from the
// space's items by the core (Ilov3uKit StatsCard, the same numbers as the app's "our stats" page);
// the server keeps no stats. With locked notifications it shows a neutral face.
//
// Timeline: the numbers change when something is sent (the app reloads the widgets) and at
// midnight (a new day, a new week on Mondays); otherwise it reads the store again every hour.

struct StatsWidget: Widget {
    static let kind = "StatsWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: Self.kind, provider: StatsWidgetProvider()) { entry in
            StatsWidgetView(entry: entry)
        }
        .configurationDisplayName("Our stats")
        .description("This week’s messages and signals, your streak and your days together.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular])
    }
}

/// What the widget shows: plain numbers, so the gallery and the tests can make one without the core.
struct StatsWidgetNumbers: Equatable {
    var mine: Int
    var theirs: Int
    var messages: Int
    var signals: Int
    var letters: Int
    var streak: Int
    var streakToday: Bool
    var daysTogether: Int?

    static let sample = StatsWidgetNumbers(mine: 34, theirs: 41, messages: 52, signals: 19, letters: 4, streak: 12, streakToday: true, daysTogether: 418)

    #if canImport(Ilov3uKit)
    init(_ card: StatsCard) {
        let week = card.thisWeek
        mine = week.mine.total
        theirs = week.theirs.total
        messages = week.mine.messages + week.theirs.messages
        signals = week.mine.signals + week.theirs.signals
        letters = week.mine.letters + week.theirs.letters + week.mine.notes + week.theirs.notes
        streak = card.streak
        streakToday = card.streakToday
        daysTogether = card.daysTogether
    }
    #endif

    init(mine: Int, theirs: Int, messages: Int, signals: Int, letters: Int, streak: Int, streakToday: Bool, daysTogether: Int?) {
        self.mine = mine
        self.theirs = theirs
        self.messages = messages
        self.signals = signals
        self.letters = letters
        self.streak = streak
        self.streakToday = streakToday
        self.daysTogether = daysTogether
    }
}

struct StatsWidgetEntry: TimelineEntry {
    enum State: Equatable { case ready, notSetUp, locked }
    let date: Date
    let numbers: StatsWidgetNumbers?
    let state: State
}

struct StatsWidgetProvider: TimelineProvider {
    func placeholder(in context: Context) -> StatsWidgetEntry {
        StatsWidgetEntry(date: Date(), numbers: .sample, state: .ready)
    }

    func getSnapshot(in context: Context, completion: @escaping (StatsWidgetEntry) -> Void) {
        let now = Date()
        completion(context.isPreview ? StatsWidgetEntry(date: now, numbers: .sample, state: .ready) : Self.current(now: now))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<StatsWidgetEntry>) -> Void) {
        Task {
            let now = Date()
            let midnight = Calendar.current.startOfDay(for: now.addingTimeInterval(86_400))
            let next = min(midnight, now.addingTimeInterval(60 * 60))
            completion(Timeline(entries: [Self.current(now: now)], policy: .after(next)))
        }
    }

    /// The numbers from the core's store on this phone (nothing while notifications are locked).
    static func current(now: Date) -> StatsWidgetEntry {
        #if canImport(Ilov3uKit)
        guard let host = RustCore.extensionHost(), RustCore.joined(host) else { return StatsWidgetEntry(date: now, numbers: nil, state: .notSetUp) }
        if CardItem.isLocked(host.core) { return StatsWidgetEntry(date: now, numbers: nil, state: .locked) }
        guard let card = try? StatsCard.load(core: host.core, now: now) else { return StatsWidgetEntry(date: now, numbers: nil, state: .notSetUp) }
        return StatsWidgetEntry(date: now, numbers: StatsWidgetNumbers(card), state: .ready)
        #else
        return StatsWidgetEntry(date: now, numbers: nil, state: .notSetUp)
        #endif
    }
}

struct StatsWidgetView: View {
    @Environment(\.widgetFamily) private var family
    let entry: StatsWidgetEntry

    var body: some View {
        Group {
            if let numbers = entry.numbers, entry.state == .ready {
                switch family {
                case .accessoryRectangular: rectangular(numbers)
                case .systemMedium: medium(numbers)
                default: small(numbers)
                }
            } else {
                neutral
            }
        }
        .widgetURL(URL(string: "ilov3u://open/world/me/stats"))
        .appContainer(family)
    }

    private var neutral: some View {
        VStack(spacing: 6) {
            Text("our stats").font(AppTheme.rounded(15, .semibold)).foregroundStyle(AppTheme.plum)
            Text(entry.state == .locked ? "Open ilov3u to see them" : "Open ilov3u once to start")
                .font(AppTheme.rounded(12)).foregroundStyle(AppTheme.soft).multilineTextAlignment(.center)
        }
    }

    private func streakLine(_ n: StatsWidgetNumbers) -> String {
        n.streak == 0 ? "no streak yet" : n.streak == 1 ? "1 day in a row" : "\(n.streak) days in a row"
    }

    private func small(_ n: StatsWidgetNumbers) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("this week").font(AppTheme.rounded(12, .semibold)).foregroundStyle(AppTheme.soft)
            HStack(alignment: .firstTextBaseline, spacing: 10) {
                count(n.mine, "you")
                count(n.theirs, "them")
            }
            Spacer(minLength: 0)
            Text(streakLine(n)).font(AppTheme.rounded(12, .medium)).foregroundStyle(n.streakToday ? AppTheme.heart : AppTheme.plum)
            if let days = n.daysTogether { Text("day \(days) together").font(AppTheme.rounded(11)).foregroundStyle(AppTheme.soft) }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }

    private func medium(_ n: StatsWidgetNumbers) -> some View {
        HStack(alignment: .top, spacing: 16) {
            small(n)
            VStack(alignment: .leading, spacing: 4) {
                Text("both of you").font(AppTheme.rounded(12, .semibold)).foregroundStyle(AppTheme.soft)
                line(n.messages, "messages")
                line(n.signals, "signals")
                line(n.letters, "letters and notes")
                Spacer(minLength: 0)
                AppTheme.mark
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        }
    }

    private func rectangular(_ n: StatsWidgetNumbers) -> some View {
        VStack(alignment: .leading, spacing: 1) {
            Text("this week: you \(n.mine), them \(n.theirs)").font(.system(size: 13, weight: .semibold))
            Text(streakLine(n)).font(.system(size: 12))
            if let days = n.daysTogether { Text("day \(days) together").font(.system(size: 12)) }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private func count(_ value: Int, _ who: String) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            Text("\(value)").font(AppTheme.rounded(28, .bold)).foregroundStyle(AppTheme.plum).minimumScaleFactor(0.5).lineLimit(1)
            Text(who).font(AppTheme.rounded(11)).foregroundStyle(AppTheme.soft)
        }
    }

    private func line(_ value: Int, _ what: String) -> some View {
        Text("\(value) \(what)").font(AppTheme.rounded(13)).foregroundStyle(AppTheme.plum)
    }
}
