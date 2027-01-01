// Films and photos without what they know about the day (Ilov3uKit FilmBoxes.swift, PhotoCleaner.swift): the same made-up
// files the page's own tests use (scripts/test-video-meta.mjs, scripts/test-image-meta.mjs).
import CoreGraphics
import Foundation
import ImageIO
import XCTest
@testable import Ilov3uKit

final class FilmBoxesTests: XCTestCase {
    private var folder = FileManager.default.temporaryDirectory

    override func setUpWithError() throws {
        folder = FileManager.default.temporaryDirectory.appendingPathComponent("boxes-\(UUID().uuidString)", isDirectory: true)
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
    }

    override func tearDown() { try? FileManager.default.removeItem(at: folder) }

    private func word(_ n: Int) -> [UInt8] { [UInt8(n >> 24 & 255), UInt8(n >> 16 & 255), UInt8(n >> 8 & 255), UInt8(n & 255)] }
    private func box(_ type: String, _ parts: [UInt8]...) -> [UInt8] {
        let inside = parts.flatMap { $0 }
        return word(inside.count + 8) + Array(type.utf8) + inside
    }

    private func track(_ handler: String, offset: Int, sizes: [Int]) -> [UInt8] {
        let count = sizes.count
        let table = box("stbl",
                        box("stsd", word(0), word(1), word(16), Array((handler == "meta" ? "mebx" : "hvc1").utf8), word(0), word(0)),
                        box("stsc", word(0), word(1), word(1), word(count), word(1)),
                        box("stsz", word(0), word(0), word(count), sizes.flatMap(word)),
                        box("stco", word(0), word(1), word(offset)))
        return box("trak",
                   box("tkhd", word(0), word(111), word(222), word(1)),
                   box("mdia", box("mdhd", word(0), word(333), word(444), word(600)), box("hdlr", word(0), word(0), Array(handler.utf8), word(0)), box("minf", table)),
                   box("udta", Array("on this phone".utf8)))
    }

    private func film() -> (bytes: [UInt8], picture: [UInt8]) {
        let picture = Array("PICTUREPICTURE".utf8), place = Array("+48.8584+002.2945".utf8)
        let start = box("ftyp", Array("qt  ".utf8))
        // A top-level place box before the samples, so they move when it goes.
        let meta = box("meta", Array("com.apple.quicktime.location.ISO6709".utf8))
        let samples = start.count + meta.count + 8
        let movie = box("moov",
                        box("mvhd", word(0), word(555), word(666), word(600)),
                        track("vide", offset: samples, sizes: [picture.count]),
                        track("meta", offset: samples + picture.count, sizes: [10, place.count - 10]),
                        box("meta", Array("Apple iPhone".utf8)))
        return (start + meta + box("mdat", picture, place) + movie, picture)
    }

    private func clean(_ bytes: [UInt8]) throws -> [UInt8]? {
        let input = folder.appendingPathComponent("in.mov"), output = folder.appendingPathComponent("out.mov")
        try Data(bytes).write(to: input)
        guard try FilmBoxes.clean(input, to: output) else {
            XCTAssertFalse(FileManager.default.fileExists(atPath: output.path))
            return nil
        }
        return [UInt8](try Data(contentsOf: output))
    }

    func testPlaceTimesAndDeviceAreGoneAndThePictureIsNot() throws {
        let (bytes, picture) = film()
        let cleaned = try XCTUnwrap(try clean(bytes))
        let text = String(decoding: cleaned, as: UTF8.self)
        for gone in ["48.8584", "002.2945", "ISO6709", "Apple iPhone", "on this phone", "mebx", "udta"] { XCTAssertFalse(text.contains(gone), gone) }
        // The times are zero.
        for (type, times) in [("mvhd", [555, 666]), ("tkhd", [111, 222]), ("mdhd", [333, 444])] {
            let at = try XCTUnwrap(Data(cleaned).range(of: Data(type.utf8))).upperBound
            XCTAssertEqual(Array(cleaned[(at + 4)..<(at + 12)]), [UInt8](repeating: 0, count: 8), "\(type) \(times)")
        }
        // The chunk table still points at the picture.
        let table = try XCTUnwrap(Data(cleaned).range(of: Data("stco".utf8))).upperBound
        let offset = cleaned[(table + 8)..<(table + 12)].reduce(0) { $0 << 8 | Int($1) }
        XCTAssertEqual(Array(cleaned[offset..<(offset + picture.count)]), picture)
    }

    func testWhatDoesNotReadAsAFilm() throws {
        XCTAssertNil(try clean(Array("not a film at all, just words".utf8)))
        XCTAssertNil(try clean(Array(film().bytes.dropLast(5))))
        // In fragments: its places can't be moved safely.
        XCTAssertNil(try clean(film().bytes + box("moof", word(0))))
    }

    func testAPngKeepsItsPixelsAndLosesItsWords() throws {
        func chunk(_ type: String, _ data: [UInt8]) -> [UInt8] { word(data.count) + Array(type.utf8) + data + word(0) }
        let start: [UInt8] = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]
        let size = chunk("IHDR", word(1)), pixels = chunk("IDAT", [1, 2, 3]), end = chunk("IEND", [])
        let words = [chunk("eXIf", word(9)), chunk("tEXt", Array("me".utf8))]
        let kept: [UInt8] = [start, size, pixels, end].flatMap { $0 }
        let whole: [UInt8] = [start, size, words[0], words[1], pixels, chunk("iTXt", [7]), end].flatMap { $0 }
        XCTAssertEqual(try PhotoCleaner.png(whole), kept)
        XCTAssertThrowsError(try PhotoCleaner.png(Array(whole.dropLast(3))))
    }

    func testAGifKeepsItsFramesAndLosesItsComments() throws {
        let head: [UInt8] = [Array("GIF89a".utf8), [1, 0, 1, 0, 0x80, 0, 0], [UInt8](repeating: 0, count: 6)].flatMap { $0 }
        let plays: [UInt8] = [[0x21, 0xFF, 11], Array("NETSCAPE2.0".utf8), [3, 1, 5, 0, 0]].flatMap { $0 }
        let comment: [UInt8] = [[0x21, 0xFE, 2], Array("me".utf8), [0]].flatMap { $0 }
        let app: [UInt8] = [[0x21, 0xFF, 11], Array("XMP DataXMP".utf8), [1, 9, 0]].flatMap { $0 }
        let frame: [UInt8] = [0x21, 0xF9, 4, 0, 10, 0, 0, 0, 0x2C, 0, 0, 0, 0, 1, 0, 1, 0, 0, 2, 2, 0x44, 1, 0]
        let whole: [UInt8] = [head, plays, comment, app, frame, comment, frame, [0x3B]].flatMap { $0 }
        let kept: [UInt8] = [head, plays, frame, frame, [0x3B]].flatMap { $0 }
        XCTAssertEqual(try PhotoCleaner.gif(whole), kept)
        XCTAssertThrowsError(try PhotoCleaner.gif(head + frame))
    }

    func testAPhotoIsDrawnAgainWithoutItsPlace() throws {
        let url = folder.appendingPathComponent("photo.jpg")
        let context = try XCTUnwrap(CGContext(data: nil, width: 3000, height: 1500, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue))
        let image = try XCTUnwrap(context.makeImage())
        let target = try XCTUnwrap(CGImageDestinationCreateWithURL(url as CFURL, "public.jpeg" as CFString, 1, nil))
        // Lying on its side, with a place.
        let gps: [CFString: Any] = [kCGImagePropertyGPSLatitude: 48.85, kCGImagePropertyGPSLatitudeRef: "N"]
        CGImageDestinationAddImage(target, image, [kCGImagePropertyOrientation: 6, kCGImagePropertyGPSDictionary: gps] as [CFString: Any] as CFDictionary)
        XCTAssertTrue(CGImageDestinationFinalize(target))
        let made = try PhotoCleaner.make(url, in: folder, name: "ready")
        XCTAssertEqual([made.width, made.height], [1024, 2048])
        XCTAssertEqual(made.mime, "image/jpeg")
        let source = try XCTUnwrap(CGImageSourceCreateWithURL(made.url as CFURL, nil))
        let properties = CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [CFString: Any]
        XCTAssertNil(properties?[kCGImagePropertyGPSDictionary])
        XCTAssertEqual(properties?[kCGImagePropertyOrientation] as? Int ?? 1, 1)
    }
}
