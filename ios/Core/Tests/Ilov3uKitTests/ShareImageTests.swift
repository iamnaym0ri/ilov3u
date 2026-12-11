import CoreGraphics
import Foundation
import ImageIO
import UniformTypeIdentifiers
import XCTest
@testable import Ilov3uKit

/// The shrine's shared picture (phase 5b): whatever goes in, only pixels come out. A photo carrying a
/// location, a camera and a date is redrawn as a PNG with none of them.
final class ShareImageTests: XCTestCase {
    private func picture(width: Int, height: Int) throws -> CGImage {
        let space = try XCTUnwrap(CGColorSpace(name: CGColorSpace.sRGB))
        let context = try XCTUnwrap(CGContext(data: nil, width: width, height: height, bitsPerComponent: 8, bytesPerRow: 0, space: space, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue))
        context.setFillColor(CGColor(red: 0.85, green: 0.75, blue: 0.95, alpha: 1))
        context.fill(CGRect(x: 0, y: 0, width: width, height: height))
        context.setFillColor(CGColor(red: 0.6, green: 0.2, blue: 0.4, alpha: 1))
        context.fill(CGRect(x: 0, y: 0, width: width / 2, height: height / 2))
        return try XCTUnwrap(context.makeImage())
    }

    /// A JPEG the way a phone's camera writes one: a location, the camera, the time, an orientation.
    private func cameraPhoto(orientation: Int = 1) throws -> Data {
        let out = NSMutableData()
        let destination = try XCTUnwrap(CGImageDestinationCreateWithData(out, UTType.jpeg.identifier as CFString, 1, nil))
        let properties: [CFString: Any] = [
            kCGImagePropertyOrientation: orientation,
            kCGImagePropertyGPSDictionary: [
                kCGImagePropertyGPSLatitude: 51.5007,
                kCGImagePropertyGPSLatitudeRef: "N",
                kCGImagePropertyGPSLongitude: 0.1246,
                kCGImagePropertyGPSLongitudeRef: "W",
                kCGImagePropertyGPSAltitude: 12.0,
            ],
            kCGImagePropertyExifDictionary: [
                kCGImagePropertyExifDateTimeOriginal: "2026:12:01 18:30:00",
                kCGImagePropertyExifLensModel: "Sample Lens",
            ],
            kCGImagePropertyTIFFDictionary: [
                kCGImagePropertyTIFFMake: "SampleMaker",
                kCGImagePropertyTIFFModel: "Sample Phone",
            ],
        ]
        CGImageDestinationAddImage(destination, try picture(width: 64, height: 48), properties as CFDictionary)
        XCTAssertTrue(CGImageDestinationFinalize(destination))
        return out as Data
    }

    func testAPhotoWithALocationIsSharedWithNone() throws {
        let photo = try cameraPhoto()
        let before = ShareImage.properties(photo)
        XCTAssertNotNil(before[kCGImagePropertyGPSDictionary as String], "The sample carries a location to begin with")
        XCTAssertNotNil(before[kCGImagePropertyTIFFDictionary as String])

        let shared = try XCTUnwrap(ShareImage.clean(photo))
        let after = ShareImage.properties(shared)
        let source = try XCTUnwrap(CGImageSourceCreateWithData(shared as CFData, nil))
        XCTAssertEqual(CGImageSourceGetType(source) as String?, UTType.png.identifier)
        for key in [kCGImagePropertyGPSDictionary, kCGImagePropertyExifDictionary, kCGImagePropertyTIFFDictionary, kCGImagePropertyIPTCDictionary, kCGImagePropertyExifAuxDictionary, kCGImagePropertyMakerAppleDictionary] {
            XCTAssertNil(after[key as String], "\(key) is gone")
        }
        // Nowhere in the bytes either: no metadata chunks, and none of the sample's words.
        let chunks = ShareImage.pngChunks(shared)
        XCTAssertEqual(chunks.first, "IHDR")
        XCTAssertEqual(chunks.last, "IEND")
        for chunk in ["eXIf", "tEXt", "iTXt", "zTXt", "tIME"] { XCTAssertFalse(chunks.contains(chunk), "no \(chunk) chunk (has \(chunks))") }
        XCTAssertTrue(Set(chunks).isSubset(of: ShareImage.pixelChunks), "only the image's own chunks: \(chunks)")
        XCTAssertNil(ShareImage.onlyPixels(shared.prefix(shared.count - 6)), "A cut PNG isn't passed on")
        let text = String(decoding: shared, as: UTF8.self)
        for word in ["SampleMaker", "Sample Phone", "Sample Lens", "2026:12:01", "GPS", "Exif"] { XCTAssertFalse(text.contains(word), "\(word) isn't in the picture") }
    }

    func testThePictureIsRedrawnUprightAndCapped() throws {
        // Orientation 6: stored sideways, shown rotated. The shared picture is upright, with no tag.
        let sideways = try ShareImage.clean(try cameraPhoto(orientation: 6))
        let props = ShareImage.properties(try XCTUnwrap(sideways))
        XCTAssertEqual(props[kCGImagePropertyPixelWidth as String] as? Int, 48)
        XCTAssertEqual(props[kCGImagePropertyPixelHeight as String] as? Int, 64)
        XCTAssertNil(props[kCGImagePropertyOrientation as String])

        let big = try XCTUnwrap(ShareImage.png(try picture(width: 300, height: 200)))
        let capped = try XCTUnwrap(ShareImage.clean(big, maxSide: 150))
        let cappedProps = ShareImage.properties(capped)
        XCTAssertEqual(cappedProps[kCGImagePropertyPixelWidth as String] as? Int, 150)
        XCTAssertEqual(cappedProps[kCGImagePropertyPixelHeight as String] as? Int, 100)
    }

    func testWhatIsntAPictureSharesNothing() {
        XCTAssertNil(ShareImage.clean(Data("not a picture".utf8)))
        XCTAssertNil(ShareImage.clean(Data()))
        XCTAssertEqual(ShareImage.pngChunks(Data("plain".utf8)), [])
    }
}
