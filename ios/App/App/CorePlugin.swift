import Capacitor
import UserNotifications
import Foundation
import WidgetKit
import Ilov3uKit
import SensitiveContentAnalysis
import UIKit

/// The Rust core for the page (src/lib/core.js), registered in MainViewController: a thin layer
/// over CoreHost (ios/Core/Sources/Ilov3uKit/CoreHost.swift), which keeps the keys in the
/// Keychain, the store in the App Group and does the core's HTTP.
///
/// - Every call runs on one serial queue, never the main thread, and only touches the store: it
///   answers at once. The network is CoreTraffic's (request 470): a send is in the store before it
///   goes out, and "changed" and "sending" tell the page what followed. Pairing, restoring and
///   leaving, which need the server's answer, wait for it on the network's queue instead.
/// - The core's own requests go out with the session token the page hands over in `configure` (kept
///   in memory only).
/// - Nothing that leaves here is a key: items, statuses, the safety code, and the opaque pairing
///   and linking payloads (base64) that the page sends through /invites and /devices/link. The
///   recovery code is shown in a native alert and typed into a native sheet: it never passes
///   through the page, either way.
@objc(CorePlugin)
public class CorePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "CorePlugin"
    public let jsName = "AppCore"
    public let pluginMethods: [CAPPluginMethod] = [
        "configure", "start", "status", "sync", "send", "open", "items", "edit", "delete", "markViewed",
        "react", "markOpened", "jarPeek", "jarSummary", "jarPull", "jarHistory", "jarKeep",
        "invite", "inviteIdOf", "openInviteCard", "acceptInvite", "finishPairing",
        "linkOffer", "linkOfferId", "linkAccept", "linkSendKeys", "linkFinish",
        "addDevice", "removeDevice", "devices", "safetyCode", "safetyQr", "verifyScan",
        "setUpRecovery", "showRecoveryCode", "restore", "restoreTyped", "signOut", "leave", "reopen", "widgetSnapshot",
        "hasKeys", "wipe", "sealReport", "startOver", "helpRestore", "setPartnerName", "setPartnerPhoto", "forgetPartner", "setLockedNotifications", "notified",
        "mediaStage", "mediaAppend", "mediaDiscard", "sendMedia", "mediaForget", "mediaUpload", "mediaUploadDiscard",
        "hide", "markRead", "remember", "unread", "badge",
        "shareLocation", "refreshLocations", "forgetLocations", "distance", "stats", "updateKeys",
        "mediaSensitivity", "exportOpened", "setLimits",
        "live", "sending", "sendAgain", "loveNote", "words", "knows", "drawnPrefs", "drawnWiped", "wallpaperPhoto",
        "screenDoors", "putOnMyScreen",
    ].map { CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise) }

    /// The page's plugin, for the media scheme (MediaScheme.swift), which WebKit calls on its own.
    static weak var current: CorePlugin?

    override public func load() {
        CorePlugin.current = self
        // lists/111 fix 3: a saved copy whose share sheet never closed (the app was closed first).
        exportQueue.async { CorePlugin.forgetExports() }
        _ = traffic
        #if DEBUG
        _ = CorePlugin.previewWhenLocked
        #endif
        // Leaving the screen: what was read and the keys' backups go now, not in 20 seconds.
        NotificationCenter.default.addObserver(forName: UIApplication.didEnterBackgroundNotification, object: nil, queue: nil) { [weak self] _ in self?.traffic.chores() }
    }

    /// The network side (Ilov3uKit CoreTraffic.swift).
    private lazy var traffic = CoreTraffic(
        host: { [weak self] in self?.opening.withLock { self?.host } },
        tell: { [weak self] host in self?.tell(host) },
        stayAwake: {
            var id = UIBackgroundTaskIdentifier.invalid
            let end = { if id != .invalid { UIApplication.shared.endBackgroundTask(id); id = .invalid } }
            id = UIApplication.shared.beginBackgroundTask(withName: "core", expirationHandler: end)
            return { DispatchQueue.main.async(execute: end) }
        }
    )
    private let told = NSLock()
    private var lastSending = ""

    /// What the store holds differently since the last time ("changed": { all, ids, kinds }, only when
    /// something is), and this person's items still on their way ("sending": { items }), to the page.
    private func tell(_ host: CoreHost) {
        if let c = try? host.core.takeChanged(), c.all || !c.ids.isEmpty { notifyListeners("changed", data: ["all": c.all, "ids": c.ids, "kinds": c.kinds]) }
        if let list = try? host.core.sending() {
            let now = list.map { "\($0.id)\($0.failed)" }.joined()
            let news = told.withLock { () -> Bool in
                defer { lastSending = now }
                return lastSending != now
            }
            if news { notifyListeners("sending", data: ["items": CorePlugin.sending(list)]) }
        }
        CorePlugin.forgetGone(host)
    }

    private static func sending(_ list: [CoreSending]) -> [[String: Any]] { list.map { ["id": $0.id, "failed": $0.failed] } }

    /// What changes the store, in the order it was asked.
    private let queue = DispatchQueue(label: "love.ilov3u.core", qos: .userInitiated)
    /// What a screen only reads (request 470): a message never waits behind it, nor it behind the network.
    private let reading = DispatchQueue(label: "love.ilov3u.core.reading", qos: .userInitiated)
    /// Guards the host, the token and the address: the sends' own queue asks for them too.
    private let opening = NSRecursiveLock()
    private var host: CoreHost?
    private var apiBase = URL(string: "https://ilov3u.love/api")!
    private var token: String?
    /// The server's device for this session (the sign-in's answer).
    private var deviceId: String?

    // MARK: plumbing

    /// The host, opened on first use, with the session's token.
    private func opened() throws -> CoreHost {
        opening.lock()
        defer { opening.unlock() }
        if let host {
            if host.token != token { host.token = token }
            return host
        }
        let made = try CoreHost(config: .app(apiBase: apiBase))
        made.token = token
        // What this app was sending when it was last closed is free to go again.
        try? made.core.releaseLeases()
        host = made
        return made
    }

    /// Runs `work` on the core's queue with the host and resolves with its answer, or rejects with
    /// the error's code. `work` never waits for the network; `sends`: what it wrote goes out after.
    private func run(_ call: CAPPluginCall, sends: Bool = false, _ work: @escaping (CoreHost) throws -> [String: Any]) {
        queue.async { [self] in
            do {
                let host = try opened()
                call.resolve(try work(host))
                tell(host)
                if sends { traffic.send() }
            } catch {
                let (code, message) = CorePlugin.describe(error)
                call.reject(message, code)
            }
        }
    }

    /// Runs `work`, which only reads the store, beside what changes it.
    private func read(_ call: CAPPluginCall, _ work: @escaping (CoreHost) throws -> [String: Any]) {
        reading.async { [self] in
            do {
                call.resolve(try work(try opened()))
            } catch {
                let (code, message) = CorePlugin.describe(error)
                call.reject(message, code)
            }
        }
    }

    /// Runs `work`, which needs the server's answers, on the network's queue.
    private func runOnline(_ call: CAPPluginCall, _ work: @escaping (CoreHost) throws -> [String: Any]) {
        traffic.alone { [self] in
            do {
                let host = try opened()
                call.resolve(try work(host))
                tell(host)
            } catch {
                let (code, message) = CorePlugin.describe(error)
                call.reject(message, code)
            }
        }
    }

    /// lists/100 A2 (the legal audit's gap 2): what the core let go of (deleted by either of them or
    /// by the server, seen once, hidden here) goes from this phone too, after every call: the opened
    /// copies of its files (MediaScheme) and its delivered notifications (a photo's has a thumbnail).
    /// The extension may drop an item while the app sleeps; the core keeps the list until this runs.
    static func forgetGone(_ host: CoreHost) {
        guard let gone = try? host.core.takeGone(), !gone.isEmpty else { return }
        for item in gone { item.objects.forEach(MediaScheme.forget) }
        let ids = Set(gone.map(\.id))
        let center = UNUserNotificationCenter.current()
        center.getDeliveredNotifications { delivered in
            let shown = delivered.filter { ($0.request.content.userInfo["itemId"] as? String).map(ids.contains) ?? false }.map(\.request.identifier)
            if !shown.isEmpty { center.removeDeliveredNotifications(withIdentifiers: shown) }
        }
    }

    static func describe(_ error: Error) -> (String, String) {
        switch error {
        case let e as CoreError:
            switch e {
            case .Busy: return ("busy", "The core is busy in another process")
            case .WrongKey: return ("wrong_key", "The store key doesn't open this store")
            case .Locked: return ("locked", "Sign in first")
            case let .NotReady(message): return ("not_ready", message)
            case let .Refused(message): return ("refused", message)
            case .NotFound: return ("not_found", "Not found")
            case let .NotAllowed(message): return ("not_allowed", message)
            // (A check inside the engine comes as Crypto: a recovery code with a typo, "checksum mismatch".)
            case .Decrypt, .Commitment, .Mac, .Signature, .Checksum, .Crypto: return ("crypto", "That didn't open")
            // Something given to the core that isn't what it should be (a cut-short invite link, a
            // picture that isn't a safety code): the screen says so, rather than "couldn't connect".
            case .Format: return ("format", "That didn't look right")
            default: return ("core", "\(e)")
            }
        case let e as CoreHostError:
            switch e {
            case .notSignedIn: return ("locked", "Sign in first")
            case .noRecoveryCode: return ("no_recovery_code", "No recovery code on this phone")
            case .needsRestore: return ("needs_restore", "This account's keys are on another device")
            case .stalled: return ("stalled", "The server kept asking for more")
            case .noStoreDirectory: return ("store", "The app's shared folder is missing")
            case let .keychain(status): return ("keychain", "Keychain error \(status)")
            case let .badInput(message): return ("bad_input", message)
            case .noStore: return ("store", "The app's store isn't set up yet")
            case let .answered(status): return ("server", "The server answered \(status)")
            }
        // A photo or a film that didn't go up: too big for anybody, or no room left for the two of them (shared/limits.js).
        case let e as MediaError:
            switch e {
            case .tooBig: return ("too_big", "That file is too big")
            case .server(402): return ("no_room", "No room left for it")
            case let .server(status): return ("server", "The server answered \(status)")
            case .noFile: return ("no_file", "The file is gone")
            case .noLink: return ("server", "The server gave no link")
            }
        default: return ("core", error.localizedDescription)
        }
    }

    private static func status(_ s: CoreStatus) -> [String: Any] {
        [
            "accountId": s.accountId ?? NSNull(), "deviceId": s.deviceId ?? NSNull(), "spaceId": s.spaceId ?? NSNull(),
            "joined": s.joined, "removed": s.removed, "closed": s.closed, "epoch": s.epoch.map { Int($0) } ?? NSNull(),
            "unlocked": s.unlocked, "pending": Int(s.pendingRequests), "verified": s.verified,
            "verifiedByPartner": s.verifiedByPartner, "safetyChanged": s.safetyChanged, "canHelpRestore": s.canHelpRestore,
            "restoring": s.restoring, "sendsHeld": s.sendsHeld, "startOverReauth": s.startOverReauth,
            "warnings": s.warnings, "notices": s.notices,
        ]
    }

    /// An item for the page. Its files go without their references (no key leaves native code):
    /// the page shows them through `ilov3u-media://item/<id>/<role>` (MediaScheme.swift). A dated
    /// letter still on its way carries its teaser ({ kind, opensAt }) and nothing else of it.
    private static func item(_ i: CoreItem) -> [String: Any] {
        let body: Any = i.body.flatMap { try? JSONSerialization.jsonObject(with: Data($0.utf8), options: [.fragmentsAllowed]) } ?? NSNull()
        let files = CoreHost.pageMedia(i.media)
        let teaser: Any = i.teaser.flatMap { try? JSONSerialization.jsonObject(with: Data($0.utf8)) } ?? NSNull()
        return [
            "id": i.id, "version": Int(i.version), "kind": i.kind ?? NSNull(), "body": body, "files": files,
            "mine": i.mine, "state": i.state, "visibleAt": i.visibleAt.map { Int($0) } ?? NSNull(), "viewOnce": i.viewOnce,
            "createdAt": Int(i.createdAt), "updatedAt": Int(i.updatedAt), "teaser": teaser,
            // Where this phone learned it (phase 5a): the order a screen shows, and the page cursor.
            "place": Int(i.place),
        ]
    }

    private static func json(_ value: Any?) throws -> String {
        guard let value, JSONSerialization.isValidJSONObject(value) else { throw CoreHostError.badInput("body must be an object") }
        return String(decoding: try JSONSerialization.data(withJSONObject: value), as: UTF8.self)
    }

    private static func bytes(_ call: CAPPluginCall, _ key: String) throws -> Data {
        guard let text = call.getString(key), let data = Data(base64Encoded: text) else { throw CoreHostError.badInput("\(key) must be base64") }
        return data
    }

    private static func string(_ call: CAPPluginCall, _ key: String) throws -> String {
        guard let text = call.getString(key), !text.isEmpty else { throw CoreHostError.badInput("\(key) is missing") }
        return text
    }

    // MARK: session

    /// The API root, the session's access token and its device (the page's sign-in); all stay in
    /// memory. Called again whenever the token is refreshed.
    @objc func configure(_ call: CAPPluginCall) {
        let base = call.getString("apiBase").flatMap(URL.init(string:))
        let token = call.getString("token")
        let device = call.getString("deviceId")
        queue.async { [self] in
            // A Release build talks to its listed host only, whatever the page says (phase 6a).
            opening.lock()
            defer { opening.unlock() }
            if let base, base != apiBase, RustCore.allowedApiHosts.map({ CoreHostConfig.allowedApiBase(base, hosts: $0) }) ?? true {
                apiBase = base
                host = nil
            }
            // The notification extension and the widgets reach the same server (CoreHostConfig.sharedApiBase),
            // if a Release build's list allows it.
            CoreHostConfig.rememberApiBase(apiBase, allowedHosts: RustCore.allowedApiHosts)
            self.token = token
            if let device { self.deviceId = device }
            call.resolve()
            // Photos and films on their way that waited for the session (SendJobs.swift).
            if token != nil { SendJobs.wake() }
        }
    }

    private func sessionDevice() throws -> String {
        guard let deviceId, !deviceId.isEmpty else { throw CoreHostError.notSignedIn }
        return deviceId
    }

    /// `mayCreate` (default true): false for an account whose keys already exist elsewhere, which
    /// then rejects "needs_restore" on a phone without them.
    @objc func start(_ call: CAPPluginCall) {
        runOnline(call) { [self] host in
            CorePlugin.status(try host.start(accountId: try CorePlugin.string(call, "accountId"), deviceId: try sessionDevice(), mayCreate: call.getBool("mayCreate") ?? true))
        }
    }

    /// Whether this phone holds the account's keys.
    @objc func hasKeys(_ call: CAPPluginCall) {
        guard let accountId = call.getString("accountId"), !accountId.isEmpty else { return call.reject("accountId is missing", "bad_input") }
        queue.async { [self] in call.resolve(["keys": CoreHost.hasAccountKeys(config: .app(apiBase: apiBase), accountId: accountId)]) }
    }

    /// Erases this phone's store and its key (signing out, deleting the account, "delete what's on
    /// this phone"); with `accountId`, that account's keys and synced recovery code go too
    /// (deleting the account). The session's token and device are forgotten.
    @objc func wipe(_ call: CAPPluginCall) {
        let accountId = call.getString("accountId")
        queue.async { [self] in
            // What's on its way first, and before the lock below: it asks for the host by itself (SendJobs.swift).
            SendJobs.forgetAll()
            // Whatever still reads it finishes first, and nothing opens it again meanwhile.
            reading.sync {}
            opening.lock()
            defer { opening.unlock() }
            host = nil
            token = nil
            deviceId = nil
            CoreHost.eraseStore(config: .app(apiBase: apiBase), accountId: accountId)
            MediaScheme.forgetAll()
            CorePlugin.forgetExports()
            // The partner's picture copy, its ids and what iOS was given (N1).
            PartnerAvatarStore.shared?.forget()
            LoveNotes.forget()
            DrawnOnScreen.wipe()
            Mornings.forget()
            PetReminders.forget()
            WidgetSignals.forget()
            LatestFromThem.forget()
            call.resolve()
        }
    }

    @objc func status(_ call: CAPPluginCall) {
        run(call) { host in CorePlugin.status(try host.core.status()) }
    }

    /// One catch-up (CoreTraffic): the status after it. `app` true also brings what the page asks when
    /// it opens or comes back, as `app`.
    @objc func sync(_ call: CAPPluginCall) {
        let app = call.getBool("app") ?? false
        queue.async { [self] in
            do { _ = try opened() } catch {
                let (code, message) = CorePlugin.describe(error)
                return call.reject(message, code)
            }
            traffic.catchUp(app: app) { [self] result in
                run(call) { host in
                    let part = try result.get()
                    return CorePlugin.status(try host.core.status()).merging(app ? ["app": part ?? NSNull()] : [:]) { $1 }
                }
            }
        }
    }

    /// A live event's data as the page heard it: taken here, or caught up (CoreTraffic.live).
    @objc func live(_ call: CAPPluginCall) {
        run(call) { [self] host in
            let result = try traffic.live(try CorePlugin.json(call.getObject("event") ?? [:]), host: host)
            return ["applied": result.applied, "waits": result.waits, "gap": result.gap]
        }
    }

    /// This person's items still on their way: `{ items: [{ id, failed }] }`.
    @objc func sending(_ call: CAPPluginCall) {
        read(call) { host in ["items": CorePlugin.sending(try host.core.sending())] }
    }

    /// "Try again" for an item that didn't go (`id`), or for everything that waits.
    @objc func sendAgain(_ call: CAPPluginCall) {
        let id = call.getString("id")
        run(call, sends: true) { host in
            try host.core.sendAgain(id: id ?? "")
            return [:]
        }
    }

    /// A fresh leaf for this phone in the space's group (an MLS Update commit, ENCRYPTION.md section 2).
    @objc func updateKeys(_ call: CAPPluginCall) {
        runOnline(call) { host in
            try host.core.updateKeys()
            try host.drive()
            return CorePlugin.status(try host.core.status())
        }
    }

    // MARK: for the messages that send themselves (SendJobs.swift)

    /// The host, once the page has handed over the session; nil until then, and with no page at all.
    static func signedIn() -> CoreHost? {
        guard let plugin = current, plugin.opening.withLock({ plugin.token }) != nil else { return nil }
        return try? plugin.opened()
    }

    /// Runs `write` on the core's queue, as if the page had asked: what it put in the store goes out right behind it. `done`
    /// comes on that queue too, before the page hears of the change. False with nobody signed in: then neither is called.
    static func send(_ write: @escaping (CoreHost) throws -> String, done: @escaping (Result<String, Error>) -> Void) -> Bool {
        guard let plugin = current, signedIn() != nil else { return false }
        plugin.queue.async {
            do {
                let host = try plugin.opened()
                let id = try write(host)
                done(.success(id))
                plugin.tell(host)
                plugin.traffic.send()
            } catch {
                done(.failure(error))
            }
        }
        return true
    }

    // MARK: items

    /// Sends an item. `uploads` (phase 5a): files already sealed and uploaded with mediaUpload, by
    /// their upload ids in order; the item names them itself (their references stay here: the page
    /// never had them). A send that fails leaves them for the page to try again or discard.
    @objc func send(_ call: CAPPluginCall) {
        let uploadIds = (call.getArray("uploads") as? [String]) ?? []
        run(call, sends: true) { [self] host in
            let body = try CorePlugin.json(call.getObject("body"))
            let visibleAt = call.getDouble("visibleAt").map { Int64($0) }
            let entries = try uploadsQueue.sync { () throws -> [[String: Any]] in
                try uploadIds.flatMap { id -> [[String: Any]] in
                    guard let files = uploads[id] else { throw CoreHostError.badInput("No such upload") }
                    return files
                }
            }
            let media = entries.isEmpty ? nil : String(decoding: try JSONSerialization.data(withJSONObject: ["files": entries]), as: UTF8.self)
            let id = try host.core.send(kind: try CorePlugin.string(call, "kind"), json: body, media: media, visibleAt: visibleAt, viewOnce: call.getBool("viewOnce") ?? false)
            uploadsQueue.sync { uploadIds.forEach { uploads[$0] = nil } }
            return ["id": id]
        }
    }

    @objc func open(_ call: CAPPluginCall) {
        run(call) { [self] host in
            guard let item = try host.core.openItem(id: try CorePlugin.string(call, "id")) else { return ["item": NSNull()] }
            // Its words are still on the server: asked for now, and "changed" says when they're here.
            if item.state == "waiting" { traffic.send() }
            return ["item": CorePlugin.item(item)]
        }
    }

    /// The items a screen shows (phase 4c): `kinds` (left out: all), `since` (seconds: changed at
    /// or after), `limit` (the last ones learned), `before` (phase 5a: only those learned before
    /// that place, the page before); in the order this phone learned them.
    @objc func items(_ call: CAPPluginCall) {
        read(call) { host in
            let kinds = (call.getArray("kinds") as? [String]) ?? []
            let since = call.getDouble("since").map { Int64($0) }
            let limit = call.getInt("limit").map { UInt32(max(0, $0)) }
            let before = call.getDouble("before").map { UInt64(max(0, $0)) }
            return ["items": try host.core.itemsWhere(kinds: kinds, since: since, limit: limit, before: before).map(CorePlugin.item)]
        }
    }

    // MARK: the chat (phase 5a; ilov3u-core items.rs)

    /// Hides the partner's item on this person's phones ("hide for me"); its children go with it.
    @objc func hide(_ call: CAPPluginCall) {
        run(call, sends: true) { host in
            try host.core.hide(id: try CorePlugin.string(call, "id"))
            return [:]
        }
    }

    /// This person's read receipt moves forward to `through`: `{ id }` of the receipt, or null.
    @objc func markRead(_ call: CAPPluginCall) {
        run(call, sends: true) { host in
            let id = try host.core.markRead(through: try CorePlugin.string(call, "through"))
            return ["id": id ?? NSNull()]
        }
    }

    /// Keeps `parent` in our memories (`keep` false lets it go): `{ id }` of the memory, or null.
    @objc func remember(_ call: CAPPluginCall) {
        run(call, sends: true) { host in
            let id = try host.core.remember(parent: try CorePlugin.string(call, "parent"), keep: call.getBool("keep") ?? true)
            return ["id": id ?? NSNull()]
        }
    }

    /// The partner's chat messages and signals since this person's read receipt (99 at most).
    @objc func unread(_ call: CAPPluginCall) {
        read(call) { host in ["count": Int(try host.core.unread())] }
    }

    /// How the partner's item reads as a notification, for the open app's island (request 498):
    /// `{ words: { title, subtitle, body, category, picture, locked } }`, null when it would have been none.
    @objc func words(_ call: CAPPluginCall) {
        run(call) { host in
            guard let w = try host.core.words(id: try CorePlugin.string(call, "id")) else { return ["words": NSNull()] }
            return ["words": ["title": w.title ?? NSNull(), "subtitle": w.subtitle ?? NSNull(), "body": w.body,
                              "category": w.category ?? NSNull(), "picture": w.picture ?? NSNull(), "locked": w.locked] as [String: Any]]
        }
    }

    /// What this build's core can do that an older one can't, by name (request 522): "pin-kinds".
    @objc func knows(_ call: CAPPluginCall) {
        call.resolve(["knows": coreKnows()])
    }

    /// The icon's badge on `day` (YYYY-MM-DD): unread chat, unopened notes and letters.
    @objc func badge(_ call: CAPPluginCall) {
        read(call) { host in ["count": Int(try host.core.badge(day: try CorePlugin.string(call, "day")))] }
    }

    // ---------- Distance and stats (phase 5c; ilov3u-core location.rs, stats.rs) ----------

    /// This device's reduced-accuracy location `{ lat, lon }` (LocationPlugin's fix): rounded,
    /// sealed, the server's one row for this device replaced, its key sent to the space.
    @objc func shareLocation(_ call: CAPPluginCall) {
        run(call, sends: true) { host in
            guard let lat = call.getDouble("lat"), let lon = call.getDouble("lon") else { throw CoreHostError.badInput("lat and lon") }
            try host.core.shareLocation(jsonBody: try CorePlugin.json(["lat": lat, "lon": lon]))
            return [:]
        }
    }

    /// Fetches the partner's newest locations.
    @objc func refreshLocations(_ call: CAPPluginCall) {
        run(call, sends: true) { host in
            try host.core.refreshLocations()
            return [:]
        }
    }

    /// Distance turned off: this person's locations go, here and on the server.
    @objc func forgetLocations(_ call: CAPPluginCall) {
        run(call, sends: true) { host in
            try host.core.forgetLocations()
            return [:]
        }
    }

    /// `{ mine, theirs, km, mineAt, theirsAt }` as JSON text.
    @objc func distance(_ call: CAPPluginCall) {
        read(call) { host in ["distance": try host.core.distance()] }
    }

    /// The stats on `today` (YYYY-MM-DD) at `offsetMinutes` from UTC, as JSON text.
    @objc func stats(_ call: CAPPluginCall) {
        read(call) { host in
            let offset = Int32(call.getInt("offsetMinutes") ?? 0)
            return ["stats": try host.core.stats(today: try CorePlugin.string(call, "today"), offsetMinutes: offset)]
        }
    }

    /// A new version; `visibleAt` (seconds) moves its release time (0 or past: now), left out it stays.
    @objc func edit(_ call: CAPPluginCall) {
        run(call, sends: true) { host in
            let visibleAt = call.getDouble("visibleAt").map { Int64($0) }
            try host.core.edit(id: try CorePlugin.string(call, "id"), json: try CorePlugin.json(call.getObject("body")), visibleAt: visibleAt)
            return [:]
        }
    }

    /// A heart or one emoji on an item (none takes it back): `{ id }` of the reaction, or null.
    @objc func react(_ call: CAPPluginCall) {
        run(call, sends: true) { host in
            let id = try host.core.react(parent: try CorePlugin.string(call, "parent"), reaction: call.getString("reaction"))
            return ["id": id ?? NSNull()]
        }
    }

    /// Marks the partner's item opened, once: `{ id }` of the mark when one was sent now.
    @objc func markOpened(_ call: CAPPluginCall) {
        run(call, sends: true) { host in
            let id = try host.core.markOpened(parent: try CorePlugin.string(call, "parent"))
            return ["id": id ?? NSNull()]
        }
    }

    // MARK: the jar (JSON strings from the core, parsed by the page)

    private static func energy(_ call: CAPPluginCall) -> UInt8 { UInt8(clamping: min(max(call.getInt("energy") ?? 2, 0), 4)) }

    @objc func jarPeek(_ call: CAPPluginCall) {
        run(call) { host in ["peek": try host.core.jarPeek(feeling: call.getString("feeling"), energy: CorePlugin.energy(call)) ?? NSNull()] }
    }

    @objc func jarSummary(_ call: CAPPluginCall) {
        read(call) { host in ["summary": try host.core.jarSummary(day: try CorePlugin.string(call, "day"))] }
    }

    @objc func jarPull(_ call: CAPPluginCall) {
        run(call, sends: true) { host in
            let pull = try host.core.jarPull(requestId: try CorePlugin.string(call, "requestId"), day: try CorePlugin.string(call, "day"),
                                             feeling: call.getString("feeling"), energy: CorePlugin.energy(call), prefer: call.getString("prefer"))
            return ["pull": pull ?? NSNull()]
        }
    }

    @objc func jarHistory(_ call: CAPPluginCall) {
        read(call) { host in
            let before = call.getInt("before").map { UInt32(clamping: max($0, 0)) }
            return ["history": try host.core.jarHistory(before: before, savedOnly: call.getBool("savedOnly") ?? false)]
        }
    }

    @objc func jarKeep(_ call: CAPPluginCall) {
        run(call) { host in
            ["pull": try host.core.jarKeep(pullId: try CorePlugin.string(call, "pullId"), saved: call.getBool("saved") ?? false) ?? NSNull()]
        }
    }

    @objc func delete(_ call: CAPPluginCall) {
        run(call, sends: true) { host in
            try host.core.delete(id: try CorePlugin.string(call, "id"))
            return [:]
        }
    }

    @objc func markViewed(_ call: CAPPluginCall) {
        run(call, sends: true) { host in
            try host.core.markViewed(id: try CorePlugin.string(call, "id"))
            return [:]
        }
    }

    // MARK: pairing and linking (opaque payloads the page sends through the server)

    /// `card` (base64): the inviter's name and picture as the page encodes them; it comes back sealed.
    @objc func invite(_ call: CAPPluginCall) {
        run(call) { host in
            let invite = try host.core.invite(card: try CorePlugin.bytes(call, "card"))
            return ["link": invite.link, "inviteId": invite.inviteId, "card": invite.card.base64EncodedString(), "offer": invite.offer.base64EncodedString()]
        }
    }

    @objc func inviteIdOf(_ call: CAPPluginCall) {
        run(call) { _ in ["inviteId": try Ilov3uKit.inviteIdOf(link: try CorePlugin.string(call, "link"))] }
    }

    @objc func openInviteCard(_ call: CAPPluginCall) {
        run(call) { _ in
            ["card": try Ilov3uKit.openInviteCard(link: try CorePlugin.string(call, "link"), sealed: try CorePlugin.bytes(call, "card")).base64EncodedString()]
        }
    }

    @objc func acceptInvite(_ call: CAPPluginCall) {
        runOnline(call) { host in
            let reply = try host.core.acceptInvite(link: try CorePlugin.string(call, "link"), offer: try CorePlugin.bytes(call, "offer"))
            try host.drive()
            return ["reply": reply.base64EncodedString()]
        }
    }

    @objc func finishPairing(_ call: CAPPluginCall) {
        runOnline(call) { host in
            try host.core.finishPairing(reply: try CorePlugin.bytes(call, "reply"))
            try host.drive()
            return CorePlugin.status(try host.core.status())
        }
    }

    @objc func linkOffer(_ call: CAPPluginCall) {
        run(call) { host in ["qr": try host.core.linkOffer().base64EncodedString()] }
    }

    @objc func linkOfferId(_ call: CAPPluginCall) {
        run(call) { _ in ["offerId": try Ilov3uKit.linkOfferId(qr: try CorePlugin.bytes(call, "qr"))] }
    }

    @objc func linkAccept(_ call: CAPPluginCall) {
        run(call) { host in ["reply": try host.core.linkAccept(qr: try CorePlugin.bytes(call, "qr")).base64EncodedString()] }
    }

    @objc func linkSendKeys(_ call: CAPPluginCall) {
        run(call) { host in ["sealed": try host.core.linkSendKeys(reply: try CorePlugin.bytes(call, "reply")).base64EncodedString()] }
    }

    @objc func linkFinish(_ call: CAPPluginCall) {
        runOnline(call) { host in
            try host.core.linkFinish(sealed: try CorePlugin.bytes(call, "sealed"), deviceId: try self.sessionDevice())
            try host.drive()
            return CorePlugin.status(try host.core.status())
        }
    }

    @objc func addDevice(_ call: CAPPluginCall) {
        runOnline(call) { host in
            try host.core.addDevice(deviceId: try CorePlugin.string(call, "deviceId"))
            try host.drive()
            return CorePlugin.status(try host.core.status())
        }
    }

    @objc func removeDevice(_ call: CAPPluginCall) {
        runOnline(call) { host in
            try host.core.removeDevice(deviceId: try CorePlugin.string(call, "deviceId"))
            try host.drive()
            return CorePlugin.status(try host.core.status())
        }
    }

    @objc func devices(_ call: CAPPluginCall) {
        run(call) { host in
            ["devices": try host.core.devices().map { ["deviceId": $0.deviceId, "accountId": $0.accountId, "mine": $0.mine, "thisDevice": $0.thisDevice] }]
        }
    }

    // MARK: safety code

    @objc func safetyCode(_ call: CAPPluginCall) {
        run(call) { host in ["code": try host.core.safetyCode()] }
    }

    @objc func safetyQr(_ call: CAPPluginCall) {
        run(call) { host in ["qr": try host.core.safetyQr().base64EncodedString()] }
    }

    @objc func verifyScan(_ call: CAPPluginCall) {
        runOnline(call) { host in
            let result = try host.core.verifyScan(qr: try CorePlugin.bytes(call, "qr"))
            try host.drive()
            switch result {
            case .match: return ["result": "match"]
            case let .mismatch(theirKey, myKey): return ["result": "mismatch", "theirKey": theirKey, "myKey": myKey]
            }
        }
    }

    // MARK: recovery (the code stays native)

    @objc func setUpRecovery(_ call: CAPPluginCall) {
        let keepMyself = call.getBool("keepMyself") ?? false
        runOnline(call) { [weak self] host in
            let code = try host.setUpRecovery(keepMyself: keepMyself)
            self?.show(code: code)
            return ["synced": !keepMyself]
        }
    }

    @objc func showRecoveryCode(_ call: CAPPluginCall) {
        run(call) { [weak self] host in
            guard let accountId = try host.core.status().accountId, let code = try host.syncedRecoveryCode(accountId: accountId) else {
                throw CoreHostError.noRecoveryCode
            }
            self?.show(code: code)
            return [:]
        }
    }

    /// The code in a native alert, in groups of four, never in the page.
    private func show(code: String) {
        let grouped = RecoveryCodeText.grouped(code)
        DispatchQueue.main.async { [weak self] in
            let alert = UIAlertController(title: "Your recovery code", message: "Keep it somewhere safe. It opens your keys on a new phone if every old one is gone.\n\n\(grouped)", preferredStyle: .alert)
            alert.addAction(UIAlertAction(title: "Done", style: .default))
            self?.bridge?.viewController?.present(alert, animated: true)
        }
    }

    /// The recovery code from iCloud Keychain (the synced copy). The page never sends a code: a call
    /// that carries one is refused, so a typed code can only come through `restoreTyped`.
    @objc func restore(_ call: CAPPluginCall) {
        guard call.getValue("code") == nil else {
            return call.reject("The recovery code is typed into the app's own sheet, never the page", "bad_input")
        }
        runOnline(call) { host in
            CorePlugin.status(try host.restore(accountId: try CorePlugin.string(call, "accountId"), deviceId: try self.sessionDevice(), code: nil))
        }
    }

    /// The recovery code typed into a native sheet, like the alert that shows it (QC F7): it goes
    /// from the text field to the core, never through the page. Rejects "cancelled" when the sheet
    /// is closed, and as `restore` does when the code doesn't open the vault.
    @objc func restoreTyped(_ call: CAPPluginCall) {
        guard let accountId = call.getString("accountId"), !accountId.isEmpty else {
            return call.reject("accountId is missing", "bad_input")
        }
        DispatchQueue.main.async { [weak self] in
            guard let self, let presenter = self.bridge?.viewController else {
                return call.reject("There's no screen to show the sheet on", "unavailable")
            }
            let sheet = UIAlertController(
                title: "Your recovery code",
                message: "Type the 28 letters and numbers you saved. Spaces and dashes don't matter.",
                preferredStyle: .alert
            )
            sheet.addTextField { field in
                field.placeholder = "XXXX XXXX XXXX XXXX XXXX XXXX XXXX"
                field.autocapitalizationType = .allCharacters
                field.autocorrectionType = .no
                field.spellCheckingType = .no
                field.smartDashesType = .no
                field.smartQuotesType = .no
                field.textContentType = .none
                field.accessibilityIdentifier = "recovery-code-field"
            }
            sheet.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in call.reject("Cancelled", "cancelled") })
            sheet.addAction(UIAlertAction(title: "Restore", style: .default) { [weak self, weak sheet] _ in
                let typed = CorePlugin.recoveryCode(from: sheet?.textFields?.first?.text ?? "")
                guard let self else { return call.reject("Cancelled", "cancelled") }
                self.runOnline(call) { host in
                    CorePlugin.status(try host.restore(accountId: accountId, deviceId: try self.sessionDevice(), code: typed))
                }
            })
            presenter.present(sheet, animated: true)
        }
    }

    /// What was typed, as the core reads a recovery code: no spaces or dashes, upper case.
    static func recoveryCode(from typed: String) -> String {
        typed.filter { !$0.isWhitespace && $0 != "-" }.uppercased()
    }

    /// Starting over without the recovery key (ENCRYPTION.md §4): new keys on this phone, the
    /// partner restores the space after the two check each other's safety codes again.
    @objc func startOver(_ call: CAPPluginCall) {
        runOnline(call) { host in
            CorePlugin.status(try host.startOver(accountId: try CorePlugin.string(call, "accountId"), deviceId: try self.sessionDevice()))
        }
    }

    /// The partner started over and their new safety code was checked here: restore their space.
    @objc func helpRestore(_ call: CAPPluginCall) {
        runOnline(call) { host in
            try host.core.helpRestore()
            try host.drive()
            return CorePlugin.status(try host.core.status())
        }
    }

    // MARK: notifications (§6)

    /// The partner's name for notification titles (what this person calls them; stays on the phone).
    @objc func setPartnerName(_ call: CAPPluginCall) {
        run(call) { host in
            let name = call.getString("name") ?? ""
            try host.core.setPartnerName(name: name)
            // The reply field's "write back to {name}…" is fixed per registration (NOTIFICATIONS.md 2.3).
            DispatchQueue.main.async { AppNotificationCategories.register(partner: name) }
            return [:]
        }
    }

    /// The partner's picture for their notifications (N1, Shared/PartnerAvatar.swift): `picture`
    /// is the card's `data:` address (a small JPEG the core opened); null when they removed it. Only
    /// a small copy is kept, in the App Group, never sent anywhere.
    @objc func setPartnerPhoto(_ call: CAPPluginCall) {
        queue.async {
            guard let store = PartnerAvatarStore.shared else { return call.resolve(["kept": false]) }
            if let text = call.getString("picture"), let bytes = PartnerAvatar.bytes(ofDataURL: text) {
                call.resolve(["kept": store.save(bytes)])
            } else {
                store.removePicture()
                call.resolve(["kept": false])
            }
        }
    }

    /// The partner is gone from this phone (the space closed, unpairing, blocking): the copy, its
    /// ids and the interactions iOS kept go.
    @objc func forgetPartner(_ call: CAPPluginCall) {
        queue.async {
            SendJobs.forgetAll()
            PartnerAvatarStore.shared?.forget()
            LoveNotes.forget()
            DrawnOnScreen.wipe()
            Mornings.forget()
            PetReminders.forget()
            WidgetSignals.forget()
            LatestFromThem.forget()
            call.resolve()
        }
    }

    /// Locked notifications (decision 5): "something new ♡" and neutral widgets, whatever arrives.
    @objc func setLockedNotifications(_ call: CAPPluginCall) {
        run(call) { host in
            try host.core.setLockedNotifications(locked: call.getBool("locked") ?? false)
            DrawnOnScreen.tidy(host)
            LatestFromThem.lockChanged(isHidden: LatestFromThem.isHidden(host))
            return ["locked": try host.core.lockedNotifications()]
        }
    }

    /// lists/83: the limits the lock screen keeps ("light one back": a candle a day without plus),
    /// from the app while they're on (CandleLimit, Shared/Core.swift).
    @objc func setLimits(_ call: CAPPluginCall) {
        CandleLimit.remember(on: call.getBool("on") ?? false, plus: call.getBool("plus") ?? false, candleDay: call.getString("candleDay"))
        call.resolve([:])
    }

    /// What the notification extension showed lately (so the page doesn't open those again).
    @objc func notified(_ call: CAPPluginCall) {
        run(call) { host in
            let items: [[String: Any]] = try host.core.notified().map {
                ["itemId": $0.itemId, "kind": $0.kind ?? NSNull(), "title": $0.title ?? NSNull(), "body": $0.body, "opened": $0.opened, "at": Int($0.at)]
            }
            return ["items": items, "locked": try host.core.lockedNotifications(), "lastPush": UserDefaults(suiteName: "group.love.ilov3u.app")?.dictionary(forKey: "lastPush") ?? NSNull()]
        }
    }

    // MARK: this device

    @objc func signOut(_ call: CAPPluginCall) {
        runOnline(call) { host in
            SendJobs.forgetAll()
            try host.signOut()
            PartnerAvatarStore.shared?.forget()
            CorePlugin.forgetExports()
            LoveNotes.forget()
            DrawnOnScreen.wipe()
            Mornings.forget()
            PetReminders.forget()
            WidgetSignals.forget()
            LatestFromThem.forget()
            return [:]
        }
    }

    // MARK: the space

    /// Leaves the space for both (`block`: the partner can't invite again).
    @objc func leave(_ call: CAPPluginCall) {
        runOnline(call) { host in
            try host.leave(block: call.getBool("block") ?? false)
            SendJobs.forgetAll()
            PartnerAvatarStore.shared?.forget()
            LoveNotes.forget()
            DrawnOnScreen.wipe()
            Mornings.forget()
            PetReminders.forget()
            WidgetSignals.forget()
            LatestFromThem.forget()
            return CorePlugin.status(try host.core.status())
        }
    }

    @objc func reopen(_ call: CAPPluginCall) {
        runOnline(call) { host in
            try host.reopen()
            return CorePlugin.status(try host.core.status())
        }
    }

    // MARK: reports (ACCOUNTS.md section 6)

    /// Seals a report to the moderation key (`publicKey`, base64url, from GET /reports/key): the
    /// chosen items' keys and content come from the core and are sealed here, and their files are
    /// opened and sealed again for the report, then uploaded (Ilov3uKit ReportFiles.swift, phase 6a).
    /// Only the sealed bytes (base64) and the uploads' object ids go back, for POST /reports.
    @objc func sealReport(_ call: CAPPluginCall) {
        run(call) { host in
            let b64url = try CorePlugin.string(call, "publicKey")
            var b64 = b64url.replacingOccurrences(of: "-", with: "+").replacingOccurrences(of: "_", with: "/")
            while b64.count % 4 != 0 { b64 += "=" }
            guard let publicKey = Data(base64Encoded: b64), publicKey.count == 32 else { throw CoreHostError.badInput("publicKey must be a 32-byte key") }
            let ids = (call.getArray("itemIds") ?? []).compactMap { $0 as? String }
            guard ids.count <= 50 else { throw CoreHostError.badInput("too many items") }
            let status = try host.core.status()
            guard let reporter = status.accountId else { throw CoreHostError.notSignedIn }
            let reason = try CorePlugin.string(call, "reason")
            guard ReportSeal.reasons.contains(reason) else { throw CoreHostError.badInput("unknown reason") }
            let items = ids.isEmpty ? [] : try host.core.reportItems(ids: ids)
            let files = try host.reportFiles(items: items)
            let json = try ReportSeal.report(
                reason: reason,
                note: call.getString("note"),
                reporterId: reporter,
                reportedId: try CorePlugin.string(call, "reportedId"),
                spaceId: status.spaceId,
                items: items,
                files: files.entries,
                missingFiles: files.missing
            )
            return ["sealed": try ReportSeal.seal(json, to: publicKey).base64EncodedString(), "files": files.uploads, "missingFiles": files.missing]
        }
    }

    @objc func widgetSnapshot(_ call: CAPPluginCall) {
        run(call) { host in
            let snapshot = try host.core.widgetSnapshot()
            return ["snapshot": (try? JSONSerialization.jsonObject(with: Data(snapshot.utf8))) ?? NSNull()]
        }
    }

    // MARK: sealed files (phase 4b; ENCRYPTION.md section 3; Ilov3uKit/CoreMedia.swift)

    /// The page's file, arriving in pieces (base64, a few hundred KB each) into a staging file in
    /// the app's temporary folder; nothing is sent until sendMedia.
    private let stagingQueue = DispatchQueue(label: "love.ilov3u.media.staging")
    private var staged: [String: URL] = [:]

    private static func stagingFolder() -> URL {
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent("MediaStaging", isDirectory: true)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true, attributes: [.protectionKey: FileProtectionType.complete])
        return dir
    }

    @objc func mediaStage(_ call: CAPPluginCall) {
        stagingQueue.async { [self] in
            let id = UUID().uuidString
            let url = CorePlugin.stagingFolder().appendingPathComponent(id)
            guard FileManager.default.createFile(atPath: url.path, contents: nil, attributes: [.protectionKey: FileProtectionType.complete]) else {
                return call.reject("The file couldn't be prepared", "store")
            }
            staged[id] = url
            call.resolve(["stage": id])
        }
    }

    @objc func mediaAppend(_ call: CAPPluginCall) {
        guard let id = call.getString("stage"), let text = call.getString("data"), let data = Data(base64Encoded: text) else {
            return call.reject("stage and data (base64) are needed", "bad_input")
        }
        stagingQueue.async { [self] in
            guard let url = staged[id], let handle = try? FileHandle(forWritingTo: url) else { return call.reject("No such file", "not_found") }
            defer { try? handle.close() }
            do {
                try handle.seekToEnd()
                try handle.write(contentsOf: data)
                let size = (try? handle.offset()) ?? 0
                if size > CoreHost.mediaMaxBytes { return call.reject("Files can be up to 200 MB", "too_big") }
                call.resolve(["size": size])
            } catch {
                call.reject("The file couldn't be written", "store")
            }
        }
    }

    @objc func mediaDiscard(_ call: CAPPluginCall) {
        let id = call.getString("stage") ?? ""
        stagingQueue.async { [self] in
            if let url = staged.removeValue(forKey: id) { try? FileManager.default.removeItem(at: url) }
            call.resolve()
        }
    }

    func takeStaged(_ id: String?) -> URL? {
        stagingQueue.sync { id.flatMap { staged.removeValue(forKey: $0) } }
    }

    // Uploads (phase 5a) run on their own queue, never the core's: a long video going up no longer
    // holds back the chat, the cards or a sync. Only the item's send itself takes the core's queue.
    private let uploadQueue = DispatchQueue(label: "love.ilov3u.media.upload", qos: .userInitiated, attributes: .concurrent)

    // MARK: lists/100 A7: what's on this phone, with its photos, videos and voice notes

    private let exportQueue = DispatchQueue(label: "love.ilov3u.export", qos: .userInitiated)

    /// "save what's on this phone" (ACCOUNTS.md section 7; the legal audit's gap 7): one JSON file
    /// per item this phone has opened, as before, and now every photo, video and voice note in
    /// them, read through MediaScheme (downloaded if it isn't here yet, so it works through the 7
    /// days after a break-up while the server still has them). View-once items stay out. The zip
    /// is made here, not in the page's memory, then offered in the share sheet; its folder goes
    /// when the sheet closes. Resolves { completed, files, missing }.
    @objc func exportOpened(_ call: CAPPluginCall) {
        exportQueue.async { [self] in
            let fm = FileManager.default
            let root = fm.temporaryDirectory.appendingPathComponent("\(CorePlugin.exportPrefix)\(UUID().uuidString)", isDirectory: true)
            let folder = root.appendingPathComponent("ilov3u-on-this-phone", isDirectory: true)
            do {
                // The item list on the core's queue; the files after it (MediaScheme takes that queue itself).
                let every: [CoreItem] = try queue.sync {
                    try opened().core.items().filter { $0.state == "open" || $0.state == "viewed" }
                }
                // The daily question and the question game: the partner's answer stays covered here too, until this person has
                // answered the same (src/lib/question.js withoutCovered). One put away ("skip", "said") opens nothing.
                let covers: Set<String> = ["day_answer", "ask"]
                func asked(_ item: CoreItem) -> String? {
                    guard let kind = item.kind, covers.contains(kind),
                          let body = item.body.flatMap({ try? JSONSerialization.jsonObject(with: Data($0.utf8)) }) as? [String: Any] else { return nil }
                    if kind == "day_answer" { return body["day"] as? String }
                    if let pick = body["pick"] as? String, pick == "skip" || pick == "said" { return nil }
                    return body["question"] as? String
                }
                let answered = Set(every.filter { $0.mine }.compactMap(asked))
                let items = every.filter { !covers.contains($0.kind ?? "") || $0.mine || answered.contains(asked($0) ?? "") }
                let protected: [FileAttributeKey: Any] = [.protectionKey: FileProtectionType.complete]
                try fm.createDirectory(at: root, withIntermediateDirectories: true, attributes: protected)
                for sub in ["items", "media"] { try fm.createDirectory(at: folder.appendingPathComponent(sub), withIntermediateDirectories: true, attributes: protected) }
                var copied = 0, missing = 0
                for item in items {
                    let files = CoreHost.mediaFiles(item.media)
                    let record: [String: Any] = [
                        "id": item.id, "kind": item.kind ?? NSNull(), "mine": item.mine,
                        "createdAt": ISO8601DateFormatter().string(from: Date(timeIntervalSince1970: TimeInterval(item.createdAt))),
                        "body": item.body.flatMap { try? JSONSerialization.jsonObject(with: Data($0.utf8)) } ?? NSNull(),
                        // Each file's place in the zip, never its key.
                        "files": files.filter { $0.role == "full" }.map { ["part": $0.part, "mime": $0.mime, "path": CorePlugin.exportName(item: item, file: $0)] },
                    ]
                    let json = try JSONSerialization.data(withJSONObject: record, options: [.prettyPrinted, .sortedKeys])
                    try json.write(to: folder.appendingPathComponent("items/\(item.kind ?? "item")-\(item.id).json"), options: .completeFileProtection)
                    guard item.state == "open", !item.viewOnce else { continue }
                    for file in files where file.role == "full" {
                        do {
                            let url = URL(string: "\(MediaScheme.scheme)://item/\(item.id.lowercased())/full/\(file.part)")
                            let (_, path, temporary) = try MediaScheme.open(url)
                            defer { if temporary { try? fm.removeItem(at: path) } }
                            try fm.copyItem(at: path, to: folder.appendingPathComponent(CorePlugin.exportName(item: item, file: file)))
                            copied += 1
                        } catch {
                            missing += 1
                        }
                    }
                }
                let readme = "What this phone had opened in ilov3u: one file per item in items/, and its photos, videos and voice notes in media/.\n"
                    + (missing > 0 ? "\(missing) file(s) couldn't be fetched (gone from the server, or no connection).\n" : "")
                try Data(readme.utf8).write(to: folder.appendingPathComponent("README.txt"), options: .completeFileProtection)
                let zip = try CorePlugin.zip(folder, to: root.appendingPathComponent("ilov3u-on-this-phone.zip"))
                // The finished zip is as protected as the folder it came from (lists/111 fix 3).
                try fm.setAttributes(protected, ofItemAtPath: zip.path)
                DispatchQueue.main.async { [self] in
                    let sheet = UIActivityViewController(activityItems: [zip], applicationActivities: nil)
                    sheet.completionWithItemsHandler = { _, completed, _, _ in
                        try? fm.removeItem(at: root)
                        call.resolve(["completed": completed, "files": copied, "missing": missing])
                    }
                    if let view = bridge?.viewController?.view {
                        sheet.popoverPresentationController?.sourceView = view
                        sheet.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.maxY - 40, width: 1, height: 1)
                    }
                    bridge?.viewController?.present(sheet, animated: true)
                }
            } catch {
                try? fm.removeItem(at: root)
                let (code, message) = CorePlugin.describe(error)
                call.reject(message, code)
            }
        }
    }

    /// Where a saved copy is made, one folder each: `export-<uuid>` in the app's temporary folder.
    static let exportPrefix = "export-"

    /// Deletes every saved-copy folder (lists/111 fix 3): at launch, at sign-out and in a wipe, so a
    /// copy whose share sheet never closed (the app was closed halfway) doesn't stay behind.
    static func forgetExports(in directory: URL = FileManager.default.temporaryDirectory) {
        let fm = FileManager.default
        guard let names = try? fm.contentsOfDirectory(atPath: directory.path) else { return }
        for name in names where name.hasPrefix(exportPrefix) {
            try? fm.removeItem(at: directory.appendingPathComponent(name, isDirectory: true))
        }
    }

    /// media/<kind>-<item id>-<part>.<ext>, from the file's type.
    static func exportName(item: CoreItem, file: MediaFile) -> String {
        let ext: String
        switch file.mime {
        case "image/jpeg": ext = "jpg"
        case "image/png": ext = "png"
        case "image/heic": ext = "heic"
        case "image/gif": ext = "gif"
        case "image/webp": ext = "webp"
        case "video/mp4": ext = "mp4"
        case "video/quicktime": ext = "mov"
        case "audio/mp4", "audio/x-m4a", "audio/aac": ext = "m4a"
        default: ext = "bin"
        }
        return "media/\(item.kind ?? "item")-\(item.id)-\(file.part).\(ext)"
    }

    /// A folder as one zip, by the system's own archiver (NSFileCoordinator's "for uploading" copy).
    static func zip(_ folder: URL, to destination: URL) throws -> URL {
        var made: Result<URL, Error> = .failure(CocoaError(.fileWriteUnknown))
        var failure: NSError?
        NSFileCoordinator().coordinate(readingItemAt: folder, options: .forUploading, error: &failure) { zipped in
            made = Result { try FileManager.default.moveItem(at: zipped, to: destination); return destination }
        }
        if let failure { throw failure }
        return try made.get()
    }
    private let uploadsQueue = DispatchQueue(label: "love.ilov3u.media.uploads")
    /// Finished uploads waiting for the item that names them: upload id → its files' entries (with
    /// their references: never handed to the page).
    private var uploads: [String: [[String: Any]]] = [:]

    /// The host for work off the core's queue: uploads and downloads (opened on that queue the first time).
    private func hostForUploads() throws -> CoreHost {
        try opened()
    }

    /// The files one staged file becomes: itself (role, part, mime, size) and, for a picture or a
    /// video sent as "full", a thumbnail made here (a picture's small copy, a video's first frame).
    private static func filesFor(_ file: URL, call: CAPPluginCall, temporaries: inout [URL]) -> [(URL, [String: Any])] {
        let mime = call.getString("mime") ?? "application/octet-stream"
        let role = call.getString("role") == "thumb" ? "thumb" : "full"
        let part = max(0, call.getInt("part") ?? 0)
        var full: [String: Any] = ["role": role, "mime": mime, "part": part]
        if let w = call.getInt("width") { full["width"] = w }
        if let h = call.getInt("height") { full["height"] = h }
        if let d = call.getDouble("duration") { full["duration"] = d }
        var files: [(URL, [String: Any])] = [(file, full)]
        guard role == "full" else { return files }
        if mime.hasPrefix("image/") {
            if full["width"] == nil, let size = CoreHost.pictureSize(file) { full["width"] = size.width; full["height"] = size.height; files[0].1 = full }
            let out = FileManager.default.temporaryDirectory.appendingPathComponent("thumb-\(UUID().uuidString).jpg")
            // A love note's thumbnail is bigger (request 491): the lock screen's and the widgets' picture.
            let edge = min(1024, max(CoreHost.thumbnailEdge, call.getInt("thumbEdge") ?? CoreHost.thumbnailEdge))
            if let size = CoreHost.thumbnail(of: file, edge: edge, to: out) {
                temporaries.append(out)
                files.append((out, ["role": "thumb", "part": part, "mime": "image/jpeg", "width": size.width, "height": size.height]))
            }
        } else if mime.hasPrefix("video/"), let poster = MediaScheme.poster(of: file) {
            temporaries.append(poster.url)
            files.append((poster.url, ["role": "thumb", "part": part, "mime": "image/jpeg", "width": poster.width, "height": poster.height]))
        }
        return files
    }

    /// Seals and uploads a staged file now, off the core's queue (phase 5a): `mime`, `part`, `role`
    /// ("full", with a thumbnail made here for a picture or video; or "thumb"), `width`, `height`,
    /// `duration`. Nothing is sent: an item names it later (`send` with `uploads`). Resolves with
    /// `{ upload, files }`: the upload's id and its files as the page may know them (no key).
    @objc func mediaUpload(_ call: CAPPluginCall) {
        guard let file = takeStaged(call.getString("stage")) else { return call.reject("No such file", "not_found") }
        uploadQueue.async { [self] in
            var temporaries: [URL] = [file]
            defer { temporaries.forEach { try? FileManager.default.removeItem(at: $0) } }
            do {
                let host = try hostForUploads()
                var entries: [[String: Any]] = []
                do {
                    for (url, extras) in CorePlugin.filesFor(file, call: call, temporaries: &temporaries) { entries.append(try host.uploadMedia(url, extras: extras)) }
                } catch {
                    host.discardUploads(entries)
                    throw error
                }
                let id = UUID().uuidString
                uploadsQueue.sync { uploads[id] = entries }
                let media = String(decoding: try JSONSerialization.data(withJSONObject: ["files": entries]), as: UTF8.self)
                call.resolve(["upload": id, "files": CoreHost.pageMedia(media)])
            } catch {
                let (code, message) = CorePlugin.describe(error)
                call.reject(message, code)
            }
        }
    }

    /// Lets go of an upload no item will name: the server drops its objects now.
    @objc func mediaUploadDiscard(_ call: CAPPluginCall) {
        let id = call.getString("upload") ?? ""
        let entries = uploadsQueue.sync { uploads.removeValue(forKey: id) } ?? []
        uploadQueue.async { [self] in
            if !entries.isEmpty, let host = try? hostForUploads() { host.discardUploads(entries) }
            call.resolve()
        }
    }

    /// Seals and uploads a staged file (and, for a picture or a video, a thumbnail made here and
    /// sealed on its own), then sends the item that names them: `kind` ("media" by default),
    /// `body` (caption and the like), `mime`, `width`, `height`, `duration`, `viewOnce`,
    /// `visibleAt`. Resolves with `{ id }`. The staging file is removed either way. The uploads
    /// run off the core's queue (phase 5a); only the send takes it.
    @objc func sendMedia(_ call: CAPPluginCall) {
        guard let file = takeStaged(call.getString("stage")) else { return call.reject("No such file", "not_found") }
        uploadQueue.async { [self] in
            var temporaries: [URL] = [file]
            defer { temporaries.forEach { try? FileManager.default.removeItem(at: $0) } }
            let entries: [[String: Any]]
            let uploader: CoreHost
            do {
                uploader = try hostForUploads()
                var done: [[String: Any]] = []
                do {
                    for (url, extras) in CorePlugin.filesFor(file, call: call, temporaries: &temporaries) { done.append(try uploader.uploadMedia(url, extras: extras)) }
                } catch {
                    uploader.discardUploads(done)
                    throw error
                }
                entries = done
            } catch {
                let (code, message) = CorePlugin.describe(error)
                return call.reject(message, code)
            }
            run(call) { host in
                let body = (call.getObject("body") as [String: Any]?) ?? [:]
                let visibleAt = call.getDouble("visibleAt").map { Int64($0) }
                do {
                    let id = try host.sendUploaded(kind: call.getString("kind") ?? "media", body: body, entries: entries, visibleAt: visibleAt, viewOnce: call.getBool("viewOnce") ?? false)
                    return ["id": id]
                } catch {
                    host.discardUploads(entries)
                    throw error
                }
            }
        }
    }

    /// The switch for drawings on this person's screen (request 503): with `on` (true, false) it's set;
    /// answers `{ on: true | false | null, live, lock, wallpaper, photos: { lock, home } }`: null
    /// while it was never touched, which counts as a yes, whether iOS allows Live Activities, whether this build puts drawings on the lock
    /// screen, and which wallpaper photos were chosen (`wallpaper`: any).
    @objc func drawnPrefs(_ call: CAPPluginCall) {
        if let on = call.getBool("on") {
            DrawnPrefs.on = on
            if !on { DrawnOnScreen.wipe() }
            WidgetCenter.shared.reloadTimelines(ofKind: LatestFromThem.kind)
        }
        call.resolve(["on": DrawnPrefs.on.map { $0 as Any } ?? NSNull(), "live": DrawnOnScreen.allowed,
                      "lock": DrawnPrefs.lockScreen,
                      "wallpaper": ScreenPhoto.screens.contains(where: ScreenPhoto.has),
                      "photos": ["lock": ScreenPhoto.has("lock"), "home": ScreenPhoto.has("home")]])
    }

    /// The drawing was wiped off (`id`: which one; without it, everything so far): it leaves the lock screen.
    /// It stays in the sketchbook.
    @objc func drawnWiped(_ call: CAPPluginCall) {
        let id = call.getString("id")
        uploadQueue.async { [self] in
            if let id, let host = try? hostForUploads(), let item = try? host.core.openItem(id: id), let note = LoveNotes.note(item) {
                DrawnPrefs.wipe(note.drawing.on, upTo: note.at)
            } else {
                DrawnPrefs.wipe(upTo: Date())
            }
            DrawnOnScreen.wipe()
            call.resolve()
        }
    }

    /// requests 539, 542: `{ ios, card, widget }` (DrawnOnScreen.doors, DoorRules).
    @objc func screenDoors(_ call: CAPPluginCall) {
        Task { call.resolve(await DrawnOnScreen.doors()) }
    }

    /// request 542: one of their drawings (`id`) on this person's screen again: `{ lock, widget }`, what took it.
    @objc func putOnMyScreen(_ call: CAPPluginCall) {
        guard let id = call.getString("id") else { return call.reject("id is missing", "bad_input") }
        uploadQueue.async { [self] in
            guard let host = try? hostForUploads(), let item = try? host.core.openItem(id: id), let note = LoveNotes.note(item) else { return call.reject("No such drawing", "not_found") }
            guard !LoveNotes.locked(host), !ChatPreviews.hidden else { return call.resolve(["lock": false, "widget": false]) }
            Task { @MainActor in call.resolve(await DrawnOnScreen.put(note)) }
        }
    }

    /// This person's wallpaper photo, for the widget that lies on it ("home"): a staged JPEG kept on this phone only;
    /// without `stage` it goes. `which`: "lock" or "home"; without it, both.
    @objc func wallpaperPhoto(_ call: CAPPluginCall) {
        let screens = call.getString("which").map { [$0] } ?? ScreenPhoto.screens
        let places = screens.compactMap { ScreenPhoto.file($0) }
        guard places.count == screens.count else { return call.reject("No place for it", "core") }
        let home = screens.contains("home")
        guard call.getString("stage") != nil else {
            for to in places { try? FileManager.default.removeItem(at: to) }
            if home {
                ScreenPhoto.forgetPieces()
                WidgetCenter.shared.reloadTimelines(ofKind: LoveNotes.kind)
            }
            return call.resolve()
        }
        guard let file = takeStaged(call.getString("stage")) else { return call.reject("No such file", "not_found") }
        do {
            for to in places {
                try? FileManager.default.removeItem(at: to)
                try FileManager.default.copyItem(at: file, to: to)
                try FileManager.default.setAttributes([.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication], ofItemAtPath: to.path)
            }
            try? FileManager.default.removeItem(at: file)
            guard home else { return call.resolve() }
            uploadQueue.async {
                DispatchQueue.main.sync { ScreenPhoto.cutAgain() }
                call.resolve()
            }
        } catch {
            try? FileManager.default.removeItem(at: file)
            call.reject("That photo couldn't be kept", "core")
        }
    }

    /// The Love note widgets (requests 491, 503): after the store changed, this person's own screenshots
    /// are kept sealed in the App Group, and the widgets draw again when what they show changed. Off
    /// the core's queue (it may download a screenshot).
    @objc func loveNote(_ call: CAPPluginCall) {
        uploadQueue.async { [self] in
            guard let host = try? hostForUploads() else { return call.resolve(["changed": false]) }
            let changed = LoveNotes.refresh(host)
            if changed { WidgetCenter.shared.reloadTimelines(ofKind: LoveNotes.kind) }
            LatestPhoto.refresh(host)
            DrawnOnScreen.tidy(host)
            DrawnOnScreen.startNewest(host)
            #if DEBUG
            CorePlugin.previewLoveNotePush(host: host)
            #endif
            call.resolve(["changed": changed])
        }
    }

    #if DEBUG
    /// The simulator run (request 491): no notification extension runs for `simctl push` on the
    /// Intel iMac, so with `--ui-test-love-push` the Debug app shows a newly arrived love note's
    /// notification as the extension builds it (the same words, its picture painted the
    /// same way, the partner's picture as a Communication Notification), once each, when it locks.
    static func previewLoveNotePush(host: CoreHost) {
        guard ProcessInfo.processInfo.arguments.contains("--ui-test-love-push"), !LoveNotes.locked(host),
              let note = LoveNotes.newest(host), UserDefaults.standard.string(forKey: "loveNotePreviewed") != note.id else { return }
        UserDefaults.standard.set(note.id, forKey: "loveNotePreviewed")
        let name = RustCore.snapshot(host)?.partnerName?.trimmingCharacters(in: .whitespacesAndNewlines)
        let content = UNMutableNotificationContent()
        content.title = PartnerAvatar.displayName(name)
        content.body = DrawnPrefs.words(note) ?? (note.drawing.on == nil ? "drew you a little love note ♡" : "drew on your screen ♡")
        content.categoryIdentifier = note.drawing.on != nil && DrawnPrefs.allowed ? AppNotificationCategories.screenDrawing : "CHAT_DRAWING"
        content.threadIdentifier = "chat"
        content.sound = UNNotificationSound(named: UNNotificationSoundName(rawValue: "chat.caf"))
        content.userInfo = ["itemId": note.id, "kind": "chat", "core": true, "navigate": "/world/draw?item=\(note.id.lowercased())"]
        if let url = LoveNotes.attachment(note, host: host),
           let attachment = try? UNNotificationAttachment(identifier: "thumb", url: url, options: [UNNotificationAttachmentOptionsTypeHintKey: "public.jpeg"]) {
            content.attachments = [attachment]
        }
        var shown: UNNotificationContent = content
        if let store = PartnerAvatarStore.shared, let picture = store.picture() ?? PartnerAvatar.letterAvatar(name) {
            shown = PartnerAvatar.communication(content, name: PartnerAvatar.displayName(name), picture: picture, ids: store.ids(), donate: { PartnerAvatar.donate($0) }) ?? content
        }
        pendingPreview = shown
    }

    /// The preview waits for the phone to lock (the app goes to the background), then comes 3 s later.
    static var pendingPreview: UNNotificationContent?
    static let previewWhenLocked: NSObjectProtocol = NotificationCenter.default.addObserver(
        forName: UIApplication.didEnterBackgroundNotification, object: nil, queue: .main) { _ in
        guard let content = CorePlugin.pendingPreview else { return }
        CorePlugin.pendingPreview = nil
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: "love-note-preview", content: content,
                                                                     trigger: UNTimeIntervalNotificationTrigger(timeInterval: 3, repeats: false)))
    }
    #endif

    /// Forgets the opened copies of an item's files on this phone (a view-once photo once seen).
    @objc func mediaForget(_ call: CAPPluginCall) {
        guard let id = call.getString("id") else { return call.reject("id is missing", "bad_input") }
        run(call) { host in
            for f in CoreHost.mediaFiles(try host.core.openItem(id: id)?.media) { MediaScheme.forget(f.object) }
            return [:]
        }
    }

    /// For MediaScheme: an item's file with `role` (the full file when there's no such role), and
    /// whether it's view-once, read on the core's queue. A page can name an item before this phone's
    /// core has it (a chat message can come in ahead of the item's key message): then the core syncs
    /// once and looks again.
    func mediaFile(item id: String, role: String, part: Int = 0) throws -> (MediaFile, Bool) {
        let look = { [self] in try queue.sync { try opened().core.openItem(id: id) } }
        var found = try look()
        if found?.state != "open" {
            traffic.catchUpNow()
            found = try look()
        }
        guard let item = found, item.state == "open" else { throw MediaError.noFile }
        let files = CoreHost.mediaFiles(item.media)
        // A message's own files (phase 5a) by part; an item with one file has only part 0.
        let ofPart = files.filter { $0.part == part }
        guard let file = ofPart.first(where: { $0.role == role }) ?? ofPart.first(where: { $0.role == "full" }) else { throw MediaError.noFile }
        return (file, item.viewOnce)
    }

    /// Whether an item was written on this person's devices (a received file is the partner's).
    func isMine(item id: String) -> Bool {
        queue.sync {
            guard let host, let item = try? host.core.openItem(id: id) else { return false }
            return item.mine
        }
    }

    /// mediaSensitivity({ item, role, part }) → { policy: "off" | "on", blur } (phase 6b, guideline
    /// 1.2): with the person's Sensitive Content Warnings off, "off" at once and nothing is analysed.
    /// On, the file is opened as MediaScheme serves it and, if it's the partner's photo or video,
    /// analysed on the phone (SensitiveMedia, Ilov3uKit); `blur` asks the page to show it blurred
    /// with a tap to view. Only that answer reaches the page.
    @objc func mediaSensitivity(_ call: CAPPluginCall) {
        guard let item = call.getString("item")?.lowercased(), UUID(uuidString: item) != nil else { return call.reject("An item id is needed", "bad_input") }
        let role = call.getString("role") == "thumb" ? "thumb" : "full"
        let part = max(0, min(call.getInt("part") ?? 0, 63))
        let analyzer = SystemSensitivityAnalyzer()
        guard analyzer.isOn else { return call.resolve(["policy": "off", "blur": false]) }
        let link = URL(string: "\(MediaScheme.scheme)://item/\(item)/\(role)/\(part)")
        // Opened off the main thread, as MediaScheme serves files (a video may take a while to come down).
        DispatchQueue.global(qos: .userInitiated).async { [weak self] in
            guard let self else { return }
            let opened: (MediaFile, URL, Bool)
            do {
                opened = try MediaScheme.open(link)
            } catch {
                // Not opened (yet): the page shows it blurred until it can be checked.
                return call.resolve(["policy": "on", "blur": true])
            }
            let (file, path, temporary) = opened
            let received = !self.isMine(item: item)
            Task {
                let verdict = await SensitiveMedia.verdict(kind: SensitiveMedia.kind(mime: file.mime), received: received, file: path, analyzer: analyzer)
                if temporary { try? FileManager.default.removeItem(at: path) }
                call.resolve(["policy": "on", "blur": verdict == .blur])
            }
        }
    }

    /// For MediaScheme: downloads and opens one file, off the core's queue (a video may take a while).
    /// `progress` hears how much of it is here (0 to 1), on any thread.
    func download(_ file: MediaFile, to output: URL, progress: ((Double) -> Void)? = nil) throws {
        try hostForUploads().downloadMedia(file, to: output, progress: progress)
    }
}

/// Apple's on-device analysis (SensitiveContentAnalysis, iOS 17), under the person's own Sensitive
/// Content Warnings or Communication Safety setting. Needs the app's
/// com.apple.developer.sensitivecontentanalysis.client entitlement (docs/deploy.md, Apple step 1).
final class SystemSensitivityAnalyzer: SensitivityAnalyzing {
    private let analyzer = SCSensitivityAnalyzer()
    var isOn: Bool { analyzer.analysisPolicy != .disabled }
    func isSensitive(image: URL) async throws -> Bool { try await analyzer.analyzeImage(at: image).isSensitive }
    func isSensitive(video: URL) async throws -> Bool { try await analyzer.videoAnalysis(forFileAt: video).hasSensitiveContent().isSensitive }
}
