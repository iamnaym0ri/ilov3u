import SwiftUI
import UIKit
import UserNotifications
import UserNotificationsUI
import WidgetKit

/// ilov3u's notification content extension: what a little note, a letter, the note jar or a signal shows when its notification is
/// pressed and held. Each card reads its item from the core's store on this phone (NoteCardView.swift, Ilov3uKit CardItem).
///
/// - A little note and a letter arrive in the envelope of their own paper. A tap opens it right here; its opened mark goes, as in the app. A
///   long letter is fetched as the card shows; one that opens later only says when. Under them: "heart this note" (it opens, and the heart
///   is stuck on it), "send a signal" (the six come up over it) and "open in app".
/// - The jar's push and the evening reminder get "Pull one ✨": the core draws a note from this person's jar right here, the same draw as in
///   the app.
/// - A signal is answered right here, with its tiles or with its buttons (the answer in kind and one more, NOTIFICATIONS.md section 2.4):
///   either way the card says when it went. (Without the card, from the lock screen, those buttons still go to the app's own delegate.)
/// - Locked notifications: "something new ♡" and nothing else until Face ID.
/// Target membership: NotificationContent (this folder with Cards/, its pictures, scenes and fonts, via ios/scripts/targets.rb), plus
/// ../Shared/Shared.swift, Core.swift and AppSignals.swift.
final class NotificationViewController: UIViewController, UNNotificationContentExtension {
    private let model = NoteCardModel()

    override func viewDidLoad() {
        super.viewDidLoad()
        model.openInApp = { [weak self] in self?.extensionContext?.performNotificationDefaultAction() }
        model.setActions = { [weak self] actions in self?.extensionContext?.notificationActions = actions }
        model.dismiss = { [weak self] in self?.extensionContext?.dismissNotificationContentExtension() }
        #if DEBUG
        model.probe = { label in FrameProbe.shared.watch(label) }
        #endif
        // The card measures itself and the notification follows, so nothing is cut off as it opens.
        model.reportHeight = { [weak self] height in
            guard let self else { return }
            let target = CGSize(width: self.view.bounds.width, height: min(height.rounded(.up), self.room))
            if abs(target.height - self.preferredContentSize.height) > 1 { self.preferredContentSize = target }
        }
        let host = UIHostingController(rootView: NoteCardView(model: model))
        host.view.backgroundColor = .clear
        addChild(host)
        view.addSubview(host.view)
        host.view.translatesAutoresizingMaskIntoConstraints = false
        NSLayoutConstraint.activate([
            host.view.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            host.view.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            host.view.topAnchor.constraint(equalTo: view.topAnchor),
            host.view.bottomAnchor.constraint(equalTo: view.bottomAnchor),
        ])
        host.didMove(toParent: self)
        registerForTraitChanges([UITraitUserInterfaceStyle.self, UITraitPreferredContentSizeCategory.self]) { (self: NotificationViewController, _: UITraitCollection) in
            self.fitCard()
        }
    }

    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        fitCard()
    }

    /// The most a card may be high: the phone's screen, less the notification's own line above it and its buttons below.
    private var room: CGFloat {
        let screen = (view.window?.windowScene?.screen ?? UIScreen.main).bounds.height
        return min(720, max(360, screen - 300))
    }

    /// The card is laid out for this width, day or night, and how large this person reads (up to a third larger: then a note is cut sooner,
    /// and says where the rest is).
    private func fitCard() {
        guard view.bounds.width > 0 else { return }
        let reads = UIFontMetrics(forTextStyle: .body).scaledValue(for: 100, compatibleWith: traitCollection) / 100
        model.fits(CardFit(wide: view.bounds.width, room: room, dark: traitCollection.userInterfaceStyle == .dark, grow: min(max(reads, 1), 1.3)))
    }

    func didReceive(_ notification: UNNotification) {
        model.load(notification)
    }

    func didReceive(_ response: UNNotificationResponse,
                    completionHandler completion: @escaping (UNNotificationContentExtensionResponseOption) -> Void) {
        switch response.actionIdentifier {
        case NotificationActions.heart where model.kind == .note || model.kind == .letter:
            model.giveHeart()
            completion(.doNotDismiss)
        case NotificationActions.signals where model.kind == .note || model.kind == .letter:
            model.chooseSignal()
            completion(.doNotDismiss)
        case NotificationActions.openHere:
            // (A notification from before the update still has this one.)
            model.openEnvelope()
            completion(.doNotDismiss)
        case NotificationActions.pull:
            model.pull()
            completion(.doNotDismiss)
        default:
            if model.kind == .signal, let key = NotificationActions.signal(response.actionIdentifier) {
                // "hug back 🤗": answered here, so the card can say that it went.
                model.sendSignal(key)
                completion(.doNotDismiss)
            } else {
                // "Open in app" (and anything else): the app's own delegate takes it from here.
                completion(.dismissAndForwardAction)
            }
        }
    }
}

/// The action ids (they must match ios/App/App/Notifications.swift).
enum NotificationActions {
    static let heart = "LOVE_IT"
    static let signals = "SIGNALS"
    static let openHere = "OPEN_HERE"
    static let pull = "PULL"
    static let openApp = "OPEN_APP"

    /// The signal an answer's button sends: BACK_hug, SEND_love.
    static func signal(_ id: String) -> String? {
        ["BACK_", "SEND_"].first { id.hasPrefix($0) }.map { String(id.dropFirst($0.count)) }
    }
}

#if DEBUG
/// Debug builds only: how smooth an opening (or the first-opening warm-up) really was on the phone.
/// For a few seconds it times every frame, then appends one line to `notecard-frames.log` in the
/// App Group: the frames over budget and when they fell. Read it from the Mac with
/// `xcrun devicectl device copy from --domain-type appGroupDataContainer
///  --domain-identifier group.love.ilov3u.app --source notecard-frames.log`.
@MainActor
final class FrameProbe: NSObject {
    static let shared = FrameProbe()

    private var link: CADisplayLink?
    private var label = ""
    private var started: CFTimeInterval = 0
    private var last: CFTimeInterval = 0
    private var frames = 0
    private var slow: [(at: Int, ms: Int)] = []
    private var watched = 0

    func watch(_ label: String, seconds: Double = 4) {
        finish()
        self.label = label
        watched += 1
        frames = 0
        slow = []
        started = CACurrentMediaTime()
        last = started
        let link = CADisplayLink(target: self, selector: #selector(tick(_:)))
        link.add(to: .main, forMode: .common)
        self.link = link
        DispatchQueue.main.asyncAfter(deadline: .now() + seconds) { [weak self] in
            guard let self, self.link === link else { return }
            self.finish()
        }
    }

    @objc private func tick(_ link: CADisplayLink) {
        let now = link.timestamp
        let gap = now - last
        last = now
        frames += 1
        // One frame at 60 Hz is 16.7 ms; anything past 25 ms dropped at least one.
        if gap > 0.025 { slow.append((at: Int((now - started) * 1000), ms: Int(gap * 1000))) }
    }

    private func finish() {
        guard let link else { return }
        link.invalidate()
        self.link = nil
        let worst = slow.map(\.ms).max() ?? 0
        let detail = slow.prefix(12).map { "\($0.ms)ms@\($0.at)" }.joined(separator: " ")
        let stamp = ISO8601DateFormatter().string(from: Date())
        let line = "\(stamp) \(label) #\(watched) frames=\(frames) slow=\(slow.count) worst=\(worst)ms \(detail)\n"
        guard let folder = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: AppGroup.id) else { return }
        let url = folder.appendingPathComponent("notecard-frames.log")
        if let handle = try? FileHandle(forWritingTo: url) {
            handle.seekToEndOfFile()
            handle.write(Data(line.utf8))
            try? handle.close()
        } else {
            try? Data(line.utf8).write(to: url)
        }
    }
}
#endif
