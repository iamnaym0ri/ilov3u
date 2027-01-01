import AVFoundation
import UIKit

/// The sound while films play in the viewer (round 13). It takes the phone's sound for a film that's heard, also with the
/// silent switch on, and none for one that's muted; at closing it gives it back as it was. Its own queue: asking iOS for the
/// sound can take a moment.
final class ViewerSound {
    private let queue = DispatchQueue(label: "love.ilov3u.viewer.sound", qos: .userInitiated)
    private var before: (category: AVAudioSession.Category, mode: AVAudioSession.Mode, options: AVAudioSession.CategoryOptions)?
    private var isAloud: Bool?
    /// Whether any film was heard since it opened, also when it's muted by now: their music was stopped for it.
    private var wasHeard = false

    /// A film is about to play: heard, or muted (then whatever else plays on the phone goes on). `then` on the main thread.
    func take(aloud: Bool, then: @escaping () -> Void) {
        queue.async { [self] in
            let session = AVAudioSession.sharedInstance()
            if before == nil { before = (session.category, session.mode, session.categoryOptions) }
            if isAloud != aloud {
                isAloud = aloud
                try? session.setCategory(aloud ? .playback : .ambient, mode: aloud ? .moviePlayback : .default, options: [])
            }
            if aloud {
                wasHeard = true
                try? session.setActive(true)
            }
            DispatchQueue.main.async(execute: then)
        }
    }

    /// The viewer goes: music that was on may go on, and the page's own sound has its kind back.
    func giveBack() {
        queue.async { [self] in
            guard let was = before else { return }
            before = nil
            let session = AVAudioSession.sharedInstance()
            if wasHeard { try? session.setActive(false, options: .notifyOthersOnDeactivation) }
            wasHeard = false
            isAloud = nil
            try? session.setCategory(was.category, mode: was.mode, options: was.options)
        }
    }
}

/// One film of the viewer, played straight from its opened file: nothing of it lies in memory but what's on screen. Its
/// picture lies over it until it runs. Main thread only.
final class ViewerFilm: UIView {
    enum State: Equatable {
        /// Its picture and the play button: not begun, or at its end.
        case rest
        /// On its way: how much of it is here (0 to 1), nil when that can't be said.
        case wait(Double?)
        case play
        case pause
        /// It won't open.
        case sorry
    }

    override class var layerClass: AnyClass { AVPlayerLayer.self }
    private var screen: AVPlayerLayer? { layer as? AVPlayerLayer }

    private(set) var state: State = .rest
    /// Something changed: the state, the sound.
    var onChange: (() -> Void)?
    /// It moved on: the time and the length.
    var onTime: ((Double, Double) -> Void)?
    /// It's about to be heard: whatever else plays stops.
    var onAloud: (() -> Void)?
    /// A GIF as a small film: it goes round without a sound or a button.
    let isLoop: Bool
    var isMuted = false {
        didSet {
            guard isMuted != oldValue else { return }
            player?.isMuted = isMuted
            if wants, !isLoop {
                if !isMuted { onAloud?() }
                sound.take(aloud: !isMuted) {}
            }
            onChange?()
        }
    }

    private let sound: ViewerSound
    private let said: Double
    private var player: AVPlayer?
    private var watches: [NSKeyValueObservation] = []
    private var ticks: Any?
    private var ends: [NSObjectProtocol] = []
    /// Somebody wants it to play (it may still be on its way).
    private(set) var wants = false
    /// Whether it has shown more than its picture.
    private(set) var hasBegun = false
    /// A finger is on the line; whether it was playing before.
    private var held: Bool?
    /// The same file under a name with an ending, for a film iOS won't open without one.
    private var link: URL?
    private var source: (file: URL, mime: String)?
    private var isSeeking = false
    private var nextPlace: Double?

    init(sound: ViewerSound, duration: Double, isLoop: Bool = false) {
        self.sound = sound
        self.said = duration
        self.isLoop = isLoop
        super.init(frame: .zero)
        isUserInteractionEnabled = false
        backgroundColor = .clear
        screen?.videoGravity = .resizeAspect
    }

    required init?(coder: NSCoder) { return nil }

    deinit { letGo() }

    var hasFile: Bool { player != nil }
    /// A finger is on the line right now.
    var isHeld: Bool { held != nil }
    var length: Double {
        let real = player?.currentItem?.duration.seconds ?? .nan
        return real.isFinite && real > 0 ? real : said
    }
    var time: Double {
        let now = player?.currentTime().seconds ?? 0
        return now.isFinite ? max(0, now) : 0
    }

    // MARK: its file

    /// Somebody wants to see it and its file isn't here yet.
    func waits(_ fraction: Double?) {
        guard player == nil else { return }
        wants = true
        set(.wait(fraction))
    }

    /// It couldn't be fetched.
    func fails() {
        letGo()
        wants = false
        set(.sorry)
    }

    /// Its opened file (it has no ending, so it's said what it is), or a GIF's own address.
    func open(_ file: URL, mime: String) {
        letGo()
        source = (file, mime)
        start(file, options: file.isFileURL ? [AVURLAssetOverrideMIMETypeKey: MediaName.film(mime)] : [:])
    }

    private func start(_ file: URL, options: [String: Any]) {
        let item = AVPlayerItem(asset: AVURLAsset(url: file, options: options))
        let player = AVPlayer(playerItem: item)
        player.isMuted = isMuted || isLoop
        player.allowsExternalPlayback = false
        player.automaticallyWaitsToMinimizeStalling = !file.isFileURL // (it's all here: it goes at once)
        player.actionAtItemEnd = isLoop ? .none : .pause
        player.preventsDisplaySleepDuringVideoPlayback = !isLoop
        self.player = player
        screen?.player = player
        // (KVO answers on whatever thread changed it.)
        watches = [
            item.observe(\.status) { [weak self] _, _ in DispatchQueue.main.async { self?.look() } },
            player.observe(\.timeControlStatus) { [weak self] _, _ in DispatchQueue.main.async { self?.look() } },
        ]
        let center = NotificationCenter.default
        ends = [
            center.addObserver(forName: .AVPlayerItemDidPlayToEndTime, object: item, queue: .main) { [weak self] _ in self?.ended() },
            center.addObserver(forName: .AVPlayerItemFailedToPlayToEndTime, object: item, queue: .main) { [weak self] _ in self?.fails() },
        ]
        if !isLoop {
            ticks = player.addPeriodicTimeObserver(forInterval: CMTime(value: 1, timescale: 30), queue: .main) { [weak self] _ in
                guard let self, self.held == nil else { return }
                self.onTime?(self.time, self.length)
            }
        }
        if wants { play() }
    }

    /// iOS wouldn't open it by what it was told: once more, under a name with an ending (a second name for the same file,
    /// no copy).
    private func tryNamed() {
        guard link == nil, let source, source.file.isFileURL else { return fails() }
        let named = FileManager.default.temporaryDirectory.appendingPathComponent("out-\(UUID().uuidString).\(MediaName.ending(source.mime, film: true))")
        let goes = wants
        letGo()
        link = named
        self.source = source
        wants = goes
        DispatchQueue.global(qos: .userInitiated).async { [weak self] in
            let isThere = (try? FileManager.default.linkItem(at: source.file, to: named)) != nil
            DispatchQueue.main.async {
                guard let self, self.link == named else {
                    try? FileManager.default.removeItem(at: named)
                    return
                }
                isThere ? self.start(named, options: [:]) : self.fails()
            }
        }
    }

    private func letGo() {
        if let link { DispatchQueue.global(qos: .utility).async { try? FileManager.default.removeItem(at: link) } }
        link = nil
        source = nil
        watches.forEach { $0.invalidate() }
        watches = []
        ends.forEach { NotificationCenter.default.removeObserver($0) }
        ends = []
        if let ticks { player?.removeTimeObserver(ticks) }
        ticks = nil
        player?.pause()
        player = nil
        (layer as? AVPlayerLayer)?.player = nil
        isSeeking = false
        nextPlace = nil
        held = nil
    }

    /// Its file is closed; it's a picture again.
    func close() {
        letGo()
        wants = false
        hasBegun = false
        set(.rest)
    }

    // MARK: playing

    func play() {
        wants = true
        guard let player else { return set(.wait(nil)) }
        if isLoop {
            player.play()
            return
        }
        if !isMuted { onAloud?() }
        set(.wait(nil))
        sound.take(aloud: !isMuted) { [weak self] in
            guard let self, self.wants, self.held == nil else { return }
            self.player?.play()
            self.look()
        }
    }

    func pause() {
        wants = false
        player?.pause()
        look()
    }

    func toggle() {
        switch state {
        case .play, .wait: pause()
        case .rest, .pause: play()
        case .sorry: break
        }
    }

    private func look() {
        guard let player, let item = player.currentItem else {
            if !wants, case .wait = state { set(.rest) }
            return
        }
        if item.status == .failed { return tryNamed() }
        guard held == nil else { return }
        switch player.timeControlStatus {
        case .playing:
            hasBegun = true
            set(.play)
        case .waitingToPlayAtSpecifiedRate:
            set(.wait(nil))
        case .paused:
            // (A call, headphones pulled out: iOS stopped it, and it stays stopped.)
            if wants, item.status == .readyToPlay, hasBegun, state == .play, time < length - 0.2 { wants = false }
            if !wants { set(hasBegun ? .pause : .rest) }
        @unknown default:
            break
        }
    }

    private func ended() {
        guard !isLoop else {
            player?.seek(to: .zero)
            return
        }
        guard held == nil else { return }
        wants = false
        hasBegun = false
        player?.pause()
        player?.seek(to: .zero, toleranceBefore: .zero, toleranceAfter: .zero)
        set(.rest)
        onTime?(0, length)
    }

    private func set(_ new: State) {
        guard new != state else { return }
        state = new
        onChange?()
    }

    // MARK: the line

    /// A finger is on the line: it holds still, and goes on after if it was playing.
    func hold(_ on: Bool) {
        if on {
            guard held == nil else { return }
            held = wants
            hasBegun = true
            player?.pause()
        } else if let was = held {
            held = nil
            if was, time < length - 0.15 { play() } else {
                wants = false
                set(.pause)
            }
        }
    }

    /// To there, as quickly as the film can: the next place waits until the last one is shown.
    func seek(_ time: Double) {
        let to = min(max(0, time), length)
        guard !isSeeking else {
            nextPlace = to
            return
        }
        guard let player else { return }
        isSeeking = true
        let near = CMTime(value: 1, timescale: 20)
        player.seek(to: CMTime(seconds: to, preferredTimescale: 600), toleranceBefore: near, toleranceAfter: near) { [weak self] _ in
            DispatchQueue.main.async {
                guard let self else { return }
                self.isSeeking = false
                if let next = self.nextPlace {
                    self.nextPlace = nil
                    self.seek(next)
                }
            }
        }
    }
}
