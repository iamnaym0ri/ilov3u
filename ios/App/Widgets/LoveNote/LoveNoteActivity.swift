import ActivityKit
import SwiftUI
import WidgetKit

// A drawing from the partner on the lock screen itself, in colour (request 503): glass and ink only, up
// to 160 pt high, for up to 8 hours or until it's wiped. The activity carries an opaque id; the drawing
// is read from that id's own small file on this phone (Shared/DrawnCard.swift) and painted here. A card is
// painted once and stays as it was, so it must never need the store (request 539). Anything it can't (or
// mustn't) show is a small neutral heart.
struct LoveNoteActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: DrawnAttributes.self) { context in
            LoveNoteOnLockScreen(shown: Shown(context.state, stale: context.isStale))
                .activityBackgroundTint(.clear)
                .activitySystemActionForegroundColor(.white)
                .widgetURL(Shown.link(context.state.id))
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.center) { LoveNoteOnLockScreen(shown: Shown(context.state, stale: context.isStale), height: 110) }
            } compactLeading: {
                heart
            } compactTrailing: {
                LoveNotePencil().stroke(Color(LoveNoteDrawing.color(LoveNotePaper.nightRed)), style: StrokeStyle(lineWidth: 1.6, lineCap: .round, lineJoin: .round)).frame(width: 16, height: 16)
            } minimal: {
                heart
            }
            .widgetURL(Shown.link(context.state.id))
        }
    }

    private var heart: some View {
        LoveNoteHeart().fill(Color(LoveNoteDrawing.color(LoveNotePaper.nightRed))).frame(width: 16, height: 14)
    }

    /// What an opaque id stands for on this phone, if it may be shown now.
    struct Shown {
        let drawing: LoveNoteDrawing?
        /// The first card (request 539), which only lets iOS ask: whose drawings will land here.
        let hello: String?
        init(_ state: DrawnAttributes.ContentState, stale: Bool) {
            hello = state.hello
            drawing = stale || hello != nil ? nil : DrawnCards.read(state.id)?.drawing
        }
        static func link(_ opaque: String) -> URL {
            let id = DrawnCards.read(opaque).flatMap { UUID(uuidString: $0.item) != nil ? $0.item.lowercased() : nil }
            return URL(string: "ilov3u://open/world/draw" + (id.map { "?item=\($0)" } ?? ""))!
        }
    }
}

struct LoveNoteOnLockScreen: View {
    let shown: LoveNoteActivity.Shown
    var height: CGFloat = 160
    @Environment(\.colorScheme) private var scheme
    /// The screen's own: iOS shows a grey block for a card's picture with more pixels than the card has (an iPhone 11's 2x).
    @Environment(\.displayScale) private var displayScale

    var body: some View {
        if let drawing = shown.drawing {
            GeometryReader { box in
                Image(uiImage: drawing.inkImage(size: box.size, scale: displayScale, padding: 12, minWidth: 2.2, ink: LoveNotePaper("cream", dark: scheme == .dark).ink))
                    .resizable()
                    // Any ink reads on any wallpaper: its night colours on dark glass, the soft edge under it.
                    .scaledToFit()
            }
            .frame(height: height)
            .accessibilityElement()
            .accessibilityLabel("a drawing on your screen")
        } else if let name = shown.hello {
            Text(name.isEmpty ? "their drawings land here ♡" : "\(name)'s drawings land here ♡")
                .font(LoveNoteType.hand(22)).foregroundStyle(.white).lineLimit(2).minimumScaleFactor(0.7).multilineTextAlignment(.center)
                .shadow(color: .black.opacity(0.3), radius: 3)
                .padding(.horizontal, 20).padding(.vertical, 22)
        } else {
            LoveNoteHeart().stroke(.white.opacity(0.85), style: StrokeStyle(lineWidth: 2, lineCap: .round)).frame(width: 26, height: 23).padding(18)
        }
    }
}
