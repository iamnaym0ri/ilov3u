import Foundation
import Ilov3uKit
import Vision
import WidgetKit

/// The app's part of the widget "latest from them" (Shared/LatestFromThem.swift): a sharp small copy of their newest photo, with the faces
/// found, so the widget cuts around them. Vision and Apple's own check for sensitive pictures both run on this phone.
enum LatestPhoto {
    private static let queue = DispatchQueue(label: "love.ilov3u.latest", qos: .utility)

    /// After the store changed (CorePlugin.loveNote). Does nothing where the widget isn't on a Home Screen.
    static func refresh(_ host: CoreHost) {
        queue.async { make(host) }
    }

    private static func make(_ host: CoreHost) {
        guard LatestFromThem.isPlaced, !LatestFromThem.isHidden(host) else { return LatestFromThem.tidy() }
        let analyzer = SystemSensitivityAnalyzer(), isOn = analyzer.isOn
        if isOn != LatestFromThem.isChecked {
            // what was kept before the switch was turned hasn't been looked at
            LatestFromThem.tidy()
            LatestFromThem.blurred = nil
            LatestFromThem.isChecked = isOn
        }
        guard let thing = try? LatestFromThem.newest(host), let photo = thing.photo, LatestFromThem.blurred != thing.id else { return }
        let kept = LatestFromThem.kept(thing)
        if let kept, kept.isSharp, kept.middle != nil { return }
        guard let link = URL(string: "\(MediaScheme.scheme)://item/\(thing.id)/full/\(photo.part)"), let (file, picture, isTemporary) = try? MediaScheme.open(link) else { return }
        defer { if isTemporary { try? FileManager.default.removeItem(at: picture) } }
        if isOn, !isFine(picture, file.mime, analyzer) {
            LatestFromThem.blurred = thing.id
            return LatestFromThem.tidy()
        }
        if LatestFromThem.keep(picture, of: thing, middle: faces(in: picture) ?? CGPoint(x: 0.5, y: 0.42), isSharp: true) {
            WidgetCenter.shared.reloadTimelines(ofKind: LatestFromThem.kind)
        }
    }

    /// The middle of the faces (small ones far behind don't count), from the picture's top left corner.
    private static func faces(in picture: URL) -> CGPoint? {
        let request = VNDetectFaceRectanglesRequest()
        try? VNImageRequestHandler(url: picture, options: [:]).perform([request])
        let boxes = (request.results ?? []).map { $0.boundingBox }
        guard let largest = boxes.map({ $0.width * $0.height }).max() else { return nil }
        let all = boxes.filter { $0.width * $0.height > largest * 0.25 }.reduce(CGRect.null) { $0.union($1) }
        return CGPoint(x: min(max(all.midX, 0), 1), y: min(max(1 - all.midY, 0), 1))
    }

    private final class Answer: @unchecked Sendable { var isFine = false }

    /// Apple's answer, waited for (this runs on a queue of its own). None in time: not fine.
    private static func isFine(_ picture: URL, _ mime: String, _ analyzer: SystemSensitivityAnalyzer) -> Bool {
        let answer = Answer(), done = DispatchSemaphore(value: 0)
        Task.detached {
            let verdict = await SensitiveMedia.verdict(kind: SensitiveMedia.kind(mime: mime), received: true, file: picture, analyzer: analyzer)
            answer.isFine = verdict == .show
            done.signal()
        }
        return done.wait(timeout: .now() + 20) == .success && answer.isFine
    }
}
