import ActivityKit
import Foundation
import Ilov3uKit
import UIKit
import UserNotifications
import WidgetKit

/// The app's side of the drawings on the lock screen (requests 503, 539; Shared/DrawnActivity.swift):
/// - keeps the token that lets the server start one on this phone (iOS 17.2+) in the App Group. It isn't
///   registered anywhere: the notification extension hands it over with each ask, once the drawing's own
///   file is written, so nothing shows before it can be drawn (NotificationService.swift);
/// - while it's open it starts the card itself, so the drawing is there when they lock (request 568);
/// - when iOS wakes it for a new one: paints it once more, and takes away the extension's own silent
///   notification, so the drawing simply is on the lock screen;
/// - only the newest stays, and none once it's wiped, deleted, switched off or locked.
/// Nobody is asked anything here: iOS puts its own Allow under the first card.
enum DrawnOnScreen {
    typealias Card = Activity<DrawnAttributes>

    static func start() {
        guard DrawnPrefs.lockScreen else {
            DrawnPrefs.startToken = nil
            return
        }
        DrawnCards.purge()
        noteRefusal()
        Task { for await _ in ActivityAuthorizationInfo().activityEnablementUpdates { noteRefusal() } }
        if #available(iOS 17.2, *) {
            // One Apple refused was dropped (LiveStart): the one it has now, before it says so itself.
            if DrawnPrefs.startToken == nil { DrawnPrefs.startToken = Card.pushToStartToken.map { $0.map { String(format: "%02x", $0) }.joined() } }
            Task {
                for await token in Card.pushToStartTokenUpdates {
                    DrawnPrefs.startToken = token.map { String(format: "%02x", $0) }.joined()
                }
            }
        }
        // One just started (iOS wakes the app for it): the ones before it go.
        Task {
            for await fresh in Card.activityUpdates where fresh.content.state.turn == nil {
                // On the wallpaper already (request 590): no card on top of it.
                if DrawnPrefs.shortcutDoor() == "on", let item = DrawnCards.read(fresh.content.state.id)?.item, DrawnPrefs.painted["lock"] == item {
                    await end(fresh)
                    DrawnCards.forget(fresh.content.state.id)
                    continue
                }
                // The push's and the open app's own may both be here: every look keeps the same one.
                let there = Card.activities.filter { $0.activityState == .active || $0.activityState == .stale }
                let stays = DoorRules.stays(there.map { ($0.id, DrawnCards.read($0.content.state.id)?.at) }) ?? fresh.id
                for old in there where old.id != stays {
                    await end(old)
                    DrawnCards.forget(old.content.state.id)
                }
                if fresh.id == stays { await landed(fresh) }
            }
        }
        let center = NotificationCenter.default
        center.addObserver(forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main) { _ in
            inHand()
            noteRefusal()
            lookForSwiped()
            sweep()
        }
        center.addObserver(forName: UIApplication.willResignActiveNotification, object: nil, queue: .main) { _ in DrawnPrefs.usedAt = Date() }
    }

    /// request 568: when ilov3u was last used here, for the quiet hours (DrawnPrefs.awake). Kept on this phone.
    private static func inHand() {
        guard UIApplication.shared.applicationState == .active else { return }
        DrawnPrefs.usedAt = Date()
        DispatchQueue.main.asyncAfter(deadline: .now() + 300) { inHand() }
    }

    /// iOS tells an app only of a no: then the notification carries the drawing.
    private static func noteRefusal() { DrawnPrefs.cardsRefused = !allowed }

    /// Whether iOS lets ilov3u show Live Activities (Settings → ilov3u).
    static var allowed: Bool { ActivityAuthorizationInfo().areActivitiesEnabled }

    // ---------- a drawing has landed ----------

    @MainActor private static func landed(_ card: Card) async {
        let work = BackgroundWork("ilov3u-drawing-landed")
        defer { work.end() }
        var state = card.content.state
        state.turn = 1
        guard let item = DrawnCards.read(state.id)?.item else { return }
        DrawnPrefs.started = item
        DrawnPrefs.standing[card.id] = Date()
        watch(card)
        await card.update(ActivityContent(state: state, staleDate: card.content.staleDate))
        // The wallpaper Shortcut starts by this notification: it gets the time to see it.
        if DrawnPrefs.shortcutLives() { try? await Task.sleep(nanoseconds: UInt64(shortcutWait * 1_000_000_000)) }
        // The extension hands its notification over a moment after the ask.
        for _ in 0..<8 {
            if await remove({ $0["onScreen"] as? Bool == true && ($0["itemId"] as? String)?.lowercased() == item.lowercased() }) { return }
            try? await Task.sleep(nanoseconds: 1_000_000_000)
        }
    }

    static let shortcutWait: TimeInterval = 30

    /// The wallpaper has taken this drawing: its card goes (request 590).
    static func onWallpaper(_ item: String) {
        for card in Card.activities where DrawnCards.read(card.content.state.id)?.item == item {
            Task {
                await end(card)
                DrawnCards.forget(card.content.state.id)
            }
        }
    }

    /// Their lock screen has another picture now, and is left alone: the drawing that was meant for the wallpaper comes as
    /// the card. The server has Apple start it, as for the extension: an app that isn't open can't.
    static func cardInstead() async {
        await Task.detached {
            guard DrawnPrefs.lockScreen, DrawnPrefs.allowed, !DrawnPrefs.cardsRefused, !ChatPreviews.hidden, let host = RustCore.extensionHost(), !LoveNotes.locked(host),
                  let note = try? LoveNotes.onScreen("lock", host: host), Date().timeIntervalSince(note.at) < 3 * 86_400,
                  DrawnPrefs.started != note.id, DrawnPrefs.painted["lock"] != note.id,
                  !Card.activities.contains(where: { DrawnCards.read($0.content.state.id)?.item == note.id }) else { return }
            _ = LiveStart.ask(item: note.id, drawing: note.raw, at: note.at, timeout: 6)
        }.value
    }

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
        Task { _ = await remove(olderThan: age) { $0["onScreen"] as? Bool == true || [yoursAgain, helloKind].contains($0["kind"] as? String) } }
    }

    // ---------- gone from the screen ----------

    /// Wiped off, or switched off: the lock screen is theirs again.
    static func wipe() {
        hide()
        Task { await sayYoursAgain() }
    }

    /// From the notification's own button (request 586), maybe on a locked phone: done once the Shortcut's notification is out.
    static func wipedOff() async {
        hide()
        await sayYoursAgain(stay: false)
    }

    /// Previews are hidden from now on: no drawing on the lock screen.
    static func hide() {
        DrawnCards.forgetAll()
        DrawnNow.forget()
        WidgetCenter.shared.reloadTimelines(ofKind: LoveNotes.kind)
        for card in Card.activities { Task { await end(card) } }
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
        if ChatPreviews.hidden || (try? host.core.lockedNotifications()) == true || put.map({ LoveNotes.gone($0.item, host: host) }) == true {
            DrawnCards.forgetAll()
            DrawnNow.forget()
        } else if !DrawnPrefs.allowed, put == nil { DrawnCards.forgetAll() }
        DrawnCards.forget { LoveNotes.gone($0, host: host) }
        for card in Card.activities where DrawnCards.read(card.content.state.id) == nil {
            Task { await end(card) }
        }
        if DrawnPrefs.painted.values.contains(where: { LoveNotes.gone($0, host: host) }) { Task { await sayYoursAgain() } }
    }

    static let yoursAgain = "screen-back"

    /// The Shortcut last put a drawing on their real wallpaper: a silent notification lets it put their own
    /// photo back. "your screen" stays in these words and in the drawing's: the Shortcut goes by them.
    @MainActor private static func sayYoursAgain(stay: Bool = true) async {
        guard DrawnPrefs.shortcutLives(), !DrawnPrefs.painted.isEmpty else { return }
        let work = BackgroundWork("ilov3u-screen-back")
        DrawnPrefs.painted = [:]
        await notify("your screen is yours again ♡", id: yoursAgain, item: nil)
        let away = Task {
            try? await Task.sleep(nanoseconds: UInt64(shortcutWait * 1_000_000_000))
            _ = await remove { $0["kind"] as? String == yoursAgain }
            work.end()
        }
        if stay { await away.value }
    }

    // ---------- the doors ----------

    static var cardDoor: String {
        var canStart = false
        if #available(iOS 17.2, *) { canStart = true }
        return DoorRules.card(canStart: canStart, enabled: allowed, token: DrawnPrefs.startToken != nil || pretend)
    }
    /// The simulator never gets Apple's token: its run may say it has one.
    private static var pretend: Bool {
        #if DEBUG
        return ProcessInfo.processInfo.arguments.contains("--ui-test-love-push")
        #else
        return false
        #endif
    }
    static func widgetPlaced() async -> Bool {
        await withCheckedContinuation { done in
            WidgetCenter.shared.getCurrentConfigurations { found in done.resume(returning: (try? found.get())?.contains { $0.kind == LoveNotes.kind } ?? false) }
        }
    }

    /// What this phone lets through: `{ ios, card, shortcut, ranAt, widget }` (requests 539, 542; DoorRules), and whether
    /// its whole screen can be set up here (`hello`, request 579: an iPhone, also when an iPad runs the iPhone's app).
    @MainActor static func doors() async -> [String: Any] {
        #if DEBUG
        let debug = true
        #else
        let debug = false
        #endif
        let ios = ProcessInfo.processInfo.operatingSystemVersion.majorVersion
        let style = WallTurn.state()
        return ["ios": ios, "card": cardDoor, "shortcut": DrawnPrefs.shortcutDoor(), "debug": debug,
         "hello": UIDevice.current.model.hasPrefix("iPhone") && (ios >= 27 || debug),
         // request 590: the short setup (build 27). `seenAt`: the shortcut asked us, whether or not it got a picture.
         "short": true, "seenAt": DrawnPrefs.wallpaperSeen.map { Int($0.timeIntervalSince1970 * 1000) as Any } ?? NSNull(),
         "ready": WallTurn.ready(), "wallOff": DrawnPrefs.wallOff, "asks": DrawnPrefs.lookAsks, "photos": WallFinder.access,
         "style": style.offer ? "offer" : style.filtered ? "on" : style.styled ? "ours" : "none",
         "ranAt": DrawnPrefs.wallpaperRan.map { Int($0.timeIntervalSince1970 * 1000) as Any } ?? NSNull(), "widget": await widgetPlaced()]
    }

    static let helloKind = "screen-hello"
    @MainActor private static var helloTurn = 0

    /// request 579: does the Shortcut run by our notifications? A silent one of our own, taken away again; true when the
    /// intent ran within 20 seconds. A newer try takes over from an older one.
    @MainActor static func hello() async -> Bool {
        helloTurn += 1
        let turn = helloTurn, start = Date()
        let work = BackgroundWork("ilov3u-screen-hello")
        defer { work.end() }
        await notify("hello from your screen ♡", id: helloKind, item: nil)
        #if DEBUG
        if ProcessInfo.processInfo.arguments.contains("--ui-test-wall-runs") { DrawnPrefs.wallpaperRan = Date() }
        #endif
        var ran = false
        while turn == helloTurn, !ran, Date().timeIntervalSince(start) < 20 {
            try? await Task.sleep(nanoseconds: 400_000_000)
            ran = max(DrawnPrefs.wallpaperRan ?? .distantPast, DrawnPrefs.wallpaperSeen ?? .distantPast) >= start
        }
        guard turn == helloTurn else { return false }
        _ = await remove { $0["kind"] as? String == helloKind }
        if !ran { DrawnPrefs.wallpaperMissed = start }
        return ran
    }

    // ---------- started by the open app ----------

    /// The newest drawing for this phone's screens, once: whoever locks the phone now finds it there. Older than three
    /// days it's no surprise any more (src/world/draw/arrivals.js). None while drawings go on the wallpaper itself.
    static func startNewest(_ host: CoreHost) {
        guard DrawnPrefs.lockScreen, DrawnPrefs.allowed, DrawnPrefs.shortcutDoor() != "on", !ChatPreviews.hidden, !LoveNotes.locked(host),
              let note = ["lock", "home"].compactMap({ try? LoveNotes.onScreen($0, host: host) }).max(by: { $0.at < $1.at }),
              DrawnPrefs.started != note.id, Date().timeIntervalSince(note.at) < 3 * 86_400 else { return }
        DispatchQueue.main.async {
            guard UIApplication.shared.applicationState == .active, allowed, DrawnPrefs.started != note.id,
                  !Card.activities.contains(where: { DrawnCards.read($0.content.state.id)?.item == note.id }) else { return }
            if show(item: note.id, drawing: note.raw) { DrawnPrefs.started = note.id }
        }
    }

    // ---------- put on the screen by hand ----------

    /// One of their drawings again, on the card, the wallpaper's photo and the widget: which of them took it.
    @MainActor static func put(_ note: LoveNote) async -> [String: Any] {
        guard DrawnNow.put(note.id, drawing: note.raw) else { return ["lock": false, "wall": false, "widget": false] }
        WidgetCenter.shared.reloadTimelines(ofKind: LoveNotes.kind)
        let wall = DrawnPrefs.shortcutDoor() == "on"
        let lock = !wall && DrawnPrefs.lockScreen && allowed && show(item: note.id, drawing: note.raw)
        if wall {
            DrawnPrefs.came()
            await notify("on your screen again ♡", id: "screen-put", item: note.id)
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
    private static func notify(_ words: String, id: String, item: String?) async {
        let content = UNMutableNotificationContent()
        content.title = "ilov3u"
        content.body = words
        content.interruptionLevel = .passive
        content.userInfo = ["kind": id, "navigate": "/world"]
        if let item {
            content.userInfo["itemId"] = item
            content.userInfo["onScreen"] = true
            content.categoryIdentifier = AppNotificationCategories.screenDrawing
        }
        try? await UNUserNotificationCenter.current().add(UNNotificationRequest(
            identifier: id, content: content, trigger: nil))
    }

    #if DEBUG
    /// `--ui-test-card '<drawing as JSON>'`: the card by itself, with nobody signed in.
    static func previewFromArguments() {
        let words = ProcessInfo.processInfo.arguments
        func after(_ flag: String) -> String? { words.firstIndex(of: flag).flatMap { $0 + 1 < words.count ? words[$0 + 1] : nil } }
        // What the page would be told, once a second, for the run to read.
        if words.contains("--ui-test-doors"), let file = DrawnCards.folder?.deletingLastPathComponent().appendingPathComponent("doors.json") {
            Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { _ in
                Task {
                    let said: [String: Any] = ["doors": await doors(), "allows": await AskingPhone.all()]
                    try? JSONSerialization.data(withJSONObject: said, options: [.sortedKeys]).write(to: file)
                }
            }
        }
        // The search for a wallpaper's photo, timed: every look in the folder, one after the other.
        if words.contains("--ui-test-wall-find"), let looks = DrawnCards.folder?.deletingLastPathComponent().appendingPathComponent("looks"), let to = WallTurn.lookFile() {
            Task {
                var said: [[String: Any]] = []
                for name in ((try? FileManager.default.contentsOfDirectory(atPath: looks.path)) ?? []).sorted() where name.hasPrefix("look-") {
                    try? FileManager.default.removeItem(at: to)
                    try? FileManager.default.copyItem(at: looks.appendingPathComponent(name), to: to)
                    WallFinder.shared.counted = [:]
                    let start = Date()
                    let answer = await WallFinder.shared.find(screen: UIScreen.main.nativeBounds.size, ask: true)
                    var one: [String: Any] = ["look": name, "seconds": Date().timeIntervalSince(start), "state": "\(answer)".prefix(5).description, "counted": WallFinder.shared.counted]
                    if case let .found(found) = answer {
                        one["sure"] = found.sure
                        try? found.picture.jpegData(compressionQuality: 0.9)?.write(to: looks.appendingPathComponent("found-" + name))
                    }
                    said.append(one)
                    try? JSONSerialization.data(withJSONObject: said, options: [.sortedKeys]).write(to: looks.appendingPathComponent("said.json"))
                }
            }
        }
        if words.contains("--ui-test-weather"), let file = DrawnCards.folder?.deletingLastPathComponent().appendingPathComponent("weather.json") {
            Task { await WeatherPlugin.prove(to: file) }
        }
        if let raw = after("--ui-test-card"), let drawing = (try? JSONSerialization.jsonObject(with: Data(raw.utf8))) as? [String: Any] {
            _ = show(item: UUID().uuidString, drawing: drawing)
        }
    }
    #endif
}
