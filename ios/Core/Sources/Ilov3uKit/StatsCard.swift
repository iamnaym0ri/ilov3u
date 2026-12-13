import Foundation

/// The Stats widget's numbers (phase 5c, MIGRATION-MAP section 7): counts only, worked out on this
/// phone from the space's items (ilov3u-core stats.rs, the same call the app's "our stats" page
/// makes), never by the server. What each of them sent this week (Monday to today, on this phone's
/// day) and all time, the days together and the streak of days both sent something.
public struct StatsCard: Decodable, Equatable {
    public struct Tally: Decodable, Equatable {
        public var messages: Int
        public var signals: Int
        /// Signals by which one ("hug", or a named signal's name).
        public var bySignal: [String: Int]
        public var letters: Int
        public var notes: Int
        public var jarNotes: Int

        /// Everything counted, for a widget's one big number.
        public var total: Int { messages + signals + letters + notes + jarNotes }
    }

    public struct Pair: Decodable, Equatable {
        public var mine: Tally
        public var theirs: Tally
    }

    public struct Games: Decodable, Equatable {
        public struct Wins: Decodable, Equatable {
            public var mine: Int
            public var theirs: Int
        }
        public var played: Int
        public var wins: Wins
    }

    /// The phone's day the numbers are for ("YYYY-MM-DD"), and the Monday its week starts.
    public var today: String
    public var weekStart: String
    public var thisWeek: Pair
    public var allTime: Pair
    /// Days since "together since", the first day being day 1 (nil when it isn't set).
    public var daysTogether: Int?
    /// Days in a row both sent something, ending today or yesterday; and whether today counts yet.
    public var streak: Int
    public var streakToday: Bool
    /// Games and wins: zero from the core (matches aren't items; the app counts them from the
    /// finished matches' outcomes, phase 7a). Not shown on the widget.
    public var games: Games

    /// This phone's day for `date` in `zone`, as the core counts days.
    public static func day(_ date: Date, zone: TimeZone) -> String {
        let format = DateFormatter()
        format.locale = Locale(identifier: "en_US_POSIX")
        format.calendar = Calendar(identifier: .gregorian)
        format.timeZone = zone
        format.dateFormat = "yyyy-MM-dd"
        return format.string(from: date)
    }

    /// The numbers from the store, on this phone's day and time zone at `now`; nil when the store
    /// can't say (not set up yet).
    public static func load(core: Core, now: Date = Date(), zone: TimeZone = .current) throws -> StatsCard? {
        let offset = zone.secondsFromGMT(for: now) / 60
        let json = try core.stats(today: day(now, zone: zone), offsetMinutes: Int32(offset))
        return try? JSONDecoder().decode(StatsCard.self, from: Data(json.utf8))
    }
}
