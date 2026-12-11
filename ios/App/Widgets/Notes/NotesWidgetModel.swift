import Foundation
import WidgetKit

// What the little-note widget shows, worked out from two places:
// - the core's store on this phone (RustCore.snapshot, Shared/Core.swift: Engine::widget_snapshot's
//   latestNote and sentNote, the newest note or letter each way with the other's marks on it),
//   which the notification service extension fills as each push opens;
// - the notes peeled on this widget a moment ago (NotesWidgetMailbox.openedIDs), so a peel unfolds
//   at once, before the opened mark has gone.
// With locked notifications on, the snapshot has no words at all, and neither has the widget.

/// One little note (or letter), as the widget draws it.
struct NotesWidgetNote: Equatable {
    enum Kind: Equatable { case note, letter }

    var id: String?
    var kind: Kind = .note
    var title: String?
    var text: String
    var from: String
    var at: Date?
    var opened: Bool
    var openedAt: Date?
    /// The reader's reaction ("heart" or one emoji), on the writer's copy of a note they sent.
    var reaction: String?
    var link: URL?
    /// The widget got only the start of it; the rest is in the app.
    var truncated: Bool = false
    /// A letter's own title.
    var letterTitle: String?

    static func opened(_ note: NotesWidgetNote) -> NotesWidgetNote {
        var copy = note
        copy.opened = true
        return copy
    }

    /// Identifies the note for SwiftUI transitions (a new note → a new paper slides in).
    var key: String { id?.lowercased() ?? "\(kind)-\(Int(at?.timeIntervalSince1970 ?? 0))-\(text.prefix(24))" }

    /// What "peel the tape" marks opened on this phone: the note's id (the samples have one too).
    /// No spaces in it, so nothing on the way (the intent trims its parameter) can change it.
    var openID: String {
        if let id { return id.lowercased() }
        return "local-\(kind)-\(Int(at?.timeIntervalSince1970 ?? 0))"
    }
}

/// What the widget draws.
enum NotesWidgetScene: Equatable {
    /// The app hasn't set up its store on this phone yet.
    case notSetUp
    /// Nothing yet: a blank note waiting.
    case empty
    /// A new note, folded and taped shut: "open me ♡".
    case sealed(NotesWidgetNote)
    /// The note, unfolded and taped down.
    case open(NotesWidgetNote)
    /// A letter came: folded, to be opened in the app.
    case letter(NotesWidgetNote)
    /// The last note this person sent their partner, with "they opened it ♡" once the partner has.
    case sent(NotesWidgetNote)
    /// Locked notifications: no words, only whether something new is waiting.
    case locked(fresh: Bool)

    var note: NotesWidgetNote? {
        switch self {
        case .notSetUp, .empty, .locked: return nil
        case .sealed(let note), .open(let note), .letter(let note), .sent(let note): return note
        }
    }

    /// Changes whenever a different piece of paper should be passed in (not when the same note
    /// opens, which has its own peel).
    var paperKey: String {
        switch self {
        case .notSetUp: return "setup"
        case .empty: return "empty"
        case .locked(let fresh): return fresh ? "locked-new" : "locked"
        case .sealed(let note), .open(let note): return "note-\(note.key)"
        case .letter(let note): return "letter-\(note.key)"
        case .sent(let note): return "sent-\(note.key)"
        }
    }

    var isSealed: Bool {
        if case .sealed = self { return true }
        if case .letter = self { return true }
        return false
    }
}

struct NotesWidgetEntry: TimelineEntry {
    let date: Date
    let scene: NotesWidgetScene
    /// This phone's person ("you"); the other person (the partner's name, or "your partner").
    let me: String
    let other: String
    var relevance: TimelineEntryRelevance? = nil
}

// MARK: - Working out the scene

enum NotesWidgetResolver {
    struct Input {
        /// The core's view (nil: no store on this phone yet).
        var snapshot: CoreSnapshot?
        var openedHere: Set<String>
    }

    static func resolve(_ input: Input) -> (scene: NotesWidgetScene, me: String, other: String) {
        // The same on both phones: each person gets notes from the other and sends their own.
        let other = nonEmpty(input.snapshot?.partnerName) ?? "your partner"
        let me = "you"
        guard let snapshot = input.snapshot, snapshot.joined == true else { return (.notSetUp, me, other) }
        if snapshot.locked == true {
            let fresh = snapshot.latestNote.map { note in
                note.opened != true && !input.openedHere.contains((note.id ?? "").lowercased())
            } ?? false
            return (.locked(fresh: fresh), me, other)
        }

        var received = snapshot.latestNote.map { note(from: $0, signer: other) }
        if var note = received, input.openedHere.contains(note.openID) {
            note.opened = true
            received = note
        }
        if let sent = snapshot.sentNote.map({ note(from: $0, signer: me) }) {
            // Their own newest note to their partner (stamped once it's opened), when it's newer than any note to them.
            if received == nil || (sent.at ?? .distantPast) > (received?.at ?? .distantPast) {
                return (.sent(sent), me, other)
            }
        }
        if let note = received {
            if note.kind == .letter { return (note.opened ? .open(note) : .letter(note), me, other) }
            return (note.opened ? .open(note) : .sealed(note), me, other)
        }
        return (.empty, me, other)
    }

    static func note(from note: CoreSnapshot.Note, signer: String) -> NotesWidgetNote {
        let letter = note.kind == "letter"
        let date = { (seconds: Double?) in seconds.map { Date(timeIntervalSince1970: $0) } }
        return NotesWidgetNote(
            id: note.id,
            kind: letter ? .letter : .note,
            title: nonEmpty(note.title),
            text: note.text ?? "",
            from: signer,
            at: date(note.at),
            opened: note.opened ?? false,
            openedAt: date(note.openedAt),
            reaction: nonEmpty(note.reaction),
            link: link(id: note.id),
            truncated: note.truncated ?? false,
            letterTitle: letter ? nonEmpty(note.title) : nil)
    }

    /// ilov3u://open/world/mail?item=<id>: the note or letter in the app.
    static func link(id: String?) -> URL? {
        if let id, UUID(uuidString: id) != nil { return URL(string: "ilov3u://open/world/mail?item=\(id.lowercased())") }
        return URL(string: "ilov3u://open/world/mail")
    }

    static func nonEmpty(_ text: String?) -> String? {
        guard let text = text?.trimmingCharacters(in: .whitespacesAndNewlines), !text.isEmpty else { return nil }
        return text
    }
}

// MARK: - "just now", "this morning", "last night"…

enum NotesWidgetDates {
    /// How long ago, the way you'd write it on a note. Partner A's phone's own time zone.
    static func phrase(_ date: Date?, now: Date, calendar: Calendar = .current) -> String? {
        guard let date else { return nil }
        let seconds = now.timeIntervalSince(date)
        if seconds < 2 * 60 { return "just now" }
        if seconds < 15 * 60 { return "a few minutes ago" }
        if seconds < 60 * 60 { return "a little while ago" }
        let hour = calendar.component(.hour, from: date)
        if calendar.isDate(date, inSameDayAs: now) {
            switch hour {
            case ..<4: return "last night"
            case ..<12: return "this morning"
            case ..<17: return "this afternoon"
            case ..<21: return "this evening"
            default: return "tonight"
            }
        }
        if calendar.isDate(date, inSameDayAs: calendar.date(byAdding: .day, value: -1, to: now) ?? now) {
            return hour >= 20 && calendar.component(.hour, from: now) < 12 ? "last night" : "yesterday"
        }
        let days = calendar.dateComponents([.day], from: calendar.startOfDay(for: date), to: calendar.startOfDay(for: now)).day ?? 99
        let format = DateFormatter()
        format.locale = Locale(identifier: "en_GB")
        format.timeZone = calendar.timeZone
        format.dateFormat = days < 7 ? "'on' EEEE" : "'on' d MMM"
        return format.string(from: date)
    }

    /// "9:41 pm"
    static func clock(_ date: Date?, calendar: Calendar = .current) -> String? {
        guard let date else { return nil }
        let format = DateFormatter()
        format.locale = Locale(identifier: "en_US_POSIX")
        format.timeZone = calendar.timeZone
        format.dateFormat = "h:mm a"
        format.amSymbol = "am"
        format.pmSymbol = "pm"
        return format.string(from: date)
    }

    /// The moments in [from, until] where any of these phrases changes, so the timeline can hold
    /// one entry per change instead of reloading.
    static func changes(for dates: [Date?], from start: Date, until end: Date, limit: Int = 24) -> [Date] {
        let dates = dates.compactMap { $0 }
        guard !dates.isEmpty else { return [] }
        var candidates: [Date] = []
        for date in dates {
            for offset in [2.0, 15, 60].map({ $0 * 60 }) { candidates.append(date.addingTimeInterval(offset + 1)) }
        }
        var probe = start
        while probe < end {
            candidates.append(probe)
            probe = probe.addingTimeInterval(15 * 60)
        }
        let calendar = Calendar.current
        var hourMarks = calendar.dateInterval(of: .hour, for: start)?.end ?? start
        while hourMarks < end {
            candidates.append(hourMarks.addingTimeInterval(1))
            hourMarks = hourMarks.addingTimeInterval(3600)
        }
        var result: [Date] = []
        var last = dates.map { phrase($0, now: start) }
        for candidate in candidates.filter({ $0 > start && $0 <= end }).sorted() {
            let now = dates.map { phrase($0, now: candidate) }
            if now != last {
                result.append(candidate)
                last = now
                if result.count >= limit { break }
            }
        }
        return result
    }
}
