import SwiftUI

// A signal, answered right here: what came, the two birds with the red thread between them, and six tiles to answer with. A tile goes in the
// moment it's pressed; once the server has taken it the heart runs along the thread to them, and it says so. The tiles are the chat's own
// (src/world/chat/signalArt.css `.sigp`), like the "little signals" widget's.

/// One of the seven, or one the two of them made.
struct CardSignal: Equatable {
    /// What the server calls it; "" for one they made.
    var key: String
    var word: String, said: String
    /// Drawn (Pictures/cd-signal-…), or its emoji.
    var picture: String?, emoji = ""
    var tone: CardTone, second: CardTone? = nil
    /// How its picture comes in (scenes.json "acts").
    var act: String

    static let seven: [CardSignal] = [
        CardSignal(key: "thinking", word: "thinking", said: "thinking of you", picture: "signal-thinking!", tone: CardTone(0xff2d55), second: CardTone(0xb44cff), act: "beat"),
        CardSignal(key: "love", word: "love you", said: "i love you", picture: "signal-love!", tone: CardTone(0xff1f2e), act: "beat"),
        CardSignal(key: "hug", word: "hug", said: "a hug", emoji: "🤗", tone: CardTone(0xff9a52), act: "hug"),
        CardSignal(key: "kiss", word: "kiss", said: "a kiss", emoji: "😘", tone: CardTone(0xff2d9b), act: "kiss"),
        CardSignal(key: "miss", word: "miss you", said: "miss you", emoji: "🥺", tone: CardTone(0xff7385), act: "miss"),
        CardSignal(key: "night", word: "night", said: "goodnight", picture: "signal-night", tone: CardTone(0x5d6bd8), act: "nod"),
        CardSignal(key: "eat", word: "eat", said: "eat something", picture: "signal-eat!", tone: CardTone(0xb48cf2), act: "hop"),
    ]

    static func named(_ key: String) -> CardSignal? { seven.first { $0.key == key } }

    /// Its own words, emoji and colour; one without a colour has its sound's (signalArt.jsx OWN_COLOURS).
    static func own(name: String, emoji: String?, colour: String?, sound: String?) -> CardSignal {
        let sounds: [String: UInt32] = ["morning": 0xf5b82e, "hug": 0xff9a52, "kiss": 0xff5cb0, "miss": 0x6ea0e6, "night": 0x8f7ff0, "water": 0x22bcd4]
        return CardSignal(key: "", word: name, said: name, emoji: emoji ?? "♡", tone: CardTone(text: colour) ?? CardTone(sounds[sound ?? ""] ?? 0xff5a6e), act: "sway")
    }
}

struct SignalCard: View {
    typealias Reply = NoteCardModel.Reply
    let signal: CardSignal?
    let heading: String, name: String
    let reply: Reply
    /// When the server had it.
    let sentAt: Date?
    let fit: CardFit
    let pick: (String) -> Void

    /// It comes in once the notification has grown.
    @State private var came: Date? = nil
    @Environment(\.accessibilityReduceMotion) private var still
    private let scene = CardScene.named("signal")

    private var play: ScenePlay {
        if let sentAt { return ScenePlay(start: sentAt, from: scene.sent.lowerBound, to: scene.sent.upperBound) }
        return ScenePlay(start: came, from: 0, to: scene.done)
    }

    var body: some View {
        let u = fit.u
        ZStack(alignment: .topLeading) {
            words(heading, "title", 18, CardTone.ink(fit.dark)).accessibilityAddTraits(.isHeader)
            words(line, "line", 13.5, isLoud ? CardTone.press(fit.dark) : CardTone.soft(fit.dark))
                .contentTransition(.opacity)
                .animation(.easeOut(duration: 0.2), value: line)
            replies
            ScenePlayer(scene: scene, page: ScenePage(act: signal?.act), play: play, wide: fit.wide, u: u, dark: fit.dark) { layer, size in
                switch layer.slot {
                case "tile":
                    if let signal {
                        // (Its own button under the card sends the same one back: then it says so itself.)
                        let went = signal.key.isEmpty ? CardTile.State.rest : state(signal.key)
                        CardTileGround(signal: signal, size: size, round: 24 * u, dark: fit.dark, isSent: went == .sent)
                            .overlay(alignment: .bottomTrailing) { CardBadge(state: went, side: 19 * u).offset(x: 5 * u, y: 4 * u) }
                            .animation(.spring(duration: 0.4, bounce: 0.3), value: went)
                    }
                case "thing":
                    if let signal { CardSignalPicture(signal: signal, side: size.width, dark: fit.dark) }
                default: EmptyView()
                }
            }
            .allowsHitTesting(false)
            .accessibilityHidden(true)
        }
        .frame(width: fit.wide, height: CGFloat(scene.high(open: false, ScenePage(), moves: false)) * u, alignment: .topLeading)
        .clipped()
        .environment(\.layoutDirection, .leftToRight)
        .task(id: signal) { if signal != nil, came == nil { came = Date().addingTimeInterval(still ? 0 : 0.25) } }
    }

    // MARK: its words

    private var line: String {
        switch reply {
        case .idle: return "reply with"
        case .sending: return "sending…"
        case .sent: return "sent to \(name)"
        case .failed(_, let why): return why
        }
    }
    private var isLoud: Bool {
        switch reply { case .sent, .failed: return true; default: return false }
    }

    private func words(_ text: String, _ place: String, _ size: CGFloat, _ tone: CardTone) -> some View {
        let u = fit.u, box = scene.box(place), wide = place == "line" ? CGRect(x: 14, y: box.minY, width: 336, height: box.height) : box
        return Text(verbatim: text)
            .font(Font(CardFonts.rounded(size * u * min(fit.grow, 1.2), .bold)))
            .foregroundStyle(tone.color)
            .lineLimit(1)
            .minimumScaleFactor(0.6)
            .frame(width: wide.width * u, height: wide.height * u)
            .offset(x: left + wide.minX * u, y: wide.minY * u)
    }
    private var left: CGFloat { (fit.wide - 364 * fit.u) / 2 }

    // MARK: the six

    private func state(_ key: String) -> CardTile.State {
        switch reply {
        case .idle: return .rest
        case .sending(let pressed): return pressed == key ? .sending : .away
        case .sent(let pressed): return pressed == key ? .sent : .away
        case .failed(let pressed, _): return pressed == key ? .failed : .rest
        }
    }

    private var isBusy: Bool {
        switch reply { case .sending, .sent: return true; default: return false }
    }

    private var replies: some View {
        let u = fit.u, box = scene.box("reply"), gap = 8 * u, six = Array(CardSignal.seven.filter { $0.key != signal?.key }.prefix(6))
        let size = CGSize(width: (box.width * u - gap * 2) / 3, height: (box.height * u - gap) / 2)
        return VStack(spacing: gap) {
            ForEach(0..<2, id: \.self) { row in
                HStack(spacing: gap) {
                    ForEach(six.dropFirst(row * 3).prefix(3), id: \.key) { other in
                        Button { pick(other.key) } label: { CardTile(signal: other, size: size, u: u, state: state(other.key), fit: fit) }
                            .buttonStyle(CardPress())
                            .accessibilityElement(children: .ignore)
                            .accessibilityLabel(Text(verbatim: "reply with \(other.said)"))
                            .accessibilityValue(Text(verbatim: state(other.key).spoken))
                            .accessibilityAddTraits(.isButton)
                            .accessibilityAction { pick(other.key) }
                    }
                }
            }
        }
        .allowsHitTesting(!isBusy)
        .offset(x: left + box.minX * u, y: box.minY * u)
    }
}

/// It goes in under the finger, before anything else happens.
private struct CardPress: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(configuration.isPressed ? 0.95 : 1)
            .animation(configuration.isPressed ? .easeOut(duration: 0.08) : .spring(duration: 0.4, bounce: 0.35), value: configuration.isPressed)
    }
}

private struct CardTile: View {
    enum State {
        case rest, sending, sent, failed, away
        var spoken: String {
            switch self {
            case .sending: return "sending"
            case .sent: return "sent"
            case .failed: return "it didn’t go, tap again"
            default: return ""
            }
        }
    }
    let signal: CardSignal
    let size: CGSize, u: CGFloat
    let state: State
    let fit: CardFit

    private var word: String {
        switch state {
        case .sending: return "sending"
        case .sent: return "sent"
        case .failed: return "tap again"
        default: return signal.word
        }
    }

    var body: some View {
        ZStack(alignment: .top) {
            CardTileGround(signal: signal, size: size, round: 17 * u, dark: fit.dark, isSent: state == .sent)
            CardSignalPicture(signal: signal, side: 29 * u, dark: fit.dark)
                .opacity(state == .sending ? 0.55 : 1)
                .overlay(alignment: .bottomTrailing) { CardBadge(state: state, side: 16 * u).offset(x: 7.5 * u, y: 3 * u) }
                .padding(.top, 7 * u)
            Text(verbatim: word)
                .font(Font(CardFonts.rounded(12.5 * u * min(fit.grow, 1.2), .bold)))
                .foregroundStyle(signal.tone.mixed(0.4, into: .ink(fit.dark)).color)
                .lineLimit(1)
                .minimumScaleFactor(0.7)
                .contentTransition(.opacity)
                .frame(width: size.width - 6 * u, height: 15 * u)
                .padding(.top, size.height - 21 * u)
        }
        .frame(width: size.width, height: size.height, alignment: .top)
        .contentShape(RoundedRectangle(cornerRadius: 17 * u, style: .continuous))
        .scaleEffect(state == .sending ? 0.95 : 1)
        .opacity(state == .away ? 0.4 : 1)
        .animation(.spring(duration: 0.4, bounce: 0.3), value: state)
    }
}

/// The little mark of one that went, or didn't.
private struct CardBadge: View {
    let state: CardTile.State
    let side: CGFloat

    var body: some View {
        ZStack {
            mark("badge-sent!", shows: state == .sent)
            mark("badge-again!", shows: state == .failed)
        }
    }

    private func mark(_ name: String, shows: Bool) -> some View {
        CardPicture(name, dark: false).frame(width: side, height: side).scaleEffect(shows ? 1 : 0.3).opacity(shows ? 1 : 0)
    }
}

/// A tile without what's on it: its colour on the chat's paper, one thin glint, and a ring once it went.
private struct CardTileGround: View {
    let signal: CardSignal
    let size: CGSize, round: CGFloat
    let dark: Bool, isSent: Bool

    var body: some View {
        let shape = RoundedRectangle(cornerRadius: round, style: .continuous)
        shape.fill(fill)
            .overlay {
                LinearGradient(colors: [.white.opacity(0), .white.opacity(dark ? 0.18 : 0.6), .white.opacity(0)], startPoint: .leading, endPoint: .trailing)
                    .frame(width: size.width * 0.1, height: size.height * 1.6)
                    .rotationEffect(.degrees(22))
                    .position(x: size.width * 0.21, y: size.height / 2)
            }
            .clipShape(shape)
            .overlay { shape.strokeBorder(signal.tone.color.opacity(isSent ? 0.78 : 0.42), lineWidth: isSent ? 2 : 1) }
            .frame(width: size.width, height: size.height)
    }

    private var fill: AnyShapeStyle {
        let paper = CardTone(dark ? 0x38232a : 0xffffff), w = size.width, h = size.height
        if let second = signal.second {
            // CSS `linear-gradient(145deg, a 30%, b)`
            let turn = 145 * Double.pi / 180, x = CGFloat(sin(turn)), y = CGFloat(-cos(turn)), half = (w * abs(x) + h * abs(y)) / 2
            return AnyShapeStyle(LinearGradient(
                stops: [.init(color: signal.tone.mixed(0.28, into: paper).color, location: 0.3), .init(color: second.mixed(0.22, into: paper).color, location: 1)],
                startPoint: UnitPoint(x: 0.5 - x * half / w, y: 0.5 - y * half / h), endPoint: UnitPoint(x: 0.5 + x * half / w, y: 0.5 + y * half / h)))
        }
        // CSS `radial-gradient(circle at 50% 28%, a, b 75%)`
        let reach = (w * w / 4 + h * h * 0.72 * 0.72).squareRoot()
        return AnyShapeStyle(RadialGradient(colors: [signal.tone.mixed(0.3, into: paper).color, signal.tone.mixed(0.12, into: paper).color],
                                            center: UnitPoint(x: 0.5, y: 0.28), startRadius: 0, endRadius: reach * 0.75))
    }
}

private struct CardSignalPicture: View {
    let signal: CardSignal
    let side: CGFloat, dark: Bool

    var body: some View {
        if let picture = signal.picture {
            CardPicture(picture, dark: dark).frame(width: side, height: side)
        } else {
            Text(verbatim: signal.emoji).font(.system(size: side * 0.88)).lineLimit(1).minimumScaleFactor(0.3).frame(width: side * 1.1, height: side * 1.1).frame(width: side, height: side)
        }
    }
}
