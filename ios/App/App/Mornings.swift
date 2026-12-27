import Foundation
import UserNotifications
import WeatherKit

/// The weather in the page's few words (request 542). Pure (ios/CardTests).
enum WeatherWords {
    static func sky(_ condition: WeatherCondition) -> String {
        switch condition {
        case .clear, .mostlyClear, .hot, .frigid: return "clear"
        case .partlyCloudy, .breezy, .windy: return "partly"
        case .cloudy, .mostlyCloudy: return "cloud"
        case .foggy, .haze, .smoky, .blowingDust: return "fog"
        case .drizzle: return "drizzle"
        case .rain, .heavyRain, .sunShowers: return "rain"
        case .thunderstorms, .isolatedThunderstorms, .scatteredThunderstorms, .strongStorms, .tropicalStorm, .hurricane: return "storm"
        case .snow, .heavySnow, .flurries, .sunFlurries, .blowingSnow, .blizzard: return "snow"
        case .sleet, .freezingRain, .freezingDrizzle, .wintryMix, .hail: return "sleet"
        @unknown default: return "cloud"
        }
    }

    /// 0 still, 1 a breeze (from 12 km/h), 2 windy (from 30), 3 a gale (from 50).
    static func wind(_ kmh: Double) -> Int { kmh < 12 ? 0 : kmh < 30 ? 1 : kmh < 50 ? 2 : 3 }

    static func degrees(_ celsius: Double, fahrenheit: Bool) -> String { "\(Int((fahrenheit ? celsius * 9 / 5 + 32 : celsius).rounded()))°" }
}

/// "it's cold out" at 7:45: a local notification for each of the next three mornings that will be cold or
/// hot. Planned on this phone from its own forecast; nothing about it goes to our server.
enum Mornings {
    struct Quiet: Codable, Equatable { let start: String; let end: String }
    /// A morning: its warmest before noon and the day's warmest, in °C.
    struct Day { let day: DateComponents; let beforeNoon: Double; let warmest: Double }
    struct Plan: Equatable { let id: String; let at: Date; let hot: Bool; let line: Int; let degrees: Double }

    static let hour = 7, minute = 45
    static let coldest = 5.0, hottest = 30.0

    /// Pure. `next`: the line each list goes on with (cold, hot).
    static func plan(_ days: [Day], quiet: Quiet?, next: (cold: Int, hot: Int), lines: (cold: Int, hot: Int), calendar: Calendar = .current, now: Date = Date()) -> [Plan] {
        guard !inQuiet(quiet) else { return [] }
        var (cold, hot) = next
        var out: [Plan] = []
        for day in days {
            var when = day.day
            when.hour = hour
            when.minute = minute
            guard let at = calendar.date(from: when), at > now else { continue }
            let id = String(format: "morning-%04d-%02d-%02d", when.year ?? 0, when.month ?? 0, when.day ?? 0)
            if day.beforeNoon <= coldest, lines.cold > 0 {
                out.append(Plan(id: id, at: at, hot: false, line: cold % lines.cold, degrees: day.beforeNoon))
                cold += 1
            } else if day.warmest >= hottest, lines.hot > 0 {
                out.append(Plan(id: id, at: at, hot: true, line: hot % lines.hot, degrees: day.warmest))
                hot += 1
            }
        }
        return out
    }

    /// 7:45 lies in their quiet hours ("22:00" to "08:00" goes over midnight).
    static func inQuiet(_ quiet: Quiet?) -> Bool {
        func minutes(_ text: String) -> Int? {
            let parts = text.split(separator: ":").compactMap { Int($0) }
            return parts.count == 2 ? parts[0] * 60 + parts[1] : nil
        }
        guard let quiet, let start = minutes(quiet.start), let end = minutes(quiet.end), start != end else { return false }
        let at = hour * 60 + minute
        return start < end ? at >= start && at < end : at >= start || at < end
    }

    // ---------- on this phone ----------

    private static var kept: UserDefaults { .standard }
    private static let quietKey = "mornings.quiet", nextKey = "mornings.next", plannedKey = "mornings.planned"

    static var quiet: Quiet? {
        get { kept.data(forKey: quietKey).flatMap { try? JSONDecoder().decode(Quiet.self, from: $0) } }
        set { kept.set(newValue.flatMap { try? JSONEncoder().encode($0) }, forKey: quietKey) }
    }

    /// Planned again from the start: `days` as forecast, the lines from the page.
    static func set(_ days: [Day], cold: [String], hot: [String], fahrenheit: Bool) async -> Int {
        let next = goOn()
        await clear()
        let plans = plan(days, quiet: quiet, next: next, lines: (cold.count, hot.count))
        let center = UNUserNotificationCenter.current()
        for plan in plans {
            let content = UNMutableNotificationContent()
            content.title = "ilov3u"
            content.body = (plan.hot ? hot : cold)[plan.line].replacingOccurrences(of: "{t}", with: WeatherWords.degrees(plan.degrees, fahrenheit: fahrenheit))
            content.sound = .default
            content.userInfo = ["kind": "morning", "navigate": "/world"]
            let when = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute], from: plan.at)
            try? await center.add(UNNotificationRequest(identifier: plan.id, content: content, trigger: UNCalendarNotificationTrigger(dateMatching: when, repeats: false)))
        }
        kept.set(plans.map { ["at": $0.at, "hot": $0.hot] as [String: Any] }, forKey: plannedKey)
        return plans.count
    }

    /// Where each list goes on: only a line that was really said is used up, however often it's planned again.
    private static func goOn(now: Date = Date()) -> (cold: Int, hot: Int) {
        let said = (kept.array(forKey: plannedKey) as? [[String: Any]] ?? []).filter { ($0["at"] as? Date).map { $0 <= now } ?? false }
        var next = (kept.array(forKey: nextKey) as? [Int]) ?? [0, 0]
        if next.count != 2 { next = [0, 0] }
        for one in said { next[one["hot"] as? Bool == true ? 1 : 0] += 1 }
        kept.set(next, forKey: nextKey)
        kept.removeObject(forKey: plannedKey)
        return (next[0], next[1])
    }

    static func clear() async {
        let center = UNUserNotificationCenter.current()
        let ids = await center.pendingNotificationRequests().map(\.identifier).filter { $0.hasPrefix("morning-") }
        center.removePendingNotificationRequests(withIdentifiers: ids)
    }

    static func off() async {
        _ = goOn()
        await clear()
    }

    /// Signed out, or the store erased.
    static func forget() {
        for key in [quietKey, nextKey, plannedKey] { kept.removeObject(forKey: key) }
        Task { await clear() }
    }
}
