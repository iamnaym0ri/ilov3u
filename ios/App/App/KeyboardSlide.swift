import UIKit
import WebKit

/// The web view, with a safe area that stays what it was while the page is slid up for the keyboard:
/// otherwise its bottom leaves the home indicator behind and the page lays itself out again.
final class PageView: WKWebView {
    var held: UIEdgeInsets?
    override var safeAreaInsets: UIEdgeInsets { held ?? super.safeAreaInsets }
}

/// The keyboard slides the page; it never makes it smaller (lists/146). The Keyboard plugin leaves the
/// web view alone (capacitor.config.json: resize "none"). As the keyboard comes, the page says how far it
/// has to go for the field being typed in to stand above it (src/lib/keyboardSlide.js), and the whole web
/// view goes there with the keyboard, in its own time and curve; as it goes, the page comes back down.
final class KeyboardSlide: NSObject, WKScriptMessageHandler {
    static let name = "keyboardSlide"
    private weak var page: PageView?
    /// The keyboard where it ends up, on the screen; nil while it's away.
    private var keyboard: CGRect?
    private var duration = 0.25
    private var curve = 7
    private var up: CGFloat = 0
    private var asked = 0
    /// Where the page is scrolled to as a field takes the keyboard, and until when it's kept there.
    private var still = CGPoint.zero
    private var stillUntil = Date.distantPast
    private var putting = false
    private var watch: NSKeyValueObservation?

    init(_ page: PageView) {
        self.page = page
        super.init()
        let center = NotificationCenter.default
        center.addObserver(self, selector: #selector(comes), name: UIResponder.keyboardWillShowNotification, object: nil)
        center.addObserver(self, selector: #selector(goes), name: UIResponder.keyboardWillHideNotification, object: nil)
        watch = page.scrollView.observe(\.contentOffset) { [weak self] scroll, _ in self?.keepStill(scroll) }
    }

    /// WebKit scrolls the page towards a field that takes the keyboard, even under a sheet that stays put,
    /// and then draws the cursor that much off its field. The page slides instead: it isn't scrolled too.
    private func keepStill(_ scroll: UIScrollView) {
        guard !putting, Date() < stillUntil, scroll.contentOffset != still else { return }
        // (Their own finger scrolls it: that's theirs.)
        if scroll.isTracking || scroll.isDragging || scroll.isDecelerating { return stillUntil = .distantPast }
        guard still.y <= max(0, scroll.contentSize.height - scroll.bounds.height) else { return }
        // (Once: if WebKit keeps another place than the one it's given, that's where it stays.)
        putting = true
        scroll.contentOffset = still
        putting = false
    }

    private func holdStill() {
        guard let page else { return }
        if Date() >= stillUntil { still = page.scrollView.contentOffset }
        stillUntil = Date().addingTimeInterval(duration + 0.6)
    }

    @objc private func comes(_ note: Notification) {
        read(note)
        keyboard = (note.userInfo?[UIResponder.keyboardFrameEndUserInfoKey] as? NSValue)?.cgRectValue
        holdStill()
        place()
    }

    @objc private func goes(_ note: Notification) {
        read(note)
        keyboard = nil
        stillUntil = .distantPast
        place()
        slide(to: 0)
    }

    private func read(_ note: Notification) {
        duration = note.userInfo?[UIResponder.keyboardAnimationDurationUserInfoKey] as? Double ?? 0.25
        curve = note.userInfo?[UIResponder.keyboardAnimationCurveUserInfoKey] as? Int ?? 7
    }

    /// How much of the page is under the keyboard. (One that floats covers nothing it has to clear.)
    private var overlap: CGFloat {
        guard let keyboard, let window = page?.window else { return 0 }
        let here = window.convert(keyboard, from: window.screen.coordinateSpace)
        guard here.maxY >= window.bounds.maxY - 1, here.intersects(window.bounds) else { return 0 }
        return window.bounds.maxY - here.minY
    }

    private func place() {
        guard let page else { return }
        asked += 1
        let mine = asked
        page.evaluateJavaScript("window.__ilov3uKeyboard ? window.__ilov3uKeyboard(\(overlap), \(page.safeAreaInsets.top)) : 0") { [weak self] answer, _ in
            guard let self, mine == self.asked, self.keyboard != nil else { return }
            self.slide(to: CGFloat((answer as? NSNumber)?.doubleValue ?? 0))
        }
    }

    private func slide(to height: CGFloat) {
        guard let page, height != up else { return }
        if up == 0 { page.held = page.safeAreaInsets }
        up = height
        // (What shows around the keyboard's round corners.)
        page.window?.backgroundColor = page.underPageBackgroundColor
        UIView.animate(
            withDuration: duration, delay: 0,
            options: [UIView.AnimationOptions(rawValue: UInt(curve) << 16), .beginFromCurrentState, .allowUserInteraction],
            animations: { page.transform = height > 0 ? CGAffineTransform(translationX: 0, y: -height) : .identity },
            completion: { [weak self] _ in if self?.up == 0 { page.held = nil } })
    }

    /// The page: another field has the keyboard now, or the line being written went further down.
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, keyboard != nil else { return }
        holdStill()
        place()
    }
}
