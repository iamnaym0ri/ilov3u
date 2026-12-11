import Foundation
import XCTest
@testable import Ilov3uKit

/// CoreHost (what CorePlugin wraps) against the real server on PGlite: `node
/// scripts/core-test-server.mjs` prints one JSON line; pass it as ILOV3U_CORE_SERVER (through
/// xcodebuild, TEST_RUNNER_ILOV3U_CORE_SERVER). Without it the round trip skips. See docs/phase-3.md.
///
/// The keys go to memory here: a package's test bundle runs without a host app, and on the
/// simulator that has no Keychain entitlement (-34018). The Keychain items' attributes are checked
/// on their own below; the app uses SystemKeychain.
final class MemoryKeyStore: CoreKeyStore {
    private(set) var items: [CoreKeyItem: Data] = [:]
    func read(_ item: CoreKeyItem) throws -> Data? { items[item] }
    func write(_ data: Data, to item: CoreKeyItem) throws { items[item] = data }
    func remove(_ item: CoreKeyItem) { items[item] = nil }
}

final class CoreHostTests: XCTestCase {
    struct Server: Decodable {
        let port: Int
    }

    /// A session from the development sign-in (404 in production): a new account, or another
    /// device of `account`.
    struct SignedIn {
        let userId: String
        let deviceId: String
        let token: String
    }

    var dirs: [URL] = []

    override func tearDown() {
        for dir in dirs { try? FileManager.default.removeItem(at: dir) }
        super.tearDown()
    }

    func server() throws -> Server {
        guard let line = ProcessInfo.processInfo.environment["ILOV3U_CORE_SERVER"], !line.isEmpty else {
            throw XCTSkip("no local server: run scripts/core-test-server.mjs and pass its line as ILOV3U_CORE_SERVER")
        }
        return try JSONDecoder().decode(Server.self, from: Data(line.utf8))
    }

    /// One JSON request, synchronously, as `token` (none for the sign-in).
    func call(_ server: Server, _ method: String, _ path: String, _ body: [String: Any]? = nil, token: String? = nil) throws -> (Int, [String: Any]) {
        var request = URLRequest(url: URL(string: "http://127.0.0.1:\(server.port)/api\(path)")!)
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

    func signIn(_ server: Server, account: String? = nil) throws -> SignedIn {
        var body: [String: Any] = ["device": ["platform": "ios", "label": "simulator"]]
        if let account { body["userId"] = account }
        var (status, answer) = try call(server, "POST", "/auth/dev/sign-in", body)
        if status == 429 {
            // Ten sign-ins a minute from one address: the test server's limits start again.
            var reset = URLRequest(url: URL(string: "http://127.0.0.1:\(server.port)/__test/reset-limits")!)
            reset.httpMethod = "POST"
            let done = DispatchSemaphore(value: 0)
            URLSession.shared.dataTask(with: reset) { _, _, _ in done.signal() }.resume()
            done.wait()
            (status, answer) = try call(server, "POST", "/auth/dev/sign-in", body)
        }
        XCTAssertTrue(status == 200 || status == 201, "sign-in answered \(status)")
        return SignedIn(userId: try XCTUnwrap(answer["userId"] as? String), deviceId: try XCTUnwrap(answer["deviceId"] as? String), token: try XCTUnwrap(answer["accessToken"] as? String))
    }

    func host(_ server: Server, session: SignedIn, keys: MemoryKeyStore = MemoryKeyStore()) throws -> CoreHost {
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent("ilov3u-core-\(UUID().uuidString)", isDirectory: true)
        dirs.append(dir)
        let config = CoreHostConfig(
            apiBase: URL(string: "http://127.0.0.1:\(server.port)/api")!,
            storeDirectory: dir,
            keychainService: "love.ilov3u.core.test",
            keyStore: keys
        )
        let host = try CoreHost(config: config)
        host.token = session.token
        return host
    }

    func testARoundTripThroughTheHostSendsAnItemAndOpensIt() throws {
        let server = try server()
        let aKeys = MemoryKeyStore()
        let alice = try signIn(server)
        let bo = try signIn(server)
        let a = try host(server, session: alice, keys: aKeys)
        let b = try host(server, session: bo)

        // Sign-up: the keys are made and kept in the Keychain, the device registered under the
        // sign-in's device id.
        let sa = try a.start(accountId: alice.userId, deviceId: alice.deviceId)
        let sb = try b.start(accountId: bo.userId, deviceId: bo.deviceId)
        XCTAssertEqual(sa.deviceId, alice.deviceId)
        XCTAssertEqual(sb.deviceId, bo.deviceId)
        XCTAssertNotNil(try a.accountKeys(for: alice.userId), "the account keys are kept")
        XCTAssertEqual(Set(aKeys.items.keys.map(\.account)), ["store-key", alice.userId])
        XCTAssertTrue(a.storeIsProtected() || !Self.reportsProtection(a.storeDirectory), "the store is protected and kept out of backups")
        XCTAssertEqual(try a.storeDirectory.resourceValues(forKeys: [.isExcludedFromBackupKey]).isExcludedFromBackup, true)

        // Pairing through /invites: only the link goes from a to b.
        let card = Data(#"{"name":"a"}"#.utf8)
        let invite = try a.core.invite(card: card)
        XCTAssertEqual(try call(server, "POST", "/invites", ["id": invite.inviteId, "card": invite.card.base64EncodedString(), "offer": invite.offer.base64EncodedString()], token: alice.token).0, 201)
        let inviteId = try inviteIdOf(link: invite.link)
        XCTAssertEqual(inviteId, invite.inviteId)
        let (found, opened) = try call(server, "GET", "/invites/\(inviteId)", token: bo.token)
        XCTAssertEqual(found, 200)
        XCTAssertEqual(try openInviteCard(link: invite.link, sealed: try XCTUnwrap(Data(base64Encoded: opened["card"] as? String ?? ""))), card)
        let reply = try b.core.acceptInvite(link: invite.link, offer: try XCTUnwrap(Data(base64Encoded: opened["offer"] as? String ?? "")))
        try b.drive()
        XCTAssertEqual(try call(server, "POST", "/invites/\(inviteId)/accept", ["reply": reply.base64EncodedString()], token: bo.token).0, 200)
        let pairing = try XCTUnwrap(try call(server, "GET", "/space", token: alice.token).1["pairing"] as? [String: Any])
        try a.core.finishPairing(reply: try XCTUnwrap(Data(base64Encoded: pairing["reply"] as? String ?? "")))
        try a.drive()
        try b.sync()
        XCTAssertEqual(try a.core.status().epoch, 1)
        XCTAssertEqual(try b.core.status().epoch, 1)
        XCTAssertTrue(try b.core.status().joined)
        XCTAssertEqual(try a.core.safetyCode(), try b.core.safetyCode())

        // Send from a, open on b.
        let id = try a.core.send(kind: "note", json: #"{"text":"hello from the simulator"}"#, media: nil, visibleAt: nil, viewOnce: false)
        try a.drive()
        try b.sync()
        let item = try XCTUnwrap(try b.core.openItem(id: id))
        XCTAssertEqual(item.state, "open")
        XCTAssertFalse(item.mine)
        XCTAssertEqual(item.kind, "note")
        let body = try XCTUnwrap(item.body)
        XCTAssertEqual((try JSONSerialization.jsonObject(with: Data(body.utf8)) as? [String: Any])?["text"] as? String, "hello from the simulator")

        // A bigger one goes by the server and is fetched when b syncs.
        let long = String(repeating: "x", count: 5000)
        let big = try a.core.send(kind: "letter", json: "{\"text\":\"\(long)\"}", media: nil, visibleAt: nil, viewOnce: false)
        try a.drive()
        try b.sync()
        XCTAssertEqual(try b.core.openItem(id: big)?.state, "open")
        let warnings = try b.core.status().warnings
        XCTAssertTrue(warnings.isEmpty, "\(warnings)")

        // The items, by kind, newest last, as the plugin's `items({ kinds, since, limit })` asks
        // (phase 4c): only the kinds asked for are read.
        XCTAssertEqual(Set(try b.core.items().map(\.id)), [id, big])
        XCTAssertEqual(try b.core.itemsWhere(kinds: ["note"], since: nil, limit: nil, before: nil).map(\.id), [id])
        XCTAssertEqual(try b.core.itemsWhere(kinds: ["letter"], since: nil, limit: nil, before: nil).map(\.id), [big])
        XCTAssertEqual(try b.core.itemsWhere(kinds: ["note", "letter"], since: nil, limit: 1, before: nil).map(\.id), [big])
        XCTAssertEqual(try b.core.itemsWhere(kinds: ["meeting"], since: nil, limit: nil, before: nil).count, 0)
        XCTAssertEqual(try a.core.itemsWhere(kinds: ["letter"], since: nil, limit: nil, before: nil).map(\.id), [big], "the writer's own too")

        // Leaving: the space closes for both; what b opened stays.
        try a.leave(block: false)
        XCTAssertTrue(try a.core.status().closed)
        try b.sync()
        XCTAssertTrue(try b.core.status().closed)
        XCTAssertFalse(try b.core.status().joined)
        XCTAssertEqual(try b.core.openItem(id: id)?.state, "open")

        // Signing a out: the engine forgets its device; the keys go with "forget this phone".
        try a.signOut()
        XCTAssertNil(try a.core.status().deviceId)
        a.forgetKeys(accountId: alice.userId)
        XCTAssertTrue(aKeys.items.isEmpty)
    }

    func testTheStoreKeyIsMadeOnceAndAWrongOneIsRefused() throws {
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent("ilov3u-core-\(UUID().uuidString)", isDirectory: true)
        dirs.append(dir)
        let keys = MemoryKeyStore()
        let config = CoreHostConfig(apiBase: URL(string: "http://127.0.0.1:9/api")!, storeDirectory: dir, keyStore: keys)
        do {
            let first = try CoreHost(config: config)
            XCTAssertNoThrow(try first.core.status())
        }
        let item = CoreHost.storeKeyItem(config)
        let key = try XCTUnwrap(try keys.read(item))
        XCTAssertEqual(key.count, 32)
        XCTAssertEqual(try CoreHost.storeKey(in: keys, item: item), key, "made once, then read back")
        XCTAssertNoThrow(try CoreHost(config: config).core.status(), "the same key opens the store again")
        XCTAssertEqual(try dir.resourceValues(forKeys: [.isExcludedFromBackupKey]).isExcludedFromBackup, true)
        // Another key doesn't open the store.
        XCTAssertThrowsError(try Core.open(dir: dir.path, storeKey: Data(repeating: 7, count: 32))) { error in
            XCTAssertEqual(error as? CoreError, .WrongKey)
        }
    }

    /// A store left behind without its key (the Keychain reset, the folder kept) can't be opened:
    /// the host starts an empty one instead of failing every start with WrongKey.
    func testAStoreWhoseKeyIsGoneStartsAgainEmpty() throws {
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent("ilov3u-core-\(UUID().uuidString)", isDirectory: true)
        dirs.append(dir)
        let keys = MemoryKeyStore()
        let config = CoreHostConfig(apiBase: URL(string: "http://127.0.0.1:9/api")!, storeDirectory: dir, keyStore: keys)
        let item = CoreHost.storeKeyItem(config)
        do {
            _ = try CoreHost(config: config)
        }
        let old = try XCTUnwrap(try keys.read(item))
        keys.remove(item)
        XCTAssertNoThrow(try CoreHost(config: config).core.status(), "an empty store, not WrongKey")
        let new = try XCTUnwrap(try keys.read(item))
        XCTAssertNotEqual(new, old, "a new store key")
        XCTAssertNoThrow(try CoreHost(config: config).core.status(), "and the new key opens it again")
    }

    /// §6: the store key in the group the extensions share, the account keys app-only, both "after
    /// first unlock, this device only"; only the recovery code syncs.
    func testTheKeychainItemsAreThisDeviceOnlyAndInTheRightGroups() throws {
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent("ilov3u-core-\(UUID().uuidString)", isDirectory: true)
        dirs.append(dir)
        var config = CoreHostConfig.app(apiBase: URL(string: "https://ilov3u.love/api")!)
        config.keyStore = MemoryKeyStore()
        config.appGroup = nil
        config.storeDirectory = dir
        let host = try CoreHost(config: config)
        let accessible = kSecAttrAccessible as String, group = kSecAttrAccessGroup as String, synced = kSecAttrSynchronizable as String
        let store = CoreHost.storeKeyItem(config).attributes
        XCTAssertEqual(store[group] as? String, "group.love.ilov3u.app")
        XCTAssertEqual(store[accessible] as? String, kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly as String)
        XCTAssertEqual(store[synced] as? Bool, false)
        let account = host.accountKeyItem("someone").attributes
        XCTAssertNil(account[group], "no access group: the app's own")
        XCTAssertEqual(account[accessible] as? String, kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly as String)
        XCTAssertEqual(account[synced] as? Bool, false)
        let recovery = host.recoveryItem("someone").attributes
        XCTAssertNil(recovery[group])
        XCTAssertEqual(recovery[synced] as? Bool, true)
        XCTAssertEqual(recovery[accessible] as? String, kSecAttrAccessibleAfterFirstUnlock as String)
    }

    /// The simulator's file system may not report data-protection classes; a device does.
    private static func reportsProtection(_ dir: URL) -> Bool {
        (try? FileManager.default.attributesOfItem(atPath: dir.path)[.protectionKey]) != nil
    }
}

/// Counts the requests a URLSession sends, and answers each with a 503 (the core keeps those for the
/// next sync).
final class CountingProtocol: URLProtocol {
    private static let lock = NSLock()
    private static var seen: [String] = []
    static var paths: [String] { lock.lock(); defer { lock.unlock() }; return seen }
    static func reset() { lock.lock(); seen = []; lock.unlock() }

    override class func canInit(with request: URLRequest) -> Bool { true }
    override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }
    override func startLoading() {
        CountingProtocol.lock.lock()
        CountingProtocol.seen.append(request.url?.path ?? "")
        CountingProtocol.lock.unlock()
        let response = HTTPURLResponse(url: request.url!, statusCode: 503, httpVersion: "HTTP/1.1", headerFields: nil)!
        client?.urlProtocol(self, didReceive: response, cacheStoragePolicy: .notAllowed)
        client?.urlProtocol(self, didLoad: Data())
        client?.urlProtocolDidFinishLoading(self)
    }
    override func stopLoading() {}
}

final class CoreHostSessionTests: XCTestCase {
    var dir: URL?

    override func tearDown() {
        if let dir { try? FileManager.default.removeItem(at: dir) }
        super.tearDown()
    }

    /// Phase 6a: on a cold start the page asked for a sync before it handed over its token and API
    /// root. The core's requests went out anyway, with no token, to the built-in root, and held the
    /// core's queue until each timed out (80 s in the two-Simulator run). Nothing goes before the
    /// token now; the first drive with one sends what waited.
    func testNothingGoesOutBeforeTheSessionsTokenIsSet() throws {
        CountingProtocol.reset()
        let configuration = URLSessionConfiguration.ephemeral
        configuration.protocolClasses = [CountingProtocol.self]
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent("ilov3u-core-\(UUID().uuidString)", isDirectory: true)
        self.dir = dir
        let config = CoreHostConfig(apiBase: URL(string: "https://core-host.test/api")!, storeDirectory: dir, keychainService: "love.ilov3u.core.test", keyStore: MemoryKeyStore())
        let host = try CoreHost(config: config, session: URLSession(configuration: configuration))

        _ = try host.start(accountId: UUID().uuidString.lowercased(), deviceId: UUID().uuidString.lowercased(), mayCreate: true)
        try host.sync()
        XCTAssertEqual(CountingProtocol.paths, [], "no request before the token")

        host.token = "a-session"
        try host.sync()
        let sent = CountingProtocol.paths
        XCTAssertFalse(sent.isEmpty, "the first drive with a token sends what waited")
        XCTAssertTrue(sent.allSatisfy { $0.hasPrefix("/api/") }, "\(sent)")
    }
}
