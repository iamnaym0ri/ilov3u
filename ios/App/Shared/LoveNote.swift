// A drawing made by hand (requests 491 and 503; src/world/draw/ink.js), read from the core's store on
// this phone: a square love note, or one drawn over a lock or home screen (`on`). For the Love note
// widgets, the Live Activity, the notification extension and the wallpaper's intent.
//
// - Everything is painted here from the strokes in the store (sealed at rest): no picture of a drawing
//   is downloaded, kept or written; a drawing deleted for both is gone from the store, so it shows no
//   more anywhere.
// - This person's own screenshots (the `screen` items they gave their partner to draw over) wait in the
//   App Group still sealed, as the server holds them, and are opened (with the key in the item) into
//   memory only while something is painted on them.
// - With locked notifications nothing is shown: neutral.
import Foundation
import ImageIO
import UIKit
#if canImport(Ilov3uKit)
import Ilov3uKit
#endif

/// A drawing's strokes, decoded: page units (1000 wide, `height` tall), each stroke its ink, size and points.
struct LoveNoteDrawing {
    struct Stroke { let ink: Int; let size: Int; let points: [CGPoint] }
    static let page: CGFloat = 1000
    /// The page's inks (src/world/draw/ink.js INKS) and line widths.
    static let inks: [UInt32] = [0x46304F, 0xF0649A, 0x4FA3EA, 0x4CB87C, 0xF7C63E, 0xA66C4C, 0xFFF3E2]
    static let sizes: [CGFloat] = [9, 24]

    var paper: String
    /// "lock" or "home" when it was drawn over this person's screen.
    var on: String?
    var height: CGFloat = LoveNoteDrawing.page
    var strokes: [Stroke]

    /// From the item's `drawing` (its bottom layer first, then its strokes); nil when there's nothing to draw.
    init?(_ drawing: [String: Any]) {
        func decode(_ list: Any?) -> [Stroke] {
            guard let list = list as? [[Any]] else { return [] }
            return list.compactMap { raw in
                let n = raw.compactMap { ($0 as? NSNumber)?.doubleValue }.filter { abs($0) < 1_000_000 }.map { Int($0) }
                guard n.count >= 4, n.count == raw.count, (n.count - 4) % 3 == 0 else { return nil }
                var x = n[2], y = n[3]
                var points = [CGPoint(x: x, y: y)]
                var i = 4
                while i + 2 < n.count {
                    x += n[i]; y += n[i + 1]
                    points.append(CGPoint(x: x, y: y))
                    i += 3
                }
                return Stroke(ink: min(max(n[0] >> 1, 0), Self.inks.count - 1), size: n[0] & 1, points: points)
            }
        }
        strokes = decode(drawing["under"]) + decode(drawing["strokes"])
        guard !strokes.isEmpty else { return nil }
        paper = drawing["paper"] as? String ?? "cream"
        on = (drawing["on"] as? String).flatMap { ["lock", "home"].contains($0) ? $0 : nil }
        if on != nil, let h = (drawing["h"] as? NSNumber)?.doubleValue, h >= 1000, h <= 3000 { height = h }
    }

    /// Where the ink is, padded by the lines' widths (page units).
    var bounds: CGRect {
        var box = CGRect.null
        for stroke in strokes {
            let pad = Self.sizes[stroke.size] / 2
            for p in stroke.points { box = box.union(CGRect(x: p.x - pad, y: p.y - pad, width: pad * 2, height: pad * 2)) }
        }
        return box.isNull ? CGRect(x: 0, y: 0, width: Self.page, height: height) : box
    }

    /// The whole page.
    var sheet: CGRect { CGRect(x: 0, y: 0, width: Self.page, height: height) }

    static func color(_ hex: UInt32) -> UIColor {
        UIColor(red: CGFloat((hex >> 16) & 0xFF) / 255, green: CGFloat((hex >> 8) & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
    }

    /// One stroke as a smooth line through its points (midpoint curves), in `scale` × page units from `origin`.
    static func path(_ stroke: Stroke, scale: CGFloat, origin: CGPoint) -> CGPath {
        let path = CGMutablePath()
        let pts = stroke.points.map { CGPoint(x: ($0.x - origin.x) * scale, y: ($0.y - origin.y) * scale) }
        guard let first = pts.first else { return path }
        path.move(to: first)
        if pts.count == 1 { path.addLine(to: CGPoint(x: first.x + 0.01, y: first.y)); return path }
        for i in 1..<pts.count {
            let mid = CGPoint(x: (pts[i - 1].x + pts[i].x) / 2, y: (pts[i - 1].y + pts[i].y) / 2)
            path.addQuadCurve(to: mid, control: pts[i - 1])
        }
        path.addLine(to: pts[pts.count - 1])
        return path
    }

    // ---------- painting ----------

    /// The points along a stroke's smooth line, close enough together to change width between them.
    private static func along(_ stroke: Stroke) -> [CGPoint] {
        let pts = stroke.points
        guard pts.count > 1 else { return pts }
        var out = [pts[0]]
        var from = pts[0]
        for i in 1..<pts.count {
            let control = pts[i - 1]
            let to = i == pts.count - 1 ? pts[i] : CGPoint(x: (pts[i - 1].x + pts[i].x) / 2, y: (pts[i - 1].y + pts[i].y) / 2)
            let length = hypot(control.x - from.x, control.y - from.y) + hypot(to.x - control.x, to.y - control.y)
            let steps = min(12, max(1, Int(length / 9)))
            for s in 1...steps {
                let t = CGFloat(s) / CGFloat(steps), u = 1 - t
                out.append(CGPoint(x: u * u * from.x + 2 * u * t * control.x + t * t * to.x, y: u * u * from.y + 2 * u * t * control.y + t * t * to.y))
            }
            from = to
        }
        return out
    }

    /// The ink, painted with the page's pen: a round line that thins at both ends (as ink.js `outline`).
    /// `box` (page units) fills `rect`, centred. `progress` 0–1: how much of it is drawn yet.
    /// `ink`: another colour for an ink (the plum one on a dark paper).
    func paint(in ctx: CGContext, box: CGRect, rect: CGRect, progress: CGFloat = 1, minWidth: CGFloat = 0, ink: (Int) -> UIColor = { LoveNoteDrawing.color(LoveNoteDrawing.inks[$0]) }) {
        guard box.width > 0, box.height > 0, rect.width > 0, rect.height > 0 else { return }
        let scale = min(rect.width / box.width, rect.height / box.height)
        ctx.saveGState()
        ctx.translateBy(x: rect.midX - box.midX * scale, y: rect.midY - box.midY * scale)
        ctx.scaleBy(x: scale, y: scale)
        ctx.setLineCap(.round)
        let total = strokes.reduce(0) { $0 + $1.points.count }
        var left = progress >= 1 ? total : Int(CGFloat(total) * max(0, progress))
        softEdge(in: ctx, points: left, scale: scale, minWidth: minWidth)
        for stroke in strokes {
            guard left > 0 else { break }
            let part = left >= stroke.points.count ? stroke : Stroke(ink: stroke.ink, size: stroke.size, points: Array(stroke.points.prefix(left)))
            left -= stroke.points.count
            let width = max(Self.sizes[stroke.size], minWidth / scale)
            let pts = Self.along(part)
            ctx.setStrokeColor(ink(stroke.ink).cgColor)
            guard pts.count > 1 else {
                ctx.setLineWidth(width * 0.84)
                ctx.strokeLineSegments(between: [pts[0], CGPoint(x: pts[0].x + 0.1, y: pts[0].y)])
                continue
            }
            var at: [CGFloat] = [0]
            for i in 1..<pts.count { at.append(at[i - 1] + hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)) }
            let length = at[at.count - 1]
            let head = min(width * 2.2, length / 2), tail = min(width * 3, length / 2)
            for i in 1..<pts.count {
                let mid = (at[i] + at[i - 1]) / 2
                let ease = min(1, head > 0 ? mid / head : 1, tail > 0 ? (length - mid) / tail : 1)
                ctx.setLineWidth(width * (0.35 + 0.5 * sin(max(0, ease) * .pi / 2)))
                ctx.strokeLineSegments(between: [pts[i - 1], pts[i]])
            }
        }
        ctx.restoreGState()
    }

    /// A soft edge under all the ink, so it reads on any photo (request 542): each line again, wider and
    /// see-through; dark around the two light inks, warm white around the rest.
    static let edges: [(wider: CGFloat, alpha: CGFloat)] = [(14, 0.14), (6, 0.3)]
    static let fineEdge: CGFloat = 0.7
    static func edgeColor(_ ink: Int) -> UInt32 { ink == 4 || ink == 6 ? 0x3A162A : 0xFFFAF4 }

    private func softEdge(in ctx: CGContext, points: Int, scale: CGFloat, minWidth: CGFloat) {
        ctx.setLineJoin(.round)
        for edge in Self.edges {
            var left = points
            for stroke in strokes {
                guard left > 0 else { break }
                let part = left >= stroke.points.count ? stroke : Stroke(ink: stroke.ink, size: stroke.size, points: Array(stroke.points.prefix(left)))
                left -= stroke.points.count
                let width = max(Self.sizes[stroke.size], minWidth / scale) * 0.85
                ctx.setLineWidth(width + edge.wider * (stroke.size == 0 ? Self.fineEdge : 1))
                ctx.setStrokeColor(Self.color(Self.edgeColor(stroke.ink)).withAlphaComponent(edge.alpha).cgColor)
                // One path a line: where it crosses itself the edge doesn't get darker.
                ctx.addPath(Self.path(part, scale: 1, origin: .zero))
                ctx.strokePath()
            }
        }
    }

    /// The ink on its own as a picture (nothing behind it), its lines filling `size` points.
    func inkImage(size: CGSize, scale: CGFloat = 3, padding: CGFloat = 8, progress: CGFloat = 1, minWidth: CGFloat = 1.6, ink: (Int) -> UIColor = { LoveNoteDrawing.color(LoveNoteDrawing.inks[$0]) }) -> UIImage {
        let format = UIGraphicsImageRendererFormat()
        format.scale = scale
        format.opaque = false
        return UIGraphicsImageRenderer(size: size, format: format).image { r in
            paint(in: r.cgContext, box: bounds, rect: CGRect(origin: .zero, size: size).insetBy(dx: padding, dy: padding), progress: progress, minWidth: minWidth, ink: ink)
        }
    }

    /// The page's ink over `photo` (a screenshot, a wallpaper), laid as it was drawn: the page's width is
    /// the photo's, from its middle. `width`: the picture's, in pixels.
    func over(_ photo: UIImage, width: CGFloat? = nil) -> UIImage {
        let pixels = CGSize(width: photo.size.width * photo.scale, height: photo.size.height * photo.scale)
        let w = min(width ?? pixels.width, pixels.width)
        let size = CGSize(width: w, height: (pixels.height * w / max(1, pixels.width)).rounded())
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        format.opaque = true
        return UIGraphicsImageRenderer(size: size, format: format).image { r in
            photo.draw(in: CGRect(origin: .zero, size: size))
            paint(in: r.cgContext, box: sheet, rect: CGRect(origin: .zero, size: size))
        }
    }
}

extension LoveNoteDrawing {
    /// The piece of the page a notification's picture shows: the ink with some air, 4 wide to 3 high, never past the page.
    var close: CGRect {
        var box = bounds.insetBy(dx: -70, dy: -70)
        let wide = max(box.width, box.height * 4 / 3, 420)
        box = CGRect(x: box.midX - wide / 2, y: box.midY - wide * 3 / 8, width: wide, height: wide * 3 / 4)
        guard box.width <= sheet.width else { return CGRect(x: sheet.midX - box.width / 2, y: box.minY, width: box.width, height: box.height) }
        box.origin.x = min(max(0, box.minX), sheet.width - box.width)
        box.origin.y = min(max(0, box.minY), max(0, sheet.height - box.height))
        return box
    }

    /// The ink over that piece of `photo` (as `over`, which shows the whole screen).
    func near(_ photo: UIImage, width: CGFloat = 1000) -> UIImage {
        let box = close
        let size = CGSize(width: width, height: width * 3 / 4)
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        format.opaque = true
        return UIGraphicsImageRenderer(size: size, format: format).image { r in
            r.cgContext.setFillColor(Self.color(LoveNotePaper.night).cgColor)
            r.cgContext.fill(CGRect(origin: .zero, size: size))
            let k = width / box.width
            let tall = Self.page * photo.size.height / max(1, photo.size.width)
            // Ink as tall as the page needs more than the page is wide: the same photo, larger, to both edges.
            if box.width > Self.page {
                let high = width * photo.size.height / max(1, photo.size.width)
                photo.draw(in: CGRect(x: 0, y: (size.height - high) / 2, width: width, height: high))
            }
            photo.draw(in: CGRect(x: -box.minX * k, y: ((sheet.height - tall) / 2 - box.minY) * k, width: Self.page * k, height: tall * k))
            paint(in: r.cgContext, box: box, rect: CGRect(origin: .zero, size: size))
        }
    }
}

/// How the drawings' papers look at day and at night (request 503): the paper is the widget.
struct LoveNotePaper {
    static let cream: UInt32 = 0xFFF8F3, red: UInt32 = 0xC32344, wine: UInt32 = 0x46152A
    static let night: UInt32 = 0x1D0F14, nightRed: UInt32 = 0xF47C8E, nightText: UInt32 = 0xFDEEED

    let fill: UInt32
    let mark: UInt32
    let dark: Bool

    /// Day papers turn to the night paper in the dark; the night paper stays itself.
    init(_ key: String, dark: Bool) {
        switch (dark, key) {
        case (_, "night"): fill = 0x2E1C26; mark = 0x5A3E4D; self.dark = false
        case (true, _): fill = Self.night; mark = 0x3A222B; self.dark = true
        case (false, "blush"): fill = 0xFFEEF1; mark = 0xF6CFD8; self.dark = false
        case (false, _): fill = Self.cream; mark = 0xEFDCD2; self.dark = false
        }
    }

    /// The plum ink doesn't show on the night paper: there it's the page's light one.
    func ink(_ index: Int) -> UIColor {
        LoveNoteDrawing.color(dark && index == 0 ? Self.nightText : LoveNoteDrawing.inks[index])
    }

    /// The paper, its lines or dots, over all of `rect`.
    func paint(_ key: String, in ctx: CGContext, rect: CGRect) {
        ctx.setFillColor(LoveNoteDrawing.color(fill).cgColor)
        ctx.fill(rect)
        ctx.setFillColor(LoveNoteDrawing.color(mark).cgColor)
        let step: CGFloat = 15
        if key == "lined" {
            for y in stride(from: rect.minY + 24, to: rect.maxY, by: step * 1.4) { ctx.fill(CGRect(x: rect.minX, y: y, width: rect.width, height: 0.7)) }
        } else if key == "dots" || key == "night" {
            for y in stride(from: rect.minY + step / 2, to: rect.maxY, by: step) {
                for x in stride(from: rect.minX + step / 2, to: rect.maxX, by: step) { ctx.fillEllipse(in: CGRect(x: x - 0.8, y: y - 0.8, width: 1.6, height: 1.6)) }
            }
        }
    }

    /// A drawing on its own paper, the paper to every edge, as the notification and the widgets show it.
    static func picture(_ drawing: LoveNoteDrawing, size: CGSize, dark: Bool = false, scale: CGFloat = 2, progress: CGFloat = 1) -> UIImage {
        let paper = LoveNotePaper(drawing.paper, dark: dark)
        let format = UIGraphicsImageRendererFormat()
        format.scale = scale
        format.opaque = true
        return UIGraphicsImageRenderer(size: size, format: format).image { r in
            let rect = CGRect(origin: .zero, size: size)
            paper.paint(drawing.paper, in: r.cgContext, rect: rect)
            // A square note keeps its page; one drawn on a screen (or a wide box) shows its ink.
            let square = drawing.on == nil && abs(size.width - size.height) < size.width * 0.15
            drawing.paint(in: r.cgContext, box: square ? drawing.sheet : drawing.bounds, rect: square ? rect : rect.insetBy(dx: size.width * 0.09, dy: size.height * 0.09),
                          progress: progress, minWidth: 1.8, ink: paper.ink)
        }
    }
}

/// A drawing in the store, as the widgets and the lock screen show it.
struct LoveNote {
    let id: String
    let mine: Bool
    let at: Date
    let drawing: LoveNoteDrawing
    /// The item's own `drawing`, for the lock screen card's file (DrawnCard.swift).
    var raw: [String: Any] = [:]
}

/// The switch "let their drawings onto my screen" (src/world/draw/ScreenSettings.jsx) and what the lock
/// screen shows: small values in the App Group, no content.
enum DrawnPrefs {
    static var defaults: UserDefaults? { UserDefaults(suiteName: "group.love.ilov3u.app") }
    /// Apple's push-to-start for the lock screen: on since the owner's yes to its line in the privacy policy
    /// (request 509, 26 Dec 2026). Off, nothing asks the server and no Live Activity starts; the notification
    /// and the full-screen drawing don't need it.
    static let lockScreen = true
    /// This person's own word on it. Nobody is asked (request 568): nil, never touched, is a yes; only an explicit
    /// no keeps their partner's drawings off the lock screen, the wallpaper and the widget.
    static var on: Bool? {
        get { defaults?.object(forKey: "drawnOnScreen") as? Bool }
        set { if let newValue { defaults?.set(newValue, forKey: "drawnOnScreen") } else { defaults?.removeObject(forKey: "drawnOnScreen") } }
    }
    static var allowed: Bool { on != false }
    /// ilov3u was last in somebody's hand on this phone (the app writes it while it's open).
    static var usedAt: Date? {
        get { defaults?.object(forKey: "appUsedAt") as? Date }
        set { defaults?.set(newValue, forKey: "appUsedAt") }
    }
    static let awakeFor: TimeInterval = 30 * 60
    /// Used in the last 30 minutes: quiet hours or not, they're awake.
    static func awake(_ now: Date = Date()) -> Bool { usedAt.map { abs(now.timeIntervalSince($0)) < awakeFor } ?? false }
    /// Whether a drawing that has just come goes onto the lock screen as a card.
    static func card(on screen: String?, quiet: Bool, now: Date = Date()) -> Bool {
        lockScreen && screen != nil && allowed && !cardsRefused && (!quiet || awake(now)) && shortcutDoor(now: now) != "on"
    }
    /// Live Activities are off for ilov3u (iOS's own question, or Settings), as the app last saw it.
    static var cardsRefused: Bool {
        get { defaults?.bool(forKey: "drawnRefused") ?? false }
        set { defaults?.set(newValue, forKey: "drawnRefused") }
    }
    /// The drawing the open app last started a card for: once each.
    static var started: String? {
        get { defaults?.string(forKey: "drawnStarted") }
        set { defaults?.set(newValue, forKey: "drawnStarted") }
    }
    /// The token that starts a Live Activity on this phone (iOS 17.2+; the app keeps it fresh).
    static var startToken: String? {
        get { defaults?.string(forKey: "drawnStartToken") }
        set { defaults?.set(newValue, forKey: "drawnStartToken") }
    }
    /// The cards on the lock screen now, by the activity's id: since when. One gone that we didn't end was swiped off.
    static var standing: [String: Date] {
        get { (defaults?.dictionary(forKey: "drawnStanding") as? [String: Date]) ?? [:] }
        set { defaults?.set(newValue, forKey: "drawnStanding") }
    }
    /// When a drawing last came for the screen (its notification starts the wallpaper Shortcut).
    static var drawingCame: Date? {
        get { defaults?.object(forKey: "drawnCame") as? Date }
        set { defaults?.set(newValue, forKey: "drawnCame") }
    }
    /// One has come. The first that found no Shortcut stays noted until it runs again: one miss closes that door.
    static func came(_ now: Date = Date()) {
        if let came = drawingCame, (wallpaperRan ?? .distantPast) < came { return }
        drawingCame = now
    }
    /// request 579: "on": our intent ran, and it still runs when a drawing comes: that one is on the wallpaper, and has no
    /// card on top. "off": it never ran, or a drawing came and a minute later it hadn't, or it missed a try of our own
    /// (App/DrawnOnScreen.swift hello). "none": no notification can start a Shortcut before iOS 27, and it never ran.
    static func shortcutDoor(ios: Int = ProcessInfo.processInfo.operatingSystemVersion.majorVersion, now: Date = Date()) -> String {
        guard let ran = wallpaperRan else { return ios >= 27 ? "off" : "none" }
        if wallOff { return "off" }
        if let missed = wallpaperMissed, ran < missed { return "off" }
        if let came = drawingCame, ran < came, now.timeIntervalSince(came) > 60 { return "off" }
        return "on"
    }
    /// When a try of our own last found that it doesn't run, or its photo was taken away.
    static var wallpaperMissed: Date? {
        get { defaults?.object(forKey: "wallpaperMissed") as? Date }
        set { defaults?.set(newValue, forKey: "wallpaperMissed") }
    }
    /// When the wallpaper Shortcut last ran (App/WallpaperIntent.swift).
    static var wallpaperRan: Date? {
        get { defaults?.object(forKey: "wallpaperRan") as? Date }
        set { defaults?.set(newValue, forKey: "wallpaperRan") }
    }
    /// It ran in the last 14 days: it's set up, and starts by our notifications.
    static func shortcutLives(_ now: Date = Date()) -> Bool { wallpaperRan.map { now.timeIntervalSince($0) < 14 * 86_400 } ?? false }
    /// Which drawing the Shortcut last put on each screen's photo (none: the plain photo).
    static var painted: [String: String] {
        get { (defaults?.dictionary(forKey: "wallpaperPainted") as? [String: String]) ?? [:] }
        set { defaults?.set(newValue, forKey: "wallpaperPainted") }
    }
    /// request 590: when the ready-made Shortcut last asked us, whether or not it got a picture (`wallpaperRan`: it did).
    static var wallpaperSeen: Date? {
        get { defaults?.object(forKey: "wallpaperSeen") as? Date }
        set { defaults?.set(newValue, forKey: "wallpaperSeen") }
    }
    /// "put everything back": the next run gives their clean photo once more; from then on (`wallOff`) none does.
    static var wallBack: Bool {
        get { defaults?.bool(forKey: "wallBack") ?? false }
        set { defaults?.set(newValue, forKey: "wallBack") }
    }
    static var wallOff: Bool {
        get { defaults?.bool(forKey: "wallOff") ?? false }
        set { defaults?.set(newValue, forKey: "wallOff") }
    }
    /// Their lock screen shows another picture than the one they said yes to, and they weren't asked about it.
    static var lookAsks: Bool {
        get { defaults?.bool(forKey: "wallpaperAsks") ?? false }
        set { defaults?.set(newValue, forKey: "wallpaperAsks") }
    }
    /// Wiped off: for each screen, the moment up to which its drawings are gone from it (an older one never
    /// follows a newer). They stay in the chat and the sketchbook.
    static func wipe(_ screen: String? = nil, upTo at: Date) {
        var map = (defaults?.dictionary(forKey: "drawnWipedTo") as? [String: Double]) ?? [:]
        for which in screen.map({ [$0] }) ?? ["lock", "home"] { map[which] = max(map[which] ?? 0, at.timeIntervalSince1970) }
        defaults?.set(map, forKey: "drawnWipedTo")
    }
    static func wiped(_ screen: String, at: Date) -> Bool {
        at.timeIntervalSince1970 <= (defaults?.dictionary(forKey: "drawnWipedTo") as? [String: Double])?[screen] ?? 0
    }
    /// The switch is off: the notification doesn't say it's on their screen, it waits in the chat.
    static func words(_ note: LoveNote) -> String? { note.drawing.on != nil && on == false ? "drew you a little love note ♡" : nil }
    static func forget() {
        for key in ["drawnOnScreen", "drawnShown", "drawnAsked", "drawnHelloSeen", "drawnRefused", "drawnStarted", "appUsedAt", "drawnStanding", "drawnCame", "drawnWipedTo", "wallpaperRan", "wallpaperMissed", "wallpaperPainted", "wallpaperSeen", "wallBack", "wallOff", "wallpaperAsks", "loveNoteShown", "loveNoteShownAt"] { defaults?.removeObject(forKey: key) }
        for key in (defaults?.dictionaryRepresentation() ?? [:]).keys where key.hasPrefix("loveNoteDrawn.") { defaults?.removeObject(forKey: key) }
    }
}

enum LoveNotes {
    /// The widgets' kind (Widgets/LoveNote/LoveNoteWidget.swift).
    static let kind = "LoveNoteWidget"
    /// How far back the store is looked through for the newest one (the last chat items learned).
    static let lookBack: UInt32 = 150

    /// The App Group folder where this person's own sealed screenshots, and the photo they chose for the
    /// wallpaper, wait (readable after the first unlock; never backed up).
    static var folder: URL? {
        guard let container = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: "group.love.ilov3u.app") else { return nil }
        var dir = container.appendingPathComponent("Library/Application Support/love-notes", isDirectory: true)
        if !FileManager.default.fileExists(atPath: dir.path) {
            try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true,
                                                     attributes: [.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication])
            var values = URLResourceValues()
            values.isExcludedFromBackup = true
            try? dir.setResourceValues(values)
        }
        return dir
    }

    /// Everything goes (sign-out, leaving, the store erased).
    static func forget() {
        DrawnPrefs.forget()
        DrawnCards.forgetAll()
        DrawnNow.forget()
        guard let dir = folder else { return }
        try? FileManager.default.removeItem(at: dir)
    }

    /// A picture file at most `edge` pixels long, decoded at that size only.
    static func image(at url: URL, edge: CGFloat) -> UIImage? {
        image(CGImageSourceCreateWithURL(url as CFURL, [kCGImageSourceShouldCache: false] as CFDictionary), edge: edge)
    }
    static func image(data: Data, edge: CGFloat) -> UIImage? {
        image(CGImageSourceCreateWithData(data as CFData, [kCGImageSourceShouldCache: false] as CFDictionary), edge: edge)
    }
    private static func image(_ source: CGImageSource?, edge: CGFloat) -> UIImage? {
        guard let source, let image = CGImageSourceCreateThumbnailAtIndex(source, 0, [
                  kCGImageSourceCreateThumbnailFromImageAlways: true, kCGImageSourceCreateThumbnailWithTransform: true,
                  kCGImageSourceShouldCacheImmediately: true, kCGImageSourceThumbnailMaxPixelSize: edge,
              ] as CFDictionary) else { return nil }
        return UIImage(cgImage: image)
    }

    #if canImport(Ilov3uKit)
    /// The newest drawing in the store, still open, from the partner (or, with `mine`, from this person);
    /// nil when there's none.
    static func newest(_ host: CoreHost, mine: Bool = false) -> LoveNote? {
        guard let items = try? host.core.itemsWhere(kinds: ["chat"], since: nil, limit: lookBack, before: nil) else { return nil }
        for item in items.sorted(by: { $0.place > $1.place }) where item.mine == mine {
            if let note = note(item) { return note }
        }
        return nil
    }

    /// One item as a drawing, or nil (gone, to be seen once, or not a drawing).
    static func note(_ item: CoreItem) -> LoveNote? {
        guard item.state == "open", !item.viewOnce, item.kind == "chat",
              let text = item.body, text.contains("\"drawing\""),
              let body = try? JSONSerialization.jsonObject(with: Data(text.utf8)) as? [String: Any],
              body["type"] as? String == "image", let raw = body["drawing"] as? [String: Any],
              let drawing = LoveNoteDrawing(raw) else { return nil }
        return LoveNote(id: item.id, mine: item.mine, at: Date(timeIntervalSince1970: TimeInterval(item.createdAt)), drawing: drawing, raw: raw)
    }

    /// The store says this drawing is gone (deleted for both). A store that can't be read says nothing.
    static func gone(_ id: String, host: CoreHost) -> Bool {
        do {
            guard let item = try host.core.openItem(id: id) else { return true }
            return note(item) == nil
        } catch { return false }
    }

    /// The partner's newest drawing for "lock" or "home" that wasn't wiped off. Throws when the store can't be read.
    static func onScreen(_ which: String, host: CoreHost) throws -> LoveNote? {
        try host.core.itemsWhere(kinds: ["chat"], since: nil, limit: lookBack, before: nil)
            .sorted { $0.place > $1.place }.lazy.filter { !$0.mine }.compactMap(note)
            .first { $0.drawing.on == which && !DrawnPrefs.wiped(which, at: $0.at) }
    }

    /// Notifications are locked on this phone: nothing of a drawing is shown.
    static func locked(_ host: CoreHost) -> Bool { (try? host.core.lockedNotifications()) ?? true }

    // ---------- this person's own screenshots ----------

    /// This person's newest `screen` item for "lock" or "home"; with none for home, the lock one when it's
    /// their wallpaper on both (`wall`, request 542).
    private static func screenItem(_ which: String, _ host: CoreHost) -> CoreItem? {
        if let own = newestScreen(which, host) { return own }
        return which == "home" ? newestScreen("lock", host).flatMap { ($0.body ?? "").contains("\"wall\":true") ? $0 : nil } : nil
    }

    private static func newestScreen(_ which: String, _ host: CoreHost) -> CoreItem? {
        guard let items = try? host.core.itemsWhere(kinds: ["screen"], since: nil, limit: nil, before: nil) else { return nil }
        return items.filter { $0.mine && $0.state == "open" && ($0.body ?? "").contains("\"which\":\"\(which)\"") }
            .max { ($0.createdAt, $0.place) < ($1.createdAt, $1.place) }
    }

    private static func sealed(_ item: CoreItem, role: String) -> (file: MediaFile, at: URL)? {
        guard UUID(uuidString: item.id) != nil, let dir = folder,
              let file = CoreHost.mediaFiles(item.media).first(where: { $0.role == role }) else { return nil }
        return (file, dir.appendingPathComponent("\(item.id.lowercased()).\(role).sealed"))
    }

    /// The app keeps both pictures of each of this person's screens here, sealed; older ones go.
    static func keepScreens(_ host: CoreHost, timeout: TimeInterval) -> [String] {
        guard let dir = folder else { return [] }
        var keep: Set<String> = [], have: [String] = []
        for which in ["lock", "home"] {
            guard let item = screenItem(which, host) else { continue }
            for role in ["thumb", "full"] {
                guard let (file, at) = sealed(item, role: role) else { continue }
                keep.insert(at.lastPathComponent)
                if !FileManager.default.fileExists(atPath: at.path) {
                    let part = at.appendingPathExtension("part")
                    defer { try? FileManager.default.removeItem(at: part) }
                    guard (try? host.downloadSealed(file, to: part, timeout: timeout)) != nil,
                          (try? FileManager.default.moveItem(at: part, to: at)) != nil else { continue }
                }
                have.append(at.lastPathComponent)
            }
        }
        for name in (try? FileManager.default.contentsOfDirectory(atPath: dir.path)) ?? [] where !keep.contains(name) && !name.hasPrefix("wallpaper-") {
            try? FileManager.default.removeItem(at: dir.appendingPathComponent(name))
        }
        return have
    }

    /// This person's own screenshot, opened into memory (a temporary file that goes at once): nil when they
    /// gave none, or it isn't on this phone yet. The notification extension takes the small one ("thumb").
    static func screen(_ which: String, host: CoreHost, role: String = "full", edge: CGFloat = 3000) -> UIImage? {
        guard let item = screenItem(which, host), let (file, at) = sealed(item, role: role),
              FileManager.default.fileExists(atPath: at.path) else { return nil }
        let out = FileManager.default.temporaryDirectory.appendingPathComponent("screen-\(UUID().uuidString).jpg")
        defer { try? FileManager.default.removeItem(at: out) }
        guard (try? openFile(mediaRef: file.reference, input: at.path, output: out.path)) != nil else { return nil }
        return image(at: out, edge: edge)
    }

    /// The notification's picture, for whoever has no card: the ink, large, on the piece of this person's own
    /// screen it was drawn on (or on its paper), as a temporary file that the system moves into its own store.
    static func attachment(_ note: LoveNote, host: CoreHost) -> URL? {
        let picture: UIImage
        if let on = note.drawing.on, let screen = screen(on, host: host, role: "thumb", edge: 1000) {
            picture = note.drawing.near(screen)
        } else {
            picture = LoveNotePaper.picture(note.drawing, size: note.drawing.on == nil ? CGSize(width: 360, height: 360) : CGSize(width: 400, height: 300))
        }
        let out = FileManager.default.temporaryDirectory.appendingPathComponent("love-note-\(UUID().uuidString).jpg")
        guard let data = picture.jpegData(compressionQuality: 0.9), (try? data.write(to: out)) != nil else { return nil }
        return out
    }

    /// The app's look after the store changed (a drawing came, one was deleted, the lock changed, a
    /// screenshot was given or taken back). True when the widgets should draw again.
    static func refresh(_ host: CoreHost, timeout: TimeInterval = 15) -> Bool {
        let screens = keepScreens(host, timeout: timeout)
        return remember(shown(host, screens: screens))
    }

    private static func shown(_ host: CoreHost, screens: [String]) -> String {
        if locked(host) { return "locked" }
        return ([newest(host)?.id ?? "none", newest(host, mine: true)?.id ?? "none"] + screens.sorted()).joined(separator: " ")
    }

    /// What the widgets were last told about: true when it changed.
    @discardableResult
    static func remember(_ shown: String) -> Bool {
        let defaults = DrawnPrefs.defaults
        let changed = defaults?.string(forKey: "loveNoteShown") != shown
        defaults?.set(shown, forKey: "loveNoteShown")
        // When (the simulator run reads it: a note sent, to its place in this store and the widgets asked).
        if changed { defaults?.set(Date().timeIntervalSince1970, forKey: "loveNoteShownAt") }
        return changed
    }
    #endif
}
