import Foundation
import Security

// What the app, its Home Screen widgets and Siri share.
// Target membership: App and Widgets.
//
// The extension key (a revocable `ilu_…` key per device for the core's routes from the widgets
// and extensions, ACCOUNTS.md section 2) is in the Keychain group the app and its extensions share:
// the item Ilov3uKit's AppKeychain names (the app's AuthPlugin writes it; scripts/test-ios-guard.mjs
// checks the names match). Read here directly so the card labs build this file on its own.
//
// The web side writes these strings into the App Group's UserDefaults through
// capacitor-widget-bridge (`WidgetBridgePlugin.setItem({ group, key, value })`, which stores them
// with `UserDefaults(suiteName:).set(String, forKey:)`):
//   apiBase    "https://ilov3u.love"
//   userId     this phone's person's user id (whose extension key the Keychain holds)
// Native code adds `lastTapSentAt` and `lastTapKind`. Everything the widgets show (notes, letters,
// signals, the jar, "together since" and "next meeting") comes from the core's store on this phone
// (Shared/Core.swift, `widgetSnapshot()`); since phase 4b there's no plain snapshot.

enum AppGroup {
    static let id = "group.love.ilov3u.app"

    static let apiBase = "apiBase"
    static let userId = "userId"
    static let lastTapSentAt = "lastTapSentAt"
    static let lastTapKind = "lastTapKind"

    static var defaults: UserDefaults? { UserDefaults(suiteName: id) }

    /// This phone's person: the user id the app saved with the extension key.
    static var sender: String? {
        guard let id = defaults?.string(forKey: userId), UUID(uuidString: id) != nil else { return nil }
        return id
    }
}

// MARK: - Deep links: ilov3u://open/<path> opens the app at /<path>.

enum AppLink {
    static func url(_ link: String?, fallback path: String) -> URL {
        if let link, let url = URL(string: link), url.scheme == "ilov3u" { return url }
        return URL(string: "ilov3u://open\(path)") ?? URL(string: "ilov3u://open/world")!
    }
}

// MARK: - Small shared state

enum LocalStore {
    static func markTapSent(_ kind: String, at date: Date = Date()) {
        AppGroup.defaults?.set(date.timeIntervalSince1970, forKey: AppGroup.lastTapSentAt)
        AppGroup.defaults?.set(kind, forKey: AppGroup.lastTapKind)
    }

    static func lastTapDate() -> Date? {
        guard let seconds = AppGroup.defaults?.object(forKey: AppGroup.lastTapSentAt) as? Double else { return nil }
        return Date(timeIntervalSince1970: seconds)
    }

    /// The emoji of a tap sent in the last minute, for the widget's little "sent" moment.
    static func recentTap(now: Date = Date()) -> String? {
        guard let sent = lastTapDate(), now.timeIntervalSince(sent) >= 0, now.timeIntervalSince(sent) < 60 else { return nil }
        let kind = AppGroup.defaults?.string(forKey: AppGroup.lastTapKind) ?? "thinking"
        return TapCatalog.emoji(for: kind)
    }
}

/// The one-tap messages (shared/taps.js; the first seven are today's). Keys are what the server expects.
enum TapCatalog {
    static let all: [(key: String, emoji: String, label: String)] = [
        ("thinking", "♡", "thinking of you"),
        ("love", "🩷", "I love you"),
        ("hug", "🫂", "a hug"),
        ("kiss", "😘", "a kiss"),
        ("miss", "😖", "miss you"),
        ("night", "🌙", "goodnight"),
        ("eat", "🍙", "eat something"),
        // retired: only old signals name them
        ("morning", "☀️", "good morning"),
        ("water", "💧", "drink some water"),
    ]

    static func emoji(for key: String) -> String { all.first { $0.key == key }?.emoji ?? "♡" }
}

// MARK: - The device's extension key and the API's address. Since phase 4b nothing here talks to
// the server: the widgets, the notification buttons, Siri and the quick actions read and send
// through the core (Shared/Core.swift), which uses this key from the extensions.

enum AppAPI {
    static let defaultBase = URL(string: "https://ilov3u.love")!

    /// Only ever https, so the key can't be sent anywhere in the clear.
    static var base: URL {
        guard let raw = AppGroup.defaults?.string(forKey: AppGroup.apiBase),
              let url = URL(string: raw), url.scheme == "https", url.host != nil else { return defaultBase }
        return url
    }

    /// The card labs' stand-in key (never set in the app).
    nonisolated(unsafe) static var labKey: String?

    /// This device's extension key, from the shared Keychain group (nil until the app has one).
    static var key: String? {
        if let labKey { return labKey }
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: "love.ilov3u.extension-key",
            kSecAttrAccount as String: "extension-key",
            kSecAttrAccessGroup as String: AppGroup.id,
            kSecAttrSynchronizable as String: kCFBooleanFalse as Any,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne,
        ]
        var out: AnyObject?
        guard SecItemCopyMatching(query as CFDictionary, &out) == errSecSuccess, let data = out as? Data,
              let key = String(data: data, encoding: .utf8), key.hasPrefix("ilu_"), key.count <= 100 else { return nil }
        return key
    }

    static var isSetUp: Bool { key != nil }

    /// A clientId the server accepts (/^[\w-]{8,80}$/) and dedupes on, so a retry can't double-send.
    static func clientId(_ prefix: String, _ raw: String, _ suffix: String) -> String {
        var cleaned = String(raw.filter { $0.isASCII && ($0.isLetter || $0.isNumber || $0 == "-" || $0 == "_") }.prefix(56))
        if cleaned.count < 8 { cleaned = UUID().uuidString }
        return String("\(prefix)-\(cleaned)-\(suffix)".prefix(80))
    }
}
