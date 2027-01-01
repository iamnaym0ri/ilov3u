import UIKit

/// What stands round a picture in the viewer (round 13): who sent it and when, at the top; at the foot the words it came with,
/// a film's line, a strip of small pictures when there are several, and two or three things to do; the rest behind "…". The
/// page's own viewer draws the same (src/world/chat/viewerChrome.js). A touch beside its buttons goes through to the picture.
final class ViewerBars: UIView, UICollectionViewDataSource, UICollectionViewDelegateFlowLayout {
    var onClose: (() -> Void)?
    var onGo: ((Int) -> Void)?
    var onAct: ((String) -> Void)?

    let line = ViewerLine()
    private let isOnce: Bool
    private var slides: [ViewerSlide]
    private let pictures: ViewerPictures
    /// The phone's own edges, as they were when it opened (the bar with the clock goes with the rest at a tap).
    private var edges: UIEdgeInsets

    private let top = ViewerShade(up: false)
    private let foot = ViewerShade(up: true)
    private let close = ViewerButton("close", label: "close")
    private let more = ViewerButton("more", label: "more")
    private let who = UILabel()
    private let when = UILabel()
    private let words = UITextView()
    private let strip: UICollectionView
    private let note = UILabel()
    private var buttons: [ViewerButton] = []

    private var index = 0
    private var around = ViewerAround()
    private var kept: Set<Int> = []
    private var isWhole = false
    private var offered: [ViewerAction] = []
    var hasMenu: Bool { more.isMenuOpen }
    /// The action whose button asks once more right now.
    private var asking: String?
    private var askingEnds: DispatchWorkItem?

    init(slides: [ViewerSlide], once: Bool, pictures: ViewerPictures, edges: UIEdgeInsets) {
        self.slides = slides
        self.isOnce = once
        self.pictures = pictures
        self.edges = edges
        let layout = UICollectionViewFlowLayout()
        layout.scrollDirection = .horizontal
        layout.itemSize = CGSize(width: ViewerRules.small, height: ViewerRules.small)
        layout.minimumLineSpacing = ViewerRules.gap
        layout.minimumInteritemSpacing = ViewerRules.gap
        strip = UICollectionView(frame: .zero, collectionViewLayout: layout)
        super.init(frame: .zero)

        who.font = ViewerLook.font(16, .bold)
        when.font = ViewerLook.font(13, .medium)
        when.alpha = 0.74
        for one in [who, when] {
            one.textColor = ViewerLook.cream
            one.lineBreakMode = .byTruncatingTail
        }
        words.font = ViewerLook.font(15.5, .medium)
        words.textColor = ViewerLook.cream
        words.backgroundColor = .clear
        words.isEditable = false
        words.isSelectable = false
        words.isScrollEnabled = false
        words.textContainerInset = .zero
        words.textContainer.lineFragmentPadding = 0
        words.textContainer.lineBreakMode = .byTruncatingTail
        words.textContainer.maximumNumberOfLines = 2
        words.addGestureRecognizer(UITapGestureRecognizer(target: self, action: #selector(tapWords)))
        strip.backgroundColor = .clear
        strip.showsHorizontalScrollIndicator = false
        strip.contentInsetAdjustmentBehavior = .never
        strip.clipsToBounds = false
        strip.dataSource = self
        strip.delegate = self
        strip.register(ViewerSmall.self, forCellWithReuseIdentifier: "small")
        let shown = NSMutableAttributedString(attachment: Self.oneSign())
        shown.append(NSAttributedString(string: "  view once · it’s gone when you close it"))
        note.attributedText = shown
        note.font = ViewerLook.font(14, .semibold)
        note.textColor = ViewerLook.cream
        note.textAlignment = .center
        note.adjustsFontSizeToFitWidth = true
        note.minimumScaleFactor = 0.8
        note.accessibilityLabel = "view once, it’s gone when you close it"
        for one in [top, foot, close, who, when, more, words, line, strip, note] as [UIView] { addSubview(one) }
        note.isHidden = !isOnce
        more.showsMenuAsPrimaryAction = true
        more.isHidden = true
        line.alpha = 0
        close.addAction(UIAction { [weak self] _ in self?.onClose?() }, for: .touchUpInside)
        more.addAction(UIAction { _ in ViewerTouch.light() }, for: .menuActionTriggered)
    }

    required init?(coder: NSCoder) { return nil }

    /// The little ① of what's to be seen once.
    private static func oneSign() -> NSTextAttachment {
        let sign = NSTextAttachment()
        sign.image = UIImage(systemName: "1.circle", withConfiguration: UIImage.SymbolConfiguration(pointSize: 15, weight: .semibold))?.withTintColor(ViewerLook.cream, renderingMode: .alwaysOriginal)
        sign.bounds = CGRect(x: 0, y: -3, width: 18, height: 18)
        return sign
    }

    private var isMany: Bool { slides.count > 1 && !isOnce }

    /// The buttons and the strip, over the phone's edge: a picture keeps clear of them when it can.
    var footHeight: CGFloat { ViewerRules.foot(many: isMany) }

    // MARK: what it shows

    func add(_ some: [ViewerSlide]) {
        slides += some
        strip.reloadData()
        setNeedsLayout()
    }

    func show(_ i: Int, _ new: ViewerAround, kept: Set<Int>) {
        let hasMoved = i != index
        let wasKept = self.kept
        index = i
        around = new
        self.kept = kept
        if hasMoved { settle() }
        who.text = new.who
        when.text = new.when
        let text = isOnce ? "" : new.words
        if words.text != text {
            isWhole = false
            words.text = text
            words.accessibilityLabel = text
        }
        words.isHidden = text.isEmpty
        strip.isHidden = !isMany
        // (Made again only when it says something else: it may be open.)
        if new.more != offered {
            offered = new.more
            more.isHidden = isOnce || offered.isEmpty
            more.menu = more.isHidden ? nil : menu(offered)
        }
        drawButtons()
        if hasMoved || wasKept != kept {
            for cell in strip.visibleCells {
                if let at = strip.indexPath(for: cell)?.item { (cell as? ViewerSmall)?.mark(open: at == index, kept: kept.contains(at)) }
            }
        }
        setNeedsLayout()
        layoutIfNeeded()
        if hasMoved { center(animated: true) }
    }

    private func menu(_ actions: [ViewerAction]) -> UIMenu {
        UIMenu(children: actions.map { action in
            let picture = ViewerIcons.image(action.icon, size: 22)
            let act = UIAction(title: action.ask ?? action.label, image: action.ask == nil ? picture : nil, attributes: action.danger ? .destructive : []) { [weak self] _ in self?.onAct?(action.id) }
            guard action.ask != nil else { return act }
            // (What can't be taken back asks once more, one step in.)
            return UIMenu(title: action.label, image: picture, options: action.danger ? .destructive : [], children: [act])
        })
    }

    private func drawButtons() {
        let main = isOnce ? [] : around.main
        while buttons.count < main.count {
            let button = ViewerButton("more", label: "")
            button.addAction(UIAction { [weak self, weak button] _ in
                guard let self, let button else { return }
                self.tapped(button)
            }, for: .touchUpInside)
            buttons.append(button)
            addSubview(button)
        }
        while buttons.count > main.count { buttons.removeLast().removeFromSuperview() }
        for (button, action) in zip(buttons, main) {
            let isAsking = asking == action.id
            button.show(action.icon, label: isAsking ? action.ask ?? action.label : action.label, words: isAsking ? action.ask ?? action.text : action.text, on: action.on, danger: action.danger)
        }
    }

    private func tapped(_ button: ViewerButton) {
        guard let i = buttons.firstIndex(of: button), around.main.indices.contains(i) else { return }
        let action = around.main[i]
        if action.ask != nil, action.text != nil, asking != action.id {
            // It asks in its own words, for a moment.
            asking = action.id
            let ends = DispatchWorkItem { [weak self] in self?.settle() }
            askingEnds = ends
            DispatchQueue.main.asyncAfter(deadline: .now() + 3.2, execute: ends)
            drawButtons()
            setNeedsLayout()
            return
        }
        settle()
        onAct?(action.id)
    }

    /// Nothing asks any more.
    private func settle() {
        askingEnds?.cancel()
        askingEnds = nil
        guard asking != nil else { return }
        asking = nil
        drawButtons()
        setNeedsLayout()
    }

    @objc private func tapWords() {
        isWhole.toggle()
        UIView.animate(withDuration: UIAccessibility.isReduceMotionEnabled ? 0 : 0.22) { [self] in
            setNeedsLayout()
            layoutIfNeeded()
        }
    }

    // MARK: where it stands

    override func layoutSubviews() {
        super.layoutSubviews()
        let w = bounds.width, h = bounds.height
        guard w > 0, h > 0 else { return }
        close.bounds.size = CGSize(width: 44, height: 44)
        close.center = CGPoint(x: 12 + 22, y: edges.top + 6 + 22)
        more.bounds.size = close.bounds.size
        more.center = CGPoint(x: w - 12 - 22, y: close.center.y)
        let left: CGFloat = 12 + 44 + 11, room = w - left - 12 - 44 - 11
        let one = ceil(who.font.lineHeight), two = ceil(when.font.lineHeight)
        let isAlone = (when.text ?? "").isEmpty
        who.frame = CGRect(x: left, y: close.center.y - (isAlone ? one / 2 : (one + two + 1) / 2), width: room, height: one)
        when.frame = CGRect(x: left, y: who.frame.maxY + 1, width: room, height: two)
        top.frame = CGRect(x: 0, y: 0, width: w, height: edges.top + 6 + 44 + 26)

        // From the lower edge up.
        var y = h - edges.bottom
        note.frame = CGRect(x: 16, y: y - ViewerRules.actions, width: w - 32, height: ViewerRules.actions - 8)
        layoutButtons(at: y - ViewerRules.actions, width: w)
        y -= buttons.isEmpty && !isOnce ? ViewerRules.rest : ViewerRules.actions
        if isMany {
            y -= ViewerRules.strip
            strip.frame = CGRect(x: 0, y: y, width: w, height: ViewerRules.strip)
            let all = CGFloat(slides.count) * (ViewerRules.small + ViewerRules.gap) - ViewerRules.gap
            let side = max(18, (w - all) / 2)
            if strip.contentInset.left != side {
                strip.contentInset = UIEdgeInsets(top: 0, left: side, bottom: 0, right: side)
                strip.layoutIfNeeded()
                center(animated: false)
            }
        }
        if slides.indices.contains(index), slides[index].isFilm {
            y -= ViewerRules.line
            line.frame = CGRect(x: 0, y: y, width: w, height: ViewerRules.line)
        }
        if !words.isHidden {
            let most = h * 0.38
            words.textContainer.maximumNumberOfLines = isWhole ? 0 : 2
            words.textContainer.lineBreakMode = isWhole ? .byWordWrapping : .byTruncatingTail
            let tall = ceil(words.sizeThatFits(CGSize(width: w - 36, height: .greatestFiniteMagnitude)).height)
            words.isScrollEnabled = isWhole && tall > most
            let height = min(tall, most)
            y -= height + 10
            words.frame = CGRect(x: 18, y: y, width: w - 36, height: height)
        }
        foot.frame = CGRect(x: 0, y: y - 44, width: w, height: h - y + 44)
    }

    /// Side by side in the middle; the one with words gives way when it's narrow.
    private func layoutButtons(at y: CGFloat, width: CGFloat) {
        let size: CGFloat = 46, gap: CGFloat = 10
        var widths = buttons.map { $0.width(size) }
        let over = widths.reduce(0, +) + gap * CGFloat(max(0, buttons.count - 1)) - (width - 28)
        if over > 0, let widest = widths.indices.max(by: { widths[$0] < widths[$1] }) { widths[widest] -= over }
        var x = (width - widths.reduce(0, +) - gap * CGFloat(max(0, buttons.count - 1))) / 2
        for (button, wide) in zip(buttons, widths) {
            button.bounds.size = CGSize(width: wide, height: size)
            button.center = CGPoint(x: x + wide / 2, y: y + size / 2)
            x += wide + gap
        }
    }

    private func center(animated: Bool) {
        guard isMany, strip.bounds.width > 0, index < strip.numberOfItems(inSection: 0) else { return }
        strip.scrollToItem(at: IndexPath(item: index, section: 0), at: .centeredHorizontally, animated: animated && !UIAccessibility.isReduceMotionEnabled)
    }

    /// Only its own buttons take a touch.
    override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
        let hit = super.hitTest(point, with: event)
        return hit === self || hit === top || hit === foot || hit === line || (hit is UILabel) ? nil : hit
    }

    // MARK: the small pictures

    func collectionView(_ collectionView: UICollectionView, numberOfItemsInSection section: Int) -> Int { slides.count }

    func collectionView(_ collectionView: UICollectionView, cellForItemAt indexPath: IndexPath) -> UICollectionViewCell {
        let cell = collectionView.dequeueReusableCell(withReuseIdentifier: "small", for: indexPath)
        guard let small = cell as? ViewerSmall, slides.indices.contains(indexPath.item) else { return cell }
        let slide = slides[indexPath.item]
        small.show(slide.thumb ?? (slide.isFilm ? nil : slide.src), pictures: pictures)
        small.mark(open: indexPath.item == index, kept: kept.contains(indexPath.item))
        small.accessibilityLabel = slide.spoken(indexPath.item, of: slides.count) + (kept.contains(indexPath.item) ? ", kept" : "")
        return small
    }

    func collectionView(_ collectionView: UICollectionView, didSelectItemAt indexPath: IndexPath) { onGo?(indexPath.item) }
}

/// A small picture of the strip: the open one ringed, a little ribbon on a kept one.
private final class ViewerSmall: UICollectionViewCell {
    private let picture = UIImageView()
    private let ring = UIView()
    private let ribbon = UIImageView(image: ViewerIcons.image("ribbon", size: 11, filled: true))
    private let dot = UIView()
    private var wanted: ViewerPictures.Wanted?
    private var url: URL?

    override init(frame: CGRect) {
        super.init(frame: frame)
        picture.frame = contentView.bounds
        picture.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        picture.contentMode = .scaleAspectFill
        picture.clipsToBounds = true
        picture.layer.cornerRadius = 10
        picture.backgroundColor = ViewerLook.glass
        ring.frame = contentView.bounds.insetBy(dx: -3, dy: -3)
        ring.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        ring.layer.cornerRadius = 13
        ring.layer.borderWidth = 2
        ring.layer.borderColor = ViewerLook.cream.cgColor
        dot.frame = CGRect(x: frame.width - 15, y: frame.height - 15, width: 20, height: 20)
        dot.backgroundColor = ViewerLook.ruby
        dot.layer.cornerRadius = 10
        dot.layer.borderWidth = 2
        dot.layer.borderColor = ViewerLook.dark.cgColor
        ribbon.tintColor = .white
        ribbon.center = CGPoint(x: 10, y: 10)
        dot.addSubview(ribbon)
        for one in [picture, ring, dot] as [UIView] { contentView.addSubview(one) }
        isAccessibilityElement = true
        accessibilityTraits = .button
    }

    required init?(coder: NSCoder) { return nil }

    func show(_ url: URL?, pictures: ViewerPictures) {
        guard url != self.url || picture.image == nil else { return }
        self.url = url
        wanted?.cancel()
        wanted = nil
        let pixels = Int(ViewerRules.small * 3 * 1.4)
        picture.image = pictures.had(url, pixels: pixels)
        guard picture.image == nil, let url else { return }
        wanted = pictures.small(url, pixels: pixels) { [weak self] image in self?.picture.image = image }
    }

    func mark(open: Bool, kept: Bool) {
        picture.alpha = open ? 1 : 0.5
        ring.alpha = open ? 1 : 0
        dot.alpha = kept ? (open ? 1 : 0.7) : 0
        accessibilityTraits = open ? [.button, .selected] : .button
    }

    override func prepareForReuse() {
        super.prepareForReuse()
        wanted?.cancel()
        wanted = nil
        url = nil
        picture.image = nil
    }
}

/// The dark behind the words at the top and the foot: it fades towards the picture. At the foot it's at its full where the
/// words begin, however high the foot is: they're read over a bright photo too.
private final class ViewerShade: UIView {
    override class var layerClass: AnyClass { CAGradientLayer.self }
    private let isUp: Bool

    init(up: Bool) {
        isUp = up
        super.init(frame: .zero)
        guard let gradient = layer as? CAGradientLayer else { return }
        let steps: [CGFloat] = up ? [0, 0.30, 0.66, 0.78, 0.84] : [0.76, 0.46, 0]
        gradient.colors = steps.map { ViewerLook.dark.withAlphaComponent($0).cgColor }
        gradient.locations = up ? [0, 0.12, 0.26, 0.5, 1] : [0, 0.58, 1]
    }

    override func layoutSubviews() {
        super.layoutSubviews()
        guard isUp, bounds.height > 100, let gradient = layer as? CAGradientLayer else { return }
        let steps: [CGFloat] = [0, 20, 44, 84, bounds.height]
        CATransaction.begin()
        CATransaction.setDisableActions(true)
        gradient.locations = steps.map { NSNumber(value: Double($0 / bounds.height)) }
        CATransaction.commit()
    }

    required init?(coder: NSCoder) { return nil }
}
