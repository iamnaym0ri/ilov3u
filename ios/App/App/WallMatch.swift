import UIKit

// request 590: is a picture of a lock screen (clock and widgets on it, maybe a filter of iOS over it, maybe a drawing of
// ours) this photo, laid like this? And where on it does a photo sit? Plain numbers on small pictures, on this phone only.
// Brightness is compared piece by piece, each for itself: so its edges count, and a filter, which keeps them, doesn't.

/// A small picture: red, green, blue and brightness, 0 to 1, row by row.
struct WallSmall {
    let w: Int, h: Int
    var red: [Float], green: [Float], blue: [Float], grey: [Float]

    init(w: Int, h: Int, red: [Float], green: [Float], blue: [Float]) {
        (self.w, self.h, self.red, self.green, self.blue) = (w, h, red, green, blue)
        grey = red.indices.map { red[$0] * 0.3 + green[$0] * 0.59 + blue[$0] * 0.11 }
    }

    /// `cut`: which piece of it (parts of its width and height, from the top left); none: all of it.
    init?(_ image: CGImage, w: Int, h: Int, cut: CGRect = CGRect(x: 0, y: 0, width: 1, height: 1)) {
        guard w > 0, h > 0, cut.width > 0, cut.height > 0 else { return nil }
        var raw = [UInt8](repeating: 0, count: w * h * 4)
        let drawn = raw.withUnsafeMutableBytes { bytes -> Bool in
            guard let space = CGColorSpace(name: CGColorSpace.sRGB),
                  let ctx = CGContext(data: bytes.baseAddress, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4, space: space,
                                      bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue) else { return false }
            ctx.interpolationQuality = .medium
            let wide = CGFloat(w) / cut.width, high = CGFloat(h) / cut.height
            // (Core Graphics counts from the bottom.)
            ctx.draw(image, in: CGRect(x: -cut.minX * wide, y: CGFloat(h) - high + cut.minY * high, width: wide, height: high))
            return true
        }
        guard drawn else { return nil }
        let n = w * h
        var r = [Float](repeating: 0, count: n), g = r, b = r
        for i in 0..<n {
            r[i] = Float(raw[i * 4]) / 255
            g[i] = Float(raw[i * 4 + 1]) / 255
            b[i] = Float(raw[i * 4 + 2]) / 255
        }
        self.init(w: w, h: h, red: r, green: g, blue: b)
    }
}

enum WallMatch {
    /// The look is compared 52 wide, and as high as the screen is for that.
    static let wide = 52
    static func high(_ image: CGImage) -> Int { max(60, Int((CGFloat(wide) * CGFloat(image.height) / CGFloat(max(1, image.width))).rounded())) }
    /// The part of a lock screen between the clock with its widgets and the two buttons; and the edge above the date.
    static let from = 0.37, to = 0.86, edge = 0.08
    static func rows(_ h: Int) -> [Int] { Array(0..<Int(Double(h) * edge)) + Array(Int((Double(h) * from).rounded(.up))..<Int(Double(h) * to)) }

    struct Likeness {
        /// How alike the pieces that have something in them are, together (-1 to 1), and which part of them is alike at all.
        var together: Double = 0, share: Double = 0
        /// How many pieces had something in them.
        var pieces = 0
        /// The colours are the same all over.
        var colours = false

        /// Surely the same picture in the same place. A plain one says nothing with its pieces: then only its colours count.
        var same: Bool { pieces >= 4 ? together >= 0.86 && share >= 0.7 : colours && pieces == 0 }
        var sure: Bool { pieces >= 6 && together >= 0.93 && share >= 0.85 }
        /// Worth showing with "is that it?".
        var likely: Bool { pieces >= 4 && together >= 0.8 && share >= 0.6 }
        var score: Double { pieces < 4 ? 0 : together * 0.5 + share * 0.5 }
    }

    private static func correlation(_ a: [Float], _ b: [Float], _ at: [Int]) -> (r: Double, a: Double, b: Double) {
        guard at.count > 1 else { return (0, 0, 0) }
        var sa = 0.0, sb = 0.0, saa = 0.0, sbb = 0.0, sab = 0.0
        for i in at {
            let x = Double(a[i]), y = Double(b[i])
            sa += x; sb += y; saa += x * x; sbb += y * y; sab += x * y
        }
        let n = Double(at.count)
        let va = max(0, saa / n - sa * sa / n / n), vb = max(0, sbb / n - sb * sb / n / n)
        let under = (va * vb).squareRoot()
        return (under > 1e-9 ? (sab / n - sa * sb / n / n) / under : 0, va.squareRoot(), vb.squareRoot())
    }

    /// `skip`: the places a drawing of ours may be on.
    static func compare(_ look: WallSmall, _ photo: WallSmall, skip: [Bool]? = nil) -> Likeness {
        guard look.w == photo.w, look.h == photo.h else { return Likeness() }
        let columns = 4, bands = 6
        let top = Int(Double(look.h) * from), bottom = Int(Double(look.h) * to)
        let rows = [0..<Int(Double(look.h) * edge)] + (0..<bands).map { (top + (bottom - top) * $0 / bands)..<(top + (bottom - top) * ($0 + 1) / bands) }
        var out = Likeness(), alike: [Int] = [], near = 0, seen = 0, good = 0
        for y in rows {
            for column in 0..<columns {
                let x = (look.w * column / columns)..<(look.w * (column + 1) / columns)
                let at = y.flatMap { y in x.map { y * look.w + $0 } }.filter { skip?[$0] != true }
                for i in at {
                    seen += 1
                    if abs(look.red[i] - photo.red[i]) < 0.06, abs(look.green[i] - photo.green[i]) < 0.06, abs(look.blue[i] - photo.blue[i]) < 0.06 { near += 1 }
                }
                // Too little of it left beside the ink.
                guard at.count >= 24 else { continue }
                let c = correlation(look.grey, photo.grey, at)
                guard max(c.a, c.b) > 0.025 else { continue }
                out.pieces += 1
                if c.r > 0.65 { good += 1; alike += at }
            }
        }
        out.share = out.pieces > 0 ? Double(good) / Double(out.pieces) : 0
        out.together = correlation(look.grey, photo.grey, alike).r
        out.colours = seen > 0 && Double(near) / Double(seen) > 0.95
        return out
    }

    // ---------- where a photo sits ----------

    /// A look, ready to be searched for.
    struct Wanted {
        let small: WallSmall
        /// Its height for a width of 1.
        let tall: Double
        fileprivate let tiny: [Tiny]
        fileprivate let image: CGImage

        fileprivate struct Tiny {
            let w: Int, h: Int
            /// The rows that count, brightness less its middle, divided so that its own size is 1.
            let rows: [Int]
            let values: [Float]
        }

        init?(_ look: UIImage) {
            guard let image = look.cgImage, let small = WallSmall(image, w: WallMatch.wide, h: WallMatch.high(image)) else { return nil }
            (self.image, self.small, tall) = (image, small, Double(image.height) / Double(max(1, image.width)))
            tiny = WallMatch.zooms.compactMap { zoom in
                let h = Int((Double(WallMatch.photoHigh) / zoom).rounded()), w = max(4, Int((Double(h) / (Double(image.height) / Double(max(1, image.width)))).rounded()))
                guard let s = WallSmall(image, w: w, h: h) else { return nil }
                let rows = WallMatch.rows(h)
                var values = rows.flatMap { s.grey[($0 * w)..<(($0 + 1) * w)] }
                let middle = values.reduce(0, +) / Float(values.count)
                values = values.map { $0 - middle }
                let size = values.reduce(0) { $0 + $1 * $1 }.squareRoot()
                guard size > 0.01 * Float(values.count).squareRoot() else { return nil }
                return Tiny(w: w, h: h, rows: rows, values: values.map { $0 / size })
            }
        }
        /// A plain one (one colour, or all black) can't be told from others.
        var plain: Bool { tiny.isEmpty }
    }

    static let photoHigh = 48
    static let zooms: [Double] = [1, 1.12, 1.26, 1.42, 1.6, 1.8, 2, 2.25, 2.6, 3]

    /// The small copy of a photo that `rough` goes through: as high as 48, or, taller than a screen, as wide as one that high.
    static func rough(_ photo: CGImage, tall: Double) -> WallSmall? {
        let shape = Double(photo.height) / Double(max(1, photo.width))
        let h = shape <= tall ? Double(photoHigh) : Double(photoHigh) / tall * shape
        return WallSmall(photo, w: max(4, Int((h / shape).rounded())), h: min(400, Int(h.rounded())))
    }

    /// The best place for the look on a photo, roughly: how alike (-1 to 1) and which piece of it.
    static func rough(_ wanted: Wanted, _ photo: WallSmall) -> (alike: Float, cut: CGRect) {
        var best: Float = -1, cut = CGRect.zero
        photo.grey.withUnsafeBufferPointer { p in
            for t in wanted.tiny where t.w <= photo.w && t.h <= photo.h {
                let n = Float(t.values.count)
                t.values.withUnsafeBufferPointer { v in
                    for oy in 0...(photo.h - t.h) {
                        for ox in 0...(photo.w - t.w) {
                            var s: Float = 0, ss: Float = 0, sv: Float = 0
                            var i = 0
                            for y in t.rows {
                                var at = (oy + y) * photo.w + ox
                                for _ in 0..<t.w {
                                    let x = p[at]
                                    s += x; ss += x * x; sv += x * v[i]
                                    at += 1; i += 1
                                }
                            }
                            let spread = ss - s * s / n
                            guard spread > 0.0001 * n else { continue }
                            let r = sv / spread.squareRoot()
                            if r > best {
                                best = r
                                cut = CGRect(x: Double(ox) / Double(photo.w), y: Double(oy) / Double(photo.h), width: Double(t.w) / Double(photo.w), height: Double(t.h) / Double(photo.h))
                            }
                        }
                    }
                }
            }
        }
        return (best, cut)
    }

    /// From a rough place to the exact one: moved and resized while it gets more alike. `photo`: some 600 pixels are enough
    /// to tell whether it's the one, some 2000 for the place.
    static func exact(_ wanted: Wanted, _ photo: CGImage, from start: CGRect, fine: Bool = false) -> (is: Likeness, cut: CGRect) {
        let shape = Double(photo.height) / Double(max(1, photo.width))
        // The piece's height decides its width, as the screen's shape does.
        func piece(_ x: Double, _ y: Double, _ h: Double) -> CGRect {
            let most = min(1, wanted.tall / shape), h = min(max(h, 0.12), most), w = h * shape / wanted.tall
            return CGRect(x: min(max(0, x - w / 2), 1 - w), y: min(max(0, y - h / 2), 1 - h), width: w, height: h)
        }
        let look = fine ? WallSmall(wanted.image, w: wide * 3, h: wanted.small.h * 3) ?? wanted.small : wanted.small
        let every = rows(look.h).flatMap { y in (0..<look.w).map { y * look.w + $0 } }
        func value(_ cut: CGRect) -> Double { WallSmall(photo, w: look.w, h: look.h, cut: cut).map { correlation(look.grey, $0.grey, every).r } ?? -1 }
        var at = (x: Double(start.midX), y: Double(start.midY), h: Double(start.height))
        var best = value(piece(at.x, at.y, at.h))
        var step = fine ? 0.006 : 0.05
        let end = fine ? 0.0007 : 0.004
        while step > end {
            var moved = false
            for (dx, dy, dh) in [(1.0, 0.0, 0.0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1), (0, 0.5, 1), (0, -0.5, 1), (0, 0.5, -1), (0, -0.5, -1)] {
                let next = (x: at.x + dx * step * at.h * shape / wanted.tall, y: at.y + dy * step * at.h, h: at.h * (1 + dh * step))
                let cut = piece(next.x, next.y, next.h), v = value(cut)
                if v > best + 0.00002 { (best, at, moved) = (v, (cut.midX, cut.midY, cut.height), true) }
            }
            if !moved { step /= 2 }
        }
        let cut = piece(at.x, at.y, at.h)
        return (WallSmall(photo, w: wanted.small.w, h: wanted.small.h, cut: cut).map { compare(wanted.small, $0) } ?? Likeness(), cut)
    }

    /// Where one photo sits, from nothing: the few best rough places at each size, then the exact one.
    static func place(_ wanted: Wanted, _ photo: CGImage) -> (is: Likeness, cut: CGRect)? {
        guard !wanted.plain, let small = rough(photo, tall: wanted.tall) else { return nil }
        let first = rough(wanted, small)
        guard first.alike > 0.3 else { return nil }
        let found = exact(wanted, photo, from: first.cut)
        return found.is.likely ? exact(wanted, photo, from: found.cut, fine: true) : found
    }
}

// ---------- the filter iOS lays over a lock screen ----------

/// What a lock screen's style does to a photo's colours, worked out from the look and the photo: either colours by brightness
/// (black and white, duotone) or a mix of the photo's own (a wash). Kept as numbers, so that we can lay it in ourselves.
struct WallStyle: Codable, Equatable {
    /// 17 steps of brightness, each red, green, blue; or empty.
    var steps: [[Float]] = []
    /// For red, green and blue: how much of the photo's red, green, blue, and of white; or empty.
    var mix: [[Float]] = []

    func color(_ r: Float, _ g: Float, _ b: Float) -> (Float, Float, Float) {
        func fit(_ x: Float) -> Float { min(1, max(0, x)) }
        if steps.count == 17 {
            let at = fit(r * 0.3 + g * 0.59 + b * 0.11) * 16, i = min(15, Int(at)), t = at - Float(i)
            let a = steps[i], z = steps[i + 1]
            return (fit(a[0] + (z[0] - a[0]) * t), fit(a[1] + (z[1] - a[1]) * t), fit(a[2] + (z[2] - a[2]) * t))
        }
        guard mix.count == 3 else { return (r, g, b) }
        func m(_ k: [Float]) -> Float { fit(k[0] * r + k[1] * g + k[2] * b + k[3]) }
        return (m(mix[0]), m(mix[1]), m(mix[2]))
    }

    /// How far two pictures' colours are apart where they can be compared.
    static func apart(_ a: WallSmall, _ b: WallSmall, skip: [Bool]? = nil, by style: WallStyle? = nil) -> Float {
        let at = places(a, skip)
        guard !at.isEmpty else { return 0 }
        let all = at.map { i -> Float in
            let c = style?.color(b.red[i], b.green[i], b.blue[i]) ?? (b.red[i], b.green[i], b.blue[i])
            return (abs(a.red[i] - c.0) + abs(a.green[i] - c.1) + abs(a.blue[i] - c.2)) / 3
        }.sorted()
        // The middle ones: a widget at the bottom or an edge that's off by a hair isn't a filter.
        return all.prefix(max(1, all.count * 4 / 5)).reduce(0, +) / Float(max(1, all.count * 4 / 5))
    }
    private static func places(_ x: WallSmall, _ skip: [Bool]?) -> [Int] {
        (Int(Double(x.h) * WallMatch.from) * x.w..<Int(Double(x.h) * WallMatch.to) * x.w).filter { skip?[$0] != true }
    }
    /// Less than this is no filter: a JPEG, a screen's colours.
    static let none: Float = 0.035

    /// The filter between a photo and its look; nil: there's none, or not one we could lay in as well.
    static func fitted(look: WallSmall, photo: WallSmall, skip: [Bool]? = nil) -> WallStyle? {
        let before = apart(look, photo, skip: skip)
        guard before > none else { return nil }
        let at = places(look, skip)
        let found = [byBrightness(look, photo, at), byMixing(look, photo, at)].compactMap { $0 }.map { ($0, apart(look, photo, skip: skip, by: $0)) }
        guard let best = found.min(by: { $0.1 < $1.1 }), best.1 < none, best.1 < before * 0.5 else { return nil }
        return best.0
    }

    private static func byBrightness(_ look: WallSmall, _ photo: WallSmall, _ at: [Int]) -> WallStyle? {
        var sum = [[Float]](repeating: [0, 0, 0, 0], count: 17)
        for i in at {
            let k = min(16, max(0, Int((photo.grey[i] * 16).rounded())))
            sum[k][0] += look.red[i]; sum[k][1] += look.green[i]; sum[k][2] += look.blue[i]; sum[k][3] += 1
        }
        let known = sum.indices.filter { sum[$0][3] >= 3 }
        guard known.count >= 3 else { return nil }
        func value(_ k: Int) -> [Float] { (0..<3).map { sum[k][$0] / sum[k][3] } }
        // A step nobody has seen: along the line of its neighbours, and past the ends with the last slope.
        let steps = (0..<17).map { k -> [Float] in
            if sum[k][3] >= 3 { return value(k) }
            let under = known.last { $0 < k }, over = known.first { $0 > k }
            let (a, z) = under != nil && over != nil ? (under!, over!) : under == nil ? (known[0], known[1]) : (known[known.count - 2], known[known.count - 1])
            let t = Float(k - a) / Float(z - a)
            return zip(value(a), value(z)).map { min(1, max(0, $0 + ($1 - $0) * t)) }
        }
        return WallStyle(steps: steps)
    }

    private static func byMixing(_ look: WallSmall, _ photo: WallSmall, _ at: [Int]) -> WallStyle? {
        let mix = [look.red, look.green, look.blue].compactMap { wanted -> [Float]? in
            // The least squares, with a little pull so that a grey photo has an answer too.
            var m = [[Double]](repeating: [Double](repeating: 0, count: 5), count: 4)
            for i in at {
                let v = [Double(photo.red[i]), Double(photo.green[i]), Double(photo.blue[i]), 1]
                for r in 0..<4 { for c in 0..<4 { m[r][c] += v[r] * v[c] }; m[r][4] += v[r] * Double(wanted[i]) }
            }
            for r in 0..<4 { m[r][r] += 0.001 * Double(at.count) }
            for k in 0..<4 {
                guard let p = (k..<4).max(by: { abs(m[$0][k]) < abs(m[$1][k]) }), abs(m[p][k]) > 1e-9 else { return nil }
                m.swapAt(k, p)
                for r in 0..<4 where r != k {
                    let f = m[r][k] / m[k][k]
                    for c in k..<5 { m[r][c] -= f * m[k][c] }
                }
            }
            return (0..<4).map { Float(m[$0][4] / m[$0][$0]) }
        }
        return mix.count == 3 ? WallStyle(mix: mix) : nil
    }

    /// The photo with the filter in it.
    func over(_ photo: UIImage) -> UIImage {
        guard let image = photo.cgImage, let space = CGColorSpace(name: CGColorSpace.sRGB) else { return photo }
        let w = image.width, h = image.height
        var raw = [UInt8](repeating: 0, count: w * h * 4)
        var made: CGImage?
        raw.withUnsafeMutableBytes { bytes in
            guard let ctx = CGContext(data: bytes.baseAddress, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4, space: space, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue) else { return }
            ctx.draw(image, in: CGRect(x: 0, y: 0, width: w, height: h))
            let p = bytes.bindMemory(to: UInt8.self)
            for i in stride(from: 0, to: w * h * 4, by: 4) {
                let c = color(Float(p[i]) / 255, Float(p[i + 1]) / 255, Float(p[i + 2]) / 255)
                p[i] = UInt8(c.0 * 255); p[i + 1] = UInt8(c.1 * 255); p[i + 2] = UInt8(c.2 * 255)
            }
            made = ctx.makeImage()
        }
        return made.map { UIImage(cgImage: $0) } ?? photo
    }
}
