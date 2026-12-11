// A picture to share (phase 5b: the shrine, shared as an image only). The app's ShrineShare plugin
// snapshots part of the page; before anything reaches the share sheet the picture is redrawn here
// into a fresh bitmap and written as a PNG of the image's own chunks only: no location, no camera,
// no dates, no software tag, no Exif of any kind. Only the pixels leave the phone (ShareImageTests
// checks a photo with a location goes in and none comes out).
import CoreGraphics
import Foundation
import ImageIO
import UniformTypeIdentifiers

public enum ShareImage {
    /// The longest side a shared picture keeps (bigger ones are scaled down).
    public static let maxSide = 4096

    /// Any image ImageIO reads, redrawn upright as a clean PNG; nil if it can't be read.
    public static func clean(_ data: Data, maxSide: Int = ShareImage.maxSide) -> Data? {
        guard let source = CGImageSourceCreateWithData(data as CFData, [kCGImageSourceShouldCache: false] as CFDictionary) else { return nil }
        let options: [CFString: Any] = [
            kCGImageSourceCreateThumbnailFromImageAlways: true,
            kCGImageSourceCreateThumbnailWithTransform: true,
            kCGImageSourceThumbnailMaxPixelSize: max(1, maxSide),
        ]
        guard let image = CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary) else { return nil }
        return png(image)
    }

    /// `image` drawn into a new sRGB bitmap and written as a PNG with no properties.
    public static func png(_ image: CGImage) -> Data? {
        let width = image.width
        let height = image.height
        guard width > 0, height > 0,
              let space = CGColorSpace(name: CGColorSpace.sRGB),
              let context = CGContext(data: nil, width: width, height: height, bitsPerComponent: 8, bytesPerRow: 0, space: space, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)
        else { return nil }
        context.draw(image, in: CGRect(x: 0, y: 0, width: width, height: height))
        guard let fresh = context.makeImage() else { return nil }
        let out = NSMutableData()
        guard let destination = CGImageDestinationCreateWithData(out, UTType.png.identifier as CFString, 1, nil) else { return nil }
        CGImageDestinationAddImage(destination, fresh, nil)
        guard CGImageDestinationFinalize(destination) else { return nil }
        // ImageIO still adds a small eXIf chunk (the size and colour space) and its own private
        // chunks: only the image's own chunks stay.
        return onlyPixels(out as Data)
    }

    /// The chunks a PNG keeps: the header, the palette and transparency, colour, the pixels, the end.
    public static let pixelChunks: Set<String> = ["IHDR", "PLTE", "tRNS", "sRGB", "gAMA", "cHRM", "iCCP", "IDAT", "IEND"]

    /// A PNG with every chunk outside `pixelChunks` dropped (each chunk carries its own checksum, so
    /// what stays is still a valid PNG); nil for anything that isn't a whole PNG.
    public static func onlyPixels(_ data: Data) -> Data? {
        let bytes = [UInt8](data)
        let signature: [UInt8] = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]
        guard bytes.count > 8, bytes[0..<8].elementsEqual(signature) else { return nil }
        var out = Data(signature)
        var at = 8
        while at + 12 <= bytes.count {
            let length = Int(bytes[at]) << 24 | Int(bytes[at + 1]) << 16 | Int(bytes[at + 2]) << 8 | Int(bytes[at + 3])
            let end = at + 12 + length
            guard length >= 0, end <= bytes.count else { return nil }
            let type = String(decoding: bytes[(at + 4)..<(at + 8)], as: UTF8.self)
            if pixelChunks.contains(type) { out.append(contentsOf: bytes[at..<end]) }
            at = end
            if type == "IEND" { return out }
        }
        return nil
    }

    /// The property dictionaries ImageIO finds in an image ({GPS}, {Exif}, {TIFF}, …).
    public static func properties(_ data: Data) -> [String: Any] {
        guard let source = CGImageSourceCreateWithData(data as CFData, nil),
              let properties = CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [String: Any]
        else { return [:] }
        return properties
    }

    /// The chunk types of a PNG, in order (empty for anything else).
    public static func pngChunks(_ data: Data) -> [String] {
        let bytes = [UInt8](data)
        guard bytes.count > 8, bytes[0..<8].elementsEqual([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]) else { return [] }
        var chunks: [String] = []
        var at = 8
        while at + 8 <= bytes.count {
            let length = Int(bytes[at]) << 24 | Int(bytes[at + 1]) << 16 | Int(bytes[at + 2]) << 8 | Int(bytes[at + 3])
            let type = String(decoding: bytes[(at + 4)..<(at + 8)], as: UTF8.self)
            chunks.append(type)
            at += 12 + length
            if type == "IEND" { break }
        }
        return chunks
    }
}
