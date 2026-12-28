@testable import Ilov3uKit
import SwiftUI
import UserNotifications
import XCTest
@testable import CardHost

/// Request 539: a drawing on the lock screen never needs the core's store (Shared/DrawnCard.swift), its
/// notification is silent once Apple took the card, and the pieces of the home photo behind the widgets.
@MainActor
final class DrawnCardTests: XCTestCase {
    private final class Keys: CoreKeyStore {
        var items: [CoreKeyItem: Data] = [:]
        func read(_ item: CoreKeyItem) throws -> Data? { items[item] }
        func write(_ data: Data, to item: CoreKeyItem) throws { items[item] = data }
        func remove(_ item: CoreKeyItem) { items[item] = nil }
    }

    private var dir: URL!

    override func setUpWithError() throws {
        dir = FileManager.default.temporaryDirectory.appendingPathComponent("drawn-\(UUID().uuidString)", isDirectory: true)
        try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        DrawnCards.testFolder = dir.appendingPathComponent("cards", isDirectory: true)
    }

    override func tearDown() {
        DrawnCards.testFolder = nil
        try? FileManager.default.removeItem(at: dir)
    }

    /// A heart and a wave, over a lock screen.
    private let drawing: [String: Any] = {
        func line(_ ink: Int, _ points: [(Double, Double)]) -> [Int] {
            let p = points.map { (Int($0.0), Int($0.1)) }
            var out = [ink * 2 + 1, 0, p[0].0, p[0].1]
            for i in 1..<p.count { out += [p[i].0 - p[i - 1].0, p[i].1 - p[i - 1].1, 2] }
            return out
        }
        var heart: [(Double, Double)] = []
        for t in stride(from: 0.0, through: 6.3, by: 0.12) {
            let x: Double = 16 * pow(sin(t), 3)
            let y: Double = 13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)
            heart.append((500 + x * 17, 900 - y * 17))
        }
        var wave: [(Double, Double)] = []
        for i in stride(from: 0.0, through: 60, by: 2) { wave.append((200 + i * 10, 1320 + sin(i / 4) * 45)) }
        return ["v": 1, "w": 1000, "h": 2174, "on": "lock", "strokes": [line(1, heart), line(4, wave)]]
    }()

    private func still(_ image: UIImage?, _ name: String) {
        guard let image else { return XCTFail("nothing drawn: \(name)") }
        let shot = XCTAttachment(image: image)
        shot.name = name
        shot.lifetime = .keepAlways
        add(shot)
    }

    func testTheCardIsDrawnWhileAnotherProcessHoldsTheStore() throws {
        let store = dir.appendingPathComponent("core", isDirectory: true)
        let config = CoreHostConfig(apiBase: URL(string: "http://127.0.0.1:9/api")!, storeDirectory: store, keyStore: Keys())
        let first = try CoreHost(config: config)
        // Only having the store open keeps nobody out: that alone was never the heart.
        XCTAssertNoThrow(try CoreHost(config: config))
        let opaque = UUID().uuidString, item = UUID().uuidString
        XCTAssertTrue(DrawnCards.write(opaque, item: item, drawing: drawing))

        // Another process's lock: its own open file on the store's lock.
        let fd = open(store.appendingPathComponent("core.lock").path, O_RDWR)
        XCTAssertGreaterThanOrEqual(fd, 0)
        XCTAssertEqual(flock(fd, LOCK_EX), 0)
        defer { flock(fd, LOCK_UN); close(fd) }
        let before = Date()
        XCTAssertThrowsError(try CoreHost(config: config), "what the card did until now: no store, so a heart that stays")
        XCTAssertTrue(LoveNotes.locked(first), "and a failed read was taken for locked notifications")
        XCTAssertGreaterThan(Date().timeIntervalSince(before), 4)

        let now = Date()
        let shown = LoveNoteActivity.Shown(.init(id: opaque), stale: false)
        XCTAssertEqual(shown.drawing?.strokes.count, 2)
        XCTAssertLessThan(Date().timeIntervalSince(now), 0.5)
        XCTAssertEqual(LoveNoteActivity.Shown.link(opaque).absoluteString, "ilov3u://open/world/draw?item=\(item.lowercased())")
        let card = ImageRenderer(content: LoveNoteOnLockScreen(shown: shown).frame(width: 370).background(Color(red: 0.35, green: 0.3, blue: 0.45)))
        card.scale = 2
        still(card.uiImage, "card")
    }

    /// Request 568: the card as iOS gives it room (160 pt), at 2x and 3x, on a light and a dark wallpaper.
    func testTheInkIsBigAndClearOnAnyWallpaper() throws {
        let opaque = UUID().uuidString
        XCTAssertTrue(DrawnCards.write(opaque, item: UUID().uuidString, drawing: drawing))
        let shown = LoveNoteActivity.Shown(.init(id: opaque), stale: false)
        for (name, wall) in [("light", Color(red: 0.95, green: 0.91, blue: 0.86)), ("dark", Color(red: 0.09, green: 0.08, blue: 0.14))] {
            for scale in [CGFloat(2), 3] {
                let card = ImageRenderer(content: LoveNoteOnLockScreen(shown: shown).frame(width: 370).background(wall)
                    .environment(\.displayScale, scale).environment(\.colorScheme, name == "dark" ? .dark : .light))
                card.scale = scale
                XCTAssertEqual(card.uiImage?.size.height, 160)
                still(card.uiImage, "wall-\(name)-\(Int(scale))x")
            }
        }
    }

    /// Request 568: no card, so the notification's own picture is the drawing, large, on the piece of the screen it's on.
    func testTheNotificationsPictureIsTheInkUpClose() throws {
        let note = try XCTUnwrap(LoveNoteDrawing(drawing))
        XCTAssertEqual(note.close.width / note.close.height, 4 / 3, accuracy: 0.001)
        XCTAssertTrue(note.close.contains(note.bounds))
        let picture = note.near(photo(CGSize(width: 603, height: 1311)))
        XCTAssertEqual(picture.size, CGSize(width: 1000, height: 750))
        still(picture, "notification")
        still(LoveNotePaper.picture(note, size: CGSize(width: 400, height: 300)), "notification-paper")
    }

    func testAHeartOnlyWhenNothingMayShow() {
        let opaque = UUID().uuidString, other = UUID().uuidString
        XCTAssertTrue(DrawnCards.write(opaque, item: "a", drawing: drawing))
        XCTAssertNil(LoveNoteActivity.Shown(.init(id: opaque), stale: true).drawing, "stale")
        XCTAssertNil(LoveNoteActivity.Shown(.init(id: UUID().uuidString), stale: false).drawing)
        XCTAssertNil(DrawnCards.read("../cards/\(opaque)"), "only an id names a file")
        XCTAssertFalse(DrawnCards.write(UUID().uuidString, item: "a", drawing: ["strokes": []]))
        XCTAssertTrue(DrawnCards.write(other, item: "b", drawing: drawing))
        DrawnCards.forget { $0 == "a" }
        XCTAssertNil(DrawnCards.read(opaque), "deleted for both")
        XCTAssertNotNil(DrawnCards.read(other))
        DrawnCards.forgetAll()
        XCTAssertNil(DrawnCards.read(other), "wiped, switched off, locked, signed out")
    }

    func testAfterThirteenHoursTheFileIsGone() throws {
        let opaque = UUID().uuidString
        XCTAssertTrue(DrawnCards.write(opaque, item: "a", drawing: drawing, now: Date().addingTimeInterval(-13 * 3600 + 60)))
        XCTAssertNotNil(DrawnCards.read(opaque))
        XCTAssertNil(DrawnCards.read(opaque, now: Date().addingTimeInterval(120)))
        DrawnCards.purge(now: Date().addingTimeInterval(120))
        XCTAssertEqual(try FileManager.default.contentsOfDirectory(atPath: XCTUnwrap(DrawnCards.folder).path), [])
        let folder = try XCTUnwrap(DrawnCards.folder).resourceValues(forKeys: [.isExcludedFromBackupKey])
        XCTAssertEqual(folder.isExcludedFromBackup, true)
    }

    // MARK: no second notification

    private func notification(onScreen: Bool) -> UNMutableNotificationContent {
        let outcome = PushOutcome(itemId: "i1", kind: "chat", text: nil, opened: true, processed: 1, title: "Sam", body: "drew on your screen ♡", sound: "chat.caf", category: "CHAT_DRAWING",
                                  thread: "chat", picture: "thumb", subtitle: nil, needsFetch: false, held: false, locked: false)
        let content = UNMutableNotificationContent()
        content.sound = .default
        content.interruptionLevel = .active
        var opened = NotificationService.Opened(handled: CoreHost.PushHandled(outcome: outcome, rounds: 0, seconds: 0, peakMemory: 0, failure: nil))
        opened.onScreen = onScreen
        NotificationService.present(opened, in: content)
        return content
    }

    func testTheNotificationIsSilentOnlyWhenAppleTookTheCard() {
        let silent = notification(onScreen: true)
        XCTAssertEqual(silent.interruptionLevel, .passive)
        XCTAssertNil(silent.sound)
        XCTAssertEqual(silent.userInfo["onScreen"] as? Bool, true)
        XCTAssertTrue(silent.body.contains("your screen"), "the wallpaper Shortcut goes by these words")
        let ordinary = notification(onScreen: false)
        XCTAssertEqual(ordinary.interruptionLevel, .active)
        XCTAssertNotNil(ordinary.sound)
        XCTAssertNil(ordinary.userInfo["onScreen"])
        XCTAssertTrue(LiveStart.started(Data(#"{"started":true}"#.utf8)))
        for no in [#"{"started":false,"reason":"apple"}"#, #"{"error":"bad_request"}"#, "", "[]"] { XCTAssertFalse(LiveStart.started(Data(no.utf8)), no) }
        XCTAssertFalse(LiveStart.started(nil))
    }

    // MARK: the wallpaper and the widget on it

    /// A photo whose every place has its own colour: across red, down green.
    private func photo(_ size: CGSize) -> UIImage {
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        return UIGraphicsImageRenderer(size: size, format: format).image { r in
            for y in 0..<48 { for x in 0..<24 {
                UIColor(red: CGFloat(x) / 24, green: CGFloat(y) / 48, blue: 0.55, alpha: 1).setFill()
                r.fill(CGRect(x: CGFloat(x) * size.width / 24, y: CGFloat(y) * size.height / 48, width: size.width / 24 + 1, height: size.height / 48 + 1))
            } }
        }
    }

    func testTheWallpaperIsTheScreensOwnSize() throws {
        let screen = CGSize(width: 1206, height: 2622)
        let plain = ScreenPhoto.picture(photo(CGSize(width: 3000, height: 3000)), size: screen)
        XCTAssertEqual(plain.size, screen)
        let drawn = ScreenPhoto.picture(photo(CGSize(width: 3000, height: 3000)), size: screen, drawing: try XCTUnwrap(LoveNoteDrawing(drawing)))
        XCTAssertEqual(drawn.size, screen)
        XCTAssertNotEqual(drawn.pngData(), plain.pngData())
    }

    func testAWipedDrawingAndTheOnesBeforeItAreGoneFromThatScreenOnly() {
        defer { DrawnPrefs.forget() }
        DrawnPrefs.forget()
        let at = Date(timeIntervalSince1970: 1_000)
        XCTAssertFalse(DrawnPrefs.wiped("lock", at: at))
        DrawnPrefs.wipe("lock", upTo: at)
        XCTAssertTrue(DrawnPrefs.wiped("lock", at: at))
        XCTAssertTrue(DrawnPrefs.wiped("lock", at: at.addingTimeInterval(-60)))
        XCTAssertFalse(DrawnPrefs.wiped("lock", at: at.addingTimeInterval(1)), "a new one comes")
        XCTAssertFalse(DrawnPrefs.wiped("home", at: at))
        XCTAssertFalse(DrawnPrefs.shortcutLives())
        DrawnPrefs.wallpaperRan = Date().addingTimeInterval(-13 * 86_400)
        XCTAssertTrue(DrawnPrefs.shortcutLives())
        DrawnPrefs.wallpaperRan = Date().addingTimeInterval(-15 * 86_400)
        XCTAssertFalse(DrawnPrefs.shortcutLives())
    }

    func testThePiecesBehindTheWidgets() throws {
        for phone in LoveNoteGrid.from26 + LoveNoteGrid.before26 {
            for size in LoveNoteGrid.Size.allCases { for place in LoveNoteGrid.Place.allCases {
                XCTAssertTrue(CGRect(x: 0, y: 0, width: phone.height, height: phone.height).contains(phone.rect(size, place)))
            } }
            XCTAssertEqual(phone.right + phone.small, phone.left + phone.medium, accuracy: 5, "\(phone.height): the right small one ends where a medium one does")
        }
        XCTAssertEqual(LoveNoteGrid.phone(height: 2622, ios: 26)?.rect(.large, .bottomLeft), CGRect(x: 78, y: 872, width: 1050, height: 1095))
        XCTAssertEqual(LoveNoteGrid.phone(height: 2532, ios: 18)?.small, 474, "Apple's own size before iOS 26")
        let screen = CGSize(width: 1206, height: 2622)
        ScreenPhoto.cut(photo(screen), screen: screen, in: dir)
        let whole = ScreenPhoto.picture(photo(screen), size: screen)
        let ink = try XCTUnwrap(LoveNoteDrawing(drawing))
        let phone = try XCTUnwrap(LoveNoteGrid.phone(height: 2622))
        // The widgets laid back on the photo: their edges mustn't show.
        let laid = UIGraphicsImageRenderer(size: CGSize(width: 603, height: 1311)).image { _ in
            whole.draw(in: CGRect(x: 0, y: 0, width: 603, height: 1311))
            for (size, place) in [(LoveNoteGrid.Size.small, LoveNoteGrid.Place.topRight), (.large, .bottomLeft)] {
                let rect = phone.rect(size, place)
                guard let url = ScreenPhoto.piece(size, place, in: dir), let behind = UIImage(contentsOfFile: url.path) else { return XCTFail("no piece") }
                XCTAssertEqual(behind.size, rect.size)
                let entry = LoveNoteEntry(date: Date(), shows: .note, drawing: ink, bare: true, behind: behind)
                let view = ImageRenderer(content: ZStack { Image(uiImage: behind).resizable(); LoveNoteOnWallpaper(entry: entry) }.frame(width: rect.width / 3, height: rect.height / 3))
                view.scale = 3
                view.uiImage?.draw(in: CGRect(x: rect.minX / 2, y: rect.minY / 2, width: rect.width / 2, height: rect.height / 2))
            }
        }
        still(laid, "widgets-on-the-photo")
        ScreenPhoto.cut(photo(screen), screen: CGSize(width: 1000, height: 2000), in: dir)
        XCTAssertFalse(FileManager.default.fileExists(atPath: try XCTUnwrap(ScreenPhoto.piece(.small, .topRight, in: dir)).path), "a phone we don't know: paper")
    }
}
