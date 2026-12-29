import AppIntents
import SwiftUI
import WidgetKit

// How the note jar looks: the app's own jar on a shelf that runs from edge to edge, the two birds, a paper tag tied round its neck
// with the number of new notes, and the note that came out, standing on the shelf. The numbers are the page's
// (src/world/me/widgets/widgetSizes.js jarPlaces), measured on a widget 158 high.
//
// A pull is one moment: the lid goes up and a letter looks out; then the lid closes, the paper grows out of the jar onto the shelf
// and their bird hops on it. Every part is always there and only changes how much one sees of it and where it is, so the
// system moves from one entry to the next and never fades the whole widget.

struct NoteJarView: View {
    @Environment(\.widgetFamily) private var family
    @Environment(\.widgetRenderingMode) private var mode
    @Environment(\.colorScheme) private var scheme
    @Environment(\.showsWidgetContainerBackground) private var showsBackground
    @Environment(\.accessibilityReduceMotion) private var still
    let entry: NoteJarEntry

    var body: some View {
        let look = WidgetLook(scheme: scheme, mode: mode, showsBackground: showsBackground, still: still)
        GeometryReader { proxy in
            NoteJarFace(entry: entry, medium: family == .systemMedium, size: proxy.size, look: look)
        }
        .environment(\.layoutDirection, .leftToRight)
        .containerBackground(for: .widget) { look.ground }
        // A press anywhere but on the jar: the app, with the note that's on show (an app that doesn't know `item` here shows the jar).
        .widgetURL(AppLink.url(nil, fallback: "/world/mail?jar=1" + (entry.isOut ? entry.note.map { "&item=\($0.id)" } ?? "" : "")))
    }
}

struct NoteJarFace: View {
    let entry: NoteJarEntry
    let medium: Bool
    let size: CGSize
    let look: WidgetLook

    private var u: CGFloat { size.height / 158 }
    private var shelf: CGFloat { 113 * u }

    private var paper: CGRect {
        medium ? CGRect(x: 124 * u, y: 23 * u, width: size.width - 138 * u, height: 93 * u)
            : CGRect(x: 10 * u, y: 25 * u, width: size.width - 20 * u, height: 93 * u)
    }

    private var isOut: Bool { medium || entry.isOut }

    /// Their bird: on the paper, or on the shelf beside the jar.
    private var perch: CGPoint {
        if medium { return CGPoint(x: size.width - 34 * u, y: 24 * u) }
        return isOut ? CGPoint(x: size.width - 32 * u, y: 26 * u) : CGPoint(x: size.width - 20 * u, y: shelf + 2 * u)
    }

    var body: some View {
        ZStack(alignment: .bottomLeading) {
            WidgetPicture("shelf", dark: look.dark)
                .frame(width: 364 * u, height: 24 * u)
                .position(x: size.width / 2, y: shelf + 12 * u)
                .accessibilityHidden(true)
            press
            sheet
            WidgetBird(who: .them, foot: perch, u: u, dark: look.dark)
                .allowsHitTesting(false)
                .animation(look.still ? nil : Animation.spring(duration: 0.8, bounce: 0.2), value: isOut)
        }
        .frame(width: size.width, height: size.height, alignment: .bottomLeading)
    }

    // MARK: the press

    /// Where a press pulls: the jar's half of the medium one; the small one as a whole, or, while a note stands in front of the jar, the
    /// line under the shelf (the note itself opens the app). It always reaches down to the widget's lower left corner, where what's
    /// drawn in it is held, so nothing shifts when it changes.
    private var place: CGSize {
        if medium { return CGSize(width: 122 * u, height: size.height) }
        return CGSize(width: size.width, height: entry.isOut ? 38 * u : size.height)
    }

    /// A Toggle and not a Button: the system has drawn its "on" side beforehand, so the lid goes up the moment it's pressed. With
    /// nothing to pull it's only a picture, and a press opens the app.
    @ViewBuilder private var press: some View {
        if entry.canPull {
            Toggle(isOn: false, intent: NoteJarPullIntent(ticket: entry.ticket)) { Text(verbatim: "pull a note") }
                .toggleStyle(NoteJarPressStyle(place: place, content: scene))
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(Text(verbatim: spoken))
                .accessibilityAddTraits(.isButton)
                .accessibilityRemoveTraits(.isToggle)
        } else {
            scene(false)
                .frame(width: place.width, height: place.height, alignment: .bottomLeading)
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(Text(verbatim: spoken))
        }
    }

    /// Your bird, the jar and the line under the shelf.
    private func scene(_ pulling: Bool) -> some View {
        let middle = medium ? 73 * u : size.width / 2, hidden = entry.isOut && !medium
        return ZStack {
            WidgetBird(who: .you, foot: CGPoint(x: (medium ? 17 : 20) * u, y: shelf + 2 * u), u: u, dark: look.dark)
                .opacity(hidden ? 0 : 1)
            // on a tinted Home Screen the paper is see-through: the note stands there alone
            jar(x: middle, pulling: pulling)
                .opacity(hidden && look.mono ? 0 : 1)
            line(pulling, width: medium ? 98 * u : size.width - 24 * u)
                .position(x: middle, y: 145 * u)
        }
        .frame(width: size.width, height: size.height)
        .animation(.easeOut(duration: 0.3), value: hidden)
    }

    private var spoken: String {
        let new = entry.state == .ready && entry.fresh > 0 ? ", \(entry.fresh) new" : ""
        return "note jar\(new). \(words(false))"
    }

    // MARK: the words under the shelf

    private func words(_ pulling: Bool) -> String {
        if pulling { return "here it comes" }
        switch entry.state {
        case .ready:
            if look.mono && entry.fresh > 0 { return "\(entry.fresh) new, pull one" }
            return entry.isOut && !medium ? "another one" : "pull a note"
        case .stuck: return "it got stuck, tap again"
        case .allOut: return "that’s all for now"
        case .empty: return "waiting for new notes"
        case .locked: return "something in the jar"
        case .resting: return "your note jar"
        case .notSetUp: return "open ilov3u once"
        }
    }

    private func line(_ pulling: Bool, width: CGFloat) -> some View {
        Text(verbatim: words(pulling))
            .font(SignalsWidgetFonts.font(.rounded, size: 11.5 * u))
            .foregroundStyle(entry.state == .ready || entry.state == .stuck ? look.press : look.ink)
            .lineLimit(1)
            .minimumScaleFactor(0.7)
            .contentTransition(.opacity)
            .frame(width: width, height: 16 * u)
            .animation(.easeInOut(duration: 0.3), value: words(pulling))
    }

    // MARK: the jar

    private var filled: String {
        switch entry.total {
        case ..<1: return "empty"
        case 1..<5: return "some"
        case 5..<9: return "more"
        default: return "full"
        }
    }

    /// The app's jar standing on the shelf. While it's being pulled from, its lid rests on one side of the rim and a letter looks out.
    private func jar(x: CGFloat, pulling: Bool) -> some View {
        let high = 105 * u, k = high / 174, wide = 132 * k
        let awake = entry.fresh > 0 || pulling, lifted = pulling && !look.still
        return ZStack(alignment: .topLeading) {
            WidgetPicture("slip")
                .frame(width: 46 * k, height: 34 * k)
                .offset(x: 62 * k, y: (lifted ? 14 : 44) * k)
                .opacity(lifted ? 1 : 0)
            WidgetPicture("jar-\(filled)\(entry.fresh > 0 && entry.total > 0 ? "-new" : "")", dark: look.dark)
                .frame(width: wide, height: 131 * k)
                .offset(y: 43 * k)
            ZStack {
                WidgetPicture("lid-asleep", dark: look.dark).opacity(awake ? 0 : 1)
                WidgetPicture("lid-awake", dark: look.dark).opacity(awake ? 1 : 0)
            }
            .frame(width: wide, height: 56 * k)
            .rotationEffect(.degrees(lifted ? -22 : 0), anchor: UnitPoint(x: 22 / 132, y: 47 / 56))
            tag(k).opacity(entry.fresh > 0 && !pulling && !look.mono ? 1 : 0)
        }
        .frame(width: wide, height: high, alignment: .topLeading)
        .animation(look.move(.spring(duration: 0.45, bounce: 0.35)), value: pulling)
        .position(x: x, y: shelf + 2.5 * u - high * 165 / 174 + high / 2)
        .accessibilityHidden(true)
    }

    /// The paper tag round its neck: how many are new.
    private func tag(_ k: CGFloat) -> some View {
        ZStack(alignment: .topLeading) {
            WidgetPicture("tag", dark: look.dark).frame(width: 116 * k, height: 82 * k).offset(x: 16 * k, y: 51 * k)
            VStack(spacing: 0) {
                Text(verbatim: "\(min(max(entry.fresh, 1), 99))").font(SignalsWidgetFonts.font(.rounded, size: 13 * u)).frame(height: 13 * u)
                Text(verbatim: "new").font(SignalsWidgetFonts.font(.rounded, size: 7.5 * u)).frame(height: 7.5 * u)
            }
            .foregroundStyle(WidgetTone(0x8f1c36).color)
            .frame(width: 44 * k, height: 38 * k)
            .rotationEffect(.degrees(-7))
            .offset(x: 82 * k, y: 88 * k)
        }
    }

    // MARK: the note

    private var blank: String {
        switch entry.state {
        case .empty: return "when they write you one, it waits in the jar"
        case .locked: return "notifications are locked, so its words stay in the app"
        case .notSetUp: return "then your notes can come out here"
        default: return "the next one you pull stays here for you"
        }
    }

    /// The paper: it grows out of the jar's mouth and stands on the shelf; when its time is over it goes back in.
    private var sheet: some View {
        NoteJarPaper(note: entry.note, blank: medium ? blank : "", size: paper.size, u: u, medium: medium, look: look)
            .opacity(isOut ? 1 : 0)
            // solid as soon as it looks out, and until it is nearly back in
            .animation(isOut ? Animation.easeOut(duration: 0.12) : Animation.easeIn(duration: 0.25).delay(0.2), value: isOut)
            .scaleEffect(isOut || look.still ? 1 : 0.3, anchor: .top)
            .offset(y: isOut || look.still ? 0 : 12 * u)
            .position(x: paper.midX, y: paper.midY)
            .frame(width: size.width, height: size.height)
            .animation(look.move(.spring(duration: 0.7, bounce: 0.22)), value: isOut)
            .animation(.easeInOut(duration: 0.4), value: entry.note)
            .allowsHitTesting(false)
            .accessibilityHidden(!isOut)
    }
}

struct NoteJarPressStyle<Content: View>: ToggleStyle {
    let place: CGSize
    let content: (Bool) -> Content

    func makeBody(configuration: Configuration) -> some View {
        content(configuration.isOn)
            .frame(width: place.width, height: place.height, alignment: .bottomLeading)
            .contentShape(Rectangle())
    }
}

struct NoteJarPaper: View {
    let note: NoteJarNote?
    let blank: String
    let size: CGSize
    let u: CGFloat
    let medium: Bool
    let look: WidgetLook

    private var tones: (paper: WidgetTone, edge: WidgetTone) { note.map { NoteJarPapers.of($0.id) } ?? NoteJarPapers.cream }
    private var ink: Color { look.mono ? .white : WidgetTone(0x46152a).color }

    var body: some View {
        ZStack {
            ground
            Text(verbatim: blank)
                .font(SignalsWidgetFonts.font(.hand, size: 15 * u))
                .foregroundStyle(look.mono ? .white : WidgetTone(0x85606b).color)
                .multilineTextAlignment(.center)
                .minimumScaleFactor(0.7)
                .padding(.horizontal, size.width * 0.1)
                .opacity(note == nil ? 1 : 0)
                .accessibilityHidden(note != nil)
            words
                .padding(.horizontal, 11 * u)
                .padding(.top, 6 * u)
                .padding(.bottom, 4 * u)
                .opacity(note == nil ? 0 : 1)
                .accessibilityHidden(note == nil)
        }
        .frame(width: size.width, height: size.height)
    }

    private var ground: some View {
        let shape = RoundedRectangle(cornerRadius: 7 * u, style: .continuous)
        return ZStack {
            if look.mono {
                shape.fill(Color.white.opacity(0.2))
                shape.strokeBorder(Color.white.opacity(0.4), lineWidth: 1.2)
            } else {
                shape.fill(tones.paper.color).shadow(color: WidgetTone(0x46152a).color.opacity(0.16), radius: 3 * u, y: 2 * u)
                // folded once: the lower half lies a shade deeper
                VStack(spacing: 0) {
                    Color.clear
                    tones.edge.mixed(0.09, into: tones.paper).color
                }
                .clipShape(shape)
                shape.strokeBorder(tones.edge.color, lineWidth: 1.2)
            }
        }
    }

    // MARK: its words: as large as they fit, and a long one ends softly

    /// The size of the hand and whether the note goes on: the largest of three at which all of it fits the paper (69 points of it, above
    /// the name).
    private func fit(_ text: String) -> (size: CGFloat, isCut: Bool) {
        let hands: [CGFloat] = medium ? [24, 17.5, 13] : [20, 16, 13]
        let room = CGSize(width: (size.width - 22 * u) * 0.98, height: .greatestFiniteMagnitude)
        for hand in hands {
            let font = SignalsWidgetFonts.measure(.hand, size: hand * u)
            let box = (text as NSString).boundingRect(with: room, options: [.usesLineFragmentOrigin, .usesFontLeading], attributes: [.font: font], context: nil)
            if box.height <= 69 * u { return (hand, false) }
        }
        return (hands[2], true)
    }

    private var words: some View {
        let text = Self.typed(note?.text ?? ""), from = Self.typed(note?.from ?? ""), hand = fit(text)
        return VStack(alignment: .leading, spacing: 0) {
            Text(verbatim: text)
                .font(SignalsWidgetFonts.font(.hand, size: hand.size * u))
                .foregroundStyle(ink)
                .contentTransition(.opacity)
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
            HStack(alignment: .firstTextBaseline, spacing: 8 * u) {
                Text(verbatim: "read on")
                    .font(SignalsWidgetFonts.font(.rounded, size: 10 * u))
                    .foregroundStyle(look.mono ? .white : WidgetTone(0xa81b39).color)
                    .fixedSize()
                    .opacity(hand.isCut ? 1 : 0)
                Spacer(minLength: 0)
                Text(verbatim: "— \(from)")
                    .font(SignalsWidgetFonts.font(.hand, size: 13 * u))
                    .foregroundStyle(ink.opacity(0.8))
                    .lineLimit(1)
                    .contentTransition(.opacity)
            }
            .frame(height: 14 * u)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: "\(note?.text ?? ""), from \(note?.from ?? "")"))
        .accessibilityHint(Text(verbatim: "opens ilov3u"))
        .privacySensitive()
    }

    /// Gaegu has no "…", and its ’ is nearly a letter wide. Only as much as could ever show.
    private static func typed(_ text: String) -> String {
        String(text.prefix(400)).replacingOccurrences(of: "’", with: "'").replacingOccurrences(of: "…", with: "...")
            .trimmingCharacters(in: .whitespacesAndNewlines)
    }
}

/// The paper a jar note has in the app (src/world/mail/Papers.jsx jarPaperOf and jar.css `[data-jar]`: its --j2 and --jl).
enum NoteJarPapers {
    typealias Tones = (paper: WidgetTone, edge: WidgetTone)

    static let cream: Tones = (WidgetTone(0xfff8ec), WidgetTone(0xcba679))
    private static let all: [Tones] = [
        (WidgetTone(0xf3f6fb), WidgetTone(0xa9b6c9)), // white
        (WidgetTone(0xfff5cf), WidgetTone(0xcda44b)), // butter
        (WidgetTone(0xf2ebff), WidgetTone(0xa287d6)), // lilac
        (WidgetTone(0xe7f1fd), WidgetTone(0x7f9fca)), // sky
        cream,
        (WidgetTone(0xe9f6e3), WidgetTone(0x86ab79)), // mint
        (WidgetTone(0xf6e4d0), WidgetTone(0xb0875f)), // kraft
        (WidgetTone(0xfde6e6), WidgetTone(0xd18089)), // rose
    ]

    static func of(_ id: String) -> Tones {
        var h: UInt32 = 7
        for unit in id.utf16 { h = h &* 31 &+ UInt32(unit) }
        return all[Int(h % 8)]
    }
}
