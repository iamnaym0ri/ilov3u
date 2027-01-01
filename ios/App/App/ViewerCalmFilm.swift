import AVFoundation
import Foundation
import Ilov3uKit

/// A film that lies behind a page (their own backdrop on the shrine), made small: the page plays it round and round from its
/// memory, so it may not be large there. As it was filmed, fifteen seconds can be 60 MB; made 720 across, without its sound,
/// they're about 10. Asked for as `ilov3u-media://item/<id>/calm` (MediaScheme.swift), made once, kept beside the opened film.
enum ViewerCalmFilm {
    /// One no larger than this is given as it is.
    static let most: UInt64 = 12 * 1024 * 1024
    /// (A backdrop has fifteen seconds at most.)
    private static let longest = CMTime(value: 20, timescale: 1)
    private static let one = NSLock()
    /// (Written once, before the wait for it ends.)
    private final class Answer: @unchecked Sendable { var film: (track: AVAssetTrack, span: CMTimeRange, turn: CGAffineTransform)? }

    /// Makes it, and waits for it: never on the main thread. One at a time.
    static func make(from film: URL, mime: String, to out: URL) throws {
        one.lock()
        defer { one.unlock() }
        let fm = FileManager.default
        guard !fm.fileExists(atPath: out.path) else { return }
        let asset = AVURLAsset(url: film, options: [AVURLAssetOverrideMIMETypeKey: MediaName.film(mime)])
        let ready = DispatchSemaphore(value: 0)
        let answer = Answer()
        Task.detached(priority: .userInitiated) {
            defer { ready.signal() }
            guard let track = try? await asset.loadTracks(withMediaType: .video).first,
                  let (span, turn) = try? await track.load(.timeRange, .preferredTransform) else { return }
            answer.film = (track, span, turn)
        }
        ready.wait()
        let silent = AVMutableComposition()
        guard let film = answer.film, let line = silent.addMutableTrack(withMediaType: .video, preferredTrackID: kCMPersistentTrackID_Invalid) else { throw MediaError.noFile }
        try line.insertTimeRange(CMTimeRange(start: film.span.start, duration: CMTimeMinimum(film.span.duration, longest)), of: film.track, at: .zero)
        line.preferredTransform = film.turn
        guard let export = AVAssetExportSession(asset: silent, presetName: AVAssetExportPreset1280x720) else { throw MediaError.noFile }
        // (Under a name MediaScheme.sweep clears away, should the app end in the middle.)
        let made = fm.temporaryDirectory.appendingPathComponent("out-\(UUID().uuidString).mp4")
        defer { try? fm.removeItem(at: made) }
        export.outputURL = made
        export.outputFileType = .mp4
        export.shouldOptimizeForNetworkUse = true
        export.exportAsynchronously { ready.signal() }
        ready.wait()
        guard export.status == .completed else { throw MediaError.noFile }
        try? fm.setAttributes([.protectionKey: FileProtectionType.complete], ofItemAtPath: made.path)
        try fm.moveItem(at: made, to: out)
    }
}
