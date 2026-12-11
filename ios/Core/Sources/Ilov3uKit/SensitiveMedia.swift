import Foundation

/// Received photos and videos under the person's Sensitive Content Warnings (phase 6b, App Review
/// guideline 1.2): when iOS's Sensitive Content Warnings (or Communication Safety) is on, a photo or
/// video from the partner that the system's on-device analysis finds sensitive is shown blurred,
/// with a tap to view. Off (the default), nothing is analysed and everything shows as it is. The
/// analysis runs on the phone (Apple's SensitiveContentAnalysis); nothing about it leaves the phone.
///
/// The app's analyser wraps `SCSensitivityAnalyzer` (CorePlugin.mediaSensitivity); the tests pass
/// their own.
public protocol SensitivityAnalyzing {
    /// Whether the person has Sensitive Content Warnings (or Communication Safety) on.
    var isOn: Bool { get }
    func isSensitive(image: URL) async throws -> Bool
    func isSensitive(video: URL) async throws -> Bool
}

public enum SensitiveMedia {
    public enum Kind: String { case image, video, other }
    public enum Verdict: String { case show, blur }

    /// The kind a file's type names (`image/…`, `video/…`; anything else isn't analysed).
    public static func kind(mime: String?) -> Kind {
        let mime = (mime ?? "").lowercased()
        if mime.hasPrefix("image/") { return .image }
        if mime.hasPrefix("video/") { return .video }
        return .other
    }

    /// How the page shows one file. Only the partner's photos and videos are analysed, and only with
    /// the setting on. An analysis that fails with the setting on blurs (a tap still shows it).
    public static func verdict(kind: Kind, received: Bool, file: URL, analyzer: SensitivityAnalyzing) async -> Verdict {
        guard analyzer.isOn, received, kind != .other else { return .show }
        do {
            let sensitive = kind == .image ? try await analyzer.isSensitive(image: file) : try await analyzer.isSensitive(video: file)
            return sensitive ? .blur : .show
        } catch {
            return .blur
        }
    }
}
