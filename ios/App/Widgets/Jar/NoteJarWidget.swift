import Ilov3uKit
import SwiftUI
import WidgetKit

// The note jar on the Home Screen. Small: the jar on its shelf; a press pulls a note, which stands in front of it for
// ten minutes. Medium: the jar on the left, the last note it gave on the right. Everything is read from the core's store on this phone.

struct NoteJarWidget: Widget {
    static let kind = "NoteJarWidget"

    init() {
        SignalsWidgetFonts.loadIfNeeded()
    }

    var body: some WidgetConfiguration {
        // A note released into the jar wakes it with the widgets' push (iOS 26, Notes/NotesWidgetPush.swift).
        if #available(iOS 26.0, *) {
            return base.pushHandler(NotesWidgetPushHandler.self)
        } else {
            return base
        }
    }

    private var base: some WidgetConfiguration {
        StaticConfiguration(kind: Self.kind, provider: NoteJarProvider()) { entry in
            NoteJarView(entry: entry)
        }
        .configurationDisplayName("note jar")
        .description("pull a little note, right on your home screen.")
        .contentMarginsDisabled()
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}

/// A note that came out, as the paper shows it.
struct NoteJarNote: Hashable {
    var id: String
    var text: String
    var from: String
}

struct NoteJarEntry: TimelineEntry {
    enum State: Hashable {
        /// There's a note to pull.
        case ready
        case empty
        /// Notifications are locked: no words, no numbers.
        case locked
        case notSetUp
        /// The store can't be read just now.
        case resting
        case allOut, stuck
    }

    var date: Date
    var state: State
    /// The notes in it (it looks fuller with more), and the new ones among them.
    var total = 6
    var fresh = 0
    var note: NoteJarNote?
    /// The note is out, on its paper. Its words stay with the entry in which it goes back in, so they don't vanish before it does.
    var isOut = false
    var ticket = ""

    /// A press pulls. ("that's all for now" takes one too, and says so again.)
    var canPull: Bool { state == .ready || state == .stuck || state == .allOut }
}

struct NoteJarProvider: TimelineProvider {
    func placeholder(in context: Context) -> NoteJarEntry {
        NoteJarEntry(date: Date(), state: .ready)
    }

    func getSnapshot(in context: Context, completion: @escaping (NoteJarEntry) -> Void) {
        if context.isPreview {
            var entry = NoteJarEntry(date: Date(), state: .ready, fresh: 2)
            if context.family == .systemMedium {
                entry.note = NoteJarNote(id: "gallery-2", text: "your handwriting is my favourite font", from: "your love")
                entry.isOut = true
            }
            completion(entry)
        } else {
            completion(Self.entries(medium: context.family == .systemMedium)[0])
        }
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<NoteJarEntry>) -> Void) {
        let medium = context.family == .systemMedium
        var entries = Self.entries(medium: medium)
        // The app or a notification is writing in the store this moment: a little later it can be read.
        for _ in 0..<3 where entries[0].state == .resting {
            Thread.sleep(forTimeInterval: 0.4)
            entries = Self.entries(medium: medium)
        }
        // The app and every push reload it; this is for a note that came without either.
        let wait: TimeInterval = entries[0].state == .resting ? 60 : entries[0].state == .notSetUp ? 15 * 60 : 60 * 60
        completion(Timeline(entries: entries, policy: .after(Date().addingTimeInterval(wait))))
    }

    /// Now, and what follows when a small widget's note goes back in, or when the words about a press are over.
    static func entries(medium: Bool, now: Date = Date()) -> [NoteJarEntry] {
        var plain = NoteJarEntry(date: now, state: .notSetUp, ticket: UUID().uuidString)
        guard AppAPI.isSetUp else { return [plain] }
        plain.state = .resting
        guard let host = WidgetStore.host(), let status = try? host.core.status() else { return [plain] }
        guard status.joined else {
            plain.state = .notSetUp
            return [plain]
        }
        guard !CardItem.isLocked(host.core) else {
            plain.state = .locked
            return [plain]
        }
        guard let json = try? host.core.jarSummary(day: RustCore.today()),
              let summary = try? JSONSerialization.jsonObject(with: Data(json.utf8)) as? [String: Any] else { return [plain] }
        plain.total = (summary["total"] as? NSNumber)?.intValue ?? 0
        plain.fresh = (summary["fresh"] as? NSNumber)?.intValue ?? 0
        plain.state = plain.total > 0 ? .ready : .empty

        guard let last = NoteJarPulled.last() else { return [plain] }
        var note: NoteJarNote?
        var noteEnd = Date.distantFuture
        if let id = last.note, let at = last.noteAt {
            if !medium { noteEnd = at.addingTimeInterval(NoteJarPulled.noteFor) }
            if now < noteEnd, let card = try? CardItem.load(id: id, core: host.core, partnerName: RustCore.snapshot(host)?.partnerName) {
                note = NoteJarNote(id: id, text: card.text, from: card.from)
            }
        }
        let words: NoteJarEntry.State? = plain.state != .ready || last.outcome == .note ? nil : (last.outcome == .stuck ? .stuck : .allOut)
        let wordsEnd = last.at.addingTimeInterval(NoteJarPulled.wordsFor)

        var changes: [Date] = []
        if note != nil, !medium { changes.append(noteEnd) }
        if words != nil, now < wordsEnd { changes.append(wordsEnd) }
        return ([now] + changes.sorted()).map { date -> NoteJarEntry in
            var entry = plain
            entry.date = date
            entry.note = note
            entry.isOut = note != nil && date < noteEnd
            if let words, date < wordsEnd { entry.state = words }
            return entry
        }
    }
}
