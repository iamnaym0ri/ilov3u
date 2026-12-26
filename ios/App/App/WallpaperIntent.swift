// Not in the build yet (request 506): add ILOV3U_WALLPAPER to the App target's SWIFT_ACTIVE_COMPILATION_CONDITIONS.
#if ILOV3U_WALLPAPER
import AppIntents
import Ilov3uKit
import UIKit
import UniformTypeIdentifiers

// "Our newest drawing on my wallpaper" (request 503): for Apple's own Shortcuts action "Set Wallpaper
// Photo", the only way anything reaches the real wallpaper. It returns the photo this person chose in
// ilov3u's settings (kept on this phone only) with the partner's newest drawing on it; just the photo
// when there's none, it's switched off or notifications are locked. App target only.
struct DrawingOnWallpaperIntent: AppIntent {
    static var title: LocalizedStringResource = "Our newest drawing on my wallpaper"
    static var description = IntentDescription("Your own wallpaper photo with the newest drawing from your person on it. Pass it to Set Wallpaper Photo.")
    static var openAppWhenRun = false

    enum Failure: Error, CustomLocalizedStringResourceConvertible {
        case noPhoto
        var localizedStringResource: LocalizedStringResource { "Choose your wallpaper photo in ilov3u first: settings, drawings on my screen." }
    }

    func perform() async throws -> some IntentResult & ReturnsValue<IntentFile> {
        guard let url = LoveNotes.wallpaper, let photo = LoveNotes.image(at: url, edge: 2868) else { throw Failure.noPhoto }
        var picture = photo
        if DrawnPrefs.on != false, let host = RustCore.extensionHost(), !LoveNotes.locked(host), let note = LoveNotes.newest(host, onScreen: true) {
            picture = note.drawing.over(photo)
        }
        guard let data = picture.jpegData(compressionQuality: 0.95) else { throw Failure.noPhoto }
        return .result(value: IntentFile(data: data, filename: "ilov3u-wallpaper.jpg", type: .jpeg))
    }
}
#endif
