import Ilov3uKit
import XCTest

/// Received photos and videos under Sensitive Content Warnings (phase 6b, guideline 1.2).
final class SensitiveMediaTests: XCTestCase {
    final class Analyzer: SensitivityAnalyzing {
        let isOn: Bool
        let sensitive: Bool
        let fails: Bool
        var asked: [String] = []
        init(on: Bool, sensitive: Bool = false, fails: Bool = false) {
            isOn = on
            self.sensitive = sensitive
            self.fails = fails
        }
        struct Failed: Error {}
        func isSensitive(image: URL) async throws -> Bool {
            asked.append("image")
            if fails { throw Failed() }
            return sensitive
        }
        func isSensitive(video: URL) async throws -> Bool {
            asked.append("video")
            if fails { throw Failed() }
            return sensitive
        }
    }

    let file = URL(fileURLWithPath: "/dev/null")

    func testOffNothingIsAnalysedAndEverythingShows() async {
        let off = Analyzer(on: false, sensitive: true)
        let image = await SensitiveMedia.verdict(kind: .image, received: true, file: file, analyzer: off)
        let video = await SensitiveMedia.verdict(kind: .video, received: true, file: file, analyzer: off)
        XCTAssertEqual([image, video], [.show, .show])
        XCTAssertEqual(off.asked, [], "with the setting off nothing is analysed")
    }

    func testOnASensitivePhotoOrVideoFromThePartnerIsBlurred() async {
        let on = Analyzer(on: true, sensitive: true)
        let image = await SensitiveMedia.verdict(kind: .image, received: true, file: file, analyzer: on)
        let video = await SensitiveMedia.verdict(kind: .video, received: true, file: file, analyzer: on)
        XCTAssertEqual([image, video], [.blur, .blur])
        XCTAssertEqual(on.asked, ["image", "video"])
    }

    func testOnAnythingElseShows() async {
        let clean = Analyzer(on: true, sensitive: false)
        let notSensitive = await SensitiveMedia.verdict(kind: .image, received: true, file: file, analyzer: clean)
        XCTAssertEqual(notSensitive, .show)
        let flagged = Analyzer(on: true, sensitive: true)
        let own = await SensitiveMedia.verdict(kind: .image, received: false, file: file, analyzer: flagged)
        XCTAssertEqual(own, .show, "one's own photos aren't analysed")
        let voice = await SensitiveMedia.verdict(kind: .other, received: true, file: file, analyzer: flagged)
        XCTAssertEqual(voice, .show, "a voice note isn't analysed")
        XCTAssertEqual(flagged.asked, [])
    }

    func testOnAFailedAnalysisBlursWithATapToView() async {
        let failing = Analyzer(on: true, fails: true)
        let verdict = await SensitiveMedia.verdict(kind: .video, received: true, file: file, analyzer: failing)
        XCTAssertEqual(verdict, .blur)
    }

    func testKindsFromTheFilesType() {
        XCTAssertEqual(SensitiveMedia.kind(mime: "image/jpeg"), .image)
        XCTAssertEqual(SensitiveMedia.kind(mime: "VIDEO/mp4"), .video)
        XCTAssertEqual(SensitiveMedia.kind(mime: "audio/mp4"), .other)
        XCTAssertEqual(SensitiveMedia.kind(mime: nil), .other)
    }
}
