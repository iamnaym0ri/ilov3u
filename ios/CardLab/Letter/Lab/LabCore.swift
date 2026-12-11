import CoreGraphics
import Foundation
import ImageIO
import SwiftUI
import UniformTypeIdentifiers

// The render lab's shared part (macOS runner and the simulator app): sample notes, and rendering a
// LetterScene at an exact moment to an image, a contact sheet or a video.

enum LabFixtures {
    static let heading = "a little note for you ✉︎"

    static let short = LetterContent(heading: heading, title: nil,
                                     text: "A short sample, just to see one line sit on the card.",
                                     byline: "— your person", truncated: false)

    static let medium = LetterContent(heading: heading, title: "for a long day",
                                      text: "This card lab letter is invented from start to finish. It runs to a few sentences so the paragraph wraps over several lines, which is all the layout needs to be checked. It stops partway through a",
                                      byline: "— your person", truncated: false)

    static let long = LetterContent(heading: heading, title: "a small milestone 🌸",
                                    text: """
                                    Dear you, this is the long sample. It exists to fill the card from top to bottom so the scroll, the fade and the page edges all have something to do.

                                    Paragraph two talks about nothing in particular: a walk, a pot of soup, a song stuck on repeat. Some sentences are short. Others wander on for a while before they find a full stop, just to see how a long line breaks. 🍵

                                    Paragraph three is here for rhythm. A list of small things works well: the light in the afternoon, a good pen, the sound of rain on a window, the first sip of something warm.

                                    Paragraph four repeats the idea with different words, because a real letter rarely stays on one topic and the lab should look like one. It closes with a heart, as many letters do. ❤️

                                    Paragraph five is nearly the end. It mentions tomorrow, and the day after, and how a long letter is just a short one that kept going.

                                    That's the last line, so the sign-off can sit under it.
        """,
                                    byline: "— your person", truncated: false)

    static let noByline = LetterContent(heading: heading, title: "hey you",
                                        text: "No sign-off on this one, and the text is cut",
                                        byline: "", truncated: true)

    /// No emoji anywhere (the simulator runtime has no emoji font, so this isolates that cost).
    static let plain = LetterContent(heading: "a little note for you", title: "for a long day",
                                     text: "Plain words only: a greeting, a couple of sentences of no great importance, and a sign-off. Some lines are long and some are short, so the spacing gets a fair test. It stops partway through",
                                     byline: "— your person", truncated: false)

    static let all: [(String, LetterContent)] = [("short", short), ("medium", medium), ("long", long), ("nobyline", noByline)]

    /// Awkward ones: emoji only, Chinese, an unbreakable link, a title too long for two lines, no heading.
    static let edges: [(String, LetterContent)] = [
        ("emoji", LetterContent(heading: heading, title: nil, text: "🌷🌷🌷🫖📮✨", byline: "— your person")),
        ("cjk", LetterContent(heading: heading, title: "你好 🌙", text: "One line of sample text, then a short pause", byline: "— your person")),
        ("url", LetterContent(heading: heading, title: nil, text: "a link that won't break: https://ilov3u.love/a/very/long/sample/path/that/keeps/on/going?first=1&second=2 and then a few more words", byline: "— your person")),
        ("longtitle", LetterContent(heading: heading, title: "A title that is far too long for two lines on the card, so it has to give up somewhere ✂︎", text: "short and sweet.", byline: "— your person")),
        ("noheading", LetterContent(heading: "", title: nil, text: "hello 🌙", byline: "")),
        ("café", LetterContent(heading: "a little note for you ✉︎", title: "crêpes & café", text: "Accents in the title, plain words here. A little more text to fill a line or t", byline: "— your person")),
    ]

    static func named(_ name: String) -> LetterContent {
        if name == "plain" { return plain }
        if let edge = edges.first(where: { $0.0 == name }) { return edge.1 }
        return all.first { $0.0 == name }?.1 ?? short
    }
}

@MainActor
enum LabRender {
    /// The card at one moment (`time` nil = sealed, with `idle` seconds of idle loop), on its own background.
    static func scene(_ content: LetterContent, width: CGFloat, time: Double?, idle: Double, height: CGFloat? = nil) -> some View {
        let g = LetterGeometry.make(content: content, width: width)
        let h = height ?? (time == nil ? g.sealedHeight : g.openHeight)
        return LetterScene(content: content, time: time, idle: idle, width: width)
            .frame(width: width, height: h, alignment: .top)
            .background(LetterPalette.background)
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

    /// Several frames side by side in a grid, each labelled with its time.
    static func sheet(_ frames: [(String, CGImage)], columns: Int, gap: Int = 12) -> CGImage? {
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
        ctx.setFillColor(CGColor(red: 0.16, green: 0.13, blue: 0.2, alpha: 1))
        ctx.fill(CGRect(x: 0, y: 0, width: W, height: H))
        for (index, frame) in frames.enumerated() {
            let col = index % columns, row = index / columns
            let x = gap + col * (fw + gap)
            let yTop = gap + row * (fh + label + gap)
            let y = H - yTop - label - frame.1.height
            ctx.draw(frame.1, in: CGRect(x: x, y: y, width: frame.1.width, height: frame.1.height))
            drawLabel(ctx, frame.0, x: x + 4, y: H - yTop - label + 6)
        }
        return ctx.makeImage()
    }

    private static func drawLabel(_ ctx: CGContext, _ text: String, x: Int, y: Int) {
        let font = CTFontCreateWithName("Menlo-Bold" as CFString, 16, nil)
        let attr = NSAttributedString(string: text, attributes: [
            NSAttributedString.Key(kCTFontAttributeName as String): font,
            NSAttributedString.Key(kCTForegroundColorAttributeName as String): CGColor(red: 1, green: 0.9, blue: 0.95, alpha: 1),
        ])
        let line = CTLineCreateWithAttributedString(attr)
        ctx.textPosition = CGPoint(x: x, y: y)
        CTLineDraw(line, ctx)
    }

    /// RGBA bytes of an image at a fixed size (for piping frames into ffmpeg).
    static func rgba(_ image: CGImage, width: Int, height: Int) -> Data {
        var data = Data(count: width * height * 4)
        data.withUnsafeMutableBytes { raw in
            guard let ctx = CGContext(data: raw.baseAddress, width: width, height: height, bitsPerComponent: 8, bytesPerRow: width * 4,
                                      space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)
            else { return }
            ctx.setFillColor(CGColor(red: 0.99, green: 0.96, blue: 0.98, alpha: 1))
            ctx.fill(CGRect(x: 0, y: 0, width: width, height: height))
            ctx.draw(image, in: CGRect(x: 0, y: height - image.height, width: image.width, height: image.height))
        }
        return data
    }
}
