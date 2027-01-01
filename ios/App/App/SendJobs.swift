import Foundation
import Ilov3uKit
import Network
import UIKit

/// Photos and films on their way (the bridge: SendPlugin.swift; what's written down and what follows from it: Ilov3uKit
/// SendLine.swift and SendRules.swift). Chosen ones are fetched and made small while the person still writes; a message that
/// was sent is written down with its files, and from then on goes by itself until it's done: sealed, put up by iOS itself
/// (a background URLSession, which goes on when the app is left or closed), and sent through the core, in the order of the
/// taps on send.
///
/// Everything it knows is only touched on `line`. The work itself runs elsewhere and comes back to it; `go` then looks what
/// is next, for everyone. `line` never waits for the core's queue (the core's queue may wait for `line`).
///
/// Nothing here is ever logged: no words, names, addresses or keys.
final class SendJobs: NSObject {
    static let shared = SendJobs()

    private let line = DispatchQueue(label: "love.ilov3u.sends", qos: .userInitiated)
    private let films = DispatchQueue(label: "love.ilov3u.sends.films", qos: .userInitiated)
    private let sealing = DispatchQueue(label: "love.ilov3u.sends.sealing", qos: .userInitiated)
    private let alone = DispatchQueue(label: "love.ilov3u.sends.alone", qos: .userInitiated)
    private let pieces = DispatchQueue(label: "love.ilov3u.sends.pieces", qos: .userInitiated)
    private let looking = SendJobs.queue(3)
    private let photos = SendJobs.queue(2)
    private let asking = SendJobs.queue(3)

    // On `line` only, from here on.
    /// Says something to the page.
    private var tell: ((_ event: String, _ data: [String: Any]) -> Void)?
    private var all = SendLine()
    private var journal: SendJournal?
    private var isRead = false
    /// The tray's files in the order they were chosen.
    private var order: [String] = []
    /// What the picker still has to give, what fetches it, and what has to be fetched once more with the app on the screen.
    private var chosen: [String: PhotoPicker.Choice] = [:]
    private var loads: [String: PhotoLoad] = [:]
    private var refetch: Set<String> = []
    /// What runs at the moment: a file's id, or "id/role" while a link is asked for.
    private var working: Set<String> = []
    private var filming: (id: String, shrinker: FilmShrinker)?
    /// Broken off by iOS: films wait here for the app to be on the screen again. And how often that happened on it.
    private var paused: Set<String> = []
    private var breaks: [String: Int] = [:]
    /// What waits a moment before the next try, with the turn it was told to; and how often there was no answer at all.
    private var held: [String: Int] = [:]
    private var turn = 0
    private var unanswered: [String: Int] = [:]
    private var uploads: [String: URLSessionTask] = [:]
    /// The ones of them the app carries itself (`quick`).
    private var ownOnes: Set<String> = []
    /// Small answers of uploads, by task (a storage says "it's there already" in words).
    private var answers: [ObjectIdentifier: Data] = [:]
    /// The message whose item goes out right now, and whether it was taken back meanwhile.
    private var saying: String?
    private var regretted: Set<String> = []
    private var rings: [String: Double] = [:]
    private var dirtyJobs: Set<String> = []
    private var dirtyPicks: Set<String> = []
    private var isFlushing = false
    private var isShown = false
    /// iOS started the app without a screen: only then this may use the session by itself.
    private var isUnseen = false
    private var isOnline = true
    private var monitor: NWPathMonitor?
    private var awake: Awake?
    private var hasEvents = false
    private var eventsDone: (() -> Void)?

    private static func queue(_ atOnce: Int) -> OperationQueue {
        let queue = OperationQueue()
        queue.maxConcurrentOperationCount = atOnce
        queue.qualityOfService = .userInitiated
        return queue
    }

    private static var now: Double { Date().timeIntervalSince1970 }

    // MARK: the app starts, leaves the screen, comes back

    /// As the app starts, whoever started it. Main thread.
    static func begin() {
        let center = NotificationCenter.default
        center.addObserver(forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main) { _ in shared.line.async { shared.cameBack() } }
        center.addObserver(forName: UIApplication.didEnterBackgroundNotification, object: nil, queue: .main) { _ in
            // Taken at once: iOS counts from here.
            // (iOS puts the app to sleep as soon as this returns: `line` first, and it's never long.)
            let awake = Awake { shared.line.sync { shared.isTired() } }
            shared.line.async { shared.left(awake) }
        }
        center.addObserver(forName: UIApplication.protectedDataDidBecomeAvailableNotification, object: nil, queue: .main) { _ in shared.line.async { shared.go() } }
        shared.line.async { shared.go() }
    }

    /// A transfer finished while the app wasn't running, or was asleep: iOS wants to hear when everything about it is done.
    static func woken(_ done: @escaping () -> Void) {
        let awake = Awake {}
        shared.line.async {
            shared.eventsDone = done
            shared.isUnseen = !shared.isShown && CorePlugin.current == nil
            shared.awake?.end()
            shared.awake = awake
            _ = shared.background
            shared.go()
        }
    }

    /// The session is here (again): what waited for it goes on.
    static func wake() { shared.line.async { shared.wakeAll() } }

    /// Signing out, leaving, erasing: transfers, words, files, all of it. Returns once it's gone.
    static func forgetAll() {
        shared.line.sync {
            for load in shared.loads.values { load.stop() }
            shared.chosen = [:]
            shared.refetch = []
            shared.ownOnes = []
            shared.filming?.shrinker.stop()
            for task in shared.uploads.values { task.cancel() }
            shared.all = SendLine()
            shared.loads = [:]
            shared.uploads = [:]
            shared.order = []
            shared.held = [:]
            shared.paused = []
            shared.unanswered = [:]
            shared.breaks = [:]
            shared.regretted = []
            shared.rings = [:]
            (shared.journal ?? (try? SendJournal.own()))?.forget()
            StageFiles.forgetAll()
        }
    }

    private func cameBack() {
        isShown = true
        isUnseen = false
        awake?.end()
        awake = nil
        paused = []
        let again = refetch
        refetch = []
        again.forEach(fetch)
        wakeAll()
    }

    /// Off the screen: iOS takes the encoder away before long. A sent film that is still being made smaller goes as it is
    /// when it isn't big, unless it's nearly done; anything else waits for the app. The tray gives way.
    private func left(_ awake: Awake) {
        isShown = false
        self.awake?.end()
        self.awake = awake
        for (id, file) in all.files where file.isFilm && !file.isReady && !file.asItIs {
            guard all.job(of: id) != nil else {
                if filming?.id == id { filming?.shrinker.stop() }
                paused.insert(id)
                continue
            }
            guard let original = StageFiles.find(id, "original"), SendRules.goesAsItIs(bytes: StageFiles.bytes(original), left: true, for: file.use),
                  !(file.at.step == .shrink && file.at.part > 0.7) else { continue }
            all.files[id]?.asItIs = true
            if filming?.id == id { filming?.shrinker.stop() }
        }
        // (It says first what it still carries, and then may take over what the app carries itself: `isTired`.)
        if !all.jobs.isEmpty { _ = background }
        go()
    }

    /// iOS's patience is at an end: nothing may still be running. What the app carried itself goes on with iOS.
    private func isTired() {
        if let filming { paused.insert(filming.id); filming.shrinker.stop() }
        if !isShown, !ownOnes.isEmpty {
            let mine = ownOnes
            for key in mine { stopUpload(key) }
            putUp()
        }
        awake?.end()
        awake = nil
    }

    private func wakeAll() {
        held = [:]
        unanswered = [:]
        if isOnline {
            for job in all.jobs where job.state == .resting { all.change(job.clientId) { $0.state = .going; $0.why = nil }; dirtyJobs.insert(job.clientId) }
        }
        go()
    }

    /// Reads what was written down, once. False while it can't be read (the phone wasn't unlocked yet since it started).
    private func open() -> Bool {
        if isRead { return true }
        guard let journal = self.journal ?? (try? SendJournal.own()), let written = try? journal.read() else { return false }
        self.journal = journal
        isRead = true
        let tray = all
        all = written
        all.comeBack({ id in
            SendLine.Left(original: StageFiles.find(id, "original") != nil, ready: StageFiles.find(id, "ready") != nil) { StageFiles.bytes(journal.sealed($0.name)) == $0.bytes }
        }, now: SendJobs.now)
        all.files.merge(tray.files) { mine, _ in mine }
        journal.tidy(all)
        if !journal.hasAside { StageFiles.tidy(keeping: Set(all.files.keys)) }
        try? journal.write(all)
        // What iOS still carries is found again before anything is put up twice.
        if !all.jobs.isEmpty { _ = background }
        watchConnection()
        return true
    }

    private func watchConnection() {
        guard monitor == nil else { return }
        let monitor = NWPathMonitor()
        monitor.pathUpdateHandler = { [weak self] path in
            guard let self else { return }
            let isOnline = path.status != .unsatisfied, wasOnline = self.isOnline
            self.isOnline = isOnline
            if isOnline, !wasOnline { self.wakeAll() }
            if !isOnline, wasOnline {
                for job in self.all.jobs where job.state == .going && self.all.files(of: job).allSatisfy(\.isReady) { self.rest(job.clientId, .offline) }
                self.flush()
            }
        }
        monitor.start(queue: line)
        self.monitor = monitor
    }

    // MARK: what the page asks (each answers on `line`)

    func listen(_ tell: @escaping (_ event: String, _ data: [String: Any]) -> Void) { line.async { self.tell = tell } }

    /// The page started: its tray is empty, and it wants to know what's on its way.
    func start(_ done: @escaping ([[String: Any]]) -> Void) {
        line.async { [self] in
            for id in all.tray { forget(id) }
            order = []
            let isOpen = open()
            if isOpen, journal?.hasAside != true { StageFiles.tidy(keeping: Set(all.files.keys)) }
            done((all.jobs + (all.made ?? [])).map { job in
                said(job).merging(["body": job.body, "viewOnce": job.viewOnce, "note": job.note, "at": job.at]) { mine, _ in mine }
            })
            go()
        }
    }

    /// The chosen ones, known at once and fetched from now on.
    func choose(_ choices: [PhotoPicker.Choice], for use: SendRules.Use? = nil, _ done: @escaping ([[String: Any]]) -> Void) {
        line.async { [self] in
            _ = open()
            for choice in choices {
                all.files[choice.id] = SendFile(id: choice.id, isFilm: choice.isFilm)
                all.files[choice.id]?.use = use
                order.append(choice.id)
                chosen[choice.id] = choice
            }
            done(choices.map { ["id": $0.id, "type": $0.isFilm ? "video" : "image"] })
            choices.forEach { fetch($0.id) }
        }
    }

    private func fetch(_ id: String) {
        guard let choice = chosen[id], loads[id] == nil else { return }
        let load = PhotoLoad(choice, moved: { [weak self] part in
            self?.line.async { self?.moved(id, .load, part) }
        }, done: { [weak self] url in
            self?.line.async { self?.arrived(id, url) }
        })
        loads[id] = load
        load.start()
    }

    /// A pasted or dropped file, handed over in pieces.
    func take(isFilm: Bool, ending: String, _ done: @escaping (String?) -> Void) {
        line.async { [self] in
            _ = open()
            let id = UUID().uuidString
            guard let folder = StageFiles.make(id),
                  FileManager.default.createFile(atPath: folder.appendingPathComponent("original").appendingPathExtension(ending).path, contents: nil, attributes: [.protectionKey: FileProtectionType.complete]) else { return done(nil) }
            all.files[id] = SendFile(id: id, isFilm: isFilm)
            order.append(id)
            done(id)
        }
    }

    func takePiece(_ id: String, _ data: Data, isLast: Bool, _ done: @escaping (Bool) -> Void) {
        pieces.async { [self] in
            guard let url = StageFiles.find(id, "original"), let handle = try? FileHandle(forWritingTo: url) else { return done(false) }
            let isWritten = (try? handle.seekToEnd()) != nil && (try? handle.write(contentsOf: data)) != nil
            try? handle.close()
            done(isWritten)
            if isWritten, isLast { line.async { self.arrived(id, url) } }
        }
    }

    /// Out of the tray.
    func drop(_ id: String) {
        line.async { [self] in
            guard all.job(of: id) == nil else { return }
            forget(id)
            go()
        }
    }

    /// `why` nil: it's written down, and goes from now on whatever happens to the page or the app.
    func send(_ job: SendJob, _ done: @escaping (_ why: String?) -> Void) {
        line.async { [self] in
            guard open() else { return done("disk") }
            guard all.job(job.clientId) == nil else { return done(nil) }
            guard job.files.allSatisfy({ all.files[$0] != nil && all.job(of: $0) == nil }) else { return done("bad_input") }
            all.add(job)
            do {
                try journal?.write(all)
            } catch {
                all.jobs.removeAll { $0.clientId == job.clientId }
                return done("disk")
            }
            order.removeAll { job.files.contains($0) }
            for id in job.files { StageFiles.loosen(id, true) }
            if !isOnline { rest(job.clientId, .offline) }
            done(nil)
            go()
        }
    }

    func retry(_ clientId: String) {
        line.async { [self] in
            guard all.job(clientId)?.state == .failed else { return }
            all.again(clientId)
            for id in all.job(clientId)?.files ?? [] { held[id] = nil; unanswered[id] = nil; breaks[id] = nil }
            held[clientId] = nil
            write()
            dirtyJobs.insert(clientId)
            if !isOnline { rest(clientId, .offline) }
            go()
        }
    }

    /// The page has written down what a job that isn't a message became.
    func heard(_ clientId: String) {
        line.async { [self] in
            guard all.made?.contains(where: { $0.clientId == clientId }) == true else { return }
            all.heard(clientId)
            write()
        }
    }

    /// False: it had just gone, or is going out this moment.
    func takeBack(_ clientId: String, _ done: @escaping (Bool) -> Void) {
        line.async { [self] in
            guard all.job(clientId) != nil, saying != clientId else {
                if saying == clientId { regretted.insert(clientId) }
                return done(false)
            }
            guard case let .ask(mark) = all.back(clientId), let job = all.job(clientId) else {
                remove(clientId)
                done(true)
                return go()
            }
            // The app was closed right as it went. Nothing goes out until the store has said whether it did.
            saying = clientId
            let files = all.files(of: job)
            let ask = { (host: CoreHost) throws -> String in
                guard let gone = SendRules.gone(clientId: clientId, mark: mark, in: try host.writtenHere(since: Int64(job.at / 1000) - 3600, kind: job.kind ?? "chat")) else { throw NotGone() }
                return gone.id
            }
            let heard = { [self] (result: Result<String, Error>) in
                if case .success = result, !job.viewOnce { for file in files { StageFiles.give(file.id, file.parcels) } }
                line.async {
                    if case .success = result {
                        // As if it had gone this moment: the page finds it among the sent ones.
                        self.said(clientId, result)
                        return done(false)
                    }
                    self.saying = nil
                    self.regretted.remove(clientId)
                    var isGone = false
                    if case let .failure(error) = result { isGone = error is NotGone }
                    if isGone { self.remove(clientId) }
                    done(isGone)
                    self.go()
                }
            }
            if !CorePlugin.send(ask, done: heard) {
                saying = nil
                done(false)
            }
        }
    }

    /// The store doesn't have it.
    private struct NotGone: Error {}

    private func remove(_ clientId: String) {
        let gone = all.remove(clientId)
        write()
        for file in gone { clear(file) }
        // The server lets go of what's up already (or sweeps it within a day).
        let objects = gone.flatMap(\.parcels).compactMap { parcel in parcel.object.map { ["object": $0] as [String: Any] } }
        if !objects.isEmpty { asking.addOperation { SendJobs.linkHost(alone: false)?.discardUploads(objects) } }
    }

    /// Everything of a file that isn't written down any more.
    private func clear(_ file: SendFile) {
        chosen[file.id] = nil
        refetch.remove(file.id)
        loads.removeValue(forKey: file.id)?.stop()
        if filming?.id == file.id { filming?.shrinker.stop() }
        for parcel in file.parcels {
            stopUpload("\(file.id)/\(parcel.role)")
            if let journal { try? FileManager.default.removeItem(at: journal.sealed(parcel.name)) }
        }
        StageFiles.remove(file.id)
        paused.remove(file.id)
        held[file.id] = nil
        breaks[file.id] = nil
        unanswered[file.id] = nil
        rings[file.id] = nil
    }

    private func stopUpload(_ key: String) {
        ownOnes.remove(key)
        uploads.removeValue(forKey: key)?.cancel()
    }

    private func forget(_ id: String) {
        order.removeAll { $0 == id }
        guard let file = all.files.removeValue(forKey: id) else { return }
        clear(file)
    }

    // MARK: getting them ready (in the tray already)

    /// The picker's file is here.
    private func arrived(_ id: String, _ original: URL?) {
        loads[id] = nil
        guard let file = all.files[id] else { return StageFiles.remove(id) }
        guard let original else {
            // (Once more: the app may have been left in the middle of it.)
            if chosen[id] != nil, breaks[id] == nil {
                breaks[id] = 1
                if isShown { fetch(id) } else { refetch.insert(id) }
                return settle()
            }
            // The next picker asks iOS the old way: some files can only be had like that.
            DispatchQueue.main.async { PhotoPicker.asksOldWay = true }
            return failed(id, .unread)
        }
        chosen[id] = nil
        breaks[id] = nil
        if all.job(of: id) != nil { StageFiles.loosen(id, true) }
        moved(id, .load, 1)
        looking.addOperation { [self] in
            let folder = original.deletingLastPathComponent(), picture = folder.appendingPathComponent("thumb.jpg")
            if file.isFilm {
                let film = Result { try FilmShrinker.look(at: original) }
                _ = FilmShrinker.picture(of: original, edge: 900, to: picture)
                line.async { self.looked(id, film: film) }
            } else {
                _ = CoreHost.thumbnail(of: original, edge: 720, to: picture)
                let size = CoreHost.pictureSize(original)
                line.async { self.looked(id, photo: size, bytes: StageFiles.bytes(original)) }
            }
        }
    }

    private func looked(_ id: String, film: Result<SendRules.Film, Error>) {
        guard all.files[id] != nil else { return StageFiles.remove(id) }
        guard case let .success(film) = film else { return failed(id, .unread) }
        var out = film.bytes, shrinks = false
        switch SendRules.plan(film, for: all.files[id]?.use) {
        case let .refuse(why):
            // (Sent already: it says which film it is, at least.)
            all.files[id]?.width = film.width
            all.files[id]?.height = film.height
            all.files[id]?.duration = film.seconds
            return failed(id, why)
        case let .shrink(smaller):
            out = smaller.bytes
            shrinks = true
            all.files[id]?.width = smaller.width
            all.files[id]?.height = smaller.height
        case .keep:
            all.files[id]?.width = film.width
            all.files[id]?.height = film.height
        }
        all.files[id]?.duration = film.seconds
        all.files[id]?.mime = "video/mp4"
        all.files[id]?.shares = SendRules.Shares(isFilm: true, seconds: film.seconds, bytes: film.bytes, out: out, shrinks: shrinks)
        known(id)
    }

    private func looked(_ id: String, photo size: (width: Int, height: Int)?, bytes: Int64) {
        guard all.files[id] != nil else { return StageFiles.remove(id) }
        guard let size else { return failed(id, .unread) }
        let scale = min(1, Double(PhotoCleaner.edge) / Double(max(size.width, size.height, 1)))
        all.files[id]?.width = max(1, Int((Double(size.width) * scale).rounded()))
        all.files[id]?.height = max(1, Int((Double(size.height) * scale).rounded()))
        all.files[id]?.shares = SendRules.Shares(bytes: bytes, out: min(bytes, 1_500_000), shrinks: true)
        known(id)
    }

    /// Its picture, size and length are there: the page draws them, and it's made small.
    private func known(_ id: String) {
        all.files[id]?.at = SendPoint(.shrink)
        if all.job(of: id) != nil { write() }
        changed(id)
        go()
    }

    /// Starts what still has to be made small: photos beside each other, films one at a time, sent ones first.
    private func makeReady() {
        let sent = all.jobs.filter { $0.state != .failed }.flatMap(\.files)
        for id in sent + order {
            guard let file = all.files[id], file.at.step == .shrink || file.at.step == .clean, !working.contains(id), !paused.contains(id), held[id] == nil else { continue }
            if file.isFilm {
                // (Off the screen only what goes as it is: the encoder is gone.)
                guard filming == nil, isShown || file.asItIs else { continue }
                film(file)
            } else {
                photo(id)
            }
        }
    }

    private func photo(_ id: String) {
        guard let original = StageFiles.find(id, "original"), let folder = StageFiles.folder(id) else { return failed(id, .lost) }
        working.insert(id)
        photos.addOperation { [self] in
            let made = Result { try autoreleasepool { try PhotoCleaner.make(original, in: folder, name: "ready") } }
            line.async {
                self.working.remove(id)
                switch made {
                case let .success(photo): self.ready(id, mime: photo.mime, width: photo.width, height: photo.height, duration: nil)
                case let .failure(error): self.failed(id, SendJobs.isFull(error) ? .disk : (error as? PhotoCleaner.Trouble) == .tooBig ? .big : .unread)
                }
            }
        }
    }

    private struct Refused: Error { let why: SendRules.Why }

    /// The phone has no room left.
    private static func isFull(_ error: Error) -> Bool {
        var here: NSError? = error as NSError
        while let one = here {
            if one.domain == NSCocoaErrorDomain, one.code == CocoaError.Code.fileWriteOutOfSpace.rawValue { return true }
            if one.domain == NSPOSIXErrorDomain, one.code == Int(ENOSPC) { return true }
            here = one.userInfo[NSUnderlyingErrorKey] as? NSError
        }
        return false
    }

    private func film(_ file: SendFile) {
        let id = file.id
        guard let original = StageFiles.find(id, "original"), let folder = StageFiles.folder(id) else { return failed(id, .lost) }
        let shrinker = FilmShrinker()
        shrinker.isSilent = file.use == .backdrop
        filming = (id, shrinker)
        working.insert(id)
        var told = 0.0
        films.async { [self] in
            let made = Result {
                try SendJobs.make(original, in: folder, for: file.use, asItIs: file.asItIs, shrinker) { part in
                    guard part - told >= 0.01 || part >= 1 else { return }
                    told = part
                    self.line.async { self.moved(id, .shrink, part) }
                }
            }
            line.async { self.filmed(id, made) }
        }
    }

    /// One film, made as small as it has to be and without what it knows about the day, as `ready.*` in `folder`.
    private static func make(_ original: URL, in folder: URL, for use: SendRules.Use?, asItIs: Bool, _ shrinker: FilmShrinker, moved: @escaping (Double) -> Void) throws -> (url: URL, film: SendRules.Film) {
        let film = try FilmShrinker.look(at: original)
        /// Under a name nobody looks for until it's whole.
        func clean(_ from: URL, ending: String) throws -> URL? {
            let own = folder.appendingPathComponent("ready").appendingPathExtension(ending), part = own.appendingPathExtension("part")
            guard try FilmBoxes.clean(from, to: part) else { return nil }
            try? FileManager.default.removeItem(at: own)
            try FileManager.default.moveItem(at: part, to: own)
            return own
        }
        let ending = ["mov", "mp4", "m4v"].contains(original.pathExtension) ? original.pathExtension : "mov"
        let goal: SendRules.Smaller
        switch SendRules.plan(film, for: use) {
        case let .refuse(why): throw Refused(why: why)
        case .keep:
            if let own = try clean(original, ending: ending) { return (own, film) }
            // It can't be cleaned as it is: made anew.
            goal = SendRules.smaller(film)
        case let .shrink(smaller):
            if asItIs, use == nil || SendRules.goesAsItIs(bytes: film.bytes, for: use), let own = try clean(original, ending: ending) { return (own, film) }
            goal = smaller
        }
        let small = folder.appendingPathComponent("shrunk.mp4")
        defer { try? FileManager.default.removeItem(at: small) }
        do {
            try shrinker.shrink(original, to: small, goal, moved: moved)
            guard let own = try clean(small, ending: "mp4") else { throw FilmShrinker.Trouble.failed }
            var made = film
            made.width = goal.width
            made.height = goal.height
            return (own, made)
        } catch FilmShrinker.Trouble.failed {
            // Not made smaller: then the film itself, when it isn't too big for anybody.
            guard SendRules.goesAsItIs(bytes: film.bytes, for: use) else { throw Refused(why: .big) }
            guard let own = try clean(original, ending: ending) else { throw Refused(why: .unread) }
            return (own, film)
        }
    }

    private func filmed(_ id: String, _ made: Result<(url: URL, film: SendRules.Film), Error>) {
        working.remove(id)
        filming = nil
        guard all.files[id] != nil else { StageFiles.remove(id); return go() }
        switch made {
        case let .success(made):
            return ready(id, mime: StageFiles.mime(made.url), width: made.film.width, height: made.film.height, duration: made.film.seconds)
        case let .failure(error):
            if let refused = error as? Refused { return failed(id, refused.why) }
            if case .some(.unread) = error as? FilmShrinker.Trouble { return failed(id, .unread) }
            if SendJobs.isFull(error) { return failed(id, .disk) }
            // Stopped or broken off: again, from the start. On the screen a third time means it can't be done.
            if isShown, !paused.contains(id), all.files[id]?.asItIs != true {
                breaks[id, default: 0] += 1
                if breaks[id, default: 0] >= 3 { all.files[id]?.asItIs = true }
                hold(id, 1)
            } else if all.files[id]?.asItIs == true {
                // (Stopped so it can go as it is; if even that fails, it waits for the app.)
                breaks[id, default: 0] += 1
                if breaks[id, default: 0] > 4 { return failed(id, .unread) }
                if !isShown, breaks[id, default: 0] > 1 { paused.insert(id) }
            } else {
                paused.insert(id)
            }
        }
        go()
    }

    private func ready(_ id: String, mime: String, width: Int, height: Int, duration: Double?) {
        guard all.files[id] != nil else { StageFiles.remove(id); return go() }
        guard let url = StageFiles.find(id, "ready") else { return failed(id, .lost) }
        breaks[id] = nil
        let bytes = StageFiles.bytes(url)
        guard bytes > 0, bytes <= SendRules.maxBytes else { return failed(id, .big) }
        if let original = StageFiles.find(id, "original") { try? FileManager.default.removeItem(at: original) }
        all.files[id]?.mime = mime
        all.files[id]?.width = width
        all.files[id]?.height = height
        if let duration { all.files[id]?.duration = duration }
        if var shares = all.files[id]?.shares {
            let real = SendRules.Shares(bytes: 0, out: bytes, shrinks: false)
            (shares.seal, shares.up) = (real.seal, real.up)
            all.files[id]?.shares = shares
        }
        all.files[id]?.at = SendPoint(.seal)
        if all.job(of: id) != nil { StageFiles.loosen(id, true); write() } else { StageFiles.loosen(id, false) }
        changed(id)
        go()
    }

    private func failed(_ id: String, _ why: SendRules.Why) {
        if let job = all.job(of: id) {
            fail(job.clientId, why)
        } else if all.files[id] != nil {
            forget(id)
            tell?("pick", ["id": id, "state": "failed", "why": why.rawValue])
        }
        go()
    }

    // MARK: sealing, and the way up

    private func seal() {
        guard let journal else { return }
        for job in all.jobs where job.state != .failed {
            for file in all.files(of: job) where file.at.step == .seal && !working.contains(file.id) && held[file.id] == nil {
                guard let ready = StageFiles.find(file.id, "ready"), let folder = StageFiles.folder(file.id) else { fail(job.clientId, .lost); break }
                working.insert(file.id)
                sealing.async { [self] in
                    let made = Result { try SendJobs.seal(file, ready, folder, journal) }
                    line.async { self.sealed(file.id, made) }
                }
            }
        }
    }

    private static func seal(_ file: SendFile, _ ready: URL, _ folder: URL, _ journal: SendJournal) throws -> [SendParcel] {
        try FileManager.default.createDirectory(at: journal.folder, withIntermediateDirectories: true, attributes: [.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication])
        func one(_ role: String, _ plain: URL, mime: String, width: Int?, height: Int?) throws -> SendParcel {
            // A name of its own each time: a half-written one from before is never taken for it.
            let name = "\(file.id)-\(role)-\(UUID().uuidString.prefix(8))"
            let sealed = try CoreHost.seal(plain, to: journal.sealed(name))
            try? FileManager.default.setAttributes([.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication], ofItemAtPath: journal.sealed(name).path)
            return SendParcel(role: role, name: name, reference: sealed.reference, bytes: sealed.bytes, mime: mime, width: width, height: height)
        }
        var parcels = [try one("full", ready, mime: file.mime ?? StageFiles.mime(ready), width: file.width, height: file.height)]
        let small = folder.appendingPathComponent("small.jpg"), from = file.isFilm ? folder.appendingPathComponent("thumb.jpg") : ready
        if let size = CoreHost.thumbnail(of: from, to: small) {
            parcels.append(try one("thumb", small, mime: "image/jpeg", width: size.width, height: size.height))
        }
        return parcels
    }

    private func sealed(_ id: String, _ made: Result<[SendParcel], Error>) {
        working.remove(id)
        guard let job = all.job(of: id) else {
            if let journal { for parcel in (try? made.get()) ?? [] { try? FileManager.default.removeItem(at: journal.sealed(parcel.name)) } }
            return go()
        }
        switch made {
        case let .success(parcels):
            breaks[id] = nil
            all.files[id]?.parcels = parcels
            all.files[id]?.measure()
            // The plain ones are only the page's now; of something to see once nothing plain stays.
            if job.viewOnce { StageFiles.remove(id) } else { StageFiles.loosen(id, false) }
            write()
            changed(id)
        case let .failure(error):
            breaks[id, default: 0] += 1
            if (error as? MediaError) == .tooBig {
                fail(job.clientId, .big)
            } else if SendJobs.isFull(error) || breaks[id, default: 0] > 3 {
                fail(job.clientId, SendJobs.isFull(error) ? .disk : .failed)
            } else {
                hold(id, SendRules.wait(tries: breaks[id, default: 1]))
            }
        }
        go()
    }

    /// The parcels of messages that still go, with their files.
    private func carried(_ each: (SendJob, SendFile, SendParcel) -> Void) {
        for job in all.jobs where job.state != .failed {
            for file in all.files(of: job) where held[file.id] == nil { file.parcels.forEach { each(job, file, $0) } }
        }
    }

    private func change(_ id: String, _ role: String, _ how: (inout SendParcel) -> Void) {
        guard var file = all.files[id], let at = file.parcels.firstIndex(where: { $0.role == role }) else { return }
        how(&file.parcels[at])
        file.measure()
        all.files[id] = file
    }

    private func parcel(_ id: String, _ role: String) -> SendParcel? { all.files[id]?.parcels.first { $0.role == role } }

    private func askForLinks() {
        guard isOnline else { return }
        let alone = isUnseen
        carried { _, file, parcel in
            let key = "\(file.id)/\(parcel.role)"
            guard parcel.object == nil, !working.contains(key) else { return }
            working.insert(key)
            asking.addOperation { [self] in
                let asked = Result { () throws -> (object: String, link: SendParcel.Link) in
                    guard let host = SendJobs.linkHost(alone: alone) else { throw CoreHostError.notSignedIn }
                    return try host.askForLink(bytes: parcel.bytes)
                }
                line.async { self.linked(file.id, parcel, asked) }
            }
        }
    }

    private func linked(_ id: String, _ parcel: SendParcel, _ asked: Result<(object: String, link: SendParcel.Link), Error>) {
        working.remove("\(id)/\(parcel.role)")
        // (Taken back, or sealed anew, while the server thought about it.)
        let isWanted = self.parcel(id, parcel.role)?.name == parcel.name
        switch asked {
        case let .success(got):
            guard isWanted else {
                asking.addOperation { SendJobs.linkHost(alone: false)?.discardUploads([["object": got.object]]) }
                return go()
            }
            change(id, parcel.role) { $0.object = got.object; $0.link = got.link; $0.sent = 0 }
            unanswered[id] = nil
            goingOn(id)
            write()
            changed(id)
        case let .failure(error):
            guard isWanted else { return go() }
            // The page hasn't said who is signed in yet (`wake` comes then).
            if case CoreHostError.notSignedIn = error { hold(id, nil); return go() }
            var status = 500
            if case let .server(answer)? = error as? MediaError { status = answer }
            again(id, .link, role: parcel.role, status: status)
        }
        go()
    }

    /// The host that may ask for links: the page's, or, with no page there because iOS started the app by itself, one with
    /// the session kept on this phone while it still holds. It's never renewed here.
    private static func linkHost(alone: Bool) -> CoreHost? {
        if let host = CorePlugin.signedIn() { return host }
        guard alone, CorePlugin.current == nil, let session = try? SessionVault().read(), let token = session["accessToken"] as? String,
              let until = (session["accessExpiresAt"] as? String).flatMap(date), until.timeIntervalSinceNow > 30,
              let base = CoreHostConfig.extensionApiBase(allowedHosts: RustCore.allowedApiHosts),
              let host = try? CoreHost(config: .appExtension(apiBase: base)) else { return nil }
        host.token = token
        return host
    }

    private static func date(_ text: String) -> Date? {
        let format = ISO8601DateFormatter()
        format.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        if let date = format.date(from: text) { return date }
        format.formatOptions = [.withInternetDateTime]
        return format.date(from: text)
    }

    // MARK: iOS carries them

    /// Goes on without the app, and starts it when something is done.
    private lazy var background: URLSession = {
        let configuration = URLSessionConfiguration.background(withIdentifier: "love.ilov3u.app.sends")
        configuration.isDiscretionary = false
        configuration.sessionSendsLaunchEvents = true
        configuration.timeoutIntervalForResource = 6 * 3600
        let session = make(configuration)
        // What it carries from before the app was closed.
        session.getAllTasks { [self] tasks in
            for task in tasks {
                guard let name = Carried(task), let parcel = parcel(name.id, name.role), parcel.object == name.object, !parcel.isThere else { task.cancel(); continue }
                if uploads[name.key] == nil { uploads[name.key] = task }
            }
            isFound = true
            go()
        }
        return session
    }()
    /// Whether `background` has said what it still carries.
    private var isFound = false

    /// Starts at once, but only while the app is there: for the small ones.
    private lazy var quick: URLSession = {
        let configuration = URLSessionConfiguration.ephemeral
        configuration.waitsForConnectivity = false
        configuration.timeoutIntervalForRequest = 30
        return make(configuration)
    }()
    private static let quickBytes: Int64 = 4 * 1024 * 1024

    private func make(_ configuration: URLSessionConfiguration) -> URLSession {
        configuration.urlCache = nil
        configuration.httpCookieStorage = nil
        configuration.httpMaximumConnectionsPerHost = 4
        let queue = OperationQueue()
        queue.maxConcurrentOperationCount = 1
        queue.underlyingQueue = line
        return URLSession(configuration: configuration, delegate: self, delegateQueue: queue)
    }

    /// Which parcel a transfer carries, in its description: two ids of ours and nothing else.
    private struct Carried {
        let id: String
        let role: String
        let object: String
        var key: String { "\(id)/\(role)" }

        init?(_ task: URLSessionTask) {
            let parts = (task.taskDescription ?? "").split(separator: "/").map(String.init)
            guard parts.count == 3 else { return nil }
            id = parts[0]
            role = parts[1]
            object = parts[2]
        }
    }

    private func putUp() {
        guard let journal else { return }
        let now = SendJobs.now
        carried { _, file, parcel in
            let key = "\(file.id)/\(parcel.role)"
            guard uploads[key] == nil, let object = parcel.object, parcel.link != nil else { return }
            var fresh = parcel
            fresh.renew(now: now)
            guard fresh.object != nil else {
                // The link has run out, or the server will have cleared the file away.
                change(file.id, parcel.role) { $0 = fresh }
                return
            }
            guard !parcel.isThere, let link = parcel.link, let url = URL(string: link.url) else { return }
            let isQuick = isShown && parcel.bytes <= SendJobs.quickBytes
            let session = isQuick ? quick : background
            guard isQuick || isFound else { return }
            var request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData)
            request.httpMethod = link.method
            for (name, value) in link.headers { request.setValue(value, forHTTPHeaderField: name) }
            let task = session.uploadTask(with: request, fromFile: journal.sealed(parcel.name))
            task.taskDescription = "\(key)/\(object)"
            task.countOfBytesClientExpectsToSend = parcel.bytes
            uploads[key] = task
            if isQuick { ownOnes.insert(key) }
            task.resume()
        }
    }

    /// A step didn't work: again after a while, with a new link, or not (SendRules.after).
    private func again(_ id: String, _ step: SendStep, role: String? = nil, status: Int) {
        guard let job = all.job(of: id), job.state != .failed else { return }
        var tries = 0
        if status == 0 {
            unanswered[id, default: 0] += 1
            tries = unanswered[id, default: 1]
        } else {
            // (A session that ran out is nobody's failed try.)
            for n in all.files[id]?.parcels.indices ?? 0..<0 where status != 401 && (role == nil || all.files[id]?.parcels[n].role == role) { all.files[id]?.parcels[n].tries += 1 }
            tries = all.files[id]?.parcels.first { role == nil || $0.role == role }?.tries ?? SendRules.lastTry
        }
        switch SendRules.after(step, status: status, tries: tries, isOnline: isOnline) {
        case .there: if let role { isUp(id, role) }
        case .link:
            guard let role else { break }
            if let object = parcel(id, role)?.object { asking.addOperation { SendJobs.linkHost(alone: false)?.discardUploads([["object": object]]) } }
            change(id, role) { $0.forgetLink() }
        case let .rest(why, wait):
            rest(job.clientId, why)
            hold(id, wait)
        case let .fail(why): fail(job.clientId, why)
        }
        write()
        changed(id)
    }

    private func isUp(_ id: String, _ role: String) {
        change(id, role) { $0.thereAt = SendJobs.now; $0.sent = $0.bytes }
        unanswered[id] = nil
        goingOn(id)
        write()
        changed(id)
    }

    /// Something got through: it isn't resting any more.
    private func goingOn(_ id: String) {
        guard let job = all.job(of: id), job.state == .resting else { return }
        all.change(job.clientId) { $0.state = .going; $0.why = nil }
        dirtyJobs.insert(job.clientId)
    }

    // MARK: the item goes out

    private func say() {
        guard saying == nil, let job = all.nexts.first(where: { held[$0.clientId] == nil }) else { return }
        guard let body = try? all.body(of: job), let media = try? all.media(of: job) else { return fail(job.clientId, .failed) }
        let clientId = job.clientId, files = all.files(of: job), kind = job.kind ?? "chat"
        saying = clientId
        /// On the core's queue. Was it going out when the app went? Then the store knows whether it did.
        let write = { [self] (host: CoreHost) throws -> String in
            if let mark = job.mark, let gone = SendRules.gone(clientId: clientId, mark: mark, in: try host.writtenHere(since: Int64(job.at / 1000) - 3600, kind: kind)) { return gone.id }
            let mark = try host.newestPlace()
            try line.sync { try self.mark(clientId, mark) }
            return try host.core.send(kind: kind, json: body, media: media, visibleAt: nil, viewOnce: job.viewOnce)
        }
        let done = { [self] (result: Result<String, Error>) in
            // Before the page hears of the item: its own files are where they're looked for.
            if case .success = result, !job.viewOnce { for file in files { StageFiles.give(file.id, file.parcels) } }
            line.async { self.said(clientId, result) }
        }
        if CorePlugin.send(write, done: done) { return }
        // No page: only when iOS started the app by itself, the way a notification's reply goes. Otherwise the page is on its way.
        guard isUnseen, CorePlugin.current == nil else {
            saying = nil
            return hold(clientId, nil)
        }
        alone.async {
            done(Result {
                guard let host = RustCore.extensionHost() else { throw CoreHostError.notSignedIn }
                let id = try write(host)
                // It's in the store now: what doesn't go at once goes when the app next runs.
                _ = try? host.sendQueued(itemId: id)
                return id
            })
        }
    }

    /// "Going out now", written down before it does.
    private func mark(_ clientId: String, _ place: Int64) throws {
        guard all.job(clientId) != nil, let journal else { throw CocoaError(.userCancelled) }
        all.change(clientId) { $0.mark = place }
        try journal.write(all)
    }

    private func said(_ clientId: String, _ result: Result<String, Error>) {
        saying = nil
        let isRegretted = regretted.remove(clientId) != nil
        guard let job = all.job(clientId) else { return go() }
        switch result {
        case let .success(id):
            let files = all.finish(clientId, as: id)
            write()
            for file in files {
                for parcel in file.parcels { if let journal { try? FileManager.default.removeItem(at: journal.sealed(parcel.name)) } }
                // (The page still shows it from here until it starts again.)
                if job.viewOnce { StageFiles.remove(file.id) }
            }
            dirtyJobs.remove(clientId)
            tell?("sent", ["clientId": clientId, "id": id])
        case let .failure(error):
            // Nothing went into the store.
            all.change(clientId) { $0.mark = nil; $0.tries += 1 }
            if isRegretted { remove(clientId); return go() }
            let isLocked: Bool
            switch error {
            case CoreHostError.notSignedIn, CoreHostError.noStore, CoreError.Locked: isLocked = true
            default: isLocked = false
            }
            if isLocked {
                rest(clientId, .locked)
                hold(clientId, nil)
            } else if job.tries + 1 >= SendRules.lastTry {
                fail(clientId, .failed)
            } else {
                hold(clientId, SendRules.wait(tries: job.tries + 1))
            }
            write()
        }
        go()
    }

    // MARK: what is next

    /// Looks at everything once and starts what can be started. Called after every change; does nothing twice.
    private func go() {
        guard open() else { return settle() }
        makeReady()
        seal()
        putUp()
        askForLinks()
        say()
        flush()
        settle()
    }

    /// Not now: in `wait` seconds, or, without, when something changes (`wakeAll`).
    private func hold(_ key: String, _ wait: Double?) {
        turn += 1
        let mine = turn
        held[key] = mine
        guard let wait else { return }
        line.asyncAfter(deadline: .now() + wait) { [self] in
            guard held[key] == mine else { return }
            held[key] = nil
            go()
        }
    }

    private func rest(_ clientId: String, _ why: SendRules.Why) {
        all.change(clientId) { $0.state = .resting; $0.why = why }
        dirtyJobs.insert(clientId)
    }

    private func fail(_ clientId: String, _ why: SendRules.Why) {
        all.fail(clientId, why)
        for id in all.job(clientId)?.files ?? [] {
            if filming?.id == id { filming?.shrinker.stop() }
            for role in ["full", "thumb"] { stopUpload("\(id)/\(role)") }
        }
        write()
        dirtyJobs.insert(clientId)
    }

    private func write() { try? journal?.write(all) }

    /// Off the screen: iOS may put the app to sleep as soon as only its own transfers are left.
    private func settle() {
        guard awake != nil || eventsDone != nil else { return }
        let sent = Set(all.jobs.flatMap(\.files))
        let isBusy = saying != nil || working.contains { key in sent.contains(key) || key.contains("/") }
            || all.jobs.contains { job in job.files.contains { loads[$0] != nil } }
            || !ownOnes.isEmpty
        guard !isBusy else { return }
        if hasEvents, let eventsDone {
            self.eventsDone = nil
            hasEvents = false
            DispatchQueue.main.async(execute: eventsDone)
        }
        guard !isShown, eventsDone == nil else { return }
        awake?.end()
        awake = nil
    }

    // MARK: telling the page

    private func moved(_ id: String, _ step: SendStep, _ part: Double) {
        guard let file = all.files[id], file.at.step <= step else { return }
        all.files[id]?.at = SendPoint(step, max(part, file.at.step == step ? file.at.part : 0))
        changed(id)
        flush()
    }

    private func changed(_ id: String) {
        if let job = all.job(of: id) { all.measure(job.clientId); dirtyJobs.insert(job.clientId) } else { dirtyPicks.insert(id) }
    }

    /// At most eight times a second, only what changed.
    private func flush() {
        guard !isFlushing, !dirtyJobs.isEmpty || !dirtyPicks.isEmpty else { return }
        isFlushing = true
        line.asyncAfter(deadline: .now() + 0.125) { [self] in
            isFlushing = false
            let jobs = dirtyJobs, picks = dirtyPicks
            dirtyJobs = []
            dirtyPicks = []
            for id in picks { if let file = all.files[id], all.job(of: id) == nil { tell?("pick", said(file)) } }
            for job in all.jobs where jobs.contains(job.clientId) { tell?("job", said(job)) }
        }
    }

    private func said(_ file: SendFile) -> [String: Any] {
        var out: [String: Any] = ["id": file.id, "type": file.isFilm ? "video" : "image", "state": file.isReady ? "ready" : "loading"]
        let ring = file.isReady ? 100 : SendRules.readying(file.shares, file.at, shown: rings[file.id] ?? 0)
        rings[file.id] = ring
        out["progress"] = ring
        if let width = file.width, let height = file.height { out["width"] = width; out["height"] = height }
        if let duration = file.duration { out["duration"] = duration }
        if let mime = file.mime { out["mime"] = mime }
        if StageFiles.find(file.id, "thumb") != nil { out["thumb"] = "\(MediaScheme.scheme)://stage/\(file.id)/thumb" }
        if file.isReady, StageFiles.find(file.id, "ready") != nil { out["full"] = "\(MediaScheme.scheme)://stage/\(file.id)/full" }
        return out
    }

    private func said(_ job: SendJob) -> [String: Any] {
        var out: [String: Any] = ["clientId": job.clientId, "state": job.state.rawValue, "progress": job.shown]
        if let why = job.why { out["why"] = why.rawValue } else { out["why"] = NSNull() }
        if let kind = job.kind { out["kind"] = kind }
        if let item = job.item { out["id"] = item }
        out["files"] = all.files(of: job).map { file in said(file).merging(["progress": job.shown]) { _, ring in ring } }
        return out
    }
}

// MARK: the transfers' own events (on `line`)

extension SendJobs: URLSessionDataDelegate {
    func urlSession(_ session: URLSession, task: URLSessionTask, didSendBodyData bytesSent: Int64, totalBytesSent: Int64, totalBytesExpectedToSend: Int64) {
        guard let name = Carried(task), let parcel = parcel(name.id, name.role), parcel.object == name.object, !parcel.isThere else { return }
        change(name.id, name.role) { $0.sent = min(totalBytesSent, $0.bytes) }
        goingOn(name.id)
        changed(name.id)
        flush()
    }

    func urlSession(_ session: URLSession, dataTask: URLSessionDataTask, didReceive data: Data) {
        let key = ObjectIdentifier(dataTask)
        if answers[key, default: Data()].count < 4096 { answers[key, default: Data()].append(data.prefix(4096)) }
    }

    func urlSession(_ session: URLSession, task: URLSessionTask, didCompleteWithError error: Error?) {
        let answer = answers.removeValue(forKey: ObjectIdentifier(task))
        defer { go() }
        guard let name = Carried(task), let parcel = parcel(name.id, name.role), parcel.object == name.object, !parcel.isThere else { return }
        // (Another transfer carries it by now.)
        if let mine = uploads[name.key], mine !== task { return }
        uploads[name.key] = nil
        let isOwn = ownOnes.remove(name.key) != nil
        var status = error == nil ? (task.response as? HTTPURLResponse)?.statusCode ?? 0 : 0
        if (200..<300).contains(status) { return isUp(name.id, name.role) }
        // Closed by hand while iOS carried it, or left while the app did: just again.
        if status == 0, (error as? URLError)?.code == .cancelled || (isOwn && !isShown) { return }
        if status == 400, let words = answer.map({ String(decoding: $0, as: UTF8.self) }), words.contains("Duplicate") || words.contains("already exists") { status = 409 }
        again(name.id, .up, role: name.role, status: status)
    }

    func urlSessionDidFinishEvents(forBackgroundURLSession session: URLSession) {
        hasEvents = true
        settle()
    }
}

/// Time to finish something after the app left the screen: a few dozen seconds, no more. `tired` when iOS wants it back.
private final class Awake: @unchecked Sendable {
    private let lock = NSLock()
    private var id = UIBackgroundTaskIdentifier.invalid

    init(tired: @escaping () -> Void) {
        let mine = UIApplication.shared.beginBackgroundTask(withName: "sends") { [weak self] in
            tired()
            self?.end()
        }
        lock.withLock { id = mine }
    }

    func end() {
        let mine = lock.withLock { () -> UIBackgroundTaskIdentifier in
            defer { id = .invalid }
            return id
        }
        if mine != .invalid { UIApplication.shared.endBackgroundTask(mine) }
    }

    deinit { end() }
}
