import CoreGraphics
import Foundation

/// What the full-screen viewer goes by (round 13), without a screen: the page's own goes by the same
/// (src/world/chat/viewerRules.js), so the two look alike. Pure: ios/CardTests/Tests/ViewerRulesTests.swift.
enum ViewerRules {
    // The measures both have, in points.
    static let bar: CGFloat = 56
    static let actions: CGFloat = 58
    static let strip: CGFloat = 54
    static let line: CGFloat = 46
    static let small: CGFloat = 40
    static let gap: CGFloat = 6
    static let rest: CGFloat = 10

    /// What a picture keeps clear of, when it can: the buttons at the foot and the strip of several. (Words and a film's line
    /// lie over it.)
    static func foot(many: Bool) -> CGFloat { actions + (many ? strip : 0) }

    /// Where a picture or a film stands: as large as the whole screen lets it, in the middle of the screen; what stands round
    /// it lies over it. One that would go under the buttons while there's room above moves up by that much, never under the bar.
    static func place(_ picture: CGSize, in screen: CGSize, top: CGFloat, bottom: CGFloat, foot: CGFloat) -> CGRect {
        guard picture.width > 0, picture.height > 0, screen.width > 0, screen.height > 0 else { return CGRect(origin: .zero, size: screen) }
        let scale = min(screen.width / picture.width, screen.height / picture.height)
        let w = picture.width * scale, h = picture.height * scale
        let middle = (screen.height - h) / 2
        let under = middle + h - (screen.height - bottom - foot), room = middle - top - bar
        return CGRect(x: (screen.width - w) / 2, y: middle - max(0, min(under, room)), width: w, height: h)
    }

    /// A picture's size: as it was said, unless what's really there has another shape (then that, as large).
    static func shape(_ said: CGSize, real: CGSize) -> CGSize {
        guard said.width > 0, said.height > 0, real.width > 0, real.height > 0 else { return said }
        if abs((real.width / real.height) / (said.width / said.height) - 1) < 0.04 { return said }
        let scale = max(said.width, said.height) / max(real.width, real.height)
        return CGSize(width: (real.width * scale).rounded(), height: (real.height * scale).rounded())
    }

    /// How far a double tap goes in: until the picture fills the screen, when that's neither too little nor too much.
    static func near(_ place: CGSize, in screen: CGSize) -> CGFloat {
        guard place.width > 0, place.height > 0 else { return 2.5 }
        let fill = max(screen.width / place.width, screen.height / place.height)
        return fill >= 1.6 && fill <= 3.2 ? fill : 2.5
    }

    /// … and the fingers: at least five times, or twice the picture's own size. `scale`: how much smaller it stands than it is.
    static func most(_ scale: CGFloat) -> CGFloat { scale > 0 ? max(5, 2 / scale) : 5 }

    /// The space round a picture zoomed by `zoom`: in the middle, with the place it had at rest as long as it's small.
    static func inset(_ place: CGRect, zoom: CGFloat, in screen: CGSize) -> (x: CGFloat, y: CGFloat) {
        let w = place.width * zoom, h = place.height * zoom
        let free = screen.height - place.height
        let off = place.minY - free / 2
        let left = free > 0 ? min(1, max(0, (screen.height - h) / free)) : 0
        return (max(0, (screen.width - w) / 2), max(0, (screen.height - h) / 2 + off * left))
    }

    /// Let go after a pull of `by` points (down is more than nothing) at `speed` points a second: does it go back to where
    /// it came from? Far enough, or quick enough the same way; a flick back the other way keeps it.
    static func letsGo(by: CGFloat, speed: CGFloat) -> Bool {
        if abs(by) > 110 { return by * speed > -300 * abs(by) }
        return abs(by) > 12 && (by > 0) == (speed > 0) && abs(speed) > 700
    }

    /// How dark it still is behind a picture pulled that far.
    static func dark(by: CGFloat, height: CGFloat) -> CGFloat { height > 0 ? max(0, 1 - abs(by) / (height * 0.42)) : 1 }

    static func clock(_ seconds: Double) -> String {
        let all = seconds.isFinite ? max(0, Int(seconds)) : 0
        let h = all / 3600, m = (all % 3600) / 60, s = all % 60
        return h > 0 ? String(format: "%d:%02d:%02d", h, m, s) : String(format: "%d:%02d", m, s)
    }

    /// The longest edge a picture is decoded at: what the screen can show of it, or, zoomed in, more, but never so much that
    /// it's a danger to the app's memory (4096 x 3072 are 48 MB).
    static func pixels(place: CGSize, scale: CGFloat, near: Bool) -> Int {
        near ? 4096 : max(64, Int((max(place.width, place.height) * scale).rounded(.up)))
    }
}

/// One of the page's addresses for a sealed file: `ilov3u-media://item/<id>/<role>/<part>`, a picked file on its way
/// `…://stage/<id>/<role>`.
enum MediaAddress: Equatable {
    case item(id: String, role: String, part: Int)
    case stage(id: String, role: String)

    static let scheme = "ilov3u-media"

    init?(_ url: URL?) {
        guard let url, url.scheme == MediaAddress.scheme else { return nil }
        let parts = url.path.split(separator: "/").map(String.init)
        guard let id = parts.first else { return nil }
        // ("calm": a film for behind a page, made small; ViewerCalmFilm.swift.)
        let role = parts.count > 1 && ["thumb", "calm"].contains(parts[1]) ? parts[1] : "full"
        switch url.host {
        case "item":
            guard UUID(uuidString: id) != nil else { return nil }
            self = .item(id: id.lowercased(), role: role, part: parts.count > 2 ? max(0, min(Int(parts[2]) ?? 0, 63)) : 0)
        case "stage":
            guard id.range(of: "^[A-Za-z0-9_-]{1,64}$", options: .regularExpression) != nil else { return nil }
            self = .stage(id: id, role: role == "thumb" ? role : "full")
        default:
            return nil
        }
    }
}

/// What part of a file a request gets.
enum MediaRange {
    /// A film is handed out in pieces of this much at most: a player asks for the next itself.
    static let window: UInt64 = 2 * 1024 * 1024
    /// Without a range a film is only given whole when it's no larger than this: whoever asks for it so reads it into memory.
    static let wholeFilm: UInt64 = 24 * 1024 * 1024

    enum Answer: Equatable {
        case whole
        case part(from: UInt64, to: UInt64)
        case outside
        case tooLarge
    }

    static func answer(_ header: String?, size: UInt64, film: Bool) -> Answer {
        guard let header, size > 0, header.range(of: #"^bytes=\d*-\d*$"#, options: .regularExpression) != nil, header != "bytes=-" else {
            return film && size > wholeFilm ? .tooLarge : .whole
        }
        let spec = header.dropFirst(6).split(separator: "-", omittingEmptySubsequences: false).map(String.init)
        let first = spec.first.flatMap(UInt64.init), last = spec.count > 1 ? UInt64(spec[1]) : nil
        var from: UInt64 = 0, to = size - 1
        if let first {
            from = first
            to = min(last ?? to, size - 1)
        } else if let last {
            guard last > 0 else { return .outside }
            from = size - min(last, size)
        }
        guard from < size, from <= to else { return .outside }
        if film { to = min(to, from + window - 1) }
        return .part(from: from, to: to)
    }
}

/// What goes first when the opened copies take too much room.
enum MediaBudget {
    struct Kept {
        let name: String
        let size: UInt64
        let used: Date
        /// Large ones (films) have a room of their own, so one long film doesn't put out every picture.
        var large: Bool { size > 12 * 1024 * 1024 }
    }
    static let small: UInt64 = 300 * 1024 * 1024
    static let large: UInt64 = 700 * 1024 * 1024

    /// The names to remove, the least recently used first. `busy`: what's open right now stays.
    static func out(_ all: [Kept], busy: Set<String>) -> [String] {
        [false, true].flatMap { large -> [String] in
            let room = large ? Self.large : small
            let some = all.filter { $0.large == large }.sorted { $0.used < $1.used }
            var total = some.reduce(UInt64(0)) { $0 + $1.size }
            var gone: [String] = []
            for one in some where total > room && !busy.contains(one.name) {
                gone.append(one.name)
                total -= one.size
            }
            return gone
        }
    }
}

/// How a saved or shared copy is called: Photos and the share sheet go by the ending.
enum MediaName {
    static func ending(_ mime: String, film: Bool) -> String {
        switch mime.lowercased().split(separator: ";").first.map(String.init) ?? "" {
        case "image/jpeg", "image/jpg": return "jpg"
        case "image/png": return "png"
        case "image/heic", "image/heif": return "heic"
        case "image/gif": return "gif"
        case "image/webp": return "webp"
        case "video/quicktime": return "mov"
        case "video/mp4": return "mp4"
        default: return film ? "mp4" : "jpg"
        }
    }
    /// What AVFoundation is told a file is: it has no ending of its own.
    static func film(_ mime: String) -> String {
        let kind = mime.lowercased().split(separator: ";").first.map(String.init) ?? ""
        return kind.hasPrefix("video/") ? kind : "video/mp4"
    }
    static func safe(_ name: String?) -> String {
        let allowed = CharacterSet(charactersIn: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_")
        let kept = String((name ?? "").unicodeScalars.filter { allowed.contains($0) }.prefix(60))
        return kept.isEmpty ? "ilov3u" : kept
    }
}

// MARK: what the page says

struct ViewerSlide: Equatable {
    enum Kind: String { case image, video, gif }
    let kind: Kind
    /// The page's address of the file; a GIF's may be a web address.
    let src: URL?
    let thumb: URL?
    /// A GIF as a small film.
    let loop: URL?
    let size: CGSize
    let duration: Double
    let alt: String

    init(_ said: [String: Any]) {
        kind = Kind(rawValue: said["type"] as? String ?? "") ?? .image
        func address(_ key: String) -> URL? {
            guard let url = (said[key] as? String).flatMap(URL.init(string:)), url.scheme == MediaAddress.scheme || url.scheme == "https" else { return nil }
            return url
        }
        src = address("src")
        thumb = address("thumb") ?? address("poster")
        loop = address("mp4")
        let w = (said["width"] as? NSNumber)?.doubleValue ?? 0, h = (said["height"] as? NSNumber)?.doubleValue ?? 0
        size = w > 0 && h > 0 ? CGSize(width: w, height: h) : CGSize(width: 1080, height: 1080)
        duration = max(0, (said["duration"] as? NSNumber)?.doubleValue ?? 0)
        alt = said["alt"] as? String ?? ""
    }

    var isFilm: Bool { kind == .video }
    /// "photo", "video, 0:14", as VoiceOver says it.
    func spoken(_ index: Int, of count: Int) -> String {
        let what = kind == .video ? "video" : kind == .gif ? "GIF" : "photo"
        return [alt.isEmpty ? what : alt, duration > 0 && isFilm ? ViewerRules.clock(duration) : nil, count > 1 ? "\(index + 1) of \(count)" : nil].compactMap { $0 }.joined(separator: ", ")
    }
}

struct ViewerAction: Equatable {
    let id: String
    let icon: String
    let label: String
    /// Shown on the button itself.
    let text: String?
    let on: Bool?
    let danger: Bool
    /// The words that ask once more.
    let ask: String?

    init?(_ said: [String: Any]) {
        guard let id = said["id"] as? String, !id.isEmpty, let label = said["label"] as? String else { return nil }
        self.id = id
        self.label = label
        icon = said["icon"] as? String ?? "more"
        text = (said["text"] as? String).flatMap { $0.isEmpty ? nil : $0 }
        on = said["on"] as? Bool
        danger = said["danger"] as? Bool ?? false
        ask = (said["ask"] as? String).flatMap { $0.isEmpty ? nil : $0 }
    }
}

/// What stands round one picture, and where its tile is right now.
struct ViewerAround: Equatable {
    var who = ""
    var when = ""
    var words = ""
    var main: [ViewerAction] = []
    var more: [ViewerAction] = []
    var tile: ViewerTile?

    init() {}
    init(_ said: [String: Any]) {
        let about = said["about"] as? [String: Any] ?? [:]
        who = about["who"] as? String ?? ""
        when = about["when"] as? String ?? ""
        words = about["words"] as? String ?? ""
        let actions = said["actions"] as? [String: Any] ?? [:]
        main = Array((actions["main"] as? [[String: Any]] ?? []).compactMap(ViewerAction.init).prefix(4))
        more = (actions["more"] as? [[String: Any]] ?? []).compactMap(ViewerAction.init)
        tile = (said["place"] as? [String: Any]).flatMap(ViewerTile.init)
    }
}

/// A tile's place on the page (the page's own points) and how round it is.
struct ViewerTile: Equatable {
    let rect: CGRect
    let radius: CGFloat

    init?(_ said: [String: Any]) {
        func number(_ key: String) -> CGFloat? { (said[key] as? NSNumber).map { CGFloat($0.doubleValue) } }
        guard let x = number("x"), let y = number("y"), let w = number("w"), let h = number("h"), w >= 8, h >= 8 else { return nil }
        rect = CGRect(x: x, y: y, width: w, height: h)
        radius = min(max(0, number("r") ?? 0), min(w, h) / 2)
    }
}

// MARK: the icons' lines

/// The few path letters the icons use (M, L, H, V, C, Z, big ones, numbers with a space between).
enum ViewerLines {
    enum Step: Equatable {
        case move(CGPoint)
        case line(CGPoint)
        case curve(CGPoint, CGPoint, CGPoint)
        case close
    }

    /// Nil when there's anything else in it.
    static func steps(_ path: String) -> [Step]? {
        var out: [Step] = []
        var here = CGPoint.zero, letter: Character = "M", numbers: [CGFloat] = []
        func take() -> Bool {
            switch letter {
            case "M", "L":
                guard numbers.count == 2 else { return false }
                here = CGPoint(x: numbers[0], y: numbers[1])
                out.append(letter == "M" ? .move(here) : .line(here))
            case "H":
                guard numbers.count == 1 else { return false }
                here.x = numbers[0]
                out.append(.line(here))
            case "V":
                guard numbers.count == 1 else { return false }
                here.y = numbers[0]
                out.append(.line(here))
            case "C":
                guard numbers.count == 6 else { return false }
                here = CGPoint(x: numbers[4], y: numbers[5])
                out.append(.curve(CGPoint(x: numbers[0], y: numbers[1]), CGPoint(x: numbers[2], y: numbers[3]), here))
            case "Z":
                guard numbers.isEmpty else { return false }
                out.append(.close)
            default:
                return false
            }
            numbers = []
            return true
        }
        var started = false
        for word in path.split(separator: " ") {
            var rest = word
            if let first = rest.first, first.isLetter {
                if started, !take() { return nil }
                started = true
                letter = first
                rest = rest.dropFirst()
            }
            if !rest.isEmpty {
                guard started, let number = Double(rest) else { return nil }
                numbers.append(CGFloat(number))
            }
        }
        return started && take() ? out : nil
    }
}
