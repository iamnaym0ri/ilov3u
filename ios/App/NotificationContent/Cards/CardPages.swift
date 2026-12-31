import CoreText
import SwiftUI
import UIKit

// The pages of the notification cards: a little note or a letter on the paper it was written on, a jar note on its slip. How the words
// lie on each paper is papers.json; the web app's lab lays out the same pages from it (lab/cards.js), number for number.

/// How a card is drawn right now (NotificationViewController): the room it has, day or night, how large this person reads.
struct CardFit: Equatable {
    var wide: CGFloat = 374, room: CGFloat = 620, dark = false, grow: CGFloat = 1
    /// How large one point of the scenes is on this card.
    var u: CGFloat { min(wide / 364, 1.3) }
    /// What a note or a letter says under its shelf once it's open (whether the heart went), in the scenes' points.
    static let said: CGFloat = 22
}

/// A colour one can mix, as CSS `color-mix(in srgb, …)` does it.
struct CardTone: Hashable {
    var red: Double, green: Double, blue: Double
    init(_ hex: UInt32) { (red, green, blue) = (Double((hex >> 16) & 0xff) / 255, Double((hex >> 8) & 0xff) / 255, Double(hex & 0xff) / 255) }
    /// "#rrggbb", or nil for anything else.
    init?(text: String?) {
        guard let text, text.count == 7, text.hasPrefix("#"), let hex = UInt32(text.dropFirst(), radix: 16) else { return nil }
        self.init(hex)
    }
    /// This much of it, the rest `other`.
    func mixed(_ part: Double, into other: CardTone) -> CardTone {
        var out = other
        out.red += (red - other.red) * part
        out.green += (green - other.green) * part
        out.blue += (blue - other.blue) * part
        return out
    }
    var color: Color { Color(.sRGB, red: red, green: green, blue: blue, opacity: 1) }

    static func ink(_ dark: Bool) -> CardTone { CardTone(dark ? 0xfdeeed : 0x46152a) }
    static func soft(_ dark: Bool) -> CardTone { CardTone(dark ? 0xcfaab0 : 0x85606b) }
    /// Words one can press.
    static func press(_ dark: Bool) -> CardTone { CardTone(dark ? 0xffa3b0 : 0xb3213f) }
    static func ground(_ dark: Bool) -> LinearGradient {
        LinearGradient(colors: (dark ? [CardTone(0x2b171d), CardTone(0x1d0f14)] : [CardTone(0xfffaf5), CardTone(0xffeee6)]).map(\.color), startPoint: .top, endPoint: .bottom)
    }
}

// MARK: - the words

/// What stands on a page, and how it was written.
struct CardWords: Equatable {
    enum Kind: String { case note, letter, jar }
    var kind: Kind
    var paper = "", font = "", seal = "heart"
    /// "open when you miss me"
    var when: String?
    var title: String?
    var text = ""
    var name = ""
    /// Only the beginning is on this phone's notification.
    var isCut = false

    /// All of it, for VoiceOver.
    var spoken: String { [when, title, text, name.isEmpty ? nil : "from \(name)", isCut ? "read on in ilov3u" : nil].compactMap { $0 }.joined(separator: ". ") }

    /// The letter says it itself (papers/Page.jsx signedOff).
    fileprivate var isSignedOff: Bool {
        let last = text.split(whereSeparator: \.isNewline).last.map(String.init) ?? ""
        return last.count < 48 && last.range(of: "yours|love|always|xo|forever|♡|❤", options: [.regularExpression, .caseInsensitive]) != nil
    }

    /// A jar note's slip, the same one as in the widget (NoteJarPapers) and in the app.
    static func slip(_ id: String) -> String {
        var h: UInt32 = 7
        for unit in id.utf16 { h = h &* 31 &+ UInt32(unit) }
        return ["white", "butter", "lilac", "sky", "cream", "mint", "kraft", "rose"][Int(h % 8)]
    }
    fileprivate static let slips: [String: (sheet: CardTone, edge: CardTone)] = [
        "white": (CardTone(0xf3f6fb), CardTone(0xa9b6c9)), "butter": (CardTone(0xfff5cf), CardTone(0xcda44b)), "lilac": (CardTone(0xf2ebff), CardTone(0xa287d6)),
        "sky": (CardTone(0xe7f1fd), CardTone(0x7f9fca)), "cream": (CardTone(0xfff8ec), CardTone(0xcba679)), "mint": (CardTone(0xe9f6e3), CardTone(0x86ab79)),
        "kraft": (CardTone(0xf6e4d0), CardTone(0xb0875f)), "rose": (CardTone(0xfde6e6), CardTone(0xd18089)),
    ]
}

// MARK: - the hands

/// The hands a note or a letter can be written in (shared/letters.js). Most are the iPhone's own; Gaegu and Allura (SIL OFL) are in Fonts/.
/// Four the app downloads aren't in the extension, the nearest stands in: M PLUS Rounded and "arcade" (the system's), "spell book".
enum CardFonts {
    /// The size it's written in, its name, and the title's; without a name the system's rounded one, that heavy.
    private typealias Hand = (size: CGFloat, name: String?, bold: String?, weight: UIFont.Weight, heavy: UIFont.Weight)
    private static let notes: [String: Hand] = [
        "tidy": (18.5, nil, nil, .medium, .heavy), "doodle": (24, "Gaegu-Bold", nil, .bold, .bold), "marker": (21, "MarkerFelt-Thin", nil, .medium, .bold),
        "crayon": (18, "Chalkduster", nil, .medium, .bold), "bubbly": (19.5, nil, nil, .heavy, .heavy), "chalk": (19.5, "ChalkboardSE-Regular", "ChalkboardSE-Bold", .medium, .bold),
        "scribble": (19.5, "Noteworthy-Bold", nil, .bold, .bold), "arcade": (17, "Menlo-Regular", "Menlo-Bold", .medium, .bold), "shout": (22, "AvenirNextCondensed-Heavy", nil, .heavy, .heavy),
        "party": (28, "PartyLetPlain", nil, .medium, .bold), "comic": (18.5, "ArialRoundedMTBold", nil, .bold, .bold), "spell": (20, "HoeflerText-BlackItalic", nil, .bold, .bold),
    ]
    private static let letters: [String: Hand] = [
        "hand": (22, "Gaegu-Regular", "Gaegu-Bold", .medium, .bold), "flourish": (28, "FormalLetter-Allura-Regular", nil, .medium, .bold), "rounded": (18, nil, nil, .medium, .bold),
        "roundhand": (21.5, "SnellRoundhand-Bold", nil, .bold, .bold), "finepen": (31, "SavoyeLetPlain", nil, .medium, .bold), "letterpen": (21, "BradleyHandITCTT-Bold", nil, .bold, .bold),
        "storybook": (20.5, "HoeflerText-Regular", nil, .medium, .bold), "novel": (19.5, "Baskerville", "Baskerville-SemiBold", .medium, .bold), "garden": (20.5, "Cochin", "Cochin-Bold", .medium, .bold),
        "didone": (19.5, "Didot", "Didot-Bold", .medium, .bold), "poem": (19.5, "Palatino-Roman", nil, .medium, .bold), "typewriter": (18, "AmericanTypewriter", "AmericanTypewriter-Semibold", .medium, .bold),
        "engraved": (18, "Copperplate", "Copperplate-Bold", .medium, .bold),
    ]

    struct Face { let font: CTFont, isGaegu: Bool }

    /// `part`: how much larger than the words (a title, a name).
    static func face(_ words: CardWords, title: Bool = false, part: CGFloat = 1, scale: CGFloat) -> Face {
        let hand: Hand
        switch words.kind {
        case .jar: hand = (21, "Gaegu-Bold", nil, .bold, .bold)
        case .note: hand = notes[words.font] ?? notes["tidy"]!
        case .letter: hand = letters[words.font == "script" ? "flourish" : words.font] ?? letters["hand"]!
        }
        let size = hand.size * part * scale, name = title ? hand.bold ?? hand.name : hand.name
        guard let name else { return Face(font: rounded(size, title ? hand.heavy : hand.weight), isGaegu: false) }
        if let own = own[name] { return Face(font: CTFontCreateWithFontDescriptor(own, size, nil), isGaegu: name.hasPrefix("Gaegu")) }
        return Face(font: UIFont(name: name, size: size).map { $0 as CTFont } ?? rounded(size * 0.86, title ? hand.heavy : hand.weight), isGaegu: false)
    }

    static func rounded(_ size: CGFloat, _ weight: UIFont.Weight) -> CTFont {
        let base = UIFont.systemFont(ofSize: size, weight: weight)
        return UIFont(descriptor: base.fontDescriptor.withDesign(.rounded) ?? base.fontDescriptor, size: size) as CTFont
    }

    /// Read from their own files, so nothing else in this process can change them.
    private static let own: [String: CTFontDescriptor] = ["Gaegu-Regular", "Gaegu-Bold", "FormalLetter-Allura-Regular"].reduce(into: [:]) { found, name in
        guard let path = CardFiles.path(name, "ttf") else { return }
        found[name] = (CTFontManagerCreateFontDescriptorsFromURL(URL(fileURLWithPath: path) as CFURL) as? [CTFontDescriptor])?.first
    }
}

/// Words in rows exactly `row` high (a face taller than that takes what it needs).
private struct CardRows: View {
    let text: String, face: CardFonts.Face, row: CGFloat

    static func lead(_ font: CTFont, _ row: CGFloat) -> CGFloat { max(0, row - CTFontGetAscent(font) - CTFontGetDescent(font) - CTFontGetLeading(font)) }

    var body: some View {
        let lead = Self.lead(face.font, row)
        Text(verbatim: face.isGaegu ? Self.plain(text) : text).font(Font(face.font)).lineSpacing(lead).padding(.vertical, lead / 2).fixedSize(horizontal: false, vertical: true)
    }

    /// Gaegu has no "…", and its curly marks are as wide as a letter.
    private static func plain(_ text: String) -> String {
        [("…", "..."), ("’", "'"), ("‘", "'"), ("“", "\""), ("”", "\"")].reduce(text) { $0.replacingOccurrences(of: $1.0, with: $1.1) }
    }
}

// MARK: - the papers

/// How the words lie on a paper (papers.json).
struct CardPaper {
    var high = 171.0, at = 0.0, strip = 0.0, step: Double?, over = [0.0, 0.0], pad = [15.0, 15.0, 11.0, 15.0], isCentred = false, corner = 0.0, name: Double?
    var ink = ["#46152a", "#46152a"], soft = ["#85606b", "#85606b"], rule: [String]?, perches = [[22.0, 0.5], [206.0, 0.5]]

    static let bleed: (top: Double, side: Double, foot: Double) = {
        let list = raw["bleed"] as? [Double] ?? [14, 12, 12]
        return (list[0], list[1], list[2])
    }()
    private static let raw: [String: Any] = CardFiles.json("papers") ?? [:]

    static func knows(_ kind: CardWords.Kind, _ key: String) -> Bool { (raw[kind.rawValue] as? [String: Any])?[key] != nil }

    /// The paper's name; one this phone doesn't know becomes the plain one.
    static func key(_ words: CardWords) -> String { words.kind == .jar || knows(words.kind, words.paper) ? words.paper : words.kind == .note ? "butter" : "cream" }

    /// The paper it was written on.
    static func of(_ words: CardWords) -> (key: String, paper: CardPaper) {
        guard words.kind != .jar, let all = raw[words.kind.rawValue] as? [String: [String: Any]] else { return ("", CardPaper()) }
        let key = Self.key(words), look = all[key] ?? [:]
        var paper = CardPaper()
        paper.high = look["high"] as? Double ?? 210
        paper.at = look["at"] as? Double ?? 100
        paper.strip = look["strip"] as? Double ?? 6
        paper.step = look["step"] as? Double
        paper.over = look["over"] as? [Double] ?? paper.over
        paper.pad = look["pad"] as? [Double] ?? paper.pad
        paper.isCentred = look["centre"] as? Bool ?? false
        paper.corner = look["corner"] as? Double ?? 0
        paper.name = look["name"] as? Double
        paper.ink = look["ink"] as? [String] ?? paper.ink
        paper.soft = look["soft"] as? [String] ?? paper.soft
        paper.rule = look["rule"] as? [String]
        paper.perches = look["perches"] as? [[Double]] ?? paper.perches
        return (key, paper)
    }
}

/// A page, worked out: how high it gets, where its words end, its paper at that height.
struct CardPlan: Equatable {
    /// A paper picture, and how much of its top and foot is never pulled.
    struct Sheet { let image: UIImage, caps: EdgeInsets }

    /// (A page is drawn again only when it's another plan.)
    private let id = UUID()
    static func == (a: CardPlan, b: CardPlan) -> Bool { a.id == b.id }
    let words: CardWords, fit: CardFit, paper: CardPaper
    /// Points of the card per unit of the paper.
    let k: CGFloat
    /// The words' height where they're cut, or nil: all of them are there.
    let cut: CGFloat?
    let size: CGSize, rows: Int
    /// What the scene needs to know about it.
    let page: ScenePage
    let sheet: Sheet?
    /// The rest is in the app.
    var isCut: Bool { cut != nil || words.isCut }

    @MainActor static func make(_ words: CardWords, _ scene: CardScene, _ fit: CardFit) -> CardPlan {
        let (key, paper) = CardPaper.of(words)
        let wide: Double = scene.page[1], units: Double = words.kind == .jar ? wide : words.kind == .letter ? 382 : 364
        let scale: Double = wide / units, over: Double = paper.over[0] + paper.over[1], k: CGFloat = CGFloat(scale) * fit.u
        func column(_ isCut: Bool) -> CardColumn { CardColumn(words: words, paper: paper, k: k, fit: fit, cut: nil, isCut: isCut, fills: nil) }
        /// In the paper's units, as everything below.
        func measure(_ view: some View, _ wide: Double) -> Double {
            let points = CGFloat(wide) * k
            let host = UIHostingController(rootView: view.frame(width: points).fixedSize(horizontal: false, vertical: true))
            return Double(host.sizeThatFits(in: CGSize(width: points, height: 20_000)).height / k)
        }
        let row = Double(column(false).row), lines = measure(column(false).text, units - paper.pad[1] - paper.pad[3])
        var high = measure(column(words.isCut), units) - over, shown: Double?
        // (57: what an open card is higher than its page, scenes.json "open")
        let more = words.kind == .jar ? 57 : 57 + Double(CardFit.said)
        let most = ((Double(fit.room / fit.u) - more) / scale).rounded(.down) - over
        if high > most {
            // too long for a card: the words end softly, and it says where the rest is
            let all = measure(column(true), units) - over, rows = max(((lines - (all - most)) / row).rounded(.down), 2)
            shown = rows * row
            high = all - lines + rows * row
        }
        high = max(high, paper.high, (scene.least / scale).rounded(.up))
        if let step = paper.step { high = paper.high + ((high - paper.high - 0.01) / step).rounded(.up) * step }
        var page = ScenePage(page: (high + over) * scale)
        page.fold = scene.fold(page.page)
        page.before = page.page
        page.perches = paper.perches.map { CGPoint(x: $0[0] * scale, y: ($0[1] + paper.over[0]) * scale) }
        return CardPlan(words: words, fit: fit, paper: paper, k: k, cut: shown.map { CGFloat($0) * k },
                        size: CGSize(width: CGFloat(units) * k, height: CGFloat(high + over) * k), rows: Int(((shown ?? lines) / row).rounded()), page: page,
                        sheet: key.isEmpty ? nil : lay("\(words.kind.rawValue)-\(key)", paper, high, k, fit.dark))
    }

    /// The paper at its height: its top, the strip that grows, its foot. A plain strip is pulled long; a pattern is laid again and again, in
    /// whole pixels, so no seam shows; a very long one is kept at two pixels a point, which is plenty under real letters.
    private static func lay(_ name: String, _ paper: CardPaper, _ high: Double, _ k: CGFloat, _ dark: Bool) -> Sheet? {
        guard let pic = CardFiles.picture(name, dark: dark, keeps: paper.step == nil).cgImage else { return nil }
        func px(_ n: Double) -> Int { Int((n * 3).rounded()) }
        let head = px(paper.at + CardPaper.bleed.top), strip = px(paper.strip), tail = pic.height - head - strip, points = k / 3
        guard paper.step != nil else {
            return Sheet(image: UIImage(cgImage: pic, scale: 1 / points, orientation: .up),
                         caps: EdgeInsets(top: CGFloat(head) * points, leading: 0, bottom: CGFloat(tail) * points, trailing: 0))
        }
        let all = px(high + CardPaper.bleed.top + CardPaper.bleed.foot), format = UIGraphicsImageRendererFormat()
        format.scale = 1
        format.opaque = false
        let image = UIGraphicsImageRenderer(size: CGSize(width: pic.width, height: all), format: format).image { _ in
            func part(_ from: Int, _ tall: Int, at y: Int) {
                guard tall > 0, let piece = pic.cropping(to: CGRect(x: 0, y: from, width: pic.width, height: tall)) else { return }
                UIImage(cgImage: piece).draw(in: CGRect(x: 0, y: y, width: pic.width, height: tall))
            }
            part(0, head, at: 0)
            for y in stride(from: head, to: all - tail - 1, by: max(strip, 1)) { part(head, strip, at: y) }
            part(head + strip, tail, at: all - tail)
        }
        let isLong = pic.width * all * 4 > 4_500_000, less = CGSize(width: image.size.width * 2 / 3, height: image.size.height * 2 / 3)
        return Sheet(image: isLong ? image.preparingThumbnail(of: less) ?? image : image, caps: EdgeInsets())
    }
}

/// The words of a page, with its margins; without `fills` only as high as they are.
private struct CardColumn: View {
    let words: CardWords, paper: CardPaper, k: CGFloat, fit: CardFit, cut: CGFloat?, isCut: Bool, fills: CGFloat?
    var rules = 0
    var heart: CardHeart?

    private var night: Int { fit.dark && words.kind != .jar ? 1 : 0 }
    private var soft: Color { (CardTone(text: paper.soft[night]) ?? .soft(fit.dark)).color }
    /// One row of the words, in the paper's units.
    var row: CGFloat {
        let plain: CGFloat = words.kind == .jar ? 26 : words.kind == .letter ? 32 : 30, font = CardFonts.face(words, scale: fit.grow).font
        return max((plain * fit.grow).rounded(), CTFontGetAscent(font) + CTFontGetDescent(font) + CTFontGetLeading(font))
    }

    /// The words alone.
    var text: some View {
        CardRows(text: words.text, face: CardFonts.face(words, scale: fit.grow * k), row: row * k)
            .frame(maxWidth: .infinity, alignment: paper.isCentred ? .center : .leading)
            .multilineTextAlignment(paper.isCentred ? .center : .leading)
    }

    var body: some View {
        VStack(alignment: paper.isCentred ? .center : .leading, spacing: 0) {
            if let when = words.when, !when.isEmpty {
                Text(verbatim: when).font(Font(CardFonts.rounded(14 * k * fit.grow, .semibold))).foregroundStyle(soft).fixedSize(horizontal: false, vertical: true).padding(.bottom, 6 * k)
            }
            if let title = words.title, !title.isEmpty {
                CardRows(text: title, face: CardFonts.face(words, title: true, part: words.kind == .note ? 1.38 : 1.36, scale: fit.grow * k), row: (words.kind == .note ? 36 : 38) * k * fit.grow)
                    .padding(.bottom, 4 * k)
            }
            lines
            Spacer(minLength: 0)
            foot
        }
        .multilineTextAlignment(paper.isCentred ? .center : .leading)
        .foregroundStyle((CardTone(text: paper.ink[night]) ?? .ink(fit.dark)).color)
        .padding(EdgeInsets(top: (paper.pad[0] + paper.over[0]) * k, leading: paper.pad[3] * k, bottom: (paper.pad[2] + paper.over[1]) * k, trailing: paper.pad[1] * k))
        .frame(height: fills, alignment: .top)
    }

    @ViewBuilder private var lines: some View {
        if let cut {
            text
                .frame(height: cut, alignment: .top)
                .mask(LinearGradient(stops: [.init(color: .black, location: max(0, 1 - 56 * k / cut)), .init(color: .clear, location: 1)], startPoint: .top, endPoint: .bottom))
                .background(alignment: .topLeading) { ruled }
        } else {
            text.background(alignment: .topLeading) { ruled }
        }
    }

    /// A notebook's or a lined letter's lines, one under each row.
    @ViewBuilder private var ruled: some View {
        if let rule = paper.rule, let tone = CardTone(text: rule[night]) {
            VStack(spacing: (row - 1.2) * k) { ForEach(0..<max(rules, 0), id: \.self) { _ in tone.color.frame(height: 1.2 * k) } }
                .padding(.top, (row - 1.2) * k)
                .padding(.leading, words.kind == .note ? -14 * k : 0)
        }
    }

    // MARK: its foot: the seal, who wrote it, where the rest is

    @ViewBuilder private var foot: some View {
        let side = CardHeart.side(words.kind), signature = 26 * fit.grow
        // (A little more where the heart is higher than the signature: the last line of the words stays clear of it.)
        let above: CGFloat = words.kind == .letter ? 14 : words.kind == .jar ? 8 : max(8, (side - signature) / 2 + 6)
        if paper.isCentred {
            VStack(spacing: 0) {
                // (As much room left of the name as right of it, so it stays in the middle.)
                if words.name.isEmpty {
                    place(side, signature)
                } else {
                    name.padding(.horizontal, (side + 5) * k).overlay(alignment: .trailing) { place(side, signature) }
                }
                if isCut { more.padding(.top, 5 * k) }
            }
            .frame(maxWidth: .infinity)
            .padding(.top, above * k)
        } else {
            HStack(alignment: .bottom, spacing: 10 * k) {
                if words.kind == .letter {
                    HStack(alignment: .bottom, spacing: 5 * k) {
                        if isCut { more } else { CardPicture("seal-\(words.seal)!", dark: false).frame(width: 46 * k, height: 47 * k) }
                        place(side, 47)
                    }
                    .layoutPriority(1)
                } else {
                    if isCut { more.layoutPriority(1) }
                    if words.kind == .note { place(side, signature) }
                }
                Spacer(minLength: 0)
                VStack(alignment: .trailing, spacing: 0) {
                    if words.kind == .letter, !words.isSignedOff, !words.name.isEmpty {
                        Text(verbatim: "yours, always —").font(Font(CardFonts.rounded(14 * k, .semibold))).foregroundStyle(soft).lineLimit(1).minimumScaleFactor(0.7).frame(height: 19 * k)
                    }
                    name
                }
                .frame(maxWidth: paper.name.map { CGFloat($0) * k }, alignment: .trailing)
            }
            .padding(.top, above * k)
            .padding(.trailing, paper.corner * k)
        }
    }

    /// The heart's own place in the signature's line, on the side away from the name. It's kept free on every page, so the heart never lies on the
    /// words or on a long name, and nothing moves when it lands.
    private func place(_ side: CGFloat, _ high: CGFloat) -> some View {
        Color.clear
            .frame(width: side * k, height: high * k)
            .overlay { if let heart { CardHeartPicture(heart: heart, side: side * k) } }
    }

    /// (A long name gets smaller, so it never lies on the seal or on the paper's stamp.)
    @ViewBuilder private var name: some View {
        if !words.name.isEmpty {
            let part: CGFloat = words.kind == .letter ? 1.36 : words.kind == .jar ? 16 / 21 : 1
            Text(verbatim: words.kind == .letter ? words.name : words.kind == .jar ? "— \(words.name)" : "— \(words.name.lowercased()) ♡")
                .font(Font(CardFonts.face(words, part: part, scale: fit.grow * k).font))
                .lineLimit(1)
                .minimumScaleFactor(0.5)
                .frame(height: (words.kind == .letter ? 34 : 26) * k * fit.grow)
        }
    }

    private var more: some View {
        Text(verbatim: "read on in ilov3u").font(Font(CardFonts.rounded(13.5 * k, .bold))).foregroundStyle(soft).lineLimit(1).minimumScaleFactor(0.7).frame(height: 20 * k)
    }
}

/// The page itself, on its paper.
struct CardPage: View {
    let plan: CardPlan
    var heart: CardHeart?

    var body: some View {
        CardColumn(words: plan.words, paper: plan.paper, k: plan.k, fit: plan.fit, cut: plan.cut, isCut: plan.isCut, fills: plan.size.height, rules: plan.rows, heart: heart)
            .frame(width: plan.size.width, height: plan.size.height, alignment: .top)
            .background(alignment: .topLeading) { ground }
            .compositingGroup()
    }

    @ViewBuilder private var ground: some View {
        let k = plan.k, bleed = CardPaper.bleed
        if let sheet = plan.sheet {
            Image(uiImage: sheet.image)
                .resizable(capInsets: sheet.caps, resizingMode: .stretch)
                .frame(width: plan.size.width + bleed.side * 2 * k, height: plan.size.height + (bleed.top + bleed.foot - plan.paper.over[0] - plan.paper.over[1]) * k)
                .offset(x: -bleed.side * k, y: (plan.paper.over[0] - bleed.top) * k)
        } else if plan.words.kind == .jar {
            let tones = CardWords.slips[plan.words.paper] ?? CardWords.slips["cream"]!, shape = RoundedRectangle(cornerRadius: 9 * k, style: .continuous)
            let fold = tones.edge.mixed(0.09, into: tones.sheet)
            shape.fill(LinearGradient(stops: [.init(color: tones.sheet.color, location: 0.5), .init(color: fold.color, location: 0.5)], startPoint: .top, endPoint: .bottom))
                .overlay { shape.strokeBorder(tones.edge.color, lineWidth: 1.3 * k) }
                .shadow(color: CardTone(0x46152a).color.opacity(0.16), radius: 3 * k, y: 2 * k)
        }
    }
}

/// The heart on a page: how it plays its own little scene (scenes.json "heart"), and whether it went.
struct CardHeart: Equatable {
    /// How wide it is, in the paper's units: on a letter it stands beside the seal.
    static func side(_ kind: CardWords.Kind) -> CGFloat { kind == .letter ? 42 : 34 }
    var play: ScenePlay
    /// It didn't go: it's there, but pale.
    var isPale = false

    /// It lands at `date` (with its small beat), was there before, or beats once more.
    static func lands(_ date: Date) -> CardHeart { CardHeart(play: ScenePlay(start: date, from: 0, to: CardScene.named("heart").done)) }
    static var rests: CardHeart { CardHeart(play: ScenePlay(from: CardScene.named("heart").done, to: CardScene.named("heart").done)) }
    static func beats(_ date: Date) -> CardHeart {
        let once = CardScene.named("heart").sent
        return CardHeart(play: ScenePlay(start: date, from: once.lowerBound, to: once.upperBound))
    }
}

private struct CardHeartPicture: View {
    let heart: CardHeart, side: CGFloat

    var body: some View {
        ScenePlayer(scene: CardScene.named("heart"), page: ScenePage(), play: heart.play, wide: side, u: side / 364, dark: false) { _, _ in EmptyView() }
            .frame(width: side, height: side, alignment: .topLeading)
            .opacity(heart.isPale ? 0.45 : 1)
            .animation(.easeOut(duration: 0.25), value: heart.isPale)
            .allowsHitTesting(false)
    }
}
