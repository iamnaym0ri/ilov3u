import SwiftUI
import UIKit
import WidgetKit

// What the three widgets share: how the system draws them, their pictures, a colour that can be mixed, the paper
// behind them and the two birds. The pictures (Pictures/wg-*.png) are made from the app's own
// drawings by the web app's lab (README of round 7, widgets); every place and size is the page's (src/world/me/widgets).

/// How the system is about to draw a widget.
struct WidgetLook: Hashable {
    var dark = false
    /// A tinted or clear Home Screen (iOS 18), or an iPad's Lock Screen: the ground is the system's, and only
    /// pictures that ask for it keep their colours.
    var mono = false
    /// Reduced motion: nothing moves or grows, words and marks only fade.
    var still = false

    init(scheme: ColorScheme, mode: WidgetRenderingMode, showsBackground: Bool, still: Bool) {
        self.still = still
        mono = mode != .fullColor
        // StandBy takes the paper away and shows black.
        dark = scheme == .dark || (!showsBackground && mode == .fullColor)
    }

    var ink: Color { mono ? .white : (dark ? WidgetTone(0xfdeeed) : WidgetTone(0x46152a)).color }
    /// Words one can press.
    var press: Color { mono ? .white : (dark ? WidgetTone(0xffa3b0) : WidgetTone(0xb3213f)).color }
    var thread: Color { (dark || mono ? WidgetTone(0xf0586f) : WidgetTone(0xcf2f4b)).color }
    /// What a signal's tile is mixed into (the chat's own paper).
    var paper: WidgetTone { dark ? WidgetTone(0x38232a) : WidgetTone(0xffffff) }

    /// Something that moves or grows; it only fades while motion is reduced. (WidgetKit ends every change after two seconds.)
    func move(_ spring: Animation) -> Animation { still ? .easeInOut(duration: 0.3) : spring }

    var ground: LinearGradient {
        let tones = dark ? [WidgetTone(0x2b171d), WidgetTone(0x1d0f14)] : [WidgetTone(0xfffaf5), WidgetTone(0xffeee6)]
        return LinearGradient(colors: tones.map(\.color), startPoint: .top, endPoint: .bottom)
    }
}

/// A colour one can mix, as CSS `color-mix(in srgb, …)` does it.
struct WidgetTone: Hashable {
    var red: Double, green: Double, blue: Double

    init(_ hex: UInt32) {
        red = Double((hex >> 16) & 0xff) / 255
        green = Double((hex >> 8) & 0xff) / 255
        blue = Double(hex & 0xff) / 255
    }

    /// "#rrggbb", or nil for anything else.
    init?(text: String?) {
        guard let text, text.count == 7, text.hasPrefix("#"), let hex = UInt32(text.dropFirst(), radix: 16) else { return nil }
        self.init(hex)
    }

    /// This much of it, the rest `other`.
    func mixed(_ part: Double, into other: WidgetTone) -> WidgetTone {
        var out = other
        out.red += (red - other.red) * part
        out.green += (green - other.green) * part
        out.blue += (blue - other.blue) * part
        return out
    }

    var color: Color { Color(.sRGB, red: red, green: green, blue: blue, opacity: 1) }
}

/// One of the pictures in Pictures/: "heart", or "shelf" with its day and its night drawing. It fills its frame and keeps its
/// colours on a tinted Home Screen.
struct WidgetPicture: View {
    let image: UIImage

    /// One copy of each, however many tiles and entries show it.
    private static let kept = NSCache<NSString, UIImage>()

    private static func once(_ key: String, _ make: () -> UIImage?) -> UIImage {
        if let image = kept.object(forKey: key as NSString) { return image }
        guard let image = make() else { return UIImage() }
        kept.setObject(image, forKey: key as NSString)
        return image
    }

    init(_ name: String, dark: Bool = false) {
        image = Self.once("\(name) \(dark)") {
            let path = Bundle.main.path(forResource: "wg-\(name)-\(dark ? "dark" : "light")", ofType: "png")
                ?? Bundle.main.path(forResource: "wg-\(name)", ofType: "png")
            return path.flatMap { UIImage(contentsOfFile: $0) }
        }
    }

    /// An emoji as a picture: as text it would turn into a white blob on a tinted Home Screen.
    init(emoji: String, side: CGFloat) {
        image = Self.once("\(emoji) \(side)") { Self.drawn(emoji, side: side) }
    }

    private static func drawn(_ emoji: String, side: CGFloat) -> UIImage {
        let format = UIGraphicsImageRendererFormat()
        format.scale = 3
        format.opaque = false
        return UIGraphicsImageRenderer(size: CGSize(width: side, height: side), format: format).image { _ in
            var font = UIFont.systemFont(ofSize: side * 0.86)
            var size = (emoji as NSString).size(withAttributes: [.font: font])
            // two emoji, or a word: smaller, so it fits
            if size.width > side * 1.12 {
                font = UIFont.systemFont(ofSize: side * 0.86 * side / size.width)
                size = (emoji as NSString).size(withAttributes: [.font: font])
            }
            (emoji as NSString).draw(at: CGPoint(x: (side - size.width) / 2, y: (side - size.height) / 2), withAttributes: [.font: font])
        }
    }

    var body: some View {
        if #available(iOS 18.0, *) {
            Image(uiImage: image).resizable().widgetAccentedRenderingMode(.fullColor)
        } else {
            Image(uiImage: image).resizable()
        }
    }
}

/// One of the two birds, its feet on `foot`: the lilac one is you, the red one is them.
struct WidgetBird: View {
    enum Who { case you, them }
    let who: Who
    let foot: CGPoint
    /// The widget's unit: its height / 158.
    let u: CGFloat
    let dark: Bool

    var body: some View {
        let size = CGSize(width: 27.5 * u, height: 18.7 * u)
        WidgetPicture(who == .you ? "bird-you" : "bird-them", dark: dark)
            .frame(width: size.width, height: size.height)
            .position(x: foot.x + size.width * (who == .you ? -0.038 : 0.038), y: foot.y - size.height / 2)
            .accessibilityHidden(true)
    }
}
