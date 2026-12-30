import Foundation
import UserNotifications

/// What the phone says by itself: a quiet word about the pet in the evening, and today's question at an hour of their own
/// (src/lib/reminderPlan.js). The page plans them and hands over the whole list each time; nothing about them goes to our server.
enum PetReminders {
    struct One: Equatable { let at: Date; let title: String; let body: String; let path: String }

    static let most = 12
    private static let prefix = "pet-"
    /// Where a tap may lead; anything else goes to the Us page.
    private static let home = "/world/me"
    private static let paths: Set = [home, "/world/me?question=1"]

    /// Pure: what of the page's list is planned. Only times to come, each with words, the earliest first.
    static func plan(_ list: [[String: Any]], now: Date = Date()) -> [One] {
        let ones: [One] = list.compactMap { one in
            guard let ms = (one["at"] as? NSNumber)?.doubleValue, ms.isFinite, let body = one["body"] as? String, !body.isEmpty else { return nil }
            let at = Date(timeIntervalSince1970: ms / 1000)
            guard at > now else { return nil }
            let path = one["path"] as? String ?? home
            return One(at: at, title: String((one["title"] as? String ?? "").prefix(60)), body: String(body.prefix(200)), path: paths.contains(path) ? path : home)
        }
        return Array(ones.sorted { $0.at < $1.at }.prefix(most))
    }

    /// Replaces the earlier plan. Never asks for permission; without it iOS keeps them to itself. One after the other: two
    /// plans a moment apart would mix, and what the second took back would still come.
    @MainActor static func set(_ list: [[String: Any]]) async -> Int {
        let before = last
        let mine = Task { () -> Int in
            _ = await before?.value
            return await replace(list)
        }
        last = mine
        return await mine.value
    }
    @MainActor private static var last: Task<Int, Never>?

    private static func replace(_ list: [[String: Any]]) async -> Int {
        let ones = plan(list)
        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers: ids)
        for (n, one) in ones.enumerated() {
            let content = UNMutableNotificationContent()
            content.title = one.title.isEmpty ? "ilov3u" : one.title
            content.body = one.body
            content.sound = .default
            content.threadIdentifier = one.path == home ? "pet" : "question"
            content.userInfo = ["kind": one.path == home ? "pet" : "question", "navigate": one.path]
            let when = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute], from: one.at)
            try? await center.add(UNNotificationRequest(identifier: ids[n], content: content, trigger: UNCalendarNotificationTrigger(dateMatching: when, repeats: false)))
        }
        return ones.count
    }

    /// The space is gone, or somebody signed out: none of them may still come, and those shown go too.
    static func forget() {
        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers: ids)
        center.removeDeliveredNotifications(withIdentifiers: ids)
    }

    private static let ids = (0..<most).map { "\(prefix)\($0)" }
}
