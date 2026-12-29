import Foundation

// The signals the two of them named (phase 5a, M5): past the seven defaults, the space's own
// catalogue, each a `signal_kind` item ({ name, emoji, sound, colour }) sealed like any other. The widget
// reads it from the store on this phone (the core's widget snapshot, `signals`), never from the
// server, so a signal named on either phone shows here once this phone has synced. A press sends a
// `signal` item that carries the words inside (RustCore.sendNamedSignal), so the partner's phone
// words it even before it has the catalogue item.
//
// Locked notifications: the snapshot keeps only ids and sounds, and the widget shows none of them.
// Model only (no views): the card labs build this file on its own (ios/scripts/card-tests.rb).

struct SignalsWidgetNamed: Hashable, Codable, Sendable {
    var id: String
    var name: String
    var emoji: String
    /// One of the bundled sounds (items.rs SIGNAL_SOUNDS).
    var sound: String
    /// Its own colour, "#rrggbb"; older ones have none and take their sound's (SignalsWidgetItem).
    var colour: String? = nil

    /// How many a list of the newest shows (the card labs check it).
    static let shown = 3

    /// The catalogue from the core's snapshot, oldest first; none while notifications are locked
    /// or for an entry without words.
    static func catalogue(_ snapshot: CoreSnapshot?) -> [SignalsWidgetNamed] {
        guard let snapshot, snapshot.locked != true else { return [] }
        return (snapshot.signals ?? []).compactMap { signal in
            guard let name = signal.name?.trimmingCharacters(in: .whitespacesAndNewlines), !name.isEmpty else { return nil }
            let emoji = signal.emoji.flatMap { $0.isEmpty ? nil : $0 } ?? "♡"
            return SignalsWidgetNamed(id: signal.id, name: name, emoji: emoji, sound: signal.sound ?? "thinking", colour: signal.colour)
        }
    }

    /// The newest few.
    static func shownOf(_ catalogue: [SignalsWidgetNamed]) -> [SignalsWidgetNamed] {
        Array(catalogue.suffix(shown))
    }

    /// What VoiceOver says for its button.
    func spoken(to name: String) -> String { "Send \(name): \(self.name)" }
}
