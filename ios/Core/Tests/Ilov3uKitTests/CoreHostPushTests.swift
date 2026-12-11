import Foundation
import XCTest
@testable import Ilov3uKit

/// The notification service extension's work through CoreHost.handlePush (ENCRYPTION.md §6), with
/// fixture pushes from the local server's fake APNs gateway (core-test-server.mjs with
/// ILOV3U_FAKE_APNS=1, which scripts/run-core-ios-tests.mjs sets; GET /__test/pushes): it opens in
/// budget, and a busy store, a missing store key and no network each keep the neutral words.
extension CoreHostTests {
    static let fallback = "something new ♡"

    /// a and b paired through the server; b's extension host on b's store (no account keys, never
    /// a new store).
    func paired(_ server: Server) throws -> (a: CoreHost, b: CoreHost, bKeys: MemoryKeyStore, bo: SignedIn) {
        let alice = try signIn(server)
        let bo = try signIn(server)
        let bKeys = MemoryKeyStore()
        let a = try host(server, session: alice)
        let b = try host(server, session: bo, keys: bKeys)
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
        // Quiet hours would make the pushes passive; these tests want them plain.
        XCTAssertEqual(try call(server, "PATCH", "/account", ["quietHours": NSNull()], token: bo.token).0, 200)
        return (a, b, bKeys, bo)
    }

    func extensionHost(_ server: Server, of b: CoreHost, keys: MemoryKeyStore, token: String, apiBase: URL? = nil) throws -> CoreHost {
        let config = CoreHostConfig(apiBase: apiBase ?? URL(string: "http://127.0.0.1:\(server.port)/api")!, storeDirectory: b.storeDirectory,
                                    keychainService: "love.ilov3u.core.test", keyStore: keys, mayCreateStore: false)
        let x = try CoreHost(config: config)
        x.token = token
        return x
    }

    /// The pushes the fake gateway took for `deviceId` since `from`, as APNs would deliver them.
    func pushes(_ server: Server, to deviceId: String, from: Int = 0) throws -> [Data] {
        let done = DispatchSemaphore(value: 0)
        var data = Data()
        URLSession.shared.dataTask(with: URL(string: "http://127.0.0.1:\(server.port)/__test/pushes")!) { d, _, _ in
            data = d ?? Data()
            done.signal()
        }.resume()
        done.wait()
        let all = (try JSONSerialization.jsonObject(with: data) as? [String: Any])?["pushes"] as? [[String: Any]] ?? []
        return try all.dropFirst(from).filter { $0["deviceId"] as? String == deviceId }.map { try JSONSerialization.data(withJSONObject: $0["payload"] ?? [:]) }
    }

    func pushesRaw(_ server: Server) throws -> [[String: Any]] {
        let done = DispatchSemaphore(value: 0)
        var data = Data()
        URLSession.shared.dataTask(with: URL(string: "http://127.0.0.1:\(server.port)/__test/pushes")!) { d, _, _ in
            data = d ?? Data()
            done.signal()
        }.resume()
        done.wait()
        return (try JSONSerialization.jsonObject(with: data) as? [String: Any])?["pushes"] as? [[String: Any]] ?? []
    }

    private func report(_ name: String, _ r: CoreHost.PushHandled) {
        // One line per push for the handoff's timings: no content, only how it went.
        print(String(format: "PUSH-METRICS %@ seconds=%.3f rounds=%d peakMB=%.1f opened=%@ failure=%@", name, r.seconds, r.rounds,
                     Double(r.peakMemory) / 1_048_576, String(r.outcome?.opened ?? false), r.failure ?? "-"))
    }

    func testAContentPushOpensInTheExtensionWithinItsBudget() throws {
        let server = try server()
        let (a, b, bKeys, bo) = try paired(server)
        let x = try extensionHost(server, of: b, keys: bKeys, token: bo.token)
        try x.core.setPartnerName(name: "Sam")

        // A chat message: the push carries its key message and the sealed item; no fetch.
        var before = try pushesRaw(server).count
        let words = "meet me by the lighthouse at nine"
        let id = try a.core.send(kind: "chat", json: "{\"type\":\"text\",\"text\":\"\(words)\"}", media: nil, visibleAt: nil, viewOnce: false)
        try a.drive()
        var payload = try XCTUnwrap(try pushes(server, to: bo.deviceId, from: before).last)
        XCTAssertFalse(String(decoding: payload, as: UTF8.self).contains("lighthouse"), "no words in the push")
        var r = x.handlePush(payload)
        report("chat", r)
        XCTAssertNil(r.failure)
        XCTAssertEqual(r.rounds, 0)
        XCTAssertLessThan(r.seconds, 20)
        XCTAssertEqual(r.outcome?.opened, true)
        XCTAssertEqual(r.outcome?.title, "Sam")
        XCTAssertEqual(r.outcome?.body, words)
        XCTAssertEqual(r.outcome?.category, "CHAT")
        XCTAssertGreaterThan(r.peakMemory, 0)
        // Saved: the app's own host finds it open, and the widget snapshot has it.
        XCTAssertEqual(try b.core.openItem(id: id)?.state, "open")
        XCTAssertEqual(try b.core.notified().last?.itemId, id)

        // A letter too big to ride along: one fetch of the item.
        before = try pushesRaw(server).count
        let long = String(repeating: "x", count: 5000)
        let letter = try a.core.send(kind: "letter", json: "{\"text\":\"\(long)\"}", media: nil, visibleAt: nil, viewOnce: false)
        try a.drive()
        payload = try XCTUnwrap(try pushes(server, to: bo.deviceId, from: before).last)
        r = x.handlePush(payload)
        report("letter", r)
        XCTAssertEqual(r.rounds, 1)
        XCTAssertEqual(r.outcome?.opened, true)
        XCTAssertEqual(r.outcome?.category, "LETTER")
        XCTAssertEqual(r.outcome?.picture, "envelope")
        XCTAssertEqual(try b.core.openItem(id: letter)?.state, "open")

        // A signal whose push lost its messages (only the ids): the inbox, then the item.
        before = try pushesRaw(server).count
        let hug = try a.core.send(kind: "signal", json: #"{"signal":"hug"}"#, media: nil, visibleAt: nil, viewOnce: false)
        try a.drive()
        var full = try XCTUnwrap(try JSONSerialization.jsonObject(with: try XCTUnwrap(try pushes(server, to: bo.deviceId, from: before).last)) as? [String: Any])
        var ids = try XCTUnwrap(full["ilov3u"] as? [String: Any])
        ids["messages"] = nil
        ids["sealed"] = nil
        full["ilov3u"] = ids
        r = x.handlePush(try JSONSerialization.data(withJSONObject: full))
        report("signal-ids-only", r)
        XCTAssertGreaterThanOrEqual(r.rounds, 1)
        XCTAssertLessThanOrEqual(r.rounds, 2)
        XCTAssertEqual(r.outcome?.opened, true)
        XCTAssertEqual(r.outcome?.itemId, hug)
        XCTAssertEqual(r.outcome?.title, "Sam sent you a big hug 🫂")
        XCTAssertEqual(r.outcome?.sound, "SignalsWidget-hug.caf")
        let snapshot = try XCTUnwrap(try JSONSerialization.jsonObject(with: Data(try x.core.widgetSnapshot().utf8)) as? [String: Any])
        XCTAssertEqual((snapshot["fromPartner"] as? [String: Any])?["signal"] as? String, "hug")

        // Locked notifications (decision 5): the neutral words, whatever it was.
        try x.core.setLockedNotifications(locked: true)
        before = try pushesRaw(server).count
        _ = try a.core.send(kind: "chat", json: #"{"type":"text","text":"psst"}"#, media: nil, visibleAt: nil, viewOnce: false)
        try a.drive()
        r = x.handlePush(try XCTUnwrap(try pushes(server, to: bo.deviceId, from: before).last))
        XCTAssertEqual(r.outcome?.locked, true)
        XCTAssertEqual(r.outcome?.body, Self.fallback)
        XCTAssertNil(r.outcome?.title)
    }

    /// The app holds the store's lock: the extension waits at most 5 s, then keeps the fallback.
    func testABusyStoreKeepsTheFallback() throws {
        let server = try server()
        let (a, b, bKeys, bo) = try paired(server)
        let x = try extensionHost(server, of: b, keys: bKeys, token: bo.token)
        let before = try pushesRaw(server).count
        _ = try a.core.send(kind: "chat", json: #"{"type":"text","text":"hi"}"#, media: nil, visibleAt: nil, viewOnce: false)
        try a.drive()
        let payload = try XCTUnwrap(try pushes(server, to: bo.deviceId, from: before).last)
        // Another process's lock: a separate open file description on the store's lock file.
        let fd = open(b.storeDirectory.appendingPathComponent("core.lock").path, O_RDWR | O_CREAT, 0o600)
        XCTAssertGreaterThanOrEqual(fd, 0)
        XCTAssertEqual(flock(fd, LOCK_EX), 0)
        let r = x.handlePush(payload)
        flock(fd, LOCK_UN)
        close(fd)
        report("busy", r)
        XCTAssertNil(r.outcome)
        XCTAssertEqual(r.failure, "busy")
        XCTAssertGreaterThanOrEqual(r.seconds, 4.5)
        XCTAssertLessThan(r.seconds, 8)
        // Once the lock is free, the same push opens.
        XCTAssertEqual(x.handlePush(payload).outcome?.opened, true)
    }

    /// No store key for the extension: it never makes a new store (that would wipe the app's), and
    /// keeps the fallback. And a push whose item key never came, with no network, keeps it too.
    func testAMissingKeyOrNoNetworkKeepsTheFallback() throws {
        let server = try server()
        let (a, b, bKeys, bo) = try paired(server)
        let files = try FileManager.default.contentsOfDirectory(atPath: b.storeDirectory.path).sorted()
        XCTAssertThrowsError(try extensionHost(server, of: b, keys: MemoryKeyStore(), token: bo.token)) { error in
            XCTAssertEqual(error as? CoreHostError, .noStore)
        }
        XCTAssertEqual(try FileManager.default.contentsOfDirectory(atPath: b.storeDirectory.path).sorted(), files, "nothing wiped")
        XCTAssertNoThrow(try b.core.status())

        // No network (a closed port): an ids-only push for an item whose key isn't here.
        let offline = try extensionHost(server, of: b, keys: bKeys, token: bo.token, apiBase: URL(string: "http://127.0.0.1:9/api")!)
        let before = try pushesRaw(server).count
        _ = try a.core.send(kind: "chat", json: #"{"type":"text","text":"are you there"}"#, media: nil, visibleAt: nil, viewOnce: false)
        try a.drive()
        var full = try XCTUnwrap(try JSONSerialization.jsonObject(with: try XCTUnwrap(try pushes(server, to: bo.deviceId, from: before).last)) as? [String: Any])
        var ids = try XCTUnwrap(full["ilov3u"] as? [String: Any])
        ids["messages"] = nil
        ids["sealed"] = nil
        full["ilov3u"] = ids
        let r = offline.handlePush(try JSONSerialization.data(withJSONObject: full), budget: 6)
        report("no-network", r)
        XCTAssertEqual(r.outcome?.opened, false)
        XCTAssertEqual(r.outcome?.body, Self.fallback)
        XCTAssertNil(r.outcome?.title)
        XCTAssertEqual(r.rounds, 1, "no second try without a network")
        XCTAssertEqual(r.failure, "network")
        XCTAssertLessThan(r.seconds, 6)
        // A push from another space, or one that isn't ours at all: the fallback, no fetch.
        let stray = Data(#"{"aps":{"alert":{"body":"something new ♡"},"mutable-content":1},"ilov3u":{"v":1,"space":"00000000-0000-4000-8000-000000000000","item":"00000000-0000-4000-8000-000000000001","version":1}}"#.utf8)
        let s = offline.handlePush(stray)
        XCTAssertEqual(s.outcome?.opened, false)
        XCTAssertEqual(s.outcome?.body, Self.fallback)
        XCTAssertEqual(s.rounds, 0)
        // The app catches up when it opens.
        try b.sync()
        XCTAssertEqual(try b.core.status().warnings, [])
    }

    /// A widget's signal from an extension host: only its own item's requests go.
    func testAWidgetSendGoesFromTheExtension() throws {
        let server = try server()
        let (a, b, bKeys, bo) = try paired(server)
        let x = try extensionHost(server, of: b, keys: bKeys, token: bo.token)
        let started = Date()
        let id = try x.sendFromExtension(kind: "signal", json: #"{"signal":"kiss"}"#)
        print(String(format: "PUSH-METRICS widget-send seconds=%.3f peakMB=%.1f", Date().timeIntervalSince(started), Double(CoreHost.peakMemory()) / 1_048_576))
        try a.sync()
        XCTAssertEqual(try a.core.openItem(id: id)?.kind, "signal")
    }
}
