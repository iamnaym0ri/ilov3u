import Ilov3uKit
import UIKit
import XCTest
@testable import CardHost

/// The widget "latest from them": which item it shows and what never gets there (Shared/LatestFromThem.swift), a photo's one small copy, and
/// when its words about the time change (Widgets/Latest/LatestTime.swift).
final class LatestFromThemTests: XCTestCase {
    private let now = Date(timeIntervalSince1970: 1_800_000_000)
    private let strokes: [[Int]] = [[2, 0, 200, 200, 100, 0, 5, 0, 100, 5]]
    private let still: [String: Any] = ["type": "image", "part": 0]
    private var dir: URL!

    override func setUp() {
        dir = FileManager.default.temporaryDirectory.appendingPathComponent("latest-tests-\(UUID().uuidString)", isDirectory: true)
        LatestFromThem.testFolder = dir
    }

    override func tearDown() {
        LatestFromThem.testFolder = nil
        try? FileManager.default.removeItem(at: dir)
    }

    /// One store record, `ago` minutes old, as `itemsWhere` gives it.
    private func item(_ kind: String, _ body: [String: Any]?, ago: Int64 = 10, media: String? = nil, mine: Bool = false, state: String = "open",
                      visibleAt: Int64? = nil, viewOnce: Bool = false, place: UInt64 = 1) -> CoreItem {
        let json = body.map { String(decoding: try! JSONSerialization.data(withJSONObject: $0), as: UTF8.self) }
        let at = Int64(now.timeIntervalSince1970) - ago * 60
        return CoreItem(id: UUID().uuidString.lowercased(), version: 1, kind: kind, body: json, media: media, mine: mine, authorDevice: "device-a", state: state,
                        visibleAt: visibleAt, viewOnce: viewOnce, teaser: nil, createdAt: at, updatedAt: at, place: place)
    }

    /// A message's files: (part, mime), each with its small picture.
    private func files(_ list: [(Int, String)]) -> String {
        let entries = list.flatMap { part, mime -> [[String: Any]] in
            let ref: [String: Any] = ["key": "k", "hash": "h", "size": 30_000, "sealed_size": 32_768]
            return [["object": "full-\(part)", "role": "full", "part": part, "mime": mime, "ref": ref], ["object": "thumb-\(part)", "role": "thumb", "part": part, "mime": "image/jpeg", "ref": ref]]
        }
        return String(decoding: try! JSONSerialization.data(withJSONObject: ["files": entries]), as: UTF8.self)
    }

    private func photo(_ more: [String: Any] = [:], ago: Int64 = 10, viewOnce: Bool = false, state: String = "open") -> CoreItem {
        let plain: [String: Any] = ["type": "image", "album": [still]], body = plain.merging(more) { $1 }
        return item("chat", body, ago: ago, media: files([(0, "image/jpeg")]), state: state, viewOnce: viewOnce)
    }

    private func drawing(on screen: String? = nil, ago: Int64 = 10) -> CoreItem {
        var raw: [String: Any] = ["paper": "dots", "strokes": strokes]
        if let screen { raw["on"] = screen }
        return item("chat", ["type": "image", "drawing": raw], ago: ago)
    }

    private func shows(_ item: CoreItem) -> Bool { LatestFromThem.thing(item, now: now) != nil }

    // MARK: which one

    func testTheThreeThings() throws {
        XCTAssertEqual(LatestFromThem.thing(photo(["text": " found our table "]), now: now)?.photo?.caption, "found our table")
        guard case .drawing(let drawn)? = LatestFromThem.thing(drawing(), now: now)?.what else { return XCTFail("a drawing") }
        XCTAssertEqual(drawn.paper, "dots")
        guard case .note(let note)? = LatestFromThem.thing(item("note", ["title": "hey", "text": "you, always you", "paper": "cat", "font": "chalk", "colour": "cream"]), now: now)?.what
        else { return XCTFail("a note") }
        XCTAssertEqual(note, LatestFromThem.Note(title: "hey", text: "you, always you", paper: "cat", colour: "cream", font: "chalk"))
    }

    func testTheNewestOfAll() {
        let items = [photo(ago: 50), drawing(ago: 30), item("note", ["text": "hi"], ago: 40)]
        XCTAssertEqual(LatestFromThem.newest(items, now: now)?.id, items[1].id)
        XCTAssertNil(LatestFromThem.newest([], now: now))
    }

    func testDeletedItGoesToTheOneBefore() {
        let before = photo(ago: 50), gone = photo(ago: 5, state: "deleted")
        XCTAssertEqual(LatestFromThem.newest([before, gone], now: now)?.id, before.id)
    }

    /// A note that waited for the morning counts from then.
    func testANoteThatWaited() {
        let seconds = Int64(now.timeIntervalSince1970)
        let waited = item("note", ["text": "good morning"], ago: 600, visibleAt: seconds - 60), since = photo(ago: 30)
        XCTAssertEqual(LatestFromThem.newest([waited, since], now: now)?.id, waited.id)
    }

    // MARK: what never gets there

    func testNeverSeenOnce() { XCTAssertFalse(shows(photo(viewOnce: true))) }

    func testNeverASpoiler() {
        XCTAssertFalse(shows(photo(["spoiler": true])))
        // a hidden caption: the photo is plain, its words stay in the chat
        let hidden = LatestFromThem.thing(photo(["spoilerCaption": true, "text": "the ending"]), now: now)
        XCTAssertNotNil(hidden)
        XCTAssertNil(hidden?.photo?.caption)
    }

    func testNeverAVideo() {
        let clip: [String: Any] = ["type": "video", "part": 0], second: [String: Any] = ["type": "image", "part": 1]
        XCTAssertFalse(shows(item("chat", ["type": "image", "album": [clip]], media: files([(0, "video/mp4")]))))
        // with a photo beside it: the photo
        let both = item("chat", ["type": "image", "album": [clip, second]], media: files([(0, "video/mp4"), (1, "image/jpeg")]))
        XCTAssertEqual(LatestFromThem.thing(both, now: now)?.photo?.part, 1)
        XCTAssertEqual(LatestFromThem.thing(both, now: now)?.photo?.small?.object, "thumb-1")
    }

    func testNeverALetterOrAnAnswer() {
        for kind in ["letter", "day_answer", "ask", "jar", "signal", "screen", "feeling_note", "pin", "memory"] {
            XCTAssertFalse(shows(item(kind, ["type": "image", "title": "t", "text": "words", "album": [still]], media: files([(0, "image/jpeg")]))), kind)
        }
    }

    func testNeverWhatStillWaits() {
        let later = Int64(now.timeIntervalSince1970) + 60
        XCTAssertFalse(shows(item("note", ["text": "tomorrow"], visibleAt: later)))
        XCTAssertFalse(shows(item("note", nil, state: "held", visibleAt: later)))
        XCTAssertFalse(shows(item("note", nil, state: "waiting")))
    }

    func testNeverOnesOwnOrOnePutAway() {
        XCTAssertFalse(shows(item("note", ["text": "mine"], mine: true)))
        for state in ["hidden", "viewed", "deleted"] { XCTAssertFalse(shows(photo(state: state)), state) }
    }

    func testOtherMessagesDontCount() {
        for type in ["text", "gif", "sticker", "voice", "song"] { XCTAssertFalse(shows(item("chat", ["type": type, "text": "hi"])), type) }
        XCTAssertFalse(shows(item("chat", ["type": "image", "drawing": ["strokes": [["x"]]]])), "a drawing that can't be read")
        XCTAssertFalse(shows(item("note", ["text": "  "])))
    }

    func testTheirDrawingsOnMyScreenAreOff() {
        let was = DrawnPrefs.on
        defer { DrawnPrefs.on = was }
        DrawnPrefs.on = false
        XCTAssertFalse(shows(drawing(on: "lock")))
        XCTAssertTrue(shows(drawing()))
        DrawnPrefs.on = nil
        XCTAssertTrue(shows(drawing(on: "lock")))
    }

    // MARK: a photo's small copy

    private func picture(_ side: CGFloat) throws -> URL {
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        let data = UIGraphicsImageRenderer(size: CGSize(width: side, height: side / 2), format: format).jpegData(withCompressionQuality: 0.8) { context in
            UIColor.systemTeal.setFill()
            context.fill(CGRect(x: 0, y: 0, width: side, height: side / 2))
        }
        let file = LatestFromThem.temporary("jpg")
        try data.write(to: file)
        return file
    }

    func testOnlyOneSmallCopyIsKept() throws {
        let first = try XCTUnwrap(LatestFromThem.thing(photo(), now: now)), second = try XCTUnwrap(LatestFromThem.thing(photo(), now: now))
        let file = try picture(2048)
        defer { try? FileManager.default.removeItem(at: file) }
        XCTAssertNil(LatestFromThem.kept(first))
        XCTAssertTrue(LatestFromThem.keep(file, of: first, isSharp: false))
        XCTAssertNil(LatestFromThem.kept(first)?.middle)
        XCTAssertTrue(LatestFromThem.keep(file, of: first, middle: CGPoint(x: 0.25, y: 0.4), isSharp: true))
        let kept = try XCTUnwrap(LatestFromThem.kept(first))
        XCTAssertTrue(kept.isSharp)
        XCTAssertEqual(try XCTUnwrap(kept.middle).x, 0.25, accuracy: 0.001)
        XCTAssertEqual(CoreHost.pictureSize(kept.url)?.width, 1000)

        XCTAssertTrue(LatestFromThem.keep(file, of: second, isSharp: false))
        XCTAssertNil(LatestFromThem.kept(first), "the one before is gone")
        XCTAssertEqual(try FileManager.default.contentsOfDirectory(atPath: dir.path).count, 1)
        LatestFromThem.tidy(keeping: second)
        XCTAssertNotNil(LatestFromThem.kept(second))
        // a lock, a note that came since, signing out
        LatestFromThem.tidy(keeping: LatestFromThem.thing(item("note", ["text": "hi"]), now: now))
        XCTAssertEqual(try FileManager.default.contentsOfDirectory(atPath: dir.path), [])
    }

    // MARK: the time

    private var paris: Calendar {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(identifier: "Europe/Paris")!
        return calendar
    }

    func testWhen() throws {
        let noon = try XCTUnwrap(paris.date(from: DateComponents(year: 2026, month: 12, day: 30, hour: 12)))
        func words(_ minutes: Double) -> String { LatestTime.words(noon.addingTimeInterval(-minutes * 60), now: noon, calendar: paris) }
        XCTAssertEqual([-3, 0, 4, 5, 14, 59, 60, 119, 120, 660].map(words), ["just now", "just now", "just now", "5 min ago", "10 min ago", "55 min ago", "1 h ago", "1 h ago", "2 h ago", "11 h ago"])
        XCTAssertEqual(([780, 1440, 2880, 8640, 10080] as [Double]).map(words), ["yesterday", "yesterday", "on monday", "on thursday", "23 dec"])
    }

    func testItsNextWords() throws {
        let noon = try XCTUnwrap(paris.date(from: DateComponents(year: 2026, month: 12, day: 30, hour: 12))), at = noon.addingTimeInterval(-7200)
        let changes = LatestTime.changes(at, after: noon, calendar: paris)
        XCTAssertEqual(changes.count, 10)
        XCTAssertEqual(changes.first.map { LatestTime.words(at, now: $0, calendar: paris) }, "3 h ago")
        XCTAssertEqual(changes, changes.sorted())
        XCTAssertLessThanOrEqual(LatestTime.changes(noon.addingTimeInterval(-30 * 86_400), after: noon, calendar: paris).count, 1)
    }
}
