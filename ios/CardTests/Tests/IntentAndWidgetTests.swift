import Foundation
import Ilov3uKit
import XCTest
@testable import CardHost

/// Phase 4b: Siri's "send a little tap" (ios/App/Shared/Intents.swift) sends through the core, sealed
/// on the phone, with no plain route; and the Con widget's ticket comes from the core's snapshot
/// ("next meeting", "together since"), with nothing while notifications are locked.
/// Phase 5a: the Signals widget's named signals come from the store (the space's `signal_kind`
/// items, in the core's snapshot), and a press sends one with its words inside.
final class IntentAndWidgetTests: XCTestCase {
    private struct Server: Decodable { let port: Int }
    private struct SignedIn { let userId: String; let deviceId: String; let token: String }
    private final class Keys: CoreKeyStore {
        private var items: [CoreKeyItem: Data] = [:]
        func read(_ item: CoreKeyItem) throws -> Data? { items[item] }
        func write(_ data: Data, to item: CoreKeyItem) throws { items[item] = data }
        func remove(_ item: CoreKeyItem) { items[item] = nil }
    }

    private var dirs: [URL] = []

    override func tearDown() {
        for dir in dirs { try? FileManager.default.removeItem(at: dir) }
        SendTapIntent.host = { RustCore.extensionHost() }
        super.tearDown()
    }

    // MARK: the local server (scripts/run-card-ios-tests.mjs)

    private func server() throws -> Server {
        guard let line = ProcessInfo.processInfo.environment["ILOV3U_CORE_SERVER"], !line.isEmpty else {
            throw XCTSkip("no local server: run npm run test:cards-ios")
        }
        return try JSONDecoder().decode(Server.self, from: Data(line.utf8))
    }

    private func call(_ server: Server, _ method: String, _ path: String, _ body: [String: Any]? = nil, token: String? = nil) throws -> (Int, [String: Any]) {
        var request = URLRequest(url: URL(string: "http://127.0.0.1:\(server.port)\(path.hasPrefix("/__") ? "" : "/api")\(path)")!)
        request.httpMethod = method
        request.setValue("1", forHTTPHeaderField: "x-ilov3u")
        if let token { request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization") }
        if let body {
            request.httpBody = try JSONSerialization.data(withJSONObject: body)
            request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        }
        let done = DispatchSemaphore(value: 0)
        var result: (Int, [String: Any]) = (0, [:])
        URLSession.shared.dataTask(with: request) { data, response, _ in
            let json = data.flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: Any] } ?? [:]
            result = ((response as? HTTPURLResponse)?.statusCode ?? 0, json)
            done.signal()
        }.resume()
        done.wait()
        return result
    }

    private func signIn(_ server: Server) throws -> SignedIn {
        let body: [String: Any] = ["device": ["platform": "ios", "label": "simulator"]]
        var (status, answer) = try call(server, "POST", "/auth/dev/sign-in", body)
        if status == 429 {
            _ = try call(server, "POST", "/__test/reset-limits")
            (status, answer) = try call(server, "POST", "/auth/dev/sign-in", body)
        }
        XCTAssertTrue(status == 200 || status == 201, "sign-in answered \(status)")
        return SignedIn(userId: try XCTUnwrap(answer["userId"] as? String), deviceId: try XCTUnwrap(answer["deviceId"] as? String),
                        token: try XCTUnwrap(answer["accessToken"] as? String))
    }

    private func host(_ server: Server, _ session: SignedIn, keys: Keys, directory: URL? = nil, mayCreate: Bool = true) throws -> CoreHost {
        let dir = directory ?? FileManager.default.temporaryDirectory.appendingPathComponent("ilov3u-card-\(UUID().uuidString)", isDirectory: true)
        if directory == nil { dirs.append(dir) }
        let config = CoreHostConfig(apiBase: URL(string: "http://127.0.0.1:\(server.port)/api")!, storeDirectory: dir,
                                    keychainService: "love.ilov3u.core.cardtest", keyStore: keys, mayCreateStore: mayCreate)
        let host = try CoreHost(config: config)
        host.token = session.token
        return host
    }

    /// b's keys from the last `paired` (a test that opens b's store with another host needs them).
    private var pairedKeys: Keys?

    /// Two phones in one space; b's extension host on b's store, as a widget or Siri runs.
    private func paired(_ server: Server) throws -> (a: CoreHost, bExtension: CoreHost) {
        let alice = try signIn(server)
        let bo = try signIn(server)
        let bKeys = Keys()
        pairedKeys = bKeys
        let a = try host(server, alice, keys: Keys())
        let b = try host(server, bo, keys: bKeys)
        try a.start(accountId: alice.userId, deviceId: alice.deviceId)
        try b.start(accountId: bo.userId, deviceId: bo.deviceId)
        let invite = try a.core.invite(card: Data(#"{"name":"a"}"#.utf8))
        XCTAssertEqual(try call(server, "POST", "/invites", ["id": invite.inviteId, "card": invite.card.base64EncodedString(), "offer": invite.offer.base64EncodedString()], token: alice.token).0, 201)
        let (_, opened) = try call(server, "GET", "/invites/\(invite.inviteId)", token: bo.token)
        let reply = try b.core.acceptInvite(link: invite.link, offer: try XCTUnwrap(Data(base64Encoded: opened["offer"] as? String ?? "")))
        try b.drive()
        XCTAssertEqual(try call(server, "POST", "/invites/\(invite.inviteId)/accept", ["reply": reply.base64EncodedString()], token: bo.token).0, 200)
        let pairing = try XCTUnwrap(try call(server, "GET", "/space", token: alice.token).1["pairing"] as? [String: Any])
        try a.core.finishPairing(reply: try XCTUnwrap(Data(base64Encoded: pairing["reply"] as? String ?? "")))
        try a.drive()
        try b.sync()
        XCTAssertTrue(try b.core.status().joined)
        return (a, try host(server, bo, keys: bKeys, directory: b.storeDirectory, mayCreate: false))
    }

    // MARK: Siri

    // MARK: "light one back" (seq 327, point 2)

    func testLightOneBackIsLitOnceStoredAndItsNoticeFollowsWithTheNormalRetry() throws {
        let server = try server()
        let (a, bExtension) = try paired(server)
        // The lock screen's action with no network: nothing throws, so the phone never says "your
        // candle didn't light" and never invites a second tap.
        let offline = try CoreHost(config: CoreHostConfig(apiBase: URL(string: "http://127.0.0.1:9/api")!, storeDirectory: bExtension.storeDirectory,
                                                          keychainService: "love.ilov3u.core.cardtest", keyStore: try XCTUnwrap(pairedKeys), mayCreateStore: false))
        offline.token = bExtension.token
        let lit = try RustCore.lightCandle(host: offline)
        let notice = try XCTUnwrap(lit.notice, "the notice is stored and queued too")
        XCTAssertTrue(try offline.core.items().contains { $0.id == lit.pin && $0.kind == "pin" && $0.mine }, "the candle is lit on this phone")
        try a.sync()
        XCTAssertFalse(try a.core.items().contains { $0.id == lit.pin }, "nothing reached the partner yet")
        // The app's next run sends both from the outbox: one candle and one notice, never two.
        try bExtension.drive()
        try a.sync()
        let got = try a.core.items().filter { !$0.mine }
        XCTAssertEqual(got.filter { $0.kind == "pin" }.map(\.id), [lit.pin])
        XCTAssertEqual(got.filter { $0.kind == "shrine_notice" }.map(\.id), [notice])
    }

    func testSirisTapSendsThroughTheCoreSealedOnThePhone() async throws {
        let server = try server()
        let (a, bExtension) = try paired(server)
        SendTapIntent.host = { bExtension }
        _ = try await SendTapIntent(tap: .hug).perform()

        try a.sync()
        let signals = try a.core.items().filter { $0.kind == "signal" && !$0.mine }
        XCTAssertEqual(signals.count, 1, "one signal reached the partner")
        let body = try XCTUnwrap(signals.first?.body)
        XCTAssertEqual((try JSONSerialization.jsonObject(with: Data(body.utf8)) as? [String: Any])?["signal"] as? String, "hug")
        // The plain route is gone: the server has nothing to take a plain tap.
        XCTAssertEqual(try call(server, "POST", "/widget/tap", ["kind": "hug"], token: bExtension.token).0, 404)
    }

    func testSiriWithoutACoreSendsNothing() async throws {
        SendTapIntent.host = { nil }
        XCTAssertThrowsError(try SendTapIntent.send("hug")) { error in
            XCTAssertTrue(error is SendTapIntent.SendTapError)
        }
        _ = try await SendTapIntent(tap: .hug).perform()  // says "open ilov3u once"; never throws
    }

    // MARK: the Con widget

    private func snapshot(_ json: String) throws -> CoreSnapshot {
        try JSONDecoder().decode(CoreSnapshot.self, from: Data(json.utf8))
    }

    func testTheConWidgetsTicketIsTheNextMeetingFromTheCore() throws {
        ConWidgetDay.utcOffset = 0
        defer { ConWidgetDay.utcOffset = 0 }
        let now = try XCTUnwrap(ISO8601DateFormatter().date(from: "2027-01-03T09:00:00Z"))
        let feed = try XCTUnwrap(ConWidgetFeed.fromCore(try snapshot("""
            {"v":2,"joined":true,"locked":false,"together":{"since":"2024-02-14","setAt":1},
             "meeting":{"at":"2027-01-10T18:00:00Z","zone":"UTC","place":"the station","setAt":1}}
            """), now: now))
        XCTAssertEqual(feed.events.count, 1)
        let event = try XCTUnwrap(feed.events.first)
        XCTAssertEqual(event.venue, "the station")
        XCTAssertEqual(event.first, ConWidgetDay(year: 2027, month: 1, day: 10))
        XCTAssertEqual(event.opensAt, ISO8601DateFormatter().date(from: "2027-01-10T18:00:00Z"), "the meeting's time is the day's clock")
        XCTAssertEqual(feed.togetherSince, ConWidgetDay(year: 2024, month: 2, day: 14))
        XCTAssertEqual(ConWidgetMoment(events: feed.events, at: now).countdown, .days(7))
        XCTAssertEqual(feed.link(for: event).absoluteString, "ilov3u://open/world/me")

        // Nothing set: an empty ticket. A meeting it can't read: left out.
        XCTAssertEqual(ConWidgetFeed.fromCore(try snapshot(#"{"v":2,"joined":true}"#), now: now)?.events.count, 0)
        XCTAssertEqual(ConWidgetFeed.fromCore(try snapshot(#"{"v":2,"meeting":{"at":"soon"}}"#), now: now)?.events.count, 0)
    }

    func testALockedConWidgetShowsNothing() throws {
        let locked = try snapshot(#"{"v":2,"joined":true,"locked":true,"together":null,"meeting":null}"#)
        XCTAssertNil(ConWidgetFeed.fromCore(locked), "the neutral face")
    }

    // MARK: the Signals widget's named signals (phase 5a)

    private func body(_ item: CoreItem?) throws -> [String: Any] {
        try XCTUnwrap(try JSONSerialization.jsonObject(with: Data((item?.body ?? "").utf8)) as? [String: Any])
    }

    func testTheSignalsWidgetsCatalogueComesFromTheStore() throws {
        let server = try server()
        let (a, bExtension) = try paired(server)
        XCTAssertEqual(SignalsWidgetNamed.catalogue(RustCore.snapshot(bExtension)), [], "only the seven at first")

        // a names one; once b's phone has synced, b's widget offers it.
        let named = try a.core.send(kind: "signal_kind", json: #"{"name":"pancake time","emoji":"🥞","sound":"hug"}"#,
                                    media: nil, visibleAt: nil, viewOnce: false)
        try a.drive()
        try bExtension.sync()
        XCTAssertEqual(SignalsWidgetNamed.catalogue(RustCore.snapshot(bExtension)),
                       [SignalsWidgetNamed(id: named, name: "pancake time", emoji: "🥞", sound: "hug")])

        // b presses it on the widget: a signal item with its words inside reaches a.
        try RustCore.sendNamedSignal(named, host: bExtension)
        try a.sync()
        let received = try body(try a.core.items().last { $0.kind == "signal" && !$0.mine })
        XCTAssertEqual(received["signal"] as? String, named)
        XCTAssertEqual(received["name"] as? String, "pancake time")
        XCTAssertEqual(received["emoji"] as? String, "🥞")
        XCTAssertEqual(received["sound"] as? String, "hug")
        XCTAssertThrowsError(try RustCore.sendNamedSignal("not-a-signal", host: bExtension), "only the space's own")

        // Locked notifications: the widget shows none of them, and the snapshot has no names.
        try bExtension.core.setLockedNotifications(locked: true)
        XCTAssertEqual(SignalsWidgetNamed.catalogue(RustCore.snapshot(bExtension)), [])
        XCTAssertFalse(try bExtension.core.widgetSnapshot().contains("pancake"))
        try bExtension.core.setLockedNotifications(locked: false)

        // b names more: the large widget shows the newest three; one let go leaves the catalogue.
        var ids = [named]
        for (name, emoji) in [("tea?", "🍵"), ("walk", "🚶"), ("call me", "📞")] {
            ids.append(try bExtension.core.send(kind: "signal_kind", json: "{\"name\":\"\(name)\",\"emoji\":\"\(emoji)\",\"sound\":\"kiss\"}",
                                                media: nil, visibleAt: nil, viewOnce: false))
        }
        try bExtension.drive()
        let all = SignalsWidgetNamed.catalogue(RustCore.snapshot(bExtension))
        XCTAssertEqual(all.map(\.id), ids)
        XCTAssertEqual(SignalsWidgetNamed.shownOf(all).map(\.name), ["tea?", "walk", "call me"])
        try a.sync()
        XCTAssertEqual(SignalsWidgetNamed.catalogue(RustCore.snapshot(a)).map(\.id), ids, "the same catalogue on both phones")
        try a.core.delete(id: named)
        try a.drive()
        try bExtension.sync()
        XCTAssertFalse(SignalsWidgetNamed.catalogue(RustCore.snapshot(bExtension)).contains { $0.id == named })
    }
}
