import SwiftUI
import WidgetKit

// How the Love note widgets look: paper, ink and a ribbon. The Home Screen's in colour (the picture
// keeps its colours when the Home Screen is tinted or clear: `widgetAccentedRenderingMode(.fullColor)`);
// the Lock Screen's are the strokes as line art in its tint, with the lines thickened enough to read
// at that size.

struct LoveNoteView: View {
    let entry: LoveNoteEntry
    @Environment(\.widgetFamily) private var family
    @Environment(\.widgetRenderingMode) private var rendering

    var body: some View {
        content
            .widgetURL(entry.link)
            .containerBackground(for: .widget) {
                switch family {
                case .accessoryCircular, .accessoryRectangular, .accessoryInline: Color.clear
                default: LoveNoteDesk()
                }
            }
    }

    @ViewBuilder private var content: some View {
        switch family {
        case .accessoryRectangular: LoveNoteLockRectangle(entry: entry)
        case .accessoryCircular: LoveNoteLockCircle(entry: entry)
        case .systemMedium: LoveNoteMedium(entry: entry)
        case .systemLarge: LoveNoteLarge(entry: entry)
        default: LoveNoteCard(entry: entry, words: false).padding(14)
        }
    }
}

/// The widget's desk: the app's soft pink paper, or its deep plum night (the note stays paper).
struct LoveNoteDesk: View {
    @Environment(\.colorScheme) private var scheme
    var body: some View {
        if scheme == .dark {
            LinearGradient(colors: [LoveNoteTone.nightTop, LoveNoteTone.night], startPoint: .top, endPoint: .bottom)
        } else {
            LinearGradient(colors: [AppTheme.paper, AppTheme.lilac], startPoint: .top, endPoint: .bottom)
        }
    }
}

/// The words on the desk, in the app's light or dark tokens (src/styles/palette.css).
struct LoveNoteTone {
    static let night = Color(red: 0.125, green: 0.063, blue: 0.098)      // #201019 bg
    static let nightTop = Color(red: 0.169, green: 0.086, blue: 0.133)   // #2b1622 header-bg
    let ink: Color, soft: Color, ribbon: Color
    init(_ scheme: ColorScheme) {
        if scheme == .dark {
            ink = Color(red: 0.988, green: 0.929, blue: 0.961)     // #fcedf5 text
            soft = Color(red: 0.875, green: 0.757, blue: 0.816)    // #dfc1d0 text-muted
            ribbon = Color(red: 0.949, green: 0.655, blue: 0.776)  // #f2a7c6 rose
        } else {
            ink = AppTheme.plum
            soft = AppTheme.soft
            ribbon = AppTheme.lid
        }
    }
}

enum LoveNoteType {
    static func hand(_ size: CGFloat) -> Font { .custom("Gaegu-Bold", size: size) }
}

/// The note itself: a square sheet a little crooked, the picture (or its strokes, or an empty page),
/// washi tape across its top.
struct LoveNoteCard: View {
    let entry: LoveNoteEntry
    var words = true
    @Environment(\.widgetRenderingMode) private var rendering

    private var paperColor: Color {
        let key = entry.drawing?.paper ?? "cream"
        return Color(LoveNoteDrawing.color(LoveNoteDrawing.papers[key] ?? 0xFFF6EA))
    }

    var body: some View {
        GeometryReader { box in
            let side = min(box.size.width, box.size.height)
            ZStack(alignment: .top) {
                sheet(side)
                    .frame(width: side, height: side)
                    .clipShape(RoundedRectangle(cornerRadius: side * 0.09, style: .continuous))
                    .shadow(color: AppTheme.lid.opacity(rendering == .fullColor ? 0.32 : 0), radius: 8, x: 0, y: 5)
                LoveNoteTape()
                    .frame(width: side * 0.36, height: max(12, side * 0.1))
                    .offset(y: -side * 0.04)
            }
            .rotationEffect(.degrees(-2.2))
            .frame(width: box.size.width, height: box.size.height)
        }
    }

    @ViewBuilder private func sheet(_ side: CGFloat) -> some View {
        switch entry.shows {
        case .note:
            if let picture = entry.picture {
                LoveNoteFullColor(image: picture)
            } else if let drawing = entry.drawing {
                ZStack { paperColor; LoveNoteInk(drawing: drawing, colour: true, padding: side * 0.08) }
            } else {
                paperColor
            }
        case .empty:
            ZStack {
                Color(LoveNoteDrawing.color(0xFFF6EA))
                VStack(spacing: side * 0.05) {
                    LoveNoteHeart(dashed: true).stroke(AppTheme.lid, style: StrokeStyle(lineWidth: max(2, side * 0.022), lineCap: .round, dash: [side * 0.05, side * 0.045]))
                        .frame(width: side * 0.34, height: side * 0.3)
                    if words {
                        Text("no love notes yet").font(LoveNoteType.hand(side * 0.1)).foregroundStyle(AppTheme.soft)
                    }
                    Text(words ? "tap to draw one ♡" : "draw one ♡").font(LoveNoteType.hand(side * (words ? 0.085 : 0.11))).foregroundStyle(AppTheme.lid)
                }
            }
        case .locked, .notSetUp:
            ZStack {
                Color(LoveNoteDrawing.color(0xFFF6EA))
                VStack(spacing: side * 0.06) {
                    LoveNotePencil().stroke(AppTheme.lid, style: StrokeStyle(lineWidth: max(2, side * 0.022), lineCap: .round, lineJoin: .round))
                        .frame(width: side * 0.26, height: side * 0.26)
                    Text(entry.shows == .notSetUp ? "open ilov3u once ♡" : "tap to draw ♡").font(LoveNoteType.hand(side * 0.1)).foregroundStyle(AppTheme.soft)
                }
            }
        }
    }
}

/// The picture in its own colours, also when the Home Screen is tinted or clear (iOS 18+).
struct LoveNoteFullColor: View {
    let image: UIImage
    var body: some View {
        if #available(iOS 18.0, *) {
            Image(uiImage: image).resizable().widgetAccentedRenderingMode(.fullColor).scaledToFill()
        } else {
            Image(uiImage: image).resizable().scaledToFill()
        }
    }
}

/// Washi tape: pink, see-through, its ends torn.
struct LoveNoteTape: View {
    var body: some View {
        LoveNoteTapeShape()
            .fill(Color(red: 0.965, green: 0.714, blue: 0.812).opacity(0.88))
            .overlay(LoveNoteTapeShape().stroke(Color.white.opacity(0.35), style: StrokeStyle(lineWidth: 1, dash: [3, 3])).padding(3))
            .rotationEffect(.degrees(-4))
            .shadow(color: AppTheme.lid.opacity(0.18), radius: 2, y: 1)
    }
}

struct LoveNoteTapeShape: Shape {
    func path(in r: CGRect) -> Path {
        var p = Path()
        let notch = r.width * 0.03
        p.move(to: CGPoint(x: r.minX, y: r.minY))
        p.addLine(to: CGPoint(x: r.maxX, y: r.minY))
        for i in 1...4 { p.addLine(to: CGPoint(x: r.maxX - (i % 2 == 1 ? notch : 0), y: r.minY + r.height * CGFloat(i) / 4)) }
        p.addLine(to: CGPoint(x: r.minX, y: r.maxY))
        for i in 1...3 { p.addLine(to: CGPoint(x: r.minX + (i % 2 == 1 ? notch : 0), y: r.maxY - r.height * CGFloat(i) / 4)) }
        p.closeSubpath()
        return p
    }
}

/// A hand-drawn heart outline (the empty page's).
struct LoveNoteHeart: Shape {
    var dashed = false
    func path(in r: CGRect) -> Path {
        var p = Path()
        let w = r.width, h = r.height, x = r.minX, y = r.minY
        p.move(to: CGPoint(x: x + w * 0.5, y: y + h * 0.95))
        p.addCurve(to: CGPoint(x: x + w * 0.03, y: y + h * 0.3), control1: CGPoint(x: x + w * 0.3, y: y + h * 0.78), control2: CGPoint(x: x, y: y + h * 0.55))
        p.addCurve(to: CGPoint(x: x + w * 0.5, y: y + h * 0.22), control1: CGPoint(x: x + w * 0.08, y: y - h * 0.05), control2: CGPoint(x: x + w * 0.42, y: y))
        p.addCurve(to: CGPoint(x: x + w * 0.97, y: y + h * 0.3), control1: CGPoint(x: x + w * 0.58, y: y), control2: CGPoint(x: x + w * 0.92, y: y - h * 0.05))
        p.addCurve(to: CGPoint(x: x + w * 0.5, y: y + h * 0.95), control1: CGPoint(x: x + w, y: y + h * 0.55), control2: CGPoint(x: x + w * 0.7, y: y + h * 0.78))
        return p
    }
}

/// A little pencil, the same line style.
struct LoveNotePencil: Shape {
    func path(in r: CGRect) -> Path {
        var p = Path()
        let s = min(r.width, r.height) / 24
        func at(_ x: CGFloat, _ y: CGFloat) -> CGPoint { CGPoint(x: r.minX + x * s, y: r.minY + y * s) }
        p.move(to: at(5, 19)); p.addLine(to: at(6.2, 14.6)); p.addLine(to: at(15.6, 5.2))
        p.addQuadCurve(to: at(18.3, 5.2), control: at(17, 3.9)); p.addLine(to: at(18.8, 5.7))
        p.addQuadCurve(to: at(18.8, 8.4), control: at(20.1, 7)); p.addLine(to: at(9.4, 17.8)); p.closeSubpath()
        p.move(to: at(13.8, 7)); p.addLine(to: at(17, 10.2))
        return p
    }
}

/// The strokes, fitted to the space with `padding` around the ink. `colour`: in their own inks;
/// otherwise in the foreground (the Lock Screen's tint). Lines never thinner than `minWidth` points.
struct LoveNoteInk: View {
    let drawing: LoveNoteDrawing
    var colour = false
    var padding: CGFloat = 4
    var minWidth: CGFloat = 1.6
    /// Fit the ink itself (the Lock Screen) rather than the whole page.
    var fitInk = false

    var body: some View {
        Canvas { ctx, size in
            let area = CGRect(origin: .zero, size: size).insetBy(dx: padding, dy: padding)
            let box = fitInk ? drawing.bounds : CGRect(x: 0, y: 0, width: LoveNoteDrawing.page, height: LoveNoteDrawing.page)
            guard box.width > 0, box.height > 0, area.width > 0, area.height > 0 else { return }
            let scale = min(area.width / box.width, area.height / box.height)
            let offset = CGPoint(x: area.midX - box.width * scale / 2, y: area.midY - box.height * scale / 2)
            for stroke in drawing.strokes {
                let path = Path(LoveNoteDrawing.path(stroke, scale: scale, origin: box.origin)).offsetBy(dx: offset.x, dy: offset.y)
                // Thin lines read on the Lock Screen: a little heavier than drawn, never under minWidth.
                let width = max(minWidth, LoveNoteDrawing.sizes[stroke.size] * scale * (colour ? 1 : 1.2))
                let style = StrokeStyle(lineWidth: width, lineCap: .round, lineJoin: .round)
                if colour {
                    ctx.stroke(path, with: .color(Color(LoveNoteDrawing.color(LoveNoteDrawing.inks[stroke.ink]))), style: style)
                } else {
                    ctx.stroke(path, with: .foreground, style: style)
                }
            }
        }
    }
}

struct LoveNoteMedium: View {
    let entry: LoveNoteEntry
    var body: some View {
        HStack(spacing: 16) {
            LoveNoteCard(entry: entry, words: false)
                .aspectRatio(1, contentMode: .fit)
            LoveNoteWords(entry: entry)
            Spacer(minLength: 0)
        }
        .padding(.vertical, 16)
        .padding(.horizontal, 18)
    }
}

struct LoveNoteLarge: View {
    let entry: LoveNoteEntry
    var body: some View {
        VStack(spacing: 12) {
            LoveNoteCard(entry: entry, words: entry.shows != .note)
                .padding(.horizontal, 10)
                .padding(.top, 8)
            if entry.shows == .note { LoveNoteWords(entry: entry, row: true) }
        }
        .padding(16)
    }
}

/// "a love note from {name}", how long ago, "tap to watch".
struct LoveNoteWords: View {
    let entry: LoveNoteEntry
    var row = false
    @Environment(\.colorScheme) private var scheme

    /// When it came, calmly: "today at 7:18 am", "yesterday", "dec 24" (the timeline turns over at midnight).
    static func when(_ at: Date, now: Date) -> String {
        let calendar = Calendar.current
        if calendar.isDate(at, inSameDayAs: now) { return "today at \(at.formatted(date: .omitted, time: .shortened).lowercased())" }
        if let yesterday = calendar.date(byAdding: .day, value: -1, to: now), calendar.isDate(at, inSameDayAs: yesterday) { return "yesterday" }
        return at.formatted(.dateTime.month(.abbreviated).day()).lowercased()
    }
    var body: some View {
        let from = entry.partner.map { "from \($0)" } ?? "from your person"
        let tone = LoveNoteTone(scheme)
        Group {
            if row {
                HStack(alignment: .firstTextBaseline) {
                    Text("a love note \(from)").font(LoveNoteType.hand(20)).foregroundStyle(tone.ink)
                    Spacer()
                    if let at = entry.at { Text(LoveNoteWords.when(at, now: entry.date)).font(AppTheme.rounded(12, .medium)).foregroundStyle(tone.soft) }
                }
            } else {
                VStack(alignment: .leading, spacing: 4) {
                    switch entry.shows {
                    case .note:
                        Text("a love note").font(LoveNoteType.hand(22)).foregroundStyle(tone.ink)
                        Text(from).font(AppTheme.rounded(13, .semibold)).foregroundStyle(tone.soft).lineLimit(1)
                        if let at = entry.at { Text(LoveNoteWords.when(at, now: entry.date)).font(AppTheme.rounded(11)).foregroundStyle(tone.soft.opacity(0.8)) }
                        Spacer(minLength: 2)
                        Text("tap to watch ♡").font(LoveNoteType.hand(16)).foregroundStyle(tone.ribbon)
                    case .empty:
                        Text("no love notes yet").font(LoveNoteType.hand(21)).foregroundStyle(tone.ink)
                        Text("draw them one, it shows up right here on their phone").font(AppTheme.rounded(12)).foregroundStyle(tone.soft)
                        Spacer(minLength: 2)
                        Text("tap to draw ♡").font(LoveNoteType.hand(16)).foregroundStyle(tone.ribbon)
                    case .locked, .notSetUp:
                        Text("love notes").font(LoveNoteType.hand(22)).foregroundStyle(tone.ink)
                        Spacer(minLength: 2)
                        Text(entry.shows == .notSetUp ? "open ilov3u once ♡" : "tap to draw ♡").font(LoveNoteType.hand(16)).foregroundStyle(tone.ribbon)
                    }
                }
            }
        }
    }
}

// ---------- the Lock Screen ----------

struct LoveNoteLockRectangle: View {
    let entry: LoveNoteEntry
    var body: some View {
        if entry.shows == .note, let drawing = entry.drawing {
            LoveNoteInk(drawing: drawing, padding: 3, minWidth: 1.7, fitInk: true)
                .widgetAccentable()
                .accessibilityLabel(entry.partner.map { "a love note from \($0)" } ?? "a love note")
        } else {
            HStack(spacing: 8) {
                LoveNotePencil().stroke(.primary, style: StrokeStyle(lineWidth: 1.8, lineCap: .round, lineJoin: .round))
                    .frame(width: 26, height: 26)
                    .widgetAccentable()
                VStack(alignment: .leading, spacing: 0) {
                    Text(entry.shows == .empty ? "no love notes yet" : "love notes").font(.headline).lineLimit(1).minimumScaleFactor(0.7)
                    Text(entry.shows == .notSetUp ? "open ilov3u once" : "tap to draw one").font(.caption).lineLimit(1).minimumScaleFactor(0.8).foregroundStyle(.secondary)
                }
                Spacer(minLength: 0)
            }
        }
    }
}

struct LoveNoteLockCircle: View {
    let entry: LoveNoteEntry
    var body: some View {
        ZStack {
            AccessoryWidgetBackground()
            if entry.shows == .note, let drawing = entry.drawing {
                LoveNoteInk(drawing: drawing, padding: 9, minWidth: 1.5, fitInk: true).widgetAccentable()
            } else {
                LoveNoteHeart().stroke(.primary, style: StrokeStyle(lineWidth: 1.8, lineCap: .round, dash: [3, 3]))
                    .frame(width: 26, height: 23)
                    .widgetAccentable()
            }
        }
        .accessibilityLabel(entry.shows == .note ? "a love note" : "draw a love note")
    }
}
