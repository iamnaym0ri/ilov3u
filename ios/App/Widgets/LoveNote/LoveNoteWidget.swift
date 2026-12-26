import AppIntents
import SwiftUI
import UIKit
import WidgetKit

// The Love note widgets (requests 491 and 503): the newest drawing from the partner, from the core's
// store on this phone (Shared/LoveNote.swift), and on the medium one this person's last one too. A new
// one draws itself: a few entries a second apart. Tapping it opens the drawing; with nothing yet, the
// canvas. Locked notifications: neutral.

struct LoveNoteEntry: TimelineEntry {
    enum Shows { case notSetUp, locked, empty, note }
    var date: Date
    var shows: Shows
    var id: String? = nil
    var at: Date? = nil
    var partner: String? = nil
    var photo: UIImage? = nil
    var drawing: LoveNoteDrawing? = nil
    var mine: LoveNoteDrawing? = nil
    var mineId: String? = nil
    /// How much of the drawing is on the paper yet (a new one draws itself).
    var progress: CGFloat = 1
    /// "No paper", and the piece of this person's Home Screen behind the widget (their own screenshot).
    var bare = false
    var behind: UIImage? = nil

    private static func draw(_ query: String) -> URL { URL(string: "ilov3u://open/world/draw\(query)")! }
    /// A fresh page: play's sketchbook, drawing for their lock screen (request 525).
    private static let page = URL(string: "ilov3u://open/world/play?sketchbook=1&on=lock")!
    private static func known(_ id: String?) -> String? { id.flatMap { UUID(uuidString: $0) != nil ? $0.lowercased() : nil } }
    /// Where a tap goes: the drawing, or a fresh page.
    var link: URL { shows == .note ? Self.known(id).map { Self.draw("?item=\($0)") } ?? Self.page : Self.page }
    var mineLink: URL { Self.known(mineId).map { Self.draw("?item=\($0)") } ?? Self.page }
    var backLink: URL { Self.known(id).map { Self.draw("?back=\($0)") } ?? Self.page }
}

// ---------- "no paper" ----------

enum LoveNoteLook: String, AppEnum {
    case paper, none
    static let typeDisplayRepresentation: TypeDisplayRepresentation = "Paper"
    static let caseDisplayRepresentations: [LoveNoteLook: DisplayRepresentation] = [.paper: "On paper", .none: "No paper, only the drawing"]
}

/// Where the widget sits on the Home Screen: iOS doesn't tell a widget, so the person does.
enum LoveNotePlace: String, AppEnum {
    case topLeft, topRight, middleLeft, middleRight, bottomLeft, bottomRight
    static let typeDisplayRepresentation: TypeDisplayRepresentation = "Place"
    static let caseDisplayRepresentations: [LoveNotePlace: DisplayRepresentation] = [
        .topLeft: "Top left", .topRight: "Top right", .middleLeft: "Middle left", .middleRight: "Middle right", .bottomLeft: "Bottom left", .bottomRight: "Bottom right",
    ]
}

struct LoveNoteOptions: WidgetConfigurationIntent {
    static let title: LocalizedStringResource = "Love note"
    static let description = IntentDescription("The newest little drawing from your person.")
    @Parameter(title: "Paper", default: .paper) var look: LoveNoteLook
    @Parameter(title: "Where it sits", default: .topLeft) var place: LoveNotePlace

    static var parameterSummary: some ParameterSummary {
        When(\.$look, .equalTo, LoveNoteLook.none) {
            Summary { \.$look; \.$place }
        } otherwise: {
            Summary { \.$look }
        }
    }
}

/// Which piece of a Home Screen's screenshot is behind a widget: iOS's own grid, in pixels, by the
/// phone's height (measured on each size's Home Screen; another size takes the nearest, scaled).
enum LoveNoteGrid {
    struct Phone { let height, small, medium, large, left, right, top, middle, bottom: CGFloat }
    static let phones: [Phone] = [
        Phone(height: 2868, small: 510, medium: 1092, large: 1146, left: 114, right: 696, top: 276, middle: 912, bottom: 1548),
        Phone(height: 2796, small: 510, medium: 1092, large: 1146, left: 99, right: 681, top: 282, middle: 918, bottom: 1554),
        Phone(height: 2778, small: 510, medium: 1092, large: 1146, left: 96, right: 678, top: 246, middle: 882, bottom: 1518),
        Phone(height: 2622, small: 486, medium: 1032, large: 1098, left: 87, right: 633, top: 261, middle: 872, bottom: 1485),
        Phone(height: 2556, small: 474, medium: 1017, large: 1062, left: 81, right: 624, top: 240, middle: 828, bottom: 1416),
        Phone(height: 2532, small: 474, medium: 1014, large: 1062, left: 78, right: 618, top: 231, middle: 819, bottom: 1407),
        Phone(height: 2436, small: 465, medium: 987, large: 1035, left: 69, right: 591, top: 213, middle: 783, bottom: 1353),
    ]

    static func piece(_ family: WidgetFamily, _ place: LoveNotePlace, of screen: UIImage, screenHeight: CGFloat) -> UIImage? {
        guard let phone = phones.min(by: { abs($0.height - screenHeight) < abs($1.height - screenHeight) }), let picture = screen.cgImage else { return nil }
        let y: CGFloat
        switch place {
        case .topLeft, .topRight: y = phone.top
        // A large one reaches over two rows: the middle and the bottom.
        case .middleLeft, .middleRight: y = phone.middle
        case .bottomLeft, .bottomRight: y = family == .systemLarge ? phone.middle : phone.bottom
        }
        let right = [.topRight, .middleRight, .bottomRight].contains(place) && family == .systemSmall
        let size = family == .systemSmall ? CGSize(width: phone.small, height: phone.small) : CGSize(width: phone.medium, height: family == .systemLarge ? phone.large : phone.small)
        let k = CGFloat(picture.height) / phone.height
        return picture.cropping(to: CGRect(x: (right ? phone.right : phone.left) * k, y: y * k, width: size.width * k, height: size.height * k).integral).map { cut in
            // A copy of just the piece, so the whole screenshot is let go.
            UIGraphicsImageRenderer(size: CGSize(width: cut.width, height: cut.height), format: { $0.scale = 1; $0.opaque = true; return $0 }(UIGraphicsImageRendererFormat())).image { _ in
                UIImage(cgImage: cut).draw(at: .zero)
            }
        }
    }
}

// ---------- the timeline ----------

struct LoveNoteProvider: AppIntentTimelineProvider {
    func placeholder(in context: Context) -> LoveNoteEntry {
        LoveNoteEntry(date: Date(), shows: .note, at: Date().addingTimeInterval(-120), partner: "your person", drawing: LoveNoteDrawing.sample, mine: LoveNoteDrawing.sample)
    }

    func snapshot(for options: LoveNoteOptions, in context: Context) async -> LoveNoteEntry {
        context.isPreview ? placeholder(in: context) : Self.entry(family: context.family, options: options)
    }

    func timeline(for options: LoveNoteOptions, in context: Context) async -> Timeline<LoveNoteEntry> {
        // The app and the notification extension reload it when a drawing comes or goes; the hour is a
        // safety net, and midnight turns "today" into "yesterday".
        let now = Date()
        let midnight = Calendar.current.startOfDay(for: now.addingTimeInterval(86_400))
        let entry = Self.entry(family: context.family, options: options, now: now)
        return Timeline(entries: Self.drawing(entry, family: context.family), policy: .after(min(now.addingTimeInterval(3600), midnight.addingTimeInterval(1))))
    }

    /// The steps a new drawing draws itself in, a second apart.
    static let steps: [CGFloat] = [0.12, 0.34, 0.56, 0.78, 1]

    /// The first time this size of widget shows a drawing, it draws itself; after that it's simply there.
    static func drawing(_ entry: LoveNoteEntry, family: WidgetFamily) -> [LoveNoteEntry] {
        guard entry.shows == .note, let id = entry.id, [.systemSmall, .systemMedium, .systemLarge].contains(family) else { return [entry] }
        let key = "loveNoteDrawn.\(family.rawValue)"
        guard DrawnPrefs.defaults?.string(forKey: key) != id else { return [entry] }
        DrawnPrefs.defaults?.set(id, forKey: key)
        // One from a while ago (a widget just placed) doesn't pretend to be new.
        guard let at = entry.at, entry.date.timeIntervalSince(at) < 3600 else { return [entry] }
        return steps.enumerated().map { i, progress in
            var step = entry
            step.date = entry.date.addingTimeInterval(Double(i))
            step.progress = progress
            return step
        }
    }

    static func entry(family: WidgetFamily, options: LoveNoteOptions, now: Date = Date()) -> LoveNoteEntry {
        guard AppAPI.isSetUp, let host = RustCore.extensionHost() else { return LoveNoteEntry(date: now, shows: .notSetUp) }
        if LoveNotes.locked(host) { return LoveNoteEntry(date: now, shows: .locked) }
        let note = LoveNotes.newest(host)
        var entry = LoveNoteEntry(date: now, shows: note == nil ? .empty : .note, id: note?.id, at: note?.at, drawing: note?.drawing)
        guard [.systemSmall, .systemMedium, .systemLarge].contains(family) else { return entry }
        let partner = RustCore.snapshot(host)?.partnerName?.trimmingCharacters(in: .whitespacesAndNewlines)
        entry.partner = partner?.isEmpty == false ? partner : nil
        entry.photo = PartnerAvatarStore.shared?.picture().flatMap(UIImage.init(data:))
        if family == .systemMedium, let mine = LoveNotes.newest(host, mine: true) {
            entry.mine = mine.drawing
            entry.mineId = mine.id
        }
        if options.look == .none {
            entry.bare = true
            if let screen = LoveNotes.screen("home", host: host) {
                entry.behind = LoveNoteGrid.piece(family, options.place, of: screen, screenHeight: UIScreen.main.nativeBounds.height)
            }
        }
        return entry
    }
}

struct LoveNoteWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: LoveNotes.kind, intent: LoveNoteOptions.self, provider: LoveNoteProvider()) { entry in
            LoveNoteView(entry: entry)
        }
        .configurationDisplayName("Love note")
        .description("The newest little drawing from your person. Tap to watch it, or to draw one back.")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .accessoryRectangular, .accessoryCircular])
        .contentMarginsDisabled()
    }
}

extension LoveNoteDrawing {
    /// A little heart, for the gallery and the placeholder (drawn here, nobody's).
    static var sample: LoveNoteDrawing {
        let heart: [[Int]] = [stride(from: 0.0, through: Double.pi * 2, by: 0.12).map { t -> [Int] in
            let x = 16 * pow(sin(t), 3), y = 13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)
            return [Int(500 + x * 19), Int(470 - y * 19)]
        }].map { pts in
            var out = [2, 0, pts[0][0], pts[0][1]]
            for i in 1..<pts.count { out += [pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], 2] }
            return out
        }
        return LoveNoteDrawing(["paper": "cream", "strokes": heart])!
    }
}
