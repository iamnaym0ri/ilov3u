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
    /// "On my wallpaper", and the piece of this person's home photo behind the widget (Shared/ScreenPhoto.swift).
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

// ---------- "on my wallpaper" (request 539; "no paper" before) ----------

enum LoveNoteLook: String, AppEnum {
    case paper, none
    static let typeDisplayRepresentation: TypeDisplayRepresentation = "Paper"
    static let caseDisplayRepresentations: [LoveNoteLook: DisplayRepresentation] = [.paper: "On paper", .none: "On my wallpaper"]
}

/// Where the widget sits on the Home Screen: iOS doesn't tell a widget, so the person does. A small one
/// has a side too.
enum LoveNotePlace: String, AppEnum {
    case topLeft, topRight, middleLeft, middleRight, bottomLeft, bottomRight
    static let typeDisplayRepresentation: TypeDisplayRepresentation = "Place"
    static let caseDisplayRepresentations: [LoveNotePlace: DisplayRepresentation] = [
        .topLeft: "Top left", .topRight: "Top right", .middleLeft: "Middle left", .middleRight: "Middle right", .bottomLeft: "Bottom left", .bottomRight: "Bottom right",
    ]
}

enum LoveNoteRow: String, AppEnum {
    case top, middle, bottom
    static let typeDisplayRepresentation: TypeDisplayRepresentation = "Place"
    static let caseDisplayRepresentations: [LoveNoteRow: DisplayRepresentation] = [.top: "Top", .middle: "Middle", .bottom: "Bottom"]
}

struct LoveNoteOptions: WidgetConfigurationIntent {
    static let title: LocalizedStringResource = "Love note"
    static let description = IntentDescription("The newest little drawing from your person.")
    @Parameter(title: "Paper", default: .paper) var look: LoveNoteLook
    @Parameter(title: "Where it sits", default: .topLeft) var place: LoveNotePlace
    @Parameter(title: "Where it sits", default: .top) var row: LoveNoteRow

    func spot(_ size: LoveNoteGrid.Size) -> LoveNoteGrid.Place {
        if size == .small { return LoveNoteGrid.Place(rawValue: place.rawValue) ?? .topLeft }
        switch row {
        case .top: return .topLeft
        case .middle: return .middleLeft
        case .bottom: return .bottomLeft
        }
    }

    static var parameterSummary: some ParameterSummary {
        When(\.$look, .equalTo, LoveNoteLook.none) {
            When(widgetFamily: .equalTo, .systemSmall) {
                Summary { \.$look; \.$place }
            } otherwise: {
                Summary { \.$look; \.$row }
            }
        } otherwise: {
            Summary { \.$look }
        }
    }
}

extension LoveNoteGrid.Size {
    init?(_ family: WidgetFamily) {
        switch family {
        case .systemSmall: self = .small
        case .systemMedium: self = .medium
        case .systemLarge: self = .large
        default: return nil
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
        return Timeline(entries: Self.drawing(entry, family: context.family), policy: .after(min(now.addingTimeInterval(3600), midnight.addingTimeInterval(1), DrawnNow.read(now: now)?.until ?? .distantFuture)))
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
        // One put on the screen by hand, until something newer comes (Shared/DrawnCard.swift).
        if let put = DrawnNow.read(now: now), put.at > note?.at ?? .distantPast {
            entry.shows = .note
            entry.id = put.item
            entry.at = put.at
            entry.drawing = put.drawing
        }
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
            if let size = LoveNoteGrid.Size(family), let piece = ScreenPhoto.piece(size, options.spot(size)) { entry.behind = UIImage(contentsOfFile: piece.path) }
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
