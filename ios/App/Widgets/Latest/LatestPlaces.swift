import SwiftUI
import UIKit
import WidgetKit

// Where everything is on "latest from them", the paper of a little note, and the painter of the pictures. The numbers are the page's
// (src/world/me/widgets/latestSizes.js): small and medium ones measured on a widget 158 high, the large one on 354.

struct LatestPlaces {
    enum Thing {
        /// A drawing's page; also the blank one.
        case sheet
        /// Its width for a height of 1.
        case photo(CGFloat)
        case note(LatestPaper)
        case envelope
    }

    let size: CGSize
    let family: WidgetFamily
    /// The widget's unit.
    let u: CGFloat
    /// The shelf's top edge.
    let shelf: CGFloat
    /// The thing's own box, its foot on the shelf. (A paper's picture hangs a little out of it.)
    let at: CGRect
    /// Points per unit of a note's paper.
    let k: CGFloat
    /// The birds' feet; you're not on the small one.
    let you: CGPoint?
    let them: CGPoint
    /// `WidgetBird`'s unit: larger on the large widget.
    let bird: CGFloat
    /// The middle of the line with their picture and when, and how wide it may be.
    let line: CGPoint
    let lineWide: CGFloat

    init(_ size: CGSize, _ family: WidgetFamily, _ thing: Thing) {
        let isLarge = family == .systemLarge, isSmall = family == .systemSmall
        let high: CGFloat = isLarge ? 354 : 158, shelfAt: CGFloat = isLarge ? 288 : isSmall ? 116 : 126, sunk: CGFloat = isLarge ? 5 : 4
        let u: CGFloat = size.height / high, shelf: CGFloat = shelfAt * u, foot: CGFloat = shelf + sunk * u
        // the birds sit on top of it (large, or a note or the envelope on a small one), or stand beside it
        var isUnder = isLarge, isNote = false
        switch thing {
        case .note:
            isUnder = true
            isNote = true
        case .envelope: isUnder = true
        case .sheet, .photo: break
        }
        // the most room it has
        let room: CGSize
        if isLarge {
            room = CGSize(width: 306, height: 246)
        } else if isSmall {
            room = isUnder ? CGSize(width: 136, height: 90) : CGSize(width: 105, height: 104)
        } else {
            room = isNote ? CGSize(width: 206, height: 100) : CGSize(width: 152, height: 114)
        }
        let most = CGSize(width: room.width * u, height: room.height * u)

        var box = CGSize(width: most.height, height: most.height), k: CGFloat = 1, perches: [CGPoint]?
        switch thing {
        case .sheet: break
        case .photo(let wide):
            let narrow: CGFloat = isSmall ? 0.9 : 0.78, broad: CGFloat = isSmall ? 1.01 : 1.34
            let shape: CGFloat = min(broad, max(narrow, wide)), high: CGFloat = min(most.height, most.width / shape)
            box = CGSize(width: high * shape, height: high)
        case .envelope:
            let part: CGFloat = isLarge ? 0.86 : 0.92, high: CGFloat = min(most.height, most.width * 0.6) * part
            box = CGSize(width: high / 0.6, height: high)
        case .note(let paper):
            // a paper is 364 wide; it grows towards the room's height, a patterned one in whole steps
            let least: CGFloat = paper.high + paper.over[0] + paper.over[1]
            k = min(most.width / 364, most.height / least)
            var tall: CGFloat = max(least, min(most.height / k, 313))
            if let step = paper.step {
                let steps: CGFloat = ((tall - least) / step + 0.001).rounded(.down)
                tall = least + steps * step
            }
            box = CGSize(width: 364 * k, height: tall * k)
            // where its edge is flat enough to sit on
            perches = paper.perches.map { perch in CGPoint(x: perch.x * k, y: (perch.y + paper.over[0]) * k + 0.8 * u) }
        }
        var left: CGFloat = 14 * u
        if isLarge || (isSmall && isUnder) {
            left = (size.width - box.width) / 2
        } else if isSmall {
            left = 11 * u + (105 * u - box.width) / 2
        }
        let at = CGRect(x: left, y: foot - box.height, width: box.width, height: box.height)
        let perched = perches ?? [CGPoint(x: box.width * 0.17, y: 1.2 * u), CGPoint(x: box.width * 0.83, y: 1.2 * u)]
        let seats = perched.map { perch in CGPoint(x: at.minX + perch.x, y: at.minY + perch.y) }
        let floor: CGFloat = shelf + 2 * u, side: CGFloat = (size.width + at.maxX) / 2

        self.size = size
        self.family = family
        self.u = u
        self.shelf = shelf
        self.at = at
        self.k = k
        bird = isLarge ? u * 1.49 : u
        if isLarge {
            you = seats[0]
            them = seats[1]
        } else if isSmall {
            you = nil
            them = isUnder ? seats[1] : CGPoint(x: size.width - 21 * u, y: floor)
        } else {
            you = CGPoint(x: side - 20 * u, y: floor)
            them = CGPoint(x: side + 20 * u, y: floor)
        }
        // under the shelf, or above the birds
        if isLarge || isSmall {
            let below: CGFloat = isLarge ? 331 : 147.5
            line = CGPoint(x: size.width / 2, y: below * u)
            lineWide = size.width - 28 * u
        } else {
            line = CGPoint(x: side - u, y: 50 * u)
            lineWide = size.width - at.maxX - 22 * u
        }
    }

    /// A print's white: all round, and more of it below where words stand.
    var edge: CGFloat { (family == .systemLarge ? 9 : 4.5) * u }

    /// The photo in its print, from the print's top left corner.
    func window(hasCaption: Bool) -> CGRect {
        let words: CGFloat = hasCaption ? 27 * u : 0
        return CGRect(x: edge, y: edge, width: at.width - edge * 2, height: at.height - edge * 2 - words)
    }
}

// MARK: - a little note's paper

/// The papers are the notification cards' own (NotificationContent/Cards: papers.json and cd-note-*.png, in this extension's bundle too).
struct LatestPaper {
    var key = "butter"
    var high: CGFloat = 210, at: CGFloat = 100, strip: CGFloat = 6, step: CGFloat?
    /// How far it hangs out of its box, above and below.
    var over: [CGFloat] = [0, 0]
    /// Room round the words: top, right, bottom, left.
    var pad: [CGFloat] = [24, 26, 26, 26]
    var isCentred = false
    var corner: CGFloat = 0
    var ink = ["#57401a", "#fff3d2"]
    var perches = [CGPoint(x: 41, y: 0.7), CGPoint(x: 323, y: 0.7)]

    /// The picture reaches this far out of the paper: above, at both sides, below.
    static let bleed: (top: CGFloat, side: CGFloat, foot: CGFloat) = (14, 12, 12)

    private static let all: [String: [String: Any]] = {
        guard let url = Bundle.main.url(forResource: "papers", withExtension: "json"), let data = try? Data(contentsOf: url),
              let json = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any] else { return [:] }
        return json["note"] as? [String: [String: Any]] ?? [:]
    }()

    static func of(_ note: LatestFromThem.Note) -> LatestPaper {
        guard let key = [note.paper, note.colour, "butter"].first(where: { all[$0] != nil }), let look = all[key] else { return LatestPaper() }
        func number(_ name: String) -> CGFloat? { (look[name] as? NSNumber).map { CGFloat($0.doubleValue) } }
        func list(_ value: Any?, _ count: Int) -> [CGFloat]? {
            guard let numbers = value as? [NSNumber], numbers.count == count else { return nil }
            return numbers.map { CGFloat($0.doubleValue) }
        }
        var paper = LatestPaper(key: key)
        paper.high = number("high") ?? paper.high
        paper.at = number("at") ?? paper.at
        paper.strip = number("strip") ?? paper.strip
        paper.step = number("step")
        paper.over = list(look["over"], 2) ?? paper.over
        paper.pad = list(look["pad"], 4) ?? paper.pad
        paper.isCentred = look["centre"] as? Bool ?? false
        paper.corner = number("corner") ?? 0
        if let ink = look["ink"] as? [String], ink.count == 2 { paper.ink = ink }
        let perches = (look["perches"] as? [Any] ?? []).compactMap { list($0, 2) }.map { CGPoint(x: $0[0], y: $0[1]) }
        if perches.count == 2 { paper.perches = perches }
        return paper
    }

    private static let kept = NSCache<NSString, UIImage>()

    /// The paper `tall` of its units high, at `k` points a unit, with what reaches out of it: its top, the strip that grows, its foot. A
    /// plain strip is pulled long, a pattern is laid again and again.
    func picture(tall: CGFloat, k: CGFloat, dark: Bool) -> UIImage {
        let size = CGSize(width: (364 + Self.bleed.side * 2) * k, height: (tall - over[0] - over[1] + Self.bleed.top + Self.bleed.foot) * k)
        let name = "cd-note-\(key)-\(dark ? "dark" : "light")", kind = "\(name) \(Int(size.width * 10)) \(Int(size.height * 10))" as NSString
        if let image = Self.kept.object(forKey: kind) { return image }
        guard let path = Bundle.main.path(forResource: name, ofType: "png"), let pic = UIImage(contentsOfFile: path)?.cgImage else { return UIImage() }
        let image = LatestPainter.paint(size, isOpaque: false) { _, scale in
            // the pictures have three pixels a unit; every seam lies on a whole pixel of ours, so none shows
            func px(_ units: CGFloat) -> Int { Int((units * 3).rounded()) }
            func snap(_ points: CGFloat) -> CGFloat { (points * scale).rounded() / scale }
            func lay(_ from: Int, _ count: Int, _ top: CGFloat, _ bottom: CGFloat) {
                guard count > 0, bottom > top, let piece = pic.cropping(to: CGRect(x: 0, y: from, width: pic.width, height: count)) else { return }
                UIImage(cgImage: piece).draw(in: CGRect(x: 0, y: top, width: size.width, height: bottom - top))
            }
            let head = px(at + Self.bleed.top), part = px(strip), tail = pic.height - head - part, point = k / 3
            let start = snap(CGFloat(head) * point), end = snap(size.height - CGFloat(tail) * point)
            lay(0, head, 0, start)
            if step == nil {
                lay(head, part, start, end)
            } else {
                let count = max(1, Int(((end - start) / (CGFloat(part) * point)).rounded()))
                let one: CGFloat = (end - start) / CGFloat(count)
                for i in 0..<count { lay(head, part, snap(start + one * CGFloat(i)), snap(start + one * CGFloat(i + 1))) }
            }
            lay(head + part, tail, end, size.height)
        }
        Self.kept.setObject(image, forKey: kind)
        return image
    }
}

/// The hands a note can be written in (shared/letters.js; the cards' table in CardPages.swift): how large each is beside the plain one, and its
/// name on the iPhone. Without a name: the system's rounded one, that heavy.
struct LatestHand {
    let part: CGFloat
    let name: String?
    let weight: UIFont.Weight
    var isGaegu = false

    private static let all: [String: LatestHand] = [
        "tidy": LatestHand(part: 1, name: nil, weight: .medium), "doodle": LatestHand(part: 1.3, name: nil, weight: .bold, isGaegu: true),
        "marker": LatestHand(part: 1.14, name: "MarkerFelt-Thin", weight: .medium), "crayon": LatestHand(part: 0.97, name: "Chalkduster", weight: .medium),
        "bubbly": LatestHand(part: 1.05, name: nil, weight: .heavy), "chalk": LatestHand(part: 1.05, name: "ChalkboardSE-Regular", weight: .medium),
        "scribble": LatestHand(part: 1.05, name: "Noteworthy-Bold", weight: .bold), "arcade": LatestHand(part: 0.92, name: "Menlo-Regular", weight: .medium),
        "shout": LatestHand(part: 1.19, name: "AvenirNextCondensed-Heavy", weight: .heavy), "party": LatestHand(part: 1.5, name: "PartyLetPlain", weight: .medium),
        "comic": LatestHand(part: 1, name: "ArialRoundedMTBold", weight: .bold), "spell": LatestHand(part: 1.08, name: "HoeflerText-BlackItalic", weight: .bold),
    ]
    static func of(_ key: String) -> LatestHand { all[key] ?? LatestHand(part: 1, name: nil, weight: .medium) }

    /// For measuring; `size` is the plain hand's.
    func measure(_ size: CGFloat) -> UIFont {
        if isGaegu { return SignalsWidgetFonts.measure(.hand, size: size * part) }
        if let name, let font = UIFont(name: name, size: size * part) { return font }
        let font = UIFont.systemFont(ofSize: size * part, weight: weight)
        return UIFont(descriptor: font.fontDescriptor.withDesign(.rounded) ?? font.fontDescriptor, size: size * part)
    }

    func font(_ size: CGFloat) -> Font {
        if isGaegu { return SignalsWidgetFonts.font(.hand, size: size * part) }
        if let name, UIFont(name: name, size: 12) != nil { return .custom(name, fixedSize: size * part) }
        return .system(size: size * part, weight: weight == .heavy ? .heavy : weight == .bold ? .bold : .medium, design: .rounded)
    }

    /// Gaegu has no "…", and its curly marks are as wide as a letter.
    func typed(_ text: String) -> String {
        guard isGaegu else { return text }
        return [("…", "..."), ("’", "'"), ("‘", "'"), ("“", "\""), ("”", "\"")].reduce(text) { $0.replacingOccurrences(of: $1.0, with: $1.1) }
    }

    /// The extra room between two lines: a line is 1.32 times its letters.
    func lead(_ size: CGFloat) -> CGFloat { max(0, size * part * 1.32 - measure(size).lineHeight) }

    /// The largest of `sizes` at which all of `text` fits `room`, and how many lines that room has. At the smallest a long one ends in "…".
    func fit(_ text: String, room: CGSize, sizes: [CGFloat]) -> (size: CGFloat, lines: Int) {
        // the system may lay a line a hair wider than it's measured here
        let wide = room.width * 0.98
        for size in sizes {
            let font = measure(size), style = NSMutableParagraphStyle()
            style.lineSpacing = lead(size)
            let words = text.components(separatedBy: .whitespacesAndNewlines).map { ($0 as NSString).size(withAttributes: [.font: font]).width }
            let box = (text as NSString).boundingRect(with: CGSize(width: wide, height: .greatestFiniteMagnitude), options: [.usesLineFragmentOrigin, .usesFontLeading],
                                                      attributes: [.font: font, .paragraphStyle: style], context: nil)
            if (words.max() ?? 0) <= wide && box.height <= room.height { return (size, lines(size, room.height)) }
        }
        let least = sizes.last ?? 12
        return (least, lines(least, room.height))
    }

    private func lines(_ size: CGFloat, _ high: CGFloat) -> Int {
        max(1, Int((high + lead(size)) / (measure(size).lineHeight + lead(size)) + 0.01))
    }
}

// MARK: - the painter

/// Pictures at the very size they're shown. A widget may hold only so many pixels in all (WidgetKit drops it otherwise), so a large one has a
/// little fewer than three a point.
enum LatestPainter {
    static let mostPixels: CGFloat = 420_000

    static func scale(_ size: CGSize) -> CGFloat { min(3, (mostPixels / max(size.width * size.height, 1)).squareRoot()) }

    static func paint(_ size: CGSize, isOpaque: Bool, _ draw: (CGContext, CGFloat) -> Void) -> UIImage {
        let format = UIGraphicsImageRendererFormat()
        format.scale = scale(size)
        format.opaque = isOpaque
        return UIGraphicsImageRenderer(size: size, format: format).image { draw($0.cgContext, format.scale) }
    }

    /// A drawing on its own paper, by day and by night the one it was drawn on.
    static func drawing(_ drawing: LoveNoteDrawing, to size: CGSize) -> UIImage {
        let paper = LoveNotePaper(drawing.paper, dark: false), rect = CGRect(origin: .zero, size: size)
        return paint(size, isOpaque: true) { context, _ in
            paper.paint(drawing.paper, in: context, rect: rect)
            drawing.paint(in: context, box: piece(drawing), rect: rect, minWidth: 1.8, ink: paper.ink)
        }
    }

    /// The square of its page that's shown: the ink with some air round it, never nearer than a bit over half the page.
    static func piece(_ drawing: LoveNoteDrawing) -> CGRect {
        let ink = drawing.bounds, page = LoveNoteDrawing.page
        let near: CGFloat = max(ink.width + 150, ink.height + 150, 560), side: CGFloat = max(min(page, near), ink.height + 150)
        func slide(_ middle: CGFloat, _ room: CGFloat) -> CGFloat { min(max(0, room - side), max(min(0, room - side), middle - side / 2)) }
        return CGRect(x: side > page ? (page - side) / 2 : slide(ink.midX, page), y: slide(ink.midY, drawing.height), width: side, height: side)
    }

    /// A photo that fills `size`, what matters (or a bit above its middle) towards the middle.
    static func photo(_ url: URL, pixels: CGSize, middle: CGPoint?, to size: CGSize) -> UIImage? {
        guard pixels.width > 0, pixels.height > 0, size.width > 0, size.height > 0 else { return nil }
        let grow: CGFloat = max(size.width / pixels.width, size.height / pixels.height), all = CGSize(width: pixels.width * grow, height: pixels.height * grow)
        guard let photo = LoveNotes.image(at: url, edge: (max(all.width, all.height) * scale(size)).rounded(.up)) else { return nil }
        let spot = middle ?? CGPoint(x: 0.5, y: 0.42)
        let x: CGFloat = min(0, max(size.width - all.width, size.width / 2 - spot.x * all.width))
        let y: CGFloat = min(0, max(size.height - all.height, size.height * 0.46 - spot.y * all.height))
        return paint(size, isOpaque: true) { _, _ in photo.draw(in: CGRect(x: x, y: y, width: all.width, height: all.height)) }
    }
}
