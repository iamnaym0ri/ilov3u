import SwiftUI
import UIKit

// Plays the cards' motion. What moves, where and when is data (scenes.json; envelopes.json: a note and a letter in the envelope of each paper);
// this file only reads it and puts the pictures (Pictures/cd-*.png, Envelopes/cd-env-*.webp) and the words in their places. The web app's lab plays the same file with the same maths, in the same order and under
// the same names (lab/cards-player.js), so what was tuned there is what the phone shows. To change a motion, change scenes.json.

/// A number of the file: plain, or [a, b, c, d] for a + b * the page's height + c * its fold + d * the page before it.
struct SceneNumber {
    private let parts: [Double]
    init(_ any: Any?) { parts = any as? [Double] ?? [any as? Double ?? 0] }
    func at(_ m: ScenePage) -> Double { zip(parts, [1, m.page, m.fold, m.before]).reduce(0) { $0 + $1.0 * $1.1 } }
}

/// What the scene has to know about its page: its height (and the one before it), how flat it is folded, and where the birds sit on it.
struct ScenePage: Equatable {
    var page = 0.0, fold = 1.0, before = 0.0
    var perches: [CGPoint] = []
    /// The act a signal's picture comes in with ("beat", "hug", …).
    var act: String?
}

/// Where a value is at which second, and the way there: [[second, value, way], …], or one value that stays.
struct SceneTrack {
    private let keys: [(second: Double, value: SceneNumber, way: [Double]?)]

    init?(_ any: Any?, _ ways: [String: [Double]]) {
        guard let any else { return nil }
        if let list = any as? [[Any]] {
            keys = list.map { ($0[0] as? Double ?? 0, SceneNumber($0[1]), $0.count > 2 ? ways[$0[2] as? String ?? ""] : nil) }
        } else {
            keys = [(0, SceneNumber(any), nil)]
        }
    }

    func at(_ t: Double, _ m: ScenePage) -> Double {
        guard let first = keys.first, let last = keys.last else { return 0 }
        if t <= first.second { return first.value.at(m) }
        for (a, b) in zip(keys, keys.dropFirst()) where t < b.second {
            let from = a.value.at(m)
            guard let way = b.way else { return from }
            return from + (b.value.at(m) - from) * Self.ease(way, (t - a.second) / (b.second - a.second))
        }
        return last.value.at(m)
    }

    /// How far along a cubic-bezier way is at x (0 to 1).
    static func ease(_ way: [Double], _ x: Double) -> Double {
        if x <= 0 { return 0 }
        if x >= 1 { return 1 }
        func at(_ a: Double, _ b: Double, _ s: Double) -> Double { 3 * a * s * (1 - s) * (1 - s) + 3 * b * s * s * (1 - s) + s * s * s }
        var low = 0.0, high = 1.0, s = x
        for _ in 0..<24 {
            if at(way[0], way[2], s) < x { low = s } else { high = s }
            s = (low + high) / 2
        }
        return at(way[1], way[3], s)
    }
}

/// One picture, one place for words, or a group that others move with (`inside`).
final class SceneLayer: Identifiable {
    let id: String, pic: String?, slot: String?, inside: String?, on: String?, perch: Int, isWide: Bool, cut: [CGPoint]
    fileprivate let acts: Bool, box: [SceneNumber], pivot: [SceneNumber]?, foot: [SceneNumber]?, tracks: [String: SceneTrack]

    fileprivate init(_ raw: [String: Any], _ ways: [String: [Double]]) {
        func numbers(_ key: String) -> [SceneNumber]? { (raw[key] as? [Any])?.map { SceneNumber($0) } }
        id = raw["id"] as? String ?? ""
        pic = raw["pic"] as? String
        slot = raw["slot"] as? String
        inside = raw["in"] as? String
        on = raw["on"] as? String
        perch = raw["perch"] as? Int ?? 0
        isWide = raw["wide"] as? Bool ?? false
        acts = raw["act"] as? Bool ?? false
        cut = (raw["cut"] as? [[Double]] ?? []).map { CGPoint(x: $0[0], y: $0[1]) }
        box = numbers("box") ?? []
        pivot = numbers("pivot")
        foot = numbers("foot")
        tracks = CardScene.tracks(raw, ways)
    }
}

/// Where a layer is at one moment.
struct SceneSpot: Identifiable {
    let layer: SceneLayer, box: CGRect, at: CGAffineTransform, opacity: Double, z: Double
    var id: String { layer.id }
}

final class CardScene {
    /// Something that goes round and round: the one small thing alive at rest, or what moves while the words are on their way.
    struct Loop { let layer: String, every: Double, rotate: SceneTrack }

    let layers: [SceneLayer], done: Double, sent: ClosedRange<Double>, least: Double, page: [Double], alive: Loop?, wait: Loop?
    private let shut: Double, open: SceneNumber, folds: [Double], acts: [String: [String: SceneTrack]]

    private init(_ raw: [String: Any], _ ways: [String: [Double]], _ acts: [String: [String: SceneTrack]]) {
        func loop(_ key: String) -> Loop? {
            guard let one = raw[key] as? [String: Any], let rotate = SceneTrack(one["rotate"], ways) else { return nil }
            return Loop(layer: one["layer"] as? String ?? "", every: one["every"] as? Double ?? 1, rotate: rotate)
        }
        layers = (raw["layers"] as? [[String: Any]] ?? []).map { SceneLayer($0, ways) }
        done = raw["done"] as? Double ?? 0
        let last = raw["sent"] as? [Double] ?? [done, done]
        sent = last[0]...max(last[0], last[1])
        least = raw["least"] as? Double ?? 0
        page = raw["page"] as? [Double] ?? [0, 0, 0]
        shut = raw["shut"] as? Double ?? 200
        open = SceneNumber(raw["open"])
        folds = raw["fold"] as? [Double] ?? [1, 0]
        alive = loop("alive")
        wait = loop("wait")
        self.acts = acts
    }

    fileprivate static func tracks(_ raw: [String: Any], _ ways: [String: [Double]]) -> [String: SceneTrack] {
        ["x", "y", "rotate", "scale", "scaleX", "scaleY", "opacity", "sits", "hop", "z"].reduce(into: [:]) { $0[$1] = SceneTrack(raw[$1], ways) }
    }

    /// Everything in scenes.json, read once.
    static let all: [String: CardScene] = {
        guard let raw = CardFiles.json("scenes"), let scenes = raw["scenes"] as? [String: [String: Any]] else { return [:] }
        let ways = raw["ways"] as? [String: [Double]] ?? [:]
        let acts = (raw["acts"] as? [String: [String: Any]] ?? [:]).mapValues { tracks($0, ways) }
        return scenes.mapValues { CardScene($0, ways, acts) }
    }()

    /// The same for each paper, in its own envelope (envelopes.json, "note-cat"): read once, but only what's shown is built.
    private static let dressed: (ways: [String: [Double]], scenes: [String: [String: Any]]) = {
        let raw = CardFiles.json("envelopes") ?? [:]
        return (raw["ways"] as? [String: [Double]] ?? [:], raw["scenes"] as? [String: [String: Any]] ?? [:])
    }()
    private static let built = NSCache<NSString, CardScene>()
    static var papers: [String] { dressed.scenes.keys.sorted() }

    /// A scene, in the envelope of `paper` if there is one.
    static func named(_ name: String, paper: String = "") -> CardScene {
        let key = "\(name)-\(paper)"
        if let scene = built.object(forKey: key as NSString) { return scene }
        guard !paper.isEmpty, let raw = dressed.scenes[key] else { return all[name] ?? CardScene([:], [:], [:]) }
        let scene = CardScene(raw, dressed.ways, [:])
        built.setObject(scene, forKey: key as NSString)
        return scene
    }

    /// How flat a page this high is folded while it's small.
    func fold(_ page: Double) -> Double { folds[1] == 0 ? folds[0] : min(folds[0], folds[1] / max(page, 1)) }

    /// The card's height: shut, or open. While it moves it has room for the page before, too.
    func high(open isOpen: Bool, _ m: ScenePage, moves: Bool) -> Double {
        guard isOpen else { return shut }
        var room = m
        if moves { room.page = max(m.page, m.before) }
        return open.at(room)
    }

    func box(_ id: String) -> CGRect {
        guard let box = layers.first(where: { $0.id == id })?.box.map({ $0.at(ScenePage()) }), box.count == 4 else { return .zero }
        return CGRect(x: box[0], y: box[1], width: box[2], height: box[3])
    }

    /// Every layer at the second `t`. `beat`: seconds since it rests; `waited`: seconds since a press that waits for its words.
    func frame(_ t: Double, _ m: ScenePage, beat: Double?, waited: Double?) -> [SceneSpot] {
        var spots: [String: SceneSpot] = [:], out: [SceneSpot] = []
        func more(_ loop: Loop?, _ layer: SceneLayer, _ at: Double?) -> Double {
            guard let loop, let at, loop.layer == layer.id else { return 0 }
            return loop.rotate.at(at.truncatingRemainder(dividingBy: loop.every), m)
        }
        for layer in layers {
            let tracks = layer.acts ? acts[m.act ?? ""] ?? [:] : layer.tracks
            func get(_ key: String, _ rest: Double) -> Double { tracks[key]?.at(t, m) ?? rest }
            let up = layer.inside.flatMap { spots[$0] }, group = up?.at ?? .identity
            let b = layer.box.map { $0.at(m) }, box = b.count == 4 ? CGRect(x: b[0], y: b[1], width: b[2], height: b[3]) : .zero
            let p = (layer.foot ?? layer.pivot)?.map { $0.at(m) } ?? [Double(box.midX), Double(box.midY)]
            let turn = (get("rotate", 0) + more(alive, layer, beat) + more(wait, layer, waited)) * .pi / 180, both = get("scale", 1)
            // first to its pivot, then as large as it is, then turned (CGAffineTransform reads from left to right)
            let own = CGAffineTransform(translationX: -p[0], y: -p[1])
                .concatenating(CGAffineTransform(scaleX: max(both * get("scaleX", 1), 0.001), y: max(both * get("scaleY", 1), 0.001)))
                .concatenating(CGAffineTransform(rotationAngle: turn))
            let at: CGAffineTransform
            if layer.foot != nil {
                // it stands: its feet are carried by what it stands on, itself it stays upright and as large as it is
                var feet = CGPoint(x: p[0] + get("x", 0), y: p[1] + get("y", 0)).applying(group)
                let sits = get("sits", 0)
                if sits > 0, let under = layer.on.flatMap({ spots[$0] }), m.perches.indices.contains(layer.perch) {
                    let seat = m.perches[layer.perch], there = CGPoint(x: under.box.minX + seat.x, y: under.box.minY + seat.y).applying(under.at)
                    feet = CGPoint(x: feet.x + (there.x - feet.x) * sits, y: feet.y + (there.y - feet.y) * sits)
                }
                at = own.concatenating(CGAffineTransform(translationX: feet.x, y: feet.y + get("hop", 0)))
            } else {
                at = own.concatenating(CGAffineTransform(translationX: p[0] + get("x", 0), y: p[1] + get("y", 0))).concatenating(group)
            }
            let opacity = (layer.foot == nil ? up?.opacity ?? 1 : 1) * get("opacity", 1)
            let spot = SceneSpot(layer: layer, box: box, at: at, opacity: opacity, z: (layer.tracks["z"]?.at(t, m) ?? 0).rounded())
            spots[layer.id] = spot
            if layer.pic != nil || layer.slot != nil { out.append(spot) }
        }
        return out
    }
}

/// What the player plays: from one second of the scene to another, since `start`; without a start it rests at `from`.
struct ScenePlay: Equatable {
    var start: Date?
    var from = 0.0, to = 0.0
    /// A press waits for its words since then: something small moves until they're here (and its round is over).
    var waits: Date?

    var ends: Date? { start?.addingTimeInterval(to - from) }
}

/// A scene, playing. `slot` draws the words and whatever else isn't a picture; `pictures`: which picture stands for a name of the file
/// ("jar": "jar-some-new"), "" for none. Afterwards it stands still, but for one bird that looks round twice.
struct ScenePlayer<Slot: View>: View {
    let scene: CardScene
    let page: ScenePage
    let play: ScenePlay
    /// The card's width, and how large one point of the scene is on it.
    let wide: CGFloat, u: CGFloat
    let dark: Bool
    var pictures: [String: String] = [:]
    @ViewBuilder let slot: (SceneLayer, CGSize) -> Slot

    @Environment(\.accessibilityReduceMotion) private var still
    /// The one that is over: nothing is drawn again until the next.
    @State private var over: ScenePlay? = nil

    private var rests: Bool { still || over == play || (play.start == nil && play.waits == nil) }

    var body: some View {
        TimelineView(.animation(minimumInterval: nil, paused: rests)) { line in
            let now = moment(line.date)
            ZStack(alignment: .topLeading) {
                ForEach(scene.frame(now.t, page, beat: now.beat, waited: now.waited)) { spot in
                    let size = CGSize(width: spot.box.width * u, height: spot.box.height * u)
                    layer(spot.layer, size)
                        .frame(width: size.width, height: size.height)
                        .transformEffect(place(spot))
                        .opacity(spot.opacity)
                        .zIndex(spot.z)
                }
            }
            .frame(width: wide, height: 1, alignment: .topLeading)
        }
        .environment(\.layoutDirection, .leftToRight)
        .task(id: play) {
            let looks = play.to == scene.done ? scene.alive.map { $0.every * 2 } ?? 0 : 0
            guard let ends = play.ends else { return }
            try? await Task.sleep(for: .seconds(max(0, ends.timeIntervalSinceNow) + looks + 0.05))
            if !Task.isCancelled { over = play }
        }
    }

    private func moment(_ date: Date) -> (t: Double, beat: Double?, waited: Double?) {
        if rests { return (play.start == nil ? play.from : play.to, nil, nil) }
        var waited: Double?
        if let waits = play.waits, let round = scene.wait?.every {
            let since = max(0, date.timeIntervalSince(waits))
            // the round it's in ends softly while the scene already begins
            if play.start.map({ since < ($0.timeIntervalSince(waits) / round).rounded(.up) * round }) ?? true { waited = since }
        }
        guard let start = play.start else { return (play.from, nil, waited) }
        let t = play.from + max(0, date.timeIntervalSince(start))
        return (min(t, play.to), t > play.to && play.to == scene.done ? t - play.to : nil, waited)
    }

    /// Laid out as large as it is on the card, so words stay sharp; only the scene's own movement is a transform.
    private func place(_ spot: SceneSpot) -> CGAffineTransform {
        CGAffineTransform(scaleX: 1 / u, y: 1 / u)
            .concatenating(CGAffineTransform(translationX: spot.box.minX, y: spot.box.minY))
            .concatenating(spot.at)
            .concatenating(CGAffineTransform(scaleX: u, y: u))
            .concatenating(CGAffineTransform(translationX: (wide - 364 * u) / 2, y: 0))
    }

    @ViewBuilder private func layer(_ layer: SceneLayer, _ size: CGSize) -> some View {
        if let pic = layer.pic {
            let name = pictures[pic] ?? pic
            if layer.isWide {
                // the shelf runs from edge to edge: on an iPad there's one more on either side
                HStack(spacing: -0.5) { ForEach(0..<(wide > size.width + 1 ? 3 : 1), id: \.self) { _ in CardPicture(name, dark: dark).frame(width: size.width, height: size.height) } }
            } else if !layer.cut.isEmpty {
                CardPicture(name, dark: dark).clipShape(SceneCut(points: layer.cut))
            } else if !name.isEmpty {
                CardPicture(name, dark: dark)
            }
        } else {
            slot(layer, size)
        }
    }
}

/// Part of a picture (a broken seal's half): corners as parts of its box.
private struct SceneCut: Shape {
    let points: [CGPoint]
    func path(in box: CGRect) -> Path {
        var path = Path()
        path.addLines(points.map { CGPoint(x: box.minX + $0.x * box.width, y: box.minY + $0.y * box.height) })
        path.closeSubpath()
        return path
    }
}

/// The cards' own files (Cards/): they lie at the top of the extension's bundle.
enum CardFiles {
    /// (In the card tests the files are in the host app's bundle.)
    static func path(_ name: String, _ type: String) -> String? {
        Bundle.main.path(forResource: name, ofType: type) ?? Bundle(for: SceneLayer.self).path(forResource: name, ofType: type)
    }

    static func json(_ name: String) -> [String: Any]? {
        guard let path = path(name, "json"), let data = FileManager.default.contents(atPath: path) else { return nil }
        return (try? JSONSerialization.jsonObject(with: data)) as? [String: Any]
    }

    private static let kept = NSCache<NSString, UIImage>()

    /// A picture by its name; "!" at its end: the same by day and by night. `keeps`: it's asked for again.
    static func picture(_ name: String, dark: Bool, keeps: Bool = true) -> UIImage {
        let file = "cd-" + (name.hasSuffix("!") ? String(name.dropLast()) : "\(name)-\(dark ? "dark" : "light")")
        if let image = kept.object(forKey: file as NSString) { return image }
        guard let path = path(file, name.hasPrefix("env-") ? "webp" : "png"), let raw = UIImage(contentsOfFile: path) else { return UIImage() }
        guard keeps, let image = raw.preparingForDisplay() else { return raw }
        kept.setObject(image, forKey: file as NSString)
        return image
    }

    /// Everything a scene will show, read and unpacked before it's needed, so the first tap doesn't wait for it.
    static func warm(_ scene: CardScene, _ pictures: [String: String], dark: Bool) {
        let names = scene.layers.compactMap(\.pic).map { pictures[$0] ?? $0 }
        Task.detached(priority: .userInitiated) { for name in Set(names) where !name.isEmpty { _ = picture(name, dark: dark) } }
    }
}

struct CardPicture: View {
    let name: String, dark: Bool
    init(_ name: String, dark: Bool) { (self.name, self.dark) = (name, dark) }
    var body: some View { Image(uiImage: CardFiles.picture(name, dark: dark)).resizable() }
}
