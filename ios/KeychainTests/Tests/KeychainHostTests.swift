import Foundation
import Security
import XCTest
@testable import Ilov3uKit

/// CoreHost and the app's Keychain items against the real Keychain (ENCRYPTION.md §4 and §6,
/// ACCOUNTS.md §2), in a test bundle hosted by an app with the real app's App Group
/// (ios/KeychainTests, run by `npm run test:keychain-ios`). With ILOV3U_CORE_SERVER (the line
/// scripts/core-test-server.mjs prints) the recovery code is made the real way, through the server.
///
/// - access groups: the shared group works; a group the app isn't entitled to is refused;
/// - app-only versus shared: the account keys and the session sit in the app's own group, the store
///   key and the extension key in the shared one, and the shared group holds nothing else;
/// - this device only: every item but the recovery code;
/// - the recovery code is the only synced item.
final class KeychainHostTests: XCTestCase {
    private let shared = AppKeychain.sharedGroup
    private var dirs: [URL] = []

    override func setUp() {
        super.setUp()
        wipeKeychain()
        CoreHost.eraseStore(config: .app(apiBase: URL(string: "https://ilov3u.love/api")!))
    }

    override func tearDown() {
        wipeKeychain()
        CoreHost.eraseStore(config: .app(apiBase: URL(string: "https://ilov3u.love/api")!))
        for dir in dirs { try? FileManager.default.removeItem(at: dir) }
        super.tearDown()
    }

    /// Every generic password this app can reach, synced or not.
    private func wipeKeychain() {
        SecItemDelete([kSecClass as String: kSecClassGenericPassword, kSecAttrSynchronizable as String: kSecAttrSynchronizableAny] as CFDictionary)
    }

    /// Each generic password's attributes, in every group this app may read (nil: all of them).
    private func items(group: String? = nil) -> [[String: Any]] {
        var q: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrSynchronizable as String: kSecAttrSynchronizableAny,
            kSecMatchLimit as String: kSecMatchLimitAll,
            kSecReturnAttributes as String: true,
        ]
        if let group { q[kSecAttrAccessGroup as String] = group }
        var out: AnyObject?
        let status = SecItemCopyMatching(q as CFDictionary, &out)
        if status == errSecItemNotFound { return [] }
        XCTAssertEqual(status, errSecSuccess)
        return out as? [[String: Any]] ?? []
    }

    private func attributes(_ item: CoreKeyItem) throws -> [String: Any] {
        var q = item.query
        q[kSecReturnAttributes as String] = true
        q[kSecMatchLimit as String] = kSecMatchLimitOne
        var out: AnyObject?
        let status = SecItemCopyMatching(q as CFDictionary, &out)
        XCTAssertEqual(status, errSecSuccess, "\(item.service)/\(item.account)")
        return try XCTUnwrap(out as? [String: Any])
    }

    private func group(_ attrs: [String: Any]) -> String? { attrs[kSecAttrAccessGroup as String] as? String }
    private func accessible(_ attrs: [String: Any]) -> String? { attrs[kSecAttrAccessible as String] as? String }
    private func synced(_ attrs: [String: Any]) -> Bool { (attrs[kSecAttrSynchronizable as String] as? NSNumber)?.boolValue ?? false }

    /// The app's own host: the App Group's container and the shared Keychain group, as in the app.
    private func appHost(apiBase: URL = URL(string: "https://ilov3u.love/api")!) throws -> CoreHost {
        try CoreHost(config: .app(apiBase: apiBase))
    }

    // MARK: access groups

    func testAccessGroups() throws {
        let keys = SystemKeychain()
        // The App Group is a Keychain group the app may use.
        let inShared = CoreKeyItem(service: "love.ilov3u.test", account: "shared", group: shared)
        XCTAssertNoThrow(try keys.write(Data("x".utf8), to: inShared))
        XCTAssertEqual(try keys.read(inShared), Data("x".utf8))
        // A group the app isn't entitled to is refused outright.
        let elsewhere = CoreKeyItem(service: "love.ilov3u.test", account: "elsewhere", group: "group.love.ilov3u.someone-else")
        XCTAssertThrowsError(try keys.write(Data("x".utf8), to: elsewhere)) { error in
            XCTAssertEqual(error as? CoreHostError, .keychain(errSecMissingEntitlement))
        }
        // The App Group's container is there for the store.
        XCTAssertNotNil(FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: shared))
    }

    // MARK: app-only versus shared, this device only

    func testAppOnlyAndSharedItems() throws {
        let host = try appHost()
        let accountId = UUID().uuidString.lowercased()
        try host.saveAccountKeys(AccountKeys(accountSeed: Data(repeating: 1, count: 32), backupKey: Data(repeating: 2, count: 32)), for: accountId)
        try SessionVault().write(["accessToken": "a", "refreshToken": "r", "deviceId": "d", "userId": accountId])
        try SystemKeychain().write(Data("ilu_test".utf8), to: AppKeychain.extensionKeyItem())

        let storeKey = try attributes(CoreHost.storeKeyItem(host.config))
        let account = try attributes(host.accountKeyItem(accountId))
        let session = try attributes(AppKeychain.sessionItem())
        let extensionKey = try attributes(AppKeychain.extensionKeyItem())

        // Shared: the store key (the extensions open the store) and the extension key.
        XCTAssertEqual(group(storeKey), shared)
        XCTAssertEqual(group(extensionKey), shared)
        // App-only: the account keys and the session, in the app's own default group.
        let own = try XCTUnwrap(group(account))
        XCTAssertNotEqual(own, shared)
        XCTAssertEqual(group(session), own)
        // What an extension could reach (the shared group) is exactly those two.
        let reachable = Set(items(group: shared).compactMap { $0[kSecAttrService as String] as? String })
        XCTAssertEqual(reachable, [host.config.keychainService, AppKeychain.extensionService])
        XCTAssertEqual(AppKeychain.extensionKey(), "ilu_test")

        // This device only, readable after the first unlock: none of them leaves this phone.
        for attrs in [storeKey, account, session, extensionKey] {
            XCTAssertEqual(accessible(attrs), kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly as String)
            XCTAssertFalse(synced(attrs))
        }

        // The store's folder stays out of backups (the Simulator has no file protection classes;
        // CoreHostTests checks the protection attributes CoreHost asks for).
        let excluded = try host.storeDirectory.resourceValues(forKeys: [.isExcludedFromBackupKey]).isExcludedFromBackup
        XCTAssertEqual(excluded, true)
        #if !targetEnvironment(simulator)
        XCTAssertTrue(host.storeIsProtected())
        #endif

        // Signing out: the session and the extension key go, and the store with its key; the
        // account keys stay for this person's next sign-in on this phone.
        SessionVault().clear()
        SystemKeychain().remove(AppKeychain.extensionKeyItem())
        XCTAssertNil(try SessionVault().read())
        XCTAssertNil(AppKeychain.extensionKey())
        let config = host.config
        CoreHost.eraseStore(config: config)
        XCTAssertFalse(FileManager.default.fileExists(atPath: host.storeDirectory.path))
        XCTAssertNil(try SystemKeychain().read(CoreHost.storeKeyItem(config)))
        XCTAssertTrue(CoreHost.hasAccountKeys(config: config, accountId: accountId))
        // Deleting the account takes its keys too.
        CoreHost.eraseStore(config: config, accountId: accountId)
        XCTAssertFalse(CoreHost.hasAccountKeys(config: config, accountId: accountId))
        XCTAssertTrue(items().isEmpty, "nothing of this account is left in the Keychain")
    }

    // MARK: the recovery code, the only synced item

    func testRecoveryCodeIsTheOnlySyncedItem() throws {
        let accountId: String
        let host: CoreHost
        if let line = ProcessInfo.processInfo.environment["ILOV3U_CORE_SERVER"], !line.isEmpty,
           let port = (try? JSONSerialization.jsonObject(with: Data(line.utf8)) as? [String: Any])?["port"] as? Int {
            // The real way: a new account signs in, its keys are made, the vault is sealed.
            let base = URL(string: "http://127.0.0.1:\(port)/api")!
            let session = try devSignIn(base)
            accountId = session.userId
            host = try appHost(apiBase: base)
            host.token = session.token
            try host.start(accountId: accountId, deviceId: session.deviceId)
            let code = try host.setUpRecovery(keepMyself: false)
            XCTAssertEqual(try host.syncedRecoveryCode(accountId: accountId), code)
        } else {
            // No server: the same items, written directly.
            accountId = UUID().uuidString.lowercased()
            host = try appHost()
            try host.saveAccountKeys(AccountKeys(accountSeed: Data(repeating: 3, count: 32), backupKey: Data(repeating: 4, count: 32)), for: accountId)
            try host.config.keyStore.write(Data("RECOVERY-CODE".utf8), to: host.recoveryItem(accountId))
        }
        try SessionVault().write(["accessToken": "a"])
        try SystemKeychain().write(Data("ilu_test".utf8), to: AppKeychain.extensionKeyItem())

        let all = items()
        XCTAssertGreaterThanOrEqual(all.count, 5)
        let syncedServices = all.filter(synced).compactMap { $0[kSecAttrService as String] as? String }
        XCTAssertEqual(syncedServices, [host.config.keychainService + ".recovery"])
        // A synced item can't be "this device only"; every other one is.
        for attrs in all {
            if synced(attrs) {
                XCTAssertEqual(accessible(attrs), kSecAttrAccessibleAfterFirstUnlock as String)
                XCTAssertNotEqual(group(attrs), shared, "the recovery code isn't for the extensions")
            } else {
                XCTAssertEqual(accessible(attrs), kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly as String)
            }
        }
        // Keeping it oneself removes the synced copy.
        if ProcessInfo.processInfo.environment["ILOV3U_CORE_SERVER"]?.isEmpty == false {
            _ = try host.setUpRecovery(keepMyself: true)
            XCTAssertNil(try host.syncedRecoveryCode(accountId: accountId))
            XCTAssertTrue(items().filter(synced).isEmpty)
        }
        host.forgetKeys(accountId: accountId)
    }

    private struct DevSession {
        let userId: String
        let deviceId: String
        let token: String
    }

    private func devSignIn(_ base: URL) throws -> DevSession {
        var request = URLRequest(url: base.appendingPathComponent("auth/dev/sign-in"))
        request.httpMethod = "POST"
        request.setValue("1", forHTTPHeaderField: "x-ilov3u")
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = try JSONSerialization.data(withJSONObject: ["device": ["platform": "ios", "label": "simulator"]])
        let done = DispatchSemaphore(value: 0)
        var json: [String: Any] = [:]
        URLSession.shared.dataTask(with: request) { data, _, _ in
            json = data.flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: Any] } ?? [:]
            done.signal()
        }.resume()
        done.wait()
        return DevSession(userId: try XCTUnwrap(json["userId"] as? String), deviceId: try XCTUnwrap(json["deviceId"] as? String), token: try XCTUnwrap(json["accessToken"] as? String))
    }
}
