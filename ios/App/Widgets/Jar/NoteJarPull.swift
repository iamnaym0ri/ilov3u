import AppIntents
import Foundation
import Ilov3uKit
import WidgetKit

// Pulling a note on the Home Screen: the core draws from this person's jar on this phone, in the widget's own process (the same
// draw as in the app and in the jar's notification). Only which note came out is remembered here (its id), never a word of
// it: the widget reads the words from the store each time it draws, so a note that was deleted, or notifications that were locked since,
// take them away again.

/// What the last press did.
struct NoteJarPulled: Codable, Hashable {
    enum Outcome: String, Codable { case note, allOut, stuck }

    var outcome: Outcome
    var at: Date
    /// The button's ticket: every timeline has a new one, so a double tap pulls one note.
    var ticket: String
    /// The note on show; a press that brought none leaves the one from before.
    var note: String?
    /// When that note came out.
    var noteAt: Date?

    /// How long a small widget shows the note before the jar is back.
    static let noteFor: TimeInterval = 10 * 60
    /// How long "that's all for now" and "it got stuck" stay.
    static let wordsFor: TimeInterval = 60

    static func last() -> NoteJarPulled? {
        guard let data = AppGroup.defaults?.data(forKey: WidgetSignals.pulledKey) else { return nil }
        return try? JSONDecoder().decode(NoteJarPulled.self, from: data)
    }

    func keep() {
        guard let data = try? JSONEncoder().encode(self) else { return }
        AppGroup.defaults?.set(data, forKey: WidgetSignals.pulledKey)
    }
}

struct NoteJarPullIntent: AppIntent {
    static var title: LocalizedStringResource = "Pull a note"
    static var description = IntentDescription("Takes a note out of your jar, right on the widget.")
    /// Only ever started from the widget's own button.
    static var isDiscoverable: Bool = false

    @Parameter(title: "Ticket")
    var ticket: String

    init() {}

    init(ticket: String) {
        self.ticket = ticket
    }

    func perform() async throws -> some IntentResult {
        let ticket = self.ticket
        // One after the other: the second tap of a double tap finds the first one's ticket.
        await WidgetStore.run(on: Self.line) { Self.pull(ticket) }
        // The other size, if there is one, has a note less in its jar too.
        WidgetCenter.shared.reloadTimelines(ofKind: NoteJarWidget.kind)
        return .result()
    }

    private static let line = DispatchQueue(label: "note-jar", qos: .userInitiated)

    private static func pull(_ ticket: String) {
        let before = NoteJarPulled.last()
        // The second tap of a double tap waited here for the first one.
        if let before, before.ticket == ticket, before.outcome != .stuck { return }
        var now = NoteJarPulled(outcome: .stuck, at: Date(), ticket: ticket, note: before?.note, noteAt: before?.noteAt)
        guard let host = WidgetStore.host() else { return now.keep() }
        do {
            guard let json = try host.core.jarPull(requestId: UUID().uuidString, day: RustCore.today(), feeling: nil, energy: 2, prefer: nil) else {
                now.outcome = .allOut
                return now.keep()
            }
            guard let pulled = try JSONSerialization.jsonObject(with: Data(json.utf8)) as? [String: Any],
                  let note = pulled["noteId"] as? String else { return now.keep() }
            now.outcome = .note
            now.note = note
            now.noteAt = Date()
            now.keep()
            // Its opened mark (whoever wrote it sees it was read), then the server's record of the draw (no reminder tonight). The note
            // doesn't wait for them: they go while the widget draws, and what can't go now goes with the app.
            let marks = [pulled["openedId"] as? String, note].compactMap { $0 }
            ProcessInfo.processInfo.performExpiringActivity(withReason: "the pulled note's marks") { expired in
                guard !expired else { return }
                for mark in marks { _ = try? host.sendQueued(itemId: mark, timeout: 6) }
            }
        } catch {
            now.keep()
        }
    }
}
