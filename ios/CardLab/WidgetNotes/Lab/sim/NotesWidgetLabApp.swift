import SwiftUI
import Security
import UIKit
import UserNotifications
import WidgetKit

// The little-note widget's lab app ("partner A Notes Widget Lab" simulator only). It plays the parts
// the real app and server play, with sample notes and nothing on the network:
// - writes the App Group the way AppAPI does (a cached snapshot, a lab widget key, and an API
//   base that points nowhere, https://127.0.0.1:9, so no request can ever reach ilov3u.love);
// - `-scene <name>` sets the widget's state; `-deliver note|letter` is retired (phase 4a: notes come
//   from the core's store, which the lab has none of);
// - shows the ilov3u:// link a widget tap opened.

@main
struct NotesWidgetLabApp: App {
    @State private var opened = "—"

    var body: some Scene {
        WindowGroup {
            VStack(spacing: 14) {
                Text("Notes widget lab").font(.title2.bold())
                Text("opened: \(opened)").font(.footnote.monospaced()).multilineTextAlignment(.center)
                ForEach(LabState.scenes, id: \.self) { name in
                    Button(name) { LabState.apply(name) }
                }
                Button("deliver a note (NSE path)") { LabState.deliver("note") }
            }
            .padding()
            .onOpenURL { url in opened = url.absoluteString }
            .task { await LabState.launch() }
        }
    }
}

enum LabState {
    static let scenes = ["clear", "empty", "sealed", "open", "title", "long", "letter", "sent-opened", "sent-waiting", "sent-loved"]
    static let group = UserDefaults(suiteName: "group.love.ilov3u.app")

    /// Order: set the scene, go back to the Home Screen (holding a background task), then hand the
    /// push over a moment later, so the widget is on screen when it changes, as when partner A is on partner A's
    /// Home Screen and a note lands.
    @MainActor
    static func launch() async {
        let args = UserDefaults.standard
        _ = try? await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge])
        if let scene = args.string(forKey: "scene") { apply(scene) }
        let task = UIApplication.shared.beginBackgroundTask(withName: "deliver")
        if let kind = args.string(forKey: "deliver") {
            try? await Task.sleep(nanoseconds: UInt64(max(0, args.double(forKey: "deliverAfter")) * 1_000_000_000))
            deliver(kind)
        }
        if let id = args.string(forKey: "markOpened") {
            try? await Task.sleep(nanoseconds: UInt64(max(0, args.double(forKey: "deliverAfter")) * 1_000_000_000))
            NotesWidgetMailbox.markOpened(id)
        }
        try? await Task.sleep(nanoseconds: 1_000_000_000)
        UIApplication.shared.endBackgroundTask(task)
    }

    static func iso(_ date: Date) -> String {
        let f = ISO8601DateFormatter()
        f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        return f.string(from: date)
    }

    static func note(_ id: String, title: String?, text: String, minutesAgo: Double, opened: Bool, reaction: String? = nil,
                     letter: Bool = false) -> [String: Any] {
        var n: [String: Any] = ["id": id, "kind": letter ? "update" : "note", "text": text, "preview": String(text.prefix(180)),
                                "at": iso(Date().addingTimeInterval(-minutesAgo * 60)), "opened": opened, "from": "partner B",
                                "link": letter ? "ilov3u://open/world/letters?open=\(id)" : "ilov3u://open/world/notes?open=\(id)",
                                "letter": letter]
        if let title { n["title"] = title }
        if opened { n["openedAt"] = iso(Date().addingTimeInterval(-max(0, minutesAgo - 20) * 60)) }
        if let reaction { n["reaction"] = reaction }
        return n
    }

    static let medium = "Long day? You did more than you think. Put the kettle on, pick something silly to watch and leave the to-do list for tomorrow. I'll ring you after dinner 💜"
    static let long = "I keep coming back to Sunday: the walk that was meant to take twenty minutes and took two hours because we kept stopping to look at things. You turn small plans into the best part of the week.\n\nThis week looks busy, so here's a reminder from me: eat something proper, get to bed at a sensible hour, and don't let the busy bits crowd out the good ones. You're very loved, more than a little note can say, and I'll be right here at the end of it."

    static func apply(_ scene: String) {
        guard let group else { return }
        for key in ["apiBase", "seat", "userId", "snapshot", "snapshotFetchedAt", "notesWidget.latest", "notesWidget.opened"] {
            group.removeObject(forKey: key)
        }
        guard scene != "clear" else { return reload() }
        // The extension key lives in the shared Keychain group (Shared.swift AppAPI.key).
        let item: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: "love.ilov3u.extension-key", kSecAttrAccount as String: "extension-key", kSecAttrAccessGroup as String: AppGroup.id]
        SecItemDelete(item as CFDictionary)
        var added = item
        added[kSecValueData as String] = Data("ilu_lab-simulator-only".utf8)
        added[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        SecItemAdd(added as CFDictionary, nil)
        group.set("https://127.0.0.1:9", forKey: "apiBase")
        var snapshot: [String: Any] = ["me": "you", "other": "your partner",
                                       "links": ["notes": "ilov3u://open/world/notes"]]
        let id = "6f1c2a3e-4b5d-4c6e-8f70-9a1b2c3d4e5f"
        switch scene {
        case "sealed": snapshot["latestNote"] = note(id, title: nil, text: "morning! ☀️ hope today is a kind one ♡", minutesAgo: 1, opened: false)
        case "open": snapshot["latestNote"] = note(id, title: nil, text: "morning! ☀️ hope today is a kind one ♡", minutesAgo: 6, opened: true)
        case "title": snapshot["latestNote"] = note(id, title: "for a long day", text: medium, minutesAgo: 1, opened: true)
        case "long": snapshot["latestNote"] = note(id, title: "for a long day", text: long, minutesAgo: 180, opened: true)
        case "letter": snapshot["latestNote"] = note(id, title: "a new letter for you ✉", text: "“a small milestone” is waiting in your letters ♡",
                                                    minutesAgo: 2, opened: false, letter: true)
        case "sent-opened": snapshot["sentNote"] = note(id, title: nil, text: "morning! ☀️ hope today is a kind one ♡", minutesAgo: 150, opened: true)
        case "sent-waiting": snapshot["sentNote"] = note(id, title: nil, text: "morning! ☀️ hope today is a kind one ♡", minutesAgo: 30, opened: false)
        case "sent-loved": snapshot["sentNote"] = note(id, title: "for a long day", text: medium, minutesAgo: 150, opened: true, reaction: "heart")
        default: break
        }
        if let data = try? JSONSerialization.data(withJSONObject: snapshot), let json = String(data: data, encoding: .utf8) {
            group.set(json, forKey: "snapshot")
            group.set(Date().timeIntervalSince1970, forKey: "snapshotFetchedAt")
        }
        reload()
    }

    /// What the notification service extension does with a NOTE / LETTER push (apns.js payloads).
    static func deliver(_ kind: String) {
        let id = UUID().uuidString.lowercased()
        let userInfo: [AnyHashable: Any]
        if kind == "letter" {
            userInfo = ["aps": ["alert": ["title": "a new letter for you ✉", "body": "“a small milestone” is waiting in your letters ♡"], "mutable-content": 1],
                        "kind": "letter", "navigate": "/world/letters?open=\(id)",
                        "letter": ["id": id, "title": "a small milestone", "from": "partner B"]]
        } else {
            userInfo = ["aps": ["alert": ["title": "for a long day", "body": medium], "mutable-content": 1, "category": "NOTE"],
                        "kind": "note", "navigate": "/world/notes?open=\(id)",
                        "note": ["id": id, "title": "for a long day", "text": medium, "from": "partner B"]]
        }
        // Retired with phase 4a: the widget reads the core's store, not the push.
        _ = userInfo
    }

    static func reload() { WidgetCenter.shared.reloadAllTimelines() }
}
