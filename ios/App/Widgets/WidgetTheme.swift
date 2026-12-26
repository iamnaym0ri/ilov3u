import SwiftUI
import WidgetKit

// The app's look for the note jar's and our stats' widgets: the love palette (brand/theme/palette.json,
// v6), light and dark. Flat: cream paper, wine ink, one red. The names are historical (plum = the ink).
enum AppTheme {
    static let paper = both(0xFFF8F3, 0x1D0F14)   // bg
    static let plum = both(0x46152A, 0xFDEEED)    // text
    static let soft = both(0x6A4150, 0xE0C3C6)    // text-muted
    static let heart = both(0xC32344, 0xF65C76)   // primary; in dark accent-red, which reads on it

    private static func both(_ light: UInt32, _ dark: UInt32) -> Color {
        Color(uiColor: UIColor { rgb($0.userInterfaceStyle == .dark ? dark : light) })
    }
    private static func rgb(_ hex: UInt32) -> UIColor {
        UIColor(red: CGFloat((hex >> 16) & 0xFF) / 255, green: CGFloat((hex >> 8) & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
    }

    static var background: some View { paper }

    static func rounded(_ size: CGFloat, _ weight: Font.Weight = .regular) -> Font {
        .system(size: size, weight: weight, design: .rounded)
    }

    /// The little "ilov3u ✦" mark in a corner.
    static var mark: some View {
        Text("ilov3u ✦")
            .font(.system(size: 11, weight: .semibold, design: .serif).italic())
            .foregroundStyle(soft)
    }
}

extension View {
    /// Cream paper on the Home Screen; the system's own look on the Lock Screen.
    @ViewBuilder
    func appContainer(_ family: WidgetFamily) -> some View {
        switch family {
        case .accessoryCircular, .accessoryRectangular, .accessoryInline:
            containerBackground(for: .widget) { Color.clear }
        default:
            containerBackground(for: .widget) { AppTheme.background }
        }
    }
}

