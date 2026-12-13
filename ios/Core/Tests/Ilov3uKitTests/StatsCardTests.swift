import Foundation
import XCTest
@testable import Ilov3uKit

/// The Stats widget from the store (phase 5c): A and B send each other messages, signals, a note
/// and a letter through the server; B's widget (its extension host on B's store, as the widget
/// runs) reads StatsCard and gets the same counts for each of them as the app's page, this week and
/// all time, and days together once "together since" is set. And the Shortcut's check-in seals a
/// mood item with the extension key (a new one each time: that key never edits), which A learns as
/// B's, the newest carrying the day's feeling.
extension CoreHostTests {
    private func json(_ object: [String: Any]) throws -> String {
        String(decoding: try JSONSerialization.data(withJSONObject: object), as: UTF8.self)
    }

    private func send(_ host: CoreHost, _ kind: String, _ body: [String: Any]) throws {
        _ = try host.core.send(kind: kind, json: try json(body), media: nil, visibleAt: nil, viewOnce: false)
        try host.drive()
    }

    func testTheStatsWidgetCountsFromTheStore() throws {
        let server = try server()
        let (a, b, bKeys, bo) = try paired(server)

        for text in ["hi", "how was it", "♡"] { try send(a, "chat", ["type": "text", "text": text]) }
        try send(a, "signal", ["signal": "hug"])
        try send(a, "signal", ["signal": "hug"])
        try send(a, "signal", ["signal": "kiss"])
        try send(a, "note", ["title": "for later", "text": "a little note", "kind": "note"])
        try send(b, "chat", ["type": "text", "text": "hello"])
        try send(b, "signal", ["signal": "thinking"])
        try send(b, "letter", ["title": "dear you", "text": "a letter", "kind": "note"])
        // Not counted: a reaction, a check-in.
        try send(b, "mood", ["day": StatsCard.day(Date(), zone: .current), "mood": "rose", "energy": 2, "feeling": NSNull()])
        try b.sync()
        try a.sync()

        // The widget runs in its own process on B's store.
        let x = try extensionHost(server, of: b, keys: bKeys, token: bo.token)
        let card = try XCTUnwrap(try StatsCard.load(core: x.core))
        XCTAssertEqual(card.today, StatsCard.day(Date(), zone: .current))
        for pair in [card.thisWeek, card.allTime] {
            XCTAssertEqual(pair.theirs.messages, 3)
            XCTAssertEqual(pair.theirs.signals, 3)
            XCTAssertEqual(pair.theirs.bySignal, ["hug": 2, "kiss": 1])
            XCTAssertEqual(pair.theirs.notes, 1)
            XCTAssertEqual(pair.theirs.letters, 0)
            XCTAssertEqual(pair.theirs.total, 7)
            XCTAssertEqual(pair.mine.messages, 1)
            XCTAssertEqual(pair.mine.signals, 1)
            XCTAssertEqual(pair.mine.letters, 1)
            XCTAssertEqual(pair.mine.total, 3)
        }
        XCTAssertEqual(card.streak, 1, "both sent something today")
        XCTAssertTrue(card.streakToday)
        XCTAssertNil(card.daysTogether, "together since isn't set")
        XCTAssertEqual(card.games.played, 0)

        // A's page reads the same numbers the other way round.
        let fromA = try XCTUnwrap(try StatsCard.load(core: a.core))
        XCTAssertEqual(fromA.allTime.mine, card.allTime.theirs)
        XCTAssertEqual(fromA.allTime.theirs, card.allTime.mine)

        // "together since": days together on both phones.
        // 100 calendar days back (not 100 × 86,400 s: across a daylight-saving change, late in the
        // evening, that lands on the next day).
        let since = StatsCard.day(Calendar.current.date(byAdding: .day, value: -100, to: Date())!, zone: .current)
        try send(a, "together", ["since": since, "setAt": Int(Date().timeIntervalSince1970)])
        try b.sync()
        XCTAssertEqual(try StatsCard.load(core: x.core)?.daysTogether, 101, "the first day is day 1")
    }

    func testTheShortcutsCheckInSealsAMoodItemWithTheExtensionKey() throws {
        let server = try server()
        let (a, b, bKeys, bo) = try paired(server)
        let x = try extensionHost(server, of: b, keys: bKeys, token: bo.token)
        let first = try CheckIn.save(host: x, mood: "night", energy: 1, feeling: "content")
        // Again the same day: a new item (the extension key only creates), keeping the day's feeling.
        let id = try CheckIn.save(host: x, mood: "rose", energy: 3, feeling: nil)
        XCTAssertNotEqual(id, first)
        XCTAssertThrowsError(try CheckIn.save(host: x, mood: "plaid", energy: 3, feeling: nil))
        XCTAssertThrowsError(try CheckIn.save(host: x, mood: "rose", energy: 9, feeling: nil))

        try a.sync()
        let moods = try a.core.itemsWhere(kinds: ["mood"], since: nil, limit: nil, before: nil).filter { $0.state == "open" }
        XCTAssertEqual(Set(moods.map(\.id)), [first, id])
        let item = try XCTUnwrap(moods.first { $0.id == id })
        XCTAssertFalse(item.mine)
        let body = try XCTUnwrap(try JSONSerialization.jsonObject(with: Data((item.body ?? "").utf8)) as? [String: Any])
        XCTAssertEqual(body["mood"] as? String, "rose")
        XCTAssertEqual(body["energy"] as? Int, 3)
        XCTAssertEqual(body["feeling"] as? String, "content")
        XCTAssertEqual(body["day"] as? String, StatsCard.day(Date(), zone: .current))
        XCTAssertEqual(body["zone"] as? String, TimeZone.current.identifier)
    }
}
