import CoreGraphics
import Foundation
import ImageIO

/// A photo ready to be sealed, by the page's own rules (src/lib/uploads.js shrinkImage, src/lib/imageMeta.js):
/// - a PNG (a drawing, a screenshot) keeps every pixel and loses its EXIF and text;
/// - a GIF keeps its frames and loses comments and whatever else apps wrote into it, but its number of plays;
/// - anything else is drawn again, 2048 pixels at most, turned the way it's looked at, with no properties at all.
public enum PhotoCleaner {
    public static let edge = 2048
    public static let quality = 0.86
    /// What a picture may weigh when it goes with its own pixels. A bigger drawing is drawn again; a bigger GIF doesn't go.
    public static let maxBytes = 25 * 1024 * 1024

    public struct Ready: Equatable {
        public let url: URL
        public let mime: String
        public let width: Int
        public let height: Int
    }

    public enum Trouble: Error, Equatable { case unread, tooBig }

    /// Makes `name`.(jpg|png|gif) in `folder` from `original`. Never holds the full picture when it's drawn again.
    public static func make(_ original: URL, in folder: URL, name: String) throws -> Ready {
        let size = (try FileManager.default.attributesOfItem(atPath: original.path)[.size] as? NSNumber)?.intValue ?? 0
        let handle = try FileHandle(forReadingFrom: original)
        let head = [UInt8](try handle.read(upToCount: 8) ?? Data())
        try? handle.close()
        if isGif(head) {
            guard size <= maxBytes else { throw Trouble.tooBig }
            return try kept(original, as: "gif", mime: "image/gif", in: folder, name: name) { try gif($0) }
        }
        if isPng(head), size <= maxBytes {
            return try kept(original, as: "png", mime: "image/png", in: folder, name: name) { try png($0) }
        }
        return try drawn(original, in: folder, name: name)
    }

    private static func kept(_ original: URL, as ending: String, mime: String, in folder: URL, name: String, _ clean: ([UInt8]) throws -> [UInt8]) throws -> Ready {
        let output = folder.appendingPathComponent(name).appendingPathExtension(ending)
        let bytes = [UInt8](try Data(contentsOf: original))
        try Data(try clean(bytes)).write(to: output, options: .atomic)
        guard let size = CoreHost.pictureSize(output) else {
            try? FileManager.default.removeItem(at: output)
            throw Trouble.unread
        }
        return Ready(url: output, mime: mime, width: size.width, height: size.height)
    }

    private static func drawn(_ original: URL, in folder: URL, name: String) throws -> Ready {
        guard let source = CGImageSourceCreateWithURL(original as CFURL, [kCGImageSourceShouldCache: false] as CFDictionary),
              let size = CoreHost.pictureSize(original) else { throw Trouble.unread }
        let options: [CFString: Any] = [
            kCGImageSourceCreateThumbnailFromImageAlways: true,
            kCGImageSourceCreateThumbnailWithTransform: true,
            kCGImageSourceShouldCacheImmediately: false,
            kCGImageSourceThumbnailMaxPixelSize: min(edge, max(size.width, size.height)),
        ]
        guard let image = CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary) else { throw Trouble.unread }
        // Something cut out (a WebP sticker) keeps its see-through parts.
        let type = CGImageSourceGetType(source) as String?
        let isPhoto = type == "public.jpeg" || type == "public.heic" || type == "public.heif"
        let isClear = !isPhoto && [.first, .last, .premultipliedFirst, .premultipliedLast].contains(image.alphaInfo)
        let output = folder.appendingPathComponent(name).appendingPathExtension(isClear ? "png" : "jpg")
        guard let target = CGImageDestinationCreateWithURL(output as CFURL, (isClear ? "public.png" : "public.jpeg") as CFString, 1, nil) else { throw Trouble.unread }
        CGImageDestinationAddImage(target, image, [kCGImageDestinationLossyCompressionQuality: quality] as CFDictionary)
        guard CGImageDestinationFinalize(target) else { throw Trouble.unread }
        return Ready(url: output, mime: isClear ? "image/png" : "image/jpeg", width: image.width, height: image.height)
    }

    // MARK: byte by byte

    private static let pngStart: [UInt8] = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]
    private static let pngDropped: Set<String> = ["eXIf", "tEXt", "iTXt", "zTXt"]

    static func isPng(_ bytes: [UInt8]) -> Bool { bytes.starts(with: pngStart) }
    static func isGif(_ bytes: [UInt8]) -> Bool { bytes.starts(with: Array("GIF87a".utf8)) || bytes.starts(with: Array("GIF89a".utf8)) }

    /// A PNG without the chunks that carry metadata. Throws on a broken one: it never goes half cleaned.
    static func png(_ bytes: [UInt8]) throws -> [UInt8] {
        guard isPng(bytes) else { throw Trouble.unread }
        var out = Array(bytes[0..<8])
        out.reserveCapacity(bytes.count)
        var at = 8
        while at + 12 <= bytes.count {
            let length = bytes[at..<(at + 4)].reduce(0) { $0 << 8 | Int($1) }
            let type = String(decoding: bytes[(at + 4)..<(at + 8)], as: UTF8.self)
            let end = at + 12 + length
            guard end <= bytes.count else { throw Trouble.unread }
            if !pngDropped.contains(type) { out += bytes[at..<end] }
            at = end
            if type == "IEND" { return out }
        }
        throw Trouble.unread
    }

    /// A GIF without comments and applications' own blocks; how often it plays is written back on its own.
    static func gif(_ bytes: [UInt8]) throws -> [UInt8] {
        guard isGif(bytes), bytes.count >= 13 else { throw Trouble.unread }
        func palette(_ flags: UInt8) -> Int { flags & 0x80 == 0 ? 0 : 3 * (1 << (Int(flags & 0x07) + 1)) }
        /// The end of a run of blocks, behind its closing 0.
        func blocksEnd(_ from: Int) throws -> Int {
            var at = from
            while at < bytes.count {
                let size = Int(bytes[at])
                at += 1 + size
                if size == 0 { return at }
            }
            throw Trouble.unread
        }
        var at = 13 + palette(bytes[10])
        guard at <= bytes.count else { throw Trouble.unread }
        var out = Array(bytes[0..<at])
        out.reserveCapacity(bytes.count)
        while at < bytes.count {
            switch bytes[at] {
            case 0x3B:
                out.append(0x3B)
                return out
            case 0x2C:
                guard at + 10 <= bytes.count else { throw Trouble.unread }
                let end = try blocksEnd(at + 10 + palette(bytes[at + 9]) + 1)
                out += bytes[at..<end]
                at = end
            case 0x21:
                guard at + 2 < bytes.count else { throw Trouble.unread }
                let label = bytes[at + 1], end = try blocksEnd(at + 2)
                if label == 0xFF {
                    let name = bytes[at + 2] == 11 && at + 14 <= end ? String(decoding: bytes[(at + 3)..<(at + 14)], as: UTF8.self) : ""
                    let sub = at + 14
                    if name == "NETSCAPE2.0" || name == "ANIMEXTS1.0", sub + 4 <= end, bytes[sub] == 3, bytes[sub + 1] == 1 {
                        let plays: [UInt8] = [3, 1, bytes[sub + 2], bytes[sub + 3], 0]
                        out += [0x21, 0xFF, 11] as [UInt8]
                        out += Array("NETSCAPE2.0".utf8)
                        out += plays
                    }
                } else if label != 0xFE {
                    out += bytes[at..<end]
                }
                at = end
            default:
                throw Trouble.unread
            }
        }
        throw Trouble.unread
    }
}
