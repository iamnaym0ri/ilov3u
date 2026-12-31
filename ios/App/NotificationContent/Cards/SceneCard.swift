import SwiftUI

// The cards that open: a little note in its envelope, a letter under its seal (or under the day it opens on), the note jar, and the
// closed envelope of a locked notification. One of them is a scene (scenes.json), its pictures, and the words that lie in it.

struct SceneCard: View {
    let scene: CardScene
    /// Whose envelope it is: another one takes its place softly.
    let envelope: String
    let play: ScenePlay
    let fit: CardFit
    let heading: String, hint: String
    /// The line under it only says something; otherwise it's what a tap does.
    let isCalm: Bool
    /// The page is out.
    let isOpen: Bool
    let page: CardPlan?
    /// The jar's slip before this one: it goes back in.
    var before: CardPlan?
    /// The jar's new notes, on its tag.
    var count = 0
    /// The day a letter opens on.
    var day: Date?
    let pictures: [String: String]
    /// This person's heart on the page, and the line under the shelf that says whether it went.
    var heart: CardHeart?
    var said: String?
    var isSaidLoud = false
    /// The least it may be high (the tray of signals lies over it).
    var least: CGFloat = 0
    /// A tap anywhere on it.
    let press: () -> Void

    /// The play that is over: the card needs no more room for the page before.
    @State private var settled: ScenePlay? = nil

    private var m: ScenePage {
        var m = page?.page ?? ScenePage(page: scene.least, fold: scene.fold(scene.least), before: scene.least, perches: before?.page.perches ?? [])
        if let before { m.before = before.page.page }
        return m
    }

    var body: some View {
        let u = fit.u, grow = min(fit.grow, 1.2), high = CGFloat(scene.high(open: isOpen, m, moves: settled != play))
        ZStack(alignment: .topLeading) {
            ScenePlayer(scene: scene, page: m, play: play, wide: fit.wide, u: u, dark: fit.dark, pictures: pictures) { layer, size in
                switch layer.slot {
                case "page": if let page { CardPage(plan: page, heart: heart) }
                case "before": if let before { CardPage(plan: before) }
                case "title": line(heading, 16 * u * grow, CardTone.ink(fit.dark).color)
                case "hint": line(hint, 13.5 * u * grow, (isCalm ? CardTone.soft(fit.dark) : CardTone.press(fit.dark)).color)
                case "count": if count > 0 { tag(u) }
                case "day": if let day { date(day, u) }
                default: EmptyView()
                }
            }
            .id(envelope)
            .transition(.opacity)
        }
        .animation(.easeOut(duration: 0.25), value: envelope)
        .frame(width: fit.wide, height: max(high + (heart == nil ? 0 : CardFit.said), least) * u, alignment: .topLeading)
        .overlay(alignment: .topLeading) {
            ZStack {
                if let said {
                    line(said, 13.5 * u * grow, (isSaidLoud ? CardTone.press(fit.dark) : CardTone.soft(fit.dark)).color)
                        .contentTransition(.opacity)
                        .transition(.opacity)
                }
            }
            .frame(width: fit.wide, height: 20 * u)
            .animation(.easeOut(duration: 0.2), value: said)
            .offset(y: (high - 3) * u)
        }
        .clipped()
        .contentShape(Rectangle())
        .onTapGesture(perform: press)
        .task(id: play) {
            guard let ends = play.ends else { return }
            try? await Task.sleep(for: .seconds(max(0, ends.timeIntervalSinceNow) + 0.1))
            if !Task.isCancelled { settled = play }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: isOpen ? (page ?? before)?.words.spoken ?? heading : heading))
        .accessibilityValue(Text(verbatim: said ?? ""))
        .accessibilityHint(Text(verbatim: isOpen ? "" : hint))
        .accessibilityAddTraits((isOpen ? page?.isCut == true : !isCalm) ? .isButton : [])
        .accessibilityAction(.default, press)
    }

    private func line(_ words: String, _ size: CGFloat, _ colour: Color) -> some View {
        Text(verbatim: words)
            .font(Font(CardFonts.rounded(size, .bold)))
            .foregroundStyle(colour)
            .lineLimit(1)
            .minimumScaleFactor(0.65)
            .frame(maxWidth: .infinity)
    }

    private func tag(_ u: CGFloat) -> some View {
        VStack(spacing: -1 * u) {
            Text(verbatim: count > 99 ? "99" : "\(count)").font(Font(CardFonts.rounded(14 * u, .bold)))
            Text(verbatim: "new").font(Font(CardFonts.rounded(8 * u, .bold)))
        }
        .foregroundStyle(CardTone(0x8f1c36).color)
    }

    private func date(_ day: Date, _ u: CGFloat) -> some View {
        VStack(spacing: -1 * u) {
            Text(verbatim: Self.words(day, "MMM").uppercased()).font(Font(CardFonts.rounded(8.5 * u, .heavy))).kerning(0.5 * u)
            Text(verbatim: Self.words(day, "d")).font(Font(CardFonts.rounded(17 * u, .heavy)))
        }
        .foregroundStyle(CardTone(0x7a4a12).color)
    }

    /// (The app's own words are English, whatever the phone speaks.)
    static func words(_ day: Date, _ format: String) -> String {
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.dateFormat = format
        return formatter.string(from: day)
    }

    /// "it opens on 14 february", or today's hour.
    static func opens(_ day: Date) -> String {
        if Calendar.current.isDateInToday(day) { return "it opens today at \(day.formatted(date: .omitted, time: .shortened).lowercased())" }
        let year = Calendar.current.isDate(day, equalTo: Date(), toGranularity: .year) ? "" : " yyyy"
        return "it opens on \(words(day, "d MMMM\(year)").lowercased())"
    }
}
