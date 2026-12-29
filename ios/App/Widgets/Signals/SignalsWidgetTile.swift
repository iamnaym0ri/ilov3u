import AppIntents
import SwiftUI
import WidgetKit

// One signal's tile: the chat's own (src/world/chat/signalArt.css `.sigp`), a soft square in the signal's colour with one thin
// glint, its picture and its word. All of it but the picture is mixed from that one colour, so an own signal's looks the same.
//
// A press is one moment: the tile goes in and a little brighter, says "sending" and stays like that until the server has answered; then it
// comes back up with a ring and a tick, and two hearts leave it. Every part of that is always there and only changes how much one
// sees of it and where it is, so the system moves from one entry to the next and never fades the whole widget.

struct SignalsWidgetTileButton: View {
    let item: SignalsWidgetItem
    let state: SignalsWidgetMoment.State?
    let name: String
    let isSetUp: Bool
    let size: CGSize
    let u: CGFloat
    let look: WidgetLook

    var body: some View {
        Group {
            if isSetUp {
                // A Toggle and not a Button: the system has drawn its "on" side beforehand, so it shows the moment it's pressed and stays
                // until the reload. A Button would let go again and show nothing until the answer comes.
                Toggle(isOn: false, intent: SignalsWidgetSendIntent(id: item.id)) { Text(verbatim: item.word) }
                    .toggleStyle(SignalsWidgetTileStyle(item: item, state: state, size: size, u: u, look: look))
            } else {
                // Before the first time a press opens the app (the widget's URL).
                SignalsWidgetTile(item: item, state: nil, size: size, u: u, look: look).opacity(0.45)
            }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: "\(item.said), to \(name)"))
        .accessibilityValue(Text(verbatim: spoken))
        .accessibilityAddTraits(.isButton)
        .accessibilityRemoveTraits(.isToggle)
    }

    private var spoken: String {
        switch state {
        case .sending: return "sending"
        case .sent: return "sent"
        case .failed: return "didn’t go, tap again"
        case nil: return ""
        }
    }
}

struct SignalsWidgetTileStyle: ToggleStyle {
    let item: SignalsWidgetItem
    let state: SignalsWidgetMoment.State?
    let size: CGSize
    let u: CGFloat
    let look: WidgetLook

    func makeBody(configuration: Configuration) -> some View {
        SignalsWidgetTile(item: item, state: configuration.isOn ? .sending : state, size: size, u: u, look: look)
    }
}

struct SignalsWidgetTile: View {
    let item: SignalsWidgetItem
    let state: SignalsWidgetMoment.State?
    let size: CGSize
    let u: CGFloat
    let look: WidgetLook

    private var shape: RoundedRectangle { RoundedRectangle(cornerRadius: 16 * u, style: .continuous) }
    private var held: Bool { state == .sending }
    private var sent: Bool { state == .sent }

    private var word: String {
        switch state {
        case .sending: return "sending"
        case .sent: return "sent"
        case .failed: return "tap again"
        case nil: return item.word
        }
    }

    private var ink: Color {
        look.mono ? Color.white : item.tone.mixed(0.4, into: WidgetTone(look.dark ? 0xfdeeed : 0x46152a)).color
    }

    var body: some View {
        VStack(spacing: 2.5 * u) {
            picture
                .frame(width: 27 * u, height: 27 * u)
                .opacity(state == .failed ? 0.5 : 1)
            Text(verbatim: word)
                .font(SignalsWidgetFonts.font(.rounded, size: 10.5 * u))
                .foregroundStyle(ink)
                .lineLimit(1)
                .minimumScaleFactor(0.75)
                .contentTransition(.opacity)
                .opacity(held ? 0.7 : 1)
                .frame(width: size.width - 10 * u, height: 12 * u)
        }
        .frame(width: size.width, height: size.height)
        .background { ground }
        .overlay { marks }
        .contentShape(shape)
        .scaleEffect(held && !look.still ? 0.94 : 1)
        .animation(look.move(.spring(duration: 0.5, bounce: 0.3)), value: state)
    }

    @ViewBuilder private var picture: some View {
        if let drawn = item.picture {
            WidgetPicture(drawn, dark: look.dark)
        } else {
            WidgetPicture(emoji: item.emoji, side: 27 * u)
        }
    }

    // MARK: the tile

    private var ground: some View {
        ZStack {
            shape.fill(fill).shadow(color: look.mono ? .clear : item.tone.color.opacity(0.2), radius: 2.5 * u, y: 2 * u)
            // one thin glint
            LinearGradient(colors: [.white.opacity(0), .white.opacity(look.dark || look.mono ? 0.18 : 0.6), .white.opacity(0)],
                           startPoint: .leading, endPoint: .trailing)
                .frame(width: 9 * u, height: size.height * 1.6)
                .rotationEffect(.degrees(22))
                .position(x: size.width * 0.16 + 4.5 * u, y: size.height / 2)
                .frame(width: size.width, height: size.height)
                .clipShape(shape)
            shape.fill(Color.white).opacity(held ? (look.dark || look.mono ? 0.1 : 0.35) : 0)
            shape.strokeBorder(look.mono ? Color.white.opacity(0.28) : item.tone.color.opacity(0.42), lineWidth: 1)
            // the ring grows out to the edge when it went
            shape.strokeBorder(look.mono ? Color.white.opacity(0.8) : item.tone.color.opacity(0.78), lineWidth: 1.6 * u)
                .scaleEffect(sent || look.still ? 1 : 0.9)
                .opacity(sent ? 1 : 0)
        }
    }

    private var fill: AnyShapeStyle {
        if look.mono { return AnyShapeStyle(Color.white.opacity(0.16)) }
        let w = size.width, h = size.height
        if let second = item.second {
            // CSS `linear-gradient(145deg, a 30%, b)`
            let turn = 145 * Double.pi / 180, x = CGFloat(sin(turn)), y = CGFloat(-cos(turn))
            let half = (w * abs(x) + h * abs(y)) / 2
            return AnyShapeStyle(LinearGradient(
                stops: [.init(color: item.tone.mixed(0.28, into: look.paper).color, location: 0.3),
                        .init(color: second.mixed(0.22, into: look.paper).color, location: 1)],
                startPoint: UnitPoint(x: 0.5 - x * half / w, y: 0.5 - y * half / h),
                endPoint: UnitPoint(x: 0.5 + x * half / w, y: 0.5 + y * half / h)))
        }
        // CSS `radial-gradient(circle at 50% 28%, a, b 75%)`
        let reach = (w * w / 4 + h * h * 0.72 * 0.72).squareRoot()
        return AnyShapeStyle(RadialGradient(
            colors: [item.tone.mixed(0.3, into: look.paper).color, item.tone.mixed(0.12, into: look.paper).color],
            center: UnitPoint(x: 0.5, y: 0.28), startRadius: 0, endRadius: reach * 0.75))
    }

    // MARK: how it went: a small tick on the picture, and two hearts that leave it for the corner

    private var marks: some View {
        ZStack {
            mark("badge-sent", shows: sent)
            mark("badge-again", shows: state == .failed)
            heart(width: 11, x: size.width - 11.5 * u, y: 10.1 * u, turn: 14, wait: 0)
            heart(width: 6.6, x: size.width - 7.8 * u, y: 20 * u, turn: -12, wait: 0.12)
        }
        .frame(width: size.width, height: size.height)
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }

    private func mark(_ name: String, shows: Bool) -> some View {
        WidgetPicture(name)
            .frame(width: 13 * u, height: 13 * u)
            .scaleEffect(shows || look.still ? 1 : 0.3)
            .opacity(shows ? 1 : 0)
            .position(x: size.width / 2 + 12 * u, y: 25.5 * u)
    }

    private func heart(width: CGFloat, x: CGFloat, y: CGFloat, turn: Double, wait: Double) -> some View {
        let out: Animation = .spring(duration: 0.9, bounce: 0.3).delay(wait), home: Animation = .easeOut(duration: 0.3)
        return WidgetPicture("heart")
            .frame(width: width * u, height: width * u * 0.924)
            .rotationEffect(.degrees(turn))
            .scaleEffect(sent ? 1 : 0.2)
            .opacity(sent && !look.still ? 1 : 0)
            .position(x: sent ? x : size.width / 2, y: sent ? y : 20 * u)
            .animation(sent ? out : home, value: sent)
    }
}
