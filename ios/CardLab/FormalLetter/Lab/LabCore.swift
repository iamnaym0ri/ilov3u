import CoreGraphics
import CoreText
import Foundation
import ImageIO
import SwiftUI
import UniformTypeIdentifiers

// The formal letter's render lab (shared by the macOS runner and the simulator app): sample
// letters, and rendering a FormalLetterScene at an exact moment to an image, a sheet or a video.

enum LabFixtures {
    /// 4 March 2027, 19:30 UTC (fixed, so every render is the same).
    static let written = Date(timeIntervalSince1970: 1_804_188_600)
    /// 20 March 2027, 00:00 UTC: the locked sample opens then.
    static let springDay = Date(timeIntervalSince1970: 1_805_500_800)

    static let medium = FormalLetterContent(
        title: "a small milestone",
        text: """
        Dear you, this is the medium sample. Its words are invented for the card lab, and its only job is to fill a few paragraphs with something that reads like a letter.

        The middle paragraph wanders a little: a walk by the water, a book left open on the table, a pot of tea gone cold because the conversation was better. Some sentences are long enough to wrap over several lines, and some are not.

        The last paragraph wraps things up, says something kind about tomorrow, and leaves room for the sign-off.
        """,
        from: "partner B", kind: "note", date: written)

    static let short = FormalLetterContent(
        title: "just because",
        text: "A short sample: one paragraph, a couple of sentences, nothing that needs a second page. It stops ri",
        from: "partner B", kind: "note", date: written)

    static let openWhen = FormalLetterContent(
        title: "for a slow evening",
        text: """
        Open this one when the evening feels long. Make something warm to drink first.

        This sample is here to show the "open when" label above the title, with a couple of short paragraphs under it. 🌙

        That's the end of it: short, quiet, and invented for the lab like every other letter here.
        """,
        from: "partner B", kind: "open_when", openWhen: "the evening feels long", date: written)

    static let locked = FormalLetterContent(
        title: "for the first warm day",
        text: "Not yet. Soon. 🌷",
        from: "partner B", kind: "open_when", openWhen: "it's the first day of spring", date: written, lockedUntil: springDay)

    static let birthday = FormalLetterContent(
        heading: "Happy birthday, you,",
        title: "for your birthday",
        text: """
        This is the birthday sample. The heading above replaces the usual one, and the card wears its party colours.

        A second paragraph lists a few made-up wishes: a slow breakfast, a sunny window seat, a cake with more candles than anyone counts.

        A last paragraph, so the sign-off has somewhere to sit. 🎂
        """,
        from: "partner B", kind: "birthday", date: written)

    static let mascot = FormalLetterContent(
        heading: "a letter for you \u{2709}",
        title: "from the little helper",
        text: """
        Hello from the mascot. This sample shows the mascot's letter styling: its own label, its own sign-off and the same paper as the others.

        It says nothing important on purpose. A sentence about the weather, a sentence about snacks, and a reminder to drink some water.

        That is all the mascot has to say today.
        """,
        from: "mascot", kind: "note", date: written)

    static let noTitle = FormalLetterContent(
        title: "",
        text: "No title on this one: the text starts straight under the heading and runs for a sentence or two, then s",
        from: "partner B", kind: "note", date: nil)

    static let truncatedPush = FormalLetterContent(
        title: "the long one",
        text: "This is the start of a letter that arrived through a notification and was cut short, so the card shows a hint to open the app for t",
        from: "partner B", kind: "note", date: written, truncated: true)

    static let long: FormalLetterContent = {
        let paragraphs = [
            "The long sample repeats these five paragraphs until it passes six thousand characters, so the scroll, the page edges and the fade all get a proper workout. 🌿",
            "Paragraph two is about nothing much: a bus that came early for once, a bakery that had the good bread left, a cat on a wall that would not be ignored.",
            "Paragraph three is the longest. It keeps going, clause after clause, the way a letter does when its writer is in no hurry: a little about the week, a little about the weekend, a little about the plans that might happen and the ones that probably won't, and a line about how none of that matters much.",
            "Paragraph four is short and to the point.",
            "Paragraph five brings it back round, mentions the weather again, and gets ready to start over from the top for the next lap.",
        ]
        var text = ""
        var index = 0
        while text.count < 6200 {
            text += (text.isEmpty ? "" : "\n\n") + paragraphs[index % paragraphs.count]
            index += 1
        }
        text += "And a last line that stops halfway, so the end of the te"
        return FormalLetterContent(title: "a very long letter, for testing", text: text, from: "partner B", kind: "note", date: written)
    }()

    /// The longest a letter can be (20,000 characters).
    static let huge: FormalLetterContent = {
        var content = long
        var text = content.text
        while text.count < 19_900 { text += "\n\n" + long.text.prefix(1200) }
        content.text = String(text.prefix(20_000))
        content.title = "all of it"
        return content
    }()

    static let all: [(String, FormalLetterContent)] = [
        ("short", short), ("medium", medium), ("openwhen", openWhen), ("birthday", birthday), ("mascot", mascot),
        ("notitle", noTitle), ("truncated", truncatedPush), ("long", long), ("locked", locked),
    ]

    /// Awkward ones: emoji only, Chinese, an unbreakable word, a very long title, accents and dashes.
    static let edges: [(String, FormalLetterContent)] = [
        ("emoji", FormalLetterContent(title: "🌷🌷🌷", text: "🌷🌷🌷🫖📮✨", from: "partner B", date: written)),
        ("cjk", FormalLetterContent(title: "一封信", text: "One line of sample text, then a short pause", from: "partner B", date: written)),
        ("longword", FormalLetterContent(title: "look", text: "a link that won't break: https://ilov3u.love/a/very/long/sample/path/that/keeps/on/going?first=1&second=2 and then a word with no spaces at all: Pneumonoultramicroscopicsilicovolcanoconiosisandabitmore.", from: "partner B", date: written)),
        ("longtitle", FormalLetterContent(title: "A title that is far too long for the space it has, so the card has to decide where it stops and what it keeps", text: "short and sweet.", from: "partner B", kind: "note", date: written)),
        ("accents", FormalLetterContent(title: "crêpes & café — à bientôt", text: "Accents in the title and a dash, plain words here. A little more text to fill a line or two of the c", from: "partner B", date: written)),
        ("noheading", FormalLetterContent(heading: "", title: "", text: "hello 🌙", from: "", date: nil)),
    ]

    static func named(_ name: String) -> FormalLetterContent {
        if name == "huge" { return huge }
        if let edge = edges.first(where: { $0.0 == name }) { return edge.1 }
        return all.first { $0.0 == name }?.1 ?? medium
    }

    static func isLocked(_ name: String) -> Bool { named(name).isLocked(at: written) }
}

@MainActor
enum LabRender {
    static var scrollable = ProcessInfo.processInfo.environment["SCROLLABLE"] != "0"

    static func geometry(_ content: FormalLetterContent, width: CGFloat, locked: Bool) -> FormalLetterGeometry {
        FormalLetterGeometry.make(content: content, width: width, scrollable: scrollable, locked: locked)
    }

    /// The card at one moment (`time` nil = sealed, with `idle` seconds of idle loop), on its own background.
    static func scene(_ content: FormalLetterContent, width: CGFloat, time: Double?, idle: Double, wiggle: Double? = nil,
                      locked: Bool = false, height: CGFloat? = nil, restTime: Double? = nil) -> some View {
        let g = geometry(content, width: width, locked: locked)
        let h = height ?? (time == nil || locked ? g.sealedHeight : g.openHeight)
        return FormalLetterScene(content: content, time: time, idle: idle, wiggle: wiggle, width: width,
                                 scrollable: scrollable, locked: locked, restTime: restTime)
            .frame(width: width, height: h, alignment: .top)
            .background(FormalLetterPalette.background)
            .environment(\.colorScheme, .light)
    }

    static func image<V: View>(_ view: V, scale: CGFloat) -> CGImage? {
        let renderer = ImageRenderer(content: view)
        renderer.scale = scale
        return renderer.cgImage
    }

    static func writePNG(_ image: CGImage, to path: String) {
        let url = URL(fileURLWithPath: path) as CFURL
        guard let dest = CGImageDestinationCreateWithURL(url, UTType.png.identifier as CFString, 1, nil) else { return }
        CGImageDestinationAddImage(dest, image, nil)
        CGImageDestinationFinalize(dest)
    }

    /// Several frames side by side in a grid, each labelled.
    static func sheet(_ frames: [(String, CGImage)], columns: Int, gap: Int = 12, background: CGColor? = nil) -> CGImage? {
        guard let first = frames.first?.1 else { return nil }
        let fw = frames.map { $0.1.width }.max() ?? first.width
        let fh = frames.map { $0.1.height }.max() ?? first.height
        let label = 26
        let rows = (frames.count + columns - 1) / columns
        let W = columns * fw + (columns + 1) * gap
        let H = rows * (fh + label) + (rows + 1) * gap
        guard let ctx = CGContext(data: nil, width: W, height: H, bitsPerComponent: 8, bytesPerRow: 0,
                                  space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)
        else { return nil }
        ctx.setFillColor(background ?? CGColor(red: 0.16, green: 0.13, blue: 0.2, alpha: 1))
        ctx.fill(CGRect(x: 0, y: 0, width: W, height: H))
        for (index, frame) in frames.enumerated() {
            let col = index % columns, row = index / columns
            let x = gap + col * (fw + gap)
            let yTop = gap + row * (fh + label + gap)
            let y = H - yTop - label - frame.1.height
            ctx.draw(frame.1, in: CGRect(x: x, y: y, width: frame.1.width, height: frame.1.height))
            drawLabel(ctx, frame.0, x: x + 4, y: H - yTop - label + 6, dark: background != nil)
        }
        return ctx.makeImage()
    }

    private static func drawLabel(_ ctx: CGContext, _ text: String, x: Int, y: Int, dark: Bool) {
        let font = CTFontCreateWithName("Menlo-Bold" as CFString, 16, nil)
        let color = dark ? CGColor(red: 0.3, green: 0.18, blue: 0.39, alpha: 1) : CGColor(red: 1, green: 0.9, blue: 0.95, alpha: 1)
        let attr = NSAttributedString(string: text, attributes: [
            NSAttributedString.Key(kCTFontAttributeName as String): font,
            NSAttributedString.Key(kCTForegroundColorAttributeName as String): color,
        ])
        let line = CTLineCreateWithAttributedString(attr)
        ctx.textPosition = CGPoint(x: x, y: y)
        CTLineDraw(line, ctx)
    }

    /// RGBA bytes of an image at a fixed size (for piping frames into ffmpeg), top-aligned.
    static func rgba(_ image: CGImage, width: Int, height: Int) -> Data {
        var data = Data(count: width * height * 4)
        data.withUnsafeMutableBytes { raw in
            guard let ctx = CGContext(data: raw.baseAddress, width: width, height: height, bitsPerComponent: 8, bytesPerRow: width * 4,
                                      space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)
            else { return }
            ctx.setFillColor(CGColor(red: 0.98, green: 0.95, blue: 0.99, alpha: 1))
            ctx.fill(CGRect(x: 0, y: 0, width: width, height: height))
            ctx.draw(image, in: CGRect(x: 0, y: height - image.height, width: image.width, height: image.height))
        }
        return data
    }
}
