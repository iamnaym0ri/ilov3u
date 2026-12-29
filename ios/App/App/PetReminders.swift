import Foundation
import UserNotifications

/// "biscuit is curled up in his basket": the pet's few local reminders (round 7, src/lib/pet.js). The page plans them
/// from the last care it knows of and hands over the whole list each time; nothing about them goes to our server.
enum PetReminders {
    struct One: Equatable { let at: Date; let title: String; let body: String }

    static let most = 4
    private static let prefix = "pet-"

    /// Pure: what of the page's list is planned. Only times to come, each with words, the earliest first.
    static func plan(_ list: [[String: Any]], now: Date = Date()) -> [One] {
        let ones: [One] = list.compactMap { one in
            guard let ms = (one["at"] as? NSNumber)?.doubleValue, ms.isFinite, let body = one["body"] as? String, !body.isEmpty else { return nil }
            let at = Date(timeIntervalSince1970: ms / 1000)
            guard at > now else { return nil }
            return One(at: at, title: String((one["title"] as? String ?? "").prefix(60)), body: String(body.prefix(200)))
        }
        return Array(ones.sorted { $0.at < $1.at }.prefix(most))
    }

    /// Replaces the earlier plan. Never asks for permission; without it iOS keeps them to itself.
    static func set(_ list: [[String: Any]]) async -> Int {
        let ones = plan(list)
        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers: ids)
        for (n, one) in ones.enumerated() {
            let content = UNMutableNotificationContent()
            content.title = one.title.isEmpty ? "ilov3u" : one.title
            content.body = one.body
            content.sound = .default
            content.userInfo = ["kind": "pet", "navigate": "/world/me"]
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
