import Foundation
import WidgetKit

// The little note's timeline. Its own provider (the other widgets keep AppProvider), because:
// - it reads the core's store on this phone (RustCore.snapshot), no network: the notification
//   service extension opens each note as its push lands and reloads the widgets;
// - one entry per change of "just now / a few minutes ago / this morning…", so the words stay true
//   without spending reloads;
// - a sealed note asks the Smart Stack to come to the front (relevance).

struct NotesWidgetProvider: TimelineProvider {
    func placeholder(in context: Context) -> NotesWidgetEntry {
        NotesWidgetSamples.entry(.open, date: Date())
    }

    func getSnapshot(in context: Context, completion: @escaping (NotesWidgetEntry) -> Void) {
        if context.isPreview {
            // The widget gallery: a sweet example, never a real note.
            completion(NotesWidgetSamples.entry(.open, date: Date()))
            return
        }
        completion(Self.entry(at: Date(), input: Self.input()))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<NotesWidgetEntry>) -> Void) {
        let input = Self.input()
        let now = Date()
        let first = Self.entry(at: now, input: input)
        // While a sent note waits to be opened, look a little more often (its opened mark arrives
        // with the app's next sync).
        let waiting: Bool = { if case .sent(let note) = first.scene { return !note.opened } else { return false } }()
        let refresh = now.addingTimeInterval(waiting ? 20 * 60 : 40 * 60)
        var entries = [first]
        for date in NotesWidgetDates.changes(for: [first.scene.note?.at], from: now, until: now.addingTimeInterval(24 * 3600)) {
            entries.append(Self.entry(at: date, input: input))
        }
        completion(Timeline(entries: entries, policy: .after(refresh)))
    }

    // MARK: building

    static func entry(at date: Date, input: NotesWidgetResolver.Input) -> NotesWidgetEntry {
        let resolved = NotesWidgetResolver.resolve(input)
        return NotesWidgetEntry(date: date, scene: resolved.scene, me: resolved.me, other: resolved.other,
                                relevance: relevance(resolved.scene, now: date))
    }

    static func relevance(_ scene: NotesWidgetScene, now: Date) -> TimelineEntryRelevance {
        switch scene {
        case .sealed: return TimelineEntryRelevance(score: 100, duration: 8 * 3600)
        case .letter: return TimelineEntryRelevance(score: 90, duration: 8 * 3600)
        case .open(let note):
            let fresh = now.timeIntervalSince(note.at ?? .distantPast) < 3 * 3600
            return TimelineEntryRelevance(score: fresh ? 40 : 5)
        case .sent(let note):
            let recent = now.timeIntervalSince(note.openedAt ?? .distantPast) < 2 * 3600
            return TimelineEntryRelevance(score: recent ? 50 : 5)
        case .locked(let fresh): return TimelineEntryRelevance(score: fresh ? 60 : 0)
        case .empty, .notSetUp: return TimelineEntryRelevance(score: 0)
        }
    }

    // MARK: data

    /// What's on the phone right now: the core's snapshot and the notes peeled here.
    static func input() -> NotesWidgetResolver.Input {
        #if canImport(Ilov3uKit)
        let snapshot = RustCore.snapshot()
        #else
        // The card labs build these files without the core.
        let snapshot: CoreSnapshot? = nil
        #endif
        return NotesWidgetResolver.Input(snapshot: snapshot, openedHere: NotesWidgetMailbox.openedIDs())
    }
}

// MARK: - Sample notes (the widget gallery, placeholders, previews and the render lab)

enum NotesWidgetSamples {
    enum Kind { case sealed, open, long, title, letter, sentOpened, sentWaiting, sentLoved, empty, notSetUp, short }

    static let shortText = "morning! ☀️ hope today is a kind one"
    static let mediumText = "Long day? You did more than you think. Put the kettle on, pick something silly to watch and leave the to-do list for tomorrow. I'll ring you after dinner 💜"
    static let longText = """
    I keep coming back to Sunday: the walk that was meant to take twenty minutes and took two hours because we kept stopping to look at things. You turn small plans into the best part of the week.

    This week looks busy, so here's a reminder from me: eat something proper, get to bed at a sensible hour, and don't let the busy bits crowd out the good ones. You're very loved, more than a little note can say, and I'll be right here at the end of it.
    """

    static func note(_ kind: Kind, date: Date) -> NotesWidgetNote {
        let id = "6f1c2a3e-4b5d-4c6e-8f70-9a1b2c3d4e5f"
        switch kind {
        case .long:
            return NotesWidgetNote(id: id, title: "for a long day", text: longText, from: "your partner", at: date.addingTimeInterval(-3 * 3600), opened: true)
        case .title:
            return NotesWidgetNote(id: id, title: "for a long day", text: mediumText, from: "your partner", at: date.addingTimeInterval(-40), opened: true)
        case .short:
            return NotesWidgetNote(id: id, title: nil, text: "night night, sleep well ♡", from: "your partner", at: date.addingTimeInterval(-6 * 60), opened: true)
        case .letter:
            return NotesWidgetNote(id: id, kind: .letter, title: "a small milestone", text: "dear you, a small milestone today ♡",
                                   from: "your partner", at: date.addingTimeInterval(-60), opened: false, letterTitle: "a small milestone")
        case .sentOpened, .sentWaiting, .sentLoved:
            return NotesWidgetNote(id: id, title: nil, text: shortText, from: "your partner", at: date.addingTimeInterval(-2.5 * 3600),
                                   opened: kind != .sentWaiting, openedAt: date.addingTimeInterval(-50 * 60),
                                   reaction: kind == .sentLoved ? "heart" : nil)
        default:
            return NotesWidgetNote(id: id, title: nil, text: shortText, from: "your partner", at: date.addingTimeInterval(-30), opened: kind != .sealed)
        }
    }

    static func entry(_ kind: Kind, date: Date) -> NotesWidgetEntry {
        let scene: NotesWidgetScene
        switch kind {
        case .sealed: scene = .sealed(note(.sealed, date: date))
        case .letter: scene = .letter(note(.letter, date: date))
        case .sentOpened, .sentWaiting, .sentLoved: scene = .sent(note(kind, date: date))
        case .empty: scene = .empty
        case .notSetUp: scene = .notSetUp
        default: scene = .open(note(kind, date: date))
        }
        return NotesWidgetEntry(date: date, scene: scene, me: "you", other: "your partner")
    }
}
