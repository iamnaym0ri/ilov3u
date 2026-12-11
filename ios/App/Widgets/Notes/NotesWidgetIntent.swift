import AppIntents
import WidgetKit

// "Peel the tape": tapping a sealed note on the widget opens it right there on the Home Screen.
// It runs in the widget extension (no app launch): the note is marked opened on this phone first,
// so the widget can unfold it straight away, then the core sends the opened mark with the device's
// extension key, exactly as when a note is opened inside its notification (RustCore.markOpened).
// Target membership: Widgets only.

struct NotesWidgetPeelIntent: AppIntent {
    static let title: LocalizedStringResource = "Open the little note"
    static let description = IntentDescription("Peels the tape off a new little note so it opens right on the widget.")
    /// Only ever started from the widget's own button.
    static let isDiscoverable = false

    @Parameter(title: "Note")
    var noteID: String

    init() {}

    init(noteID: String) {
        self.noteID = noteID
    }

    func perform() async throws -> some IntentResult {
        let id = noteID.trimmingCharacters(in: .whitespaces)
        guard !id.isEmpty else { return .result() }
        // The widget reloads by itself once this returns; marking first means it unfolds even offline.
        NotesWidgetMailbox.markOpened(id, reload: false)
        // The opened mark (the writer sees it was read). The widget waits for this before it
        // unfolds, so it gets a second and a half; a mark that couldn't go yet waits in the store
        // and goes with the app.
        guard UUID(uuidString: id) != nil else { return .result() }
        #if canImport(Ilov3uKit)
        await withTaskGroup(of: Void.self) { group in
            group.addTask { _ = await Task.detached(priority: .userInitiated) { () -> Bool in RustCore.markOpened(id, timeout: 1.4) }.value }
            group.addTask { try? await Task.sleep(nanoseconds: 1_500_000_000) }
            _ = await group.next()
            group.cancelAll()
        }
        #endif
        return .result()
    }
}
