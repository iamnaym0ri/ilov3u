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
        model.fits(CardFit(wide: 390))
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
        XCTAssertEqual(noteModel.heading, "a little note from Sam")
        XCTAssertEqual(noteModel.words?.title, "for later")
        XCTAssertEqual(noteModel.words?.text, "a little note ♡")
        XCTAssertEqual(noteModel.words?.name, "Sam")
        XCTAssertEqual(noteModel.hint.words, "tap to open")
        try render(noteModel, "note sealed")
        noteModel.openEnvelope()
        XCTAssertEqual(noteModel.stage, .open)
        noteModel.finish()
        try render(noteModel, "note open")
        // What's open doesn't change under somebody's eyes, and another notification doesn't take its place.
        noteModel.apply(nil, unlocked: false)
        XCTAssertEqual(noteModel.words?.text, "a little note ♡")

        // Pressed before the store answered: it opens as soon as the words are here.
        let quick = item("note", ["text": "quick", "paper": "cat", "look": 2])
        let quickModel = model(for: quick.id, kind: "note", title: "a little note ♡", body: "quick")
        quickModel.openEnvelope()
        XCTAssertEqual(quickModel.stage, .sealed)
        XCTAssertEqual(quickModel.hint.words, "one moment…")
        quickModel.apply(try XCTUnwrap(CardItem.from(quick, partnerName: "Sam")), look: CardLook(quick.body), unlocked: false)
        XCTAssertEqual(quickModel.stage, .open)
        XCTAssertEqual(quickModel.words?.paper, "cat")

        // A letter: its own kind, words and date from the item.
        let words = "dear you,\n\n" + String(repeating: "i keep thinking about sunday. ", count: 40)
        let letter = item("letter", ["title": "open when you miss me", "text": words, "kind": "open_when", "openWhen": "you miss me"])
        let letterModel = model(for: letter.id, kind: "letter", title: "a new letter for you ✉", body: "open when you miss me")
        letterModel.apply(try XCTUnwrap(CardItem.from(letter, partnerName: "Sam")), unlocked: false)
        XCTAssertEqual(letterModel.kind, .letter)
        let page = try XCTUnwrap(letterModel.words)
        XCTAssertEqual(page.title, "open when you miss me")
        XCTAssertEqual(page.text, words.trimmingCharacters(in: .whitespacesAndNewlines))
        XCTAssertEqual(page.when, "open when you miss me")
        XCTAssertEqual(page.name, "Sam")
        XCTAssertFalse(letterModel.isDated)
        try render(letterModel, "letter sealed")
        letterModel.openEnvelope()
        letterModel.finish()
        // Too long for a card: it ends softly, and says where the rest is.
        XCTAssertEqual(letterModel.page?.isCut, true)
        XCTAssertLessThan(try render(letterModel, "letter open").size.height, 680)

        // A dated letter not open yet stays sealed with its date.
        let later = item("letter", ["title": "for your birthday", "text": "not yet", "kind": "birthday"], visibleAt: now + 86_400)
        let laterModel = model(for: later.id, kind: "letter", title: "a new letter for you ✉", body: "for your birthday")
        laterModel.apply(try XCTUnwrap(CardItem.from(later, partnerName: "Sam")), unlocked: false)
        XCTAssertTrue(laterModel.isDated)
        laterModel.openEnvelope()
        XCTAssertEqual(laterModel.stage, .sealed, "a dated letter waits for its day")
        try render(laterModel, "letter dated")

        // A long letter still waiting for its words (the notification's kind says what it is).
        let waiting = item("letter", [:], state: "waiting")
        XCTAssertNil(CardItem.from(waiting, partnerName: "Sam"))
        let waitingCard = try XCTUnwrap(CardItem.from(waiting, partnerName: "Sam", kind: "letter"))
        XCTAssertTrue(waitingCard.waiting)
        let waitingModel = model(for: waiting.id, kind: "letter", title: "a new letter for you ✉", body: "a long one")
        waitingModel.apply(waitingCard, unlocked: false)
        XCTAssertEqual(waitingModel.hint.words, "getting your letter…")
        waitingModel.openEnvelope()
        XCTAssertEqual(waitingModel.stage, .sealed, "it waits for its words")
        try render(waitingModel, "letter on its way")

        // The jar: waiting, then the drawn note (no preview branch any more).
        let jar = item("jar", ["jar": "me", "text": "for the heavy days, a hug in a note", "feelings": ["sad"]])
        let jarModel = model(for: jar.id, kind: "jar", title: "new notes in the jar", body: "pull one when you need it ♡")
        XCTAssertEqual(jarModel.kind, .jar)
        try render(jarModel, "jar waiting")
        let drawn = try XCTUnwrap(CardItem.from(jar, partnerName: "Sam"))
        jarModel.pulled(.success((drawn, nil)))
        XCTAssertEqual(jarModel.stage, .sealed, "nobody pulled")
        jarModel.pull()
        XCTAssertEqual(jarModel.stage, .pulling)
        jarModel.pulled(.success((drawn, nil)), left: (4, 1))
        XCTAssertEqual(jarModel.stage, .pulled)
        XCTAssertEqual(jarModel.words?.text, "for the heavy days, a hug in a note")
        XCTAssertEqual(jarModel.words?.name, "Sam")
        jarModel.pull()
        XCTAssertEqual(jarModel.stage, .pulled, "a second press while it moves is the same press")
        jarModel.finish()
        try render(jarModel, "jar pulled")
        // Another one that gets stuck: the note that's out stays out.
        jarModel.pull()
        XCTAssertEqual(jarModel.stage, .pulling)
        jarModel.pulled(.failure(.stuck))
        XCTAssertEqual(jarModel.stage, .pulled)
        XCTAssertEqual(jarModel.words?.text, "for the heavy days, a hug in a note")
        let emptyModel = model(for: jar.id, kind: "jar", title: "new notes in the jar", body: "pull one when you need it ♡")
        emptyModel.pull()
        emptyModel.pulled(.failure(.empty))
        XCTAssertEqual(emptyModel.stage, .failed("it’s waiting for new notes ♡"))
        try render(emptyModel, "jar empty")

        // A signal: which one comes from the item, whatever the push said.
        let kiss = item("signal", ["signal": "kiss"])
        let signalModel = model(for: kiss.id, kind: "tap", title: "Sam sent you a kiss 😘", body: "(˘ ³˘)♥  just for you")
        signalModel.apply(try XCTUnwrap(CardItem.from(kiss, partnerName: "Sam")), unlocked: false)
        XCTAssertEqual(signalModel.kind, .signal)
        XCTAssertEqual(signalModel.signal?.key, "kiss")
        XCTAssertEqual(signalModel.heading, "Sam sent you a kiss", "the tile shows the emoji")
        XCTAssertEqual(signalModel.messageId, kiss.id)
        try render(signalModel, "signal")

        // One the two of them made: its own words, emoji and colour.
        let own = item("signal", ["signal": "c0ffee", "name": "come outside", "emoji": "🌧️", "colour": "#6ea0e6", "sound": "miss"])
        let ownModel = model(for: own.id, kind: "tap", title: "Sam sent you come outside 🌧️", body: "🌧️  just for you", category: "TAP_OWN")
        ownModel.apply(try XCTUnwrap(CardItem.from(own, partnerName: "Sam")), look: CardLook(own.body), unlocked: false)
        XCTAssertEqual(ownModel.signal, .own(name: "come outside", emoji: "🌧️", colour: "#6ea0e6", sound: "miss"))
        try render(ownModel, "signal of their own")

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
        XCTAssertNil(locked.words)
        XCTAssertNil(locked.page)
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
        XCTAssertEqual(locked.words?.title, "secret")
        XCTAssertEqual(locked.words?.text, "meet me by the lighthouse at nine")
        XCTAssertEqual(locked.stage, .open, "Face ID was the tap")
        locked.finish()
        try render(locked, "unlocked")

        // The same for a letter and a signal: nothing until then.
        for (kind, body) in [("letter", ["title": "secret", "text": "dear you", "kind": "note"]), ("signal", ["signal": "hug"])] as [(String, [String: Any])] {
            let record = item(kind, body)
            let card = model(for: record.id, kind: kind, title: "something new ♡", body: "something new ♡", category: "LOCKED")
            XCTAssertEqual(card.kind, .locked, kind)
            XCTAssertNil(card.words, kind)
            XCTAssertNil(card.signal, kind)
            card.apply(try XCTUnwrap(CardItem.from(record, partnerName: "Sam")), unlocked: true)
            XCTAssertEqual(card.kind, kind == "letter" ? .letter : .signal, kind)
        }
    }

    /// Every picture a scene, a paper or a seal names is in the bundle, by day and by night.
    func testEveryPictureIsThere() throws {
        XCTAssertEqual(Set(CardScene.all.keys), ["note", "letter", "later", "jar", "again", "signal"])
        var names = Set(CardScene.all.values.flatMap { $0.layers.compactMap(\.pic) }).subtracting(["seal", "jar", "lid"])
        for jar in ["empty", "some", "some-new", "full", "full-new"] { names.insert("jar-\(jar)") }
        names.formUnion(["lid-awake", "lid-asleep", "seal-heart!", "badge-sent!", "badge-again!"] + CardSignal.seven.compactMap(\.picture))
        for name in names {
            for dark in [false, true] { XCTAssertGreaterThan(CardFiles.picture(name, dark: dark).size.width, 0, name) }
        }
        for (kind, paper) in [(CardWords.Kind.note, "cat"), (.note, "receipt"), (.letter, "laid"), (.letter, "map")] {
            XCTAssertTrue(CardPaper.knows(kind, paper))
            let plan = CardPlan.make(CardWords(kind: kind, paper: paper, text: "hello"), CardScene.named(kind.rawValue), CardFit())
            XCTAssertNotNil(plan.sheet, paper)
        }
    }

    /// The player's maths is the web lab's (lab/cards-player.js, which these numbers come from): a, b, c, d, tx, ty of a layer at a moment.
    func testTheScenesMoveAsInTheLab() throws {
        let moments: [(scene: String, layer: String, t: Double, page: Double, before: Double, at: [Double])] = [
            ("note", "you", 0.9, 260, 260, [1.0000, 0.0000, 0.0000, 1.0000, -14.1735, 22.3534]),
            ("letter", "half-b", 0.4, 320, 320, [0.9191, 0.3939, -0.3939, 0.9191, 81.5989, 11.9187]),
            ("again", "page", 1.1, 171, 200, [0.6899, 0.0362, -0.0357, 0.6805, 43.0363, 21.3609]),
            ("jar", "them", 1.0, 190, 190, [1.0000, 0.0000, 0.0000, 1.0000, 6.1818, -113.0523]),
        ]
        for one in moments {
            let scene = CardScene.named(one.scene)
            let m = ScenePage(page: one.page, fold: scene.fold(one.page), before: one.before, perches: [CGPoint(x: 22, y: 0.5), CGPoint(x: 206, y: 0.5)])
            let at = try XCTUnwrap(scene.frame(one.t, m, beat: nil, waited: nil).first { $0.id == one.layer }).at
            for (a, b) in zip([at.a, at.b, at.c, at.d, at.tx, at.ty], one.at) { XCTAssertEqual(Double(a), b, accuracy: 0.001, "\(one.scene) \(one.layer)") }
        }
    }

    /// The buttons under a signal are answered by the card.
    func testASignalsButtons() {
        XCTAssertEqual(NotificationActions.signal("BACK_hug"), "hug")
        XCTAssertEqual(NotificationActions.signal("SEND_love"), "love")
        XCTAssertNil(NotificationActions.signal("OPEN_APP"))
    }
}
