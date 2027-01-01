import UIKit

/// The pages side by side. A finger that lands on the play button may still turn the page.
private final class ViewerPager: UIScrollView {
    override func touchesShouldCancel(in view: UIView) -> Bool { true }
}

/// The app's full-screen viewer for photos and films (round 13), presented over the web page by ViewerPlugin: a picture grows
/// out of its tile, round corners and all, and goes back into it; swiping turns through everything opened together; pulled
/// up or down it follows the finger while the dark fades; a tap hides everything but the picture. It opens the sealed files
/// itself (MediaScheme.swift), so no film ever lies in the page. What it says and offers comes from the page as data, and what's
/// tapped goes back as an event. The page's own viewer (src/world/chat/viewerPage.js) has the same looks and measures.
final class ViewerScreen: UIViewController, UIScrollViewDelegate, UIGestureRecognizerDelegate {
    struct Opening {
        let id: String
        let slides: [ViewerSlide]
        let index: Int
        let isOnce: Bool
        let around: [Int: ViewerAround]
        let kept: Set<Int>
        /// The page's web view: its tiles' places are in its points.
        weak var page: UIView?
    }

    /// `what`: "at" (another picture is open), "action", "aloud" (a film is heard now), "place" (where's its tile right now?),
    /// "seen" (what's to be seen once is on the screen), "closed".
    var tell: ((_ what: String, _ data: [String: Any]) -> Void)?

    private let id: String
    private var slides: [ViewerSlide]
    private var index: Int
    private let isOnce: Bool
    private var around: [Int: ViewerAround]
    private var kept: Set<Int>
    private weak var page: UIView?
    private let first: UIImage?

    private let pictures = ViewerPictures()
    private let files = ViewerFiles()
    private let sound = ViewerSound()
    private let ground = UIView()
    private let pager = ViewerPager()
    private var pages: [Int: ViewerPage] = [:]
    private var bars: ViewerBars?
    private var edges = UIEdgeInsets.zero
    private var isMuted = false
    private var isBare = false
    /// The bars went by themselves while a film played: a photo after it has them again.
    private var hidItself = false
    private var isLeaving = false
    private var isIn = false
    private var isTurning = false
    /// What's to be seen once is all here, and the page knows it was seen.
    private var isSeen = false
    private var resting: DispatchWorkItem?
    private var pull: UIPanGestureRecognizer?
    private var waitsForPlace: ((ViewerTile?) -> Void)?
    private weak var saidNow: UIView?
    /// The picture on its way from its tile.
    private weak var flight: UIView?
    private static let between: CGFloat = 22

    init(_ opening: Opening, first: UIImage?) {
        id = opening.id
        slides = opening.slides
        index = opening.index
        isOnce = opening.isOnce
        around = opening.around
        kept = opening.kept
        page = opening.page
        self.first = first
        super.init(nibName: nil, bundle: nil)
        modalPresentationStyle = .overFullScreen
        modalPresentationCapturesStatusBarAppearance = true
        overrideUserInterfaceStyle = .dark
    }

    required init?(coder: NSCoder) { return nil }

    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .portrait }
    override var preferredStatusBarStyle: UIStatusBarStyle { isLeaving ? presentingViewController?.preferredStatusBarStyle ?? .default : .lightContent }
    override var prefersStatusBarHidden: Bool { isBare && !isLeaving }
    override var preferredStatusBarUpdateAnimation: UIStatusBarAnimation { .fade }
    override var prefersHomeIndicatorAutoHidden: Bool { isBare }

    private var isCalm: Bool { UIAccessibility.isReduceMotionEnabled }
    private var current: ViewerPage? { pages[index] }

    // MARK: building it

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .clear
        view.accessibilityViewIsModal = true
        ground.backgroundColor = ViewerLook.dark
        ground.alpha = 0
        view.addSubview(ground)
        pager.isPagingEnabled = true
        pager.showsHorizontalScrollIndicator = false
        pager.showsVerticalScrollIndicator = false
        pager.contentInsetAdjustmentBehavior = .never
        pager.scrollsToTop = false
        pager.clipsToBounds = false
        pager.delegate = self
        pager.isHidden = true
        view.addSubview(pager)

        let twice = UITapGestureRecognizer(target: self, action: #selector(tappedTwice))
        twice.numberOfTapsRequired = 2
        let once = UITapGestureRecognizer(target: self, action: #selector(tapped))
        once.require(toFail: twice)
        let pull = UIPanGestureRecognizer(target: self, action: #selector(pulled))
        pull.maximumNumberOfTouches = 1
        pull.delegate = self
        self.pull = pull
        pager.panGestureRecognizer.require(toFail: pull)
        for one in [twice, once, pull] as [UIGestureRecognizer] {
            one.delegate = self
            pager.addGestureRecognizer(one)
        }
    }

    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        guard view.bounds.width > 0 else { return }
        if bars == nil { build() }
        ground.frame = view.bounds
        bars?.frame = view.bounds
        let wide = view.bounds.width + Self.between
        let frame = CGRect(x: -Self.between / 2, y: 0, width: wide, height: view.bounds.height)
        if pager.frame != frame {
            isTurning = true
            pager.frame = frame
            pager.contentSize = CGSize(width: wide * CGFloat(slides.count), height: frame.height)
            pager.contentOffset = CGPoint(x: wide * CGFloat(index), y: 0)
            isTurning = false
            for one in pages.values { put(one) }
        }
    }

    private func build() {
        // (As they are with the clock there: it comes and goes with the rest, and the picture stays where it is.)
        edges = view.window?.safeAreaInsets ?? view.safeAreaInsets
        let bars = ViewerBars(slides: slides, once: isOnce, pictures: pictures, edges: edges)
        bars.frame = view.bounds
        bars.alpha = 0
        bars.onClose = { [weak self] in self?.leave() }
        bars.onGo = { [weak self] i in self?.turn(to: i) }
        bars.onAct = { [weak self] action in
            guard let self else { return }
            self.rest()
            self.tell?("action", ["index": self.index, "action": action])
        }
        bars.line.go.addAction(UIAction { [weak self] _ in
            ViewerTouch.light()
            self?.current?.toggle()
        }, for: .touchUpInside)
        bars.line.sound.addAction(UIAction { [weak self] _ in
            guard let self else { return }
            ViewerTouch.light()
            self.isMuted.toggle()
            for one in self.pages.values { one.film?.isMuted = self.isMuted }
            self.drawLine()
        }, for: .touchUpInside)
        bars.line.way.onHold = { [weak self] on in
            self?.current?.film?.hold(on)
            self?.drawLine()
        }
        bars.line.way.onSeek = { [weak self] time in
            guard let self, let film = self.current?.film else { return }
            film.seek(time)
            self.bars?.line.show(time: time, length: film.length)
        }
        view.addSubview(bars)
        self.bars = bars
        settle()
        current?.isHidden = true
    }

    private func place(_ size: CGSize) -> CGRect {
        ViewerRules.place(size, in: view.bounds.size, top: edges.top, bottom: edges.bottom, foot: bars?.footHeight ?? 0)
    }

    private func put(_ one: ViewerPage) {
        let wide = view.bounds.width + Self.between
        // (Its transform is the pull's: the place goes by the middle.)
        one.bounds = CGRect(origin: .zero, size: view.bounds.size)
        one.center = CGPoint(x: wide * CGFloat(one.index) + wide / 2, y: view.bounds.midY)
        one.place = place(one.shape)
        one.layoutIfNeeded()
    }

    /// The open picture and the ones beside it are there; everything further away is gone.
    private func settle() {
        guard view.bounds.width > 0 else { return }
        for (i, one) in pages where abs(i - index) > 1 {
            one.end()
            one.removeFromSuperview()
            pages[i] = nil
        }
        for i in [index, index + 1, index - 1] where slides.indices.contains(i) && pages[i] == nil {
            let one = ViewerPage(index: i, slide: slides[i], first: i == index && !isIn ? first : nil, pictures: pictures, files: files, sound: sound)
            one.film?.isMuted = isMuted
            one.film?.onAloud = { [weak self] in self?.tell?("aloud", [:]) }
            one.film?.onTime = { [weak self] time, length in
                guard let self, self.index == i else { return }
                self.bars?.line.show(time: time, length: length)
            }
            one.onFilm = { [weak self, weak one] in
                guard let self, self.index == i else { return }
                self.drawLine()
                // (At its end everything comes back.)
                if one?.film?.state == .rest, self.isBare { self.bare(false) } else { self.rest() }
            }
            one.onShape = { [weak self, weak one] in
                guard let self, let one, !self.isLeaving else { return }
                self.put(one)
            }
            one.say(count: slides.count)
            pages[i] = one
            pager.addSubview(one)
            put(one)
            // (What's to be seen once is all opened first: seen is seen.)
            if !isOnce || isSeen { one.load() } else { one.waitsForOnce(nil) }
        }
        draw()
    }

    private func draw() {
        bars?.show(index, around[index] ?? ViewerAround(), kept: kept)
        drawLine()
    }

    private func drawLine() {
        guard let line = bars?.line else { return }
        guard let film = current?.film, !film.isLoop, !isLeaving else {
            line.alpha = 0
            return
        }
        var runs = film.hasBegun
        if case .sorry = film.state { runs = false }
        let goes = film.wants || film.state == .play
        line.go.show(goes ? "pause" : "play", label: goes ? "pause the video" : "play the video")
        line.sound.show(isMuted ? "mute" : "sound", label: isMuted ? "sound on" : "sound off")
        line.show(time: film.time, length: film.length)
        if (line.alpha > 0.5) != runs {
            UIView.animate(withDuration: 0.18, delay: 0, options: [.allowUserInteraction, .beginFromCurrentState]) { line.alpha = runs ? 1 : 0 }
        }
    }

    // MARK: what the page says

    var name: String { id }

    func update(_ new: [Int: ViewerAround], kept: Set<Int>?) {
        for (i, one) in new { around[i] = one }
        if let kept { self.kept = kept }
        if let waits = waitsForPlace, let one = new[index] {
            waitsForPlace = nil
            waits(one.tile)
        }
        if !isLeaving { draw() }
    }

    /// More of them at the end, while it's open.
    func add(_ some: [ViewerSlide]) {
        guard !some.isEmpty, !isLeaving else { return }
        slides += some
        bars?.add(some)
        if view.bounds.width > 0 {
            pager.contentSize = CGSize(width: (view.bounds.width + Self.between) * CGFloat(slides.count), height: view.bounds.height)
            for one in pages.values {
                one.say(count: slides.count)
                put(one)
            }
            settle()
        }
    }

    /// A word over the picture: what was tapped is done, or didn't work.
    func say(title: String, text: String) {
        guard bars != nil, !isLeaving, !title.isEmpty else { return }
        saidNow?.removeFromSuperview()
        let said = ViewerSaid(title: title, text: text)
        said.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(said)
        NSLayoutConstraint.activate([
            said.centerXAnchor.constraint(equalTo: view.centerXAnchor),
            said.topAnchor.constraint(equalTo: view.topAnchor, constant: edges.top + 2),
            said.widthAnchor.constraint(lessThanOrEqualTo: view.widthAnchor, constant: -28),
        ])
        saidNow = said
        said.alpha = 0
        said.transform = isCalm ? .identity : CGAffineTransform(translationX: 0, y: -18)
        UIView.animate(withDuration: 0.28, delay: 0, options: [.curveEaseOut]) {
            said.alpha = 1
            said.transform = .identity
        } completion: { _ in
            UIView.animate(withDuration: 0.22, delay: 2.2, options: [.curveEaseIn]) { said.alpha = 0 } completion: { _ in said.removeFromSuperview() }
        }
        UIAccessibility.post(notification: .announcement, argument: text.isEmpty ? title : "\(title), \(text)")
    }

    // MARK: coming in

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        guard !isIn else { return }
        comeIn()
    }

    private func comeIn() {
        guard let one = current else { return }
        let to = one.place
        let tile = isCalm ? nil : seen(around[index]?.tile)
        pager.isHidden = false
        let done: () -> Void = { [weak self] in
            guard let self, !self.isLeaving else { return }
            one.isHidden = false
            self.isIn = true
            self.arrived()
        }
        UIView.animate(withDuration: isCalm ? 0.16 : 0.24, delay: 0, options: [.curveLinear]) { [self] in ground.alpha = 1 }
        UIView.animate(withDuration: 0.22, delay: tile == nil ? 0 : 0.13, options: [.curveLinear, .allowUserInteraction]) { [self] in bars?.alpha = 1 }
        guard let tile, let first else {
            // No tile to come out of (or no picture yet): it fades in.
            one.isHidden = false
            one.alpha = 0
            if !isCalm { one.transform = CGAffineTransform(scaleX: 0.94, y: 0.94) }
            UIView.animate(withDuration: isCalm ? 0.16 : 0.24, delay: 0, options: [.curveEaseOut, .allowUserInteraction]) {
                one.alpha = 1
                one.transform = .identity
            } completion: { _ in done() }
            return
        }
        let flight = UIImageView(image: first)
        flight.contentMode = .scaleAspectFill
        flight.clipsToBounds = true
        flight.frame = tile.rect
        flight.layer.cornerRadius = tile.radius
        view.insertSubview(flight, aboveSubview: pager)
        self.flight = flight
        let way = UIViewPropertyAnimator(duration: 0.38, timingParameters: UISpringTimingParameters(dampingRatio: 0.9))
        way.addAnimations {
            flight.frame = to
            flight.layer.cornerRadius = 0
        }
        way.addCompletion { _ in
            done()
            one.onPicture = nil
            flight.removeFromSuperview()
        }
        one.onPicture = { [weak flight] in flight?.image = $0 }
        way.startAnimation()
    }

    /// It stands: what was tapped plays, and what's to be seen once is opened.
    private func arrived() {
        if isOnce { return openOnce() }
        if current?.slide.isFilm == true { current?.play() }
        UIAccessibility.post(notification: .screenChanged, argument: current?.canvas)
    }

    /// All of it is fetched before any of it is shown; then the page hears that it was seen. Closed before that it stays
    /// unseen; one that can't be fetched says so and can be tried again.
    private func openOnce() {
        let all = slides.compactMap(\.src), files = files, count = Double(max(1, slides.count))
        guard let one = current else { return }
        one.waitsForOnce(nil)
        DispatchQueue.global(qos: .userInitiated).async { [weak self] in
            var isHere = !all.isEmpty
            for (n, src) in all.enumerated() where isHere {
                isHere = (try? files.find(src) { fraction in
                    DispatchQueue.main.async { self?.current?.waitsForOnce((Double(n) + fraction) / count) }
                }) != nil
            }
            DispatchQueue.main.async {
                guard let self, !self.isLeaving else { return }
                guard isHere else {
                    self.current?.failsOnce { [weak self] in self?.openOnce() }
                    return
                }
                self.isSeen = true
                self.tell?("seen", [:])
                for one in self.pages.values {
                    one.onceIsHere()
                    one.load()
                }
                if self.current?.slide.isFilm == true { self.current?.play() }
            }
        }
    }

    /// The tile in this screen's points, when enough of it can be seen there.
    private func seen(_ tile: ViewerTile?) -> (rect: CGRect, radius: CGFloat)? {
        guard let tile, let page, page.window != nil else { return nil }
        let rect = page.convert(tile.rect, to: view)
        let part = rect.intersection(view.bounds.insetBy(dx: 0, dy: 20))
        guard !part.isNull, part.width > 8, part.height > 8 else { return nil }
        return (rect, tile.radius)
    }

    // MARK: turning the pages

    func scrollViewDidScroll(_ scrollView: UIScrollView) {
        guard scrollView === pager, !isTurning, isIn, !isLeaving, pager.bounds.width > 0 else { return }
        let i = min(slides.count - 1, max(0, Int((pager.contentOffset.x / pager.bounds.width).rounded())))
        guard i != index else { return }
        change(to: i)
    }

    private func change(to i: Int) {
        current?.leaves()
        index = i
        settle()
        tell?("at", ["index": i])
        if isBare, !hidItself, current?.film?.isLoop != false { rest() } else { bare(false) }
    }

    private func turn(to i: Int) {
        guard slides.indices.contains(i), i != index, !isLeaving else { return }
        let x = pager.bounds.width * CGFloat(i)
        if abs(i - index) == 1, !isCalm { return pager.setContentOffset(CGPoint(x: x, y: 0), animated: true) }
        // Further away: the open one goes out as the other comes in, as if they lay side by side.
        let old = current?.snapshotView(afterScreenUpdates: false), way: CGFloat = i > index ? 1 : -1
        isTurning = true
        pager.setContentOffset(CGPoint(x: x, y: 0), animated: false)
        isTurning = false
        change(to: i)
        guard !isCalm, let old, let new = current else { return }
        let wide = pager.bounds.width
        old.frame = view.bounds
        view.insertSubview(old, belowSubview: pager)
        new.transform = CGAffineTransform(translationX: way * wide, y: 0)
        UIView.animate(withDuration: 0.42, delay: 0, usingSpringWithDamping: 1, initialSpringVelocity: 0, options: [.allowUserInteraction]) {
            new.transform = .identity
            old.transform = CGAffineTransform(translationX: -way * wide, y: 0)
        } completion: { _ in old.removeFromSuperview() }
    }

    // MARK: taps

    @objc private func tapped() {
        if isIn, !UIAccessibility.isVoiceOverRunning { bare(!isBare) }
    }

    @objc private func tappedTwice(_ tap: UITapGestureRecognizer) {
        guard isIn, let one = current else { return }
        one.zoom(at: tap.location(in: one))
    }

    func gestureRecognizer(_ gestureRecognizer: UIGestureRecognizer, shouldReceive touch: UITouch) -> Bool {
        // (The play button and "try again" are their own.)
        var at = touch.view
        while let one = at, one !== pager {
            if one is UIControl { return gestureRecognizer === pull }
            at = one.superview
        }
        return true
    }

    /// Everything but the picture away, or back.
    private func bare(_ on: Bool) {
        guard on != isBare, !isLeaving else { return rest() }
        isBare = on
        hidItself = false
        UIView.animate(withDuration: on ? 0.14 : 0.2, delay: 0, options: [.curveLinear, .allowUserInteraction, .beginFromCurrentState]) { [self] in
            bars?.alpha = on ? 0 : 1
            setNeedsStatusBarAppearanceUpdate()
        }
        bars?.accessibilityElementsHidden = on && !UIAccessibility.isVoiceOverRunning
        setNeedsUpdateOfHomeIndicatorAutoHidden()
        rest()
    }

    /// While a film plays the rest goes by itself after a moment (not while it's read out); at its end it comes back.
    private func rest() {
        resting?.cancel()
        resting = nil
        guard let film = current?.film, !film.isLoop, !isLeaving else { return }
        guard film.state == .play, !isBare, !UIAccessibility.isVoiceOverRunning else { return }
        let goes = DispatchWorkItem { [weak self] in
            guard let self, let film = self.current?.film, film.state == .play else { return }
            // (Not from under somebody's finger.)
            if film.isHeld || self.bars?.hasMenu == true || self.presentedViewController != nil { return self.rest() }
            self.bare(true)
            self.hidItself = true
        }
        resting = goes
        DispatchQueue.main.asyncAfter(deadline: .now() + 2.8, execute: goes)
    }

    // MARK: pulled up or down

    func gestureRecognizerShouldBegin(_ gestureRecognizer: UIGestureRecognizer) -> Bool {
        guard gestureRecognizer === pull, let pull else { return true }
        guard isIn, !isLeaving, !pager.isDragging, !pager.isDecelerating, current?.isAtRest == true else { return false }
        let speed = pull.velocity(in: view)
        return abs(speed.y) > abs(speed.x) * 1.2
    }

    @objc private func pulled(_ pull: UIPanGestureRecognizer) {
        guard let one = current, !isLeaving else { return }
        let by = pull.translation(in: view)
        switch pull.state {
        case .began:
            // (Where its tile is now, for when it's let go.)
            tell?("place", ["index": index])
            hideBars(true)
        case .changed:
            one.transform = CGAffineTransform(translationX: by.x, y: by.y)
            ground.alpha = ViewerRules.dark(by: by.y, height: view.bounds.height)
        case .ended:
            if ViewerRules.letsGo(by: by.y, speed: pull.velocity(in: view).y) { return leave(pulledBy: by.y) }
            goBack(one)
        case .cancelled, .failed:
            goBack(one)
        default:
            break
        }
    }

    private func hideBars(_ on: Bool) {
        UIView.animate(withDuration: 0.14, delay: 0, options: [.beginFromCurrentState]) { [self] in bars?.alpha = on || isBare ? 0 : 1 }
    }

    private func goBack(_ one: ViewerPage) {
        UIView.animate(withDuration: 0.36, delay: 0, usingSpringWithDamping: 0.86, initialSpringVelocity: 0, options: [.allowUserInteraction]) { [self] in
            one.transform = .identity
            ground.alpha = 1
        }
        hideBars(false)
    }

    // MARK: going

    /// Back into its tile, or, when that can't be seen, simply away.
    func leave(pulledBy: CGFloat? = nil, home: Bool = true) {
        guard !isLeaving else { return }
        guard let one = current else { return end() }
        isLeaving = true
        resting?.cancel()
        one.film?.pause()
        view.isUserInteractionEnabled = false
        saidNow?.removeFromSuperview()
        hideBars(true)
        setNeedsStatusBarAppearanceUpdate()
        guard isIn, home, !isCalm else { return fade(one, pulledBy: pulledBy) }
        // Where's its tile now? The page answers in a moment; if it doesn't, the last it said counts.
        var isAnswered = false
        let go: (ViewerTile?) -> Void = { [weak self] tile in
            guard !isAnswered, let self else { return }
            isAnswered = true
            self.waitsForPlace = nil
            if let there = self.seen(tile) { self.fly(one, to: there) } else { self.fade(one, pulledBy: pulledBy) }
        }
        if pulledBy != nil { return go(around[index]?.tile) } // (asked when the pull began)
        waitsForPlace = go
        tell?("place", ["index": index])
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.1) { [weak self] in go(self?.around[self?.index ?? 0]?.tile) }
    }

    /// The picture itself (a film as it stands), cut to the tile it goes into.
    private func fly(_ one: ViewerPage, to tile: (rect: CGRect, radius: CGFloat)) {
        let canvas = one.canvas, size = canvas.bounds.size
        guard size.width > 0, size.height > 0 else { return fade(one, pulledBy: nil) }
        let from = canvas.convert(canvas.bounds, to: view)
        one.bareForFlight()
        let cut = UIView(frame: from)
        cut.clipsToBounds = true
        view.insertSubview(cut, aboveSubview: pager)
        canvas.removeFromSuperview()
        cut.addSubview(canvas)
        canvas.transform = CGAffineTransform(scaleX: from.width / size.width, y: from.width / size.width)
        canvas.center = CGPoint(x: from.width / 2, y: from.height / 2)
        pager.isHidden = true
        let scale = max(tile.rect.width / size.width, tile.rect.height / size.height)
        let way = UIViewPropertyAnimator(duration: 0.34, timingParameters: UISpringTimingParameters(dampingRatio: 1))
        way.addAnimations { [self] in
            cut.frame = tile.rect
            cut.layer.cornerRadius = tile.radius
            canvas.transform = CGAffineTransform(scaleX: scale, y: scale)
            canvas.center = CGPoint(x: tile.rect.width / 2, y: tile.rect.height / 2)
            ground.alpha = 0
        }
        way.addCompletion { [weak self] _ in self?.landed() }
        way.startAnimation()
    }

    private func fade(_ one: ViewerPage, pulledBy: CGFloat?) {
        UIView.animate(withDuration: 0.18, delay: 0, options: [.curveEaseIn, .beginFromCurrentState]) { [self] in
            ground.alpha = 0
            one.alpha = 0
            flight?.alpha = 0
            guard !isCalm else { return }
            if let pulledBy {
                one.transform = one.transform.translatedBy(x: 0, y: pulledBy > 0 ? 90 : -90)
            } else {
                one.transform = CGAffineTransform(scaleX: 0.95, y: 0.95)
            }
        } completion: { [weak self] _ in self?.landed() }
    }

    /// The page shows its tile again before this screen goes, so nothing blinks.
    private func landed() {
        tell?("closed", ["index": index])
        tell = nil
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.07) { [weak self] in self?.end() }
    }

    /// Gone at once, whatever it was doing.
    func end() {
        isLeaving = true
        resting?.cancel()
        tell?("closed", ["index": index])
        tell = nil
        for one in pages.values { one.end() }
        pages = [:]
        files.closeAll()
        sound.giveBack()
        presentingViewController?.dismiss(animated: false)
    }

    override func didReceiveMemoryWarning() {
        super.didReceiveMemoryWarning()
        // (The ones beside it are made again when somebody turns to them.)
        guard isIn, !pager.isDragging, !pager.isDecelerating else { return }
        for (i, one) in pages where i != index {
            one.end()
            one.removeFromSuperview()
            pages[i] = nil
        }
    }

    /// VoiceOver's two-finger "z".
    override func accessibilityPerformEscape() -> Bool {
        leave()
        return true
    }

    /// Three fingers sideways with VoiceOver: the next one, the one before.
    override func accessibilityScroll(_ direction: UIAccessibilityScrollDirection) -> Bool {
        let to = direction == .left ? index + 1 : direction == .right ? index - 1 : index
        guard to != index, slides.indices.contains(to) else { return false }
        turn(to: to)
        UIAccessibility.post(notification: .pageScrolled, argument: slides[to].spoken(to, of: slides.count))
        return true
    }
}
