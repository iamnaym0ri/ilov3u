import Foundation

/// The app's network side of the core (request 470): what goes out, what comes back and when.
///
/// Reading and writing the store is quick and happens wherever the caller is; nothing there waits
/// for the network. The network has two lines of its own, so a message never waits behind a
/// catch-up:
///
/// - `out`: sends. A message is in the store (and on the screen) before this starts; it goes in one
///   request. What doesn't go is tried again by itself, 2, 5, 15 and then every 60 seconds, and at
///   once when there's a reason to (the app comes back, the connection does, "try again").
/// - `net`: catch-ups, one at a time, and whoever asks while one waits shares it. Pairing, restoring
///   and leaving run here too, from start to end.
///
/// The core hands each request to one line only (its leases), keeps sends in order, and drops
/// anything that comes twice, so the two never get in each other's way.
public final class CoreTraffic {
    /// How long a quiet moment is: then what was read and the new keys' backups go, in one catch-up.
    static let quiet: TimeInterval = 20
    /// How long an event may wait for the one before it.
    static let patience: TimeInterval = 0.25
    static let retries: [TimeInterval] = [2, 5, 15, 60]

    /// The app's open host, or nil before there is one.
    private let host: () -> CoreHost?
    /// Called after anything that may have changed the store or the sends under way.
    private let tell: (CoreHost) -> Void
    /// Keeps the app running for a moment when it leaves the screen mid-send; returns the end of it.
    private let stayAwake: () -> () -> Void

    private let out = DispatchQueue(label: "love.ilov3u.core.out", qos: .userInitiated)
    private let net = DispatchQueue(label: "love.ilov3u.core.net", qos: .userInitiated)
    private let later = DispatchQueue(label: "love.ilov3u.core.later", qos: .utility)
    private let lock = NSLock()
    private var asking: [(app: Bool, done: (Result<[String: Any]?, Error>) -> Void)] = []
    private var tries = 0
    private var retryTurn = 0
    private var quietTurn = 0

    public init(host: @escaping () -> CoreHost?, tell: @escaping (CoreHost) -> Void, stayAwake: @escaping () -> () -> Void = { {} }) {
        self.host = host
        self.tell = tell
        self.stayAwake = stayAwake
    }

    // MARK: sends

    /// Runs what waits to go out; returns at once.
    public func send() {
        let end = stayAwake()
        out.async { [self] in
            defer { end() }
            guard let host = host() else { return }
            var stuck = false
            do { try host.drive(chores: false) } catch { stuck = true }
            tell(host)
            if stuck || (try? host.core.sending().contains { $0.failed }) == true { retryLater() } else { lock.withLock { tries = 0 } }
            choresSoon()
        }
    }

    private func retryLater() {
        let (turn, wait) = lock.withLock { () -> (Int, TimeInterval) in
            retryTurn += 1
            let wait = CoreTraffic.retries[min(tries, CoreTraffic.retries.count - 1)]
            tries += 1
            return (retryTurn, wait)
        }
        later.asyncAfter(deadline: .now() + wait) { [weak self] in
            guard let self, self.lock.withLock({ self.retryTurn == turn }) else { return }
            self.sendAgain(nil)
        }
    }

    /// "Try again" (`id`: one the server refused, sealed again), or just another go for what waits.
    public func sendAgain(_ id: String?) {
        guard let host = host() else { return }
        try? host.core.sendAgain(id: id ?? "")
        tell(host)
        send()
    }

    // MARK: catching up

    /// One catch-up that starts after this call. `app`: with what the page asks when it opens or
    /// comes back (the server's lib/comingBack.js); `done` gets that part, or nil.
    public func catchUp(app: Bool = false, done: @escaping (Result<[String: Any]?, Error>) -> Void = { _ in }) {
        let first = lock.withLock { () -> Bool in
            asking.append((app, done))
            return asking.count == 1
        }
        guard first else { return }
        let end = stayAwake()
        net.async { [self] in
            defer { end() }
            let asked = lock.withLock { () -> [(app: Bool, done: (Result<[String: Any]?, Error>) -> Void)] in
                defer { asking = [] }
                return asking
            }
            guard let host = host() else { return asked.forEach { $0.done(.failure(CoreHostError.notSignedIn)) } }
            let result = Result { try host.sync(app: asked.contains { $0.app }) }
            tell(host)
            asked.forEach { $0.done(result) }
            // What was parked by a lost connection goes now, in its own line.
            if (try? host.core.sending().isEmpty) == false { send() }
            choresSoon()
        }
    }

    /// Work that has the network to itself from start to end (pairing, restoring, leaving).
    public func alone(_ work: @escaping () -> Void) {
        net.async(execute: work)
    }

    /// The same, waited for (never from `net` itself): MediaScheme's one look at the server.
    public func catchUpNow() {
        let done = DispatchSemaphore(value: 0)
        catchUp { _ in done.signal() }
        _ = done.wait(timeout: .now() + 25)
    }

    // MARK: the live event

    /// A live event as the page heard it. The store has it when this returns; a gap is caught up
    /// on its own.
    public func live(_ event: String, host: CoreHost) throws -> CoreLive {
        let result = try host.core.handleLive(event: event)
        tell(host)
        if result.gap {
            catchUp()
        } else if result.waits {
            later.asyncAfter(deadline: .now() + CoreTraffic.patience) { [weak self] in
                guard let self, let host = self.host(), host.core.liveWaits() else { return }
                self.catchUp()
            }
        } else if result.applied {
            // A bigger item's words, or a delete's own reactions, may need a request.
            send()
        }
        return result
    }

    // MARK: quiet moments

    private func choresSoon() {
        let turn = lock.withLock { () -> Int in
            quietTurn += 1
            return quietTurn
        }
        later.asyncAfter(deadline: .now() + CoreTraffic.quiet) { [weak self] in
            guard let self, self.lock.withLock({ self.quietTurn == turn }) else { return }
            self.chores()
        }
    }

    /// Acks and key backups, if any wait: after a quiet moment, and as the app leaves the screen.
    public func chores() {
        let end = stayAwake()
        later.async { [self] in
            defer { end() }
            guard let host = host(), (try? host.core.choresWait()) == true else { return }
            catchUp()
        }
    }
}
