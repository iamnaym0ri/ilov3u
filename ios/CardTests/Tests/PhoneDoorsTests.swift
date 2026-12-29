import UIKit
import WeatherKit
import XCTest
@testable import CardHost

/// Request 542: what the doors say, the weather in few words, the mornings, a drawing put on the screen by hand.
final class PhoneDoorsTests: XCTestCase {
    private let now = Date(timeIntervalSince1970: 1_800_000_000)

    func testTheCardsDoor() {
        XCTAssertEqual(DoorRules.card(canStart: false, enabled: true, token: true), "none")
        XCTAssertEqual(DoorRules.card(canStart: true, enabled: false, token: true), "off")
        XCTAssertEqual(DoorRules.card(canStart: true, enabled: true, token: false), "wait")
        XCTAssertEqual(DoorRules.card(canStart: true, enabled: true, token: true), "on")
    }

    func testOfTwoCardsTheSameOneStaysWhoeverLooks() {
        XCTAssertEqual(DoorRules.stays([("a", now), ("b", now.addingTimeInterval(1))]), "b")
        XCTAssertEqual(DoorRules.stays([("b", now.addingTimeInterval(1)), ("a", now)]), "b")
        XCTAssertEqual(DoorRules.stays([("a", now), ("b", now)]), DoorRules.stays([("b", now), ("a", now)]))
        XCTAssertEqual(DoorRules.stays([("a", nil), ("b", now)]), "b")
        XCTAssertNil(DoorRules.stays([]))
    }

    /// Request 568: only an explicit no blocks; quiet hours only while they sleep; no card, no silence.
    func testWhenADrawingGetsItsCard() {
        DrawnPrefs.forget()
        defer { DrawnPrefs.forget() }
        func card(_ quiet: Bool = false, on screen: String? = "lock") -> Bool { DrawnPrefs.card(on: screen, quiet: quiet, now: now) }
        XCTAssertTrue(card(), "never touched is a yes")
        XCTAssertFalse(card(on: nil), "a love note has no card")
        DrawnPrefs.on = true
        XCTAssertTrue(card())
        XCTAssertFalse(card(true), "quiet, and never used here")
        DrawnPrefs.usedAt = now.addingTimeInterval(-31 * 60)
        XCTAssertFalse(card(true))
        DrawnPrefs.usedAt = now.addingTimeInterval(-29 * 60)
        XCTAssertTrue(card(true), "quiet, but awake")
        DrawnPrefs.cardsRefused = true
        XCTAssertFalse(card(), "Live Activities are off")
        DrawnPrefs.cardsRefused = false
        DrawnPrefs.on = false
        XCTAssertFalse(card())
        XCTAssertFalse(card(true))
    }

    /// Request 597: a phone that once ran the wallpaper Shortcut (builds 20 to 27) gets the card again, whatever they left there.
    func testAPhoneThatOnceRanTheShortcutHasItsCard() throws {
        DrawnPrefs.forget()
        defer { DrawnPrefs.forget() }
        let kept = try XCTUnwrap(DrawnPrefs.defaults)
        // As build 27 left them while drawings went onto the wallpaper: it ran, just now, and every drawing was taken.
        for key in ["wallpaperRan", "wallpaperSeen"] { kept.set(now.addingTimeInterval(-5), forKey: key) }
        kept.set(now.addingTimeInterval(-60), forKey: "drawnCame")
        kept.set(["lock": "an-item"], forKey: "wallpaperPainted")
        XCTAssertTrue(DrawnPrefs.card(on: "lock", quiet: false, now: now))
        DrawnPrefs.usedAt = now
        XCTAssertTrue(DrawnPrefs.card(on: "lock", quiet: true, now: now))
        kept.set(true, forKey: "wallOff")
        XCTAssertTrue(DrawnPrefs.card(on: "lock", quiet: false, now: now))
        DrawnPrefs.on = false
        XCTAssertFalse(DrawnPrefs.card(on: "lock", quiet: false, now: now), "their own no still counts")
        DrawnPrefs.forget()
        for key in DrawnPrefs.retired { XCTAssertNil(kept.object(forKey: key), key) }
    }

    /// The photos behind the widgets stay; the Shortcut's own pictures of the lock screen go (LoveNotes.keepScreens).
    func testWhatTheShortcutKeptGoes() {
        for ours in ["wallpaper-lock.jpg", "wallpaper-home.jpg", "wallpaper-home-small-topLeft.jpg"] { XCTAssertTrue(LoveNotes.isPhoto(ours), ours) }
        for old in ["wallpaper-look.jpg", "wallpaper-look-yes.jpg", "wallpaper-state.json", "wallpaper-inked-lock.png", "wallpaper-inked-home.png"] { XCTAssertFalse(LoveNotes.isPhoto(old), old) }
    }

    func testADeadStartToken() {
        XCTAssertTrue(LiveStart.dead(Data(#"{"started":false,"reason":"apple","dead":true}"#.utf8)))
        XCTAssertFalse(LiveStart.dead(Data(#"{"started":false,"reason":"apple"}"#.utf8)))
        XCTAssertFalse(LiveStart.dead(nil))
    }

    func testASwipe() {
        let long = now.addingTimeInterval(-90_000)
        XCTAssertTrue(DoorRules.swiped(since: now.addingTimeInterval(-3600), booted: long, now: now))
        XCTAssertFalse(DoorRules.swiped(since: now.addingTimeInterval(-3600), booted: now.addingTimeInterval(-60), now: now), "started again")
        XCTAssertFalse(DoorRules.swiped(since: now.addingTimeInterval(-8 * 3600), booted: long, now: now), "iOS ended it")
    }

    func testTheSkyInFewWords() {
        let words = Set(["clear", "partly", "cloud", "fog", "drizzle", "rain", "storm", "snow", "sleet"])
        XCTAssertEqual(Set(WeatherCondition.allCases.map(WeatherWords.sky)), words, "every word is used, and no other")
        let some: [(WeatherCondition, String)] = [(.mostlyClear, "clear"), (.mostlyCloudy, "cloud"), (.haze, "fog"), (.heavyRain, "rain"), (.hurricane, "storm"), (.flurries, "snow"), (.wintryMix, "sleet")]
        for (condition, word) in some { XCTAssertEqual(WeatherWords.sky(condition), word) }
        XCTAssertEqual([0, 11.9, 12, 30, 50, 120].map(WeatherWords.wind), [0, 0, 1, 2, 3, 3])
    }

    private var calendar: Calendar {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(identifier: "Europe/Berlin")!
        return calendar
    }
    private func day(_ day: Int, _ before: Double, _ warmest: Double) -> Mornings.Day {
        .init(day: DateComponents(year: 2027, month: 1, day: day), beforeNoon: before, warmest: warmest)
    }
    private func plan(_ days: [Mornings.Day], quiet: Mornings.Quiet? = nil, next: (Int, Int) = (0, 0), at hour: Int = 12) -> [Mornings.Plan] {
        let now = calendar.date(from: DateComponents(year: 2027, month: 1, day: 1, hour: hour))!
        return Mornings.plan(days, quiet: quiet, next: (cold: next.0, hot: next.1), lines: (cold: 6, hot: 6), calendar: calendar, now: now)
    }

    func testTheMornings() {
        let found = plan([day(2, 5, 9), day(3, 5.1, 29.9), day(4, 18, 30)], next: (5, 2))
        XCTAssertEqual(found.map(\.id), ["morning-2027-01-02", "morning-2027-01-04"])
        XCTAssertEqual(found.map(\.hot), [false, true])
        XCTAssertEqual(found.map(\.line), [5, 2])
        XCTAssertEqual(calendar.dateComponents([.hour, .minute], from: found[0].at), DateComponents(hour: 7, minute: 45))
        XCTAssertEqual(plan([day(2, 1, 1), day(3, 1, 1), day(4, 1, 1)], next: (5, 0)).map(\.line), [5, 0, 1], "the next line each time")
        XCTAssertEqual(plan([day(1, 0, 0)]).count, 0, "today's is over")
        XCTAssertEqual(plan([day(1, 0, 0)], at: 6).count, 1)
    }

    func testQuietHoursWin() {
        XCTAssertEqual(plan([day(2, 0, 0)], quiet: .init(start: "22:00", end: "08:00")).count, 0)
        XCTAssertEqual(plan([day(2, 0, 0)], quiet: .init(start: "22:00", end: "07:45")).count, 1, "over at 7:45")
        XCTAssertTrue(Mornings.inQuiet(.init(start: "07:00", end: "09:00")))
        XCTAssertFalse(Mornings.inQuiet(.init(start: "09:00", end: "07:00")))
        XCTAssertFalse(Mornings.inQuiet(.init(start: "x", end: "")))
    }

    func testADrawingPutOnTheScreenByHand() throws {
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent("now-\(UUID().uuidString)", isDirectory: true)
        DrawnCards.testFolder = dir
        defer { DrawnCards.testFolder = nil; try? FileManager.default.removeItem(at: dir) }
        let raw: [String: Any] = ["v": 1, "w": 1000, "h": 2174, "on": "lock", "strokes": [[3, 0, 100, 100, 50, 50, 2]]]
        XCTAssertTrue(DrawnNow.put("again", drawing: raw, until: now.addingTimeInterval(120), now: now))
        XCTAssertEqual(DrawnNow.read(now: now)?.item, "again")
        DrawnCards.purge(now: now)
        DrawnCards.forgetAll()
        XCTAssertNotNil(DrawnNow.read(now: now), "the cards' tidying leaves it")
        XCTAssertNil(DrawnNow.read(now: now.addingTimeInterval(121)), "over")
        XCTAssertFalse(DrawnNow.put("a", drawing: ["strokes": []]))
        DrawnNow.forget()
        XCTAssertNil(DrawnNow.read(now: now))
    }

    func testTheSoftEdge() throws {
        XCTAssertEqual((0..<8).map(LoveNoteDrawing.edgeColor), [0, 1, 2, 3, 4, 5, 6, 7].map { $0 == 4 || $0 == 6 ? 0x3A162A : 0xFFFAF4 })
        // One straight thick line on grey: the ink in the middle, lighter beside it, grey further out.
        let drawing = try XCTUnwrap(LoveNoteDrawing(["v": 1, "w": 1000, "h": 1000, "on": "lock", "strokes": [[3, 0, 100, 500, 400, 0, 2, 400, 0, 2]]]))
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        let size = CGSize(width: 1000, height: 1000)
        let image = UIGraphicsImageRenderer(size: size, format: format).image { context in
            UIColor(white: 0.5, alpha: 1).setFill()
            context.fill(CGRect(origin: .zero, size: size))
            drawing.paint(in: context.cgContext, box: CGRect(origin: .zero, size: size), rect: CGRect(origin: .zero, size: size))
        }
        let shot = XCTAttachment(image: image)
        shot.lifetime = .keepAlways
        add(shot)
        func grey(_ y: Int) throws -> Int {
            let cut = try XCTUnwrap(image.cgImage?.cropping(to: CGRect(x: 500, y: y, width: 1, height: 1)))
            var pixel = [UInt8](repeating: 0, count: 4)
            let context = try XCTUnwrap(CGContext(data: &pixel, width: 1, height: 1, bitsPerComponent: 8, bytesPerRow: 4, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue))
            context.draw(cut, in: CGRect(x: 0, y: 0, width: 1, height: 1))
            return Int(pixel[2])
        }
        let row = try (0..<60).map { try grey(500 + $0) }
        XCTAssertTrue(row.contains { (140...165).contains($0) }, "the wide faint edge: \(row)")
        XCTAssertTrue(row.contains { (166...200).contains($0) }, "the near one: \(row)")
        XCTAssertEqual(row[59], row[50], "and nothing further out")
    }
}
