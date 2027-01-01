import AVFoundation
import Ilov3uKit
import UIKit
import VideoToolbox

/// Makes one film as small as it needs to be (SendRules.plan): HEVC from the phone's own encoder, ordinary colour (HDR is
/// brought down by the composition's 709 properties), turned the way it's looked at, stereo AAC. No metadata of the original
/// is ever handed over, and no track but its picture and its sound.
///
/// `look` and `shrink` wait for the answer: they're called on a queue of their own, never the main thread. `stop` may come
/// from anywhere, and `shrink` then throws `.stopped`.
final class FilmShrinker {
    enum Trouble: Error {
        /// It isn't a film this phone can read.
        case unread
        case stopped
        /// iOS took the encoder away (the app left the screen, a call came in): it starts again later.
        case interrupted
        case failed
    }

    /// Leaves the sound out (the shrine never plays it). Set before `shrink`.
    var isSilent = false

    private let lock = NSLock()
    private var isStopped = false
    private var wantsStop: Bool { lock.withLock { isStopped } }
    /// Held while a sample is handed to the writer: once it's shut nobody touches the writer any more, and it may be cancelled.
    private let gate = NSLock()
    private var isShut = false

    func stop() { lock.withLock { isStopped = true } }

    // MARK: looking

    /// What a film is: its length, its size the way it's looked at, its colours.
    static func look(at url: URL) throws -> SendRules.Film {
        let bytes = StageFiles.bytes(url)
        return try waited {
            let asset = AVURLAsset(url: url)
            guard let track = try await asset.loadTracks(withMediaType: .video).first else { throw Trouble.unread }
            let duration = try await asset.load(.duration)
            let (size, turn, fps, kinds) = try await track.load(.naturalSize, .preferredTransform, .nominalFrameRate, .formatDescriptions)
            let seen = CGRect(origin: .zero, size: size).applying(turn).standardized
            let seconds = duration.seconds
            guard seconds.isFinite, seconds > 0, seen.width >= 2, seen.height >= 2 else { throw Trouble.unread }
            let plain: Set<CMVideoCodecType> = [kCMVideoCodecType_H264, kCMVideoCodecType_HEVC]
            return SendRules.Film(
                seconds: seconds, width: Int(seen.width.rounded()), height: Int(seen.height.rounded()), bytes: bytes, fps: Double(fps),
                isHDR: kinds.contains(where: isHDR), isPlain: !kinds.isEmpty && kinds.allSatisfy { plain.contains(CMFormatDescriptionGetMediaSubType($0)) }
            )
        }
    }

    private static func isHDR(_ kind: CMFormatDescription) -> Bool {
        guard let curve = CMFormatDescriptionGetExtension(kind, extensionKey: kCMFormatDescriptionExtension_TransferFunction) as? String else { return false }
        return curve == kCMFormatDescriptionTransferFunction_ITU_R_2100_HLG as String || curve == kCMFormatDescriptionTransferFunction_SMPTE_ST_2084_PQ as String
    }

    /// The film's first picture as a JPEG at `output`, `edge` pixels at most.
    static func picture(of film: URL, edge: Int, to output: URL) -> (width: Int, height: Int)? {
        let generator = AVAssetImageGenerator(asset: AVURLAsset(url: film))
        generator.appliesPreferredTrackTransform = true
        generator.maximumSize = CGSize(width: edge, height: edge)
        guard let image = try? generator.copyCGImage(at: .zero, actualTime: nil),
              let data = UIImage(cgImage: image).jpegData(compressionQuality: 0.8),
              (try? data.write(to: output, options: .atomic)) != nil else { return nil }
        return (image.width, image.height)
    }

    // MARK: shrinking

    /// Writes `input` to `output` (an .mp4) as `goal` says; `moved` hears how far it is, 0 to 1. Nothing is left at `output`
    /// when it throws.
    func shrink(_ input: URL, to output: URL, _ goal: SendRules.Smaller, moved: @escaping (Double) -> Void) throws {
        try? FileManager.default.removeItem(at: output)
        do {
            let film = try FilmShrinker.waited { try await FilmShrinker.prepare(input, goal) }
            try run(film, to: output, goal, moved: moved)
        } catch {
            try? FileManager.default.removeItem(at: output)
            if wantsStop { throw Trouble.stopped }
            if let known = error as? Trouble { throw known }
            throw FilmShrinker.trouble(error)
        }
    }

    private struct Prepared {
        let asset: AVURLAsset
        let duration: CMTime
        let picture: AVAssetTrack
        let sound: AVAssetTrack?
        let composition: AVVideoComposition
    }

    private static func prepare(_ input: URL, _ goal: SendRules.Smaller) async throws -> Prepared {
        let asset = AVURLAsset(url: input, options: [AVURLAssetPreferPreciseDurationAndTimingKey: true])
        guard let track = try await asset.loadTracks(withMediaType: .video).first else { throw Trouble.unread }
        let duration = try await asset.load(.duration)
        let (size, turn, fps) = try await track.load(.naturalSize, .preferredTransform, .nominalFrameRate)
        let seen = CGRect(origin: .zero, size: size).applying(turn).standardized
        guard seen.width > 0, seen.height > 0, duration.seconds > 0 else { throw Trouble.unread }

        let layer = AVMutableVideoCompositionLayerInstruction(assetTrack: track)
        layer.setTransform(
            turn.concatenating(CGAffineTransform(translationX: -seen.minX, y: -seen.minY))
                .concatenating(CGAffineTransform(scaleX: CGFloat(goal.width) / seen.width, y: CGFloat(goal.height) / seen.height)),
            at: .zero
        )
        let all = AVMutableVideoCompositionInstruction()
        all.timeRange = CMTimeRange(start: .zero, duration: duration)
        all.layerInstructions = [layer]
        let composition = AVMutableVideoComposition()
        composition.instructions = [all]
        composition.renderSize = CGSize(width: goal.width, height: goal.height)
        composition.frameDuration = CMTime(value: 1000, timescale: CMTimeScale((goal.fps * 1000).rounded()))
        // The film's own moments, unless it has more pictures a second than it needs.
        if Double(fps) <= goal.fps + 1 { composition.sourceTrackIDForFrameTiming = track.trackID }
        composition.colorPrimaries = AVVideoColorPrimaries_ITU_R_709_2
        composition.colorTransferFunction = AVVideoTransferFunction_ITU_R_709_2
        composition.colorYCbCrMatrix = AVVideoYCbCrMatrix_ITU_R_709_2
        return Prepared(asset: asset, duration: duration, picture: track, sound: try await sound(of: asset), composition: composition)
    }

    /// One sound track: newer iPhones write the same sound twice, in stereo and all around, and both together are twice as loud.
    private static func sound(of asset: AVURLAsset) async throws -> AVAssetTrack? {
        var other: AVAssetTrack?
        for track in try await asset.loadTracks(withMediaType: .audio) {
            let (isOn, kinds) = try await track.load(.isEnabled, .formatDescriptions)
            guard let kind = kinds.first else { continue }
            let format = CMFormatDescriptionGetMediaSubType(kind)
            if isOn, format == kAudioFormatMPEG4AAC || format == kAudioFormatLinearPCM { return track }
            if other == nil, isOn { other = track }
        }
        return other
    }

    private func run(_ film: Prepared, to output: URL, _ goal: SendRules.Smaller, moved: @escaping (Double) -> Void) throws {
        let reader = try AVAssetReader(asset: film.asset)
        let writer = try AVAssetWriter(outputURL: output, fileType: .mp4)
        writer.shouldOptimizeForNetworkUse = true
        writer.metadata = []

        let pictures = AVAssetReaderVideoCompositionOutput(videoTracks: [film.picture], videoSettings: [
            kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_420YpCbCr8BiPlanarVideoRange,
        ])
        pictures.videoComposition = film.composition
        pictures.alwaysCopiesSampleData = false
        let settings: [String: Any] = [
            AVVideoCodecKey: AVVideoCodecType.hevc,
            AVVideoWidthKey: goal.width,
            AVVideoHeightKey: goal.height,
            AVVideoColorPropertiesKey: [
                AVVideoColorPrimariesKey: AVVideoColorPrimaries_ITU_R_709_2,
                AVVideoTransferFunctionKey: AVVideoTransferFunction_ITU_R_709_2,
                AVVideoYCbCrMatrixKey: AVVideoYCbCrMatrix_ITU_R_709_2,
            ],
            AVVideoCompressionPropertiesKey: [
                AVVideoAverageBitRateKey: goal.bps,
                AVVideoExpectedSourceFrameRateKey: Int(goal.fps.rounded()),
                AVVideoMaxKeyFrameIntervalDurationKey: 2,
                AVVideoProfileLevelKey: kVTProfileLevel_HEVC_Main_AutoLevel as String,
            ] as [String: Any],
        ]
        guard reader.canAdd(pictures), writer.canApply(outputSettings: settings, forMediaType: .video) else { throw Trouble.failed }
        reader.add(pictures)
        let pictureInput = AVAssetWriterInput(mediaType: .video, outputSettings: settings)
        pictureInput.expectsMediaDataInRealTime = false
        guard writer.canAdd(pictureInput) else { throw Trouble.failed }
        writer.add(pictureInput)
        var streams: [(AVAssetReaderOutput, AVAssetWriterInput)] = [(pictures, pictureInput)]
        /// One for each stream, held while it takes a sample: the reader mustn't be cancelled in the middle of that.
        var copying = [NSLock()]

        if let sound = film.sound, !isSilent {
            let samples = AVAssetReaderAudioMixOutput(audioTracks: [sound], audioSettings: [
                AVFormatIDKey: kAudioFormatLinearPCM,
                AVSampleRateKey: 44_100,
                AVNumberOfChannelsKey: 2,
                AVLinearPCMBitDepthKey: 16,
                AVLinearPCMIsFloatKey: false,
                AVLinearPCMIsBigEndianKey: false,
                AVLinearPCMIsNonInterleaved: false,
            ])
            samples.alwaysCopiesSampleData = false
            let soundInput = AVAssetWriterInput(mediaType: .audio, outputSettings: [
                AVFormatIDKey: kAudioFormatMPEG4AAC,
                AVSampleRateKey: 44_100,
                AVNumberOfChannelsKey: 2,
                AVEncoderBitRateKey: SendRules.audioBps,
            ])
            soundInput.expectsMediaDataInRealTime = false
            if reader.canAdd(samples), writer.canAdd(soundInput) {
                reader.add(samples)
                writer.add(soundInput)
                streams.append((samples, soundInput))
                copying.append(NSLock())
            }
        }

        guard reader.startReading() else { throw reader.error ?? Trouble.failed }
        guard writer.startWriting() else {
            reader.cancelReading()
            throw writer.error ?? Trouble.failed
        }
        writer.startSession(atSourceTime: .zero)

        let ended = DispatchSemaphore(value: 0)
        let pulse = Pulse()
        let length = max(film.duration.seconds, 0.1)
        for (n, (from, into)) in streams.enumerated() {
            let isPicture = n == 0
            carry(from, into, copying[n], on: DispatchQueue(label: "love.ilov3u.film.\(n)", qos: .userInitiated)) { time in
                pulse.beat()
                if isPicture, time.isNumeric { moved(min(1, max(0, time.seconds / length))) }
            } end: {
                ended.signal()
            }
        }
        // Waits for each stream's end, and looks up every half second: stopped, broken off by iOS, or stuck.
        var left = streams.count
        var isStuck = false
        while left > 0 {
            if ended.wait(timeout: .now() + 0.5) == .success { left -= 1; continue }
            isStuck = pulse.isStill(for: 45)
            if isStuck || wantsStop || writer.status == .failed || reader.status == .failed { break }
        }
        guard left == 0, !wantsStop, reader.status == .completed, writer.status == .writing else {
            let why = writer.error ?? reader.error
            gate.withLock { isShut = true }
            // No stream takes another sample from here on; one that is taking one finishes first. (If one never does, the reader
            // is left alone and goes with this film.)
            let still = Date().addingTimeInterval(10)
            let isQuiet = copying.allSatisfy { lock in
                guard lock.lock(before: still) else { return false }
                lock.unlock()
                return true
            }
            if isQuiet { reader.cancelReading() }
            writer.cancelWriting()
            if wantsStop { throw Trouble.stopped }
            // (Nothing moved for long: the app was asleep in between.)
            throw why ?? (isStuck ? Trouble.interrupted : Trouble.failed)
        }
        writer.endSession(atSourceTime: film.duration)
        writer.finishWriting { ended.signal() }
        ended.wait()
        guard writer.status == .completed else { throw writer.error ?? Trouble.failed }
        moved(1)
    }

    /// Hands one stream over, sample by sample, until its end; `end` is called once.
    private func carry(_ from: AVAssetReaderOutput, _ into: AVAssetWriterInput, _ copying: NSLock, on queue: DispatchQueue, each: @escaping (CMTime) -> Void, end: @escaping () -> Void) {
        var isOpen = true
        into.requestMediaDataWhenReady(on: queue) { [self] in
            while isOpen, into.isReadyForMoreMediaData {
                let goesOn = autoreleasepool { () -> Bool in
                    let taken = copying.withLock { () -> CMSampleBuffer? in gate.withLock({ isShut }) || wantsStop ? nil : from.copyNextSampleBuffer() }
                    guard let sample = taken, gate.withLock({ !isShut && into.append(sample) }) else { return false }
                    each(CMSampleBufferGetPresentationTimeStamp(sample))
                    return true
                }
                guard !goesOn else { continue }
                isOpen = false
                gate.withLock { if !isShut { into.markAsFinished() } }
                end()
            }
        }
    }

    /// When the last sample came through.
    private final class Pulse {
        private let lock = NSLock()
        private var last = DispatchTime.now()
        func beat() { lock.withLock { last = .now() } }
        func isStill(for seconds: Double) -> Bool { lock.withLock { DispatchTime.now() > last + seconds } }
    }

    // MARK: helpers

    private static func trouble(_ error: Error) -> Trouble {
        var here: NSError? = error as NSError
        while let one = here {
            if one.domain == AVFoundationErrorDomain {
                switch AVError.Code(rawValue: one.code) {
                case .operationInterrupted, .mediaServicesWereReset, .encoderTemporarilyUnavailable, .decoderTemporarilyUnavailable, .sessionWasInterrupted:
                    return .interrupted
                case .fileFormatNotRecognized, .decoderNotFound, .contentIsNotAuthorized, .contentIsProtected:
                    return .unread
                default: break
                }
            }
            // The encoder's session goes with the app's place on the screen.
            if one.domain == NSOSStatusErrorDomain, one.code == Int(kVTInvalidSessionErr) { return .interrupted }
            here = one.userInfo[NSUnderlyingErrorKey] as? NSError
        }
        return .failed
    }

    private final class Answer<T>: @unchecked Sendable { var result: Result<T, Error>? }

    /// An answer that comes later, waited for. Only on a queue of one's own.
    private static func waited<T>(_ work: @escaping () async throws -> T) throws -> T {
        let answer = Answer<T>(), done = DispatchSemaphore(value: 0)
        Task.detached(priority: .userInitiated) {
            do { answer.result = .success(try await work()) } catch { answer.result = .failure(error) }
            done.signal()
        }
        done.wait()
        guard let result = answer.result else { throw Trouble.failed }
        return try result.get()
    }
}
