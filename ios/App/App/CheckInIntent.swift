import AppIntents
import WidgetKit
#if canImport(Ilov3uKit)
import Ilov3uKit
#endif

// The daily check-in from Siri and Shortcuts (phase 5c): a colour, a battery and a feeling, sealed by
// the core as a `mood` item in this person's own day (Ilov3uKit CheckIn), with the phone's extension
// key, like a widget's signal. App target only. The old Shortcut (GET /widget, PUT /widget/status
// with plain words) is gone; there's no plain route.
//
// The words for each choice are shared/moods.js's (scripts/test-checkin.mjs checks the keys match).

enum CheckInColour: String, AppEnum {
    case rose, iris, night, cloud

    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Today’s colour"
    static var caseDisplayRepresentations: [CheckInColour: DisplayRepresentation] = [
        .rose: "Rose (˘‿˘) warm and bright",
        .iris: "Iris (~‿~) a bit of everything",
        .night: "Night (¬‿¬) cool and quiet",
        .cloud: "Cloud (^_^) no theme today",
    ]
}

enum CheckInBattery: Int, AppEnum {
    case low = 0, quiet, couldChat, good, chatty

    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Social battery"
    static var caseDisplayRepresentations: [CheckInBattery: DisplayRepresentation] = [
        .low: "Low battery (-_-)",
        .quiet: "Quiet (－ω－)",
        .couldChat: "Could chat (•‿•)",
        .good: "Feeling good (^▽^)",
        // Full-width slashes: an ASCII backslash before "(" reads as a variable to App Intents.
        .chatty: "Very chatty ＼(^o^)／",
    ]
}

enum CheckInFeeling: String, AppEnum {
    case happy, content, excited, sad, angry, anxious, overwhelmed, playful

    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Mood"
    static var caseDisplayRepresentations: [CheckInFeeling: DisplayRepresentation] = [
        .happy: "😊 Happy",
        .content: "😌 Content",
        .excited: "🤩 Excited",
        .sad: "🥺 Sad",
        .angry: "😤 Angry",
        .anxious: "😰 Anxious",
        .overwhelmed: "😵‍💫 Overwhelmed",
        .playful: "😏 Playful",
    ]
}

struct CheckInIntent: AppIntent {
    static var title: LocalizedStringResource = "Check in"
    static var description = IntentDescription("Sets today’s colour, social battery and mood on ilov3u without opening the app.")

    @Parameter(title: "Colour", default: .cloud)
    var colour: CheckInColour

    @Parameter(title: "Social battery", default: .couldChat)
    var battery: CheckInBattery

    @Parameter(title: "Mood")
    var feeling: CheckInFeeling?

    init() {}

    #if canImport(Ilov3uKit)
    /// The core in this process: the phone's store with its extension key.
    nonisolated(unsafe) static var host: () -> CoreHost? = { RustCore.extensionHost() }
    #endif

    func perform() async throws -> some IntentResult & ProvidesDialog {
        #if canImport(Ilov3uKit)
        guard let host = CheckInIntent.host(), RustCore.joined(host) else {
            return .result(dialog: "Open ilov3u once, then this works from anywhere ♡")
        }
        do {
            try CheckIn.save(host: host, mood: colour.rawValue, energy: battery.rawValue, feeling: feeling?.rawValue)
            WidgetCenter.shared.reloadAllTimelines()
            return .result(dialog: "Checked in ♡")
        } catch {
            return .result(dialog: "That didn’t go through. Try again in a moment?")
        }
        #else
        return .result(dialog: "Open ilov3u once, then this works from anywhere ♡")
        #endif
    }
}
