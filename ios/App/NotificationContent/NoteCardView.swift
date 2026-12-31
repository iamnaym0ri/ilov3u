import Ilov3uKit
import LocalAuthentication
import SwiftUI
import UserNotifications
import WidgetKit

// What the content extension shows, and what a press does: a little note or a letter in the envelope of its own paper, the jar a note comes
// out of, a signal to answer, or the closed plain envelope of a locked notification. A note and a letter can get this person's heart, and a
// signal can be sent from under them. How they look and move is in Cards/ (scenes.json and
// its pictures); this file holds what is true: which item it is, whether its words are here, whether an answer really went.
//
// Every card reads its item from the core's store on this phone (Ilov3uKit CardItem): the push only said which item, and the notification
// service extension opened it. Opening a note or letter here sends its opened mark, and "Pull one" draws from the jar right here, through
// the core in this process with the device's extension key (CoreHost.sendQueued). The store and the network are never touched on the main
// thread: a press is answered at once. With locked notifications on, the card shows nothing but "something new ♡" until Face ID says
// it's this person.

@MainActor
final class NoteCardModel: ObservableObject {
    enum Kind { case note, letter, jar, signal, locked }
    enum Stage: Equatable { case sealed, open, pulling, pulled, failed(String) }
    /// Answering a signal right in its notification: `sent` only once the server has it; `failed` with why.
    enum Reply: Equatable { case idle, sending(String), sent(String), failed(String, String) }
    /// This person's heart on a note or a letter: `there` before the card came; `sent` only once the server has it.
    enum Heart: Equatable { case none, sending, sent, there, failed }
    /// The words of a note or letter that this phone hasn't got yet.
    enum Fetch { case none, coming, missed, gone }

    @Published private(set) var kind: Kind = .note
    @Published private(set) var stage: Stage = .sealed
    @Published private(set) var heading = ""
    /// What stands on the page, once it's here.
    @Published private(set) var words: CardWords?
    /// The page, worked out for this card's size, and the jar's slip before it.
    @Published private(set) var page: CardPlan?
    @Published private(set) var before: CardPlan?
    @Published private(set) var play = ScenePlay()
    @Published private(set) var fit = CardFit()
    /// The day a letter opens on.
    @Published private(set) var lockedUntil: Date?
    @Published private(set) var fetch: Fetch = .none
    /// The store has said what this is.
    @Published private(set) var isKnown = false
    /// How many notes are in the jar, and how many of them are new.
    @Published private(set) var jar = (total: 3, fresh: 0)
    @Published private(set) var signal: CardSignal?
    @Published private(set) var name = "your partner"
    @Published private(set) var reply: Reply = .idle
    @Published private(set) var sentAt: Date?
    /// The paper whose envelope a note or a letter lies in; "" is the plain one: locked, or not known yet.
    @Published private(set) var envelope = ""
    @Published private(set) var heart: Heart = .none
    /// The heart as it lies on the open page, and what the card says about it.
    @Published private(set) var sticker: CardHeart?
    @Published private(set) var said: String?
    /// "send a signal": the six are up, over the note or the letter.
    @Published private(set) var isChoosing = false
    /// Locked notifications: Face ID is asking, or said no.
    @Published private(set) var unlocking = false
    @Published private(set) var unlockMessage: String?

    /// The signal's own message id: an answer says which signal it answers (once each).
    private(set) var messageId: String?
    /// Closes the expanded notification, opens the app, sizes the notification, changes its buttons (NotificationViewController).
    var dismiss: () -> Void = {}
    var openInApp: () -> Void = {}
    var reportHeight: (CGFloat) -> Void = { _ in }
    var setActions: ([UNNotificationAction]) -> Void = { _ in }
    /// Debug builds log the frames around an opening (NotificationViewController's FrameProbe).
    var probe: (String) -> Void = { _ in }

    /// The item in the core's store (NotificationService puts it in the notification).
    private var itemId: String?
    /// Its kind, for an item still waiting for its words: the store can't say it (the kind is sealed with them), only the notification can.
    private var itemKind: String?
    /// The core opened this notification (a content push); otherwise it's the older chat's.
    private var fromCore = false
    private var hasUnlocked = false
    /// It was pressed before its words were here: it opens as soon as they are.
    private var isWanted = false
    /// Its heart was pressed while it was closed: it's stuck on once the page is out.
    private var isHeartWanted = false
    /// The writer's seal, before the words are here.
    private var seal = "heart"
    /// A note as the notification itself says it, for a store that doesn't answer.
    private var spare: CardWords?
    /// One pull of the jar, until it gave a note: a second try is the same pull, so no note is lost.
    private var pullId: String?

    // MARK: what the card shows

    var scene: CardScene { CardScene.named(sceneName, paper: envelope) }
    private var sceneName: String {
        switch kind {
        case .note, .locked: return "note"
        case .letter: return isDated ? "later" : "letter"
        case .jar: return before == nil ? "jar" : "again"
        case .signal: return "signal"
        }
    }
    /// A letter whose day hasn't come.
    var isDated: Bool { kind == .letter && (lockedUntil ?? .distantPast) > Date() }
    /// The page is out.
    var isOpen: Bool { stage == .open || stage == .pulled || (stage == .pulling && before != nil) }
    private var isMail: Bool { kind == .note || kind == .letter }
    /// "note" or "letter", as its buttons say it.
    var what: String { kind == .letter ? "letter" : "note" }

    var pictures: [String: String] {
        let filled = jar.total < 1 ? "empty" : jar.total < 6 ? "some" : "full"
        return ["seal": "seal-\(words?.seal ?? seal)!", "jar": "jar-\(filled)\(jar.fresh > 0 && jar.total > 0 ? "-new" : "")",
                "lid": jar.total > 0 ? "lid-awake" : "lid-asleep", "tag": jar.fresh > 0 ? "tag" : ""]
    }

    /// The line under it, and whether it only says something (or is what a tap does).
    var hint: (words: String, isCalm: Bool) {
        switch kind {
        case .locked:
            if unlocking { return ("checking it’s you…", true) }
            return (unlockMessage ?? "tap, and \(Self.unlocker) opens it", fetch == .gone)
        case .jar:
            if case .failed(let why) = stage { return (why, why != Self.stuck) }
            return stage == .pulling ? ("here it comes", true) : ("tap to pull one", false)
        default:
            if isDated, let lockedUntil { return (SceneCard.opens(lockedUntil), true) }
            switch fetch {
            case .gone: return ("it isn’t on this phone any more ♡", true)
            case .missed: return ("couldn’t get it, tap again", false)
            case .coming: return (kind == .letter ? "getting your letter…" : "getting your note…", true)
            case .none: break
            }
            if isWanted { return ("one moment…", true) }
            if kind == .letter { return isKnown ? ("tap to break the seal", false) : ("", true) }
            return ("tap to open", false)
        }
    }

    static let stuck = "it got stuck, tap again"
    private static let notSetUp = "open ilov3u once, then it opens from here"
    private static let empty = "it’s waiting for new notes ♡"

    private static let unlocker: String = {
        let context = LAContext()
        _ = context.canEvaluatePolicy(.deviceOwnerAuthentication, error: nil)
        switch context.biometryType {
        case .faceID: return "face id"
        case .touchID: return "touch id"
        default: return "your passcode"
        }
    }()

    /// The card's size, or day and night, changed: its page is laid out again.
    func fits(_ new: CardFit) {
        guard new != fit else { return }
        fit = new
        if let old = before { before = CardPlan.make(old.words, scene, new) }
        layOut()
    }

    private func layOut() {
        page = words.map { CardPlan.make($0, scene, fit) }
        CardFiles.warm(scene, pictures, dark: fit.dark)
    }

    // MARK: the notification

    func load(_ notification: UNNotification) {
        load(notification.request.content, identifier: notification.request.identifier)
    }

    /// The notification's content (its own words until the store answers) and its request id.
    func load(_ content: UNNotificationContent, identifier: String) {
        // Another notification of the same kind arrives while this one is read or answered: it doesn't take its place.
        guard !isOpen, stage != .pulling, !unlocking, !isBusy, !isChoosing else { return }
        let info = content.userInfo
        itemId = info["itemId"] as? String
        fromCore = info["core"] as? Bool == true
        heading = content.title
        stage = .sealed
        reply = .idle
        (sentAt, words, page, before, lockedUntil, unlockMessage, spare, pullId, signal, messageId) = (nil, nil, nil, nil, nil, nil, nil, nil, nil, nil)
        (isKnown, isWanted, hasUnlocked, fetch, play) = (false, false, false, .none, ScenePlay())
        (envelope, seal, heart, sticker, said, isHeartWanted) = ("", "heart", .none, nil, nil, false)
        Self.warmServices()
        if content.categoryIdentifier == "LOCKED" {
            // It doesn't say which kind. Only a letter can be too long for its push, and a letter opens in the mail.
            itemKind = (info["navigate"] as? String)?.hasPrefix("/world/mail") == true ? "letter" : nil
            return lock()
        }
        switch info["kind"] as? String {
        case "jar": kind = .jar
        case "letter": kind = .letter
        case "tap": kind = .signal
        default: kind = ["JAR", "REMINDER"].contains(content.categoryIdentifier) ? .jar : .note
        }
        itemKind = kind == .signal ? "signal" : kind == .jar ? "jar" : kind == .letter ? "letter" : "note"
        switch kind {
        case .signal:
            // The service extension says which signal (userInfo "tap"); one they made says so in the store.
            messageId = info["messageId"] as? String
            signal = CardSignal.named(info["tap"] as? String ?? "")
            heading = Self.plain(content.title)
            if fromCore, let id = itemId { loadFromStore(id, unlocked: false) } else if signal == nil { signal = CardSignal.named("thinking") }
        case .jar:
            showActions()
            loadJar()
        case .letter:
            // The notification says its paper only when it can be opened (NotificationService); without that it may be one that opens later.
            isKnown = dress(info) != nil
            showActions()
            if let id = itemId { loadFromStore(id, unlocked: false) } else { fetch = .gone }
        default:
            let text = content.body, look = dress(info)
            spare = CardWords(kind: .note, paper: look?.paper ?? "", title: content.title, text: text, isCut: text.count >= 390 || text.hasSuffix("…"))
            showActions()
            if fromCore, let id = itemId { loadFromStore(id, unlocked: false) } else { take(spare) }
        }
        CardFiles.warm(scene, pictures, dark: fit.dark)
    }

    /// Its paper and its seal, as the notification says them: the right envelope from the first moment.
    private func dress(_ info: [AnyHashable: Any]) -> CardWords? {
        guard let told = info["look"] as? [String: String] else { return nil }
        var look = CardLook()
        (look.paper, look.colour, look.seal) = (told["paper"], told["colour"], told["seal"])
        let page = look.page(kind == .letter ? .letter : .note)
        (envelope, seal) = (CardPaper.key(page), page.seal)
        return page
    }

    private var isBusy: Bool {
        switch reply { case .sending, .sent: return true; default: return false }
    }

    /// A signal's title without the emoji at its end: the tile under it shows it.
    private static func plain(_ title: String) -> String {
        var title = title
        while let last = title.last, !last.isLetter, !last.isNumber, !last.isPunctuation { title.removeLast() }
        return title
    }

    /// iOS keeps a notification's changed buttons, so a card shown again starts from the full set. They always fit what the card shows.
    private func showActions() {
        switch kind {
        case .note, .letter:
            // (A tap on the envelope opens it.)
            setActions((canHeart ? [NotificationButtons.heart(heart, on: what)] : []) + [isChoosing ? NotificationButtons.back(to: what) : NotificationButtons.signals, NotificationButtons.openApp])
        case .jar: setActions([NotificationButtons.pull(again: isOpen), NotificationButtons.openApp])
        case .signal: break // its own buttons come from its category
        case .locked: setActions([NotificationButtons.openApp])
        }
    }

    // MARK: the core's store

    /// The item from the store, off the main thread; a long one whose words aren't here yet is shown closed first, and then fetched (its own
    /// request only). `unlocked`: after Face ID on a locked card, which then becomes the item's own.
    private func loadFromStore(_ id: String, unlocked: Bool) {
        let hint = itemKind, mayRead = unlocked || hasUnlocked
        Task.detached(priority: .userInitiated) {
            guard let host = CardStore.host() else { return await self.noStore() }
            // Notifications may have been locked since this one came.
            if !mayRead, CardItem.isLocked(host.core) { return await self.lock() }
            let name = RustCore.snapshot(host)?.partnerName
            @Sendable func read() -> (card: CardItem, look: CardLook)? {
                guard let item = try? host.core.openItem(id: id), let card = CardItem.from(item, partnerName: name, kind: hint) else { return nil }
                var look = CardLook(item.body)
                if card.kind == .note || card.kind == .letter { look.isHearted = CardSender.isHearted(id, since: item.createdAt, host) }
                return (card, look)
            }
            let found = read()
            await self.apply(found?.card, look: found?.look ?? CardLook(), unlocked: unlocked)
            guard let card = found?.card, card.waiting, !card.isSealedByDate, card.kind == .letter || card.kind == .note else { return }
            _ = try? host.fetchFromExtension(id: id)
            if let now = read(), !now.card.waiting {
                await self.apply(now.card, look: now.look, unlocked: false)
            } else {
                await self.missed()
            }
        }
    }

    /// The store's item on the card (`unlocked`: a locked card after Face ID becomes its item's own).
    func apply(_ card: CardItem?, look: CardLook = CardLook(), unlocked: Bool) {
        // What's open stays as it is: words don't change under somebody's eyes.
        guard !isOpen else { return }
        guard let card, card.id == itemId else {
            if unlocked {
                (unlockMessage, fetch) = ("it isn’t on this phone any more ♡", .gone)
            } else if kind == .note, spare != nil {
                take(spare)
            } else if kind == .letter {
                (fetch, isWanted, isHeartWanted, play.waits) = (.gone, false, false, nil)
                showActions()
            }
            return
        }
        if unlocked { hasUnlocked = true }
        if !card.mine { name = card.from }
        isKnown = true
        switch card.kind {
        case .note, .letter:
            kind = card.kind == .note ? .note : .letter
            if look.isHearted, heart == .none { heart = .there }
            heading = kind == .note ? "a little note from \(name)" : "a letter from \(name)"
            lockedUntil = card.lockedUntil
            // Face ID was the tap: it opens by itself.
            if unlocked, !isDated { want() }
            if isDated {
                (isWanted, isHeartWanted, play.waits, envelope) = (false, false, nil, "")
                CardFiles.warm(scene, pictures, dark: fit.dark)
            } else if card.waiting {
                fetch = .coming
            } else {
                take(look.words(of: card))
            }
            showActions()
        case .jar:
            kind = .jar
            if unlocked { heading = "new notes in the jar" }
            showActions()
            loadJar()
        case .signal:
            messageId = card.id
            signal = CardSignal.named(card.signal ?? "") ?? look.signal(card.signal)
            if unlocked {
                kind = .signal
                heading = Self.plain(AppSignals.words(card.signal ?? "", sender: "", from: name, answers: card.answers)?.title ?? "\(name) sent you \(signal?.said ?? "a signal")")
            }
        }
    }

    /// The words are here; if it was pressed already, it opens now.
    private func take(_ new: CardWords?) {
        guard let new, !isOpen else { return }
        // From the plain envelope (a locked one, an older notification) to its own: that takes its place first, then it opens.
        let paper = CardPaper.key(new), isOther = paper != envelope
        envelope = paper
        words = new
        fetch = .none
        layOut()
        if isWanted { open(after: isOther ? 0.25 : 0) }
    }

    private func missed() {
        guard !isOpen else { return }
        (fetch, isWanted, isHeartWanted, play.waits) = (.missed, false, false, nil)
    }

    private func noStore() {
        guard !isOpen, words == nil else { return }
        switch kind {
        case .locked: unlockMessage = Self.notSetUp
        case .note where spare != nil: take(spare)
        case .signal: if signal == nil { signal = CardSignal.named("thinking") }
        case .jar: stage = .failed(Self.notSetUp)
        default: missed()
        }
    }

    // MARK: locked notifications

    /// No kind, no words, no name until Face ID.
    private func lock() {
        guard !isOpen else { return }
        kind = .locked
        stage = .sealed
        heading = CardItem.lockedWords
        (words, page, spare, signal, lockedUntil, isWanted, fetch, play) = (nil, nil, nil, nil, nil, false, .none, ScenePlay())
        (envelope, seal, heart, isHeartWanted, isChoosing) = ("", "heart", .none, false, false)
        setActions([NotificationButtons.openApp])
    }

    /// Face ID (or the passcode), then the item's own card.
    func unlock() {
        guard kind == .locked, !unlocking, fetch != .gone else { return }
        unlocking = true
        unlockMessage = nil
        let context = LAContext()
        context.evaluatePolicy(.deviceOwnerAuthentication, localizedReason: "Open this card") { ok, _ in
            _ = context // it asks for as long as somebody holds it
            Task { @MainActor in
                self.unlocking = false
                guard ok else {
                    self.unlockMessage = "it stays closed for now ♡"
                    return
                }
                if let id = self.itemId {
                    self.loadFromStore(id, unlocked: true)
                } else {
                    // The evening's reminder is about the jar, not about one note.
                    self.hasUnlocked = true
                    self.kind = .jar
                    self.heading = "new notes in the jar"
                    self.showActions()
                    self.loadJar()
                }
            }
        }
    }

    // MARK: opening

    /// A tap on the card.
    func press() {
        switch kind {
        case .locked: unlock()
        case .jar: if !isOpen { pull() }
        case .signal: break
        case .note, .letter:
            if isOpen { if page?.isCut == true { openInApp() } } else { openEnvelope() }
        }
    }

    func openEnvelope() {
        guard kind == .note || kind == .letter, stage == .sealed, fetch != .gone else { return }
        if isDated {
            // It only shakes its head: the day is on it.
            if (play.start ?? .distantPast).timeIntervalSinceNow < -scene.done { play = ScenePlay(start: Date(), from: 0, to: scene.done) }
            return
        }
        if page != nil { return open() }
        guard !isWanted else { return }
        want()
        if fetch == .missed, let id = itemId {
            fetch = .coming
            loadFromStore(id, unlocked: false)
        } else if kind == .note {
            // A store that takes this long (the app is busy with it) isn't waited for: the notification has the words, or their beginning.
            Task {
                try? await Task.sleep(for: .seconds(1.5))
                if isWanted, page == nil, fetch == .none { take(spare) }
            }
        }
    }

    /// It opens as soon as its words are here; until then the envelope rocks a little (not at once: mostly they are here in a moment).
    private func want() {
        isWanted = true
        play = ScenePlay(waits: Date().addingTimeInterval(0.15))
    }

    private func open(after pause: Double = 0) {
        guard page != nil, stage == .sealed else { return }
        probe(kind == .letter ? "open letter" : "open note")
        isWanted = false
        stage = .open
        let start = Date().addingTimeInterval(pause)
        play = ScenePlay(start: start, from: 0, to: scene.done, waits: play.waits)
        if heart == .there {
            (sticker, said) = (CardHeart.rests, Self.isOnIt)
        } else if isHeartWanted {
            stick(at: start.addingTimeInterval(scene.done + 0.1))
        }
        isHeartWanted = false
        showActions()
        speak(words?.spoken)
        guard fromCore, let id = itemId else { return }
        // Off the main thread: the opened mark goes from here (the writer sees it was read), and the first widget reload in this process sets
        // up its connection, which would otherwise land in the middle of the opening and cost it frames.
        Task.detached(priority: .utility) {
            _ = await CardWork.run("the opened mark") { RustCore.markOpened(id) }
            WidgetCenter.shared.reloadAllTimelines()
        }
    }

    // MARK: a heart on it

    private static let isOnIt = "your heart is on it ♡"

    /// Only on one that's in the store and may be opened.
    private var canHeart: Bool { isMail && fromCore && itemId != nil && !isDated && fetch != .gone && (kind == .note || isKnown) }

    /// "heart this note": a closed one opens first; then the heart is stuck on the page and goes, and the card says whether it went. One that's
    /// on it already only beats: there's never a second.
    func giveHeart() {
        guard canHeart, heart != .sending else { return }
        isChoosing = false
        if !isOpen {
            isHeartWanted = true
            openEnvelope()
        } else if heart == .there || heart == .sent {
            (sticker, said) = (CardHeart.beats(Date()), "your heart is on it already ♡")
            UIAccessibility.post(notification: .announcement, argument: "your heart is on it already")
        } else {
            stick(at: Date())
        }
        showActions()
    }

    /// It lands on the page at `date` and is sent meanwhile.
    private func stick(at date: Date) {
        guard let id = itemId else { return }
        // (After one that didn't go it lies there already, pale: it gets its colour back.)
        sticker = sticker == nil ? CardHeart.lands(date) : CardHeart.beats(date)
        (heart, said) = (.sending, "sending your heart…")
        Task {
            let went = await CardWork.run("a heart") { CardSender.heart(on: id) }
            // Said only once it has landed.
            let lands = date.addingTimeInterval(0.6).timeIntervalSinceNow
            if lands > 0 { try? await Task.sleep(for: .seconds(lands)) }
            switch went {
            case .sent: (heart, said) = (.sent, "your heart went to \(name) ♡")
            case .missed: (heart, said) = (.failed, "your heart didn’t go, try again")
            case .notSetUp: (heart, said) = (.failed, "open ilov3u once, then it works from here")
            }
            sticker?.isPale = went != .sent
            showActions()
            if let said { UIAccessibility.post(notification: .announcement, argument: said) }
        }
    }

    /// VoiceOver reads what came out, once it's there.
    private func speak(_ words: String?) {
        guard let words, UIAccessibility.isVoiceOverRunning else { return }
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) { UIAccessibility.post(notification: .announcement, argument: words) }
    }

    /// Once per process, while the first card is still sealed: WidgetKit's connection is set up in the background, so the first button press
    /// doesn't pay for it.
    private static var warmedServices = false
    private static func warmServices() {
        guard !warmedServices else { return }
        warmedServices = true
        Task.detached(priority: .utility) {
            _ = WidgetCenter.shared
        }
    }

    // MARK: the jar

    enum PullFailure: Error { case notSetUp, empty, stuck, locked }

    /// How full it is, and whether it may be opened from here.
    private func loadJar() {
        let mayRead = hasUnlocked
        Task.detached(priority: .userInitiated) {
            guard let host = CardStore.host() else { return await self.noStore() }
            if !mayRead, CardItem.isLocked(host.core) { return await self.lock() }
            if let count = Self.count(host) { await self.counted(count) }
        }
    }

    private nonisolated static func count(_ host: CoreHost) -> (total: Int, fresh: Int)? {
        guard let json = try? host.core.jarSummary(day: RustCore.today()),
              let summary = try? JSONSerialization.jsonObject(with: Data(json.utf8)) as? [String: Any],
              let total = (summary["total"] as? NSNumber)?.intValue else { return nil }
        return (total, (summary["fresh"] as? NSNumber)?.intValue ?? 0)
    }

    private func counted(_ count: (total: Int, fresh: Int)) {
        guard kind == .jar, stage == .sealed else { return }
        jar = count
        if count.total < 1 { nothing() }
        CardFiles.warm(scene, pictures, dark: fit.dark)
    }

    private func nothing() {
        stage = .failed(Self.empty)
        setActions([NotificationButtons.openApp])
    }

    /// "Pull one": the core draws from this person's jar on this phone (the same draw as in the app), and the note comes out; then its opened
    /// mark and the server's record of the draw go. A second press while it's still moving is the same press.
    func pull() {
        guard kind == .jar, stage != .pulling else { return }
        if let start = play.start, Date().timeIntervalSince(start) < scene.done { return }
        let id = pullId ?? UUID().uuidString, mayRead = hasUnlocked
        pullId = id
        // The note that's out goes back in as the next one comes.
        before = page
        (page, words) = (nil, nil)
        stage = .pulling
        play = ScenePlay(waits: Date().addingTimeInterval(0.15))
        Task.detached(priority: .userInitiated) {
            let result = Self.draw(id, mayRead: mayRead), host = CardStore.host()
            let left = host.flatMap { Self.count($0) }
            await self.pulled(result, left: left)
            // After the note is out: its opened mark, and the server's record of the first draw (no more reminder tonight). Whatever can't
            // go now goes with the app.
            guard case .success(let (card, opened)) = result, let host else { return }
            await CardWork.run("the pulled note's marks") {
                for mark in [opened, card.id].compactMap({ $0 }) { _ = try? host.sendQueued(itemId: mark, timeout: 8) }
            }
            WidgetCenter.shared.reloadAllTimelines()
        }
    }

    private nonisolated static func draw(_ id: String, mayRead: Bool) -> Result<(CardItem, String?), PullFailure> {
        guard let host = CardStore.host() else { return .failure(.notSetUp) }
        if !mayRead, CardItem.isLocked(host.core) { return .failure(.locked) }
        do {
            guard let json = try host.core.jarPull(requestId: id, day: RustCore.today(), feeling: nil, energy: 2, prefer: nil) else { return .failure(.empty) }
            guard let pulled = try JSONSerialization.jsonObject(with: Data(json.utf8)) as? [String: Any], let note = pulled["noteId"] as? String,
                  let card = try CardItem.load(id: note, core: host.core, partnerName: RustCore.snapshot(host)?.partnerName) else { return .failure(.stuck) }
            return .success((card, pulled["openedId"] as? String))
        } catch {
            return .failure(.stuck)
        }
    }

    /// The draw's note on the jar card, or why there isn't one.
    func pulled(_ result: Result<(CardItem, String?), PullFailure>, left: (total: Int, fresh: Int)? = nil) {
        guard kind == .jar, stage == .pulling else { return }
        if let left { jar = left }
        switch result {
        case .success(let (card, _)):
            pullId = nil
            words = CardWords(kind: .jar, paper: CardWords.slip(card.id), text: card.text, name: card.mine ? "" : card.from)
            layOut()
            stage = .pulled
            play = ScenePlay(start: Date(), from: 0, to: scene.done, waits: play.waits)
            showActions()
            speak(words?.spoken)
        case .failure(let why):
            let out = before
            before = nil
            if let out {
                // The note that's out stays out, as it was.
                (page, words) = (out, out.words)
                stage = .pulled
                play = ScenePlay(from: scene.done, to: scene.done)
                if why == .empty { jar = (0, 0) }
                setActions(why == .empty || why == .notSetUp ? [NotificationButtons.openApp] : [NotificationButtons.stuck, NotificationButtons.openApp])
                speak(why == .empty ? Self.empty : "it got stuck")
                return
            }
            play = ScenePlay()
            switch why {
            case .empty:
                jar = (0, 0)
                nothing()
            case .notSetUp:
                stage = .failed(Self.notSetUp)
                setActions([NotificationButtons.openApp])
            case .locked: lock()
            case .stuck:
                stage = .failed(Self.stuck)
                setActions([NotificationButtons.stuck, NotificationButtons.openApp])
            }
        }
    }

    // MARK: answering a signal

    /// "send a signal" under a note or a letter: the six come up over it, or go away again.
    func chooseSignal() {
        guard isMail else { return }
        isChoosing.toggle()
        // (One still on its way goes on, and the tray comes back if it didn't go.)
        if isChoosing, !isBusy { reply = .idle }
        showActions()
    }

    /// Answers the signal with `key` (the same one, or another), or sends it from under a note, sealed on the phone like every signal. The tile
    /// answers at once; "sent to …" comes only when the server has it, and then the card closes (or it's the note again).
    func sendSignal(_ key: String) {
        guard kind == .signal || isChoosing, !isBusy, CardSignal.named(key) != nil else { return }
        reply = .sending(key)
        let isAnswer = kind == .signal, pressed = Date(), answers = signal?.key.isEmpty == false ? signal?.key : nil, about = itemId ?? messageId ?? "signal"
        Task {
            let went = await CardWork.run("a signal") { CardSender.deliver(key, answers: answers, about: about) }
            // Long enough for the pressed tile to be seen.
            let seen = 0.35 + pressed.timeIntervalSinceNow
            if seen > 0 { try? await Task.sleep(for: .seconds(seen)) }
            switch went {
            case .notSetUp: reply = .failed(key, "open ilov3u once, then it works from here")
            case .missed: reply = .failed(key, "it didn’t go, tap again")
            case .sent:
                sentAt = Date()
                reply = .sent(key)
                if isAnswer { setActions([]) }
                LocalStore.markTapSent(key)
                Task.detached(priority: .utility) { WidgetCenter.shared.reloadAllTimelines() }
            }
            if case .failed(_, let why) = reply { UIAccessibility.post(notification: .announcement, argument: why) }
            guard went == .sent else {
                if !isAnswer {
                    isChoosing = true
                    showActions()
                }
                return
            }
            UIAccessibility.post(notification: .announcement, argument: "sent to \(name)")
            try? await Task.sleep(for: .seconds(UIAccessibility.isVoiceOverRunning ? 2.6 : 1.8))
            if isAnswer { return dismiss() }
            (reply, isChoosing) = (.idle, false)
            showActions()
        }
    }

    #if DEBUG
    /// The card tests take their picture of the last frame.
    func finish() {
        play = ScenePlay(from: play.to, to: play.to)
        if sticker != nil { sticker = CardHeart.rests }
    }
    #endif
}

// MARK: - how it was written

/// What a card needs from an item's words besides what CardItem reads: its paper, its hand, its seal, a signal's own name and colour.
struct CardLook: Equatable {
    var paper: String?, colour: String?, font: String?, seal: String?, signature: String?, name: String?, emoji: String?, sound: String?
    /// This person's heart is on it, and went.
    var isHearted = false

    init(_ body: String? = nil) {
        guard let body, let raw = (try? JSONSerialization.jsonObject(with: Data(body.utf8))) as? [String: Any] else { return }
        func text(_ key: String) -> String? {
            guard let value = (raw[key] as? String)?.trimmingCharacters(in: .whitespacesAndNewlines), !value.isEmpty else { return nil }
            return value
        }
        (paper, colour, font, seal) = (text("paper"), text("colour"), text("font"), text("seal"))
        (signature, name, emoji, sound) = (text("signature"), text("name"), text("emoji"), text("sound"))
    }

    /// A note's or a letter's page, without its words. A paper or a seal this phone doesn't know becomes the plain one.
    func page(_ kind: CardWords.Kind) -> CardWords {
        var words = CardWords(kind: kind, font: font ?? "")
        words.paper = paper.flatMap { CardPaper.knows(kind, $0) ? $0 : nil } ?? colour ?? ""
        if let seal, CardFiles.path("cd-seal-\(seal)", "png") != nil { words.seal = seal }
        return words
    }

    func words(of card: CardItem) -> CardWords {
        var words = page(card.kind == .letter ? .letter : .note)
        (words.title, words.text) = (card.title, card.text)
        words.name = card.mine ? "" : (words.kind == .letter ? signature : nil) ?? card.from
        if card.letterKind == "open_when", let when = card.openWhen { words.when = "open when \(when)" }
        return words
    }

    /// One the two of them made, or one of the old ones that aren't sent any more.
    func signal(_ key: String?) -> CardSignal? {
        if let name { return .own(name: name, emoji: emoji, colour: colour, sound: sound) }
        guard let old = TapCatalog.all.first(where: { $0.key == key }) else { return nil }
        return .own(name: old.label, emoji: old.emoji, colour: nil, sound: old.key)
    }
}

// MARK: - the store and the network, away from the main thread

/// The core's store, open for a few seconds so that one press opens it once.
enum CardStore {
    private static let lock = NSLock()
    nonisolated(unsafe) private static var opened: (host: CoreHost, at: Date)?

    static func host() -> CoreHost? {
        lock.lock(); defer { lock.unlock() }
        if let opened, abs(opened.at.timeIntervalSinceNow) < 6 { return opened.host }
        opened = RustCore.extensionHost().map { ($0, Date()) }
        return opened?.host
    }
}

enum CardWork {
    /// Something that has to reach the server even if the card is closed meanwhile: iOS lets it finish.
    @discardableResult
    static func run<T: Sendable>(_ why: String, _ work: @escaping @Sendable () -> T) async -> T {
        await withCheckedContinuation { done in
            let once = Once()
            ProcessInfo.processInfo.performExpiringActivity(withReason: why) { _ in
                // (iOS calls it a second time when it can't wait any longer; the work has its own time limits.)
                if once.isFirst() { done.resume(returning: work()) }
            }
        }
    }

    private final class Once: @unchecked Sendable {
        private let lock = NSLock()
        private var used = false
        func isFirst() -> Bool {
            lock.lock(); defer { lock.unlock() }
            defer { used = true }
            return !used
        }
    }
}

enum CardSender {
    enum Went { case sent, missed, notSetUp }
    private static let kept = "answers that wait"

    /// True to its word: `sent` only when nothing of it waits in the store any more. One that didn't go is remembered, and "tap again" sends that
    /// very same item (the app may have sent it meanwhile), so it can't arrive twice.
    static func deliver(_ key: String, answers: String?, about: String) -> Went {
        guard let host = CardStore.host(), RustCore.joined(host) else { return .notSetUp }
        let place = "\(about) \(key)", old = waiting()[place]
        do {
            let item: String
            if let old {
                guard try waits(old, host) else {
                    keep(place, nil)
                    return .sent
                }
                try host.core.sendAgain(id: old)
                item = old
            } else {
                var body = ["signal": key]
                body["answers"] = answers
                item = try host.core.send(kind: "signal", json: String(decoding: JSONSerialization.data(withJSONObject: body), as: UTF8.self), media: nil, visibleAt: nil, viewOnce: false)
                keep(place, item)
            }
            _ = try? host.sendQueued(itemId: item, timeout: 12)
            guard try !waits(item, host) else { return .missed }
            keep(place, nil)
            return .sent
        } catch {
            return .missed
        }
    }

    /// A heart on a note or a letter. True to its word as well, and never a second one: a heart that's there already is it, and one that still
    /// waits here is sent again.
    static func heart(on item: String) -> Went {
        guard let host = CardStore.host(), RustCore.joined(host) else { return .notSetUp }
        do {
            let since = try host.core.openItem(id: item)?.createdAt, one: String
            if let old = try ours(item, since: since, host) {
                guard try waits(old, host) else { return .sent }
                try host.core.sendAgain(id: old)
                one = old
            } else {
                // (nil: the core has it already.)
                guard let new = try host.core.react(parent: item, reaction: "heart") else { return .sent }
                one = new
            }
            _ = try? host.sendQueued(itemId: one, timeout: 12)
            return try waits(one, host) ? .missed : .sent
        } catch {
            return .missed
        }
    }

    /// This person's heart is on it, and the server has it.
    static func isHearted(_ item: String, since: Int64, _ host: CoreHost) -> Bool {
        guard let one = try? ours(item, since: since, host) else { return false }
        return (try? waits(one, host)) == false
    }

    /// The heart this person put on it. (Looked for a day further back than the item: two phones' clocks needn't agree.)
    private static func ours(_ item: String, since: Int64?, _ host: CoreHost) throws -> String? {
        try host.core.itemsWhere(kinds: ["reaction"], since: since.map { $0 - 86_400 }, limit: nil, before: nil).last { one in
            guard one.mine, one.state == "open", let body = one.body?.data(using: .utf8),
                  let raw = (try? JSONSerialization.jsonObject(with: body)) as? [String: Any] else { return false }
            return raw["parent"] as? String == item && raw["reaction"] as? String == "heart"
        }?.id
    }

    private static func waits(_ item: String, _ host: CoreHost) throws -> Bool { try host.core.sending().contains { $0.id == item } }

    private static func waiting() -> [String: String] { UserDefaults.standard.dictionary(forKey: kept) as? [String: String] ?? [:] }

    private static func keep(_ place: String, _ item: String?) {
        var all = waiting()
        // Only the ones that didn't go are in it; more than a few and it's an old phone's leftovers.
        if all.count > 20 { all = [:] }
        all[place] = item
        UserDefaults.standard.set(all, forKey: kept)
    }
}

// MARK: - its buttons

/// The buttons under the card once it has changed. The first set comes from the app's categories (ios/App/App/Notifications.swift): an
/// icon, the words, then a colour emoji.
enum NotificationButtons {
    /// The three under a note and a letter: a heart on it, a signal, the app.
    static func heart(_ heart: NoteCardModel.Heart, on what: String) -> UNNotificationAction {
        switch heart {
        case .there, .sent: return here("your heart is on it", NotificationActions.heart, "heart.fill")
        case .failed: return here("try the heart again", NotificationActions.heart, "heart")
        case .none, .sending: return here("heart this \(what)", NotificationActions.heart, "heart")
        }
    }
    static let signals = here("send a signal", NotificationActions.signals, "hand.wave")
    static func back(to what: String) -> UNNotificationAction { here("back to the \(what)", NotificationActions.signals, "arrow.uturn.backward") }
    static let stuck = here("It got stuck, try again ✨", NotificationActions.pull, "sparkles")
    static func pull(again: Bool) -> UNNotificationAction { here(again ? "Pull another ✨" : "Pull one ✨", NotificationActions.pull, "sparkles") }
    static let openApp = UNNotificationAction(identifier: NotificationActions.openApp, title: "open in app", options: [.foreground],
                                              icon: UNNotificationActionIcon(systemImageName: "arrow.up.forward.app"))

    private static func here(_ title: String, _ id: String, _ icon: String) -> UNNotificationAction {
        UNNotificationAction(identifier: id, title: title, options: [], icon: UNNotificationActionIcon(systemImageName: icon))
    }
}

// MARK: - the card

struct NoteCardView: View {
    @ObservedObject var model: NoteCardModel
    @Environment(\.accessibilityReduceMotion) private var still

    var body: some View {
        card
            .frame(maxWidth: .infinity)
            .fixedSize(horizontal: false, vertical: true)
            .background(GeometryReader { proxy in Color.clear.preference(key: CardHeight.self, value: proxy.size.height) })
            .onPreferenceChange(CardHeight.self) { height in model.reportHeight(height) }
            .frame(maxHeight: .infinity, alignment: .top)
            .background { CardTone.ground(model.fit.dark).ignoresSafeArea() }
    }

    @ViewBuilder private var card: some View {
        if model.kind == .signal {
            SignalCard(signal: model.signal, heading: model.heading, name: model.name, reply: model.reply, sentAt: model.sentAt, fit: model.fit) { model.sendSignal($0) }
        } else {
            let hint = model.hint
            ZStack(alignment: .bottom) {
                SceneCard(scene: model.scene, envelope: model.envelope, play: model.play, fit: model.fit, heading: model.heading, hint: hint.words, isCalm: hint.isCalm,
                          isOpen: model.isOpen, page: model.page, before: model.before, count: model.jar.fresh, day: model.isDated ? model.lockedUntil : nil,
                          pictures: model.pictures, heart: model.sticker, said: model.said, isSaidLoud: model.heart != .sending,
                          least: model.isChoosing ? SignalTray.high + SignalTray.peek : 0) { model.press() }
                    .accessibilityHidden(model.isChoosing)
                // (Only the tray moves here: the card's height is iOS's to animate.)
                ZStack(alignment: .bottom) {
                    if model.isChoosing {
                        SignalTray(name: model.name, back: "back to the \(model.what)", reply: model.reply, fit: model.fit,
                                   pick: { model.sendSignal($0) }, close: { model.chooseSignal() })
                            .transition(still ? .opacity : .move(edge: .bottom))
                    }
                }
                .animation(still ? .easeOut(duration: 0.2) : .spring(duration: 0.42, bounce: 0.12), value: model.isChoosing)
            }
            .clipped()
        }
    }
}

/// The card's natural height (see NoteCardView.body).
struct CardHeight: PreferenceKey {
    static var defaultValue: CGFloat = 0
    static func reduce(value: inout CGFloat, nextValue: () -> CGFloat) { value = max(value, nextValue()) }
}
