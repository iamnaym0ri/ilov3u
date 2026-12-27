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
            case .noPhoto: "Choose your wallpaper photo in ilov3u first: settings, drawings on my screen."
            case .busy: "ilov3u was busy for a moment. Your wallpaper stays as it was."
            }
        }
    }

    @MainActor
    func perform() async throws -> some IntentResult & ReturnsValue<IntentFile> {
        let which = screen.rawValue
        guard let url = ScreenPhoto.file(which), let photo = LoveNotes.image(at: url, edge: 3000) else { throw Failure.noPhoto }
        var note: LoveNote?
        var hidden = false
        if DrawnPrefs.on != false, AppKeychain.extensionKey() != nil {
            // A store that can't be read isn't "no drawing": the wallpaper is left alone.
            guard let host = RustCore.extensionHost(), let locked = try? host.core.lockedNotifications() else { throw Failure.busy }
            hidden = locked
            if !locked {
                do { note = try LoveNotes.onScreen(which, host: host) } catch { throw Failure.busy }
            }
        }
        // One put on the screen by hand, or the test drawing (which shows whatever the switches say).
        let put = DrawnNow.read().flatMap { put in put.at > note?.at ?? .distantPast && (put.item == DrawnNow.test || !hidden) ? put : nil }
        let picture = ScreenPhoto.picture(photo, size: UIScreen.main.nativeBounds.size, drawing: put?.drawing ?? note?.drawing)
        guard let data = picture.jpegData(compressionQuality: 0.95) else { throw Failure.noPhoto }
        DrawnPrefs.wallpaperRan = Date()
        DrawnPrefs.painted[which] = put?.item ?? note?.id
        return .result(value: IntentFile(data: data, filename: "ilov3u-\(which).jpg", type: .jpeg))
    }
}
#endif
