import ActivityKit
import Foundation
import Ilov3uKit
import LocalAuthentication
import UIKit
import UserNotifications
import WidgetKit

/// The app's side of the drawings on the lock screen (requests 503, 539; Shared/DrawnActivity.swift):
/// - keeps the token that lets the server start one on this phone (iOS 17.2+) in the App Group. It isn't
///   registered anywhere: the notification extension hands it over with each ask, once the drawing's own
///   file is written, so nothing shows before it can be drawn (NotificationService.swift);
/// - when iOS wakes it for a new one: paints it once more, and takes away the extension's own silent
///   notification, so the drawing simply is on the lock screen;
/// - only the newest stays, and none once it's wiped, deleted, switched off or locked.
enum DrawnOnScreen {
    typealias Card = Activity<DrawnAttributes>

    static func start() {
        guard DrawnPrefs.lockScreen else {
            DrawnPrefs.startToken = nil
            return
        }
        DrawnCards.purge()
        // A first card from before this launch: they left the app since.
        left = hello != nil
        if #available(iOS 17.2, *) {
            Task {
                for await token in Card.pushToStartTokenUpdates {
                    DrawnPrefs.startToken = token.map { String(format: "%02x", $0) }.joined()
                }
            }
        }
        // One just started (iOS wakes the app for it): the ones before it go.
        Task {
            for await fresh in Card.activityUpdates where fresh.content.state.hello == nil && fresh.content.state.turn == nil {
                for old in Card.activities where old.id != fresh.id {
                    await end(old)
                    DrawnCards.forget(old.content.state.id)
                }
                await landed(fresh)
            }
        }
        let center = NotificationCenter.default
        center.addObserver(forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main) { _ in
            backFromHello()
            lookForSwiped()
            sweep()
        }
        center.addObserver(forName: UIApplication.protectedDataWillBecomeUnavailableNotification, object: nil, queue: .main) { _ in
            if hello != nil { DrawnPrefs.helloSeen = true }
        }
        center.addObserver(forName: UIApplication.didEnterBackgroundNotification, object: nil, queue: .main) { _ in letHelloRunOut() }
    }

    /// Whether iOS lets ilov3u show Live Activities (Settings → ilov3u).
    static var allowed: Bool { ActivityAuthorizationInfo().areActivitiesEnabled }

    // ---------- a drawing has landed ----------

    @MainActor private static func landed(_ card: Card) async {
        let work = BackgroundWork("ilov3u-drawing-landed")
        defer { work.end() }
        DrawnPrefs.askedCard = true
        var state = card.content.state
        state.turn = 1
        guard let item = DrawnCards.read(state.id)?.item else { return }
        if item == DrawnNow.test {
            // Nobody will be awake in two minutes: iOS is told now to take it away then.
            await card.end(ActivityContent(state: state, staleDate: nil), dismissalPolicy: .after(Date().addingTimeInterval(DrawnNow.testLife)))
        } else {
            DrawnPrefs.standing[card.id] = Date()
            watch(card)
            await card.update(ActivityContent(state: state, staleDate: card.content.staleDate))
        }
        // The wallpaper Shortcut starts by this notification: it gets the time to see it.
        if DrawnPrefs.shortcutLives() { try? await Task.sleep(nanoseconds: UInt64(shortcutWait * 1_000_000_000)) }
        // The extension hands its notification over a moment after the ask.
        for _ in 0..<8 {
            if await remove({ $0["onScreen"] as? Bool == true && ($0["itemId"] as? String)?.lowercased() == item.lowercased() }) { return }
            try? await Task.sleep(nanoseconds: 1_000_000_000)
        }
    }

    static let shortcutWait: TimeInterval = 30

    private static func remove(olderThan age: TimeInterval = 0, _ which: @escaping ([AnyHashable: Any]) -> Bool) async -> Bool {
        let center = UNUserNotificationCenter.current()
        let ids = await center.deliveredNotifications()
            .filter { which($0.request.content.userInfo) && Date().timeIntervalSince($0.date) >= age }.map(\.request.identifier)
        if !ids.isEmpty { center.removeDeliveredNotifications(withIdentifiers: ids) }
        return !ids.isEmpty
    }

    /// Whatever of ours iOS didn't leave the time to take away.
    private static func sweep() {
        let age = DrawnPrefs.shortcutLives() ? shortcutWait : 0
        Task { _ = await remove(olderThan: age) { $0["onScreen"] as? Bool == true || $0["kind"] as? String == yoursAgain } }
    }

    // ---------- gone from the screen ----------

    /// Wiped off, or switched off: the lock screen is theirs again.
    static func wipe() {
        hide()
        Task { await sayYoursAgain() }
    }

    /// Previews are hidden from now on: no drawing on the lock screen.
    static func hide() {
        DrawnCards.forgetAll()
        DrawnNow.forget()
        WidgetCenter.shared.reloadTimelines(ofKind: LoveNotes.kind)
        for card in Card.activities where card.content.state.hello == nil { Task { await end(card) } }
    }

    /// Ended by us: not swiped off.
    private static func end(_ card: Card) async {
        DrawnPrefs.standing[card.id] = nil
        await card.end(nil, dismissalPolicy: .immediate)
    }

    /// Swiped off the lock screen while the app is awake: it's off their screen, as wiped (request 542).
    private static func watch(_ card: Card) {
        Task {
            for await state in card.activityStateUpdates {
                if state == .ended { DrawnPrefs.standing[card.id] = nil }
                if state == .dismissed { return await MainActor.run { swiped(card.id) } }
            }
        }
    }

    /// And while it slept: a card that stood there and is gone. (Live Activities switched off isn't a swipe.)
    private static func lookForSwiped() {
        let there = Set(Card.activities.filter { $0.activityState != .dismissed }.map(\.id))
        for id in DrawnPrefs.standing.keys where !there.contains(id) {
            if allowed { swiped(id) } else { DrawnPrefs.standing[id] = nil }
        }
    }

    /// When the phone last started: that takes cards away too, and is no swipe.
    private static var booted: Date {
        var time = timeval()
        var size = MemoryLayout<timeval>.stride
        return sysctlbyname("kern.boottime", &time, &size, nil, 0) == 0 ? Date(timeIntervalSince1970: TimeInterval(time.tv_sec)) : .distantPast
    }

    private static func swiped(_ id: String) {
        guard let since = DrawnPrefs.standing[id] else { return }
        DrawnPrefs.standing[id] = nil
        guard DoorRules.swiped(since: since, booted: booted) else { return }
        DrawnPrefs.wipe(upTo: since)
        wipe()
    }

    /// After the store changed: one whose drawing is gone, or that mustn't show any more, goes.
    static func tidy(_ host: CoreHost) {
        let put = DrawnNow.read()
        if put?.item != DrawnNow.test {
            if ChatPreviews.hidden || (try? host.core.lockedNotifications()) == true || put.map({ LoveNotes.gone($0.item, host: host) }) == true {
                DrawnCards.forgetAll()
                DrawnNow.forget()
            } else if DrawnPrefs.on != true, put == nil { DrawnCards.forgetAll() }
        }
        DrawnCards.forget { LoveNotes.gone($0, host: host) }
        for card in Card.activities where card.content.state.hello == nil && DrawnCards.read(card.content.state.id) == nil {
            Task { await end(card) }
        }
        if DrawnPrefs.painted.values.contains(where: { LoveNotes.gone($0, host: host) }) { Task { await sayYoursAgain() } }
    }

    static let yoursAgain = "screen-back"

    /// The Shortcut last put a drawing on their real wallpaper: a silent notification lets it put their own
    /// photo back. "your screen" stays in these words and in the drawing's: the Shortcut goes by them.
    @MainActor private static func sayYoursAgain() async {
        guard DrawnPrefs.shortcutLives(), !DrawnPrefs.painted.isEmpty else { return }
        let work = BackgroundWork("ilov3u-screen-back")
        defer { work.end() }
        DrawnPrefs.painted = [:]
        await notify("your screen is yours again ♡", id: yoursAgain, item: nil, silent: true)
        try? await Task.sleep(nanoseconds: UInt64(shortcutWait * 1_000_000_000))
        _ = await remove { $0["kind"] as? String == yoursAgain }
    }

    // ---------- iOS's own question, early ----------

    static let helloLife: TimeInterval = 600

    private static var hello: Card? { Card.activities.first { $0.content.state.hello != nil && $0.activityState != .dismissed } }
    private static var left = false
    private static var tokenCame = false

    /// A first card of our own, so iOS puts its "Allow Live Activities" on the lock screen now.
    static func askEarly(name: String?) -> Bool {
        guard allowed else { return false }
        if hello != nil { return true }
        left = false
        tokenCame = false
        DrawnPrefs.helloSeen = false
        let state = DrawnAttributes.ContentState(id: UUID().uuidString, hello: name?.trimmingCharacters(in: .whitespacesAndNewlines) ?? "")
        let content = ActivityContent(state: state, staleDate: Date().addingTimeInterval(helloLife))
        // Asked for with a token of its own, which goes nowhere: if it comes only once they've said yes, it says so.
        guard let card = (try? Card.request(attributes: DrawnAttributes(), content: content, pushType: .token)) ?? (try? Card.request(attributes: DrawnAttributes(), content: content)) else { return false }
        Task { @MainActor in
            for await _ in card.pushTokenUpdates where left { tokenCame = true }
        }
        return true
    }

    /// Back in the app after the lock screen: iOS asked, and tells no app about a yes.
    private static func backFromHello() {
        guard let card = hello else { return }
        // Without a passcode iOS never says the phone was locked: having left has to do.
        let locked = DrawnPrefs.helloSeen || !LAContext().canEvaluatePolicy(.deviceOwnerAuthentication, error: nil)
        guard DoorRules.helloAnswered(left: left, locked: locked, tokenCame: tokenCame, stands: true) || Date() > card.content.staleDate ?? .distantFuture else { return }
        if left, locked || tokenCame { DrawnPrefs.askedCard = true }
        Task { await card.end(nil, dismissalPolicy: .immediate) }
    }

    /// The app is asleep when the ten minutes are over: iOS is told beforehand to take the card away then.
    private static func letHelloRunOut() {
        guard let card = hello else { return }
        left = true
        let until = card.content.staleDate ?? Date().addingTimeInterval(helloLife)
        Task { @MainActor in
            let work = BackgroundWork("ilov3u-first-card")
            defer { work.end() }
            try? await Task.sleep(nanoseconds: 22_000_000_000)
            guard UIApplication.shared.applicationState == .background, card.activityState == .active else { return }
            await card.end(card.content, dismissalPolicy: .after(until))
        }
    }

    // ---------- the doors ----------

    static var cardDoor: String {
        var canStart = false
        if #available(iOS 17.2, *) { canStart = true }
        return DoorRules.card(canStart: canStart, enabled: allowed, answered: DrawnPrefs.askedCard, helloStands: hello != nil)
    }
    static var shortcutDoor: String {
        DoorRules.shortcut(ios: ProcessInfo.processInfo.operatingSystemVersion.majorVersion, ranAt: DrawnPrefs.wallpaperRan, drawingCame: DrawnPrefs.drawingCame)
    }
    static func widgetPlaced() async -> Bool {
        await withCheckedContinuation { done in
            WidgetCenter.shared.getCurrentConfigurations { found in done.resume(returning: (try? found.get())?.contains { $0.kind == LoveNotes.kind } ?? false) }
        }
    }

    /// What this phone lets through: `{ ios, card, shortcut, ranAt, widget }` (requests 539, 542; DoorRules).
    static func doors() async -> [String: Any] {
        ["ios": ProcessInfo.processInfo.operatingSystemVersion.majorVersion, "card": cardDoor, "shortcut": shortcutDoor,
         "ranAt": DrawnPrefs.wallpaperRan.map { Int($0.timeIntervalSince1970 * 1000) as Any } ?? NSNull(), "widget": await widgetPlaced()]
    }

    // ---------- put on the screen by hand ----------

    /// The test drawing, the whole way a real one goes, and gone after two minutes: the server asks Apple for
    /// the card, a notification starts the Shortcut, the widget draws it. It's in no chat and no store.
    @MainActor static func test() async {
        let work = BackgroundWork("ilov3u-test-drawing")
        defer { work.end() }
        try? await Task.sleep(nanoseconds: 5_000_000_000)
        let until = Date().addingTimeInterval(DrawnNow.testLife)
        guard DrawnNow.put(DrawnNow.test, drawing: HelloDrawing.raw, until: until) else { return }
        WidgetCenter.shared.reloadTimelines(ofKind: LoveNotes.kind)
        var started = false
        if allowed, DrawnPrefs.lockScreen {
            started = await Task.detached { LiveStart.ask(item: DrawnNow.test, drawing: HelloDrawing.raw, timeout: 6) }.value
            // Only an app that's open may start one itself.
            if !started, UIApplication.shared.applicationState == .active { started = show(item: DrawnNow.test, drawing: HelloDrawing.raw) }
        }
        DrawnPrefs.drawingCame = Date()
        await notify("a little test drawing on your screen ♡", id: DrawnNow.test, item: DrawnNow.test, silent: started)
        // The Shortcut puts their own photo back when it's over (it may have run now for the first time).
        await notify("your screen is yours again ♡", id: yoursAgain, item: nil, silent: true, after: DrawnNow.testLife + 2)
    }

    /// One of their drawings again, on the card, the wallpaper's photo and the widget: which of them took it.
    @MainActor static func put(_ note: LoveNote) async -> [String: Any] {
        guard DrawnNow.put(note.id, drawing: note.raw) else { return ["lock": false, "wall": false, "widget": false] }
        WidgetCenter.shared.reloadTimelines(ofKind: LoveNotes.kind)
        let lock = DrawnPrefs.lockScreen && allowed && show(item: note.id, drawing: note.raw)
        let wall = shortcutDoor == "on"
        if wall {
            DrawnPrefs.drawingCame = Date()
            await notify("on your screen again ♡", id: "screen-put", item: note.id, silent: true)
        }
        return ["lock": lock, "wall": wall, "widget": await widgetPlaced()]
    }

    /// A card started here, by the open app.
    private static func show(item: String, drawing: [String: Any]) -> Bool {
        let opaque = UUID().uuidString
        guard DrawnCards.write(opaque, item: item, drawing: drawing) else { return false }
        if (try? Card.request(attributes: DrawnAttributes(), content: .init(state: .init(id: opaque), staleDate: Date().addingTimeInterval(8 * 3600)))) != nil { return true }
        DrawnCards.forget(opaque)
        return false
    }

    /// Our own words with "your screen" in them, which the Shortcut goes by; taken away like the extension's.
    private static func notify(_ words: String, id: String, item: String?, silent: Bool, after: TimeInterval? = nil) async {
        let content = UNMutableNotificationContent()
        content.title = "ilov3u"
        content.body = words
        content.interruptionLevel = silent ? .passive : .active
        if !silent { content.sound = .default }
        content.userInfo = ["kind": id, "navigate": "/world"]
        if let item { content.userInfo["itemId"] = item }
        if silent, item != nil { content.userInfo["onScreen"] = true }
        try? await UNUserNotificationCenter.current().add(UNNotificationRequest(
            identifier: id, content: content, trigger: after.map { UNTimeIntervalNotificationTrigger(timeInterval: $0, repeats: false) }))
    }

    #if DEBUG
    /// The simulator run: Apple's push-to-start can't reach the Intel iMac's simulators, so with
    /// `--ui-test-love-push` the Debug app starts the same activity itself.
    static func preview(_ note: LoveNote) {
        guard DrawnPrefs.lockScreen, note.drawing.on != nil, DrawnPrefs.on == true else { return }
        _ = show(item: note.id, drawing: note.raw)
    }

    /// `--ui-test-card '<drawing as JSON>'` or `--ui-test-hello <name>`: the cards by themselves, with nobody signed in.
    static func previewFromArguments() {
        let words = ProcessInfo.processInfo.arguments
        func after(_ flag: String) -> String? { words.firstIndex(of: flag).flatMap { $0 + 1 < words.count ? words[$0 + 1] : nil } }
        // What the page would be told, once a second, for the run to read.
        if words.contains("--ui-test-doors"), let file = DrawnCards.folder?.deletingLastPathComponent().appendingPathComponent("doors.json") {
            Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { _ in
                Task {
                    let why: [String: Any] = await MainActor.run {
                        ["left": left, "seen": DrawnPrefs.helloSeen, "token": tokenCame, "stands": hello != nil, "active": UIApplication.shared.applicationState == .active,
                         "passcode": LAContext().canEvaluatePolicy(.deviceOwnerAuthentication, error: nil)]
                    }
                    let said: [String: Any] = ["doors": await doors(), "allows": await AskingPhone.all(), "why": why]
                    try? JSONSerialization.data(withJSONObject: said, options: [.sortedKeys]).write(to: file)
                }
            }
        }
        if words.contains("--ui-test-weather"), let file = DrawnCards.folder?.deletingLastPathComponent().appendingPathComponent("weather.json") {
            Task { await WeatherPlugin.prove(to: file) }
        }
        if let name = after("--ui-test-hello") { _ = askEarly(name: name) }
        if let raw = after("--ui-test-card"), let drawing = (try? JSONSerialization.jsonObject(with: Data(raw.utf8))) as? [String: Any] {
            _ = show(item: UUID().uuidString, drawing: drawing)
        }
    }
    #endif
}
