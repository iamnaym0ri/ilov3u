import PhotosUI
import UIKit
import UniformTypeIdentifiers

/// iOS's own picker for photos and films (PHPicker: it runs beside the app, so no permission is asked, and the app sees only
/// what was chosen). It closes at once; each chosen one is then fetched by a PhotoLoad.
///
/// `.current` asks for the files as they are: otherwise iOS makes every newer film an older format before the app sees it,
/// which is the long wait there used to be. Some files can't be had that way; after one of those the next picker asks the old
/// way (`.compatible`).
final class PhotoPicker: NSObject, PHPickerViewControllerDelegate, UIAdaptivePresentationControllerDelegate {
    struct Choice {
        let id: String
        let isFilm: Bool
        let provider: NSItemProvider
    }

    /// Main thread only: the open picker (nothing else holds on to it), and whether the last try failed.
    private static var showing: PhotoPicker?
    static var asksOldWay = false

    private var done: (([Choice]) -> Void)?
    private weak var screen: UIViewController?

    private init(done: @escaping ([Choice]) -> Void) {
        self.done = done
        super.init()
        NotificationCenter.default.addObserver(self, selector: #selector(leftTheScreen), name: UIApplication.didEnterBackgroundNotification, object: nil)
    }

    /// With a lock on (ChatPlugin's cover lies in the window by now) the person's photos don't stay open over it.
    @objc private func leftTheScreen() {
        guard let screen, let window = screen.view.window, window.subviews.contains(where: { $0.accessibilityIdentifier == "privacy-cover" }) else { return }
        screen.presentingViewController?.dismiss(animated: false)
        finish([])
    }

    /// Opens over `screen`; `done` gets the chosen ones in the order they were tapped, none when it was closed. Main thread.
    static func show(over screen: UIViewController, limit: Int, done: @escaping ([Choice]) -> Void) {
        if let open = showing {
            guard open.screen?.presentingViewController == nil else { return done([]) }
            // (One iOS never showed, or took away by itself.)
            open.finish([])
        }
        var configuration = PHPickerConfiguration()
        configuration.filter = .any(of: [.images, .videos])
        configuration.selection = .ordered
        configuration.selectionLimit = max(1, limit)
        configuration.preferredAssetRepresentationMode = asksOldWay ? .compatible : .current
        asksOldWay = false
        let picker = PHPickerViewController(configuration: configuration)
        // (Never a popover, which would need something to point at: the app may be opened on an iPad too.)
        picker.modalPresentationStyle = .pageSheet
        let one = PhotoPicker(done: done)
        picker.delegate = one
        one.screen = picker
        showing = one
        // Over whatever is open already (a sheet of the page's own is part of the page).
        var top = screen
        while let next = top.presentedViewController, !next.isBeingDismissed { top = next }
        top.present(picker, animated: true)
        // (Pulled down instead of closed.)
        picker.presentationController?.delegate = one
    }

    func picker(_ picker: PHPickerViewController, didFinishPicking results: [PHPickerResult]) {
        picker.dismiss(animated: true)
        finish(results.map { result in
            let provider = result.itemProvider
            // A Live Photo is a photo here.
            let isFilm = !provider.hasItemConformingToTypeIdentifier(UTType.image.identifier) && provider.hasItemConformingToTypeIdentifier(UTType.movie.identifier)
            return Choice(id: UUID().uuidString, isFilm: isFilm, provider: provider)
        })
    }

    func presentationControllerDidDismiss(_ presentationController: UIPresentationController) { finish([]) }

    private func finish(_ choices: [Choice]) {
        let done = self.done
        self.done = nil
        PhotoPicker.showing = nil
        done?(choices)
    }
}

/// Fetches one chosen photo or film into its folder on the stage, as `original.*`. iCloud may have to send it first; how far
/// that is comes to `moved`. Tries every type iOS offers it in before giving up.
final class PhotoLoad {
    private let choice: PhotoPicker.Choice
    private let moved: (Double) -> Void
    private let done: (URL?) -> Void
    private let lock = NSLock()
    private var types: [String]
    private var progress: Progress?
    private var watching: NSKeyValueObservation?
    private var isStopped = false

    /// `moved` and `done` come on any thread; `done` once, with nil when it couldn't be had, and not at all once stopped.
    init(_ choice: PhotoPicker.Choice, moved: @escaping (Double) -> Void, done: @escaping (URL?) -> Void) {
        self.choice = choice
        self.moved = moved
        self.done = done
        let wanted: UTType = choice.isFilm ? .movie : .image
        let offered = choice.provider.registeredTypeIdentifiers.filter { UTType($0)?.conforms(to: wanted) == true }
        types = offered + [wanted.identifier]
    }

    func start() { next() }

    func stop() {
        let running = lock.withLock { () -> Progress? in
            isStopped = true
            watching = nil
            return progress
        }
        running?.cancel()
    }

    private func next() {
        let type = lock.withLock { () -> String? in isStopped || types.isEmpty ? nil : types.removeFirst() }
        guard let type else {
            if !lock.withLock({ isStopped }) { done(nil) }
            return
        }
        let asked = choice.provider.loadFileRepresentation(forTypeIdentifier: type) { [self] file, _ in
            // The file is iOS's own and is gone when this returns.
            let kept = file.flatMap { keep($0, type: type) }
            let goesOn = lock.withLock { () -> Bool in
                watching = nil
                return !isStopped
            }
            guard goesOn else { return }
            if let kept { done(kept) } else { next() }
        }
        let watch = asked.observe(\.fractionCompleted) { [moved] progress, _ in moved(progress.fractionCompleted) }
        let isLate = lock.withLock { () -> Bool in
            progress = asked
            watching = isStopped ? nil : watch
            return isStopped
        }
        if isLate { asked.cancel() }
    }

    private func keep(_ file: URL, type: String) -> URL? {
        guard let folder = StageFiles.make(choice.id) else { return nil }
        let ending = file.pathExtension.isEmpty ? UTType(type)?.preferredFilenameExtension ?? (choice.isFilm ? "mov" : "jpg") : file.pathExtension
        let own = folder.appendingPathComponent("original").appendingPathExtension(ending.lowercased())
        let fm = FileManager.default
        try? fm.removeItem(at: own)
        do {
            // Moving takes no time and no room; a copy where that isn't allowed.
            do { try fm.moveItem(at: file, to: own) } catch { try fm.copyItem(at: file, to: own) }
            try fm.setAttributes([.protectionKey: FileProtectionType.complete], ofItemAtPath: own.path)
            return own
        } catch {
            try? fm.removeItem(at: own)
            return nil
        }
    }
}
