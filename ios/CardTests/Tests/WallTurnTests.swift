import UIKit
import XCTest
@testable import CardHost

/// Request 590: a lock screen that isn't surely theirs gets nothing; our ink is never taken for theirs; the photo is found
/// where it sits, also under a filter.
@MainActor
final class WallTurnTests: XCTestCase {
    private var dir: URL!
    private let size = CGSize(width: 828, height: 1792)

    override func setUpWithError() throws {
        dir = FileManager.default.temporaryDirectory.appendingPathComponent("wall-\(UUID().uuidString)", isDirectory: true)
        try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
    }
    override func tearDown() { try? FileManager.default.removeItem(at: dir) }

    private func draw(_ size: CGSize, _ work: (UIGraphicsImageRendererContext) -> Void) -> UIImage {
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        format.opaque = true
        return UIGraphicsImageRenderer(size: size, format: format).image(actions: work)
    }

    /// A made-up photo: soft hills of colour, the same for the same seed.
    private func photo(_ seed: UInt64, _ size: CGSize = CGSize(width: 1200, height: 1600)) -> UIImage {
        var s = seed &* 0x9E37_79B9_7F4A_7C15 | 1
        func next() -> CGFloat { s ^= s << 13; s ^= s >> 7; s ^= s << 17; return CGFloat(s % 10_000) / 10_000 }
        return draw(size) { r in
            UIColor(hue: next(), saturation: 0.4, brightness: 0.7, alpha: 1).setFill()
            r.fill(CGRect(origin: .zero, size: size))
            for _ in 0..<70 {
                UIColor(hue: next(), saturation: 0.2 + next() * 0.6, brightness: 0.15 + next() * 0.85, alpha: 0.8).setFill()
                let w = size.width * (0.05 + next() * 0.28)
                r.cgContext.fillEllipse(in: CGRect(x: next() * size.width - w / 2, y: next() * size.height - w / 2, width: w, height: w * (0.5 + next())))
            }
        }
    }

    /// What Apple gives: half the size, a clock and widgets on it, a filter over all of it if there's one.
    private func look(_ wallpaper: UIImage, _ filter: WallStyle? = nil) -> UIImage {
        let under = filter?.over(wallpaper) ?? wallpaper
        let made = draw(CGSize(width: 414, height: 896)) { r in
            under.draw(in: CGRect(x: 0, y: 0, width: 414, height: 896))
            NSString("9:41").draw(at: CGPoint(x: 90, y: 110), withAttributes: [.font: UIFont.boldSystemFont(ofSize: 110), .foregroundColor: UIColor.white])
            UIColor(white: 1, alpha: 0.6).setFill()
            r.cgContext.fillEllipse(in: CGRect(x: 40, y: 240, width: 72, height: 72))
            r.cgContext.fillEllipse(in: CGRect(x: 130, y: 240, width: 72, height: 72))
        }
        return UIImage(data: made.jpegData(compressionQuality: 0.8)!)!
    }

    private let grey = WallStyle(steps: (0..<17).map { let v = Float($0) / 16; return [v, v, v] })
    private let duo = WallStyle(steps: (0..<17).map { let v = Float($0) / 16; return [0.15 + v * 0.8, 0.05 + v * 0.65, 0.35 + v * 0.45] })
    private let wash = WallStyle(mix: [[0.55, 0.2, 0.1, 0.12], [0.1, 0.5, 0.1, 0.05], [0.1, 0.2, 0.6, 0.1]])

    private let drawing: LoveNoteDrawing = {
        var strokes: [[Int]] = []
        for i in 0..<8 { strokes.append([3, 1, 80, 200 + i * 230, 400, 40, 2, 420, -30, 2]) }
        return LoveNoteDrawing(["v": 1, "w": 1000, "h": 2164, "on": "lock", "strokes": strokes])!
    }()

    private func say(yes wallpaper: UIImage, _ filter: WallStyle? = nil) throws {
        XCTAssertEqual(WallTurn.take(look(wallpaper, filter), in: dir), .first, "the first run sets nothing")
        try wallpaper.jpegData(compressionQuality: 0.95)!.write(to: XCTUnwrap(ScreenPhoto.file("lock", in: dir)))
        XCTAssertTrue(WallTurn.yes(in: dir))
    }
    private func cut(_ seed: UInt64) -> UIImage { ScreenPhoto.picture(photo(seed), size: size) }

    func testAChangedLockScreenGetsNothing() throws {
        let mine = cut(1)
        try say(yes: mine)
        XCTAssertEqual(WallTurn.take(look(mine), in: dir), .theirs(styled: false))
        for seed in 2..<30 { XCTAssertEqual(WallTurn.take(look(cut(UInt64(seed))), in: dir), .other(ask: true), "\(seed)") }
        // The same photo, moved and larger: their own doing too.
        let moved = ScreenPhoto.piece(of: photo(1).cgImage!, CGRect(x: 0.3, y: 0.2, width: 0.43, height: 0.7), size: size)
        XCTAssertEqual(WallTurn.take(look(moved), in: dir), .other(ask: true))
        // Asked about once.
        WallTurn.asked(in: dir)
        XCTAssertEqual(WallTurn.take(look(moved), in: dir), .other(ask: false))
        // A Focus is over: theirs again.
        XCTAssertEqual(WallTurn.take(look(mine), in: dir), .theirs(styled: false))
    }

    func testInDoubtNothing() throws {
        let mine = cut(1)
        try say(yes: mine)
        let black = draw(CGSize(width: 414, height: 896)) { r in UIColor.black.setFill(); r.fill(CGRect(x: 0, y: 0, width: 414, height: 896)) }
        XCTAssertEqual(WallTurn.take(black, in: dir), .unclear)
        let kept = try XCTUnwrap(WallTurn.lookFile(in: dir)), before = try Data(contentsOf: kept)
        _ = WallTurn.take(black, in: dir)
        XCTAssertEqual(try Data(contentsOf: kept), before)
        WallTurn.forget(in: dir)
        XCTAssertEqual(WallTurn.take(look(mine), in: dir), .first, "put back: there's no yes any more")
    }

    func testOurInkIsKnownAndNeverKeptAsTheirs() throws {
        let mine = cut(4)
        try say(yes: mine)
        let file = try XCTUnwrap(ScreenPhoto.file("lock", in: dir)), clean = try Data(contentsOf: file)
        let painted = ScreenPhoto.picture(mine, size: size, drawing: drawing)
        ScreenPhoto.handedOver(painted, for: "lock", in: dir)
        let kept = try Data(contentsOf: XCTUnwrap(WallTurn.lookFile(in: dir)))
        XCTAssertEqual(WallTurn.take(look(painted), in: dir), .theirs(styled: false))
        XCTAssertEqual(WallTurn.take(look(mine), in: dir), .theirs(styled: false), "wiped off")
        XCTAssertEqual(WallTurn.take(look(painted, grey), in: dir), .theirs(styled: false), "the ink grey, as the photo")
        XCTAssertEqual(try Data(contentsOf: file), clean)
        XCTAssertEqual(try Data(contentsOf: XCTUnwrap(WallTurn.lookFile(in: dir))), kept)
        // Another picture with the same drawing on it isn't theirs.
        XCTAssertEqual(WallTurn.take(look(ScreenPhoto.picture(cut(9), size: size, drawing: drawing)), in: dir), .other(ask: true))
    }

    func testTheFilterIsFollowed() throws {
        for (name, filter) in [("grey", grey), ("duo", duo), ("wash", wash)] {
            let mine = cut(5)
            try say(yes: mine, filter)
            XCTAssertEqual(WallTurn.take(look(mine, filter), in: dir), .theirs(styled: false), name)
            var state = WallTurn.state(in: dir)
            XCTAssertTrue(state.offer, name)
            (state.answered, state.want) = (true, true)
            WallTurn.save(state, in: dir)
            XCTAssertEqual(WallTurn.take(look(mine, filter), in: dir), .theirs(styled: false), "\(name): still on")
            // Swiped to natural: ours goes into the photo.
            XCTAssertEqual(WallTurn.take(look(mine), in: dir), .theirs(styled: true), name)
            let style = try XCTUnwrap(WallTurn.state(in: dir).style)
            let ours = style.over(mine)
            let a = try XCTUnwrap(WallSmall(XCTUnwrap(ours.cgImage), w: 52, h: 112)), b = try XCTUnwrap(WallSmall(XCTUnwrap(filter.over(mine).cgImage), w: 52, h: 112))
            XCTAssertLessThan(WallStyle.apart(a, b), 0.03, "\(name): as it looked before")
            ScreenPhoto.handedOver(ScreenPhoto.picture(ours, size: size, drawing: drawing), for: "lock", in: dir)
            XCTAssertEqual(WallTurn.take(look(ScreenPhoto.picture(ours, size: size, drawing: drawing)), in: dir), .theirs(styled: true), name)
            WallTurn.forget(in: dir)
        }
        let plain = cut(5)
        try say(yes: plain)
        _ = WallTurn.take(look(plain), in: dir)
        XCTAssertFalse(WallTurn.state(in: dir).offer, "no filter, no question")
    }

    func testAPhotoIsPlacedByTheLook() throws {
        for (seed, piece, filter) in [(11, CGRect(x: 0.19, y: 0, width: 0.6161, height: 1), nil), (12, CGRect(x: 0.3, y: 0.15, width: 0.4313, height: 0.7), grey), (13, CGRect(x: 0.05, y: 0.4, width: 0.3081, height: 0.5), duo)] as [(UInt64, CGRect, WallStyle?)] {
            let whole = photo(seed)
            let wanted = try XCTUnwrap(WallMatch.Wanted(look(ScreenPhoto.piece(of: whole.cgImage!, piece, size: size), filter)))
            let found = try XCTUnwrap(WallMatch.place(wanted, whole.cgImage!))
            XCTAssertTrue(found.is.sure, "\(seed) \(found)")
            for (a, b) in [(found.cut.minX, piece.minX), (found.cut.minY, piece.minY), (found.cut.width, piece.width), (found.cut.height, piece.height)] { XCTAssertEqual(a, b, accuracy: 0.006, "\(seed)") }
            for other in 20..<32 {
                if let no = WallMatch.place(wanted, photo(UInt64(other)).cgImage!) { XCTAssertFalse(no.is.likely, "\(seed) isn't \(other)") }
            }
        }
    }

    func testAnotherPhotoGivenForTheCanvasIsNeverSet() throws {
        let mine = cut(1)
        try say(yes: mine)
        XCTAssertTrue(WallTurn.stillFits(in: dir))
        try cut(2).jpegData(compressionQuality: 0.95)!.write(to: XCTUnwrap(ScreenPhoto.file("lock", in: dir)))
        XCTAssertFalse(WallTurn.stillFits(in: dir))
        XCTAssertEqual(WallTurn.take(look(mine), in: dir), .first)
    }

    func testTheLockScreensPhotoStandsForBoth() throws {
        XCTAssertNil(ScreenPhoto.source("home", in: dir))
        try cut(1).jpegData(compressionQuality: 0.9)!.write(to: XCTUnwrap(ScreenPhoto.file("lock", in: dir)))
        XCTAssertEqual(ScreenPhoto.source("home", in: dir), ScreenPhoto.file("lock", in: dir))
    }
}
