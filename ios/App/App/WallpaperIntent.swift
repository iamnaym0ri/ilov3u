// In the build since request 539 (ILOV3U_WALLPAPER, the App target's own compilation condition).
#if ILOV3U_WALLPAPER
import AppIntents
import Ilov3uKit
import UIKit
import UniformTypeIdentifiers

// "Our newest drawing on my wallpaper" (requests 503, 539): for Apple's own Shortcuts action "Set Wallpaper
// Photo", the only way anything reaches the real wallpaper. For the screen it's asked about it returns the
// photo this person chose in ilov3u's settings (kept on this phone only), at the screen's own size, with
// the partner's newest drawing for that screen on it; just the photo when there's none, it was wiped off,
// drawings are switched off or notifications are locked. App target only.
enum DrawnScreen: String, AppEnum {
    case lock, home
    static let typeDisplayRepresentation: TypeDisplayRepresentation = "Screen"
    static let caseDisplayRepresentations: [DrawnScreen: DisplayRepresentation] = [.lock: "Lock Screen", .home: "Home Screen"]
}

struct DrawingOnWallpaperIntent: AppIntent {
    static var title: LocalizedStringResource = "Our newest drawing on my wallpaper"
    static var description = IntentDescription("Your own wallpaper photo with the newest drawing from your person on it. Pass it to Set Wallpaper Photo.")
    static var openAppWhenRun = false

    @Parameter(title: "Screen", default: .lock) var screen: DrawnScreen
    static var parameterSummary: some ParameterSummary { Summary("Our newest drawing on my \(\.$screen)") }

    enum Failure: Error, CustomLocalizedStringResourceConvertible {
        case noPhoto, busy
        var localizedStringResource: LocalizedStringResource {
            switch self {
            case .noPhoto: "Choose your wallpaper photo in ilov3u first: settings, drawings on my phone."
            case .busy: "ilov3u was busy for a moment. Your wallpaper stays as it was."
            }
        }
    }

    @MainActor
    func perform() async throws -> some IntentResult & ReturnsValue<IntentFile> {
        let which = screen.rawValue
        guard let url = ScreenPhoto.source(which), let photo = LoveNotes.image(at: url, edge: 3000) else { throw Failure.noPhoto }
        // A store that can't be read isn't "no drawing": the wallpaper is left alone.
        guard let now = DrawingNow.on(which) else { throw Failure.busy }
        guard let file = DrawingNow.painted(photo, now, which) else { throw Failure.noPhoto }
        return .result(value: file)
    }
}

/// The partner's drawing for a screen now, and the photo with it.
@MainActor enum DrawingNow {
    typealias Now = (id: String?, drawing: LoveNoteDrawing?)

    /// nil: the store can't be read just now.
    static func on(_ which: String) -> Now? {
        var note: LoveNote?
        var hidden = false
        if DrawnPrefs.allowed, !DrawnPrefs.wallOff, !DrawnPrefs.wallBack, AppKeychain.extensionKey() != nil {
            guard let host = RustCore.extensionHost(), let locked = try? host.core.lockedNotifications() else { return nil }
            hidden = locked
            if !locked {
                do { note = try LoveNotes.onScreen(which, host: host) } catch { return nil }
            }
        }
        // One put on the screen by hand.
        let put = DrawnPrefs.wallOff || DrawnPrefs.wallBack ? nil : DrawnNow.read().flatMap { put in put.at > note?.at ?? .distantPast && !hidden ? put : nil }
        return (put?.item ?? note?.id, put?.drawing ?? note?.drawing)
    }

    static func painted(_ photo: UIImage, _ now: Now, _ which: String) -> IntentFile? {
        let picture = ScreenPhoto.picture(photo, size: UIScreen.main.nativeBounds.size, drawing: now.drawing)
        guard let data = picture.jpegData(compressionQuality: 0.95) else { return nil }
        DrawnPrefs.wallpaperRan = Date()
        DrawnPrefs.painted[which] = now.id
        // Our ink is known again by it (WallTurn.swift).
        if now.id != nil { ScreenPhoto.handedOver(picture, for: which) }
        return IntentFile(data: data, filename: "ilov3u-\(which).jpg", type: .jpeg)
    }
}

/// "Our drawing on this lock screen" (request 590): the ready-made Shortcut (ios/shortcut) hands over what Apple's "Get
/// Current wallpaper" gives, a picture of the lock screen with a clock and the widgets on it, and sets what comes back, if
/// anything does. A lock screen that isn't the one they said yes to gets nothing: it stays as it is, and the drawing comes
/// as the card (WallTurn.swift). What was handed over stays on this phone. It never fails: Shortcuts would show that.
struct LockScreenDrawingIntent: AppIntent {
    static var title: LocalizedStringResource = "Our drawing on this lock screen"
    static var description = IntentDescription("Pass it your current wallpaper. It gives back your own photo with the newest drawing from your person on it, or nothing if your lock screen has changed.")
    static var openAppWhenRun = false

    @Parameter(title: "Current Wallpaper", supportedTypeIdentifiers: ["public.image"]) var picture: IntentFile
    static var parameterSummary: some ParameterSummary { Summary("Our drawing on \(\.$picture)") }

    @MainActor
    func perform() async throws -> some IntentResult & ReturnsValue<IntentFile?> {
        let file = await given()
        #if DEBUG
        // What it gave, for the simulator's run to look at: nothing leaves nothing.
        if let to = LoveNotes.folder?.appendingPathComponent("wallpaper-ui-test-given.jpg"), FileManager.default.fileExists(atPath: to.deletingLastPathComponent().appendingPathComponent("wallpaper-ui-test-look.jpg").path) {
            try? FileManager.default.removeItem(at: to)
            try? file?.data.write(to: to)
        }
        #endif
        return .result(value: file)
    }

    @MainActor private func given() async -> IntentFile? {
        let back = DrawnPrefs.wallBack
        // Signed out: nobody's screen is touched. (Put back, there's no yes any more, and so nothing to give.)
        guard AppKeychain.extensionKey() != nil else { return nil }
        guard let look = LoveNotes.image(data: Self.handed(picture.data), edge: 3000), look.size.height > look.size.width, look.size.width >= 300 else { return nil }
        let answer = await Task.detached(priority: .userInitiated) { WallTurn.take(look) }.value
        defer {
            DrawnPrefs.wallpaperSeen = Date()
            if back {
                (DrawnPrefs.wallBack, DrawnPrefs.wallOff) = (false, true)
                WallTurn.forget()
            }
        }
        guard case let .theirs(styled) = answer else {
            if case .other(ask: true) = answer { DrawnPrefs.lookAsks = true }
            if answer != .first {
                DrawnPrefs.wallpaperMissed = Date()
                if !back { await DrawnOnScreen.cardInstead() }
            }
            return nil
        }
        guard let now = DrawingNow.on("lock"), var photo = ScreenPhoto.file("lock").flatMap({ LoveNotes.image(at: $0, edge: 3000) }) else { return nil }
        if styled, let style = WallTurn.state().style { photo = style.over(photo) }
        let file = DrawingNow.painted(photo, now, "lock")
        if file != nil, let item = now.id { DrawnOnScreen.onWallpaper(item) }
        return file
    }

    /// The simulator paints a photo wallpaper black: its run hands over a look of its own.
    private static func handed(_ data: Data) -> Data {
        #if DEBUG
        if let test = LoveNotes.folder.flatMap({ try? Data(contentsOf: $0.appendingPathComponent("wallpaper-ui-test-look.jpg")) }) { return test }
        #endif
        return data
    }
}
#endif
