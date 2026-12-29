import Foundation

/// "just now", "10 min ago", "2 h ago", "yesterday", "on monday", "12 dec".
enum LatestTime {
    static func words(_ at: Date, now: Date, calendar: Calendar = .current) -> String {
        let minutes = Int(now.timeIntervalSince(at) / 60)
        if minutes < 5 { return "just now" }
        if minutes < 60 { return "\(minutes / 5 * 5) min ago" }
        let days = calendar.dateComponents([.day], from: calendar.startOfDay(for: at), to: calendar.startOfDay(for: now)).day ?? 0
        if days < 1 || minutes < 12 * 60 { return "\(minutes / 60) h ago" }
        if days == 1 { return "yesterday" }
        let format = DateFormatter()
        format.locale = Locale(identifier: "en_US_POSIX")
        format.calendar = calendar
        format.timeZone = calendar.timeZone
        format.dateFormat = days < 7 ? "EEEE" : "d MMM"
        return (days < 7 ? "on " : "") + format.string(from: at).lowercased()
    }

    /// The next moments the words change: every five minutes in the first hour, then every hour, then at midnight. At most ten.
    static func changes(_ at: Date, after now: Date, calendar: Calendar = .current) -> [Date] {
        var moments: [Date] = (1...12).map { at.addingTimeInterval(Double($0) * 300) } + (2...23).map { at.addingTimeInterval(Double($0) * 3600) }
        for day in 1...2 {
            if let next = calendar.date(byAdding: .day, value: day, to: calendar.startOfDay(for: now)) { moments.append(next) }
        }
        var said = words(at, now: now, calendar: calendar), out: [Date] = []
        for moment in moments.sorted() where moment > now && out.count < 10 {
            // a moment after, so it's surely the new one
            let next = moment.addingTimeInterval(1), text = words(at, now: next, calendar: calendar)
            if text != said {
                out.append(next)
                said = text
            }
        }
        return out
    }
}
