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

    /// The card's model for a content push the service extension opened (or locked: `category`). `look`: the paper and the seal it told the card;
    /// `buttons` hears the ids of the buttons under it.
    private func model(for id: String, kind: String, title: String, body: String, category: String = "", look: [String: String]? = nil,
                       buttons: @escaping ([String]) -> Void = { _ in }) -> NoteCardModel {
        let content = UNMutableNotificationContent()
        content.title = title
        content.body = body
        content.categoryIdentifier = category
        content.userInfo = category == "LOCKED" ? ["itemId": id, "core": true, "locked": true] : ["itemId": id, "core": true, "kind": kind]
        if let look { content.userInfo["look"] = look }
        let model = NoteCardModel()
        model.setActions = { buttons($0.map(\.identifier)) }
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

    /// A note and a letter come in the envelope of their own paper from the first moment, and a paper is never given away early.
    func testTheEnvelopeIsThePapersOwn() throws {
        let note = item("note", ["title": "for later", "text": "a little note ♡", "paper": "cat"])
        let card = model(for: note.id, kind: "note", title: "for later", body: "a little note ♡", category: "NOTE", look: ["paper": "cat"])
        XCTAssertEqual(card.envelope, "cat", "before the store has answered")
        XCTAssertTrue(card.scene.layers.contains { $0.pic?.hasPrefix("env-note-cat-") == true })
        try render(card, "envelope cat")
        card.apply(try XCTUnwrap(CardItem.from(note, partnerName: "Sam")), look: CardLook(note.body), unlocked: false)
        XCTAssertEqual(card.envelope, "cat")
        card.openEnvelope()
        card.finish()
        try render(card, "envelope cat open")

        // An older note has a colour; a paper this phone doesn't know is the plain one, as on the page.
        XCTAssertEqual(model(for: note.id, kind: "note", title: "", body: "hi", category: "NOTE", look: ["colour": "kraft"]).envelope, "kraft")
        XCTAssertEqual(model(for: note.id, kind: "note", title: "", body: "hi", category: "NOTE", look: ["paper": "from next year"]).envelope, "butter")

        let letter = model(for: note.id, kind: "letter", title: "a letter", body: "", category: "LETTER", look: ["paper": "starry", "seal": "heart"])
        XCTAssertEqual(letter.envelope, "starry")
        XCTAssertEqual(letter.hint.words, "tap to break the seal", "one with a paper can be opened")
        try render(letter, "envelope starry")

        // One that opens later says nothing of its paper, neither in its notification nor in its card.
        let later = item("letter", ["title": "for your birthday", "text": "not yet", "paper": "starry"], visibleAt: now + 86_400)
        XCTAssertNil(NotificationService.envelope(later, later: true))
        XCTAssertNil(NotificationService.envelope(item("letter", [:], state: "held", visibleAt: now + 86_400), later: false))
        XCTAssertEqual(NotificationService.envelope(note, later: false), ["paper": "cat"])
        let laterCard = model(for: later.id, kind: "letter", title: "a letter", body: "", category: "LETTER_LATER")
        laterCard.apply(try XCTUnwrap(CardItem.from(later, partnerName: "Sam")), look: CardLook(later.body), unlocked: false)
        XCTAssertEqual(laterCard.envelope, "")

        // Locked: the plain one, whatever the notification has with it; after Face ID its own.
        let locked = model(for: note.id, kind: "note", title: "something new ♡", body: "something new ♡", category: "LOCKED", look: ["paper": "cat"])
        XCTAssertEqual(locked.envelope, "")
        XCTAssertFalse(locked.scene.layers.contains { $0.pic?.hasPrefix("env-") == true })
        locked.apply(try XCTUnwrap(CardItem.from(note, partnerName: "Sam")), look: CardLook(note.body), unlocked: true)
        XCTAssertEqual(locked.envelope, "cat")
        XCTAssertEqual(locked.stage, .open)
    }

    /// "heart this note": a closed one opens, the heart is stuck on it, and there's never a second one.
    func testAHeartOnANote() throws {
        let note = item("note", ["text": "a little note ♡", "paper": "butter"])
        var ids: [String] = []
        let card = model(for: note.id, kind: "note", title: "a little note", body: "a little note ♡", category: "NOTE", look: ["paper": "butter"]) { ids = $0 }
        XCTAssertEqual(ids, ["LOVE_IT", "SIGNALS", "OPEN_APP"])
        card.apply(try XCTUnwrap(CardItem.from(note, partnerName: "Sam")), look: CardLook(note.body), unlocked: false)
        card.giveHeart()
        XCTAssertEqual(card.stage, .open)
        XCTAssertEqual(card.heart, .sending)
        XCTAssertEqual(card.said, "sending your heart…")
        let first = card.sticker
        XCTAssertNotNil(first)
        card.giveHeart()
        XCTAssertEqual(card.sticker, first, "it's on its way: a second press is the same heart")
        card.finish()
        try render(card, "note with a heart")

        // One that has this person's heart already opens with it, and another press only says so.
        var look = CardLook(note.body)
        look.isHearted = true
        let loved = model(for: note.id, kind: "note", title: "a little note", body: "a little note ♡", category: "NOTE", look: ["paper": "butter"])
        loved.apply(try XCTUnwrap(CardItem.from(note, partnerName: "Sam")), look: look, unlocked: false)
        XCTAssertEqual(loved.heart, .there)
        XCTAssertNil(loved.sticker, "it's inside")
        loved.openEnvelope()
        XCTAssertEqual(loved.sticker, CardHeart.rests)
        loved.giveHeart()
        XCTAssertEqual(loved.heart, .there)
        XCTAssertEqual(loved.said, "your heart is on it already ♡")

        // Its button says how it stands.
        XCTAssertEqual(NotificationButtons.heart(.none, on: "letter").title, "heart this letter")
        XCTAssertEqual(NotificationButtons.heart(.there, on: "letter").title, "your heart is on it")
        XCTAssertEqual(NotificationButtons.heart(.failed, on: "letter").title, "try the heart again")
    }

    /// The heart's place is under the last line of the words, on every paper, with short and long words and with larger text.
    func testEveryNoteHasRoomForTheHeart() throws {
        let long = String(repeating: "okay so. today i walked past the bakery and they had the little lemon ones again. ", count: 14)
        let texts = ["you’re doing great ♡", "you’re doing great, and i’m proud of you. i mean it, more than you know. call me when you are home, okay?", long]
        let half = Double(CardHeart.side(.note)) / 2, papers = CardScene.papers.filter { $0.hasPrefix("note-") }
        XCTAssertEqual(papers.count, 20)
        for name in papers {
            for text in texts {
                for grow in [1.0, 1.3] {
                    let words = CardWords(kind: .note, paper: String(name.dropFirst(5)), text: text, name: "mochi")
                    let plan = CardPlan.make(words, CardScene.named("note"), CardFit(grow: CGFloat(grow))), paper = plan.paper
                    let margins = paper.pad[0] + paper.pad[2] + paper.over[0] + paper.over[1]
                    // (a row is 30 high; the signature 26, and the heart's middle is its middle)
                    let free = Double(plan.size.height / plan.k) - margins - Double(plan.rows) * 30 * grow
                    XCTAssertGreaterThanOrEqual(free, half + 13 * grow, "\(name), \(text.count) letters, \(grow)")
                }
            }
        }
    }

    /// "send a signal": the six come up over the note, and it's the note again.
    func testASignalFromUnderALetter() throws {
        let letter = item("letter", ["text": "dear you", "paper": "sea"])
        var ids: [String] = []
        let card = model(for: letter.id, kind: "letter", title: "a letter", body: "", category: "LETTER", look: ["paper": "sea"]) { ids = $0 }
        XCTAssertEqual(ids, ["LOVE_IT", "SIGNALS", "OPEN_APP"])
        card.apply(try XCTUnwrap(CardItem.from(letter, partnerName: "Sam")), look: CardLook(letter.body), unlocked: false)
        card.sendSignal("hug")
        XCTAssertEqual(card.reply, .idle, "nothing goes while the six aren't there")
        card.chooseSignal()
        XCTAssertTrue(card.isChoosing)
        try render(card, "signals over a closed letter")
        card.openEnvelope()
        card.finish()
        try render(card, "signals over an open letter")
        card.chooseSignal()
        XCTAssertFalse(card.isChoosing)
        XCTAssertEqual(card.stage, .open)

        // One that opens later: a signal, but no heart on what nobody has read.
        let later = item("letter", ["text": "not yet"], visibleAt: now + 86_400)
        let laterCard = model(for: later.id, kind: "letter", title: "a letter", body: "", category: "LETTER_LATER") { ids = $0 }
        XCTAssertEqual(ids, ["SIGNALS", "OPEN_APP"])
        laterCard.apply(try XCTUnwrap(CardItem.from(later, partnerName: "Sam")), unlocked: false)
        XCTAssertEqual(ids, ["SIGNALS", "OPEN_APP"])
        laterCard.giveHeart()
        XCTAssertEqual(laterCard.heart, NoteCardModel.Heart.none)
        // Locked: nothing but the app.
        _ = model(for: letter.id, kind: "letter", title: "something new ♡", body: "", category: "LOCKED") { ids = $0 }
        XCTAssertEqual(ids, ["OPEN_APP"])
    }

    /// Every picture a scene, a paper or a seal names is in the bundle, by day and by night.
    func testEveryPictureIsThere() throws {
        XCTAssertEqual(Set(CardScene.all.keys), ["note", "letter", "later", "jar", "again", "signal", "heart", "tray"])
        XCTAssertEqual(CardScene.papers.count, 40, "an envelope for each paper")
        for name in CardScene.papers {
            let parts = name.split(separator: "-", maxSplits: 1).map(String.init), kind = try XCTUnwrap(CardWords.Kind(rawValue: parts[0]))
            XCTAssertTrue(CardPaper.knows(kind, parts[1]), name)
            for pic in CardScene.named(parts[0], paper: parts[1]).layers.compactMap(\.pic) where pic != "seal" {
                for dark in [false, true] { XCTAssertGreaterThan(CardFiles.picture(pic, dark: dark).size.width, 0, pic) }
            }
        }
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
        // The same in the papers' own envelopes (lab/env-export.mjs makes them; made again, these numbers may change: lab/cards-golden.mjs).
        let dressed: [(scene: String, paper: String, layer: String, t: Double, page: Double, at: [Double])] = [
            ("note", "cat", "page", 0.9, 270, [0.4163, 0.0000, 0.0000, 0.3248, 106.2374, 137.1890]),
            ("note", "ticket", "you", 0.8, 214, [1.0000, 0.0000, 0.0000, 1.0000, 89.2675, -105.8349]),
            ("note", "heart", "flap", 0.35, 330, [0.0010, 0.0000, 0.0000, 1.0700, 120.6792, 20.5067]),
            ("letter", "airmail", "half-a", 0.4, 320, [0.8902, -0.4556, 0.4556, 0.8902, -50.0202, 170.6200]),
            ("letter", "deco", "page", 1.2, 320, [0.8928, 0.0000, 0.0000, 0.8607, 19.5013, 189.4838]),
            ("letter", "thread", "them", 1.3, 320, [1.0000, 0.0000, 0.0000, 1.0000, -51.2503, 35.0455]),
        ]
        for one in dressed {
            let scene = CardScene.named(one.scene, paper: one.paper)
            let m = ScenePage(page: one.page, fold: scene.fold(one.page), before: one.page, perches: [CGPoint(x: 22, y: 0.5), CGPoint(x: 206, y: 0.5)])
            let at = try XCTUnwrap(scene.frame(one.t, m, beat: nil, waited: nil).first { $0.id == one.layer }).at
            for (a, b) in zip([at.a, at.b, at.c, at.d, at.tx, at.ty], one.at) { XCTAssertEqual(Double(a), b, accuracy: 0.001, "\(one.paper) \(one.layer)") }
        }
    }

    /// The buttons under a signal are answered by the card.
    func testASignalsButtons() {
        XCTAssertEqual(NotificationActions.signal("BACK_hug"), "hug")
        XCTAssertEqual(NotificationActions.signal("SEND_love"), "love")
        XCTAssertNil(NotificationActions.signal("OPEN_APP"))
        XCTAssertNil(NotificationActions.signal(NotificationActions.signals), "it opens the six, it isn't one")
    }
}
