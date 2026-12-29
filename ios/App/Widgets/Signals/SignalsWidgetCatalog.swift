import Foundation

// The seven one-tap signals as the "little signals" widget shows them, and the place each of them has on it. Keys are what the
// server and the chat call them (shared/taps.js); the words, the emoji and the colours are the chat's (src/world/chat/signalArt.jsx).

enum SignalsWidgetSignal: String, CaseIterable {
    case thinking, love, hug, kiss, miss, night, eat

    /// The one line under its picture.
    var word: String {
        switch self {
        case .thinking: return "thinking"
        case .love: return "love you"
        case .hug: return "hug"
        case .kiss: return "kiss"
        case .miss: return "miss you"
        case .night: return "night"
        case .eat: return "eat"
        }
    }

    /// Theirs, after a name: "mochi: a hug". Also what VoiceOver says.
    var said: String {
        switch self {
        case .thinking: return "thinking of you"
        case .love: return "i love you"
        case .hug: return "a hug"
        case .kiss: return "a kiss"
        case .miss: return "miss you"
        case .night: return "goodnight"
        case .eat: return "eat something"
        }
    }

    /// Four are drawn (Pictures/wg-signal-…), the others are their emoji.
    var picture: String? {
        switch self {
        case .thinking, .love, .night, .eat: return "signal-\(rawValue)"
        default: return nil
        }
    }

    var emoji: String {
        switch self {
        case .hug: return "🤗"
        case .kiss: return "😘"
        case .miss: return "🥺"
        default: return "♡"
        }
    }

    /// Its colour, and for "thinking of you" the one its tile runs into.
    var colour: UInt32 {
        switch self {
        case .thinking: return 0xff2d55
        case .love: return 0xff1f2e
        case .hug: return 0xff9a52
        case .kiss: return 0xff2d9b
        case .miss: return 0xff7385
        case .night: return 0x5d6bd8
        case .eat: return 0xb48cf2
        }
    }
    var second: UInt32? { self == .thinking ? 0xb44cff : nil }

    /// An own signal without a colour takes its sound's (signalArt.jsx OWN_COLOURS).
    static func ownColour(sound: String) -> UInt32 {
        switch sound {
        case "morning": return 0xf5b82e
        case "hug": return 0xff9a52
        case "kiss": return 0xff5cb0
        case "miss": return 0x6ea0e6
        case "night": return 0x8f7ff0
        case "water": return 0x22bcd4
        default: return 0xff5a6e
        }
    }
}

/// One tile of the widget: one of the seven, or one the two of them made.
struct SignalsWidgetItem: Hashable, Identifiable {
    /// What a press sends: "hug", or an own signal's item id.
    var id: String
    var word: String
    var said: String
    var picture: String?
    var emoji: String
    var tone: WidgetTone
    var second: WidgetTone?

    init(_ signal: SignalsWidgetSignal) {
        id = signal.rawValue
        word = signal.word
        said = signal.said
        picture = signal.picture
        emoji = signal.emoji
        tone = WidgetTone(signal.colour)
        second = signal.second.map { WidgetTone($0) }
    }

    init(_ own: SignalsWidgetNamed) {
        id = own.id
        word = own.name
        said = own.name
        picture = nil
        emoji = own.emoji
        tone = WidgetTone(text: own.colour) ?? WidgetTone(SignalsWidgetSignal.ownColour(sound: own.sound))
        second = nil
    }

    /// The tiles for a widget's places: what was chosen in the app, and the seven for the rest (WidgetSignals.places).
    static func tiles(_ chosen: [String], count: Int, catalogue: [SignalsWidgetNamed]) -> [SignalsWidgetItem] {
        WidgetSignals.places(chosen, count: count, own: catalogue.map(\.id)).compactMap { id -> SignalsWidgetItem? in
            if let signal = SignalsWidgetSignal(rawValue: id) { return SignalsWidgetItem(signal) }
            return catalogue.first { $0.id == id }.map { SignalsWidgetItem($0) }
        }
    }
}
