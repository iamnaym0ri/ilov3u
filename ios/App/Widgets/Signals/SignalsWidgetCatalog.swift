import SwiftUI

// The seven one-tap signals as the "Thinking of you" widget shows them (♡, I love you,
// hug, kiss, miss you, goodnight, eat something). Keys are what the server
// expects (shared/taps.js); the emoji and labels match it, and the kaomoji are the ones proposed for
// its new `kaomoji` field, so the widget button and the notification partner A gets read the same.
//
// Kaomoji are set in Hiragino Maru Gothic (the rounded face behind the site's "M PLUS Rounded 1c",
// on every iPhone). Each one was checked glyph by glyph on iOS and macOS: no boxes, no combining marks.

enum SignalsWidgetSignal: String, CaseIterable, Hashable, Codable, Sendable {
    // "I love you" took good morning's place and "eat something" water's. They keep
    // the old stored names ("morning", "water"), so a widget already set up with those turns into the
    // new ones instead of failing to load; what they send is their new key (`key`).
    case thinking, love = "morning", hug, kiss, miss, night, eat = "water"

    /// What the server and the chat call it (shared/taps.js).
    var key: String {
        switch self {
        case .love: return "love"
        case .eat: return "eat"
        default: return rawValue
        }
    }

    /// From a key in shared/taps.js (the retired "morning" and "water" read as their successors).
    init?(key: String) {
        switch key {
        case "love": self = .love
        case "eat": self = .eat
        default: self.init(rawValue: key)
        }
    }

    /// The emoji from shared/taps.js. ♡ is drawn (a glossy heart), not typed.
    var emoji: String {
        switch self {
        case .thinking: return "♡"
        case .love: return "🩷"
        case .hug: return "🫂"
        case .kiss: return "😘"
        case .miss: return "😖"
        case .night: return "🌙"
        case .eat: return "🍙"
        }
    }

    var kaomoji: String {
        switch self {
        case .thinking: return "(˘︶˘)♡"
        case .love: return "(˘ε˘)♡"
        case .hug: return "(っ´▽`)っ"
        case .kiss: return "(˘ ³˘)♥"
        case .miss: return "(｡•︿•｡)"
        case .night: return "(－ω－)zZ"
        case .eat: return "(˘ω˘)っ🍙"
        }
    }

    /// shared/taps.js `label`, for roomy buttons.
    var label: String {
        switch self {
        case .thinking: return "thinking of you"
        case .love: return "I love you"
        case .hug: return "a big hug"
        case .kiss: return "a kiss"
        case .miss: return "miss you"
        case .night: return "goodnight"
        case .eat: return "eat something"
        }
    }

    /// For the little buttons (the small widget's four, the Lock Screen).
    var shortLabel: String {
        switch self {
        case .thinking: return "thinking of u"
        case .love: return "love you"
        case .hug: return "a hug"
        case .kiss: return "a kiss"
        case .miss: return "miss you"
        case .night: return "goodnight"
        case .eat: return "eat something"
        }
    }

    /// What VoiceOver says for the button ("Send partner B: a big hug").
    func spoken(to name: String) -> String { "Send \(name): \(label)" }

    /// The notification sound for this signal (ForTheApp/Sounds; aps.sound on the server). "I love
    /// you" and "eat something" play the sounds of the ones they replaced (shared/taps.js `sound`).
    var soundName: String { "SignalsWidget-\(rawValue).caf" }

    /// Each signal's own pastel, so partner A finds it by colour as much as by picture.
    var tint: SignalsWidgetTint {
        switch self {
        // Bright red with a hint of purple, the one with a gradient: a lilac top into a red base.
        case .thinking: return .init(base: 0xffd1db, light: 0xf3e3ff, edge: 0xf2a0b8, ink: 0xe02450, nightTop: 0x5a2350, nightBottom: 0x4c1a30, nightEdge: 0xa83a6e)
        // "I love you": a bright red.
        case .love: return .init(base: 0xffc9cc, light: 0xffecec, edge: 0xf59097, ink: 0xe0162a, nightTop: 0x631c24, nightBottom: 0x4a141b, nightEdge: 0xb0333f)
        case .hug: return .init(base: 0xffdcc9, light: 0xfff3eb, edge: 0xf2bb9c, ink: 0xc4643f, nightTop: 0x603639, nightBottom: 0x47272c, nightEdge: 0xa06656)
        // A bright pink.
        case .kiss: return .init(base: 0xffc6e5, light: 0xffeef7, edge: 0xf590c6, ink: 0xe0198a, nightTop: 0x64204a, nightBottom: 0x4b1838, nightEdge: 0xb23a85)
        // A warm pink with a dash of orange.
        case .miss: return .init(base: 0xffd3d2, light: 0xfff1ec, edge: 0xf6a39f, ink: 0xe9566b, nightTop: 0x632a33, nightBottom: 0x4a1f27, nightEdge: 0xb04f5c)
        case .night: return .init(base: 0xdcd6f8, light: 0xf4f2fe, edge: 0xb8aee8, ink: 0x6a5bc0, nightTop: 0x392f6a, nightBottom: 0x2a2452, nightEdge: 0x6f63b6)
        // "eat something": lilac.
        case .eat: return .init(base: 0xe6dbfb, light: 0xf6f1fe, edge: 0xc9b3f2, ink: 0x8a5fd6, nightTop: 0x3e2f63, nightBottom: 0x2f244c, nightEdge: 0x7c62b8)
        }
    }

    /// The large widget's fixed order: the signature ♡ on top, then three pairs that belong together:
    /// "I love you" beside the hug, kiss beside miss you, goodnight beside "eat something".
    static let largeOrder: [SignalsWidgetSignal] = [.thinking, .love, .hug, .kiss, .miss, .night, .eat]

    /// The medium widget's six, three by two: every signal but goodnight.
    static let mediumOrder: [SignalsWidgetSignal] = [.thinking, .love, .hug, .kiss, .miss, .eat]

    /// What a new widget shows before partner A picks partner A's own.
    static let defaults: [SignalsWidgetSignal] = [.thinking, .love, .kiss, .miss]
}

/// A signal's colours: `base` fills the button, `light` is its top, `edge` its rim, `ink` its doodles;
/// `night…` are the same hue as a deep jewel tone for dark mode (a faded pastel turns muddy on plum).
struct SignalsWidgetTint: Hashable {
    let base: UInt32
    let light: UInt32
    let edge: UInt32
    let ink: UInt32
    let nightTop: UInt32
    let nightBottom: UInt32
    let nightEdge: UInt32

    var baseColor: Color { SignalsWidgetPalette.rgb(base) }
    var lightColor: Color { SignalsWidgetPalette.rgb(light) }
    var edgeColor: Color { SignalsWidgetPalette.rgb(edge) }
    var inkColor: Color { SignalsWidgetPalette.rgb(ink) }
}

extension Array where Element == SignalsWidgetSignal {
    /// No signal twice (a doubled pick is filled with the next default), at most `count`.
    func signalsWidgetUnique(_ count: Int) -> [SignalsWidgetSignal] {
        var seen = Set<SignalsWidgetSignal>()
        var out: [SignalsWidgetSignal] = []
        for signal in self + SignalsWidgetSignal.defaults + SignalsWidgetSignal.allCases where !seen.contains(signal) {
            seen.insert(signal)
            out.append(signal)
            if out.count == count { break }
        }
        return out
    }
}
