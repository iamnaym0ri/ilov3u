import Foundation

/// The rules photos and films are sent by (the app's SendJobs.swift): how small a film gets, how far the one ring is, when
/// something is tried again and when it isn't, and what goes on after the app was closed. Nothing here touches a file, the
/// network or the screen. The page's lab plays by the same ones (lab/sendRules.js), and scripts/test-send-rules.mjs holds the
/// numbers of the two against each other.
public enum SendRules {
    // MARK: how small a film gets

    public struct Goal: Equatable {
        /// The longer side, in pixels.
        public let side: Int
        public let bps: Int
        public let fps: Double
    }

    public static let short = Goal(side: 1920, bps: 5_000_000, fps: 60)
    public static let longer = Goal(side: 1280, bps: 2_500_000, fps: 30)
    public static let shortSeconds: Double = 60
    public static let limitSeconds: Double = 300
    /// A film cut to five minutes is often a few frames over.
    public static let graceSeconds: Double = 1
    public static let audioBps = 128_000
    /// This much over the goal is still fine as it is.
    public static let slack = 1.15
    public static let lowestBps = 800_000
    /// The core's limit, and what goes as it is when the app is left in the middle of shrinking.
    public static let maxBytes: Int64 = 200 * 1024 * 1024
    public static let leftBytes: Int64 = 60 * 1024 * 1024

    /// A film as it was chosen: its size the way it's looked at (turned), `isPlain` false for a codec not every iPhone plays.
    public struct Film: Equatable {
        public var seconds: Double
        public var width: Int
        public var height: Int
        public var bytes: Int64
        public var fps: Double
        public var isHDR: Bool
        public var isPlain: Bool

        public init(seconds: Double, width: Int, height: Int, bytes: Int64, fps: Double = 30, isHDR: Bool = false, isPlain: Bool = true) {
            self.seconds = seconds
            self.width = width
            self.height = height
            self.bytes = bytes
            self.fps = fps
            self.isHDR = isHDR
            self.isPlain = isPlain
        }
    }

    /// Why something can't go. The page has the words for each.
    public enum Why: String, Codable {
        case long, big, unread
        case offline, locked, lost, disk, failed
        case noRoom = "no_room"
    }

    public struct Smaller: Equatable {
        public let width: Int
        public let height: Int
        public let bps: Int
        public let fps: Double
        /// About how many bytes it will be.
        public let bytes: Int64
    }

    public enum Plan: Equatable {
        case keep
        case shrink(Smaller)
        case refuse(Why)
    }

    public static func plan(_ film: Film) -> Plan {
        guard film.seconds > 0, film.width > 0, film.height > 0 else { return .refuse(.unread) }
        guard film.seconds <= limitSeconds + graceSeconds else { return .refuse(.long) }
        let goal = film.seconds <= shortSeconds + graceSeconds ? short : longer
        let side = max(film.width, film.height)
        let rate = Double(film.bytes) * 8 / film.seconds
        if film.isPlain, !film.isHDR, side <= goal.side, rate <= Double(goal.bps + audioBps) * slack { return .keep }
        return .shrink(smaller(film, goal: goal))
    }

    /// How a film gets smaller; also for one that would be fine as it is but can't be cleaned as it is.
    public static func smaller(_ film: Film, goal: Goal? = nil) -> Smaller {
        let goal = goal ?? (film.seconds <= shortSeconds + graceSeconds ? short : longer)
        let scale = min(1, Double(goal.side) / Double(max(film.width, film.height, 1)))
        let width = even(Double(film.width) * scale), height = even(Double(film.height) * scale)
        // Fewer pixels need less; never more than it had.
        let share = pow(min(1, Double(width * height) / (Double(goal.side * goal.side) * 0.5625)), 0.75)
        let rate = film.isHDR ? Double.infinity : Double(film.bytes) * 8 / max(film.seconds, 0.1)
        let bps = Int(max(Double(lowestBps), min(Double(goal.bps) * share, rate)).rounded())
        return Smaller(width: width, height: height, bps: bps, fps: min(film.fps > 0 ? film.fps : 30, goal.fps),
                       bytes: Int64((Double(bps + audioBps) * film.seconds / 8).rounded()))
    }

    private static func even(_ n: Double) -> Int { max(2, 2 * Int((n / 2).rounded())) }

    /// Shrinking didn't work, or the app was left in the middle of it: does the film go as it is?
    public static func goesAsItIs(bytes: Int64, left: Bool = false) -> Bool { bytes <= (left ? leftBytes : maxBytes) }

    // MARK: a film for the shrine

    /// What was picked for something other than a message.
    public enum Use: String, Codable { case backdrop }

    /// The shrine's own film lies behind the page and never plays a sound: it's always made anew, without one, and comes out
    /// at about half of the 12 MB the page is handed as they are.
    public static let backdrop = Goal(side: 1280, bps: 3_000_000, fps: 30)
    public static let backdropSeconds: Double = 15
    public static let backdropGrace: Double = 0.5
    public static let backdropBytes: Int64 = 12 * 1024 * 1024

    public static func plan(_ film: Film, for use: Use?) -> Plan {
        guard use == .backdrop else { return plan(film) }
        guard film.seconds > 0, film.width > 0, film.height > 0 else { return .refuse(.unread) }
        guard film.seconds <= backdropSeconds + backdropGrace else { return .refuse(.long) }
        return .shrink(smaller(film, goal: backdrop))
    }

    /// For the shrine only a film that's small already goes as it is.
    public static func goesAsItIs(bytes: Int64, left: Bool = false, for use: Use?) -> Bool {
        use == .backdrop ? bytes <= backdropBytes : goesAsItIs(bytes: bytes, left: left)
    }

    // MARK: one ring for all of it

    /// About how many seconds each step of a file takes.
    public struct Shares: Codable, Equatable {
        public var load = 0.0, shrink = 0.0, clean = 0.0, seal = 0.0, link = 0.0, up = 0.0

        /// `out`: the bytes that go up (a guess until the film is shrunk).
        public init(isFilm: Bool = false, seconds: Double = 0, bytes: Int64 = 0, out: Int64? = nil, shrinks: Bool? = nil) {
            let bytes = Double(bytes), out = out.map { Double($0) } ?? bytes
            load = 0.3 + bytes / 150e6
            shrink = shrinks ?? isFilm ? (isFilm ? seconds * 0.3 : 0.2) : 0
            clean = 0.05 + out / 400e6
            seal = 0.05 + out / 250e6
            link = 0.4
            up = 0.4 + out / 1.5e6
        }

        public init(from decoder: Decoder) throws {
            let all = try decoder.container(keyedBy: CodingKeys.self)
            load = try all.decodeIfPresent(Double.self, forKey: .load) ?? 0
            shrink = try all.decodeIfPresent(Double.self, forKey: .shrink) ?? 0
            clean = try all.decodeIfPresent(Double.self, forKey: .clean) ?? 0
            seal = try all.decodeIfPresent(Double.self, forKey: .seal) ?? 0
            link = try all.decodeIfPresent(Double.self, forKey: .link) ?? 0
            up = try all.decodeIfPresent(Double.self, forKey: .up) ?? 0
        }

        func of(_ step: SendStep) -> Double {
            switch step {
            case .load: return load
            case .shrink: return shrink
            case .clean: return clean
            case .seal: return seal
            case .link: return link
            case .up: return up
            case .there: return 0
            }
        }

        /// How many of those seconds are behind a file at `point`.
        func behind(_ point: SendPoint) -> Double {
            var sum = 0.0
            for step in SendStep.allCases {
                if step == point.step { return sum + of(step) * min(1, max(0, point.part)) }
                sum += of(step)
            }
            return sum
        }
        var whole: Double { behind(SendPoint(.there)) }
    }

    /// The ring, 0 to 100, for a message's files. What was done before the tap on send (`from`) doesn't count. Never less
    /// than `shown`; 100 only once everything is up.
    public static func ring(_ files: [(shares: Shares, at: SendPoint, from: SendPoint)], shown: Double = 0) -> Double {
        if files.allSatisfy({ $0.at.step == .there }) { return 100 }
        var done = 0.0, all = 0.0
        for file in files {
            let before = file.shares.behind(file.from)
            done += max(0, file.shares.behind(file.at) - before)
            all += file.shares.whole - before
        }
        return max(shown, all > 0 ? min(99, done / all * 100) : 0)
    }

    /// Getting one ready in the tray: up to "clean", on a ring of its own.
    public static func readying(_ shares: Shares, _ point: SendPoint, shown: Double = 0) -> Double {
        let all = shares.load + shares.shrink + shares.clean
        return max(shown, min(100, all > 0 ? shares.behind(point) / all * 100 : 100))
    }

    // MARK: again, and when not

    public static let waits: [Double] = [2, 5, 15, 60, 300]
    public static func wait(tries: Int) -> Double { waits[min(max(1, tries), waits.count) - 1] }
    public static let lastTry = 5
    /// The server's link lasts two hours.
    public static let linkSeconds: Double = 6_900
    /// The server clears away what no message has named after a day.
    public static let thereSeconds: Double = 72_000

    public enum Then: Equatable {
        /// Goes on by itself; without `wait`, once something changes (the app is opened, the session is there).
        case rest(Why, wait: Double?)
        /// Asks for a new link.
        case link
        /// It had arrived already.
        case there
        case fail(Why)
    }

    /// What a step's error means. `status`: the server's answer, 0 without one.
    public static func after(_ step: SendStep, status: Int = 0, tries: Int = 1, isOnline: Bool = true) -> Then {
        if step == .up {
            if status == 409 { return .there }
            if (400..<500).contains(status), status != 408, status != 429 { return tries < lastTry ? .link : .fail(.failed) }
        }
        if status == 0 || !isOnline { return .rest(.offline, wait: wait(tries: tries)) }
        if status == 401 { return .rest(.locked, wait: nil) }
        if status == 402 { return .fail(.noRoom) }
        if status == 413 { return .fail(.big) }
        return tries < lastTry ? .rest(.offline, wait: wait(tries: tries)) : .fail(.failed)
    }

    // MARK: never twice

    /// What this phone itself wrote to the chat, as its store has it.
    public struct Written: Equatable {
        public let id: String
        public let place: Int64
        public let clientId: String?
        public let state: String

        public init(id: String, place: Int64, clientId: String?, state: String) {
            self.id = id
            self.place = place
            self.clientId = clientId
            self.state = state
        }
    }

    private static let wordless: Set<String> = ["viewed", "deleted", "hidden"]

    /// A message marked as "going out now" when the app went: did it? With its clientId, or stored after the mark and
    /// without words any more (seen, deleted): it did, and this is its item.
    public static func gone(clientId: String, mark: Int64, in items: [Written]) -> Written? {
        items.first { $0.clientId == clientId } ?? items.first { $0.place > mark && wordless.contains($0.state) }
    }
}

/// A file's way, step by step.
public enum SendStep: String, Codable, CaseIterable, Comparable {
    /// Coming from the picker (iCloud may have to be asked).
    case load
    case shrink
    /// Place, times and device out.
    case clean
    case seal
    /// Asking the server where to put it.
    case link
    case up
    case there

    public static func < (a: SendStep, b: SendStep) -> Bool {
        let all = SendStep.allCases
        return (all.firstIndex(of: a) ?? 0) < (all.firstIndex(of: b) ?? 0)
    }
}

/// How far a file is: the step, and how much of it (0 to 1).
public struct SendPoint: Codable, Equatable {
    public var step: SendStep
    public var part: Double

    public init(_ step: SendStep, _ part: Double = 0) {
        self.step = step
        self.part = part
    }
}
