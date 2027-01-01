import CoreGraphics
import XCTest
@testable import CardHost

/// Round 13: what the app's full-screen viewer goes by. The same numbers are asked of the page's own viewer
/// (scripts/test-viewer.mjs), so the two stay alike.
final class ViewerRulesTests: XCTestCase {
    private let screen = CGSize(width: 393, height: 852)

    private func same(_ a: CGRect, _ b: CGRect, file: StaticString = #filePath, line: UInt = #line) {
        for (x, y) in [(a.minX, b.minX), (a.minY, b.minY), (a.width, b.width), (a.height, b.height)] { XCTAssertEqual(x, y, accuracy: 0.05, file: file, line: line) }
    }

    func testAPictureTakesTheWholeScreenItCan() {
        let foot = ViewerRules.foot(many: false)
        XCTAssertEqual(foot, 58)
        XCTAssertEqual(ViewerRules.foot(many: true), 112)
        same(ViewerRules.place(CGSize(width: 1200, height: 900), in: screen, top: 59, bottom: 34, foot: foot), CGRect(x: 0, y: 278.625, width: 393, height: 294.75))
        same(ViewerRules.place(CGSize(width: 600, height: 750), in: screen, top: 59, bottom: 34, foot: foot), CGRect(x: 0, y: 180.375, width: 393, height: 491.25))
        // On a small phone one would go under the strip while there's room above: it moves up by that, never under the bar.
        let small = CGSize(width: 375, height: 667)
        same(ViewerRules.place(CGSize(width: 600, height: 750), in: small, top: 20, bottom: 0, foot: 112), CGRect(x: 0, y: 86.25, width: 375, height: 468.75))
        same(ViewerRules.place(CGSize(width: 600, height: 800), in: small, top: 20, bottom: 0, foot: 112), CGRect(x: 0, y: 76, width: 375, height: 500))
        same(ViewerRules.place(CGSize(width: 720, height: 1280), in: small, top: 20, bottom: 0, foot: 112), CGRect(x: 0, y: 0.17, width: 375, height: 666.67))
        // A tall one fills the screen and goes on under both.
        same(ViewerRules.place(CGSize(width: 1080, height: 2340), in: screen, top: 59, bottom: 34, foot: foot), CGRect(x: 0, y: 0.25, width: 393, height: 851.5))
        // No size, no screen: never a crash or a number that isn't one.
        same(ViewerRules.place(.zero, in: screen, top: 0, bottom: 0, foot: 0), CGRect(origin: .zero, size: screen))
    }

    func testAPictureSaidToHaveAnotherShapeStandsAsItIs() {
        let said = CGSize(width: 600, height: 1500)
        XCTAssertEqual(ViewerRules.shape(said, real: CGSize(width: 1200, height: 1500)), CGSize(width: 1200, height: 1500))
        XCTAssertEqual(ViewerRules.shape(said, real: CGSize(width: 201, height: 500)), said, "a small one is never quite the same")
        XCTAssertEqual(ViewerRules.shape(said, real: .zero), said)
    }

    func testTwoTapsFillTheScreen() {
        XCTAssertEqual(ViewerRules.near(CGSize(width: 393, height: 294.75), in: screen), 852 / 294.75, accuracy: 0.001)
        XCTAssertEqual(ViewerRules.near(CGSize(width: 393, height: 851.5), in: screen), 2.5)
        XCTAssertEqual(ViewerRules.near(CGSize(width: 393, height: 100), in: screen), 2.5)
        XCTAssertEqual(ViewerRules.most(0.33), 2 / 0.33, accuracy: 0.001)
        XCTAssertEqual(ViewerRules.most(1), 5)
        XCTAssertEqual(ViewerRules.most(0), 5)
    }

    func testZoomedItGoesFromItsPlaceToTheMiddle() {
        let place = CGRect(x: 0, y: 290, width: 393, height: 295)
        XCTAssertEqual(ViewerRules.inset(place, zoom: 1, in: screen).y, 290, accuracy: 0.01)
        XCTAssertEqual(ViewerRules.inset(place, zoom: 3, in: screen).y, 0)
        XCTAssertEqual(ViewerRules.inset(place, zoom: 0.8, in: screen).x, (393 - 393 * 0.8) / 2, accuracy: 0.01)
    }

    func testWhenAPullLetsGo() {
        XCTAssertTrue(ViewerRules.letsGo(by: 150, speed: 0))
        XCTAssertTrue(ViewerRules.letsGo(by: -150, speed: -100))
        XCTAssertFalse(ViewerRules.letsGo(by: 150, speed: -900), "a flick back keeps it")
        XCTAssertTrue(ViewerRules.letsGo(by: 40, speed: 900))
        XCTAssertFalse(ViewerRules.letsGo(by: 40, speed: 200))
        XCTAssertFalse(ViewerRules.letsGo(by: 5, speed: 2000))
        XCTAssertEqual(ViewerRules.dark(by: 0, height: 852), 1)
        XCTAssertEqual(ViewerRules.dark(by: -600, height: 852), 0)
    }

    func testTheClock() {
        XCTAssertEqual(ViewerRules.clock(0), "0:00")
        XCTAssertEqual(ViewerRules.clock(74.9), "1:14")
        XCTAssertEqual(ViewerRules.clock(3725), "1:02:05")
        XCTAssertEqual(ViewerRules.clock(.nan), "0:00")
        XCTAssertEqual(ViewerRules.clock(-3), "0:00")
    }

    func testThePagesAddresses() {
        let id = "0b1f7c1e-9d53-4a27-8b6e-0f1f2a3b4c5d"
        func at(_ text: String) -> MediaAddress? { MediaAddress(URL(string: text)) }
        XCTAssertEqual(at("ilov3u-media://item/\(id)"), .item(id: id, role: "full", part: 0))
        XCTAssertEqual(at("ilov3u-media://item/\(id)/thumb/3"), .item(id: id, role: "thumb", part: 3))
        XCTAssertEqual(at("ilov3u-media://item/\(id)/calm"), .item(id: id, role: "calm", part: 0))
        XCTAssertEqual(at("ilov3u-media://item/\(id)/else/900"), .item(id: id, role: "full", part: 63))
        XCTAssertEqual(at("ilov3u-media://stage/ab_12-x/thumb"), .stage(id: "ab_12-x", role: "thumb"))
        XCTAssertEqual(at("ilov3u-media://stage/ab_12-x/calm"), .stage(id: "ab_12-x", role: "full"))
        for odd in ["ilov3u-media://item/not-an-id/full", "ilov3u-media://stage/a.b/full", "ilov3u-media://stage/", "ilov3u-media://other/\(id)", "https://item/\(id)/full"] { XCTAssertNil(at(odd), odd) }
        XCTAssertNil(MediaAddress(nil))
    }

    func testAFilmIsHandedOutInPieces() {
        let mb: UInt64 = 1024 * 1024
        XCTAssertEqual(MediaRange.answer(nil, size: 5 * mb, film: true), .whole)
        XCTAssertEqual(MediaRange.answer(nil, size: 60 * mb, film: true), .tooLarge)
        XCTAssertEqual(MediaRange.answer(nil, size: 60 * mb, film: false), .whole)
        XCTAssertEqual(MediaRange.answer("bytes=0-", size: 60 * mb, film: true), .part(from: 0, to: 2 * mb - 1))
        XCTAssertEqual(MediaRange.answer("bytes=0-1", size: 60 * mb, film: true), .part(from: 0, to: 1))
        XCTAssertEqual(MediaRange.answer("bytes=100-900", size: 500, film: false), .part(from: 100, to: 499))
        XCTAssertEqual(MediaRange.answer("bytes=-100", size: 500, film: false), .part(from: 400, to: 499))
        XCTAssertEqual(MediaRange.answer("bytes=500-", size: 500, film: false), .outside)
        XCTAssertEqual(MediaRange.answer("bytes=-0", size: 500, film: false), .outside)
        XCTAssertEqual(MediaRange.answer("bytes=-", size: 500, film: false), .whole)
        XCTAssertEqual(MediaRange.answer("lines=1-2", size: 500, film: false), .whole)
        XCTAssertEqual(MediaRange.answer("bytes=0-", size: 0, film: true), .whole)
    }

    func testOneLongFilmDoesntPutOutThePictures() {
        let mb: UInt64 = 1024 * 1024
        func one(_ name: String, _ size: UInt64, _ used: Double) -> MediaBudget.Kept { MediaBudget.Kept(name: name, size: size * mb, used: Date(timeIntervalSince1970: used)) }
        XCTAssertEqual(MediaBudget.out([one("a", 5, 1), one("film", 650, 2)], busy: []), [])
        XCTAssertEqual(MediaBudget.out([one("a", 5, 1), one("old", 400, 2), one("new", 400, 3)], busy: []), ["old"])
        XCTAssertEqual(MediaBudget.out([one("old", 400, 2), one("new", 400, 3)], busy: ["old"]), ["new"], "what's on screen stays")
        let many = (0..<40).map { one("p\($0)", 10, Double($0)) }
        XCTAssertEqual(MediaBudget.out(many, busy: []), (0..<10).map { "p\($0)" })
    }

    func testNames() {
        XCTAssertEqual(MediaName.ending("image/JPEG; x=1", film: false), "jpg")
        XCTAssertEqual(MediaName.ending("video/quicktime", film: true), "mov")
        XCTAssertEqual(MediaName.ending("", film: true), "mp4")
        XCTAssertEqual(MediaName.film("application/octet-stream"), "video/mp4")
        XCTAssertEqual(MediaName.safe("../../a b/ü.png"), "abpng")
        XCTAssertEqual(MediaName.safe(nil), "ilov3u")
    }

    func testWhatThePageSays() throws {
        let around = ViewerAround([
            "about": ["who": "mochi", "when": "today, 4:16 pm"],
            "actions": ["main": [["id": "heart", "icon": "heart", "label": "love it", "on": true], ["label": "no id"]], "more": [["id": "delete", "label": "delete", "danger": true, "ask": "delete it?"]]],
            "place": ["x": 10, "y": 20.5, "w": 100, "h": 60, "r": 80],
        ])
        XCTAssertEqual(around.who, "mochi")
        XCTAssertEqual(around.words, "")
        XCTAssertEqual(around.main.map(\.id), ["heart"])
        XCTAssertEqual(around.main.first?.on, true)
        XCTAssertEqual(around.more.first?.ask, "delete it?")
        let tile = try XCTUnwrap(around.tile)
        XCTAssertEqual(tile.rect, CGRect(x: 10, y: 20.5, width: 100, height: 60))
        XCTAssertEqual(tile.radius, 30)
        XCTAssertNil(ViewerTile(["x": 0, "y": 0, "w": 2, "h": 2]))
        XCTAssertEqual(ViewerAround([:]), ViewerAround())

        let film = ViewerSlide(["type": "video", "src": "ilov3u-media://stage/a/full", "thumb": "file:///etc/hosts", "width": 1280, "height": 720, "duration": 74])
        XCTAssertTrue(film.isFilm)
        XCTAssertNil(film.thumb, "only our own addresses, and the web's")
        XCTAssertEqual(film.spoken(1, of: 3), "video, 1:14, 2 of 3")
        XCTAssertEqual(ViewerSlide([:]).size, CGSize(width: 1080, height: 1080))
    }

    func testTheIconsLines() {
        XCTAssertEqual(ViewerLines.steps("M1 2 H5 V6 L7 8 Z"), [.move(CGPoint(x: 1, y: 2)), .line(CGPoint(x: 5, y: 2)), .line(CGPoint(x: 5, y: 6)), .line(CGPoint(x: 7, y: 8)), .close])
        XCTAssertEqual(ViewerLines.steps("M0 0 C1 1 2 2 3 3")?.count, 2)
        XCTAssertNil(ViewerLines.steps("M0 0 A1 1 0 0 1 2 2"))
        XCTAssertNil(ViewerLines.steps("M0"))
    }
}
