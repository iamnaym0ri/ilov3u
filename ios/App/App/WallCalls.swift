import Capacitor
import UIKit

// The page's side of the short setup (request 590; src/world/draw/WholeScreen.jsx). Pictures go to the page for this phone's
// own screen only.
extension CorePlugin {
    /// The photo that's on their lock screen: `{ state: "found", data (a JPEG, base64), sure, shown }` (with
    /// their lock screen's filter, to show it to them, if there's one), or "none", "off" (no access to
    /// the library) or "stopped". `ask`: iOS's own question may come.
    @objc func wallFind(_ call: CAPPluginCall) {
        let ask = call.getBool("ask") ?? false
        Task {
            let screen = await MainActor.run { UIScreen.main.nativeBounds.size }
            switch await WallFinder.shared.find(screen: screen, ask: ask) {
            case let .found(found):
                guard let data = found.picture.jpegData(compressionQuality: 0.95) else { return call.resolve(["state": "none"]) }
                var said: [String: Any] = ["state": "found", "sure": found.sure, "data": data.base64EncodedString()]
                if let shown = found.shown?.jpegData(compressionQuality: 0.9) { said["shown"] = shown.base64EncodedString() }
                call.resolve(said)
            case .none: call.resolve(["state": "none"])
            case .off: call.resolve(["state": "off"])
            case .stopped: call.resolve(["state": "stopped"])
            }
        }
    }

    @objc func wallStop(_ call: CAPPluginCall) {
        WallFinder.shared.stop()
        call.resolve()
    }

    /// Where a photo picked by hand (staged) sits on their lock screen: `{ x, y, w, h }` in parts of it; `{}` when it can't be told.
    @objc func wallPlace(_ call: CAPPluginCall) {
        guard let file = takeStaged(call.getString("stage")) else { return call.reject("No such file", "not_found") }
        DispatchQueue.global(qos: .userInitiated).async {
            defer { try? FileManager.default.removeItem(at: file) }
            guard let look = WallTurn.lookFile().flatMap({ LoveNotes.image(at: $0, edge: 3000) }), let wanted = WallMatch.Wanted(look),
                  let photo = LoveNotes.image(at: file, edge: 2000)?.cgImage, let found = WallMatch.place(wanted, photo), found.is.likely else { return call.resolve() }
            call.resolve(["x": found.cut.minX, "y": found.cut.minY, "w": found.cut.width, "h": found.cut.height])
        }
    }

    /// They were asked about the new lock screen, or its photo wasn't found: not again.
    @objc func wallAsked(_ call: CAPPluginCall) {
        WallTurn.asked()
        DrawnPrefs.lookAsks = false
        call.resolve()
    }

    /// Shortcuts couldn't set our picture (one of Apple's own wallpapers): there's no yes any more, and drawings have their card.
    @objc func wallFailed(_ call: CAPPluginCall) {
        WallTurn.forget()
        DrawnPrefs.wallpaperMissed = Date()
        call.resolve()
    }

    /// "want them in colour?" `want`: their filter goes into the photo once iOS's own is off.
    @objc func wallStyle(_ call: CAPPluginCall) {
        var state = WallTurn.state()
        (state.answered, state.want) = (true, call.getBool("want") ?? false)
        WallTurn.save(state)
        call.resolve()
    }

    /// "put everything back": the Shortcut's next run sets their clean photo, and it's off. `{ back }`: it has, by our
    /// notification; else the page sends them through Shortcuts once.
    @objc func wallPutBack(_ call: CAPPluginCall) {
        DrawnPrefs.wallBack = true
        Task { @MainActor in
            _ = await DrawnOnScreen.hello()
            call.resolve(["back": DrawnPrefs.wallOff])
        }
    }
}
