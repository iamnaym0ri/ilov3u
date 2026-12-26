import ActivityKit
import SwiftUI
import WidgetKit

// A drawing from the partner on the lock screen itself, in colour (request 503): glass and ink only, up
// to 160 pt high, for up to 8 hours or until it's wiped. The activity carries an opaque id; the drawing
// is read from the core's store on this phone and painted here. Anything it can't (or mustn't) show is
// a small neutral heart.
struct LoveNoteActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: DrawnAttributes.self) { context in
            LoveNoteOnLockScreen(shown: Shown(context.state.id, stale: context.isStale))
                .activityBackgroundTint(.clear)
                .activitySystemActionForegroundColor(.white)
                .widgetURL(Shown.link(context.state.id))
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.center) { LoveNoteOnLockScreen(shown: Shown(context.state.id, stale: context.isStale), height: 110) }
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
        init(_ opaque: String, stale: Bool) {
            guard !stale, DrawnPrefs.on == true, let host = RustCore.extensionHost(), !LoveNotes.locked(host) else { drawing = nil; return }
            drawing = LoveNotes.shown(opaque, host: host)?.drawing
        }
        static func link(_ opaque: String) -> URL {
            let id = DrawnPrefs.item(opaque).flatMap { UUID(uuidString: $0) != nil ? $0.lowercased() : nil }
            return URL(string: "ilov3u://open/world/draw" + (id.map { "?item=\($0)" } ?? ""))!
        }
    }
}

struct LoveNoteOnLockScreen: View {
    let shown: LoveNoteActivity.Shown
    var height: CGFloat = 160
    @Environment(\.colorScheme) private var scheme

    var body: some View {
        if let drawing = shown.drawing {
            GeometryReader { box in
                Image(uiImage: drawing.inkImage(size: box.size, scale: 3, padding: 12, minWidth: 2.2, ink: LoveNotePaper("cream", dark: scheme == .dark).ink))
                    .resizable()
                    .scaledToFit()
                    // Any ink reads on any wallpaper: its night colours on dark glass, a soft light around it.
                    .shadow(color: .white.opacity(0.35), radius: 3)
            }
            .frame(height: height)
            .accessibilityElement()
            .accessibilityLabel("a drawing on your screen")
        } else {
            LoveNoteHeart().stroke(.white.opacity(0.85), style: StrokeStyle(lineWidth: 2, lineCap: .round)).frame(width: 26, height: 23).padding(18)
        }
    }
}
