import SwiftUI
import WidgetKit

// How the Love note widgets look (request 503): the paper is the widget, to every edge. Small: their
// newest drawing. Medium: theirs and this person's last one, joined by a thin red thread with a heart.
// Large: the drawing, whose it is, when, and "draw back". "On my wallpaper" (request 539): only their ink,
// over the piece of this person's home photo behind the widget, or on iOS's own clear or tinted glass. Every drawing is painted
// from its strokes (Shared/LoveNote.swift) and shown in its own colours when the Home Screen is tinted
// or clear (`widgetAccentedRenderingMode(.fullColor)`). The Lock Screen's are the strokes as line art
// in its tint, with the lines thickened enough to read at that size.

struct LoveNoteView: View {
    let entry: LoveNoteEntry
    @Environment(\.widgetFamily) private var family
    @Environment(\.widgetRenderingMode) private var rendering
    @Environment(\.colorScheme) private var scheme

    var body: some View {
        content
            .containerBackground(for: .widget) {
                switch family {
                case .accessoryCircular, .accessoryRectangular, .accessoryInline: Color.clear
                default:
                    // On the clear and tinted Home Screen iOS leaves this out by itself: the ink on its glass.
                    if onWallpaper, let behind = entry.behind { Image(uiImage: behind).resizable().scaledToFill() } else { LoveNoteTone(scheme).paper }
                }
            }
    }

    /// Without the photo's piece (none chosen, or a phone whose places aren't known) it keeps paper.
    private var onWallpaper: Bool {
        entry.bare && LoveNoteGrid.Size(family) != nil && (entry.shows == .note || entry.shows == .empty) && (entry.behind != nil || rendering != .fullColor)
    }

    @ViewBuilder private var content: some View {
        if onWallpaper { LoveNoteOnWallpaper(entry: entry).widgetURL(entry.link) } else { paper }
    }

    @ViewBuilder private var paper: some View {
        switch family {
        case .accessoryRectangular: LoveNoteLockRectangle(entry: entry).widgetURL(entry.link)
        case .accessoryCircular: LoveNoteLockCircle(entry: entry).widgetURL(entry.link)
        case .systemMedium: LoveNoteMedium(entry: entry)
        case .systemLarge: LoveNoteLarge(entry: entry)
        default: LoveNoteSmall(entry: entry).widgetURL(entry.link)
        }
    }
}

/// The widget's own colours, day and night.
struct LoveNoteTone {
    let paper: Color, red: Color, text: Color
    let dark: Bool
    init(_ scheme: ColorScheme) {
        dark = scheme == .dark
        paper = Color(LoveNoteDrawing.color(dark ? LoveNotePaper.night : LoveNotePaper.cream))
        red = Color(LoveNoteDrawing.color(dark ? LoveNotePaper.nightRed : LoveNotePaper.red))
        text = Color(LoveNoteDrawing.color(dark ? LoveNotePaper.nightText : LoveNotePaper.wine))
    }
}

enum LoveNoteType {
    static func hand(_ size: CGFloat) -> Font { .custom("Gaegu-Bold", size: size) }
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

/// Their ink and nothing else: no paper, no border, no words.
struct LoveNoteOnWallpaper: View {
    let entry: LoveNoteEntry
    @Environment(\.displayScale) private var displayScale
    var body: some View {
        if let drawing = entry.drawing {
            GeometryReader { box in
                LoveNoteFullColor(image: drawing.inkImage(size: box.size, scale: displayScale, padding: box.size.height * 0.09, progress: entry.progress))
            }
            .accessibilityElement()
            .accessibilityLabel("a drawing from \(entry.partner ?? "your person")")
        } else {
            LoveNoteEmpty()
        }
    }
}

/// One drawing filling its box, on its own paper to every edge.
struct LoveNoteSheet: View {
    let drawing: LoveNoteDrawing
    var progress: CGFloat = 1
    @Environment(\.colorScheme) private var scheme
    @Environment(\.displayScale) private var displayScale

    var body: some View {
        GeometryReader { box in
            LoveNoteFullColor(image: LoveNotePaper.picture(drawing, size: box.size, dark: scheme == .dark, scale: displayScale, progress: progress))
        }
    }
}

/// Nothing yet: a dotted red heart, "draw me one".
struct LoveNoteEmpty: View {
    var words = "draw me one"
    @Environment(\.colorScheme) private var scheme
    var body: some View {
        GeometryReader { box in
            let side = min(box.size.width, box.size.height)
            let red = LoveNoteTone(scheme).red
            VStack(spacing: side * 0.07) {
                LoveNoteHeart().stroke(red, style: StrokeStyle(lineWidth: max(2, side * 0.018), lineCap: .round, dash: [0.1, max(5, side * 0.045)]))
                    .frame(width: side * 0.4, height: side * 0.35)
                Text(words).font(LoveNoteType.hand(max(15, side * 0.115))).foregroundStyle(red).lineLimit(1).minimumScaleFactor(0.7)
            }
            .frame(width: box.size.width, height: box.size.height)
        }
    }
}

/// Locked notifications, or not set up yet: neutral.
struct LoveNoteNeutral: View {
    let entry: LoveNoteEntry
    @Environment(\.colorScheme) private var scheme
    var body: some View {
        let tone = LoveNoteTone(scheme)
        VStack(spacing: 9) {
            LoveNotePencil().stroke(tone.red, style: StrokeStyle(lineWidth: 2.2, lineCap: .round, lineJoin: .round)).frame(width: 34, height: 34)
            Text(entry.shows == .notSetUp ? "open ilov3u once ♡" : "tap to draw ♡").font(LoveNoteType.hand(17)).foregroundStyle(tone.text).lineLimit(1).minimumScaleFactor(0.7)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

/// The partner's photo, small and round, in a corner.
struct LoveNoteFace: View {
    let photo: UIImage?
    var size: CGFloat = 22
    var body: some View {
        if let photo {
            LoveNoteFullColor(image: photo)
                .frame(width: size, height: size)
                .clipShape(Circle())
                .overlay(Circle().strokeBorder(Color.white.opacity(0.9), lineWidth: 1.5))
        }
    }
}

struct LoveNoteSmall: View {
    let entry: LoveNoteEntry
    var body: some View {
        switch entry.shows {
        case .note:
            if let drawing = entry.drawing {
                LoveNoteSheet(drawing: drawing, progress: entry.progress)
                    .overlay(alignment: .bottomTrailing) { LoveNoteFace(photo: entry.photo).padding(11) }
                    .accessibilityElement()
                    .accessibilityLabel("a drawing from \(entry.partner ?? "your person")")
            }
        case .empty: LoveNoteEmpty()
        case .locked, .notSetUp: LoveNoteNeutral(entry: entry)
        }
    }
}

/// Theirs and mine side by side, a thin red thread between them, a heart in its middle.
struct LoveNoteMedium: View {
    let entry: LoveNoteEntry
    @Environment(\.colorScheme) private var scheme

    var body: some View {
        switch entry.shows {
        case .locked, .notSetUp: LoveNoteNeutral(entry: entry).widgetURL(entry.link)
        case .empty, .note:
            ZStack {
                HStack(spacing: 0) {
                    Link(destination: entry.link) {
                        if let drawing = entry.drawing {
                            LoveNoteSheet(drawing: drawing, progress: entry.progress)
                                .overlay(alignment: .bottomLeading) { LoveNoteFace(photo: entry.photo).padding(11) }
                        } else {
                            LoveNoteEmpty()
                        }
                    }
                    .accessibilityLabel(entry.drawing == nil ? "no drawing yet" : "a drawing from \(entry.partner ?? "your person")")
                    Link(destination: entry.mineLink) {
                        if let mine = entry.mine {
                            LoveNoteSheet(drawing: mine)
                        } else {
                            LoveNoteEmpty(words: "draw them one")
                        }
                    }
                    .accessibilityLabel(entry.mine == nil ? "draw them one" : "your last drawing")
                }
                LoveNoteThread(tone: LoveNoteTone(scheme))
            }
        }
    }
}

struct LoveNoteThread: View {
    let tone: LoveNoteTone
    var body: some View {
        GeometryReader { box in
            let w = box.size.width, h = box.size.height
            Path { p in
                p.move(to: CGPoint(x: w * 0.34, y: h + 2))
                p.addCurve(to: CGPoint(x: w * 0.5, y: h * 0.5), control1: CGPoint(x: w * 0.36, y: h * 0.72), control2: CGPoint(x: w * 0.45, y: h * 0.78))
                p.addCurve(to: CGPoint(x: w * 0.66, y: -2), control1: CGPoint(x: w * 0.55, y: h * 0.22), control2: CGPoint(x: w * 0.64, y: h * 0.28))
            }
            .stroke(tone.red, style: StrokeStyle(lineWidth: 1.6, lineCap: .round))
            LoveNoteHeart().fill(tone.red)
                .frame(width: 19, height: 17)
                .background(LoveNoteHeart().stroke(tone.paper, style: StrokeStyle(lineWidth: 5, lineJoin: .round)))
                .position(x: w * 0.5, y: h * 0.5)
        }
        .widgetAccentable()
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}

/// The drawing, then whose it is, when it came, and "draw back".
struct LoveNoteLarge: View {
    let entry: LoveNoteEntry
    @Environment(\.colorScheme) private var scheme

    /// When it came, calmly: "today at 7:18 am", "yesterday", "dec 24" (the timeline turns over at midnight).
    static func when(_ at: Date, now: Date) -> String {
        let calendar = Calendar.current
        if calendar.isDate(at, inSameDayAs: now) { return "today at \(at.formatted(date: .omitted, time: .shortened).lowercased())" }
        if let yesterday = calendar.date(byAdding: .day, value: -1, to: now), calendar.isDate(at, inSameDayAs: yesterday) { return "yesterday" }
        return at.formatted(.dateTime.month(.abbreviated).day()).lowercased()
    }
    var body: some View {
        switch entry.shows {
        case .locked, .notSetUp: LoveNoteNeutral(entry: entry).widgetURL(entry.link)
        case .empty: LoveNoteEmpty().widgetURL(entry.link)
        case .note:
            let tone = LoveNoteTone(scheme)
            ZStack {
                VStack(spacing: 0) {
                    Link(destination: entry.link) {
                        if let drawing = entry.drawing {
                            LoveNoteSheet(drawing: drawing, progress: entry.progress)
                        }
                    }
                    .accessibilityLabel("a drawing from \(entry.partner ?? "your person")")
                    HStack(spacing: 9) {
                        LoveNoteFace(photo: entry.photo, size: 30)
                        VStack(alignment: .leading, spacing: 0) {
                            Text(entry.partner ?? "your person").font(LoveNoteType.hand(19)).foregroundStyle(tone.text).lineLimit(1)
                            if let at = entry.at { Text(Self.when(at, now: entry.date)).font(AppTheme.rounded(11, .medium)).foregroundStyle(tone.text.opacity(0.65)).lineLimit(1) }
                        }
                        Spacer(minLength: 6)
                        Link(destination: entry.backLink) {
                            Text("draw back").font(AppTheme.rounded(14, .semibold)).foregroundStyle(tone.dark ? Color(LoveNoteDrawing.color(LoveNotePaper.night)) : .white)
                                .padding(.horizontal, 15).padding(.vertical, 9)
                                .background(Capsule().fill(tone.red))
                        }
                    }
                    .padding(.horizontal, 16)
                    .frame(height: 58)
                    .background(tone.paper)
                }
            }
        }
    }
}

/// A hand-drawn heart outline (the empty page's).
struct LoveNoteHeart: Shape {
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

/// The strokes, fitted to the space with `padding` around the ink, in the foreground (the
/// Lock Screen's tint). Lines never thinner than `minWidth` points.
struct LoveNoteInk: View {
    let drawing: LoveNoteDrawing
    var padding: CGFloat = 4
    var minWidth: CGFloat = 1.6

    var body: some View {
        Canvas { ctx, size in
            let area = CGRect(origin: .zero, size: size).insetBy(dx: padding, dy: padding)
            let box = drawing.bounds
            guard box.width > 0, box.height > 0, area.width > 0, area.height > 0 else { return }
            let scale = min(area.width / box.width, area.height / box.height)
            let offset = CGPoint(x: area.midX - box.width * scale / 2, y: area.midY - box.height * scale / 2)
            for stroke in drawing.strokes {
                let path = Path(LoveNoteDrawing.path(stroke, scale: scale, origin: box.origin)).offsetBy(dx: offset.x, dy: offset.y)
                // Thin lines read on the Lock Screen: a little heavier than drawn, never under minWidth.
                let width = max(minWidth, LoveNoteDrawing.sizes[stroke.size] * scale * 1.2)
                let style = StrokeStyle(lineWidth: width, lineCap: .round, lineJoin: .round)
                ctx.stroke(path, with: .foreground, style: style)
            }
        }
    }
}

// ---------- the Lock Screen ----------

struct LoveNoteLockRectangle: View {
    let entry: LoveNoteEntry
    var body: some View {
        if entry.shows == .note, let drawing = entry.drawing {
            LoveNoteInk(drawing: drawing, padding: 3, minWidth: 1.7)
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
                LoveNoteInk(drawing: drawing, padding: 9, minWidth: 1.5).widgetAccentable()
            } else {
                LoveNoteHeart().stroke(.primary, style: StrokeStyle(lineWidth: 1.8, lineCap: .round, dash: [3, 3]))
                    .frame(width: 26, height: 23)
                    .widgetAccentable()
            }
        }
        .accessibilityLabel(entry.shows == .note ? "a love note" : "draw a love note")
    }
}
