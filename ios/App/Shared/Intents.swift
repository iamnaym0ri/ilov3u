import AppIntents
import WidgetKit
#if canImport(Ilov3uKit)
import Ilov3uKit
#endif

// "Thinking of you" without opening the app: the Home Screen and Lock Screen widget buttons and
// Siri / Shortcuts all run this intent. Target membership: App and Widgets (Apple: an intent
// used by an interactive widget belongs to both; it runs in whichever process asked for it).
// The Siri phrases live in the App target only (AppShortcuts.swift).
//
// It sends through the core (phase 4b): sealed in whichever process runs it, with the phone's
// extension key, like a widget button (RustCore.sendSignal; ENCRYPTION.md §6).

enum TapKind: String, AppEnum {
    // "I love you" and "eat something" keep the stored names of the ones they replaced, so
    // a Shortcut made with those still runs; they send their new keys.
    case thinking, love = "morning", hug, kiss, miss, night, eat = "water"

    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Little tap"
    static var caseDisplayRepresentations: [TapKind: DisplayRepresentation] = [
        .thinking: "♡ thinking of you",
        .love: "🩷 I love you",
        .hug: "🫂 a hug",
        .kiss: "😘 a kiss",
        .miss: "😖 miss you",
        .night: "🌙 goodnight",
        .eat: "🍙 eat something",
    ]

    /// What the server calls it (shared/taps.js).
    var key: String {
        switch self {
        case .love: return "love"
        case .eat: return "eat"
        default: return rawValue
        }
    }

    var emoji: String { TapCatalog.emoji(for: key) }
    var label: String { TapCatalog.all.first { $0.key == key }?.label ?? "a tap" }
}

struct SendTapIntent: AppIntent {
    static var title: LocalizedStringResource = "Send a little tap"
    static var description = IntentDescription("Sends a ♡, a hug or a kiss on ilov3u without opening the app.")

    @Parameter(title: "Tap", default: .thinking)
    var tap: TapKind

    init() {}

    init(tap: TapKind) {
        self.tap = tap
    }

    #if canImport(Ilov3uKit)
    /// The core in this process: the phone's store with its extension key (CardTests passes a host
    /// on the local server instead).
    nonisolated(unsafe) static var host: () -> CoreHost? = { RustCore.extensionHost() }
    #endif

    /// Seals and sends the signal through the core; there's no plain route (phase 4b).
    static func send(_ key: String) throws {
        #if canImport(Ilov3uKit)
        guard let host = host(), RustCore.joined(host) else { throw SendTapError.notSetUp }
        try RustCore.sendSignal(key, host: host)
        #else
        throw SendTapError.notSetUp
        #endif
    }

    enum SendTapError: Error { case notSetUp }

    func perform() async throws -> some IntentResult & ProvidesDialog {
        do {
            try SendTapIntent.send(tap.key)
            LocalStore.markTapSent(tap.key)
            // Widgets reload by themselves after a button press; Siri needs the nudge.
            WidgetCenter.shared.reloadAllTimelines()
            return .result(dialog: "Sent \(tap.emoji)")
        } catch SendTapError.notSetUp {
            return .result(dialog: "Open ilov3u once, then this works from anywhere ♡")
        } catch {
            return .result(dialog: "That didn’t send. Try again in a moment?")
        }
    }
}
