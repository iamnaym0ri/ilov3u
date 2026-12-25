import SwiftUI
import UIKit
import WidgetKit

// The Love note widgets (request 491): the newest drawing from the partner, from the core's store on
// this phone (Shared/LoveNote.swift). On the Home Screen, in colour, its picture (kept sealed, opened
// only to draw) on a taped card; on the Lock Screen, its strokes as line art in the lock screen's own
// tint. Tapping it opens the drawing; with nothing yet, the canvas. Locked notifications: neutral.

struct LoveNoteEntry: TimelineEntry {
    enum Shows { case notSetUp, locked, empty, note }
    let date: Date
    var shows: Shows
    var id: String? = nil
    var at: Date? = nil
    var partner: String? = nil
    var picture: UIImage? = nil
    var drawing: LoveNoteDrawing? = nil

    /// Where a tap goes: the drawing, or a fresh page.
    var link: URL {
        if shows == .note, let id, UUID(uuidString: id) != nil { return URL(string: "ilov3u://open/world/draw?item=\(id.lowercased())")! }
        return URL(string: "ilov3u://open/world/draw")!
    }
}

struct LoveNoteProvider: TimelineProvider {
    func placeholder(in context: Context) -> LoveNoteEntry {
        LoveNoteEntry(date: Date(), shows: .note, at: Date().addingTimeInterval(-120), partner: "your person", drawing: LoveNoteDrawing.sample)
    }

    func getSnapshot(in context: Context, completion: @escaping (LoveNoteEntry) -> Void) {
        completion(context.isPreview ? placeholder(in: context) : Self.entry(family: context.family))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<LoveNoteEntry>) -> Void) {
        // The app and the notification extension reload it when a note comes or goes; the hour is a safety
        // net, and midnight turns "today" into "yesterday".
        let now = Date()
        let midnight = Calendar.current.startOfDay(for: now.addingTimeInterval(86_400))
        completion(Timeline(entries: [Self.entry(family: context.family, now: now)], policy: .after(min(now.addingTimeInterval(3600), midnight.addingTimeInterval(1)))))
    }

    static func entry(family: WidgetFamily, now: Date = Date()) -> LoveNoteEntry {
        guard AppAPI.isSetUp, let host = RustCore.extensionHost() else { return LoveNoteEntry(date: now, shows: .notSetUp) }
        if LoveNotes.locked(host) { return LoveNoteEntry(date: now, shows: .locked) }
        guard let note = LoveNotes.newest(host) else { return LoveNoteEntry(date: now, shows: .empty) }
        let lockScreen = [.accessoryCircular, .accessoryRectangular, .accessoryInline].contains(family)
        let partner = RustCore.snapshot(host)?.partnerName?.trimmingCharacters(in: .whitespacesAndNewlines)
        return LoveNoteEntry(date: now, shows: .note, id: note.id, at: note.at, partner: partner?.isEmpty == false ? partner : nil,
                             picture: lockScreen ? nil : LoveNotes.picture(note), drawing: note.drawing)
    }
}

struct LoveNoteWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: LoveNotes.kind, provider: LoveNoteProvider()) { entry in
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
