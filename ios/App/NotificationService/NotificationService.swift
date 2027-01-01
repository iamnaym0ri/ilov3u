import Foundation
import Ilov3uKit
import Intents
import UserNotifications
import WidgetKit

/// ilov3u's Notification Service Extension.
///
/// **Content pushes** (ENCRYPTION.md §6; they carry `ilov3u`: the space and item ids, the MLS
/// messages and a small sealed item when they fit) arrive as "something new ♡" and are opened here
/// by the core (`CoreHost.handlePush`, Shared/Core.swift): it processes the messages, opens the item
/// (one fetch at most when the push couldn't carry it), and says how the notification reads. The
/// result is saved for the app and the widgets, which reload. With locked notifications on, or on
/// any failure (a busy store, no key, no network, out of time), the neutral words stay and the app
/// catches up when opened.
///
/// Little notes, letters and jar notes are content pushes too (phase 4a): the core words them,
/// and they arrive with a drawn envelope or the jar (bundled here, nothing downloaded), so they look
/// special next to an ordinary chat message. A note's and a letter's envelope is its own paper's (Envelopes/, made by the web app's
/// lab/env-export.mjs), and the card is told the paper, so it never shows another envelope first; a letter that opens later stays in the
/// plain one and says nothing of its paper. With locked notifications on, a note, letter, jar note
/// or signal keeps the neutral words and gets the LOCKED category: its card asks for Face ID first.
///
/// The chat is on the core too (phase 5a): a message, a named signal or one of the seven arrives
/// the same way, worded by the core. A plain photo (never a spoiler or one to see once) gets its
/// thumbnail, and only its thumbnail (`CoreHost.pushThumbnail`); with the chat lock's hidden
/// previews on, a chat message keeps the neutral words. The icon's badge is this phone's own count
/// (`badge(day:)`: unread messages, unopened notes and letters, the jar's new notes). The older
/// chat's pushes, opened here with a passphrase keyring, are gone.
final class NotificationService: UNNotificationServiceExtension {
    private var contentHandler: ((UNNotificationContent) -> Void)?
    private var best: UNNotificationContent?

    override func didReceive(_ request: UNNotificationRequest,
                             withContentHandler contentHandler: @escaping (UNNotificationContent) -> Void) {
        self.contentHandler = contentHandler
        best = request.content

        guard let content = request.content.mutableCopy() as? UNMutableNotificationContent else {
            return deliver(request.content)
        }

        if content.userInfo["ilov3u"] != nil {
            // Off this thread, so serviceExtensionTimeWillExpire can still hand over the neutral words.
            let info = content.userInfo
            // Quiet hours (the server's `hush`): it arrives, and nothing lights up the lock screen.
            let quiet = content.interruptionLevel == .passive
            DispatchQueue.global(qos: .userInitiated).async { [self] in
                let opened = Self.openContentPush(info, quiet: quiet)
                Self.present(opened, in: content)
                let shown = Self.communicate(opened, content)
                DispatchQueue.main.async { self.deliver(shown) }
                // after it: the main queue takes them in this order
                DispatchQueue.main.async { Self.sharpen(opened) }
            }
            return
        }

        deliver(content)
    }

    /// What the extension makes of a content push: the core's work, the icon's badge from this
    /// phone's own counts, and a chat photo's thumbnail.
    struct Opened {
        let handled: CoreHost.PushHandled
        var badge: UInt32?
        var thumbnail: URL?
        /// Said instead of the core's words: a drawing for a lock screen that's switched off, or asleep.
        var words: String?
        /// request 539: Apple took the start of its card on the lock screen: the notification makes no sound.
        var onScreen = false
        /// The partner's name, for a shrine line's title (NOTIFICATIONS.md 2.2) and their picture's
        /// notification (N1). It stays on the phone.
        var partner: String?
        /// lists/101: a candle's or an offering's notice, its category and the item it's about (the
        /// buttons' `ref`: Notifications.swift).
        var ledge: (category: String, ref: String)?
        /// request 522: it says a coupon was used, so it opens the shrine the coupon is on.
        var coupon = false
        /// request 525: the pinned drawing it's about: it opens in "our sketchbook".
        var doodle: String?
        /// request 586: a drawing that goes on this person's screen: its buttons wipe it off or draw back.
        var screen = false
        /// A signal the two of them made: the core gives it no category, so without one of its own it had no card.
        var ownSignal = false
        /// A note's or a letter's paper and seal, for its envelope: never for a letter whose day hasn't come (`later`).
        var look: [String: String]?
        var later = false
        /// A photo for the widget "latest from them": a sharper copy is made once the notification is out.
        var latest: (thing: LatestFromThem.Thing, host: CoreHost)?
    }

    /// The core's work for a content push, in budget (20 s of the extension's 30), or nil. `quiet`: it's
    /// this person's quiet hours.
    static func openContentPush(_ info: [AnyHashable: Any], quiet: Bool = false) -> Opened? {
        var plain: [String: Any] = [:]
        for (key, value) in info { if let key = key as? String { plain[key] = value } }
        guard let host = RustCore.extensionHost(),
              let payload = try? JSONSerialization.data(withJSONObject: plain) else { return nil }
        let handled = host.handlePush(payload, budget: 20)
        RustCore.recordPush(handled)
        WidgetCenter.shared.reloadAllTimelines()
        var opened = Opened(handled: handled)
        // request 539: a drawing deleted for both leaves no strokes behind while the app sleeps.
        DrawnCards.forget { LoveNotes.gone($0, host: host) }
        guard let outcome = handled.outcome, outcome.opened else { return opened }
        opened.badge = try? host.core.badge(day: RustCore.today())
        if outcome.kind == "signal", !outcome.locked, (outcome.category ?? "").isEmpty, let itemId = outcome.itemId,
           let item = try? host.core.openItem(id: itemId) {
            opened.ownSignal = isOwnSignal(item.body)
        }
        if outcome.kind == "note" || outcome.kind == "letter", !outcome.locked, let itemId = outcome.itemId, let item = try? host.core.openItem(id: itemId) {
            opened.later = outcome.kind == "letter" && TimeInterval(item.visibleAt ?? 0) > Date().timeIntervalSince1970
            opened.look = envelope(item, later: opened.later)
        }
        if outcome.category == "SHRINE" || PartnerAvatar.shows(kind: outcome.kind, opened: outcome.opened, locked: outcome.locked, hiddenChat: outcome.kind == "chat" && ChatPreviews.hidden) {
            opened.partner = RustCore.snapshot(host)?.partnerName?.trimmingCharacters(in: .whitespacesAndNewlines)
        }
        // build 6: never on a locked notice (its buttons would give it away); present() keeps it neutral too.
        if outcome.category == "SHRINE", outcome.kind == "shrine_notice", !outcome.locked, let itemId = outcome.itemId,
           let notice = RustCore.shrineNotice(itemId, host: host) {
            opened.coupon = notice.type == "coupon"
            if RustCore.aboutDrawing(notice, host: host) { opened.doodle = notice.ref }
            if let category = RustCore.ledgeCategory(noticeType: notice.type, opened: outcome.opened, locked: outcome.locked) {
                opened.ledge = (category, notice.ref)
            }
        }
        // requests 491 and 503: a drawing made by hand. It's painted here from its strokes, on this person's
        // own screen when it was drawn over it (Shared/LoveNote.swift), and the widgets draw again now.
        // With locked notifications, or hidden previews, nothing of it is shown. No card (switched off, refused, no
        // token, Apple's no, asleep in quiet hours): the picture is on the notification itself (request 568).
        if outcome.category == "CHAT_DRAWING", !outcome.locked, let itemId = outcome.itemId,
           let item = try? host.core.openItem(id: itemId), !item.mine, let note = LoveNotes.note(item) {
            LoveNotes.remember(note.id)
            WidgetCenter.shared.reloadTimelines(ofKind: LoveNotes.kind)
            if ChatPreviews.hidden { return opened }
            opened.thumbnail = LoveNotes.attachment(note, host: host)
            opened.words = DrawnPrefs.words(note)
            if note.drawing.on != nil, DrawnPrefs.allowed { opened.screen = true }
            if DrawnPrefs.card(on: note.drawing.on, quiet: quiet) {
                opened.onScreen = LiveStart.ask(item: note.id, drawing: note.raw, at: note.at, awake: quiet ? DrawnPrefs.awake() : nil, timeout: min(4, max(1, 24 - handled.seconds)))
            }
            return opened
        }
        // A chat photo's thumbnail, in what's left of the budget (the full picture never comes here).
        if outcome.picture == "thumb", !outcome.locked, !ChatPreviews.hidden, let itemId = outcome.itemId {
            opened.thumbnail = host.pushThumbnail(itemId: itemId, timeout: max(1, 20 - handled.seconds))
            keepForWidget(itemId, &opened, host)
        }
        return opened
    }

    /// What an envelope shows of its item: the paper, the colour an older note has instead, the seal. Nothing of one that's still closed by its
    /// date, or whose words aren't on this phone yet.
    static func envelope(_ item: CoreItem, later: Bool) -> [String: String]? {
        guard !later, item.state == "open", let data = item.body?.data(using: .utf8),
              let words = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any] else { return nil }
        return ["paper", "colour", "seal"].reduce(into: [String: String]()) { look, key in
            if let word = words[key] as? String, !word.isEmpty, word.count < 40 { look[key] = word }
        }
    }

    /// Its little picture: the paper's own envelope, the plain paper's for one this phone doesn't know.
    static func envelopePicture(_ kind: String?, _ look: [String: String]) -> URL? {
        guard let kind else { return nil }
        return [look["paper"], look["colour"], kind == "note" ? "butter" : "cream"].compactMap { $0 }.lazy
            .compactMap { Bundle.main.url(forResource: "envelope-\(kind)-\($0)", withExtension: "jpg") }.first
    }

    /// The same small picture for the widget "latest from them", where one is on a Home Screen (Shared/LatestFromThem.swift).
    private static func keepForWidget(_ itemId: String, _ opened: inout Opened, _ host: CoreHost) {
        guard LatestFromThem.isPlaced, !LatestFromThem.isChecked, let item = try? host.core.openItem(id: itemId),
              let thing = LatestFromThem.thing(item), let photo = thing.photo else { return }
        // the notification has the first picture of a message, which may be a video's
        let first = CoreHost.mediaFiles(item.media).filter { $0.role == "thumb" }.map(\.part).min()
        if first == photo.part, let picture = opened.thumbnail, LatestFromThem.keep(picture, of: thing, isSharp: false) {
            WidgetCenter.shared.reloadTimelines(ofKind: LatestFromThem.kind)
        }
        if LatestFromThem.isLarge { opened.latest = (thing, host) }
    }

    /// The larger widgets want more pixels. Nobody waits for it: the notification is out, and if iOS ends this process first, the small
    /// picture stays until the app is opened.
    static func sharpen(_ opened: Opened?) {
        guard let latest = opened?.latest else { return }
        ProcessInfo.processInfo.performExpiringActivity(withReason: "latest from them") { isOver in
            guard !isOver, LatestFromThem.fetchSharp(latest.thing, host: latest.host, timeout: 15) else { return }
            WidgetCenter.shared.reloadTimelines(ofKind: LatestFromThem.kind)
        }
    }

    /// One the two of them made carries its own name. An answer (`answers`) and a comfort have no card, as before.
    static func isOwnSignal(_ body: String?) -> Bool {
        guard let data = body?.data(using: .utf8), let words = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any],
              words["answers"] == nil, words["comfort"] == nil, let name = words["name"] as? String else { return false }
        return !name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
    }

    /// The kinds a card opens (NotificationContent): with locked notifications, their LOCKED card.
    static let cardKinds: Set<String> = ["note", "letter", "jar", "signal"]

    /// Where a tap on the notification opens the app (src/lib/native.js reads `navigate`).
    static func navigate(kind: String?, itemId: String?) -> String {
        switch kind {
        case "chat", "signal": return "/world/chat"
        // request 491: a love note opens to its replay.
        case "drawing": return itemId.map { "/world/draw?item=\($0.lowercased())" } ?? "/world/draw"
        // request 525: a drawing they pinned: play's sketchbook, open on it.
        case "doodle": return itemId.map { "/world/play?doodle=\($0)" } ?? "/world/play"
        case "note", "letter", "jar": return itemId.map { "/world/mail?item=\($0)" } ?? "/world/mail"
        // 2l: "{name} opened your letter" (the opened mark's id isn't a letter's): the section.
        case "opened": return "/world/mail"
        // request 568: the wish for their wallpaper: the sheet it's given with.
        case "screen_wish": return "/world/me/drawings?give=1"
        // 2k: partner B's feeling note opens Us, where their tag is.
        case "feeling_note": return "/world/me"
        // Today's question, answered by the partner: the question itself (their answer stays closed until this person's own).
        case "day_answer": return "/world/me?question=1"
        // The question game's bell: the game itself, where what waits comes first.
        case "ask": return "/world/play?ask=1"
        // lists/72: a shrine notice is about this person's own shrine (the one made for them).
        case "shrine_notice": return "/world?whose=mine"
        // request 522: a coupon was used: the shrine it was given on, the partner's.
        case "coupon": return "/world?whose=theirs"
        default: return "/world"
        }
    }

    /// The core's words, sound, buttons, thread and picture on the notification; unchanged (the
    /// neutral words) when it didn't open. Locked: the neutral words stay, and a card's kinds get
    /// the LOCKED category (a neutral card that asks for Face ID before it shows anything). A chat
    /// message with the chat lock's hidden previews keeps the neutral words too.
    static func present(_ opened: Opened?, in content: UNMutableNotificationContent) {
        guard let opened, let outcome = opened.handled.outcome, outcome.opened else { return }
        if let badge = opened.badge { content.badge = NSNumber(value: badge) }
        let hidden = outcome.kind == "chat" && ChatPreviews.hidden
        if outcome.locked || hidden {
            var info = content.userInfo
            info["itemId"] = outcome.itemId
            info["core"] = true
            info["locked"] = true
            if let kind = outcome.kind, cardKinds.contains(kind) {
                content.categoryIdentifier = "LOCKED"
            }
            if let kind = outcome.kind { info["navigate"] = navigate(kind: kind, itemId: outcome.itemId) }
            if hidden, let thread = outcome.thread { content.threadIdentifier = thread }
            content.userInfo = info
            return
        }
        if let title = outcome.title { content.title = title }
        // A reply: `replying to "…"` with the start of this person's own message (NOTIFICATIONS.md 2.1).
        if let subtitle = outcome.subtitle { content.subtitle = subtitle }
        // The shrine (NOTIFICATIONS.md 2.2): the title is the partner's name and the line's own title
        // its subtitle, so with previews hidden it reads "{name} · did something in your shrine ✧".
        if outcome.category == "SHRINE", let name = opened.partner, !name.isEmpty, let line = outcome.title {
            content.title = name
            content.subtitle = line
        }
        content.body = opened.words ?? outcome.body
        if let sound = outcome.sound { content.sound = UNNotificationSound(named: UNNotificationSoundName(rawValue: sound)) }
        if let category = opened.screen ? "SCREEN_DRAWING" : opened.ownSignal ? "TAP_OWN" : opened.later ? "LETTER_LATER" : opened.ledge?.category ?? outcome.category { content.categoryIdentifier = category }
        if let thread = outcome.thread { content.threadIdentifier = thread }
        // What the app's handlers read (Notifications.swift): which item, which kind, which signal.
        var info = content.userInfo
        info["itemId"] = outcome.itemId
        info["kind"] = outcome.kind == "signal" ? "tap" : outcome.kind
        if outcome.kind == "signal", let category = outcome.category {
            info["tap"] = category == "TAP" ? "thinking" : category.replacingOccurrences(of: "TAP_", with: "").lowercased()
        }
        if let ref = opened.ledge?.ref { info["ref"] = ref }
        info["core"] = true
        if let look = opened.look { info["look"] = look }
        if let doodle = opened.doodle {
            info["navigate"] = navigate(kind: "doodle", itemId: doodle)
        } else {
            info["navigate"] = navigate(kind: outcome.category == "CHAT_DRAWING" ? "drawing" : opened.coupon ? "coupon" : outcome.kind, itemId: outcome.itemId)
        }
        // request 539: the drawing itself is on the lock screen, so its notification only lies there, silent,
        // until the app iOS wakes for the card takes it away (App/DrawnOnScreen.swift).
        if opened.onScreen {
            content.interruptionLevel = .passive
            content.sound = nil
            info["onScreen"] = true
        }
        content.userInfo = info
        if outcome.picture == "thumb" {
            if let thumbnail = opened.thumbnail, let attachment = try? UNNotificationAttachment(
                identifier: "thumb", url: thumbnail, options: [UNNotificationAttachmentOptionsTypeHintKey: "public.jpeg"]) {
                content.attachments = [attachment]
            }
        } else if let name = outcome.picture, let attachment = drawn(name, opened) {
            content.attachments = [attachment]
        }
        if outcome.kind == "letter" || outcome.kind == "note" { content.relevanceScore = 1.0 }
        if outcome.kind == "feeling_note" { replaceOlderFeelingNotes() }
    }

    /// A push from the partner, opened and shown in its words, as a Communication Notification
    /// (N1): their picture large with the small app badge, from the copy the app keeps in the App
    /// Group (PartnerAvatar.swift), else the app's own letter avatar. The words, category, thread,
    /// sound and actions stay. Locked notifications, hidden chat previews, the app's own pushes and
    /// anything that didn't open keep the content as it is ("something new ♡" with the app icon).
    static func communicate(_ opened: Opened?, _ content: UNMutableNotificationContent) -> UNNotificationContent {
        guard let opened, let outcome = opened.handled.outcome,
              PartnerAvatar.shows(kind: outcome.kind, opened: outcome.opened, locked: outcome.locked,
                                  hiddenChat: outcome.kind == "chat" && ChatPreviews.hidden),
              let store = PartnerAvatarStore.shared else { return content }
        guard let picture = store.picture() ?? PartnerAvatar.letterAvatar(opened.partner) else { return content }
        store.purgeIfAsked()
        return PartnerAvatar.communication(content, name: PartnerAvatar.displayName(opened.partner), picture: picture,
                                           ids: store.ids(), donate: { PartnerAvatar.donate($0) }) ?? content
    }

    /// Only the newest feeling note stays (the Us v2 SPEC section 7): the older ones in its thread
    /// are taken off the lock screen and Notification Centre as the new one arrives.
    static func replaceOlderFeelingNotes() {
        let center = UNUserNotificationCenter.current()
        center.getDeliveredNotifications { delivered in
            let older = delivered.filter { $0.request.content.threadIdentifier == "feelings" }.map(\.request.identifier)
            if !older.isEmpty { center.removeDeliveredNotifications(withIdentifiers: older) }
        }
    }

    override func serviceExtensionTimeWillExpire() {
        if let best { deliver(best) }
    }

    private func deliver(_ content: UNNotificationContent) {
        guard let handler = contentHandler else { return }
        contentHandler = nil
        handler(content)
    }

    /// The drawing beside its words: the jar, or for a note and a letter their own envelope.
    private static func drawn(_ name: String, _ opened: Opened) -> UNNotificationAttachment? {
        if name == "envelope", let look = opened.look, let own = envelopePicture(opened.handled.outcome?.kind, look), let attachment = attachment(of: own) { return attachment }
        return attachment(named: name)
    }

    /// A temporary copy of a bundled picture (the system moves attachment files into its own store,
    /// and an extension's bundle is read-only).
    private static func attachment(named name: String) -> UNNotificationAttachment? {
        Bundle.main.url(forResource: name, withExtension: "png").flatMap(attachment(of:))
    }

    private static func attachment(of source: URL) -> UNNotificationAttachment? {
        let name = source.deletingPathExtension().lastPathComponent, type = source.pathExtension
        let copy = FileManager.default.temporaryDirectory.appendingPathComponent("\(name)-\(UUID().uuidString).\(type)")
        do {
            try FileManager.default.copyItem(at: source, to: copy)
            return try UNNotificationAttachment(identifier: name, url: copy,
                                                options: [UNNotificationAttachmentOptionsTypeHintKey: type == "jpg" ? "public.jpeg" : "public.png"])
        } catch {
            return nil
        }
    }
}
