import UIKit

/// The viewer's colours and letters (round 13): warm near-black, cream, the ruby. The page's own viewer has the same
/// (src/world/chat/viewer.css).
enum ViewerLook {
    static let dark = UIColor(red: 21 / 255, green: 12 / 255, blue: 12 / 255, alpha: 1)
    static let cream = UIColor(red: 1, green: 248 / 255, blue: 243 / 255, alpha: 1)
    static let glass = cream.withAlphaComponent(0.13)
    static let on = UIColor(red: 1, green: 243 / 255, blue: 239 / 255, alpha: 1)
    static let ruby = UIColor(red: 195 / 255, green: 35 / 255, blue: 68 / 255, alpha: 1)
    static let rose = UIColor(red: 1, green: 154 / 255, blue: 162 / 255, alpha: 1)

    static func font(_ size: CGFloat, _ weight: UIFont.Weight) -> UIFont {
        let plain = UIFont.systemFont(ofSize: size, weight: weight)
        return plain.fontDescriptor.withDesign(.rounded).map { UIFont(descriptor: $0, size: size) } ?? plain
    }
    static func numbers(_ size: CGFloat, _ weight: UIFont.Weight) -> UIFont {
        let plain = UIFont.monospacedDigitSystemFont(ofSize: size, weight: weight)
        return plain.fontDescriptor.withDesign(.rounded).map { UIFont(descriptor: $0, size: size) } ?? plain
    }
}

/// The small knocks under a finger, when this person has them on (the page says so as it opens).
enum ViewerTouch {
    static var isOn = true
    static func light() {
        if isOn { UIImpactFeedbackGenerator(style: .light).impactOccurred() }
    }
}

/// A round button, or one with words beside its icon, on the viewer's glass; cream with ruby when it's on.
final class ViewerButton: UIButton {
    private static let letters = ViewerLook.font(15, .bold)
    private var words: String?
    private var iconSize: CGFloat = 22
    private(set) var isLit = false

    init(_ icon: String, label: String, size: CGFloat = 22, isBare: Bool = false) {
        super.init(frame: .zero)
        iconSize = size
        self.isBare = isBare
        automaticallyUpdatesConfiguration = false // (under a finger it only gets smaller, isHighlighted below)
        show(icon, label: label)
    }
    private var isBare = false
    /// Its menu is open.
    private(set) var isMenuOpen = false

    override func contextMenuInteraction(_ interaction: UIContextMenuInteraction, willDisplayMenuFor configuration: UIContextMenuConfiguration, animator: UIContextMenuInteractionAnimating?) {
        super.contextMenuInteraction(interaction, willDisplayMenuFor: configuration, animator: animator)
        isMenuOpen = true
    }
    override func contextMenuInteraction(_ interaction: UIContextMenuInteraction, willEndFor configuration: UIContextMenuConfiguration, animator: UIContextMenuInteractionAnimating?) {
        super.contextMenuInteraction(interaction, willEndFor: configuration, animator: animator)
        isMenuOpen = false
    }

    required init?(coder: NSCoder) { return nil }

    /// `words`: beside the icon; `on`: nil for a button that has no two sides.
    func show(_ icon: String, label: String, words: String? = nil, on: Bool? = nil, danger: Bool = false) {
        self.words = words
        let wasLit = isLit
        isLit = on == true
        let ink = isLit ? ViewerLook.ruby : danger ? ViewerLook.rose : ViewerLook.cream
        let isFilled = (isLit && ViewerIcons.fills.contains(icon)) || (isBare && icon == "play")
        var look = UIButton.Configuration.plain()
        look.image = ViewerIcons.image(icon, size: iconSize, filled: isFilled, width: isBare && icon == "pause" ? 3.4 : 1.9)
        look.attributedTitle = words.flatMap { $0.isEmpty ? nil : AttributedString($0, attributes: AttributeContainer([.font: Self.letters])) }
        look.titleLineBreakMode = .byTruncatingTail
        look.imagePadding = 8
        look.contentInsets = .zero
        look.baseForegroundColor = ink
        look.indicator = .none
        // (Without this iOS never draws the words of a button that began without any.)
        automaticallyUpdatesConfiguration = true
        configuration = look
        automaticallyUpdatesConfiguration = false
        tintColor = ink
        backgroundColor = isBare ? .clear : isLit ? ViewerLook.on : ViewerLook.glass
        accessibilityLabel = label
        accessibilityTraits = isLit ? [.button, .selected] : .button
        if isLit, !wasLit, window != nil, !UIAccessibility.isReduceMotionEnabled, let picture = imageView {
            picture.transform = CGAffineTransform(scaleX: 0.7, y: 0.7)
            UIView.animate(withDuration: 0.42, delay: 0, usingSpringWithDamping: 0.45, initialSpringVelocity: 0, options: [.allowUserInteraction]) { picture.transform = .identity }
        }
    }

    /// How wide it wants to be, `height` high.
    func width(_ height: CGFloat) -> CGFloat {
        guard let words, !words.isEmpty else { return height }
        return ceil((words as NSString).size(withAttributes: [.font: Self.letters]).width) + iconSize + 8 + 32
    }

    override func layoutSubviews() {
        super.layoutSubviews()
        layer.cornerRadius = isBare ? 0 : bounds.height / 2
    }

    override var isHighlighted: Bool {
        didSet {
            guard isHighlighted != oldValue else { return }
            UIView.animate(withDuration: isHighlighted ? 0.08 : 0.2, delay: 0, options: [.allowUserInteraction, .beginFromCurrentState]) { [self] in
                transform = isHighlighted ? CGAffineTransform(scaleX: 0.94, y: 0.94) : .identity
            }
        }
    }

    /// (44 points for the finger, however small it's drawn.)
    override func point(inside point: CGPoint, with event: UIEvent?) -> Bool {
        bounds.insetBy(dx: min(0, (bounds.width - 46) / 2), dy: min(0, (bounds.height - 46) / 2)).contains(point)
    }
}

/// The one button over a film: play, or a ring while it's on its way (how much of it is here, when that's known).
final class ViewerGo: UIControl {
    static let size: CGFloat = 76
    private let sign = UIImageView(image: ViewerIcons.image("play", size: 37, filled: true, width: 1))
    private let track = CAShapeLayer()
    private let ring = CAShapeLayer()
    private var isWaiting = false

    init() {
        super.init(frame: CGRect(x: 0, y: 0, width: Self.size, height: Self.size))
        layer.cornerRadius = Self.size / 2
        layer.shadowColor = ViewerLook.dark.cgColor
        layer.shadowOpacity = 0.5
        layer.shadowRadius = 14
        layer.shadowOffset = CGSize(width: 0, height: 8)
        sign.tintColor = ViewerLook.ruby
        sign.center = CGPoint(x: Self.size / 2, y: Self.size / 2)
        addSubview(sign)
        let circle = UIBezierPath(arcCenter: .zero, radius: Self.size / 2 - 3, startAngle: -.pi / 2, endAngle: .pi * 1.5, clockwise: true)
        for one in [track, ring] {
            one.path = circle.cgPath
            one.fillColor = nil
            one.lineWidth = 3.4
            one.lineCap = .round
            one.position = CGPoint(x: Self.size / 2, y: Self.size / 2)
            layer.addSublayer(one)
        }
        track.strokeColor = ViewerLook.cream.withAlphaComponent(0.22).cgColor
        ring.strokeColor = ViewerLook.cream.cgColor
        isAccessibilityElement = true
        accessibilityTraits = .button
        showPlay()
    }

    required init?(coder: NSCoder) { return nil }

    func showPlay() {
        isWaiting = false
        ring.removeAllAnimations()
        track.isHidden = true
        ring.isHidden = true
        sign.isHidden = false
        backgroundColor = ViewerLook.cream
        layer.shadowOpacity = 0.5
        alpha = 1
        accessibilityLabel = "play the video"
        accessibilityValue = nil
    }

    /// `fraction` of it is here; nil: nobody knows, and the ring goes round. Whatever comes within a moment has no ring at all.
    func showWaiting(_ fraction: Double?) {
        if !isWaiting {
            isWaiting = true
            sign.isHidden = true
            backgroundColor = ViewerLook.dark.withAlphaComponent(0.42)
            layer.shadowOpacity = 0
            ring.isHidden = false
            alpha = 0
            UIView.animate(withDuration: 0.2, delay: 0.42, options: [.allowUserInteraction]) { [self] in alpha = 1 }
        }
        accessibilityLabel = "the video is opening"
        accessibilityValue = fraction.map { "\(Int(($0 * 100).rounded())) percent" }
        track.isHidden = fraction == nil
        if let fraction {
            ring.removeAnimation(forKey: "round")
            ring.strokeEnd = max(0.04, min(1, fraction))
        } else if ring.animation(forKey: "round") == nil {
            ring.strokeEnd = 0.28
            let round = CABasicAnimation(keyPath: "transform.rotation.z")
            round.fromValue = 0
            round.toValue = Double.pi * 2
            round.duration = UIAccessibility.isReduceMotionEnabled ? 2.4 : 1
            round.repeatCount = .infinity
            round.isRemovedOnCompletion = false
            ring.add(round, forKey: "round")
        }
    }

    override var isHighlighted: Bool {
        didSet {
            UIView.animate(withDuration: isHighlighted ? 0.08 : 0.25, delay: 0, options: [.allowUserInteraction, .beginFromCurrentState]) { [self] in
                transform = isHighlighted ? CGAffineTransform(scaleX: 0.92, y: 0.92) : .identity
            }
        }
    }

    override func point(inside point: CGPoint, with event: UIEvent?) -> Bool { bounds.insetBy(dx: -14, dy: -14).contains(point) }
}

/// "It won't open just now", with a way to try again.
final class ViewerSorry: UIView {
    let again = UIButton(type: .system)

    init(film: Bool) {
        super.init(frame: .zero)
        let title = UILabel(), text = UILabel()
        title.text = film ? "this video won’t open just now" : "this one won’t open just now"
        title.font = ViewerLook.font(18, .bold)
        text.text = "it’s still kept, nothing is lost"
        text.font = ViewerLook.font(15, .medium)
        text.alpha = 0.8
        for one in [title, text] {
            one.textColor = ViewerLook.cream
            one.textAlignment = .center
            one.numberOfLines = 0
        }
        again.setTitle("try again", for: .normal)
        again.titleLabel?.font = ViewerLook.font(15, .bold)
        again.tintColor = UIColor(red: 156 / 255, green: 23 / 255, blue: 51 / 255, alpha: 1)
        again.backgroundColor = ViewerLook.on
        again.layer.cornerRadius = 23
        let stack = UIStackView(arrangedSubviews: [title, text, again])
        stack.axis = .vertical
        stack.alignment = .center
        stack.spacing = 6
        stack.setCustomSpacing(18, after: text)
        stack.translatesAutoresizingMaskIntoConstraints = false
        addSubview(stack)
        backgroundColor = ViewerLook.dark.withAlphaComponent(0.78)
        layer.cornerRadius = 22
        NSLayoutConstraint.activate([
            stack.topAnchor.constraint(equalTo: topAnchor, constant: 22),
            stack.bottomAnchor.constraint(equalTo: bottomAnchor, constant: -22),
            stack.leadingAnchor.constraint(equalTo: leadingAnchor, constant: 22),
            stack.trailingAnchor.constraint(equalTo: trailingAnchor, constant: -22),
            stack.widthAnchor.constraint(lessThanOrEqualToConstant: 270),
            again.heightAnchor.constraint(equalToConstant: 46),
            again.widthAnchor.constraint(equalToConstant: 118),
        ])
    }

    required init?(coder: NSCoder) { return nil }
}

/// The line at the foot while a film runs: play and pause, the time gone, the way (a finger moves along it), the whole of it,
/// the sound.
final class ViewerLine: UIView {
    let go = ViewerButton("pause", label: "pause the video", size: 24, isBare: true)
    let sound = ViewerButton("sound", label: "sound off", size: 24, isBare: true)
    let way = ViewerWay()
    private let gone = UILabel()
    private let whole = UILabel()

    init() {
        super.init(frame: .zero)
        for one in [gone, whole] {
            one.font = ViewerLook.numbers(13, .semibold)
            one.textColor = ViewerLook.cream
            one.textAlignment = .center
            one.isAccessibilityElement = false
        }
        for one in [go, gone, way, whole, sound] as [UIView] { addSubview(one) }
    }

    required init?(coder: NSCoder) { return nil }

    func show(time: Double, length: Double) {
        gone.text = ViewerRules.clock(time)
        let words = ViewerRules.clock(length)
        if whole.text != words {
            whole.text = words
            setNeedsLayout()
        }
        way.show(time: time, length: length)
    }

    override func layoutSubviews() {
        super.layoutSubviews()
        let h = bounds.height, button: CGFloat = 46, edge: CGFloat = 8
        let time = max(34, ceil(whole.sizeThatFits(CGSize(width: 90, height: h)).width) + 4)
        go.frame = CGRect(x: edge, y: (h - button) / 2, width: button, height: button)
        sound.frame = CGRect(x: bounds.width - edge - button, y: (h - button) / 2, width: button, height: button)
        gone.frame = CGRect(x: go.frame.maxX, y: 0, width: time, height: h)
        whole.frame = CGRect(x: sound.frame.minX - time, y: 0, width: time, height: h)
        way.frame = CGRect(x: gone.frame.maxX + 9, y: 0, width: max(0, whole.frame.minX - gone.frame.maxX - 18), height: h)
    }
}

/// The way itself. `onHold(true)` with the finger down, `onSeek` with every move, `onHold(false)` at the end.
final class ViewerWay: UIControl {
    var onHold: ((Bool) -> Void)?
    var onSeek: ((Double) -> Void)?
    private let rail = UIView()
    private let run = UIView()
    private let knob = UIView()
    private var time = 0.0
    private var length = 0.0
    private var from: (x: CGFloat, time: Double)?

    init() {
        super.init(frame: .zero)
        rail.backgroundColor = ViewerLook.cream.withAlphaComponent(0.3)
        run.backgroundColor = ViewerLook.cream
        knob.backgroundColor = ViewerLook.cream
        knob.bounds = CGRect(x: 0, y: 0, width: 14, height: 14)
        knob.layer.cornerRadius = 7
        knob.layer.shadowColor = ViewerLook.dark.cgColor
        knob.layer.shadowOpacity = 0.5
        knob.layer.shadowRadius = 2.5
        knob.layer.shadowOffset = CGSize(width: 0, height: 1)
        for one in [rail, run] { one.layer.cornerRadius = 1.5 }
        for one in [rail, run, knob] {
            one.isUserInteractionEnabled = false
            addSubview(one)
        }
        isAccessibilityElement = true
        accessibilityTraits = .adjustable
        accessibilityLabel = "where in the video"
    }

    required init?(coder: NSCoder) { return nil }

    func show(time: Double, length: Double) {
        guard from == nil else { return }
        self.time = time
        self.length = length
        accessibilityValue = "\(Int(time.rounded())) of \(Int(length.rounded())) seconds"
        put()
    }

    private func put() {
        let part = length > 0 ? CGFloat(min(1, max(0, time / length))) : 0
        rail.frame = CGRect(x: 0, y: bounds.midY - 1.5, width: bounds.width, height: 3)
        run.frame = CGRect(x: 0, y: bounds.midY - 1.5, width: bounds.width * part, height: 3)
        knob.center = CGPoint(x: bounds.width * part, y: bounds.midY)
    }

    override func layoutSubviews() {
        super.layoutSubviews()
        put()
    }

    private func grow(_ on: Bool) {
        UIView.animate(withDuration: 0.22, delay: 0, options: [.allowUserInteraction, .beginFromCurrentState]) { [self] in
            knob.transform = on ? CGAffineTransform(scaleX: 1.5, y: 1.5) : .identity
        }
    }

    /// A touch on the way jumps there; one near the knob takes it as it is. (Then it follows the finger.)
    override func beginTracking(_ touch: UITouch, with event: UIEvent?) -> Bool {
        guard length > 0, bounds.width > 0 else { return false }
        let x = touch.location(in: self).x
        onHold?(true)
        if abs(x - knob.center.x) > 22 { time = min(length, max(0, Double(x / bounds.width) * length)) }
        from = (x, time)
        grow(true)
        put()
        onSeek?(time)
        return true
    }

    override func continueTracking(_ touch: UITouch, with event: UIEvent?) -> Bool {
        guard let from, bounds.width > 0 else { return false }
        time = min(length, max(0, from.time + Double((touch.location(in: self).x - from.x) / bounds.width) * length))
        put()
        onSeek?(time)
        return true
    }

    override func endTracking(_ touch: UITouch?, with event: UIEvent?) { letGo() }
    override func cancelTracking(with event: UIEvent?) { letGo() }

    private func letGo() {
        guard from != nil else { return }
        from = nil
        grow(false)
        onHold?(false)
    }

    override func accessibilityIncrement() { step(1) }
    override func accessibilityDecrement() { step(-1) }
    private func step(_ way: Double) {
        guard length > 0 else { return }
        let to = min(length, max(0, time + way * max(1, length / 10)))
        onSeek?(to)
        show(time: to, length: length)
    }

    /// (The pages turn beside it, never under it.)
    override func gestureRecognizerShouldBegin(_ gestureRecognizer: UIGestureRecognizer) -> Bool { false }
}

/// "Kept in our memories", said over the picture: the page's own island (shared/SaidIsland.jsx) lies under this screen.
final class ViewerSaid: UIView {
    init(title: String, text: String) {
        super.init(frame: .zero)
        let first = UILabel(), second = UILabel()
        first.text = title
        first.font = ViewerLook.font(15, .bold)
        second.text = text
        second.font = ViewerLook.font(12.5, .medium)
        second.alpha = 0.72
        second.isHidden = text.isEmpty
        for one in [first, second] {
            one.textColor = UIColor(red: 70 / 255, green: 21 / 255, blue: 42 / 255, alpha: 1)
            one.textAlignment = .center
        }
        let stack = UIStackView(arrangedSubviews: [first, second])
        stack.axis = .vertical
        stack.spacing = 1
        stack.translatesAutoresizingMaskIntoConstraints = false
        addSubview(stack)
        backgroundColor = ViewerLook.on
        layer.cornerRadius = 24
        layer.shadowColor = ViewerLook.dark.cgColor
        layer.shadowOpacity = 0.4
        layer.shadowRadius = 14
        layer.shadowOffset = CGSize(width: 0, height: 6)
        isUserInteractionEnabled = false
        NSLayoutConstraint.activate([
            stack.centerYAnchor.constraint(equalTo: centerYAnchor),
            stack.leadingAnchor.constraint(equalTo: leadingAnchor, constant: 22),
            stack.trailingAnchor.constraint(equalTo: trailingAnchor, constant: -22),
            heightAnchor.constraint(equalToConstant: 52),
        ])
    }

    required init?(coder: NSCoder) { return nil }
}
