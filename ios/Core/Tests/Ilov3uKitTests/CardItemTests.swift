import Foundation
import XCTest
@testable import Ilov3uKit

/// The notification cards' data (ios/App/NotificationContent reads it through CardItem): each kind
/// sent by A, opened by B's notification service extension from its push, then read back from B's
/// store the way the card reads it; the jar drawn and a letter marked opened from the extension,
/// with only their own requests; a long letter fetched by its card. Locked notifications leave the
/// push, the widget's snapshot and the card neutral. With the real server on PGlite (see
/// CoreHostPushTests).
extension CoreHostTests {
    private func json(_ object: [String: Any]) throws -> String {
        String(decoding: try JSONSerialization.data(withJSONObject: object), as: UTF8.self)
    }

    /// A sends `kind`; B's extension opens the push (or, `messagesOnly`, only takes its key: the
    /// words wait for the card). Returns the item's id.
    private func deliver(_ server: Server, from a: CoreHost, to x: CoreHost, device: String, kind: String, body: [String: Any], messagesOnly: Bool = false) throws -> (String, CoreHost.PushHandled) {
        let before = try pushesRaw(server).count
        let id = try a.core.send(kind: kind, json: try json(body), media: nil, visibleAt: nil, viewOnce: false)
        try a.drive()
        // The server pushes just after it answers: a moment's grace.
        var found = try pushes(server, to: device, from: before).last
        for _ in 0..<30 where found == nil {
            Thread.sleep(forTimeInterval: 0.1)
            found = try pushes(server, to: device, from: before).last
        }
        var payload = try XCTUnwrap(found, "a push for \(kind)")
        if messagesOnly {
            var full = try XCTUnwrap(try JSONSerialization.jsonObject(with: payload) as? [String: Any])
            var ids = try XCTUnwrap(full["ilov3u"] as? [String: Any])
            ids["item"] = nil
            ids["sealed"] = nil
            full["ilov3u"] = ids
            payload = try JSONSerialization.data(withJSONObject: full)
        }
        return (id, x.handlePush(payload))
    }

    private func snapshot(_ host: CoreHost) throws -> [String: Any] {
        try XCTUnwrap(try JSONSerialization.jsonObject(with: Data(try host.core.widgetSnapshot().utf8)) as? [String: Any])
    }

    func testEachCardReadsItsItemFromTheStore() throws {
        let server = try server()
        let (a, b, bKeys, bo) = try paired(server)
        let x = try extensionHost(server, of: b, keys: bKeys, token: bo.token)
        try x.core.setPartnerName(name: "Sam")
        XCTAssertFalse(CardItem.isLocked(x.core))

        // A little note.
        let (note, notePush) = try deliver(server, from: a, to: x, device: bo.deviceId, kind: "note", body: ["title": "for later", "text": "a little note ♡", "kind": "note"])
        XCTAssertEqual(notePush.outcome?.category, "NOTE")
        let noteCard = try XCTUnwrap(try CardItem.load(id: note, core: x.core, partnerName: "Sam"))
        XCTAssertEqual(noteCard.kind, .note)
        XCTAssertEqual(noteCard.title, "for later")
        XCTAssertEqual(noteCard.text, "a little note ♡")
        XCTAssertEqual(noteCard.from, "Sam")
        XCTAssertFalse(noteCard.waiting)
        XCTAssertFalse(noteCard.mine)

        // A long letter whose push brought only its key: the card fetches it.
        let long = String(repeating: "dear you, ", count: 600)
        let (letter, _) = try deliver(server, from: a, to: x, device: bo.deviceId, kind: "letter",
                                      body: ["title": "open when you miss me", "text": long, "kind": "open_when", "openWhen": "you miss me"], messagesOnly: true)
        XCTAssertNil(try CardItem.load(id: letter, core: x.core, partnerName: "Sam"), "a waiting item doesn't say what it is")
        let sealed = try XCTUnwrap(try CardItem.load(id: letter, core: x.core, partnerName: "Sam", kind: "letter"))
        XCTAssertTrue(sealed.waiting, "the words aren't here yet")
        XCTAssertEqual(sealed.text, "")
        let fetched = try XCTUnwrap(try x.fetchFromExtension(id: letter))
        let letterCard = try XCTUnwrap(CardItem.from(fetched, partnerName: "Sam", kind: "note"), "once open, the item's own kind")
        XCTAssertEqual(letterCard.kind, .letter)
        XCTAssertFalse(letterCard.waiting)
        XCTAssertEqual(letterCard.text, long.trimmingCharacters(in: .whitespaces))
        XCTAssertEqual(letterCard.letterKind, "open_when")
        XCTAssertEqual(letterCard.openWhen, "you miss me")
        XCTAssertNil(letterCard.lockedUntil)

        // "Open letter" on the card: its opened mark, and only its own requests.
        let mark = try XCTUnwrap(try x.core.markOpened(parent: letter))
        XCTAssertEqual(try x.sendQueued(itemId: mark), ["/items/\(mark)", "/mls/messages"])
        XCTAssertNil(try x.core.markOpened(parent: letter), "once")

        // A jar note, drawn on the card: the note, its opened mark, the server's record of the draw.
        let (jar, jarPush) = try deliver(server, from: a, to: x, device: bo.deviceId, kind: "jar", body: ["jar": bo.userId, "text": "for the heavy days", "feelings": ["sad"]])
        XCTAssertEqual(jarPush.outcome?.category, "JAR")
        let pulled = try XCTUnwrap(try x.core.jarPull(requestId: UUID().uuidString, day: "2026-12-09", feeling: nil, energy: 2, prefer: nil))
        let draw = try XCTUnwrap(try JSONSerialization.jsonObject(with: Data(pulled.utf8)) as? [String: Any])
        XCTAssertEqual(draw["noteId"] as? String, jar)
        let jarCard = try XCTUnwrap(try CardItem.load(id: jar, core: x.core, partnerName: "Sam"))
        XCTAssertEqual(jarCard.kind, .jar)
        XCTAssertEqual(jarCard.text, "for the heavy days")
        XCTAssertEqual(jarCard.jarLabel, "for the heavy days")
        let opened = try XCTUnwrap(draw["openedId"] as? String)
        XCTAssertEqual(try x.sendQueued(itemId: opened), ["/items/\(opened)", "/mls/messages"])
        XCTAssertEqual(try x.sendQueued(itemId: jar), ["/jars/pulls/\(jar)"])
        // Drawn again: the same note, no longer new, and nothing more to tell anyone.
        let again = try XCTUnwrap(try x.core.jarPull(requestId: UUID().uuidString, day: "2026-12-09", feeling: nil, energy: 2, prefer: nil))
        let second = try XCTUnwrap(try JSONSerialization.jsonObject(with: Data(again.utf8)) as? [String: Any])
        XCTAssertEqual(second["fresh"] as? Bool, false)
        XCTAssertNil(second["openedId"])
        XCTAssertEqual(try x.sendQueued(itemId: jar), [])

        // A signal: the card reads which one from the item.
        let (hug, _) = try deliver(server, from: a, to: x, device: bo.deviceId, kind: "signal", body: ["signal": "hug"])
        let hugCard = try XCTUnwrap(try CardItem.load(id: hug, core: x.core, partnerName: "Sam"))
        XCTAssertEqual(hugCard.kind, .signal)
        XCTAssertEqual(hugCard.signal, "hug")

        // A chat message, a reaction or an opened mark is no card.
        let (chat, _) = try deliver(server, from: a, to: x, device: bo.deviceId, kind: "chat", body: ["type": "text", "text": "hi"])
        XCTAssertNil(try CardItem.load(id: chat, core: x.core, partnerName: "Sam"))
        XCTAssertNil(try CardItem.load(id: mark, core: x.core, partnerName: "Sam"))

        // A hears both opened marks; A's Notes widget shows the letter opened.
        try a.sync()
        let marks = try a.core.items().filter { $0.kind == "opened" && $0.state == "open" }
        let parents = Set(marks.compactMap { item -> String? in
            (try? JSONSerialization.jsonObject(with: Data((item.body ?? "{}").utf8)) as? [String: Any])?["parent"] as? String
        })
        XCTAssertEqual(parents, [letter, jar])
        let sent = try XCTUnwrap(try snapshot(a)["sentNote"] as? [String: Any])
        XCTAssertEqual(sent["id"] as? String, letter)
        XCTAssertEqual(sent["opened"] as? Bool, true)
        // B's: the newest note from A, with its words.
        let latest = try XCTUnwrap(try snapshot(x)["latestNote"] as? [String: Any])
        XCTAssertEqual(latest["id"] as? String, letter)
        XCTAssertEqual(latest["kind"] as? String, "letter")
        // A long one comes trimmed for the widget (the app and the card have it whole).
        XCTAssertEqual(latest["truncated"] as? Bool, true)
        let shown = try XCTUnwrap(latest["text"] as? String)
        XCTAssertTrue(shown.hasSuffix("…") && shown.count <= 1201, "\(shown.count)")
    }

    func testALockedCardStaysNeutral() throws {
        let server = try server()
        let (a, b, bKeys, bo) = try paired(server)
        let x = try extensionHost(server, of: b, keys: bKeys, token: bo.token)
        try x.core.setPartnerName(name: "Sam")
        try x.core.setLockedNotifications(locked: true)
        XCTAssertTrue(CardItem.isLocked(x.core))

        for (kind, body) in [("note", ["title": "secret", "text": "meet me at nine"]), ("letter", ["title": "secret", "text": "dear you", "kind": "note"]),
                             ("jar", ["jar": bo.userId, "text": "for later", "feelings": []]), ("signal", ["signal": "kiss"])] as [(String, [String: Any])] {
            let (id, handled) = try deliver(server, from: a, to: x, device: bo.deviceId, kind: kind, body: body)
            let outcome = try XCTUnwrap(handled.outcome, kind)
            // The push: opened (the item is saved), but only the neutral words, no buttons, no picture.
            XCTAssertTrue(outcome.opened, kind)
            XCTAssertTrue(outcome.locked, kind)
            XCTAssertEqual(outcome.body, CardItem.lockedWords, kind)
            XCTAssertNil(outcome.title, kind)
            XCTAssertNil(outcome.category, kind)
            XCTAssertNil(outcome.picture, kind)
            XCTAssertNil(outcome.text, kind)
            XCTAssertEqual(outcome.itemId, id, kind)
            XCTAssertEqual(outcome.kind, kind, "the extension knows it's a card, to give it the LOCKED one")
        }
        // The widgets: no words, no name.
        let shot = try snapshot(x)
        XCTAssertEqual(shot["locked"] as? Bool, true)
        XCTAssertNil(shot["partnerName"] as? String)
        let latest = try XCTUnwrap(shot["latestNote"] as? [String: Any])
        XCTAssertEqual(Set(latest.keys), ["id", "at", "opened"])
        let partner = try XCTUnwrap(shot["fromPartner"] as? [String: Any])
        XCTAssertNil(partner["text"] as? String)
        XCTAssertNil(partner["signal"] as? String)
        // Notifications unlocked again: the words come back.
        try x.core.setLockedNotifications(locked: false)
        XCTAssertFalse(CardItem.isLocked(x.core))
        XCTAssertNotNil(try snapshot(x)["partnerName"] as? String)
    }
}
