import ImageIO
import UIKit

/// The files one opening of the viewer has opened. What's to be seen once lies in the temporary folder until the viewer
/// closes, then it's gone; the rest stays in the cache, and isn't trimmed away while it's on screen. Any thread but the main
/// one, except `closeAll`.
final class ViewerFiles {
    private let lock = NSLock()
    private var opened: [URL: MediaScheme.Found] = [:]
    private var isClosed = false

    func find(_ url: URL, watch: ((Double) -> Void)? = nil) throws -> MediaScheme.Found {
        if let had = lock.withLock({ opened[url] }) { return had }
        let found = url.scheme == "https" ? try ViewerFiles.fetch(url) : try MediaScheme.find(url, watch: watch)
        MediaScheme.use(found.object, true)
        var isNew = false, isLate = false
        let kept: MediaScheme.Found = lock.withLock { () -> MediaScheme.Found in
            isLate = isClosed
            if let had = opened[url] { return had }
            isNew = !isClosed
            if isNew { opened[url] = found }
            return found
        }
        if !isNew {
            // (Somebody else was quicker, or the viewer closed meanwhile.)
            MediaScheme.use(found.object, false)
            if found.temporary { try? FileManager.default.removeItem(at: found.url) }
        }
        if isLate { throw CocoaError(.userCancelled) }
        return kept
    }

    /// The viewer has gone: the files are closed, what was to be seen once is removed.
    func closeAll() {
        let all = lock.withLock { () -> [MediaScheme.Found] in
            isClosed = true
            defer { opened = [:] }
            return Array(opened.values)
        }
        DispatchQueue.global(qos: .userInitiated).async {
            for one in all {
                MediaScheme.use(one.object, false)
                if one.temporary { try? FileManager.default.removeItem(at: one.url) }
            }
        }
    }

    /// A GIF from where the page has it from too (its address is checked there, lib/chatItems.js).
    private static func fetch(_ url: URL) throws -> MediaScheme.Found {
        let done = DispatchSemaphore(value: 0)
        let to = FileManager.default.temporaryDirectory.appendingPathComponent("out-\(UUID().uuidString)")
        var mime: String?
        URLSession.shared.downloadTask(with: URLRequest(url: url, timeoutInterval: 30)) { file, response, _ in
            if let file, let http = response as? HTTPURLResponse, (200..<300).contains(http.statusCode), (try? FileManager.default.moveItem(at: file, to: to)) != nil {
                mime = http.mimeType ?? "image/gif"
            }
            done.signal()
        }.resume()
        done.wait()
        guard let mime else { throw CocoaError(.fileReadUnknown) }
        return MediaScheme.Found(url: to, mime: mime, temporary: true, object: nil)
    }
}

/// One picture or film of the viewer: at its place on the screen, two fingers or two taps zoom in on it. Main thread only.
final class ViewerPage: UIView, UIScrollViewDelegate {
    let index: Int
    let slide: ViewerSlide
    /// The picture itself, at its place; at closing it's what flies back to its tile.
    let canvas = UIView()
    let film: ViewerFilm?
    /// The whole photo is here.
    var onPicture: ((UIImage) -> Void)?
    /// Its size, as the page said it, or as the picture turned out to be: then it wants its place again.
    private(set) var shape: CGSize
    var onShape: (() -> Void)?
    /// The film changed: what's at the foot follows.
    var onFilm: (() -> Void)?

    private let pictures: ViewerPictures
    private let files: ViewerFiles
    private let zoomer = UIScrollView()
    private let picture = UIImageView()
    private let go: ViewerGo?
    private let ring = ViewerGo()
    private var sorry: ViewerSorry?
    private var wanted: [ViewerPictures.Wanted] = []
    private var isFetching = false
    private var isWhole = false
    private var isNear = false
    private var isMoving = false
    private var isGone = false

    /// Where it stands at rest.
    var place = CGRect.zero {
        didSet { if place != oldValue { setNeedsLayout() } }
    }

    init(index: Int, slide: ViewerSlide, first: UIImage?, pictures: ViewerPictures, files: ViewerFiles, sound: ViewerSound) {
        self.index = index
        self.slide = slide
        self.pictures = pictures
        self.files = files
        shape = first.map { ViewerRules.shape(slide.size, real: $0.size) } ?? slide.size
        let isLoop = slide.kind == .gif && slide.loop != nil
        film = slide.isFilm || isLoop ? ViewerFilm(sound: sound, duration: slide.duration, isLoop: isLoop) : nil
        go = slide.isFilm ? ViewerGo() : nil
        super.init(frame: .zero)
        zoomer.delegate = self
        zoomer.contentInsetAdjustmentBehavior = .never
        zoomer.showsVerticalScrollIndicator = false
        zoomer.showsHorizontalScrollIndicator = false
        zoomer.decelerationRate = .fast
        zoomer.scrollsToTop = false
        addSubview(zoomer)
        zoomer.addSubview(canvas)
        canvas.clipsToBounds = true
        canvas.backgroundColor = ViewerLook.cream.withAlphaComponent(0.06)
        picture.contentMode = .scaleAspectFill
        picture.image = first
        if let film { canvas.addSubview(film) }
        canvas.addSubview(picture)
        if first != nil { canvas.backgroundColor = .clear }
        ring.isUserInteractionEnabled = false
        ring.isHidden = true
        addSubview(ring)
        if let go {
            addSubview(go)
            go.addAction(UIAction { [weak self] _ in
                ViewerTouch.light()
                self?.toggle()
            }, for: .touchUpInside)
        }
        film?.onChange = { [weak self] in self?.filmChanged() }
        canvas.isAccessibilityElement = true
        canvas.accessibilityTraits = .image
    }

    required init?(coder: NSCoder) { return nil }

    func say(count: Int) { canvas.accessibilityLabel = slide.spoken(index, of: count) }

    // MARK: where it stands

    var isAtRest: Bool { zoomer.zoomScale <= zoomer.minimumZoomScale + 0.01 }
    var pan: UIPanGestureRecognizer { zoomer.panGestureRecognizer }

    override func layoutSubviews() {
        super.layoutSubviews()
        guard bounds.width > 0, place.width > 0, canvas.superview === zoomer else { return }
        if zoomer.frame != bounds || canvas.bounds.size != place.size {
            zoomer.zoomScale = 1
            zoomer.frame = bounds
            canvas.frame = CGRect(origin: .zero, size: place.size)
            zoomer.contentSize = place.size
            zoomer.minimumZoomScale = 1
            zoomer.maximumZoomScale = ViewerRules.most(place.width / max(1, shape.width))
            film?.frame = canvas.bounds
            picture.frame = canvas.bounds
        }
        put()
    }

    /// Keeps it in its place, zoomed or not, and the button on its middle.
    private func put() {
        let space = ViewerRules.inset(place, zoom: zoomer.zoomScale, in: bounds.size)
        let inset = UIEdgeInsets(top: space.y, left: space.x, bottom: max(0, bounds.height - space.y - canvas.frame.height), right: space.x)
        if zoomer.contentInset != inset { zoomer.contentInset = inset }
        zoomer.isScrollEnabled = !isAtRest // (at rest a finger turns the page, or pulls it away)
        if isAtRest { zoomer.contentOffset = CGPoint(x: -space.x, y: -space.y) }
        let middle = zoomer.convert(CGPoint(x: canvas.frame.midX, y: canvas.frame.midY), to: self)
        go?.center = middle
        ring.center = middle
        sorry?.center = CGPoint(x: bounds.midX, y: min(max(middle.y, 160), bounds.height - 160))
    }

    func viewForZooming(in scrollView: UIScrollView) -> UIView? { sorry == nil ? canvas : nil }
    func scrollViewDidZoom(_ scrollView: UIScrollView) { put() }
    func scrollViewDidScroll(_ scrollView: UIScrollView) {
        let middle = zoomer.convert(CGPoint(x: canvas.frame.midX, y: canvas.frame.midY), to: self)
        go?.center = middle
        ring.center = middle
    }
    func scrollViewDidEndZooming(_ scrollView: UIScrollView, with view: UIView?, atScale scale: CGFloat) {
        if scale > 1.2 { sharpen() }
    }

    /// Two taps: in on that place, or back out.
    func zoom(at point: CGPoint) {
        guard sorry == nil else { return }
        guard isAtRest else { return zoomer.setZoomScale(1, animated: !UIAccessibility.isReduceMotionEnabled) }
        let scale = min(zoomer.maximumZoomScale, ViewerRules.near(place.size, in: bounds.size))
        let there = convert(point, to: canvas)
        let size = CGSize(width: bounds.width / scale, height: bounds.height / scale)
        zoomer.zoom(to: CGRect(x: there.x - size.width / 2, y: there.y - size.height / 2, width: size.width, height: size.height), animated: !UIAccessibility.isReduceMotionEnabled)
        sharpen()
    }

    func rest() { if !isAtRest { zoomer.setZoomScale(1, animated: false) } }

    // MARK: its picture

    var image: UIImage? { picture.image }

    /// A picture of it is here.
    private func take(_ image: UIImage) {
        picture.image = image
        canvas.backgroundColor = .clear
        let real = ViewerRules.shape(slide.size, real: image.size)
        guard abs(real.width / max(1, real.height) - shape.width / max(1, shape.height)) > 0.01 else { return }
        shape = real
        onShape?()
    }

    /// A small one at once, then the whole one. A film is only fetched when somebody plays it.
    func load() {
        guard !isGone, place.width > 0 else { return }
        let scale = traitCollection.displayScale > 0 ? traitCollection.displayScale : 3
        if picture.image == nil, let small = slide.thumb {
            wanted.append(pictures.small(small, pixels: ViewerRules.pixels(place: place.size, scale: scale, near: false)) { [weak self] image in
                guard let self, let image, self.picture.image == nil else { return }
                self.take(image)
            })
        }
        if slide.isFilm { return }
        if let film, let loop = slide.loop {
            guard !UIAccessibility.isReduceMotionEnabled else { return }
            if !film.hasFile { fetch(loop) { found in film.open(found.url, mime: found.mime) } }
            return
        }
        guard !isWhole, let src = slide.src else { return }
        isWhole = true
        waits()
        let files = files
        let isGif = slide.kind == .gif
        let watch: (Double) -> Void = { [weak self] fraction in DispatchQueue.main.async { self?.waits(fraction) } }
        wanted.append(pictures.photo(pixels: ViewerRules.pixels(place: place.size, scale: scale, near: false), from: { try files.find(src, watch: watch).url }) { [weak self] image in
            guard let self else { return }
            self.ring.isHidden = true
            guard let image else {
                self.isWhole = false
                return self.fails()
            }
            self.take(image)
            self.onPicture?(image)
            if isGif { self.move(src) }
        })
    }

    /// Nothing for a moment, then a ring that shows how much of it is here.
    private func waits(_ fraction: Double? = nil) {
        guard isWhole, !isNear, sorry == nil, fraction.map({ $0 < 1 }) ?? true else { return }
        ring.isHidden = false
        ring.showWaiting(fraction)
        ring.accessibilityLabel = "the picture is opening"
    }

    /// Zoomed in: read once more, larger (never larger than it is).
    private func sharpen() {
        guard slide.kind == .image, isWhole, !isNear, let src = slide.src, picture.image != nil else { return }
        isNear = true
        let files = files
        wanted.append(pictures.photo(pixels: ViewerRules.pixels(place: place.size, scale: 3, near: true), from: { try files.find(src).url }) { [weak self] image in
            if let image { self?.picture.image = image }
        })
    }

    /// A GIF that isn't a film: iOS shows its pictures one after the other, without holding them all.
    private func move(_ src: URL) {
        guard !isMoving, !UIAccessibility.isReduceMotionEnabled else { return }
        isMoving = true
        let files = files
        DispatchQueue.global(qos: .userInitiated).async { [weak self] in
            guard let file = try? files.find(src).url, ViewerPictures.moves(file) else { return }
            DispatchQueue.main.async {
                _ = CGAnimateImageAtURLWithBlock(file as CFURL, nil) { _, image, stop in
                    guard let self, !self.isGone, self.isMoving else {
                        stop.pointee = true
                        return
                    }
                    self.picture.image = UIImage(cgImage: image)
                }
            }
        }
    }

    // MARK: its film

    /// Plays it: from its file, or as soon as that's here.
    func play() {
        guard let film, !film.isLoop, !isGone else { return }
        if film.hasFile { return film.play() }
        film.waits(nil)
        guard let src = slide.src else { return film.fails() }
        fetch(src) { found in film.open(found.url, mime: found.mime) }
    }

    func toggle() {
        guard let film else { return }
        if case .wait = film.state { film.pause() } else if film.state == .play { film.pause() } else { play() }
    }

    private func fetch(_ src: URL, done: @escaping (MediaScheme.Found) -> Void) {
        guard !isFetching else { return }
        isFetching = true
        let files = files
        DispatchQueue.global(qos: .userInitiated).async { [weak self] in
            let found = try? files.find(src) { fraction in
                DispatchQueue.main.async {
                    guard let film = self?.film, film.wants, !film.isLoop else { return }
                    film.waits(fraction)
                }
            }
            DispatchQueue.main.async {
                guard let self, !self.isGone else { return }
                self.isFetching = false
                if let found {
                    done(found)
                } else if let film = self.film, !film.isLoop {
                    // (Nobody waits for it any more: it's only its picture again.)
                    if film.wants { film.fails() }
                } else {
                    self.fails()
                }
            }
        }
    }

    private func filmChanged() {
        guard let film, !film.isLoop else {
            picture.isHidden = film?.state == .play
            return
        }
        switch film.state {
        case .rest:
            go?.isHidden = false
            go?.showPlay()
        case .wait(let fraction):
            go?.isHidden = false
            go?.showWaiting(fraction)
        case .play, .pause:
            go?.isHidden = true
        case .sorry:
            go?.isHidden = true
            fails()
        }
        if film.state != .sorry { away() }
        picture.isHidden = film.hasBegun
        onFilm?()
    }

    // MARK: when it won't

    private func fails() {
        guard sorry == nil, !isGone else { return }
        ring.isHidden = true
        let new = ViewerSorry(film: slide.isFilm)
        new.again.addAction(UIAction { [weak self] _ in
            guard let self else { return }
            ViewerTouch.light()
            self.away()
            if let again = self.tryAgain {
                self.tryAgain = nil
                return again()
            }
            if self.slide.isFilm { self.play() } else { self.load() }
        }, for: .touchUpInside)
        sorry = new
        addSubview(new)
        new.bounds.size = new.systemLayoutSizeFitting(UIView.layoutFittingCompressedSize)
        put()
        UIAccessibility.post(notification: .layoutChanged, argument: new)
    }

    // What's to be seen once is all fetched before any of it shows (ViewerScreen.openOnce).
    func waitsForOnce(_ fraction: Double?) {
        away()
        go?.isHidden = true
        ring.isHidden = false
        ring.showWaiting(fraction)
    }
    func onceIsHere() {
        ring.isHidden = true
        go?.isHidden = false
    }
    func failsOnce(again: @escaping () -> Void) {
        tryAgain = again
        fails()
    }
    private var tryAgain: (() -> Void)?

    private func away() {
        sorry?.removeFromSuperview()
        sorry = nil
    }

    // MARK: coming and going

    /// It's no longer the open one.
    func leaves() {
        rest()
        if film?.isLoop == false { film?.pause() }
    }

    /// It's the flight's turn: only the picture is left here.
    func bareForFlight() {
        go?.isHidden = true
        ring.isHidden = true
        away()
    }

    /// Taken off the screen for good.
    func end() {
        isGone = true
        isMoving = false
        wanted.forEach { $0.cancel() }
        wanted = []
        film?.onChange = nil
        film?.close()
        picture.image = nil
    }
}
