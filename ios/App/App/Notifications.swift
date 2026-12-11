import Capacitor
import Ilov3uKit
import UIKit
import UserNotifications
import WidgetKit

// How ilov3u's notifications behave on the phone.
//
// The server sends each kind with its own category (server/push/apns.js). Here those categories get
// their buttons, and the two buttons that work without opening the app, "♡ back" and "Reply", are
// handled natively: @capacitor/push-notifications would only pass them to the web page, which may
// be suspended before its request finishes. Everything else (a plain tap, "Open") still goes to
// Capacitor's router, so the page hears `pushNotificationActionPerformed` and opens `navigate`.

enum AppNotificationCategories {
    static let heart = "HEART"
    static let respond = "RESPOND"
    static let reply = "REPLY"
    static let open = "OPEN"
    // Handled inside the notification by the content extension (ios/App/NotificationContent).
    static let openHere = "OPEN_HERE"
    static let pull = "PULL"
    static let openApp = "OPEN_APP"

    /// At launch, before any notification can be answered.
    static func register() {
        // Each button: its icon (iOS draws these in one colour), the words, then a colour emoji, so the
        // heart is red. The content extension uses the same buttons (NotificationContent/NoteCardView.swift).
        let heart = UNNotificationAction(identifier: Self.heart, title: "Send one back ❤️", options: [],
                                         icon: UNNotificationActionIcon(systemImageName: "heart.fill"))
        // Answering a signal with a different one happens inside its notification now (press and hold:
        // NotificationContent's SignalReplyCard), so there's no button that opens the app for it.
        // A letter opens right inside its notification too (the content extension's letter card).
        let openLetter = UNNotificationAction(identifier: Self.openHere, title: "Open letter 💌", options: [],
                                              icon: UNNotificationActionIcon(systemImageName: "envelope.open"))
        let open = UNNotificationAction(identifier: Self.open, title: "Open", options: [.foreground],
                                        icon: UNNotificationActionIcon(systemImageName: "arrow.up.forward.app"))
        // A little note opens right inside its notification too, and the jar gives one up there.
        let openHere = UNNotificationAction(identifier: Self.openHere, title: "Open note 💌", options: [],
                                            icon: UNNotificationActionIcon(systemImageName: "envelope.open"))
        let pull = UNNotificationAction(identifier: Self.pull, title: "Pull one ✨", options: [],
                                        icon: UNNotificationActionIcon(systemImageName: "sparkles"))
        let openApp = UNNotificationAction(identifier: Self.openApp, title: "Open in app", options: [.foreground],
                                           icon: UNNotificationActionIcon(systemImageName: "arrow.up.forward.app"))
        // A reply sends as partner A, so it asks for Face ID / the passcode first when the phone is locked.
        let reply = UNTextInputNotificationAction(identifier: Self.reply, title: "Reply 💬", options: [.authenticationRequired],
                                                  icon: UNNotificationActionIcon(systemImageName: "arrowshape.turn.up.left"),
                                                  textInputButtonTitle: "Send", textInputPlaceholder: "say something sweet")

        func category(_ id: String, _ actions: [UNNotificationAction], hidden: String) -> UNNotificationCategory {
            UNNotificationCategory(identifier: id, actions: actions, intentIdentifiers: [],
                                   hiddenPreviewsBodyPlaceholder: hidden, options: [])
        }

        // One of partner B's signals: "Send one back ❤️" sends a ♡, and every signal but ♡ also offers itself
        // straight back (a hug for a hug). The server sends those as TAP_<KEY>; ♡ stays TAP.
        let backs: [(key: String, title: String, icon: String)] = [
            ("love", "Love you more 🩷", "heart.fill"),
            ("hug", "Hug back 🫂", "figure.2.arms.open"),
            ("kiss", "Kiss back 😘", "heart.circle"),
            ("night", "Goodnight 🌙", "moon.stars"),
            ("miss", "Miss you too 😖", "heart"),
            ("eat", "Eating now 🍙", "fork.knife"),
        ]
        let theirs: [(id: String, key: String, title: String, icon: String)] =
            backs.map { ("TAP_\($0.key.uppercased())", $0.key, $0.title, $0.icon) }
        let signals = theirs.map { back in
            category(back.id,
                     [UNNotificationAction(identifier: "BACK_\(back.key)", title: back.title, options: [],
                                           icon: UNNotificationActionIcon(systemImageName: back.icon)), heart],
                     hidden: "a little tap ♡")
        }

        UNUserNotificationCenter.current().setNotificationCategories(Set(signals + [
            // A message is just a message: "Send one back ❤️" is only on signals.
            category("CHAT", [reply], hidden: "a new message ♡"),
            category("TAP", [heart], hidden: "a little tap ♡"),
            category("LETTER", [openLetter, openApp], hidden: "a letter for you ✉︎"),
            category("NOTE", [openHere, openApp], hidden: "a little note for you ✉︎"),
            category("JAR", [pull, openApp], hidden: "new notes in your jar ♡"),
            category("EVENT", [open], hidden: "news about an event"),
            category("REMINDER", [pull, openApp], hidden: "a little reminder ♡"),
            // Locked notifications: a note, letter, jar note or signal says only "something new ♡",
            // and its card (NotificationContent) asks for Face ID before it shows anything.
            category("LOCKED", [openApp], hidden: "something new ♡"),
            // A quiz question (or its answer): "Answer ✏️" opens it in the app (server/push/apns.js).
            category("QUIZ", [UNNotificationAction(identifier: Self.open, title: "Answer ✏️", options: [.foreground],
                                                   icon: UNNotificationActionIcon(systemImageName: "pencil.and.scribble"))],
                     hidden: "a quiz question for you ♡"),
        ]))
    }
}

/// Keeps the app alive in the background while a notification button's request finishes.
private final class BackgroundWork: @unchecked Sendable {  // only touched on the main thread
    private var id: UIBackgroundTaskIdentifier = .invalid

    init(_ name: String) {
        id = UIApplication.shared.beginBackgroundTask(withName: name) { [weak self] in self?.end() }
    }

    func end() {
        guard id != .invalid else { return }
        UIApplication.shared.endBackgroundTask(id)
        id = .invalid
    }
}

/// The notification centre's delegate. Installed at launch (so a button pressed while the app
/// wasn't running is still heard), and again once Capacitor's bridge exists, because the bridge
/// makes its own router the delegate while it starts (MainViewController.capacitorDidLoad).
final class NotificationDelegate: NSObject, UNUserNotificationCenterDelegate {
    static let shared = NotificationDelegate()

    private weak var router: NotificationRouter?
    /// Taps that arrived before the bridge was ready; handed over as soon as it is. Main thread only.
    private var waiting: [UNNotificationResponse] = []

    func install() {
        UNUserNotificationCenter.current().delegate = self
    }

    func attach(_ router: NotificationRouter) {
        onMain {
            self.router = router
            self.install()
            let pending = self.waiting
            self.waiting.removeAll()
            for response in pending {
                router.userNotificationCenter(UNUserNotificationCenter.current(), didReceive: response, withCompletionHandler: {})
            }
        }
    }

    // MARK: UNUserNotificationCenterDelegate

    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification,
                                withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
        // New things change what the widgets show.
        WidgetCenter.shared.reloadAllTimelines()
        // One of partner B's signals while the app is open: partner B's heartbeat in partner A's hand with the signal's own sound,
        // in step (Widgets/Signals/ForTheApp), instead of the system's sound and standard buzz.
        let info = notification.request.content.userInfo
        let isSignal = (info["kind"] as? String) == "tap"
        if isSignal { SignalsWidgetHeartbeat.shared.play(info["tap"] as? String) }
        // While the app is open, nothing pops up or sounds (notifications are for outside the app):
        // the chat shows what arrives as it arrives. The app's own listeners still
        // hear it (the router below); only the banner, sound and list entry are left out.
        let present: (UNNotificationPresentationOptions) -> Void = { _ in
            completionHandler([])
        }
        if let router {
            router.userNotificationCenter(center, willPresent: notification, withCompletionHandler: present)
        } else {
            present([])
        }
    }

    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse,
                                withCompletionHandler completionHandler: @escaping () -> Void) {
        let request = response.notification.request
        let info = request.content.userInfo

        switch response.actionIdentifier {
        case AppNotificationCategories.heart:
            // On a signal's notification it answers that signal: "… is thinking of you too" for a ♡,
            // "… responded with a heart" for anything else.
            let answers = (info["kind"] as? String) == "tap" ? ((info["tap"] as? String) ?? "thinking") : nil
            runInBackground(completionHandler, failure: "your ♡ didn’t send. open the chat to try again?") {
                try RustCore.sendSignal("thinking", answers: answers, host: try Self.coreHost())
                LocalStore.markTapSent("thinking")
            }

        case AppNotificationCategories.reply:
            let text = (response as? UNTextInputNotificationResponse)?.userText.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
            guard !text.isEmpty else { return completionHandler() }
            runInBackground(completionHandler, failure: "your reply didn’t send. open the chat to try again?") {
                // Through the core in the app's background (ENCRYPTION.md §6): sealed here.
                try RustCore.reply(text, replyTo: info["itemId"] as? String, host: try Self.coreHost())
                // Like Messages: answering clears the conversation's other banners.
                await Self.clearDelivered(thread: "chat")
            }

        case let action where action.hasPrefix("BACK_"):
            // "Hug back 🫂" and friends: the same signal straight back.
            let key = String(action.dropFirst("BACK_".count))
            runInBackground(completionHandler, failure: "your \(TapCatalog.emoji(for: key)) didn’t send. open the chat to try again?") {
                try RustCore.sendSignal(key, answers: key, host: try Self.coreHost())
                LocalStore.markTapSent(key)
            }

        case AppNotificationCategories.respond:
            // "Reply with… ✦": the chat, with this signal's six others ready to answer with.
            let path = (info["itemId"] as? String).map { "/world/chat?respond=\($0)" } ?? "/world/chat"
            onMain {
                if let url = URL(string: "ilov3u://open\(path)") { UIApplication.shared.open(url) }
                completionHandler()
            }

        case AppNotificationCategories.openHere, AppNotificationCategories.pull:
            // Only meaningful inside the notification (the content extension handles them there).
            completionHandler()

        default:
            onMain {
                let fromPush = request.trigger is UNPushNotificationTrigger
                // Our own "didn't send" notices are local: open the page they point at.
                if !fromPush, let path = info["navigate"] as? String, path.hasPrefix("/"),
                   let url = URL(string: "ilov3u://open\(path)") {
                    UIApplication.shared.open(url)
                    completionHandler()
                } else if let router = self.router {
                    router.userNotificationCenter(center, didReceive: response, withCompletionHandler: completionHandler)
                } else {
                    self.waiting.append(response)
                    completionHandler()
                }
            }
        }
    }

    // MARK: helpers

    /// For a notification the core opened (NotificationService marks it `core`): the core in this
    /// process, the way the extensions use it, so an action works with the page not loaded.
    /// The core for a notification's button (phase 4b: there's no plain route any more): the
    /// phone's store with its extension key, once its space is joined.
    private static func coreHost() throws -> CoreHost {
        guard let host = RustCore.extensionHost(), RustCore.joined(host) else { throw CoreHostError.notSignedIn }
        return host
    }

    private func runInBackground(_ completion: @escaping () -> Void, failure: String, work: @escaping () async throws -> Void) {
        onMain {
            let background = BackgroundWork("ilov3u-notification-action")
            Task {
                do {
                    try await work()
                } catch {
                    await Self.tellFailure(failure)
                }
                DispatchQueue.main.async {
                    WidgetCenter.shared.reloadAllTimelines()
                    completion()
                    background.end()
                }
            }
        }
    }

    private static func tellFailure(_ body: String) async {
        let content = UNMutableNotificationContent()
        content.title = "ilov3u"
        content.body = body
        content.threadIdentifier = "chat"
        content.userInfo = ["navigate": "/world/chat", "kind": "chat"]
        let request = UNNotificationRequest(identifier: "ilov3u-action-failed-\(UUID().uuidString)", content: content, trigger: nil)
        try? await UNUserNotificationCenter.current().add(request)
    }

    private static func clearDelivered(thread: String) async {
        let center = UNUserNotificationCenter.current()
        let delivered = await center.deliveredNotifications()
        let ids = delivered.filter { $0.request.content.threadIdentifier == thread }.map { $0.request.identifier }
        if !ids.isEmpty { center.removeDeliveredNotifications(withIdentifiers: ids) }
    }

    private func onMain(_ work: @escaping () -> Void) {
        if Thread.isMainThread { work() } else { DispatchQueue.main.async(execute: work) }
    }
}
