import SwiftUI
import WidgetKit

// How "latest from them" looks. The thing itself stands on the shelf that runs from edge to edge: a drawing's page, a photo as a print, a note on
// the paper it was written on. Their bird stands beside it or sits on it (on the larger ones you're there too), and under the shelf are their
// picture and when it came. Something new hops onto the shelf. Every place and size: LatestPlaces.swift.

struct LatestView: View {
    @Environment(\.widgetFamily) private var family
    @Environment(\.widgetRenderingMode) private var mode
    @Environment(\.colorScheme) private var scheme
    @Environment(\.showsWidgetContainerBackground) private var showsBackground
    @Environment(\.accessibilityReduceMotion) private var still
    let entry: LatestEntry

    var body: some View {
        let look = WidgetLook(scheme: scheme, mode: mode, showsBackground: showsBackground, still: still)
        GeometryReader { proxy in
            LatestFace(entry: entry, family: family, size: proxy.size, look: look)
        }
        .environment(\.layoutDirection, .leftToRight)
        .containerBackground(for: .widget) { look.ground }
        .widgetURL(AppLink.url(nil, fallback: entry.link))
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: spoken))
    }

    private var spoken: String {
        let name = entry.name ?? "your partner"
        switch entry.shows {
        case .drawing: return "a drawing from \(name), \(entry.when)"
        case .photo, .somePhoto: return ["a photo from \(name)", entry.caption, entry.when].compactMap { $0 }.joined(separator: ", ")
        case .note: return ["a little note from \(name)", entry.note?.title, entry.note?.text, entry.when].compactMap { $0 }.joined(separator: ", ")
        case .cover: return entry.name.map { "something from \($0)" } ?? "something for you"
        case .empty: return "latest from them. their next drawing, note or photo goes here"
        case .resting: return "latest from them. one moment"
        case .notSetUp: return "latest from them. open ilov3u once"
        }
    }
}

struct LatestFace: View {
    let entry: LatestEntry
    let family: WidgetFamily
    let size: CGSize
    let look: WidgetLook

    private var paper: LatestPaper? { entry.shows == .note ? entry.note.map { LatestPaper.of($0) } : nil }

    private var thing: LatestPlaces.Thing {
        switch entry.shows {
        case .photo: return .photo(entry.wide)
        case .cover: return .envelope
        case .note: return paper.map { LatestPlaces.Thing.note($0) } ?? .sheet
        default: return .sheet
        }
    }

    var body: some View {
        let places = LatestPlaces(size, family, thing), u = places.u
        ZStack(alignment: .topLeading) {
            WidgetPicture("shelf", dark: look.dark)
                .frame(width: 364 * u, height: 24 * u)
                .position(x: size.width / 2, y: places.shelf + 12 * u)
            standing(places)
                .frame(width: places.at.width, height: places.at.height, alignment: .topLeading)
                .privacySensitive()
                .id(entry.id ?? "\(entry.shows)")
                .transition(look.still ? AnyTransition.opacity : AnyTransition.scale(scale: 0.7, anchor: .bottom).combined(with: .opacity))
                .position(x: places.at.midX, y: places.at.midY)
            if let you = places.you {
                WidgetBird(who: .you, foot: you, u: places.bird, dark: look.dark)
            }
            WidgetBird(who: .them, foot: places.them, u: places.bird, dark: look.dark)
            line(places)
        }
        .frame(width: size.width, height: size.height, alignment: .topLeading)
        .animation(look.move(.spring(duration: 0.6, bounce: 0.25)), value: entry.id)
    }

    // MARK: what stands on the shelf

    @ViewBuilder private func standing(_ places: LatestPlaces) -> some View {
        switch entry.shows {
        case .drawing: page(places) { painted(entry.picture) }
        case .photo: LatestPrint(entry: entry, places: places, look: look)
        case .note:
            if let note = entry.note, let paper {
                LatestNote(note: note, paper: paper, from: entry.name, places: places, look: look)
            }
        case .cover: LatestEnvelope(wide: places.at.width, look: look)
        case .somePhoto: page(places) { blank(places, "a photo from \(entry.name ?? "your love")", hasHeart: true) }
        case .empty: page(places) { blank(places, "their next drawing, note or photo goes here") }
        case .resting: page(places) { blank(places, "their latest is just coming") }
        case .notSetUp: page(places) { blank(places, "then their latest can stand here") }
        }
    }

    private func painted(_ picture: UIImage?) -> some View { LatestPicture(image: picture ?? UIImage()) }

    /// A sheet of paper with its edge.
    private func page<Content: View>(_ places: LatestPlaces, @ViewBuilder _ content: () -> Content) -> some View {
        content()
            .frame(width: places.at.width, height: places.at.height)
            .modifier(LatestSheet(u: places.u, tone: WidgetTone(0xfff8f3), look: look))
    }

    /// A sheet nobody has drawn on.
    private func blank(_ places: LatestPlaces, _ words: String, hasHeart: Bool = false) -> some View {
        let u = places.u
        return VStack(spacing: 5 * u) {
            if hasHeart { WidgetPicture("heart").frame(width: 28 * u, height: 28 * u * LatestFace.heart) }
            Text(verbatim: words)
                .font(SignalsWidgetFonts.font(.hand, size: family == .systemLarge ? 25 * u : 14.5 * u))
                .foregroundStyle(look.mono ? .white : WidgetTone(0x85606b).color)
                .multilineTextAlignment(.center)
                .minimumScaleFactor(0.7)
        }
        .padding(.horizontal, places.at.width * 0.09)
    }

    /// The heart's height for its width.
    private static let heart: CGFloat = {
        let size = WidgetPicture("heart").image.size
        return size.width > 0 ? size.height / size.width : 1
    }()

    // MARK: their picture and when

    private var words: String {
        switch entry.shows {
        case .cover: return entry.name.map { "something from \($0)" } ?? "something for you"
        case .empty: return entry.name.map { "waiting for \($0)" } ?? "waiting for them"
        case .resting: return "one moment"
        case .notSetUp: return "open ilov3u once"
        default: return family == .systemSmall ? entry.when : entry.name ?? "your love"
        }
    }

    @ViewBuilder private func line(_ places: LatestPlaces) -> some View {
        let u = places.u, isLarge = family == .systemLarge, hasWhen = !entry.when.isEmpty
        let letters: CGFloat = isLarge ? 14 : family == .systemSmall ? 11.5 : 12.5, font = SignalsWidgetFonts.font(.rounded, size: letters * u)
        let text = Text(verbatim: isLarge && hasWhen ? "\(words) · \(entry.when)" : words)
            .font(font).foregroundStyle(look.ink).lineLimit(1).minimumScaleFactor(0.7).contentTransition(.opacity)
        Group {
            if family == .systemMedium {
                VStack(spacing: 2.5 * u) {
                    face(30 * u).padding(.bottom, 3 * u)
                    text
                    if hasWhen {
                        Text(verbatim: entry.when)
                            .font(SignalsWidgetFonts.font(.rounded, size: 11.5 * u))
                            .foregroundStyle(look.mono ? .white : (look.dark ? WidgetTone(0xcfaab0) : WidgetTone(0x85606b)).color)
                            .lineLimit(1).minimumScaleFactor(0.7).contentTransition(.opacity)
                    }
                }
            } else {
                HStack(spacing: 5 * u) {
                    face(isLarge ? 24 * u : 15 * u)
                    text
                }
            }
        }
        .frame(width: places.lineWide)
        .position(places.line)
    }

    @ViewBuilder private func face(_ side: CGFloat) -> some View {
        if let image = entry.face {
            LatestPicture(image: image).frame(width: side, height: side).clipShape(Circle())
        }
    }
}

/// A picture that keeps its colours on a tinted Home Screen and fills its frame.
struct LatestPicture: View {
    let image: UIImage

    var body: some View {
        if #available(iOS 18.0, *) {
            Image(uiImage: image).resizable().widgetAccentedRenderingMode(.fullColor)
        } else {
            Image(uiImage: image).resizable()
        }
    }
}

/// A sheet's paper, edge and shadow.
struct LatestSheet: ViewModifier {
    let u: CGFloat
    let tone: WidgetTone
    let look: WidgetLook

    func body(content: Content) -> some View {
        let shape = RoundedRectangle(cornerRadius: 5 * u, style: .continuous)
        content
            .clipShape(shape)
            .background {
                if look.mono {
                    shape.fill(Color.white.opacity(0.2))
                } else {
                    shape.fill(tone.color).shadow(color: WidgetTone(0x46152a).color.opacity(0.2), radius: 2 * u, y: 2 * u)
                }
            }
            .overlay {
                shape.inset(by: -0.55 * u).stroke(look.mono ? Color.white.opacity(0.5) : WidgetTone(0xdcbcab).color, lineWidth: 1.1 * u)
            }
    }
}

/// A photo as a print: white all round, its words under it on the large one.
struct LatestPrint: View {
    let entry: LatestEntry
    let places: LatestPlaces
    let look: WidgetLook

    var body: some View {
        let u = places.u, window = places.window(hasCaption: entry.caption != nil)
        ZStack(alignment: .topLeading) {
            LatestPicture(image: entry.picture ?? UIImage())
                .frame(width: window.width, height: window.height)
                .clipShape(RoundedRectangle(cornerRadius: 2.5 * u, style: .continuous))
                .offset(x: window.minX, y: window.minY)
            if let caption = entry.caption {
                Text(verbatim: LatestHand.of("doodle").typed(caption).replacingOccurrences(of: "\n", with: " "))
                    .font(SignalsWidgetFonts.font(.hand, size: 19 * u))
                    .foregroundStyle(look.mono ? .white : WidgetTone(0x5b3440).color)
                    .lineLimit(1)
                    .minimumScaleFactor(0.8)
                    .frame(width: window.width - 8 * u, height: 27 * u)
                    .offset(x: window.minX + 4 * u, y: window.maxY + 3 * u)
            }
        }
        .frame(width: places.at.width, height: places.at.height, alignment: .topLeading)
        .modifier(LatestSheet(u: u, tone: WidgetTone(look.dark ? 0xf3e9e4 : 0xfffdfa), look: look))
    }
}

/// A little note on the paper it was written on, in its own hand, its words as large as they fit.
struct LatestNote: View {
    let note: LatestFromThem.Note
    let paper: LatestPaper
    let from: String?
    let places: LatestPlaces
    let look: WidgetLook

    private static let large: [CGFloat] = [38, 32, 27, 23, 19.5, 16.5], small: [CGFloat] = [21, 17.5, 15, 13, 11.5, 10.2]
    private var isLarge: Bool { places.family == .systemLarge }
    /// On a tinted Home Screen the words are white, so the paper is its night one.
    private var isNight: Bool { look.dark || look.mono }

    /// The room round the words. The small ones need every bit of the paper.
    private var pad: EdgeInsets {
        let high: CGFloat = isLarge ? 1 : paper.high < 260 ? 0.72 : 0.9, wide: CGFloat = isLarge ? 1 : 0.8
        let tall: CGFloat = places.k * high, across: CGFloat = places.k * wide
        return EdgeInsets(top: (paper.pad[0] + paper.over[0]) * tall, leading: paper.pad[3] * across,
                          bottom: (paper.pad[2] + paper.over[1]) * tall, trailing: paper.pad[1] * across)
    }

    var body: some View {
        let u = places.u, k = places.k, box = places.at.size, hand = LatestHand.of(note.font)
        let picture = paper.picture(tall: box.height / k, k: k, dark: isNight), side: HorizontalAlignment = paper.isCentred ? .center : .leading
        ZStack(alignment: .topLeading) {
            LatestPicture(image: picture)
                .frame(width: picture.size.width, height: picture.size.height)
                .offset(x: -LatestPaper.bleed.side * k, y: (paper.over[0] - LatestPaper.bleed.top) * k)
            VStack(alignment: side, spacing: 0) {
                if isLarge, let title = note.title {
                    Text(verbatim: hand.typed(title))
                        .font(hand.font(23 * u)).fontWeight(.heavy).lineLimit(1).minimumScaleFactor(0.7).frame(height: 32 * u)
                }
                words(hand, room: CGSize(width: box.width - pad.leading - pad.trailing, height: roomHigh))
                    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: paper.isCentred ? .center : .leading)
                if isLarge, let from {
                    Text(verbatim: "— \(hand.typed(from)) ♡")
                        .font(hand.font(17 * u)).lineLimit(1).minimumScaleFactor(0.7)
                        .frame(maxWidth: .infinity, alignment: paper.isCentred ? .center : .trailing)
                        .padding(.trailing, paper.corner * k)
                        .frame(height: 24 * u)
                }
            }
            .foregroundStyle(ink)
            .padding(pad)
            .frame(width: box.width, height: box.height)
        }
    }

    private var ink: Color { look.mono ? .white : (WidgetTone(text: paper.ink[isNight ? 1 : 0]) ?? WidgetTone(0x46152a)).color }

    private var roomHigh: CGFloat {
        var high = places.at.height - pad.top - pad.bottom
        if isLarge, note.title != nil { high -= 32 * places.u }
        if isLarge, from != nil { high -= 24 * places.u }
        return max(high, 1)
    }

    private func words(_ hand: LatestHand, room: CGSize) -> some View {
        let u = places.u, text = hand.typed(note.text)
        let fitted = hand.fit(text, room: room, sizes: (isLarge ? Self.large : Self.small).map { $0 * u })
        return Text(verbatim: text)
            .font(hand.font(fitted.size))
            .lineSpacing(hand.lead(fitted.size))
            .lineLimit(fitted.lines)
            .multilineTextAlignment(paper.isCentred ? .center : .leading)
    }
}

/// Something is there, and nothing more is said: the notification cards' own closed envelope.
struct LatestEnvelope: View {
    let wide: CGFloat
    let look: WidgetLook

    var body: some View {
        let k = wide / 180, ending = look.dark || look.mono ? "dark" : "light"
        ZStack(alignment: .topLeading) {
            LatestEnvelope.part("note-pocket-\(ending)").frame(width: 180 * k, height: 108 * k)
            LatestEnvelope.part("note-flap-\(ending)").frame(width: 180 * k, height: 66.6 * k)
            LatestEnvelope.part("sticker").frame(width: 40 * k, height: 38 * k).offset(x: 70 * k, y: 42.4 * k)
        }
        .frame(width: 180 * k, height: 108 * k, alignment: .topLeading)
    }

    private static func part(_ name: String) -> LatestPicture {
        LatestPicture(image: Bundle.main.path(forResource: "cd-\(name)", ofType: "png").flatMap { UIImage(contentsOfFile: $0) } ?? UIImage())
    }
}
