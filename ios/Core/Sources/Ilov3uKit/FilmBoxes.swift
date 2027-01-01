import Foundation

/// A film without what it knows about the day: where, when and on what it was taken. The phone's side of
/// src/lib/videoMeta.js, byte for byte the same rules (ENCRYPTION.md 12.14): `udta`, `meta` and `uuid` boxes and the timed
/// metadata tracks go, a dropped track's samples are blanked where they sit in `mdat`, and the times in the movie, track and
/// media headers become zero. Picture and sound stay as they are; the chunk tables move by what went before them.
///
/// Only the box headers and the `moov` box are held in memory; the rest is copied in small pieces.
public enum FilmBoxes {
    private static let containers: Set<String> = ["moov", "trak", "mdia", "minf", "stbl", "edts", "dinf"]
    private static let droppedInside: Set<String> = ["udta", "meta", "uuid"]
    private static let droppedOnTop: Set<String> = ["uuid", "meta"]
    private static let timed: Set<String> = ["mvhd", "tkhd", "mdhd"]
    /// Bigger tables than this are no film of ours.
    private static let moovMax = 64 * 1024 * 1024
    private static let piece = 1024 * 1024

    private struct Unread: Error {}

    private struct Box {
        let type: String
        let start: Int
        let header: Int
        let end: Int
    }

    private enum Piece {
        /// A stretch of the original.
        case old(Range<Int>)
        case new([UInt8])
        case zeros(Int)
    }

    /// Writes `input` to `output` without its metadata. False when it doesn't read as a film whose places can be moved safely
    /// (then nothing is left at `output`, and it has to be made anew, or not go). Throws when reading or writing fails.
    public static func clean(_ input: URL, to output: URL) throws -> Bool {
        let fm = FileManager.default
        let source = try FileHandle(forReadingFrom: input)
        defer { try? source.close() }
        let size = Int(try source.seekToEnd())
        let read = { (range: Range<Int>) throws -> [UInt8] in
            try source.seek(toOffset: UInt64(range.lowerBound))
            let data = try source.read(upToCount: range.count) ?? Data()
            guard data.count == range.count else { throw Unread() }
            return [UInt8](data)
        }
        let pieces: [Piece]
        do {
            pieces = try plan(size: size, read: read)
        } catch is Unread {
            return false
        }
        try? fm.removeItem(at: output)
        guard fm.createFile(atPath: output.path, contents: nil) else { throw CocoaError(.fileWriteUnknown) }
        var isWhole = false
        defer { if !isWhole { try? fm.removeItem(at: output) } }
        let target = try FileHandle(forWritingTo: output)
        defer { try? target.close() }
        for one in pieces {
            switch one {
            case let .new(bytes):
                try target.write(contentsOf: Data(bytes))
            case let .zeros(count):
                var left = count
                while left > 0 {
                    let now = min(left, piece)
                    try target.write(contentsOf: Data(count: now))
                    left -= now
                }
            case let .old(range):
                var at = range.lowerBound
                try source.seek(toOffset: UInt64(at))
                while at < range.upperBound {
                    let count = min(range.upperBound - at, piece)
                    let copied = try autoreleasepool { () throws -> Int in
                        guard let data = try source.read(upToCount: count), !data.isEmpty else { return 0 }
                        try target.write(contentsOf: data)
                        return data.count
                    }
                    guard copied > 0 else { throw CocoaError(.fileReadCorruptFile) }
                    at += copied
                }
            }
        }
        isWhole = true
        return true
    }

    // MARK: reading boxes

    private static func number(_ bytes: [UInt8], _ at: Int, _ count: Int = 4) throws -> Int {
        guard at >= 0, at + count <= bytes.count else { throw Unread() }
        var value: UInt64 = 0
        for n in 0..<count { value = value << 8 | UInt64(bytes[at + n]) }
        guard value <= UInt64(Int.max) else { throw Unread() }
        return Int(value)
    }

    private static func put(_ value: Int, _ bytes: inout [UInt8], _ at: Int, _ count: Int = 4) throws {
        guard value >= 0, at + count <= bytes.count, count == 8 || value <= Int(UInt32.max) else { throw Unread() }
        for n in 0..<count { bytes[at + n] = UInt8(truncatingIfNeeded: value >> (8 * (count - 1 - n))) }
    }

    private static func name(_ bytes: [UInt8], _ at: Int) throws -> String {
        guard at >= 0, at + 4 <= bytes.count else { throw Unread() }
        return String(decoding: bytes[at..<(at + 4)], as: UTF8.self)
    }

    /// The box whose header is at the start of `head` (16 bytes, or fewer at the end), with `rest` bytes left from there.
    private static func box(_ head: [UInt8], at start: Int, rest: Int) throws -> Box {
        guard head.count >= 8 else { throw Unread() }
        var size = try number(head, 0)
        var header = 8
        if size == 1 {
            size = try number(head, 8, 8)
            header = 16
        } else if size == 0 {
            size = rest
        }
        guard size >= header, size <= rest else { throw Unread() }
        return Box(type: try name(head, 4), start: start, header: header, end: start + size)
    }

    private static func boxes(_ bytes: [UInt8], _ range: Range<Int>) throws -> [Box] {
        var out: [Box] = []
        var at = range.lowerBound
        while at + 8 <= range.upperBound {
            let one = try box(Array(bytes[at..<min(at + 16, range.upperBound)]), at: at, rest: range.upperBound - at)
            out.append(one)
            at = one.end
        }
        guard at == range.upperBound else { throw Unread() }
        return out
    }

    private static func inside(_ box: Box) -> Range<Int> { (box.start + box.header)..<box.end }

    private static func child(_ bytes: [UInt8], _ box: Box?, _ path: String...) throws -> Box? {
        var here = box
        for type in path {
            guard let parent = here else { return nil }
            here = try boxes(bytes, inside(parent)).first { $0.type == type }
        }
        return here
    }

    /// A timed metadata track: its handler is `meta`, or its first sample description is Apple's `mebx`.
    private static func isMetadata(_ bytes: [UInt8], _ track: Box) throws -> Bool {
        if let handler = try child(bytes, track, "mdia", "hdlr"), handler.end - handler.start >= handler.header + 12,
           try name(bytes, handler.start + handler.header + 8) == "meta" { return true }
        if let table = try child(bytes, track, "mdia", "minf", "stbl", "stsd"), table.end - table.start >= table.header + 16,
           try name(bytes, table.start + table.header + 12) == "mebx" { return true }
        return false
    }

    /// Where a track's samples sit in the file, from its stsc, stsz and stco or co64 tables.
    private static func samples(_ bytes: [UInt8], _ track: Box) throws -> [Range<Int>] {
        guard let tables = try child(bytes, track, "mdia", "minf", "stbl"),
              let runs = try child(bytes, tables, "stsc"), let sizes = try child(bytes, tables, "stsz") else { return [] }
        let short = try child(bytes, tables, "stco")
        let long = try child(bytes, tables, "co64")
        guard let chunks = short ?? long else { return [] }
        let width = short == nil ? 8 : 4
        let runCount = try number(bytes, runs.start + runs.header + 4)
        var perChunk: [(first: Int, count: Int)] = []
        for n in 0..<runCount {
            let at = runs.start + runs.header + 8 + n * 12
            guard at + 12 <= runs.end else { break }
            perChunk.append((try number(bytes, at), try number(bytes, at + 4)))
        }
        let fixed = try number(bytes, sizes.start + sizes.header + 4)
        let sampleCount = try number(bytes, sizes.start + sizes.header + 8)
        let chunkCount = try number(bytes, chunks.start + chunks.header + 4)
        // (Five minutes of places and times are a few thousand: more is nothing that was filmed.)
        guard sampleCount <= 5_000_000 else { throw Unread() }
        var out: [Range<Int>] = []
        var sample = 0
        var run = 0
        for chunk in 0..<chunkCount {
            let at = chunks.start + chunks.header + 8 + chunk * width
            guard at + width <= chunks.end, sample < sampleCount, !perChunk.isEmpty else { break }
            while run + 1 < perChunk.count, perChunk[run + 1].first <= chunk + 1 { run += 1 }
            let start = try number(bytes, at, width)
            guard start <= Int.max / 2 else { throw Unread() }
            var length = 0
            for _ in 0..<min(perChunk[run].count, sampleCount - sample) {
                if fixed > 0 {
                    length += fixed
                } else {
                    let place = sizes.start + sizes.header + 12 + sample * 4
                    if place + 4 <= sizes.end { length += try number(bytes, place) }
                }
                sample += 1
            }
            if length > 0 { out.append(start..<(start + length)) }
        }
        return out
    }

    // MARK: writing them again

    private static func header(_ type: String, _ size: Int) throws -> [UInt8] {
        let isLarge = size > Int(UInt32.max)
        var out = [UInt8](repeating: 0, count: isLarge ? 16 : 8)
        try put(isLarge ? 1 : size, &out, 0)
        out.replaceSubrange(4..<8, with: Array(type.utf8.prefix(4)))
        if isLarge { try put(size, &out, 8, 8) }
        return out
    }

    private static func withoutTimes(_ bytes: [UInt8], _ box: Box) -> [UInt8] {
        var copy = Array(bytes[box.start..<box.end])
        let at = box.header
        guard copy.count >= at + 12 else { return copy }
        let length = copy[at] == 1 ? 16 : 8
        for n in (at + 4)..<min(at + 4 + length, copy.count) { copy[n] = 0 }
        return copy
    }

    private static func moved(_ bytes: [UInt8], _ box: Box, by shift: (Int) -> Int) throws -> [UInt8] {
        var copy = Array(bytes[box.start..<box.end])
        let width = box.type == "co64" ? 8 : 4
        let count = try number(copy, box.header + 4)
        for n in 0..<count {
            let at = box.header + 8 + n * width
            guard at + width <= copy.count else { break }
            try put(shift(try number(copy, at, width)), &copy, at, width)
        }
        return copy
    }

    private static func rebuilt(_ bytes: [UInt8], _ box: Box, shift: (Int) -> Int) throws -> [UInt8] {
        var parts: [UInt8] = []
        for one in try boxes(bytes, inside(box)) {
            if droppedInside.contains(one.type) { continue }
            if one.type == "trak", try isMetadata(bytes, one) { continue }
            if containers.contains(one.type) {
                parts += try rebuilt(bytes, one, shift: shift)
            } else if timed.contains(one.type) {
                parts += withoutTimes(bytes, one)
            } else if one.type == "stco" || one.type == "co64" {
                parts += try moved(bytes, one, by: shift)
            } else {
                parts += bytes[one.start..<one.end]
            }
        }
        return try header(box.type, parts.count + 8) + parts
    }

    /// The new file as stretches of the old one and new pieces.
    private static func plan(size: Int, read: (Range<Int>) throws -> [UInt8]) throws -> [Piece] {
        var top: [Box] = []
        var at = 0
        while at + 8 <= size {
            let one = try box(try read(at..<min(at + 16, size)), at: at, rest: size - at)
            top.append(one)
            at = one.end
        }
        // (A film in fragments names its places in more boxes than these.)
        guard at == size, top.contains(where: { $0.type == "mdat" }), !top.contains(where: { $0.type == "moof" }),
              let movie = top.first(where: { $0.type == "moov" }), movie.end - movie.start <= moovMax else { throw Unread() }
        let bytes = try read(movie.start..<movie.end)
        let local = Box(type: "moov", start: 0, header: movie.header, end: bytes.count)
        let blanks = try boxes(bytes, inside(local)).filter { try $0.type == "trak" && isMetadata(bytes, $0) }
            .flatMap { try samples(bytes, $0) }.sorted { $0.lowerBound < $1.lowerBound }

        var moves: [(old: Range<Int>, by: Int)] = []
        let lay = { (shift: (Int) -> Int) throws -> [Piece] in
            var pieces: [Piece] = []
            var here = 0
            moves = []
            for one in top where !droppedOnTop.contains(one.type) {
                if one.type == "moov" {
                    let new = try rebuilt(bytes, local, shift: shift)
                    pieces.append(.new(new))
                    here += new.count
                    continue
                }
                var from = one.start
                if one.type == "mdat" {
                    moves.append((one.start..<one.end, here - one.start))
                    for blank in blanks {
                        let start = max(blank.lowerBound, one.start + one.header, from), end = min(blank.upperBound, one.end)
                        guard start < end else { continue }
                        if start > from { pieces.append(.old(from..<start)) }
                        pieces.append(.zeros(end - start))
                        from = end
                    }
                }
                if one.end > from { pieces.append(.old(from..<one.end)) }
                here += one.end - one.start
            }
            return pieces
        }
        // Once for the new sizes (a table's own size doesn't depend on what's in it), once more with the places moved.
        _ = try lay { $0 }
        let known = moves
        return try lay { place in known.first { $0.old.contains(place) }.map { place + $0.by } ?? place }
    }
}
