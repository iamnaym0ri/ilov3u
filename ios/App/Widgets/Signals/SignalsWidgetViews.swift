import SwiftUI
import WidgetKit

// The "little signals" widget: four (small) or six (medium). Above the tiles, two little birds sit on their edge and hold a red
// thread between them; its heart hangs in the middle, slides over to them when a signal went, and to you when one came. The
// numbers are the page's (src/world/me/widgets/widgetSizes.js signalPlaces), measured on a widget 158 high.

struct SignalsWidget: Widget {
    /// The same kind as ever, so one already on a Home Screen becomes this one.
    static let kind = WidgetSignals.kind

    init() {
        SignalsWidgetFonts.loadIfNeeded()
    }

    var body: some WidgetConfiguration {
        // Their signal wakes it with the widgets' push (iOS 26, Notes/NotesWidgetPush.swift).
        if #available(iOS 26.0, *) {
            return base.pushHandler(NotesWidgetPushHandler.self)
        } else {
            return base
        }
    }

    private var base: some WidgetConfiguration {
        // Nothing to edit on the widget: the signals are chosen in the app, in its signal selector.
        StaticConfiguration(kind: Self.kind, provider: SignalsWidgetProvider()) { entry in
            SignalsWidgetView(entry: entry)
        }
        .configurationDisplayName("little signals")
        .description("one tap sends a hug, a kiss or a heart, straight to their phone.")
        .contentMarginsDisabled()
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}

struct SignalsWidgetView: View {
    @Environment(\.widgetRenderingMode) private var mode
    @Environment(\.colorScheme) private var scheme
    @Environment(\.showsWidgetContainerBackground) private var showsBackground
    @Environment(\.accessibilityReduceMotion) private var still
    let entry: SignalsWidgetEntry

    var body: some View {
        let look = WidgetLook(scheme: scheme, mode: mode, showsBackground: showsBackground, still: still)
        SignalsWidgetFace(entry: entry, look: look)
            .environment(\.layoutDirection, .leftToRight)
            .containerBackground(for: .widget) { look.ground }
            .widgetURL(AppLink.url(nil, fallback: "/world/chat"))
    }
}

/// Where everything is.
struct SignalsWidgetPlaces {
    let u: CGFloat
    let tile: CGSize
    let tiles: [CGPoint]
    let you: CGPoint
    let them: CGPoint
    let from: CGPoint
    let to: CGPoint
    let sag: CGFloat
    let caption: CGFloat

    init(_ size: CGSize, count: Int) {
        let u = size.height / 158, w = size.width, columns = count > 4 ? 3 : 2
        let pad = 11 * u, gap = 7 * u, top = 40 * u
        let tile = CGSize(width: (w - pad * 2 - gap * CGFloat(columns - 1)) / CGFloat(columns), height: (size.height - top - pad - gap) / 2)
        let inset = columns == 3 ? tile.width / 2 : 19 * u
        self.u = u
        self.tile = tile
        tiles = (0..<count).map { i in
            CGPoint(x: pad + CGFloat(i % columns) * (tile.width + gap) + tile.width / 2,
                    y: top + CGFloat(i / columns) * (tile.height + gap) + tile.height / 2)
        }
        you = CGPoint(x: pad + inset, y: top + 0.6 * u)
        them = CGPoint(x: w - pad - inset, y: top + 0.6 * u)
        from = CGPoint(x: you.x + 11.4 * u, y: top - 10.2 * u)
        to = CGPoint(x: them.x - 11.4 * u, y: top - 10.2 * u)
        sag = 5 * u
        caption = (columns == 3 ? 13 : 11.5) * u
    }

    /// A point of the hanging thread: 0 at your bird, 1 at theirs.
    func onThread(_ t: CGFloat) -> CGPoint {
        CGPoint(x: from.x + (to.x - from.x) * t, y: from.y + 2 * t * (1 - t) * sag)
    }
}

struct SignalsWidgetFace: View {
    let entry: SignalsWidgetEntry
    let look: WidgetLook

    /// What stands there when nothing was pressed: "to mochi", or for six hours what came from them.
    private var rest: String {
        guard entry.isSetUp else { return "open ilov3u once" }
        let name = entry.name ?? "your partner"
        return entry.received.map { "\(name): \($0)" } ?? "to \(name)"
    }

    private var sentLine: String { entry.name.map { "sent to \($0)" } ?? "sent ♡" }

    /// The newest press on this widget that came to an end. One still on its way only shows on its tile, so two in a row are one movement.
    private var last: SignalsWidgetMoment.State? {
        guard entry.isSetUp else { return nil }
        return entry.moments.last { moment in
            moment.shown(at: entry.date) != nil && moment.shown(at: entry.date) != .sending && entry.tiles.contains { $0.id == moment.id }
        }?.shown(at: entry.date)
    }

    private var words: String {
        switch last {
        case .sent: return sentLine
        case .failed: return "didn’t go, tap again"
        default: return rest
        }
    }

    /// Where the heart hangs: with them when a signal went, with you when one came, else in the middle.
    private var heart: CGFloat {
        if last == .sent && !look.still { return 0.84 }
        return entry.isSetUp && entry.received != nil ? 0.16 : 0.5
    }

    var body: some View {
        GeometryReader { proxy in
            let size = proxy.size
            let places = SignalsWidgetPlaces(size, count: entry.tiles.count), u = places.u
            let bead = places.onThread(heart), room = size.width - 22 * u
            ZStack {
                // one size for "to mochi" and "sent to mochi", also with a long name
                Text(verbatim: words)
                    .font(SignalsWidgetFonts.font(.rounded, size: SignalsWidgetFonts.fitted([rest, sentLine], .rounded, size: places.caption, width: room)))
                    .foregroundStyle(look.ink)
                    .lineLimit(1)
                    .contentTransition(.opacity)
                    .frame(width: room, height: 18 * u)
                    .position(x: size.width / 2, y: 15 * u)
                    .animation(.easeInOut(duration: 0.4), value: words)
                    .accessibilityAddTraits(.isHeader)
                Path { path in
                    path.move(to: places.from)
                    path.addQuadCurve(to: places.to, control: CGPoint(x: (places.from.x + places.to.x) / 2, y: places.from.y + places.sag))
                }
                .stroke(look.thread, style: StrokeStyle(lineWidth: 1.2 * u, lineCap: .round))
                .accessibilityHidden(true)
                WidgetPicture("heart")
                    .frame(width: 11.2 * u, height: 10.35 * u)
                    .position(x: bead.x, y: bead.y + 2.2 * u)
                    .animation(look.move(.spring(duration: 1, bounce: 0.12)), value: heart)
                    .accessibilityHidden(true)
                WidgetBird(who: .you, foot: places.you, u: u, dark: look.dark)
                WidgetBird(who: .them, foot: places.them, u: u, dark: look.dark)
                ForEach(Array(zip(entry.tiles, places.tiles)), id: \.0.id) { item, at in
                    SignalsWidgetTileButton(item: item, state: entry.state(of: item), name: entry.name ?? "your partner", isSetUp: entry.isSetUp,
                                            size: places.tile, u: u, look: look)
                        .position(at)
                }
            }
            .frame(width: size.width, height: size.height)
        }
    }
}
