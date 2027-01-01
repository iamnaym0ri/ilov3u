import Intents
import UIKit
import UserNotifications
import XCTest
@testable import CardHost

/// N1: the partner's picture on their notifications (ios/App/Shared/PartnerAvatar.swift). Which
/// pushes get it, the small copy (replaced, deleted in every case), the intent (no words, random
/// ids only), and the neutral "something new ♡" left as it is.
final class PartnerAvatarTests: XCTestCase {
    private var dirs: [URL] = []
    private var suites: [String] = []

    override func tearDown() {
        for dir in dirs { try? FileManager.default.removeItem(at: dir) }
        for suite in suites { UserDefaults().removePersistentDomain(forName: suite) }
        super.tearDown()
    }

    private func store() -> PartnerAvatarStore {
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent("partner-\(UUID().uuidString)", isDirectory: true)
        dirs.append(dir)
        let suite = "partner-tests-\(UUID().uuidString)"
        suites.append(suite)
        return PartnerAvatarStore(folder: dir.appendingPathComponent("partner", isDirectory: true), defaults: UserDefaults(suiteName: suite)!)
    }

    /// A 256 px card picture, like smallPicture() makes (src/lib/account.js), in one colour.
    private func card(_ color: UIColor, width: CGFloat = 256, height: CGFloat = 256) -> Data {
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        return UIGraphicsImageRenderer(size: CGSize(width: width, height: height), format: format).jpegData(withCompressionQuality: 0.8) { context in
            color.setFill()
            context.fill(CGRect(x: 0, y: 0, width: width, height: height))
        }
    }

    // MARK: which pushes

    func testOnlyThePartnersOpenedPushesGetThePicture() {
        for kind in ["chat", "feeling_note", "signal", "note", "letter", "shrine_notice", "opened", "meeting", "screen_wish", "day_answer", "ask"] {
            XCTAssertTrue(PartnerAvatar.shows(kind: kind, opened: true, locked: false, hiddenChat: false), kind)
            XCTAssertFalse(PartnerAvatar.shows(kind: kind, opened: true, locked: true, hiddenChat: false), "\(kind) locked")
            XCTAssertFalse(PartnerAvatar.shows(kind: kind, opened: false, locked: false, hiddenChat: false), "\(kind) not opened")
        }
        XCTAssertFalse(PartnerAvatar.shows(kind: "chat", opened: true, locked: false, hiddenChat: true), "hidden chat previews")
        // The app's own: the jar, anything unknown or missing.
        for kind in ["jar", "profile", "something"] {
            XCTAssertFalse(PartnerAvatar.shows(kind: kind, opened: true, locked: false, hiddenChat: false), kind)
        }
        XCTAssertFalse(PartnerAvatar.shows(kind: nil, opened: true, locked: false, hiddenChat: false))
    }

    // MARK: the copy

    func testTheCopyIsSmallExcludedFromBackupAndReplaced() throws {
        let store = store()
        XCTAssertNil(store.picture())
        XCTAssertTrue(store.save(card(.systemPink, width: 400, height: 256)))
        let first = try XCTUnwrap(store.picture())
        let image = try XCTUnwrap(UIImage(data: first))
        XCTAssertEqual(image.size.width * image.scale, 180)
        XCTAssertEqual(image.size.height * image.scale, 180)
        XCTAssertEqual(try store.file.resourceValues(forKeys: [.isExcludedFromBackupKey]).isExcludedFromBackup, true)
        XCTAssertEqual(try store.folder.resourceValues(forKeys: [.isExcludedFromBackupKey]).isExcludedFromBackup, true)
        XCTAssertFalse(store.purgeAsked, "the first picture has no old donations to delete")

        // The same picture again changes nothing.
        XCTAssertTrue(store.save(card(.systemPink, width: 400, height: 256)))
        XCTAssertFalse(store.purgeAsked)

        // A new picture replaces the copy, and the donations holding the old one go.
        XCTAssertTrue(store.save(card(.systemTeal)))
        XCTAssertNotEqual(try XCTUnwrap(store.picture()), first)
        XCTAssertTrue(store.purgeAsked)

        XCTAssertFalse(store.save(Data("not a picture".utf8)), "only pictures are kept")
    }

    func testRemovingThePictureDeletesTheCopyButKeepsTheIds() throws {
        let store = store()
        XCTAssertTrue(store.save(card(.systemPink)))
        let ids = store.ids()
        store.removePicture()
        XCTAssertNil(store.picture())
        XCTAssertFalse(FileManager.default.fileExists(atPath: store.file.path))
        XCTAssertTrue(store.purgeAsked, "the donations that hold it go too")
        XCTAssertEqual(store.ids(), ids, "still the same person")
    }

    /// Unpairing, blocking, signing out and deleting the account all call forget() (CorePlugin's
    /// leave, signOut, wipe and forgetPartner; scripts/test-partner-photo.mjs checks they do).
    func testForgettingDeletesTheCopyTheIdsAndTheDonations() throws {
        let store = store()
        XCTAssertTrue(store.save(card(.systemPink)))
        let ids = store.ids()
        store.forget()
        XCTAssertNil(store.picture())
        XCTAssertFalse(FileManager.default.fileExists(atPath: store.folder.path))
        XCTAssertNil(store.defaults.data(forKey: PartnerAvatar.idsKey))
        XCTAssertTrue(store.purgeAsked)
        XCTAssertNotEqual(store.ids(), ids, "a next partner gets new ids")
        store.purgeIfAsked()
        XCTAssertFalse(store.purgeAsked, "the extension clears it once it has deleted them")
    }

    func testTheCardsDataAddressIsRead() throws {
        let jpeg = card(.systemPink)
        XCTAssertEqual(PartnerAvatar.bytes(ofDataURL: "data:image/jpeg;base64," + jpeg.base64EncodedString()), jpeg)
        XCTAssertNil(PartnerAvatar.bytes(ofDataURL: "https://example.com/a.jpg"), "never an address to fetch")
        XCTAssertNil(PartnerAvatar.bytes(ofDataURL: "data:text/plain;base64,aGk="))
    }

    // MARK: the letter avatar

    func testNoPictureDrawsTheLetterOnLilac() throws {
        let data = try XCTUnwrap(PartnerAvatar.letterAvatar("Sam"))
        let image = try XCTUnwrap(UIImage(data: data)?.cgImage)
        XCTAssertEqual(image.width, 180)
        XCTAssertEqual(image.height, 180)
        XCTAssertEqual(PartnerAvatar.initial("Sam"), "s")
        XCTAssertEqual(PartnerAvatar.initial("  Élodie"), "é")
        XCTAssertNil(PartnerAvatar.initial(nil))
        XCTAssertNil(PartnerAvatar.initial("your partner"), "no name: a drawn heart, not a letter of the placeholder")
        XCTAssertNotNil(PartnerAvatar.letterAvatar(nil))
        // The corner is the lilac (primary-soft #f3dcf4), not iOS's grey.
        let pixel = try corner(image)
        XCTAssertEqual(pixel.0, 0xF3, accuracy: 2)
        XCTAssertEqual(pixel.1, 0xDC, accuracy: 2)
        XCTAssertEqual(pixel.2, 0xF4, accuracy: 2)
    }

    private func corner(_ image: CGImage) throws -> (Int, Int, Int) {
        var bytes = [UInt8](repeating: 0, count: 4)
        let context = try XCTUnwrap(CGContext(data: &bytes, width: 1, height: 1, bitsPerComponent: 8, bytesPerRow: 4,
                                              space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue))
        context.draw(image, in: CGRect(x: -2, y: -2, width: CGFloat(image.width), height: CGFloat(image.height)))
        return (Int(bytes[0]), Int(bytes[1]), Int(bytes[2]))
    }

    // MARK: the intent

    func testTheIntentHasNoWordsAndOnlyRandomIds() throws {
        let store = store()
        let ids = store.ids()
        XCTAssertNotNil(UUID(uuidString: ids.person))
        XCTAssertNotNil(UUID(uuidString: ids.conversation))
        XCTAssertNotEqual(ids.person, ids.conversation)
        XCTAssertEqual(store.ids(), ids, "kept until forgotten")

        let intent = PartnerAvatar.intent(name: "Sam", picture: card(.systemPink), ids: ids)
        XCTAssertNil(intent.content, "no message words")
        XCTAssertNil(intent.speakableGroupName)
        XCTAssertNil(intent.serviceName)
        XCTAssertNil(intent.recipients)
        XCTAssertNil(intent.attachments)
        XCTAssertEqual(intent.conversationIdentifier, ids.conversation)
        let sender = try XCTUnwrap(intent.sender)
        XCTAssertEqual(sender.displayName, "Sam")
        XCTAssertEqual(sender.personHandle?.value, ids.person)
        XCTAssertEqual(sender.personHandle?.type, .unknown, "not an email or a phone number")
        XCTAssertEqual(sender.customIdentifier, ids.person)
        XCTAssertNil(sender.contactIdentifier)
        XCTAssertNil(sender.nameComponents)
        XCTAssertNotNil(sender.image)
    }

    // MARK: the notification

    private func content(title: String, subtitle: String = "", body: String, category: String, thread: String) -> UNMutableNotificationContent {
        let content = UNMutableNotificationContent()
        content.title = title
        content.subtitle = subtitle
        content.body = body
        content.categoryIdentifier = category
        content.threadIdentifier = thread
        content.sound = UNNotificationSound(named: UNNotificationSoundName(rawValue: "chat.caf"))
        content.userInfo = ["itemId": "item-1", "kind": "chat", "core": true, "navigate": "/world/chat"]
        return content
    }

    func testTheNameHeadsItAndEveryWordStays() {
        let chat = content(title: "Sam", subtitle: "replying to \"see you\"", body: "on my way", category: "CHAT", thread: "chat")
        PartnerAvatar.headWithName("Sam", chat)
        XCTAssertEqual([chat.title, chat.subtitle, chat.body], ["Sam", "replying to \"see you\"", "on my way"])

        let hug = content(title: "Sam sent you a big hug 🤗", body: "(っ˘ω˘ς ) big hug", category: "TAP_HUG", thread: "chat")
        PartnerAvatar.headWithName("Sam", hug)
        XCTAssertEqual([hug.title, hug.subtitle, hug.body], ["Sam", "Sam sent you a big hug 🤗", "(っ˘ω˘ς ) big hug"])

        let note = content(title: "a little note ♡", body: "you've got this", category: "NOTE", thread: "notes")
        PartnerAvatar.headWithName("Sam", note)
        XCTAssertEqual([note.title, note.subtitle, note.body], ["Sam", "a little note ♡", "you've got this"])
        XCTAssertEqual(note.categoryIdentifier, "NOTE")
        XCTAssertEqual(note.threadIdentifier, "notes")
    }

    func testTheCommunicationNotificationKeepsCategoryThreadSoundAndInfo() throws {
        let chat = content(title: "Sam", body: "on my way", category: "CHAT", thread: "chat")
        var donated: [INInteraction] = []
        let shown = PartnerAvatar.communication(chat, name: "Sam", picture: card(.systemPink), ids: store().ids()) { donated.append($0) }
        XCTAssertEqual(donated.count, 1)
        XCTAssertEqual(donated.first?.direction, .incoming)
        XCTAssertEqual(donated.first?.groupIdentifier, PartnerAvatar.groupIdentifier)
        XCTAssertNil((donated.first?.intent as? INSendMessageIntent)?.content, "the donation holds no words")
        XCTAssertEqual(chat.title, "Sam", "the caller's own content is untouched")
        guard let shown else {
            // iOS refuses updating(from:) without the capability (an unsigned simulator build may):
            // then the extension shows the content as it was, which this test just checked.
            throw XCTSkip("updating(from:) refused on this simulator")
        }
        XCTAssertEqual(shown.title, "Sam")
        XCTAssertEqual(shown.body, "on my way")
        XCTAssertEqual(shown.categoryIdentifier, "CHAT", "the reply field and buttons stay")
        XCTAssertEqual(shown.threadIdentifier, "chat")
        XCTAssertNotNil(shown.sound)
        XCTAssertEqual(shown.userInfo["navigate"] as? String, "/world/chat")
        XCTAssertEqual(shown.userInfo["itemId"] as? String, "item-1")
        XCTAssertNotEqual(shown.interruptionLevel, .timeSensitive, "never time-sensitive")
    }

    func testTheNeutralWordsAreNeverWrapped() {
        // A push that didn't open, or locked notifications: the extension never calls communication(),
        // because shows() says no, so "something new ♡" keeps the app icon.
        XCTAssertFalse(PartnerAvatar.shows(kind: "chat", opened: false, locked: false, hiddenChat: false))
        XCTAssertFalse(PartnerAvatar.shows(kind: "note", opened: true, locked: true, hiddenChat: false))
    }

    // MARK: build 6: a candle's and an offering's buttons

    func testLedgeButtonsOnlyOnAnOpenedUnlockedNotice() {
        // Opened and shown in words: the buttons ("light one back", "say thank you").
        XCTAssertEqual(RustCore.ledgeCategory(noticeType: "candle", opened: true, locked: false), "SHRINE_CANDLE")
        XCTAssertEqual(RustCore.ledgeCategory(noticeType: "offering", opened: true, locked: false), "SHRINE_OFFERING")
        // Locked notifications on: no buttons, since they would give away a candle or an offering.
        XCTAssertNil(RustCore.ledgeCategory(noticeType: "candle", opened: true, locked: true))
        XCTAssertNil(RustCore.ledgeCategory(noticeType: "offering", opened: true, locked: true))
        // A push that couldn't be opened stays "something new ♡", with no buttons either.
        XCTAssertNil(RustCore.ledgeCategory(noticeType: "candle", opened: false, locked: false))
        XCTAssertNil(RustCore.ledgeCategory(noticeType: "offering", opened: false, locked: true))
        XCTAssertNil(RustCore.ledgeCategory(noticeType: nil, opened: true, locked: false))
        // Any other shrine notice keeps the plain SHRINE category (no buttons).
        XCTAssertNil(RustCore.ledgeCategory(noticeType: "about", opened: true, locked: false))
    }
}
