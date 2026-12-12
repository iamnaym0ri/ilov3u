import SwiftUI
import WidgetKit

// The app's look for widgets (setup 2j, the v3 palette in brand/theme): white-pink paper fading to
// the splash pink, plum ink, the rosy heart. The names are historical (lilac = the pink top).
enum AppTheme {
    static let paper = Color(red: 1.000, green: 0.992, blue: 0.996)        // #fffdfe surface
    static let lilac = Color(red: 0.984, green: 0.918, blue: 0.961)      // #fbeaf5 header-bg
    static let lilacDeep = Color(red: 0.922, green: 0.757, blue: 0.843)  // #ebc1d7 (the old deep lilac, in the plum-rose family)
    static let lid = Color(red: 0.816, green: 0.506, blue: 0.667)        // #d081aa
    static let plum = Color(red: 0.306, green: 0.106, blue: 0.220)       // #4e1b38 text
    static let soft = Color(red: 0.427, green: 0.263, blue: 0.349)       // #6d4359 text-muted
    static let heart = Color(red: 0.890, green: 0.220, blue: 0.373)      // #e3385f accent-red

    static let noteColors: [Color] = [
        Color(red: 1.0, green: 0.957, blue: 0.788),  // #fff4c9
        Color(red: 1.0, green: 0.851, blue: 0.902),  // #ffd9e6
        Color(red: 0.875, green: 0.953, blue: 1.0),  // #dff3ff
        Color(red: 0.914, green: 1.0, blue: 0.894),  // #e9ffe4
    ]

    static var background: some View {
        LinearGradient(colors: [paper, lilac, lilacDeep], startPoint: .topLeading, endPoint: .bottomTrailing)
    }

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
    /// Lilac paper on the Home Screen; the system's own look on the Lock Screen.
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

