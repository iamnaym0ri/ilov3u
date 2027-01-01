import AVFoundation
import Capacitor
import ImageIO
import Ilov3uKit
import Photos
import UIKit
import UniformTypeIdentifiers
import WebKit

/// The app's full-screen viewer for the page (round 13; src/world/chat/viewerNative.js), registered in MainViewController:
/// - open: shows pictures and films over the page (ViewerScreen.swift); it resolves once it's there. `update`, `add`, `say`
///   and `close` go to the open one, by the id the page gave it; what happens in it comes back as the event "viewer";
/// - save: a photo or film into the Photos app straight from its opened file, asking only to add; rejects with "denied";
/// - share: the same file on the phone's own share sheet; rejects with "cancelled".
/// The page never holds a file's bytes for any of it.
@objc(ViewerPlugin)
public class ViewerPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "ViewerPlugin"
    public let jsName = "AppViewer"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "open", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "update", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "add", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "say", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "close", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "save", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "share", returnType: CAPPluginReturnPromise),
    ]

    /// Main thread only.
    private weak var screen: ViewerScreen?
    /// The id the page wants open: one it closed before it was there never comes.
    private var wanted: String?
    private let pictures = ViewerPictures()
    private let work = DispatchQueue(label: "love.ilov3u.viewer.files", qos: .userInitiated)

    override public func load() {
        let center = NotificationCenter.default
        center.addObserver(self, selector: #selector(leftTheScreen), name: UIApplication.didEnterBackgroundNotification, object: nil)
        center.addObserver(self, selector: #selector(everythingForgotten), name: MediaScheme.forgotten, object: nil)
    }

    deinit { NotificationCenter.default.removeObserver(self) }

    /// With a lock on (the cover of ChatPlugin lies in the window by now) nothing stays open behind it.
    @objc private func leftTheScreen() {
        guard let screen, let window = screen.view.window else { return }
        if window.subviews.contains(where: { $0.accessibilityIdentifier == "privacy-cover" }) { screen.end() }
    }

    @objc private func everythingForgotten() {
        wanted = nil
        screen?.end()
    }

    // MARK: the open one

    private static func slides(_ call: CAPPluginCall) -> [ViewerSlide] {
        (call.getArray("slides") ?? []).compactMap { $0 as? [String: Any] }.map(ViewerSlide.init)
    }

    private static func around(_ call: CAPPluginCall) -> [Int: ViewerAround] {
        var out: [Int: ViewerAround] = [:]
        for (key, value) in call.getObject("around") ?? [:] {
            if let i = Int(key), let said = value as? [String: Any] { out[i] = ViewerAround(said) }
        }
        return out
    }

    private static func kept(_ call: CAPPluginCall) -> Set<Int>? {
        call.getArray("kept").map { Set($0.compactMap { ($0 as? NSNumber)?.intValue }) }
    }

    /// { id, slides, index, once, around: { "0": { about, actions, place } }, kept: [0, 2], touches }
    @objc func open(_ call: CAPPluginCall) {
        let slides = Self.slides(call)
        guard let id = call.getString("id"), !slides.isEmpty else { return call.reject("Nothing to show", "bad_input") }
        let index = min(max(0, call.getInt("index") ?? 0), slides.count - 1)
        let isOnce = call.getBool("once") ?? false, touches = call.getBool("touches") ?? true
        let around = Self.around(call), kept = Self.kept(call) ?? []
        DispatchQueue.main.async { [self] in
            guard UIApplication.shared.applicationState == .active, let host = bridge?.viewController, let page = bridge?.webView else {
                return call.reject("Not now", "busy")
            }
            ViewerTouch.isOn = touches
            // (One that's still open goes first; iOS shows nothing over a screen on its way out.)
            let after = screen == nil ? 0 : 0.08
            screen?.end()
            screen = nil
            wanted = id
            let slide = slides[index]
            let opening = ViewerScreen.Opening(id: id, slides: slides, index: index, isOnce: isOnce, around: around, kept: kept, page: page)
            let pixels = ViewerRules.pixels(place: page.bounds.size, scale: 1.5, near: false)
            let show: (UIImage?) -> Void = { [weak self, weak host] first in
                guard let self, let host, self.wanted == id else { return call.reject("Closed again", "closed") }
                DispatchQueue.main.asyncAfter(deadline: .now() + after) { [weak self] in
                    guard let self, self.wanted == id else { return call.reject("Closed again", "closed") }
                    self.present(ViewerScreen(opening, first: first), over: host) { call.resolve() }
                }
            }
            // (Nothing of what's to be seen once is shown before it's opened.)
            if isOnce { show(nil) } else { pictures.first(slide.isFilm ? [slide.thumb] : [slide.thumb, slide.src], pixels: pixels, within: 0.15, done: show) }
        }
    }

    private func present(_ new: ViewerScreen, over host: UIViewController, then: @escaping () -> Void) {
        let name = new.name
        new.tell = { [weak self] what, data in
            self?.notifyListeners("viewer", data: data.merging(["id": name, "type": what]) { _, own in own })
            if what == "closed", self?.wanted == name { self?.wanted = nil }
        }
        var top = host
        while let next = top.presentedViewController, !next.isBeingDismissed { top = next }
        screen = new
        top.present(new, animated: false, completion: then)
    }

    private func now(_ call: CAPPluginCall, _ act: @escaping (ViewerScreen) -> Void) {
        let id = call.getString("id")
        DispatchQueue.main.async { [self] in
            if let screen, id == nil || screen.name == id { act(screen) }
            call.resolve()
        }
    }

    /// { id, around, kept }: what stands round some of them now, and where their tiles are.
    @objc func update(_ call: CAPPluginCall) {
        let around = Self.around(call), kept = Self.kept(call)
        now(call) { $0.update(around, kept: kept) }
    }

    /// { id, slides }: more at the end.
    @objc func add(_ call: CAPPluginCall) {
        let slides = Self.slides(call)
        now(call) { $0.add(slides) }
    }

    /// { title, text }: a word over the open one.
    @objc func say(_ call: CAPPluginCall) {
        let title = call.getString("title") ?? "", text = call.getString("text") ?? ""
        now(call) { $0.say(title: title, text: text) }
    }

    /// { id?, home, now }: back into its tile (`home`), a soft fade, or gone at once (`now`).
    @objc func close(_ call: CAPPluginCall) {
        let id = call.getString("id"), home = call.getBool("home") ?? false, atOnce = call.getBool("now") ?? false
        DispatchQueue.main.async { [self] in
            if id == nil || wanted == id { wanted = nil }
        }
        now(call) { screen in
            if atOnce { screen.end() } else { screen.leave(home: home) }
        }
    }

    // MARK: Photos, and the share sheet

    /// { src, type }. A film goes from file to file: nothing of it lies in memory.
    @objc func save(_ call: CAPPluginCall) {
        guard let src = call.getString("src").flatMap(URL.init(string:)) else { return call.reject("Nothing to save", "empty") }
        let isFilm = call.getString("type") == "video"
        PHPhotoLibrary.requestAuthorization(for: .addOnly) { [work] status in
            guard status == .authorized || status == .limited else { return call.reject("Photos access is off", "denied") }
            work.async {
                do {
                    let copy = try ViewerPlugin.copy(of: src, name: nil, isFilm: isFilm, forPhotos: true)
                    PHPhotoLibrary.shared().performChanges({
                        PHAssetCreationRequest.forAsset().addResource(with: isFilm ? .video : .photo, fileURL: copy.file, options: nil)
                    }) { isSaved, _ in
                        try? FileManager.default.removeItem(at: copy.folder)
                        if isSaved { call.resolve() } else { call.reject("Couldn't save", "failed") }
                    }
                } catch {
                    call.reject("Couldn't open it", "failed")
                }
            }
        }
    }

    /// { src, type, name }
    @objc func share(_ call: CAPPluginCall) {
        guard let src = call.getString("src").flatMap(URL.init(string:)) else { return call.reject("Nothing to share", "empty") }
        let isFilm = call.getString("type") == "video", name = MediaName.safe(call.getString("name"))
        work.async { [weak self] in
            guard let copy = try? ViewerPlugin.copy(of: src, name: name, isFilm: isFilm, forPhotos: false) else { return call.reject("Couldn't open it", "failed") }
            DispatchQueue.main.async {
                let tidy = { DispatchQueue.global(qos: .utility).async { try? FileManager.default.removeItem(at: copy.folder) } }
                guard let self, var top = self.bridge?.viewController else {
                    tidy()
                    return call.reject("Not now", "failed")
                }
                while let next = top.presentedViewController, !next.isBeingDismissed { top = next }
                let sheet = UIActivityViewController(activityItems: [copy.file], applicationActivities: nil)
                sheet.popoverPresentationController?.sourceView = top.view
                sheet.popoverPresentationController?.sourceRect = CGRect(x: top.view.bounds.midX, y: top.view.bounds.maxY - 40, width: 1, height: 1)
                sheet.completionWithItemsHandler = { activity, isDone, _, _ in
                    // (Called once more with nothing chosen when the sheet itself goes.)
                    guard isDone || activity == nil else { return }
                    tidy()
                    if isDone { call.resolve() } else { call.reject("Put away", "cancelled") }
                }
                top.present(sheet, animated: true)
            }
        }
    }

    /// The opened file under a name with an ending, in a temporary folder of its own: a second name for the same file, no
    /// copy. Photos doesn't take WebP, so that goes as a JPEG.
    private static func copy(of src: URL, name: String?, isFilm: Bool, forPhotos: Bool) throws -> (folder: URL, file: URL) {
        let fm = FileManager.default
        let found = try MediaScheme.find(src)
        defer { if found.temporary { try? fm.removeItem(at: found.url) } }
        // What's to be seen once is never saved or shared.
        guard !found.temporary else { throw MediaError.noFile }
        let folder = fm.temporaryDirectory.appendingPathComponent("out-\(UUID().uuidString)", isDirectory: true)
        try fm.createDirectory(at: folder, withIntermediateDirectories: true, attributes: [.protectionKey: FileProtectionType.complete])
        let ending = MediaName.ending(found.mime, film: isFilm)
        do {
            if forPhotos, ending == "webp" {
                let file = folder.appendingPathComponent("\(name ?? "ilov3u").jpg")
                guard let source = CGImageSourceCreateWithURL(found.url as CFURL, nil),
                      let made = CGImageDestinationCreateWithURL(file as CFURL, UTType.jpeg.identifier as CFString, 1, nil) else { throw MediaError.noFile }
                CGImageDestinationAddImageFromSource(made, source, 0, [kCGImageDestinationLossyCompressionQuality: 0.95] as CFDictionary)
                guard CGImageDestinationFinalize(made) else { throw MediaError.noFile }
                return (folder, file)
            }
            let file = folder.appendingPathComponent("\(name ?? "ilov3u").\(ending)")
            do { try fm.linkItem(at: found.url, to: file) } catch { try fm.copyItem(at: found.url, to: file) }
            return (folder, file)
        } catch {
            try? fm.removeItem(at: folder)
            throw error
        }
    }
}
