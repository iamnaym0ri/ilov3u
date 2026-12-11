import Ilov3uKit
import SwiftUI
import UserNotifications
import XCTest
@testable import CardHost

/// The notification cards (ios/App/NotificationContent, compiled into CardHost by
/// ios/scripts/card-tests.rb) drawn from store items: a CoreItem as the core's store returns it
/// (Ilov3uKitTests/CardItemTests reads the same records from a real store through the server),
/// through CardItem and the card's model, into the card itself, rendered off screen. And a locked
/// notification's card: nothing of its item, not even its kind, until Face ID.
/// Each picture is attached to the test result (xcresult) for a look.
@MainActor
final class CardRenderTests: XCTestCase {
    private let now = Int64(Date().timeIntervalSince1970)

    /// One store record, as `Core.openItem` gives it.
    private func item(_ kind: String, _ body: [String: Any], state: String = "open", visibleAt: Int64? = nil, mine: Bool = false) -> CoreItem {
        let json = String(decoding: try! JSONSerialization.data(withJSONObject: body), as: UTF8.self)
        return CoreItem(id: UUID().uuidString.lowercased(), version: 1, kind: state == "open" ? kind : nil, body: state == "open" ? json : nil,
                        media: nil, mine: mine, authorDevice: "device-a", state: state, visibleAt: visibleAt, viewOnce: false,
                        teaser: nil, createdAt: now - 3600, updatedAt: now - 3600, place: 1)
    }

    /// The card's model for a content push the service extension opened (or locked: `category`).
    private func model(for id: String, kind: String, title: String, body: String, category: String = "") -> NoteCardModel {
        let content = UNMutableNotificationContent()
        content.title = title
        content.body = body
        content.categoryIdentifier = category
        content.userInfo = category == "LOCKED" ? ["itemId": id, "core": true, "locked": true] : ["itemId": id, "core": true, "kind": kind]
        let model = NoteCardModel()
        model.load(content, identifier: "request-\(id)")
        return model
    }

    /// The card, drawn at a phone's width; attached to the result.
    @discardableResult
    private func render(_ model: NoteCardModel, _ name: String) throws -> UIImage {
        let renderer = ImageRenderer(content: NoteCardView(model: model).frame(width: 390))
        renderer.scale = 2
        let image = try XCTUnwrap(renderer.uiImage, "\(name) didn't draw")
        XCTAssertGreaterThan(image.size.width, 300, name)
        XCTAssertGreaterThan(image.size.height, 80, name)
        let attachment = XCTAttachment(image: image)
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
        return image
    }

    func testEachCardDrawsFromItsStoreItem() throws {
        // A little note: sealed, then open.
        let note = item("note", ["title": "for later", "text": "a little note ♡", "kind": "note"])
        let noteModel = model(for: note.id, kind: "note", title: "for later", body: "a little note ♡")
        noteModel.apply(try XCTUnwrap(CardItem.from(note, partnerName: "Sam")), unlocked: false)
        XCTAssertEqual(noteModel.kind, .note)
        XCTAssertEqual(noteModel.noteTitle, "for later")
        XCTAssertEqual(noteModel.text, "a little note ♡")
        XCTAssertEqual(noteModel.byline, "— Sam")
        try render(noteModel, "note sealed")
        noteModel.stage = .open
        try render(noteModel, "note open")

        // A letter: its own kind, words and date from the item.
        let words = "dear you,\n\n" + String(repeating: "i keep thinking about sunday. ", count: 40)
        let letter = item("letter", ["title": "open when you miss me", "text": words, "kind": "open_when", "openWhen": "you miss me"])
        let letterModel = model(for: letter.id, kind: "letter", title: "a new letter for you ✉", body: "open when you miss me")
        letterModel.apply(try XCTUnwrap(CardItem.from(letter, partnerName: "Sam")), unlocked: false)
        XCTAssertEqual(letterModel.kind, .letter)
        let details = try XCTUnwrap(letterModel.letter)
        XCTAssertEqual(details.title, "open when you miss me")
        XCTAssertEqual(details.text, words.trimmingCharacters(in: .whitespacesAndNewlines))
        XCTAssertEqual(details.kind, "open_when")
        XCTAssertEqual(details.openWhen, "you miss me")
        XCTAssertEqual(details.from, "Sam")
        XCTAssertFalse(details.truncated)
        XCTAssertFalse(details.isLocked)
        try render(letterModel, "letter sealed")
        letterModel.stage = .open
        try render(letterModel, "letter open")
        // The open paper scrolls in the notification, and a scroll view doesn't draw off screen:
        // the same letter on paper that doesn't scroll, to see its words.
        let content = FormalLetterContent(heading: letterModel.heading, title: details.title, text: details.text, from: details.from,
                                          kind: details.kind, openWhen: details.openWhen, date: details.date,
                                          lockedUntil: details.lockedUntil, truncated: details.truncated)
        let paper = ImageRenderer(content: FormalLetterCard(content: content, isOpen: true, scrollable: false, maxHeight: 2000).frame(width: 390))
        paper.scale = 2
        let image = try XCTUnwrap(paper.uiImage)
        XCTAssertGreaterThan(image.size.height, 400)
        let attachment = XCTAttachment(image: image)
        attachment.name = "letter open (whole paper)"
        attachment.lifetime = .keepAlways
        add(attachment)

        // A dated letter not open yet stays sealed with its date.
        let later = item("letter", ["title": "for your birthday", "text": "not yet", "kind": "birthday"], visibleAt: now + 86_400)
        let laterModel = model(for: later.id, kind: "letter", title: "a new letter for you ✉", body: "for your birthday")
        laterModel.apply(try XCTUnwrap(CardItem.from(later, partnerName: "Sam")), unlocked: false)
        XCTAssertEqual(laterModel.letter?.isLocked, true)
        laterModel.openEnvelope()
        XCTAssertEqual(laterModel.stage, .sealed, "a dated letter waits for its day")
        try render(laterModel, "letter dated")

        // A long letter still waiting for its words (the notification's kind says what it is).
        let waiting = item("letter", [:], state: "waiting")
        XCTAssertNil(CardItem.from(waiting, partnerName: "Sam"))
        let waitingCard = try XCTUnwrap(CardItem.from(waiting, partnerName: "Sam", kind: "letter"))
        XCTAssertTrue(waitingCard.waiting)

        // The jar: waiting, then the drawn note (no preview branch any more).
        let jar = item("jar", ["jar": "me", "text": "for the heavy days, a hug in a note", "feelings": ["sad"]])
        let jarModel = model(for: jar.id, kind: "jar", title: "new notes in the jar", body: "pull one when you need it ♡")
        XCTAssertEqual(jarModel.kind, .jar)
        try render(jarModel, "jar waiting")
        jarModel.pulled(.success((try XCTUnwrap(CardItem.from(jar, partnerName: "Sam")), nil)))
        XCTAssertEqual(jarModel.stage, .pulled)
        XCTAssertEqual(jarModel.text, "for the heavy days, a hug in a note")
        XCTAssertEqual(jarModel.label, "for the heavy days")
        XCTAssertEqual(jarModel.byline, "— Sam")
        try render(jarModel, "jar pulled")
        jarModel.pulled(.failure(.empty))
        XCTAssertEqual(jarModel.stage, .failed("the jar is waiting for new notes ❤️"))

        // A signal: which one comes from the item, whatever the push said.
        let kiss = item("signal", ["signal": "kiss"])
        let signalModel = model(for: kiss.id, kind: "tap", title: "Sam sent you a kiss 😘", body: "(˘ ³˘)♥  just for you")
        signalModel.apply(try XCTUnwrap(CardItem.from(kiss, partnerName: "Sam")), unlocked: false)
        XCTAssertEqual(signalModel.kind, .signal)
        XCTAssertEqual(signalModel.signalKey, "kiss")
        XCTAssertEqual(signalModel.messageId, kiss.id)
        try render(signalModel, "signal")

        // Not cards: a chat message, a reaction, an opened mark, a deleted item.
        XCTAssertNil(CardItem.from(item("chat", ["text": "hi"]), partnerName: "Sam"))
        XCTAssertNil(CardItem.from(item("reaction", ["parent": note.id, "reaction": "heart"]), partnerName: "Sam"))
        XCTAssertNil(CardItem.from(item("opened", ["parent": note.id]), partnerName: "Sam"))
        XCTAssertNil(CardItem.from(item("note", ["text": "gone"], state: "deleted"), partnerName: "Sam"))
    }

    func testALockedCardShowsNothingOfItsItem() throws {
        let note = item("note", ["title": "secret", "text": "meet me by the lighthouse at nine"])
        let locked = model(for: note.id, kind: "note", title: "something new ♡", body: "something new ♡", category: "LOCKED")
        XCTAssertEqual(locked.kind, .locked)
        XCTAssertEqual(locked.heading, CardItem.lockedWords)
        XCTAssertEqual(locked.text, "")
        XCTAssertNil(locked.noteTitle)
        XCTAssertNil(locked.letter)
        XCTAssertEqual(locked.byline, "")
        XCTAssertNil(locked.label)
        XCTAssertFalse(locked.unlocking)
        try render(locked, "locked")
        // Pressing the envelope or the jar does nothing while it's locked.
        locked.openEnvelope()
        locked.pull()
        XCTAssertEqual(locked.stage, .sealed)
        XCTAssertEqual(locked.kind, .locked)

        // After Face ID the store's item becomes its own card, with its words.
        locked.apply(try XCTUnwrap(CardItem.from(note, partnerName: "Sam")), unlocked: true)
        XCTAssertEqual(locked.kind, .note)
        XCTAssertEqual(locked.heading, "secret")
        XCTAssertEqual(locked.text, "meet me by the lighthouse at nine")
        try render(locked, "unlocked")

        // The same for a letter and a signal: nothing until then.
        for (kind, body) in [("letter", ["title": "secret", "text": "dear you", "kind": "note"]), ("signal", ["signal": "hug"])] as [(String, [String: Any])] {
            let record = item(kind, body)
            let card = model(for: record.id, kind: kind, title: "something new ♡", body: "something new ♡", category: "LOCKED")
            XCTAssertEqual(card.kind, .locked, kind)
            XCTAssertNil(card.letter, kind)
            XCTAssertEqual(card.signalKey, "thinking", kind)
            XCTAssertEqual(card.text, "", kind)
            card.apply(try XCTUnwrap(CardItem.from(record, partnerName: "Sam")), unlocked: true)
            XCTAssertEqual(card.kind, kind == "letter" ? .letter : .signal, kind)
        }
    }
}
