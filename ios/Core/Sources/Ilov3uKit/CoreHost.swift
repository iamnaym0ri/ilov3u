// The host side of the Rust core (ENCRYPTION.md §6, §10): where its keys and its store live, and
// the HTTP it asks for. CorePlugin (the app's Capacitor plugin) is a thin layer over this; the
// notification extension (`handlePush`) and the widgets (`sendFromExtension`, the snapshot) use it
// too, through `CoreHostConfig.appExtension`.
//
// - Keys (Keychain, all "this device only"): the store key in the group the app and its extensions
//   share; the account and backup keys in the app's own group (no access group named, so the
//   app's default, which no extension can read). The recovery code is a synced iCloud Keychain
//   item (§4), unless the person keeps it themselves.
// - The store: a folder in the App Group container, protected "until first user authentication"
//   and excluded from iCloud/Finder backups, so a restored phone brings nothing readable.
// - HTTP: the core is sans-I/O. `drive()` takes its requests in order, sends each with the session
//   token and this device's id, and hands the answer back, until nothing is left. Every call here
//   is synchronous; callers run it off the main thread (CorePlugin has its own queue).
// - Nothing here hands a key to JavaScript: CorePlugin returns content, codes and statuses only.
import Foundation
import Security

public struct CoreHostConfig {
    /// The API root, e.g. https://ilov3u.love/api.
    public var apiBase: URL
    /// The App Group whose container holds the store (nil: `storeDirectory`).
    public var appGroup: String?
    /// The Keychain access group the app and its extensions share (the store key). Nil: the
    /// process's default group (tests).
    public var sharedKeychainGroup: String?
    /// The store's folder when there is no App Group (tests).
    public var storeDirectory: URL?
    /// The Keychain service names (tests use their own, so they never touch the app's).
    public var keychainService: String
    /// Where the keys go: the Keychain, or memory in the package's tests (a test bundle without a
    /// host app has no Keychain entitlement on the simulator).
    public var keyStore: CoreKeyStore
    /// Whether a missing store key may start a new, empty store. Only the app: an extension that
    /// can't read the key (or finds none) must never wipe the app's store, so it stops instead.
    public var mayCreateStore: Bool

    public init(apiBase: URL, appGroup: String? = nil, sharedKeychainGroup: String? = nil, storeDirectory: URL? = nil, keychainService: String = "love.ilov3u.core", keyStore: CoreKeyStore = SystemKeychain(), mayCreateStore: Bool = true) {
        self.apiBase = apiBase
        self.appGroup = appGroup
        self.sharedKeychainGroup = sharedKeychainGroup
        self.storeDirectory = storeDirectory
        self.keychainService = keychainService
        self.keyStore = keyStore
        self.mayCreateStore = mayCreateStore
    }

    /// The app's own setup: the App Group is also the shared Keychain group.
    public static func app(apiBase: URL) -> CoreHostConfig {
        CoreHostConfig(apiBase: apiBase, appGroup: "group.love.ilov3u.app", sharedKeychainGroup: "group.love.ilov3u.app")
    }

    /// The notification service extension and the widgets: the app's store and store key, never
    /// the account keys (they're app-only), and never a new store.
    public static func appExtension(apiBase: URL) -> CoreHostConfig {
        var config = CoreHostConfig.app(apiBase: apiBase)
        config.mayCreateStore = false
        return config
    }

    /// The API root the app last used, which it leaves in the App Group for its extensions
    /// (`rememberApiBase`). Nil before that, or when it isn't allowed (`allowedApiBase`).
    /// `allowedHosts`: a Release build's list from its Info.plist (`Ilov3uApiHosts`, see
    /// `configuredApiHosts`); nil in Debug.
    public static func sharedApiBase(appGroup: String = "group.love.ilov3u.app", allowedHosts: [String]?) -> URL? {
        guard let raw = UserDefaults(suiteName: appGroup)?.string(forKey: apiBaseKey), let url = URL(string: raw) else { return nil }
        return allowedApiBase(url, hosts: allowedHosts) ? url : nil
    }

    /// Leaves the API root for the extensions (the app, whenever the page configures it); one that
    /// isn't allowed is never stored.
    public static func rememberApiBase(_ url: URL, appGroup: String = "group.love.ilov3u.app", allowedHosts: [String]?) {
        guard allowedApiBase(url, hosts: allowedHosts) else { return }
        UserDefaults(suiteName: appGroup)?.set(url.absoluteString, forKey: apiBaseKey)
    }

    static let apiBaseKey = "coreApiBase"

    /// A Release build's API root (phase 6a): the production host, the first of `hosts`
    /// (`Ilov3uApiHosts`), at `/api`. Nil when the list is empty.
    public static func pinnedApiBase(hosts: [String]) -> URL? {
        guard let host = hosts.first, host.range(of: "^[a-z0-9.-]+$", options: .regularExpression) != nil else { return nil }
        return URL(string: "https://\(host)/api")
    }

    /// The API root an extension uses. A Release build (`allowedHosts` given): always the pinned
    /// production root, whatever the App Group says or before the app ever wrote it. A Debug build:
    /// the root the app left in the App Group (a test server, a simulator's local one).
    public static func extensionApiBase(appGroup: String = "group.love.ilov3u.app", allowedHosts: [String]?) -> URL? {
        if let hosts = allowedHosts { return pinnedApiBase(hosts: hosts) }
        return sharedApiBase(appGroup: appGroup, allowedHosts: nil)
    }

    /// The API hosts a Release build may talk to: `Ilov3uApiHosts` in the bundle's Info.plist
    /// (from ILOV3U_API_HOSTS in Config/Base.xcconfig), space- or comma-separated. Empty when the
    /// key is missing, which allows nothing.
    public static func configuredApiHosts(_ bundle: Bundle = .main) -> [String] {
        let raw = bundle.object(forInfoDictionaryKey: "Ilov3uApiHosts") as? String ?? ""
        return raw.split(whereSeparator: { $0 == " " || $0 == "," }).map { $0.lowercased() }.filter { !$0.isEmpty && !$0.hasPrefix("$(") }
    }

    /// Whether the extensions may use `url` as their API root. With `hosts` (a Release build,
    /// QC F7): https and exactly one of those hosts, no user or port. Without (Debug): any https
    /// host, or a local http server on the simulator.
    public static func allowedApiBase(_ url: URL, hosts: [String]?) -> Bool {
        if let hosts {
            guard url.scheme == "https", let host = url.host?.lowercased(), url.user == nil, url.password == nil, url.port == nil else { return false }
            return hosts.contains(host)
        }
        if url.scheme == "https", url.host != nil { return true }
        #if targetEnvironment(simulator)
        return url.scheme == "http" && ["127.0.0.1", "localhost"].contains(url.host ?? "")
        #else
        return false
        #endif
    }
}

/// One Keychain item: a generic password named by service and account, in an access group (nil:
/// the process's default group, which for the app is its own and no extension's).
public struct CoreKeyItem: Hashable {
    public let service: String
    public let account: String
    public let group: String?
    /// iCloud Keychain: only the recovery code (§4).
    public let synced: Bool

    public init(service: String, account: String, group: String?, synced: Bool = false) {
        self.service = service
        self.account = account
        self.group = group
        self.synced = synced
    }

    /// The query that names the item.
    public var query: [String: Any] {
        var q: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
            kSecAttrSynchronizable as String: synced ? kCFBooleanTrue as Any : kCFBooleanFalse as Any,
        ]
        if let group { q[kSecAttrAccessGroup as String] = group }
        return q
    }

    /// What it's written with: readable after the first unlock, this device only (never in a
    /// backup, never on another phone); a synced item can't be "this device only".
    public var attributes: [String: Any] {
        var a = query
        a[kSecAttrAccessible as String] = synced ? kSecAttrAccessibleAfterFirstUnlock : kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        return a
    }
}

public protocol CoreKeyStore {
    func read(_ item: CoreKeyItem) throws -> Data?
    func write(_ data: Data, to item: CoreKeyItem) throws
    func remove(_ item: CoreKeyItem)
}

/// The Keychain.
public struct SystemKeychain: CoreKeyStore {
    public init() {}

    public func read(_ item: CoreKeyItem) throws -> Data? {
        var q = item.query
        q[kSecReturnData as String] = true
        q[kSecMatchLimit as String] = kSecMatchLimitOne
        var out: AnyObject?
        let status = SecItemCopyMatching(q as CFDictionary, &out)
        if status == errSecItemNotFound { return nil }
        guard status == errSecSuccess else { throw CoreHostError.keychain(status) }
        return out as? Data
    }

    public func write(_ data: Data, to item: CoreKeyItem) throws {
        SecItemDelete(item.query as CFDictionary)
        var attributes = item.attributes
        attributes[kSecValueData as String] = data
        let status = SecItemAdd(attributes as CFDictionary, nil)
        guard status == errSecSuccess else { throw CoreHostError.keychain(status) }
    }

    public func remove(_ item: CoreKeyItem) {
        SecItemDelete(item.query as CFDictionary)
    }
}

public enum CoreHostError: Error, Equatable {
    case keychain(OSStatus)
    case noStoreDirectory
    case notSignedIn
    case noRecoveryCode
    /// An existing account on a phone without its keys: restore them (the recovery code, or another
    /// of the person's devices) instead of making new ones.
    case needsRestore
    case stalled
    /// A caller's argument that isn't what the call needs (a missing id, bad base64).
    case badInput(String)
    /// An extension found no store key: the app hasn't made the store yet (or the Keychain was
    /// reset). Nothing is wiped; the extension keeps its fallback.
    case noStore
    /// A send from an extension that the server answered with this status (0: never reached it).
    case answered(UInt16)
}

public final class CoreHost {
    public let core: Core
    public let storeDirectory: URL
    /// The session token (the app's sign-in); requests go without one until it's set. Read and
    /// written from the store's and the network's queues (CoreTraffic), as `deviceId` is.
    public var token: String? {
        get { lock.withLock { heldToken } }
        set { lock.withLock { heldToken = newValue } }
    }
    let config: CoreHostConfig
    private let session: URLSession
    private let lock = NSLock()
    private var heldToken: String?
    /// The device the core's requests go as (kept past a sign-out for its last requests).
    private var heldDevice: String?
    private var deviceId: String? {
        get { lock.withLock { heldDevice } }
        set { lock.withLock { heldDevice = newValue } }
    }

    public init(config: CoreHostConfig, session: URLSession = .shared) throws {
        self.config = config
        self.session = session
        guard let dir = CoreHost.storeDirectory(for: config) else { throw CoreHostError.noStoreDirectory }
        let item = CoreHost.storeKeyItem(config)
        // A store whose key is gone can never be opened again (the Keychain was reset or erased
        // while the folder stayed): the app removes it, and an empty one starts with a new key.
        // An extension never does (CoreHostConfig.appExtension).
        if (try config.keyStore.read(item))?.count != 32 {
            guard config.mayCreateStore else { throw CoreHostError.noStore }
            try? FileManager.default.removeItem(at: dir)
        }
        try CoreHost.prepare(directory: dir)
        storeDirectory = dir
        let key = try CoreHost.storeKey(in: config.keyStore, item: item)
        core = try Core.open(dir: dir.path, storeKey: key)
        try CoreHost.protectFiles(in: dir)
    }

    // MARK: the store's folder

    /// Creates the folder with "until first user authentication" protection and keeps it (and so
    /// everything in it) out of backups.
    static func prepare(directory: URL) throws {
        let fm = FileManager.default
        try fm.createDirectory(at: directory, withIntermediateDirectories: true, attributes: [.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication])
        try fm.setAttributes([.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication], ofItemAtPath: directory.path)
        var url = directory
        var values = URLResourceValues()
        values.isExcludedFromBackup = true
        try url.setResourceValues(values)
    }

    /// The same protection on every file in the folder (the database, its journal and the lock).
    static func protectFiles(in directory: URL) throws {
        let fm = FileManager.default
        for name in try fm.contentsOfDirectory(atPath: directory.path) {
            try fm.setAttributes([.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication], ofItemAtPath: directory.appendingPathComponent(name).path)
        }
    }

    /// Whether the folder is set up as §6 asks (for the tests and a debug screen).
    public func storeIsProtected() -> Bool {
        let fm = FileManager.default
        let excluded = (try? storeDirectory.resourceValues(forKeys: [.isExcludedFromBackupKey]))?.isExcludedFromBackup ?? false
        let paths = [storeDirectory.path] + ((try? fm.contentsOfDirectory(atPath: storeDirectory.path)) ?? []).map { storeDirectory.appendingPathComponent($0).path }
        let protected = paths.allSatisfy { path in
            (try? fm.attributesOfItem(atPath: path)[.protectionKey] as? FileProtectionType) == .completeUntilFirstUserAuthentication
        }
        return excluded && protected
    }

    // MARK: Keychain (§6)

    /// The store key: in the group the app and its extensions share.
    static func storeKeyItem(_ config: CoreHostConfig) -> CoreKeyItem {
        CoreKeyItem(service: config.keychainService, account: "store-key", group: config.sharedKeychainGroup)
    }

    /// The account and backup keys: app-only (no access group, so the app's own default).
    static func accountKeyItem(_ config: CoreHostConfig, _ accountId: String) -> CoreKeyItem {
        CoreKeyItem(service: config.keychainService + ".account", account: accountId, group: nil)
    }

    /// The recovery code, when the person keeps it in iCloud Keychain (§4).
    static func recoveryItem(_ config: CoreHostConfig, _ accountId: String) -> CoreKeyItem {
        CoreKeyItem(service: config.keychainService + ".recovery", account: accountId, group: nil, synced: true)
    }

    func accountKeyItem(_ accountId: String) -> CoreKeyItem { CoreHost.accountKeyItem(config, accountId) }
    func recoveryItem(_ accountId: String) -> CoreKeyItem { CoreHost.recoveryItem(config, accountId) }

    /// The store key, made once.
    static func storeKey(in keys: CoreKeyStore, item: CoreKeyItem) throws -> Data {
        if let key = try keys.read(item), key.count == 32 { return key }
        var key = Data(count: 32)
        let status = key.withUnsafeMutableBytes { SecRandomCopyBytes(kSecRandomDefault, 32, $0.baseAddress!) }
        guard status == errSecSuccess else { throw CoreHostError.keychain(status) }
        try keys.write(key, to: item)
        return key
    }

    func accountKeys(for accountId: String) throws -> AccountKeys? {
        guard let data = try config.keyStore.read(accountKeyItem(accountId)), data.count == 64 else { return nil }
        return AccountKeys(accountSeed: Data(data.prefix(32)), backupKey: Data(data.suffix(32)))
    }

    func saveAccountKeys(_ keys: AccountKeys, for accountId: String) throws {
        try config.keyStore.write(keys.accountSeed + keys.backupKey, to: accountKeyItem(accountId))
    }

    // MARK: account and device

    /// Signs this device in for `accountId`: unlocks the engine with the Keychain's keys, or, the
    /// first time, makes them (sign-up), certifies this device and registers it. `deviceId` is the
    /// one the sign-in answered with (the server's device for this session). `mayCreate` is false
    /// for an account that already has keys elsewhere: this phone then restores them
    /// (`needsRestore`) rather than making a second set.
    @discardableResult
    public func start(accountId: String, deviceId: String, mayCreate: Bool = true) throws -> CoreStatus {
        if let keys = try accountKeys(for: accountId) {
            try core.unlock(accountId: accountId, keys: keys)
        } else if try core.status().accountId == nil {
            guard mayCreate else { throw CoreHostError.needsRestore }
            let keys = try createAccountKeys()
            try saveAccountKeys(keys, for: accountId)
            try core.unlock(accountId: accountId, keys: keys)
        } else {
            throw CoreHostError.notSignedIn
        }
        if try core.status().deviceId == nil {
            try core.certifyDevice(deviceId: deviceId)
        }
        try drive()
        return try core.status()
    }

    // MARK: recovery (§4)

    /// Makes a recovery code, seals the vault with it, and keeps the code in iCloud Keychain
    /// (unless `keepMyself`). Returns the code only to native UI that shows it once.
    public func setUpRecovery(keepMyself: Bool) throws -> String {
        guard let accountId = try core.status().accountId else { throw CoreHostError.notSignedIn }
        let code = try newRecoveryCode()
        try core.sealVault(recoveryCode: code)
        try drive()
        if keepMyself {
            config.keyStore.remove(recoveryItem(accountId))
        } else {
            try config.keyStore.write(Data(code.utf8), to: recoveryItem(accountId))
        }
        return code
    }

    /// The synced recovery code, if this person keeps it in iCloud Keychain.
    public func syncedRecoveryCode(accountId: String) throws -> String? {
        try config.keyStore.read(recoveryItem(accountId)).flatMap { String(data: $0, encoding: .utf8) }
    }

    /// No old device: the code (synced, or typed into native UI) opens the vault; this device
    /// joins by external commit and reads the history from the key backup; the keys go to the
    /// Keychain.
    @discardableResult
    public func restore(accountId: String, deviceId: String, code: String?) throws -> CoreStatus {
        guard let code = try code ?? syncedRecoveryCode(accountId: accountId) else { throw CoreHostError.noRecoveryCode }
        try core.joinWithRecovery(accountId: accountId, recoveryCode: code, deviceId: deviceId)
        try drive()
        if let keys = core.accountKeys() { try saveAccountKeys(keys, for: accountId) }
        return try core.status()
    }

    /// Starting over without the recovery key (ENCRYPTION.md §4, decision 3), on a phone without
    /// the account's keys: new keys (kept in the Keychain), this device certified under them; the
    /// server signs the account's other devices out and deletes its old key backups and vault. The
    /// partner restores the space once the two have checked each other's safety codes again; until
    /// then `status().restoring` and `safetyChanged` are set.
    @discardableResult
    public func startOver(accountId: String, deviceId: String) throws -> CoreStatus {
        guard try accountKeys(for: accountId) == nil else { throw CoreHostError.badInput("this phone has the account's keys") }
        let keys = try createAccountKeys()
        try core.startOver(accountId: accountId, keys: keys, deviceId: deviceId)
        try saveAccountKeys(keys, for: accountId)
        try drive()
        return try core.status()
    }

    // MARK: HTTP

    /// Runs the core's requests until none are left (or `limit` rounds pass).
    ///
    /// Nothing goes out before the session's token is set (phase 6a). On a cold start the page can
    /// ask for a sync before it has handed over its token and API root (CorePlugin.configure). Then
    /// every request would be refused, or go to the built-in root and wait out its timeout, holding
    /// the core's queue. They stay in the core's outbox for the first drive with a token.
    ///
    /// `chores` false: acks and key backups stay for the next catch-up (CoreTraffic). `app` hears the
    /// page's part of a catch-up's answer when it was asked for.
    public func drive(limit: Int = 200, chores: Bool = true, app: (([String: Any]) -> Void)? = nil) throws {
        for _ in 0..<limit {
            guard token != nil else { return }
            let requests = chores ? try core.nextRequests() : try core.nextRequestsNow()
            if requests.isEmpty {
                if let keys = core.accountKeys(), let accountId = try core.status().accountId, try accountKeys(for: accountId) == nil {
                    try saveAccountKeys(keys, for: accountId)
                }
                return
            }
            // After a sign-out the engine has forgotten its device, but its last requests (the
            // leave proposal, the device's removal) still go as that device.
            if let current = try core.status().deviceId { deviceId = current }
            let device = deviceId
            for r in requests {
                let asked = app != nil && r.path == "/mls/sync"
                let sent = asked ? CoreRequest(id: r.id, method: r.method, path: r.path + "?app=1", body: r.body) : r
                let (status, body) = perform(sent, device: device)
                try core.handleResponse(id: r.id, status: status, body: body)
                if asked, status == 200, let answer = try? JSONSerialization.jsonObject(with: body) as? [String: Any], let part = answer["app"] as? [String: Any] { app?(part) }
            }
        }
        throw CoreHostError.stalled
    }

    /// One request, synchronously; status 0 when it never reached the server.
    func perform(_ r: CoreRequest, device: String?, timeout: TimeInterval = 20) -> (UInt16, Data) {
        guard let url = URL(string: config.apiBase.absoluteString + r.path) else { return (0, Data()) }
        var request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: timeout)
        request.httpMethod = r.method
        request.setValue("1", forHTTPHeaderField: "x-ilov3u")
        if let token { request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization") }
        if let device { request.setValue(device, forHTTPHeaderField: "x-ilov3u-device") }
        if let body = r.body {
            request.httpBody = Data(body.utf8)
            request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        }
        let done = DispatchSemaphore(value: 0)
        var result: (UInt16, Data) = (0, Data())
        session.dataTask(with: request) { data, response, _ in
            if let http = response as? HTTPURLResponse { result = (UInt16(clamping: http.statusCode), data ?? Data()) }
            done.signal()
        }.resume()
        done.wait()
        return result
    }

    // MARK: extensions (§6)

    /// What `handlePush` did: the notification's words (nil: keep the push's own neutral ones),
    /// and how it went, without any content (for the App Group's "lastPush" and the tests).
    public struct PushHandled {
        public let outcome: PushOutcome?
        /// Fetch rounds (0: the push carried all it needed).
        public let rounds: Int
        public let seconds: TimeInterval
        /// The process's peak physical footprint so far, in bytes.
        public let peakMemory: UInt64
        /// Why it fell back: the error's code ("busy", "no_store", "crypto", …), or "network" when
        /// a fetch got no answer.
        public let failure: String?
    }

    /// The notification service extension's work (ENCRYPTION.md §6, steps 1–6): the core takes the
    /// push (the store's lock waits at most 5 s), processes the MLS messages it carries and opens
    /// the item; when it says a fetch could open it, this makes exactly the requests the core asks
    /// for (the inbox, or the item), within `budget`, and asks again (two rounds at most). The
    /// result is saved by the core, so the app and widgets don't open it again. Any failure gives
    /// `outcome == nil`: the caller keeps the neutral words, and the app catches up when opened.
    public func handlePush(_ payload: Data, budget: TimeInterval = 20) -> PushHandled {
        let started = Date()
        let deadline = started.addingTimeInterval(budget)
        var rounds = 0
        // No answer at all (no network): no second try, the fallback stays.
        var offline = false
        do {
            var outcome = try core.handlePush(payload: payload)
            while outcome.needsFetch, rounds < 2, !offline, deadline.timeIntervalSinceNow > 1 {
                rounds += 1
                let device = try core.status().deviceId
                for r in try core.pushRequests(itemId: outcome.itemId) {
                    let (status, body) = perform(r, device: device, timeout: max(1, deadline.timeIntervalSinceNow - 0.5))
                    try core.handleResponse(id: r.id, status: status, body: body)
                    if status == 0 { offline = true }
                }
                outcome = try core.handlePush(payload: payload)
            }
            let failure = offline && !outcome.opened ? "network" : nil
            return PushHandled(outcome: outcome, rounds: rounds, seconds: Date().timeIntervalSince(started), peakMemory: CoreHost.peakMemory(), failure: failure)
        } catch {
            return PushHandled(outcome: nil, rounds: rounds, seconds: Date().timeIntervalSince(started), peakMemory: CoreHost.peakMemory(), failure: CoreHost.code(of: error))
        }
    }

    /// A send from an extension (a widget's signal button), in its own process with the device's
    /// extension key as `token`: the core seals the item, and only that item's request goes out
    /// (it stores the item, sends its key and asks for the partner's push). Whatever else waits
    /// in the outbox stays for the app. Returns the item's id once both went through.
    @discardableResult
    public func sendFromExtension(kind: String, json: String, timeout: TimeInterval = 15) throws -> String {
        let id = try core.send(kind: kind, json: json, media: nil, visibleAt: nil, viewOnce: false)
        guard try sendQueued(itemId: id, timeout: timeout).contains("/mls/send") else { throw CoreHostError.stalled }
        return id
    }

    /// One item's own requests from an extension (Engine::send_requests): a new item's store and
    /// key message (a notification card's opened mark or reaction), or for a jar note drawn in
    /// its notification, the server's record of the draw. The rest of the outbox stays for the
    /// app. Returns the paths that went; throws on the first that didn't.
    @discardableResult
    public func sendQueued(itemId: String, timeout: TimeInterval = 15) throws -> [String] {
        let deadline = Date().addingTimeInterval(timeout)
        let device = try core.status().deviceId
        var sent: [String] = []
        for _ in 0..<4 {
            let requests = try core.sendRequests(itemId: itemId)
            if requests.isEmpty { break }
            for r in requests {
                let (status, body) = perform(r, device: device, timeout: max(1, deadline.timeIntervalSinceNow))
                try core.handleResponse(id: r.id, status: status, body: body)
                if status == 0 || status >= 300 { throw CoreHostError.answered(status) }
                sent.append(r.path)
            }
        }
        return sent
    }

    /// A waiting item fetched and opened in an extension (a long letter's card, whose push
    /// couldn't carry it): the requests a push may make (Engine::push_requests: the item, and the
    /// inbox if one waits), within `timeout`. Returns the item as the store has it afterwards.
    public func fetchFromExtension(id: String, timeout: TimeInterval = 10) throws -> CoreItem? {
        let deadline = Date().addingTimeInterval(timeout)
        if try core.fetchItem(id: id) {
            let device = try core.status().deviceId
            for r in try core.pushRequests(itemId: id) {
                let (status, body) = perform(r, device: device, timeout: max(1, deadline.timeIntervalSinceNow))
                try core.handleResponse(id: r.id, status: status, body: body)
            }
        }
        return try core.openItem(id: id)
    }

    /// The process's peak physical footprint (what iOS holds an extension's memory limit against).
    public static func peakMemory() -> UInt64 {
        var info = task_vm_info_data_t()
        var count = mach_msg_type_number_t(MemoryLayout<task_vm_info_data_t>.size / MemoryLayout<natural_t>.size)
        let result = withUnsafeMutablePointer(to: &info) {
            $0.withMemoryRebound(to: integer_t.self, capacity: Int(count)) { task_info(mach_task_self_, task_flavor_t(TASK_VM_INFO), $0, &count) }
        }
        guard result == KERN_SUCCESS else { return 0 }
        return max(UInt64(max(info.ledger_phys_footprint_peak, 0)), info.phys_footprint)
    }

    /// A short code for an error, never its content.
    public static func code(of error: Error) -> String {
        switch error {
        case let e as CoreError:
            switch e {
            case .Busy: return "busy"
            case .WrongKey: return "wrong_key"
            case .Locked: return "locked"
            case .NotReady: return "not_ready"
            case .NotFound: return "not_found"
            case .Decrypt, .Commitment, .Mac, .Signature, .Checksum: return "crypto"
            default: return "core"
            }
        case let e as CoreHostError:
            switch e {
            case .noStore: return "no_store"
            case let .answered(status): return "http_\(status)"
            case .stalled: return "stalled"
            case .keychain: return "keychain"
            default: return "host"
            }
        default: return "other"
        }
    }

    /// A catch-up: the inbox, item changes and anything waiting, run to the end, in one request when
    /// nothing is new. `app`: with what the page asks when it opens or comes back, which is returned.
    @discardableResult
    public func sync(app: Bool = false) throws -> [String: Any]? {
        try core.sync()
        var part: [String: Any]?
        try drive(chores: false, app: app ? { part = $0 } : nil)
        return part
    }

    /// Signs this device out of the space: it leaves the group, the server forgets it, and the
    /// local items and group state go. The account keys stay for the next sign-in.
    public func signOut() throws {
        try core.signOut()
        try drive()
    }

    /// Leaves the space for both (ENCRYPTION.md §8): the final "closed" message, `POST
    /// /space/leave`, and this device's group state goes. What was opened stays, read-only.
    public func leave(block: Bool) throws {
        try core.close(block: block)
        try drive()
    }

    /// After the partner accepted a reopen: this device founds the space's new group.
    public func reopen() throws {
        try core.reopen()
        try drive()
    }

    /// Removes every Keychain item this host made for `accountId` (the store key too, so the
    /// store's file can't be opened again): for "forget this phone" and the tests.
    public func forgetKeys(accountId: String) {
        config.keyStore.remove(accountKeyItem(accountId))
        config.keyStore.remove(recoveryItem(accountId))
        config.keyStore.remove(CoreHost.storeKeyItem(config))
    }

    /// The store's folder for `config` (the App Group's, or the explicit one), or nil.
    public static func storeDirectory(for config: CoreHostConfig) -> URL? {
        if let group = config.appGroup, let container = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group) {
            return container.appendingPathComponent("Core", isDirectory: true)
        }
        return config.storeDirectory
    }

    /// Erases this phone's store: its folder and the store key (signing out, deleting the account,
    /// "delete what's on this phone"). Drop every CoreHost for it first; the next one starts an
    /// empty store. The account keys stay, by account id, unless `accountId` is given.
    public static func eraseStore(config: CoreHostConfig, accountId: String? = nil) {
        if let dir = storeDirectory(for: config) { try? FileManager.default.removeItem(at: dir) }
        config.keyStore.remove(storeKeyItem(config))
        if let accountId {
            config.keyStore.remove(accountKeyItem(config, accountId))
            config.keyStore.remove(recoveryItem(config, accountId))
        }
    }

    /// Whether this phone holds `accountId`'s keys (false: a new phone, which restores them, or a
    /// new account, which makes them).
    public static func hasAccountKeys(config: CoreHostConfig, accountId: String) -> Bool {
        let data = try? config.keyStore.read(accountKeyItem(config, accountId))
        return data?.count == 64
    }
}
