import Capacitor
import Ilov3uKit
import Security
import UIKit
import UserNotifications
import WebKit

/// The app's screen: Capacitor's web view, plus
/// - iOS's own edge swipe to go back a page (it follows the web view's history, which includes the
///   site's in-app page changes). While a game is open the page turns it off
///   (`window.webkit.messageHandlers.appSwipeBack.postMessage(false)`, from the play hub's game
///   sheet), so a quick drag from the edge in a game can't close it by accident; `true` turns it
///   back on.
/// - the notification delegate taken back from Capacitor's router, which claims it while the bridge
///   starts (Notifications.swift). Taps and "Open" are still forwarded to that router.
/// - the app's own small plugins: signing in and the session's Keychain item (AuthPlugin.swift), QR
///   codes, the camera scanner and the share sheet (ToolsPlugin.swift), the chat's keys and privacy
///   cover (ChatPlugin.swift), and the Rust core (CorePlugin.swift), with the sealed files it
///   opens for the page at ilov3u-media:// (MediaScheme.swift).
/// - the iPhone keyboard's own stickers and Genmoji in the chat's field (iOS 18+): WebKit offers and
///   inserts them ("adaptive image glyphs") only when the web view allows it and the field is a
///   rich contenteditable (src/world/chat/RichField.jsx takes each one out as a picture).
/// - the keyboard slides the page instead of making it smaller (KeyboardSlide.swift).
/// - only the app's own page may speak to the native side: any
///   frame can post to WebKit's message handlers, so an embedded page (the YouTube player's frame)
///   could otherwise call the app's plugins. Capacitor's "bridge" handler is wrapped so messages
///   from anything but the main frame are dropped; the swipe-back switch is main-frame only too.
class MainViewController: CAPBridgeViewController {
    /// The launch argument for the UI tests' still mode (Debug builds only).
    static let stillArgument = "--ui-test-still"

    /// Opened cold by a love-note link (the widgets, the Control, `ilov3u://open/world/draw`): its
    /// page, handed to the web page before it starts (window.__ILOV3U_LAUNCH__), so the canvas is the
    /// first thing drawn, with no opening scene and no loading screen (src/main.jsx). Set by the scene
    /// before this screen loads.
    static var launchPath: String?

    /// The page a link opens when it's about ink (the canvas, one drawing, the sketchbook in play), else nil.
    static func drawPath(_ url: URL?) -> String? {
        guard let url, url.scheme == "ilov3u", url.host == "open" else { return nil }
        if url.path == "/world/play" {
            // Only the sketchbook's own addresses, whole; every other page of play has the opening scene.
            guard let query = url.query, query.range(of: "^(sketchbook=1(&on=(lock|home))?|doodle=[A-Za-z0-9_.-]{1,64})$", options: .regularExpression) != nil else { return nil }
            return "/world/play?" + query
        }
        guard url.path == "/world/draw" else { return nil }
        let query = url.query.map { "?" + $0 } ?? ""
        // Only an item id, a time stamp (the run's tap-to-ink) or the look: nothing else reaches the page here.
        guard query.range(of: "^(\\?([a-z]+=[A-Za-z0-9_.-]{1,64})(&[a-z]+=[A-Za-z0-9_.-]{1,64})*)?$", options: .regularExpression) != nil else { return "/world/draw" }
        return "/world/draw" + query
    }

    /// The same for a tapped notification about a drawing (NotificationService `navigate`); its buttons don't count.
    static func drawPath(_ response: UNNotificationResponse?) -> String? {
        guard let response, response.actionIdentifier == UNNotificationDefaultActionIdentifier,
              let path = response.notification.request.content.userInfo["navigate"] as? String, path.hasPrefix("/world/") else { return nil }
        return drawPath(URL(string: "ilov3u://open" + path))
    }

    override func webViewConfiguration(for instanceConfiguration: InstanceConfiguration) -> WKWebViewConfiguration {
        let configuration = super.webViewConfiguration(for: instanceConfiguration)
        // Sealed files, opened on the phone for the page (MediaScheme.swift).
        configuration.setURLSchemeHandler(MediaScheme(), forURLScheme: MediaScheme.scheme)
        if #available(iOS 18.0, *) {
            configuration.supportsAdaptiveImageGlyph = true
        }
        return configuration
    }

    private var keyboardSlide: KeyboardSlide?

    override func webView(with frame: CGRect, configuration: WKWebViewConfiguration) -> WKWebView {
        PageView(frame: frame, configuration: configuration)
    }

    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        if let page = webView as? PageView {
            let slide = KeyboardSlide(page)
            page.configuration.userContentController.add(slide, name: KeyboardSlide.name)
            keyboardSlide = slide
        }
        if let handler = (bridge as? CapacitorBridge)?.webViewDelegationHandler {
            let controller = handler.contentController
            controller.removeScriptMessageHandler(forName: MainFrameOnly.bridgeName)
            controller.add(MainFrameOnly(handler), name: MainFrameOnly.bridgeName)
        }
        bridge?.registerPluginInstance(AuthPlugin())
        bridge?.registerPluginInstance(ToolsPlugin())
        bridge?.registerPluginInstance(ChatPlugin())
        bridge?.registerPluginInstance(CorePlugin())
        bridge?.registerPluginInstance(MusicPlugin())
        bridge?.registerPluginInstance(ShrineSharePlugin())
        bridge?.registerPluginInstance(LocationPlugin())
        bridge?.registerPluginInstance(RegionPlugin())
        bridge?.registerPluginInstance(WeatherPlugin())
        bridge?.registerPluginInstance(ViewerPlugin())
        bridge?.registerPluginInstance(SendPlugin())
        // Units and the clock as the phone has them (lists/125; shared/phoneUnits.js), on the page before
        // it starts, so the first screen has them; RegionPlugin `units` answers again on every return.
        webView?.configuration.userContentController.addUserScript(
            WKUserScript(source: PhoneUnits.pageScript(), injectionTime: .atDocumentStart, forMainFrameOnly: true))
        if let path = Self.launchPath, let json = try? JSONSerialization.data(withJSONObject: [path]) {
            Self.launchPath = nil
            let value = String(decoding: json, as: UTF8.self)
            webView?.configuration.userContentController.addUserScript(
                WKUserScript(source: "window.__ILOV3U_LAUNCH__ = \(value)[0];", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        webView?.allowsBackForwardNavigationGestures = true
        webView?.configuration.userContentController.add(SwipeBackSwitch(owner: self), name: SwipeBackSwitch.name)
        #if DEBUG
        // The UI tests' still mode (lists/66 U8; src/lib/still.js): the two-phone flow starts the
        // Debug app with this argument; the page then takes its Reduce Motion path and shows a
        // "scene settled" flag that XCUITest waits on. Release builds never look.
        if ProcessInfo.processInfo.arguments.contains(Self.stillArgument) {
            webView?.configuration.userContentController.addUserScript(
                WKUserScript(source: "window.__ILOV3U_STILL__ = true;", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        #endif
        if let router = bridge?.notificationRouter {
            NotificationDelegate.shared.attach(router)
        }
    }

    deinit {
        webView?.configuration.userContentController.removeScriptMessageHandler(forName: SwipeBackSwitch.name)
        webView?.configuration.userContentController.removeScriptMessageHandler(forName: KeyboardSlide.name)
    }
}

/// Receives the page's "appSwipeBack" messages. Holds the screen weakly: WebKit keeps its
/// message handlers strongly, so pointing it straight at the view controller would never free it.
private final class SwipeBackSwitch: NSObject, WKScriptMessageHandler {
    static let name = "appSwipeBack"
    private weak var owner: MainViewController?

    init(owner: MainViewController) {
        self.owner = owner
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let enabled = message.body as? Bool else { return }
        owner?.webView?.allowsBackForwardNavigationGestures = enabled
    }
}

/// Capacitor's own "bridge" message handler, passed only what the app's main page sends. Holds
/// Capacitor's handler weakly (the bridge owns it; WebKit keeps message handlers strongly).
private final class MainFrameOnly: NSObject, WKScriptMessageHandler {
    static let bridgeName = "bridge"
    private weak var inner: WebViewDelegationHandler?

    init(_ inner: WebViewDelegationHandler) {
        self.inner = inner
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame else { return }
        inner?.userContentController(userContentController, didReceive: message)
    }
}
