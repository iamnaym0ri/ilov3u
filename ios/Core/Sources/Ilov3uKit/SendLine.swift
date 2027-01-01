import Foundation

/// The messages on their way and their photos and films (the app's SendJobs.swift): one line, in the order they were sent.
/// This is only what's written down and what follows from it; whoever does the work asks here what is next. No file, network
/// or screen, so the tests can close the app at every step.
///
/// After an update the app reads what the one before wrote down: each type's `init(from:)` has a first value for everything
/// that isn't there. A new field needs its line there too (SendLineTests.testAnOlderJournalIsReadToo).

/// One sealed file of a photo or a film: itself ("full"), or its small picture ("thumb").
public struct SendParcel: Codable, Equatable {
    public struct Link: Codable, Equatable {
        public let url: String
        public let method: String
        public let headers: [String: String]
        /// When the server gave it, in seconds since 1970.
        public let at: Double

        public init(url: String, method: String, headers: [String: String], at: Double) {
            self.url = url
            self.method = method
            self.headers = headers
            self.at = at
        }
    }

    public let role: String
    /// The sealed file's name, beside the journal.
    public let name: String
    /// Its key, hash and sizes, as the core gave them. Never leaves the phone but inside the sealed message.
    public let reference: String
    public let bytes: Int64
    public let mime: String
    public let width: Int?
    public let height: Int?
    /// Where it goes: the server's name for it, and the link.
    public var object: String?
    public var link: Link?
    /// How much of it is up, and since when all of it is.
    public var sent: Int64 = 0
    public var thereAt: Double?
    public var tries = 0

    public init(role: String, name: String, reference: String, bytes: Int64, mime: String, width: Int?, height: Int?) {
        self.role = role
        self.name = name
        self.reference = reference
        self.bytes = bytes
        self.mime = mime
        self.width = width
        self.height = height
    }

    public init(from decoder: Decoder) throws {
        let all = try decoder.container(keyedBy: CodingKeys.self)
        role = try all.decode(String.self, forKey: .role)
        name = try all.decode(String.self, forKey: .name)
        reference = try all.decode(String.self, forKey: .reference)
        bytes = try all.decode(Int64.self, forKey: .bytes)
        mime = try all.decodeIfPresent(String.self, forKey: .mime) ?? "application/octet-stream"
        width = try all.decodeIfPresent(Int.self, forKey: .width)
        height = try all.decodeIfPresent(Int.self, forKey: .height)
        object = try all.decodeIfPresent(String.self, forKey: .object)
        link = try all.decodeIfPresent(Link.self, forKey: .link)
        sent = try all.decodeIfPresent(Int64.self, forKey: .sent) ?? 0
        thereAt = try all.decodeIfPresent(Double.self, forKey: .thereAt)
        tries = try all.decodeIfPresent(Int.self, forKey: .tries) ?? 0
    }

    public var isThere: Bool { thereAt != nil }
}

/// A photo or a film that was chosen: in the tray, or in a message on its way.
public struct SendFile: Codable, Equatable {
    public let id: String
    public let isFilm: Bool
    public var at: SendPoint
    /// Where it was when the message was sent: the ring counts from there.
    public var from: SendPoint?
    public var shares: SendRules.Shares
    /// Known once it's here: its size, its length, what it is.
    public var width: Int?
    public var height: Int?
    public var duration: Double?
    public var mime: String?
    /// Goes without being made smaller (it couldn't be, or the app was left meanwhile).
    public var asItIs = false
    /// What it was picked for, when not for a message.
    public var use: SendRules.Use?
    public var parcels: [SendParcel] = []

    public init(id: String, isFilm: Bool) {
        self.id = id
        self.isFilm = isFilm
        at = SendPoint(.load)
        shares = SendRules.Shares(isFilm: isFilm)
    }

    public init(from decoder: Decoder) throws {
        let all = try decoder.container(keyedBy: CodingKeys.self)
        id = try all.decode(String.self, forKey: .id)
        isFilm = try all.decode(Bool.self, forKey: .isFilm)
        at = try all.decodeIfPresent(SendPoint.self, forKey: .at) ?? SendPoint(.load)
        from = try all.decodeIfPresent(SendPoint.self, forKey: .from)
        shares = try all.decodeIfPresent(SendRules.Shares.self, forKey: .shares) ?? SendRules.Shares(isFilm: isFilm)
        width = try all.decodeIfPresent(Int.self, forKey: .width)
        height = try all.decodeIfPresent(Int.self, forKey: .height)
        duration = try all.decodeIfPresent(Double.self, forKey: .duration)
        mime = try all.decodeIfPresent(String.self, forKey: .mime)
        asItIs = try all.decodeIfPresent(Bool.self, forKey: .asItIs) ?? false
        use = try all.decodeIfPresent(SendRules.Use.self, forKey: .use)
        parcels = try all.decodeIfPresent([SendParcel].self, forKey: .parcels) ?? []
    }

    /// Ready to be sealed: made small and cleaned.
    public var isReady: Bool { at.step > .clean }
    public var isThere: Bool { at.step == .there }

    /// Its place on the way up, from its parcels: the link, then how much has gone, then there.
    public mutating func measure() {
        guard !parcels.isEmpty else { return }
        if parcels.allSatisfy(\.isThere) { at = SendPoint(.there); return }
        let all = parcels.reduce(0) { $0 + $1.bytes }
        let gone = parcels.reduce(0) { $0 + ($1.isThere ? $1.bytes : min($1.sent, $1.bytes)) }
        if gone == 0, parcels.contains(where: { $0.object == nil }) { at = SendPoint(.link); return }
        at = SendPoint(.up, all > 0 ? Double(gone) / Double(all) : 0)
    }
}

/// One message on its way.
public struct SendJob: Codable, Equatable {
    public enum State: String, Codable { case going, resting, failed }

    public let clientId: String
    /// The chat item as the page made it (JSON).
    public let body: String
    public let viewOnce: Bool
    /// The page's own words about it, given back as they were.
    public let note: String
    /// When it was sent, in milliseconds.
    public let at: Double
    /// Its photos and films, in the order of their part. None: words right behind the message before.
    public let files: [String]
    public var state = State.going
    public var why: SendRules.Why?
    public var shown = 0.0
    /// Written down right before the item goes out: the newest place in this phone's store then.
    public var mark: Int64?
    public var tries = 0
    /// What kind of item it becomes, when it isn't a message ("media": a file that something else names, the shrine's film).
    public var kind: String?
    /// The item it became, while the page still has to hear of it.
    public var item: String?

    public init(clientId: String, body: String, viewOnce: Bool, note: String, at: Double, files: [String]) {
        self.clientId = clientId
        self.body = body
        self.viewOnce = viewOnce
        self.note = note
        self.at = at
        self.files = files
    }

    public init(from decoder: Decoder) throws {
        let all = try decoder.container(keyedBy: CodingKeys.self)
        clientId = try all.decode(String.self, forKey: .clientId)
        body = try all.decode(String.self, forKey: .body)
        viewOnce = try all.decodeIfPresent(Bool.self, forKey: .viewOnce) ?? false
        note = try all.decodeIfPresent(String.self, forKey: .note) ?? "{}"
        at = try all.decodeIfPresent(Double.self, forKey: .at) ?? 0
        files = try all.decodeIfPresent([String].self, forKey: .files) ?? []
        state = try all.decodeIfPresent(State.self, forKey: .state) ?? .going
        why = try all.decodeIfPresent(SendRules.Why.self, forKey: .why)
        shown = try all.decodeIfPresent(Double.self, forKey: .shown) ?? 0
        mark = try all.decodeIfPresent(Int64.self, forKey: .mark)
        tries = try all.decodeIfPresent(Int.self, forKey: .tries) ?? 0
        kind = try all.decodeIfPresent(String.self, forKey: .kind)
        item = try all.decodeIfPresent(String.self, forKey: .item)
    }
}

public struct SendLine: Codable, Equatable {
    public var jobs: [SendJob] = []
    /// Every photo and film, by its id: the messages' and the tray's.
    public var files: [String: SendFile] = [:]
    /// Gone already, but the page still has to write down what they became (`heard`). Never a message.
    public var made: [SendJob]?

    public init() {}

    public init(from decoder: Decoder) throws {
        let all = try decoder.container(keyedBy: CodingKeys.self)
        jobs = try all.decodeIfPresent([SendJob].self, forKey: .jobs) ?? []
        files = try all.decodeIfPresent([String: SendFile].self, forKey: .files) ?? [:]
        made = try all.decodeIfPresent([SendJob].self, forKey: .made)
    }

    // MARK: asking

    public func job(_ clientId: String) -> SendJob? { jobs.first { $0.clientId == clientId } }
    public func job(of file: String) -> SendJob? { jobs.first { $0.files.contains(file) } }
    public func files(of job: SendJob) -> [SendFile] { job.files.compactMap { files[$0] } }
    /// In the tray, not sent.
    public var tray: [String] { files.keys.filter { job(of: $0) == nil }.sorted() }

    /// The message whose item may go out now: everything of it is up, and none before it still wants to go. One that failed
    /// holds nobody up.
    public var next: SendJob? { nexts.first }

    /// The same for each kind: what isn't a message has a line of its own, and neither waits for the other.
    public var nexts: [SendJob] {
        var kinds: Set<String> = []
        return jobs.filter { job in
            guard job.state != .failed, kinds.insert(job.kind ?? "chat").inserted, job.state == .going else { return false }
            let mine = files(of: job)
            return mine.count == job.files.count && mine.allSatisfy(\.isThere)
        }
    }

    /// What's written down: the messages and their files. A tray is gone when the app is.
    public var lasting: SendLine {
        var out = self
        let sent = Set(jobs.flatMap(\.files))
        out.files = files.filter { sent.contains($0.key) }
        return out
    }

    /// The files the item names (its media), with each one's reference.
    public func media(of job: SendJob) throws -> String? {
        guard !job.files.isEmpty else { return nil }
        var entries: [[String: Any]] = []
        for (part, id) in job.files.enumerated() {
            guard let file = files[id], file.isThere, !file.parcels.isEmpty else { throw MediaError.noFile }
            for parcel in file.parcels {
                guard let object = parcel.object else { throw MediaError.noFile }
                var entry: [String: Any] = ["role": parcel.role, "part": part, "mime": parcel.mime, "object": object]
                entry["ref"] = try JSONSerialization.jsonObject(with: Data(parcel.reference.utf8))
                if let width = parcel.width { entry["width"] = width }
                if let height = parcel.height { entry["height"] = height }
                if parcel.role == "full", let duration = file.duration { entry["duration"] = duration }
                entries.append(entry)
            }
        }
        return String(decoding: try JSONSerialization.data(withJSONObject: ["files": entries]), as: UTF8.self)
    }

    /// The item's words, with what each photo and film turned out to be.
    public func body(of job: SendJob) throws -> String {
        guard !job.files.isEmpty, job.kind == nil else { return job.body }
        guard var body = try JSONSerialization.jsonObject(with: Data(job.body.utf8)) as? [String: Any] else { throw CoreHostError.badInput("body must be an object") }
        var album = body["album"] as? [[String: Any]] ?? []
        for (part, id) in job.files.enumerated() {
            guard let file = files[id] else { continue }
            var entry: [String: Any] = part < album.count ? album[part] : ["part": part]
            entry["type"] = file.isFilm ? "video" : "image"
            if let width = file.width, let height = file.height { entry["width"] = width; entry["height"] = height }
            if let mime = file.mime { entry["mime"] = mime }
            if file.isFilm, let duration = file.duration { entry["duration"] = (duration * 10).rounded() / 10 }
            if part < album.count { album[part] = entry } else { album.append(entry) }
        }
        body["album"] = album
        return String(decoding: try JSONSerialization.data(withJSONObject: body), as: UTF8.self)
    }

    // MARK: changing

    public mutating func add(_ job: SendJob) {
        for id in job.files {
            let at = files[id]?.at
            files[id]?.from = at
        }
        jobs.append(job)
        measure(job.clientId)
    }

    public mutating func change(_ clientId: String, _ how: (inout SendJob) -> Void) {
        guard let at = jobs.firstIndex(where: { $0.clientId == clientId }) else { return }
        how(&jobs[at])
    }

    /// The message's ring, from its files. Never back.
    public mutating func measure(_ clientId: String) {
        guard let at = jobs.firstIndex(where: { $0.clientId == clientId }), jobs[at].state != .failed, !jobs[at].files.isEmpty else { return }
        let mine = files(of: jobs[at]).map { (shares: $0.shares, at: $0.at, from: $0.from ?? SendPoint(.load)) }
        jobs[at].shown = SendRules.ring(mine, shown: jobs[at].shown)
    }

    public mutating func fail(_ clientId: String, _ why: SendRules.Why) {
        change(clientId) { $0.state = .failed; $0.why = why }
    }

    /// "try again": from where each file is, on a new ring.
    public mutating func again(_ clientId: String) {
        guard let job = job(clientId) else { return }
        for id in job.files {
            let at = files[id]?.at
            files[id]?.from = at
            for n in files[id]?.parcels.indices ?? 0..<0 { files[id]?.parcels[n].tries = 0 }
        }
        change(clientId) { $0.state = .going; $0.why = nil; $0.shown = 0; $0.tries = 0 }
    }

    /// The message and what's only its own; returns the files that go with it.
    @discardableResult
    public mutating func remove(_ clientId: String) -> [SendFile] {
        guard let at = jobs.firstIndex(where: { $0.clientId == clientId }) else { return [] }
        return jobs.remove(at: at).files.compactMap { files.removeValue(forKey: $0) }
    }

    /// It went, as `item`; returns the files that are done with. What isn't a message stays known until the page has heard.
    @discardableResult
    public mutating func finish(_ clientId: String, as item: String) -> [SendFile] {
        if var done = self.job(clientId), done.kind != nil {
            done.item = item
            made = (made ?? []) + [done]
        }
        return remove(clientId)
    }

    /// Taking one back. One that was marked as "going out now" when the app was closed may have gone: the store is asked first
    /// (SendRules.gone), or it would be called taken back and still arrive.
    public enum Back: Equatable { case unknown, now, ask(mark: Int64) }

    public func back(_ clientId: String) -> Back {
        guard let job = self.job(clientId) else { return .unknown }
        return job.mark.map { .ask(mark: $0) } ?? .now
    }

    /// What an earlier app wrote down and this one can read again: before everything else, without what's known already.
    mutating func takeUp(_ older: SendLine) {
        jobs = older.jobs.filter { self.job($0.clientId) == nil } + jobs
        files.merge(older.files) { mine, _ in mine }
        let both = (older.made ?? []) + (made ?? [])
        made = both.isEmpty ? nil : both
    }

    /// The page has written down what it became.
    public mutating func heard(_ clientId: String) {
        let left = (made ?? []).filter { $0.clientId != clientId }
        made = left.isEmpty ? nil : left
    }

    /// What is really left of a file on the phone when the app starts.
    public struct Left {
        public let original: Bool
        public let ready: Bool
        /// Whether the sealed file with this name is whole.
        public let sealed: (SendParcel) -> Bool

        public init(original: Bool, ready: Bool, sealed: @escaping (SendParcel) -> Bool) {
            self.original = original
            self.ready = ready
            self.sealed = sealed
        }
    }

    /// After a start: everything a file had that isn't there any more is dropped, and its step follows from what's left.
    /// `now` in seconds.
    public mutating func comeBack(_ left: (String) -> Left, now: Double) {
        for job in jobs {
            // (One that failed keeps its own reason.)
            let isLost = { (line: inout SendLine) in if job.state != .failed { line.fail(job.clientId, .lost) } }
            for id in job.files {
                guard var file = files[id] else { isLost(&self); continue }
                let here = left(id)
                if !file.parcels.isEmpty, file.parcels.allSatisfy(here.sealed) {
                    for n in file.parcels.indices {
                        file.parcels[n].sent = 0
                        file.parcels[n].renew(now: now)
                    }
                    file.measure()
                } else if here.ready, file.isReady {
                    file.parcels = []
                    file.at = SendPoint(.seal)
                } else if here.original {
                    file.parcels = []
                    file.at = SendPoint(.shrink)
                } else {
                    file.parcels = []
                    file.at = SendPoint(.load)
                    isLost(&self)
                }
                files[id] = file
            }
            // What rested asks again; what failed waits for the person.
            if self.job(job.clientId)?.state == .resting { change(job.clientId) { $0.state = .going; $0.why = nil } }
            measure(job.clientId)
        }
    }
}

extension SendParcel {
    /// A link that has run out is asked for again, and so is one whose file the server will have cleared away.
    public mutating func renew(now: Double) {
        if let thereAt {
            guard now - thereAt > SendRules.thereSeconds else { return }
        } else {
            guard let link, now - link.at > SendRules.linkSeconds else { return }
        }
        forgetLink()
    }

    public mutating func forgetLink() {
        object = nil
        link = nil
        thereAt = nil
        sent = 0
    }
}

/// Where the line is written down: a folder of the app's own, readable once the phone was unlocked after a restart (a film
/// may finish while it lies locked), never in a backup, with the sealed files beside it.
public struct SendJournal {
    public let folder: URL
    private var file: URL { folder.appendingPathComponent("jobs.json") }
    private var aside: URL { folder.appendingPathComponent("jobs-aside.json") }
    /// So long one that can't be read waits for an app that can.
    static let asideSeconds: Double = 30 * 86_400

    public init(folder: URL) { self.folder = folder }

    /// The app's own.
    public static func own() throws -> SendJournal {
        let support = try FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
        return SendJournal(folder: support.appendingPathComponent("Sends", isDirectory: true))
    }

    public var isThere: Bool { FileManager.default.fileExists(atPath: file.path) }

    /// One lies there that this app can't read: until then nothing may be cleared away, it may belong to one of its messages.
    public var hasAside: Bool { FileManager.default.fileExists(atPath: aside.path) }

    /// What was written down; an empty line when nothing was. Throws when it can't be read now (the phone wasn't unlocked
    /// yet since it started): then nothing may be written either.
    ///
    /// One that doesn't make sense (from another version of the app, or broken) isn't "nothing": it's set aside with its files
    /// left alone, and every start tries it again.
    public func read(now: Date = Date()) throws -> SendLine {
        let fm = FileManager.default
        var line = SendLine()
        if isThere {
            let data = try Data(contentsOf: file)
            if let written = try? JSONDecoder().decode(SendLine.self, from: data) {
                line = written
            } else {
                try? fm.removeItem(at: aside)
                try fm.moveItem(at: file, to: aside)
            }
        }
        guard hasAside, let data = try? Data(contentsOf: aside) else { return line }
        if let older = try? JSONDecoder().decode(SendLine.self, from: data) {
            line.takeUp(older)
            try write(line)
            try? fm.removeItem(at: aside)
        } else if let since = (try? fm.attributesOfItem(atPath: aside.path))?[.modificationDate] as? Date, now.timeIntervalSince(since) > SendJournal.asideSeconds {
            try? fm.removeItem(at: aside)
        }
        return line
    }

    public func write(_ line: SendLine) throws {
        let lasting = line.lasting
        if lasting.jobs.isEmpty, lasting.made == nil {
            if isThere { try FileManager.default.removeItem(at: file) }
            return
        }
        try CoreHost.prepare(directory: folder)
        try JSONEncoder().encode(lasting).write(to: file, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
    }

    /// A sealed file's place.
    public func sealed(_ name: String) -> URL { folder.appendingPathComponent(name) }

    /// Sealed files no message names go. None while there's a line that couldn't be read.
    public func tidy(_ line: SendLine) {
        guard !hasAside else { return }
        let known = Set(line.files.values.flatMap { $0.parcels.map(\.name) })
        for name in (try? FileManager.default.contentsOfDirectory(atPath: folder.path)) ?? [] where name != "jobs.json" && !known.contains(name) {
            try? FileManager.default.removeItem(at: sealed(name))
        }
    }

    public func forget() { try? FileManager.default.removeItem(at: folder) }
}
