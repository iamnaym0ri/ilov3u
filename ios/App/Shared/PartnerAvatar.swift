import Foundation
import Intents
import UIKit
import UserNotifications

// The partner's picture on their notifications (N1, us-profile v2 SPEC section 7, N1; ENCRYPTION.md
// section 6, "the partner's picture"): Communication Notifications, made on this phone only.
//
// - The app keeps a small decrypted copy of the partner's own picture (about 180 px, a JPEG made from
//   the sealed profile item the core opened) in the App Group: readable after the first unlock,
//   excluded from backup. The server and Apple's push never carry it, or a link to it.
// - The service extension wraps a push from the partner in an INSendMessageIntent: the sender is the
//   name this person sees, with that picture (or the app's own letter avatar), under random ids made
//   on this phone. The intent holds no message words (`content` nil) and no account, Apple ID, email
//   or phone number. With locked notifications, hidden chat previews, or an item that couldn't be
//   opened, nothing is wrapped: "something new ♡" stays, with the app icon.
// - iOS keeps donated interactions, and they hold the picture: every change of the picture, its
//   removal, unpairing, blocking, signing out and deleting the account delete them with the copy.
//
// Target membership: App and NotificationService (and ios/CardTests, which tests it).

enum PartnerAvatar {
    static let appGroup = "group.love.ilov3u.app"
    /// Pixels on each side of the kept copy and the drawn letter.
    static let side = 180
    /// The random ids' key in the App Group's defaults (not secrets: they name nobody).
    static let idsKey = "partnerIntentIds"
    /// Set when the donated interactions must go: the extension deletes them before its next donation.
    static let purgeKey = "partnerIntentsPurge"
    /// The donated interactions' group, so they can be deleted together.
    static let groupIdentifier = "love.ilov3u.partner"

    /// The pushes that come from the partner (the core's outcome kinds): their chat, feeling notes,
    /// comforts and signals, notes, letters, shrine notices, a letter they opened, the next time
    /// they set to meet, their answer to today's question and their answers in the question game (never a word of them). Everything else (the jar, the app's own little surprises) keeps the app icon.
    static let partnerKinds: Set<String> = ["chat", "feeling_note", "signal", "note", "letter", "shrine_notice", "opened", "meeting", "screen_wish", "day_answer", "ask"]

    /// The name the partner reads as when they chose none (the core's own "your partner").
    static let unnamed = "your partner"

    /// Whether a push shows the partner's picture: one from the partner, opened, not locked, and not
    /// a chat message under the chat lock's hidden previews.
    static func shows(kind: String?, opened: Bool, locked: Bool, hiddenChat: Bool) -> Bool {
        guard opened, !locked, !hiddenChat, let kind else { return false }
        return partnerKinds.contains(kind)
    }

    static func displayName(_ name: String?) -> String {
        let trimmed = name?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
        return trimmed.isEmpty ? unnamed : trimmed
    }

    /// The ids the intent names the partner and the conversation by: random, made on this phone.
    struct Ids: Codable, Equatable {
        let person: String
        let conversation: String
        static func fresh() -> Ids { Ids(person: UUID().uuidString, conversation: UUID().uuidString) }
    }

    // MARK: the picture

    /// A square JPEG of about `side` pixels from any image (the card's 256 px JPEG), or nil.
    static func small(_ data: Data, side: Int = side) -> Data? {
        guard let image = UIImage(data: data), image.size.width > 0, image.size.height > 0 else { return nil }
        let s = CGFloat(side)
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        format.opaque = true
        let scale = s / min(image.size.width, image.size.height)
        let drawn = CGSize(width: image.size.width * scale, height: image.size.height * scale)
        let rect = CGRect(x: (s - drawn.width) / 2, y: (s - drawn.height) / 2, width: drawn.width, height: drawn.height)
        return UIGraphicsImageRenderer(size: CGSize(width: s, height: s), format: format).jpegData(withCompressionQuality: 0.85) { _ in
            image.draw(in: rect)
        }
    }

    /// The bytes of a `data:image/…;base64,…` address (the card's picture), or nil.
    static func bytes(ofDataURL text: String) -> Data? {
        guard text.hasPrefix("data:image/"), let comma = text.firstIndex(of: ","),
              text[..<comma].hasSuffix(";base64") else { return nil }
        return Data(base64Encoded: String(text[text.index(after: comma)...]), options: .ignoreUnknownCharacters)
    }

    /// The app's own letter avatar (as on the Us tab: the initial, lower case, on lilac; the
    /// light theme's primary-soft and on-primary-soft), or a drawn heart when there's no name.
    static func letterAvatar(_ name: String?, side: Int = side) -> Data? {
        let s = CGFloat(side)
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        format.opaque = true
        let lilac = UIColor(red: 0xF3 / 255, green: 0xDC / 255, blue: 0xF4 / 255, alpha: 1)
        let ink = UIColor(red: 0x6D / 255, green: 0x35 / 255, blue: 0x62 / 255, alpha: 1)
        return UIGraphicsImageRenderer(size: CGSize(width: s, height: s), format: format).pngData { context in
            lilac.setFill()
            context.fill(CGRect(x: 0, y: 0, width: s, height: s))
            if let letter = initial(name) {
                var font = UIFont.systemFont(ofSize: s * 0.42, weight: .bold)
                if let rounded = font.fontDescriptor.withDesign(.rounded) { font = UIFont(descriptor: rounded, size: s * 0.42) }
                let text = NSAttributedString(string: letter, attributes: [.font: font, .foregroundColor: ink, .kern: -0.02 * s * 0.42])
                let size = text.size()
                text.draw(at: CGPoint(x: (s - size.width) / 2, y: (s - size.height) / 2))
            } else {
                ink.setFill()
                heart(in: CGRect(x: s * 0.3, y: s * 0.32, width: s * 0.4, height: s * 0.36)).fill()
            }
        }
    }

    static func initial(_ name: String?) -> String? {
        let trimmed = name?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
        guard !trimmed.isEmpty, trimmed != unnamed, let first = trimmed.first else { return nil }
        return String(first).lowercased()
    }

    private static func heart(in r: CGRect) -> UIBezierPath {
        let path = UIBezierPath()
        path.move(to: CGPoint(x: r.midX, y: r.maxY))
        path.addCurve(to: CGPoint(x: r.minX, y: r.minY + r.height * 0.3),
                      controlPoint1: CGPoint(x: r.minX + r.width * 0.15, y: r.maxY - r.height * 0.3),
                      controlPoint2: CGPoint(x: r.minX, y: r.minY + r.height * 0.55))
        path.addArc(withCenter: CGPoint(x: r.minX + r.width * 0.25, y: r.minY + r.height * 0.28), radius: r.width * 0.25,
                    startAngle: .pi, endAngle: 0, clockwise: true)
        path.addArc(withCenter: CGPoint(x: r.minX + r.width * 0.75, y: r.minY + r.height * 0.28), radius: r.width * 0.25,
                    startAngle: .pi, endAngle: 0, clockwise: true)
        path.addCurve(to: CGPoint(x: r.midX, y: r.maxY),
                      controlPoint1: CGPoint(x: r.maxX, y: r.minY + r.height * 0.55),
                      controlPoint2: CGPoint(x: r.maxX - r.width * 0.15, y: r.maxY - r.height * 0.3))
        path.close()
        return path
    }

    // MARK: the notification

    /// The intent that makes a push a Communication Notification: the sender (name, picture, a
    /// random handle), a random conversation, and no words.
    static func intent(name: String, picture: Data, ids: Ids) -> INSendMessageIntent {
        let image = INImage(imageData: picture)
        let sender = INPerson(personHandle: INPersonHandle(value: ids.person, type: .unknown), nameComponents: nil,
                              displayName: name, image: image, contactIdentifier: nil, customIdentifier: ids.person)
        let intent = INSendMessageIntent(recipients: nil, outgoingMessageType: .outgoingMessageText, content: nil,
                                         speakableGroupName: nil, conversationIdentifier: ids.conversation,
                                         serviceName: nil, sender: sender, attachments: nil)
        intent.setImage(image, forParameterNamed: \.sender)
        return intent
    }

    /// iOS heads a Communication Notification with the sender's name. The core's own title, when it
    /// isn't the name ("Sam sent you a big hug 🤗", "a little note ♡"), moves to the line under it,
    /// so every word still shows; the body, sound, category, thread and attachments don't change.
    static func headWithName(_ name: String, _ content: UNMutableNotificationContent) {
        let title = content.title
        if !title.isEmpty, title != name {
            content.subtitle = content.subtitle.isEmpty ? title : "\(title) · \(content.subtitle)"
        }
        content.title = name
    }

    /// The push as a Communication Notification, or nil (then the caller keeps its own content).
    static func communication(_ content: UNMutableNotificationContent, name: String, picture: Data, ids: Ids,
                              donate: (INInteraction) -> Void) -> UNNotificationContent? {
        guard let copy = content.mutableCopy() as? UNMutableNotificationContent else { return nil }
        headWithName(name, copy)
        let intent = intent(name: name, picture: picture, ids: ids)
        let interaction = INInteraction(intent: intent, response: nil)
        interaction.direction = .incoming
        interaction.groupIdentifier = groupIdentifier
        donate(interaction)
        return try? copy.updating(from: intent)
    }

    /// Deletes every interaction this app donated (they hold the partner's picture).
    static func deleteDonations(wait: TimeInterval = 0) {
        let done = DispatchSemaphore(value: 0)
        INInteraction.deleteAll { _ in done.signal() }
        if wait > 0 { _ = done.wait(timeout: .now() + wait) }
    }

    /// Donates in the extension, waiting a little so iOS has it before the notification shows.
    static func donate(_ interaction: INInteraction, wait: TimeInterval = 2) {
        let done = DispatchSemaphore(value: 0)
        interaction.donate { _ in done.signal() }
        _ = done.wait(timeout: .now() + wait)
    }
}

/// Where the copy and the ids live: the App Group, or a test's own folder and defaults.
struct PartnerAvatarStore {
    let folder: URL
    let defaults: UserDefaults

    static var shared: PartnerAvatarStore? {
        guard let container = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: PartnerAvatar.appGroup),
              let defaults = UserDefaults(suiteName: PartnerAvatar.appGroup) else { return nil }
        return PartnerAvatarStore(folder: container.appendingPathComponent("Library/Application Support/partner", isDirectory: true),
                                  defaults: defaults)
    }

    var file: URL { folder.appendingPathComponent("avatar.jpg") }

    /// The kept copy, or nil.
    func picture() -> Data? { try? Data(contentsOf: file) }

    /// Keeps `image` (the partner's card picture) as the small copy. A different picture than the
    /// kept one asks for the old donations to go (they hold the old picture). False when it isn't
    /// an image or couldn't be written.
    @discardableResult
    func save(_ image: Data) -> Bool {
        guard let jpeg = PartnerAvatar.small(image) else { return false }
        if let kept = picture(), kept == jpeg { return true }
        let changing = picture() != nil
        do {
            try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true,
                                                    attributes: [.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication])
            try jpeg.write(to: file, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
            var values = URLResourceValues()
            values.isExcludedFromBackup = true
            var dir = folder
            try dir.setResourceValues(values)
            var kept = file
            try kept.setResourceValues(values)
        } catch {
            return false
        }
        if changing { askToPurge() }
        return true
    }

    /// The partner removed their picture: the copy goes, and so do the donations that hold it. The
    /// ids stay (it's still the same person).
    func removePicture() {
        let had = FileManager.default.fileExists(atPath: file.path)
        try? FileManager.default.removeItem(at: file)
        if had { askToPurge() }
    }

    /// Unpairing, blocking, signing out, deleting the account: the copy, the ids and the donations.
    func forget() {
        try? FileManager.default.removeItem(at: folder)
        defaults.removeObject(forKey: PartnerAvatar.idsKey)
        askToPurge()
    }

    /// The donations go now (in this process) and again before the extension's next donation (in
    /// case iOS keeps the extension's apart from the app's).
    func askToPurge() {
        defaults.set(true, forKey: PartnerAvatar.purgeKey)
        PartnerAvatar.deleteDonations()
    }

    var purgeAsked: Bool { defaults.bool(forKey: PartnerAvatar.purgeKey) }

    /// In the extension, before donating: deletes what an earlier wipe or change asked for.
    func purgeIfAsked() {
        guard purgeAsked else { return }
        PartnerAvatar.deleteDonations(wait: 2)
        defaults.set(false, forKey: PartnerAvatar.purgeKey)
    }

    /// The random ids, made the first time they're needed and kept until `forget()`.
    func ids() -> PartnerAvatar.Ids {
        if let data = defaults.data(forKey: PartnerAvatar.idsKey), let ids = try? JSONDecoder().decode(PartnerAvatar.Ids.self, from: data) {
            return ids
        }
        let ids = PartnerAvatar.Ids.fresh()
        if let data = try? JSONEncoder().encode(ids) { defaults.set(data, forKey: PartnerAvatar.idsKey) }
        return ids
    }
}
