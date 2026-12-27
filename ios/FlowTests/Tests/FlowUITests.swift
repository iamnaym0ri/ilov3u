import ObjectiveC
import XCTest

/// The scripted two-phone run (scripts/ios-flow.mjs runs one step at a time, on one Simulator or the
/// other): sign up, invite and join, the safety code, the cards going across, leaving, reopening and
/// deleting an account; a widget's signal (phase 3d); a dated letter, its reaction and the jar both
/// ways (phase 4a); a photo sealed on one phone and opened on the other, the widget's signal both
/// ways, and the Next meeting widget once a meeting is set (phase 4b); the app switcher's cover with
/// the app lock or locked notifications on (phase 4c); the chat on the core both ways with typing, a
/// photo to see once, a signal of their own and the icon's badge (phase 5a); the shrine decorated on
/// one phone, its notice reacted to on the other, each person's own chat look, and a song link's
/// preview (phase 5b); a check-in seen by the partner, distance once both turn it on at two
/// simulated places, and each person's own drawer once a day (phase 5c); a GIF each way as sealed
/// media, distance on and off, the Me tab updating with no live connection, and a Shortcut's check-in
/// (phase 5d). It drives the installed app's web view the
/// way a person would, through its buttons, fields and text. What one step learns for the next (the invite link, the safety
/// code) it prints as a `FLOW-…` line that the script reads from the output. Deep links (the invite,
/// a screen) are opened by the script with `simctl openurl` just before a step; the step reads
/// where the link landed. (`XCUIApplication.open` waits on the app's accessibility afterwards and
/// times out with a web view in front.)
///
/// Settings: FLOW_NAME (this phone's person), FLOW_PARTNER (the other's), FLOW_TITLE and FLOW_TEXT
/// (what a letter, jar note or message says), FLOW_SWITCH (a switch's label), FLOW_SHOWING (words a
/// screen shows), FLOW_SIGNAL (a named signal), FLOW_BADGE (the icon's count), FLOW_FRAME,
/// FLOW_BACKGROUND, FLOW_PIN and FLOW_REACT (the shrine's), FLOW_THEME and FLOW_BUBBLE (a chat look),
/// FLOW_MOOD and FLOW_FEELING (a check-in's), FLOW_GIF (a GIF's title),
/// (phase 6c: the KLIPY picker's attribution, the Privacy Policy link at sign-in and Help & contact),
/// (phase 6d: a sticker from outside the app shown as an empty box, a planned push's line),
/// (phase 7a: four in a row to the end, a doodle round, hush with both here: FLOW_START, FLOW_EXPECT,
/// FLOW_COLUMN, FLOW_WORD, FLOW_READY),
/// FLOW_OUT (where `FLOW-…`
/// lines also go).
final class FlowUITests: XCTestCase {
    private let app = XCUIApplication(bundleIdentifier: "love.ilov3u.app")
    private let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    private var settings: [String: String] { ProcessInfo.processInfo.environment }

    override func setUp() {
        continueAfterFailure = false
        // lists/66 U8: the still app (src/lib/still.js) says when it has settled; XCTest's own wait
        // for it to go idle (60 s a tap while anything on the page moves) is skipped.
        // lists/125: FLOW_NOIDLE=1 skips them too while the app plays its real motion (recorded runs).
        if settings["FLOW_STILL"] == "1" || settings["FLOW_NOIDLE"] == "1" { StillMode.skipIdleWaits() }
    }

    /// Round 2 (request 509): a walk told from outside. FLOW_OPS is a JSON list of moves, each a list:
    /// ["tap", label] ["at", x, y] ["hold", x, y, seconds] ["drag", x, y, x, y, points a second]
    /// ["type", label, words] ["keys", words] ["see", words] ["open", link] ["wait", seconds]
    /// ["press", "lock" or "home"]
    /// ["in", another app's bundle id, x, y] (a tap there)
    /// ["snap", name] ["say"]. Places are shares of the screen. A move that finds nothing says so
    /// (FLOW-MISSED) and the walk goes on.
    func testWalk() throws {
        let data = Data(try XCTUnwrap(settings["FLOW_OPS"], "FLOW_OPS").utf8)
        let moves = try XCTUnwrap(JSONSerialization.jsonObject(with: data) as? [[Any]], "a list of lists")
        if !app.wait(for: .runningForeground, timeout: 5) { app.activate() }
        XCTAssertTrue(app.webViews.firstMatch.waitForExistence(timeout: 60), "ready: the app's web view")
        let screen = springboard.windows.firstMatch
        for move in moves {
            let words = move.dropFirst().compactMap { $0 as? String }
            let numbers = move.dropFirst().compactMap { ($0 as? NSNumber)?.doubleValue }
            func at(_ i: Int) -> XCUICoordinate { app.coordinate(withNormalizedOffset: CGVector(dx: numbers[i], dy: numbers[i + 1])) }
            func labelled(_ text: String) -> XCUIElement {
                let named = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", text))
                let control = named.matching(NSPredicate(format: "elementType IN %@", [XCUIElement.ElementType.button, .radioButton, .tab, .toggle, .switch, .link, .textField, .textView].map(\.rawValue))).firstMatch
                let exact = named.matching(NSPredicate(format: "label == %@", text)).firstMatch
                if exact.waitForExistence(timeout: 2) { return exact }
                return control.waitForExistence(timeout: 5) ? control : named.firstMatch
            }
            switch move.first as? String {
            case "tap":
                let element = labelled(words[0])
                guard element.exists else { report("FLOW-MISSED tap \(words[0]); showing: \(onScreen())"); continue }
                element.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
            case "at": at(0).tap()
            case "in": XCUIApplication(bundleIdentifier: words[0]).coordinate(withNormalizedOffset: CGVector(dx: numbers[0], dy: numbers[1])).tap()
            case "hold": at(0).press(forDuration: numbers[2])
            case "drag": at(0).press(forDuration: 0.03, thenDragTo: at(2), withVelocity: XCUIGestureVelocity(numbers.count > 4 ? numbers[4] : 900), thenHoldForDuration: 0)
            case "type":
                let element = labelled(words[0])
                guard element.exists else { report("FLOW-MISSED type \(words[0]); showing: \(onScreen())"); continue }
                element.tap()
                Thread.sleep(forTimeInterval: 0.8)
                app.typeText(words[1])
            case "keys": app.typeText(words[0])
            case "press": if words[0] == "lock" { XCUIDevice.shared.perform(NSSelectorFromString("pressLockButton")) } else { XCUIDevice.shared.press(.home) }
            case "see":
                if !containing(words[0]).waitForExistence(timeout: 20) { report("FLOW-MISSED see \(words[0]); showing: \(onScreen())") }
            case "open":
                if let link = URL(string: words[0]) { XCUIDevice.shared.system.open(link) }
                allowSystemAlerts()
            case "wait": Thread.sleep(forTimeInterval: numbers[0])
            case "snap": snap(words[0])
            case "say":
                // One snapshot of the page, so what moves meanwhile can't trip it.
                guard let page = try? app.webViews.firstMatch.snapshot() else { report("FLOW-MISSED say"); continue }
                let size = screen.frame.size
                var said: [String] = []
                func walk(_ node: XCUIElementSnapshot) {
                    if !node.label.isEmpty { said.append("\(node.elementType.rawValue):\(node.label.prefix(44))@\(Int(node.frame.midX / size.width * 100)),\(Int(node.frame.midY / size.height * 100))") }
                    node.children.forEach(walk)
                }
                walk(page)
                report("FLOW-SAY " + said.joined(separator: " | "))
            default: report("FLOW-MISSED an unknown move")
            }
        }
    }

    // MARK: the steps

    // #411: the intro on a fresh install (ILOV3U_FLOW_PLUS). The pages say where they are ("page 2 of 5").

    /// The intro is up, on its first page.
    func testIntroShown() throws {
        allowSystemAlerts()
        XCTAssertTrue(app.webViews.firstMatch.waitForExistence(timeout: 120), "ready: the app's web view")
        waitFor("page 1 of 5", timeout: 120)
        settle()
    }

    /// "next" (or "continue") once, then page FLOW_PAGE.
    func testIntroNext() throws {
        let page = try XCTUnwrap(settings["FLOW_PAGE"], "FLOW_PAGE")
        let next = app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH %@ OR label BEGINSWITH %@", "next", "continue")).firstMatch
        XCTAssertTrue(next.waitForExistence(timeout: 30), "the next button; showing: \(onScreen())")
        settle(timeout: 5)
        next.tap()
        waitFor("page \(page) of 5")
        settle()
    }

    /// A swipe back (the finger from left to right), then page FLOW_PAGE.
    func testIntroBack() throws {
        let page = try XCTUnwrap(settings["FLOW_PAGE"], "FLOW_PAGE")
        app.webViews.firstMatch.swipeRight(velocity: .fast)
        waitFor("page \(page) of 5")
        settle()
    }

    /// The last page's "continue": the sign-in, by tapping only.
    func testIntroToSignIn() throws {
        tap("continue")
        waitFor("new person (development)", timeout: 60)
        settle()
    }

    /// No intro: the sign-in at once, and no "skip" anywhere for a while (seen before, or an invite).
    func testIntroGone() throws {
        ready(showing: "new person (development)")
        let skip = app.webViews.buttons.matching(NSPredicate(format: "label == %@", "skip")).firstMatch
        let until = Date().addingTimeInterval(8)
        while Date() < until {
            XCTAssertFalse(skip.exists && skip.isHittable, "no intro; showing: \(onScreen())")
            Thread.sleep(forTimeInterval: 0.5)
        }
    }

    // #408: plus in the simulator's plus run (the test store stands in for Apple's sheet: the web
    // view's own confirm, OK or Cancel).

    /// Settings > ilov3u plus (opened by link), then its "Join ilov3u plus": the paywall.
    func testPlusPaywall() throws {
        ready(showing: "Join ilov3u plus")
        tap("Join ilov3u plus")
        waitFor("or continue with free", timeout: 60)
        settle()
    }

    /// The paywall's "Join ilov3u plus", and the store's sheet answered FLOW_ANSWER ("Ok" or "Cancel",
    /// the web view's confirm as Capacitor draws it).
    func testPlusBuy() throws {
        let answer = try XCTUnwrap(settings["FLOW_ANSWER"], "FLOW_ANSWER")
        waitFor("or continue with free", timeout: 60)
        let buttons = app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Join ilov3u plus"))
        let buy = buttons.element(boundBy: max(0, buttons.count - 1))
        XCTAssertTrue(buy.waitForExistence(timeout: 30), "the paywall's button; showing: \(onScreen())")
        settle(timeout: 5)
        buy.tap()
        let sheet = app.alerts.firstMatch
        XCTAssertTrue(sheet.waitForExistence(timeout: 30), "the store's sheet")
        sheet.buttons[answer].tap()
        if answer == "Ok" {
            waitFor("see what’s yours", timeout: 60)
        } else {
            Thread.sleep(forTimeInterval: 1.5)
            waitFor("or continue with free")
        }
        settle()
    }

    /// FLOW_OPEN=1: past the welcome's opening; then FLOW_NEXT slides on ("next"); FLOW_END=1 taps "let’s go".
    func testPlusWelcome() throws {
        if settings["FLOW_OPEN"] == "1" {
            waitFor("see what’s yours", timeout: 60)
            settle(timeout: 5)
            tap("see what’s yours")
            waitFor("next")
        }
        let n = Int(settings["FLOW_NEXT"] ?? "0") ?? 0
        for _ in 0..<n {
            settle(timeout: 5)
            tapExactly("next")
        }
        settle()
        if settings["FLOW_END"] == "1" {
            tap("let’s go")
            Thread.sleep(forTimeInterval: 1.5)
        }
    }

    /// Settings > ilov3u plus (opened by link) shows FLOW_SHOWING ("plus is on, thanks to …").
    func testPlusShows() throws {
        let text = try XCTUnwrap(settings["FLOW_SHOWING"], "FLOW_SHOWING")
        ready(showing: text, timeout: 90)
    }

    /// Settings > ilov3u plus: "restore purchases", then "welcome back"; FLOW_END=1 taps "let’s go".
    func testPlusRestore() throws {
        ready(showing: "restore purchases")
        tap("restore purchases")
        waitFor("let’s go", timeout: 60)
        settle()
        if settings["FLOW_END"] == "1" {
            tap("let’s go")
            Thread.sleep(forTimeInterval: 1.5)
        }
    }

    func testSignUp() throws {
        let name = try XCTUnwrap(settings["FLOW_NAME"], "FLOW_NAME")
        // The script started the app with its console going to a file; it's brought to the front, not
        // started again. The opening covers the sign-in screen until it leaves: the still flag reads
        // busy while it's up (lists/123), so ready() waits for the screen, not for a time.
        // #411: a fresh install's intro first: skipped.
        skipIntro()
        ready(showing: "new person (development)")
        tap("new person (development)")
        type("the year you were born", "1990")
        tap("continue")
        tap("keep my recovery code myself", timeout: 60)
        let alert = app.alerts["Your recovery code"]
        XCTAssertTrue(alert.waitForExistence(timeout: 30), "the recovery code is shown natively")
        alert.buttons["Done"].tap()
        nameSteps(name)
    }

    /// #344 D: the sign-up carried on from its first step, where the step's own pages sheet was left
    /// open (FLOW_SHOWING, in the sheet): the sheet closed ("Done"), then the year, the recovery code,
    /// the name and the pairing screen, as testSignUp.
    func testSignUpFromAge() throws {
        let name = try XCTUnwrap(settings["FLOW_NAME"], "FLOW_NAME")
        ready(showing: settings["FLOW_SHOWING"] ?? "the year you were born")
        closeOverlays()
        type("the year you were born", "1990")
        tap("continue")
        tap("keep my recovery code myself", timeout: 60)
        let alert = app.alerts["Your recovery code"]
        XCTAssertTrue(alert.waitForExistence(timeout: 30), "the recovery code is shown natively")
        alert.buttons["Done"].tap()
        nameSteps(name)
    }

    /// lists/125: the name, the picture and the birthday are three steps; "not now" passes the last two.
    /// Each new step takes no taps for its first 0.3 s, so each waits for its screen before the tap.
    private func nameSteps(_ name: String) {
        type("your name", name)
        tap("continue")
        ready(showing: "and a picture of you?", timeout: 30)
        tap("not now")
        ready(showing: "and when’s your birthday?", timeout: 30)
        tap("not now")
        waitFor("now for your person", timeout: 30)
    }

    /// Phase 6c: the sign-in screen links the Terms of Use and the Privacy Policy; the Privacy Policy
    /// opens in Safari (the website's /privacy), and the app comes back to the front afterwards.
    func testSignUpPrivacyLink() throws {
        ready(showing: "new person (development)")
        let terms = app.webViews.links.matching(NSPredicate(format: "label BEGINSWITH %@", "Terms of Use")).firstMatch
        XCTAssertTrue(terms.waitForExistence(timeout: 20), "the Terms of Use link; showing: \(onScreen())")
        let privacy = app.webViews.links.matching(NSPredicate(format: "label BEGINSWITH %@", "Privacy Policy")).firstMatch
        XCTAssertTrue(privacy.waitForExistence(timeout: 20), "the Privacy Policy link; showing: \(onScreen())")
        reveal(privacy)
        privacy.tap()
        try openedInSafari(heading: "ilov3u Privacy Policy", tag: "FLOW-PRIVACY-OPENED")
        ready(showing: "new person (development)")
    }

    /// Phase 6c: Me → account → Help & contact opens the website's /support in Safari.
    func testHelpContact() throws {
        ready(showing: "Help & contact", timeout: 60)
        let row = app.webViews.links.matching(NSPredicate(format: "label BEGINSWITH %@", "Help & contact")).firstMatch
        XCTAssertTrue(row.waitForExistence(timeout: 20), "the Help & contact row; showing: \(onScreen())")
        reveal(row)
        row.tap()
        try openedInSafari(heading: "ilov3u help & contact", tag: "FLOW-SUPPORT-OPENED")
    }

    /// Safari in front with a page (its heading read when Safari shows it), then the app again.
    private func openedInSafari(heading: String, tag: String) throws {
        let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
        XCTAssertTrue(safari.wait(for: .runningForeground, timeout: 30), "Safari opened the page")
        // A first run of Safari may show its own welcome; the page is still asked for (the script
        // checks the server's log). The heading is reported when it can be read.
        let title = safari.webViews.staticTexts.matching(NSPredicate(format: "label BEGINSWITH %@", heading)).firstMatch
        let seen = title.waitForExistence(timeout: 20)
        report("\(tag) safari=\(safari.state == .runningForeground) heading=\(seen)")
        app.activate()
        XCTAssertTrue(app.wait(for: .runningForeground, timeout: 30), "the app back in front")
    }

    func testInvite() {
        ready(showing: "make an invite")
        tap("make an invite")
        let link = element(startingWith: "https://ilov3u.love/pair#", timeout: 60)
        waitFor("your invite is ready")
        report("FLOW-INVITE \(link.label)")
    }

    /// The script opened `ilov3u://pair#<secret>`: a universal link needs the real domain's
    /// association file, and the app's own scheme takes the same path (deepLinkPath → /world/pair,
    /// the secret held in memory).
    func testJoin() throws {
        let inviter = try XCTUnwrap(settings["FLOW_PARTNER"], "FLOW_PARTNER")
        ready(showing: "\(inviter) invited you")
        tap("join \(inviter)")
        let next = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@ OR label BEGINSWITH %@", "almost there", "your safety code")).firstMatch
        XCTAssertTrue(next.waitForExistence(timeout: 60), "joined")
    }

    func testSafetyCode() {
        ready(showing: "your safety code", timeout: 180)
        allowSystemAlerts()
        let groups = app.webViews.staticTexts.matching(NSPredicate(format: "label MATCHES %@", "^[0-9]{5}$"))
        let deadline = Date().addingTimeInterval(30)
        while groups.count < 12 && Date() < deadline { RunLoop.current.run(until: Date().addingTimeInterval(0.5)) }
        XCTAssertEqual(groups.count, 12, "60 digits in 12 groups")
        let digits = (0..<groups.count).map { groups.element(boundBy: $0).label }.joined()
        report("FLOW-SAFETY \(digits)")
    }

    func testCompareLater() {
        ready(showing: "compare later")
        tap("compare later")
    }

    // MARK: lists/142 (request 445): build 14

    /// A2: a fresh install, someone with an invite: "i have an invite" at the top left of the intro,
    /// the sign-in that says what happens next, the development new person, 18 or over in one tap,
    /// and the join screen, with no spare key and no name asked on the way.
    func testInviteFirst() throws {
        allowSystemAlerts()
        let corner = app.webViews.buttons.matching(NSPredicate(format: "label == %@", "i have an invite")).firstMatch
        XCTAssertTrue(corner.waitForExistence(timeout: 120), "“i have an invite” on the first screen; showing: \(onScreen())")
        Thread.sleep(forTimeInterval: 1.2)
        snap("intro")
        corner.tap()
        ready(showing: "new person (development)", timeout: 60)
        waitForContaining("then you open their invite", timeout: 30)
        Thread.sleep(forTimeInterval: 1.2)
        snap("sign-in")
        tap("new person (development)")
        ready(showing: "yes, i’m 18 or over", timeout: 120)
        Thread.sleep(forTimeInterval: 1.2)
        snap("age")
        tap("yes, i’m 18 or over")
        let join = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] %@ OR label CONTAINS[c] %@", "paste", "scan")).firstMatch
        XCTAssertTrue(join.waitForExistence(timeout: 120), "the join screen; showing: \(onScreen())")
        XCTAssertFalse(app.webViews.staticTexts["your spare key"].exists, "no spare key on the way in")
        Thread.sleep(forTimeInterval: 1.2)
        snap("join")
        report("FLOW-INVITE-FIRST yes")
    }

    // MARK: lists/146: build 16 (the top bar; the keyboard slides the page)

    /// A fresh install: the five pages by "next", each pictured, back once by its button, and the sign-in.
    func testIntroTour() throws {
        try testIntroShown()
        for page in 1...5 {
            waitFor("page \(page) of 5")
            settle()
            Thread.sleep(forTimeInterval: 1.5)
            snap("\(page)")
            let corner = app.webViews.buttons.matching(NSPredicate(format: "label == %@", "i have an invite")).firstMatch
            let skip = app.webViews.buttons.matching(NSPredicate(format: "label == %@", "skip")).firstMatch
            XCTAssertTrue(corner.isHittable && skip.isHittable, "both at the top of page \(page)")
            XCTAssertEqual(corner.frame.midY, skip.frame.midY, accuracy: 1, "on one line")
            if page == 2 {
                app.webViews.buttons["back"].firstMatch.tap()
                waitFor("page 1 of 5")
                settle()
                tap("next")
                waitFor("page 2 of 5")
                settle()
            }
            if page < 5 { tap("next") }
        }
        tap("continue")
        waitFor("new person (development)", timeout: 60)
        settle()
        Thread.sleep(forTimeInterval: 1.5)
        snap("sign-in")
    }

    /// A field (FLOW_FIELD) on the screen that shows FLOW_SHOWING: pictured before, with the keyboard up, and
    /// after it's gone. The field and FLOW_BUTTON stand above the keyboard; after, all is where it was.
    /// FLOW_FIRST: tapped before, "|" between (a tab of the editor). FLOW_HEADING: tapped to put it away.
    func testKeyboardSlides() throws {
        let label = try XCTUnwrap(settings["FLOW_FIELD"], "FLOW_FIELD")
        ready(showing: try XCTUnwrap(settings["FLOW_SHOWING"], "FLOW_SHOWING"), timeout: 60)
        for first in (settings["FLOW_FIRST"] ?? "").split(separator: "|") {
            element(startingWith: String(first)).tap()
            Thread.sleep(forTimeInterval: 1)
        }
        let types = [XCUIElement.ElementType.textField, .textView, .searchField].map(\.rawValue)
        let field = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@ AND elementType IN %@", label, types)).firstMatch
        XCTAssertTrue(field.waitForExistence(timeout: 30), "the “\(label)” field; showing: \(onScreen())")
        // (Still up from the step before.)
        // The words themselves: a sheet is labelled by its title too, and its middle is a field.
        let words = try XCTUnwrap(settings["FLOW_HEADING"], "FLOW_HEADING")
        let text = app.webViews.staticTexts.matching(NSPredicate(format: "label BEGINSWITH %@", words)).firstMatch
        let heading = text.waitForExistence(timeout: 10) ? text : element(startingWith: words)
        if app.keyboards.firstMatch.exists {
            heading.tap()
            _ = app.keyboards.firstMatch.waitForNonExistence(timeout: 10)
        }
        reveal(field)
        settle()
        Thread.sleep(forTimeInterval: 1.5)
        let place = field.frame
        snap("1-before")
        field.tap()
        let keyboard = app.keyboards.firstMatch
        XCTAssertTrue(keyboard.waitForExistence(timeout: 10), "the keyboard is up")
        Thread.sleep(forTimeInterval: 1.5)
        snap("2-open")
        let edge = keyboard.frame.minY
        report("FLOW-SLIDE \(label.replacingOccurrences(of: " ", with: "_")) field=\(Int(place.minY))-\(Int(place.maxY))>\(Int(field.frame.minY))-\(Int(field.frame.maxY)) keyboard=\(Int(edge))")
        XCTAssertTrue(field.isHittable, "the field in sight")
        if settings["FLOW_TALL"] == nil { XCTAssertLessThanOrEqual(field.frame.maxY, edge + 1, "the field above the keyboard") }
        if let name = settings["FLOW_BUTTON"] {
            let button = app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", name)).firstMatch
            XCTAssertTrue(button.exists && button.frame.minY >= 0 && button.frame.maxY <= edge + 1, "“\(name)” in sight above the keyboard: \(button.frame)")
        }
        if let text = settings["FLOW_TEXT"] {
            field.typeText(text)
            Thread.sleep(forTimeInterval: 1)
            snap("3-typed")
            field.typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: text.count + 12))
            Thread.sleep(forTimeInterval: 0.6)
        }
        heading.tap()
        XCTAssertTrue(keyboard.waitForNonExistence(timeout: 10), "the keyboard is away")
        Thread.sleep(forTimeInterval: 1.5)
        snap("4-after")
        XCTAssertEqual(field.frame.minY, place.minY, accuracy: 1, "back where it was")
        XCTAssertEqual(field.frame.height, place.height, accuracy: 1, "its size kept")
    }

    /// A5: on the partner's shrine, "light a candle": how soon it shows and how soon the core has it
    /// (ProfilePage's development readout, "FLOW-TIMING candle <visible ms>/<confirmed ms>").
    func testShrineTiming() throws {
        ready(showing: "light a candle")
        tap("light a candle")
        waitFor("1 lit today", timeout: 60)
        let line = app.webViews.staticTexts.matching(NSPredicate(format: "label BEGINSWITH %@", "FLOW-TIMING candle")).firstMatch
        XCTAssertTrue(line.waitForExistence(timeout: 60), "the timing readout; showing: \(onScreen())")
        report(line.label)
    }

    /// A1: settings → "sign out" → "Sign out"; the sign-in; FLOW_SIGNIN again (the same person); the
    /// same space opens (the tab bar), with no "welcome back" and no pairing on the way.
    func testSignOutIn() throws {
        let signIn = try XCTUnwrap(settings["FLOW_SIGNIN"], "FLOW_SIGNIN")
        ready(showing: "sign out", timeout: 90)
        tapControl("sign out", exactly: true)
        waitFor("sign out?", timeout: 30)
        tapExactly("Sign out")
        ready(showing: signIn, timeout: 120)
        Thread.sleep(forTimeInterval: 1.2)
        snap("signed-out")
        tap(signIn)
        let space = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label == %@", "chat")).firstMatch
        XCTAssertTrue(space.waitForExistence(timeout: 120), "the space again; showing: \(onScreen())")
        XCTAssertFalse(app.webViews.staticTexts["welcome back"].exists, "no welcome back")
        XCTAssertFalse(app.webViews.staticTexts["now for your person"].exists, "no pairing")
        Thread.sleep(forTimeInterval: 2)
        snap("back-in")
        report("FLOW-SIGNED-BACK-IN yes")
    }

    // MARK: lists/125, the first run as one journey

    /// The first run from the sign-in, with its choices (testSignUp is the plain one): FLOW_SIGNIN the
    /// sign-in button ("new person (development)"); FLOW_YEAR the year typed ("none": the account's age
    /// is known, no age step); FLOW_EXPECT words that end it there (the age refused, five devices);
    /// FLOW_NAME; FLOW_STOP "picture": it stops once the picture step is up (quitting halfway);
    /// FLOW_THEN what comes after the birthday ("now for your person"). The recovery code the native
    /// alert shows is reported (FLOW-RECOVERY), for typing it on a new phone later (a throwaway server).
    func testFirstRun() throws {
        let signIn = settings["FLOW_SIGNIN"] ?? "new person (development)"
        skipIntro()
        ready(showing: signIn)
        tap(signIn)
        let year = settings["FLOW_YEAR"] ?? "1990"
        if year != "none" {
            ready(showing: "how old are you?", timeout: 60)
            // Apple's Declared Age Range is asked first ("one moment…"); the Simulator can take a while
            // to say it hasn't one, and only then is the year asked.
            XCTAssertTrue(app.webViews.textFields["the year you were born"].waitForExistence(timeout: 120), "the year's field after Apple's age check; showing: \(onScreen())")
            atStep("age")
            type("the year you were born", year)
            tap("continue")
        }
        if let expect = settings["FLOW_EXPECT"] {
            ready(showing: expect, timeout: 60)
            Thread.sleep(forTimeInterval: 1.5)
            return
        }
        ready(showing: "your spare key", timeout: 90)
        atStep("spare-key")
        tap("keep my recovery code myself", timeout: 90)
        let alert = app.alerts["Your recovery code"]
        XCTAssertTrue(alert.waitForExistence(timeout: 30), "the recovery code is shown natively")
        // One snapshot of the alert (its title, message and buttons), read as a whole.
        let text = ((try? alert.snapshot()).map { snapshotTexts($0) } ?? []).joined(separator: " ")
        if let range = text.range(of: "[A-Z0-9]{4}(\\s[A-Z0-9]{4}){6}", options: .regularExpression) {
            report("FLOW-RECOVERY \(text[range].filter { $0.isLetter || $0.isNumber })")
        } else {
            report("FLOW-RECOVERY none (\(text.count) characters on the alert)")
        }
        alert.buttons["Done"].tap()
        let name = try XCTUnwrap(settings["FLOW_NAME"], "FLOW_NAME")
        ready(showing: "what should your person call you?", timeout: 60)
        atStep("name")
        type("your name", name)
        tap("continue")
        ready(showing: "and a picture of you?", timeout: 30)
        atStep("picture")
        if settings["FLOW_STOP"] == "picture" {
            Thread.sleep(forTimeInterval: 1.5)
            return
        }
        tap("not now")
        ready(showing: "and when’s your birthday?", timeout: 30)
        atStep("birthday")
        tap("not now")
        ready(showing: settings["FLOW_THEN"] ?? "now for your person", timeout: 60)
        atStep("pair")
    }

    /// lists/125: a new phone for an account whose keys exist ("welcome back"): the recovery code typed
    /// by hand into the app's own sheet (FLOW_CODE; FLOW_FIRST a wrong one first), then FLOW_THEN.
    func testRestoreTyped() throws {
        let code = try XCTUnwrap(settings["FLOW_CODE"], "FLOW_CODE")
        ready(showing: "welcome back", timeout: 90)
        // (Only the wrong code is photographed in the field: the real one never goes into a picture.)
        func typeIn(_ typed: String, picture: Bool = false) {
            tap("type your recovery code")
            let sheet = app.alerts["Your recovery code"]
            XCTAssertTrue(sheet.waitForExistence(timeout: 30), "the app's own sheet; showing: \(onScreen())")
            let field = sheet.textFields["recovery-code-field"]
            XCTAssertTrue(field.waitForExistence(timeout: 10), "the code's field")
            field.tap()
            field.typeText(typed)
            if picture { snap("typed-wrong") }
            sheet.buttons["Restore"].tap()
        }
        if let first = settings["FLOW_FIRST"] {
            typeIn(first, picture: true)
            waitForContaining("doesn’t match", timeout: 60)
            Thread.sleep(forTimeInterval: 1)
            snap("wrong")
        }
        typeIn(code)
        ready(showing: settings["FLOW_THEN"] ?? "what should your person call you?", timeout: 120)
    }

    /// lists/125: what VoiceOver moves through on this step, in order: the web view's accessibility
    /// elements as XCTest lists them (FLOW-ORDER, one line a step, FLOW_STEP its name).
    func testReadingOrder() throws {
        let showing = try XCTUnwrap(settings["FLOW_SHOWING"], "FLOW_SHOWING")
        ready(showing: showing, timeout: 90)
        reportOrder(settings["FLOW_STEP"] ?? showing)
    }

    /// Every label and value in a snapshot, depth first (the order VoiceOver moves through).
    private func snapshotTexts(_ node: XCUIElementSnapshot) -> [String] {
        var texts: [String] = []
        if !node.label.isEmpty { texts.append(node.label) }
        if let value = node.value as? String, !value.isEmpty, value != node.label { texts.append(value) }
        for child in node.children { texts += snapshotTexts(child) }
        return texts
    }

    private func reportOrder(_ step: String) {
        let kinds: [XCUIElement.ElementType: String] = [.button: "button", .staticText: "text", .textField: "field", .link: "link", .image: "image", .other: "group"]
        var seen: [String] = []
        func walk(_ node: XCUIElementSnapshot) {
            let label = node.label.replacingOccurrences(of: "\n", with: " ").trimmingCharacters(in: .whitespaces)
            if !label.isEmpty {
                let entry = "\(kinds[node.elementType] ?? "\(node.elementType.rawValue)"): \(label)"
                if seen.last != entry && seen.count < 80 { seen.append(entry) }
            }
            node.children.forEach(walk)
        }
        // One snapshot of the whole page, so nothing moves between reading one element and the next.
        if let page = try? app.webViews.firstMatch.snapshot() { walk(page) }
        report("FLOW-ORDER \(step) || \(seen.joined(separator: " || "))")
    }

    /// testFirstRun's look at each step: a picture (FLOW_SNAPS/FLOW_SNAP) and, with FLOW_ORDER=1, what
    /// VoiceOver moves through.
    private func atStep(_ name: String) {
        if settings["FLOW_SNAP"] != nil {
            Thread.sleep(forTimeInterval: 1.2)
            snap(name)
        }
        if settings["FLOW_ORDER"] == "1" { reportOrder(name) }
    }

    /// lists/125: an invite link opened in Safari, where the app isn't (src/shared/opening/InvitePage.jsx):
    /// the page, then "i have ilov3u already" copies the link, then the footer.
    func testSafariInvite() throws {
        let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
        XCTAssertTrue(safari.wait(for: .runningForeground, timeout: 30), "Safari in front")
        let title = safari.webViews.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", settings["FLOW_SHOWING"] ?? "you’re invited")).firstMatch
        XCTAssertTrue(title.waitForExistence(timeout: 60), "the invite page")
        Thread.sleep(forTimeInterval: 2)
        // Safari's own first-run tip (bookmarks, share, tabs) can sit over the page: closed first.
        for label in ["Close", "Dismiss"] {
            let tip = safari.buttons[label]
            if tip.exists && tip.isHittable {
                tip.tap()
                Thread.sleep(forTimeInterval: 1)
            }
        }
        snap("page")
        if settings["FLOW_COPY"] == "1" {
            let copy = safari.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "i have ilov3u already")).firstMatch
            XCTAssertTrue(copy.waitForExistence(timeout: 20), "the copy button")
            copy.tap()
            // iOS may ask before a page reads or writes the clipboard: allowed.
            let paste = safari.buttons["Allow Paste"]
            if paste.waitForExistence(timeout: 2) { paste.tap() }
            let said = safari.webViews.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@ OR label BEGINSWITH %@", "copied", "go back to their message")).firstMatch
            XCTAssertTrue(said.waitForExistence(timeout: 20), "the copy said so")
            report("FLOW-COPIED \(said.label.hasPrefix("copied") ? "yes" : "no")")
            Thread.sleep(forTimeInterval: 1)
            snap("copied")
        }
        for _ in 0..<4 {
            safari.webViews.firstMatch.swipeUp()
            Thread.sleep(forTimeInterval: 0.6)
        }
        Thread.sleep(forTimeInterval: 1.5)
        snap("footer")
    }

    /// lists/125: a field with the keyboard up (FLOW_FIELD), on the step that shows FLOW_SHOWING.
    func testKeyboardUp() throws {
        let showing = try XCTUnwrap(settings["FLOW_SHOWING"], "FLOW_SHOWING")
        let field = try XCTUnwrap(settings["FLOW_FIELD"], "FLOW_FIELD")
        if let signIn = settings["FLOW_SIGNIN"] {
            skipIntro()
            ready(showing: signIn)
            tap(signIn)
        }
        ready(showing: showing, timeout: 90)
        let input = app.webViews.textFields[field]
        XCTAssertTrue(input.waitForExistence(timeout: 30), "the “\(field)” field; showing: \(onScreen())")
        input.tap()
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 10), "the keyboard is up")
        if let text = settings["FLOW_TEXT"] { input.typeText(text) }
        Thread.sleep(forTimeInterval: 2)
        let button = app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "continue")).firstMatch
        report("FLOW-KEYBOARD field=\(input.isHittable) continue=\(button.exists && button.isHittable) keyboardTop=\(Int(app.keyboards.firstMatch.frame.minY)) continueBottom=\(button.exists ? Int(button.frame.maxY) : -1)")
    }

    /// The partner's card came across, sealed in the space: a message each way through MLS.
    func testPartnerCard() throws {
        let partner = try XCTUnwrap(settings["FLOW_PARTNER"], "FLOW_PARTNER")
        ready(showing: "with \(partner)")
    }

    func testLeave() {
        ready(showing: "leave the space")
        tap("leave the space")
        waitFor("Each of you keeps what’s on your own phone.")
        tap("Leave")
        // Face ID confirms it (the script offers a matching face); iOS first asks, once, whether
        // the app may use Face ID.
        let left = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", "You left this space.")).firstMatch
        let deadline = Date().addingTimeInterval(90)
        while !left.exists && Date() < deadline {
            allowSystemAlerts()
            for label in ["OK", "Allow"] where app.alerts.buttons[label].exists {
                app.alerts.buttons[label].tap()
            }
            RunLoop.current.run(until: Date().addingTimeInterval(1))
        }
        waitFor("You left this space.", timeout: 10)
    }

    func testSeesClosed() {
        ready(showing: "Your partner left this space.")
    }

    func testAskToReopen() {
        ready(showing: "ask to reopen the space")
        tap("ask to reopen the space")
        waitFor("you asked to reopen it", timeout: 30)
    }

    func testAcceptReopen() {
        ready(showing: "accept: reopen the space")
        tap("accept: reopen the space")
        waitFor("safety code", timeout: 90)
    }

    /// The Space screen reads open again (its safety code row is there only in an open space). The
    /// script reads the rest from the server's log: the welcome taken and the card sent in the new
    /// group. (The safety code isn't offered again: it belongs to the two accounts' keys, which a
    /// reopen doesn't change.)
    func testSpaceOpen() {
        ready(showing: "safety code")
    }

    func testDeleteAccount() {
        ready(showing: "Confirm (development)")
        tap("Confirm (development)")
        waitFor("Your account and everything ilov3u keeps for it is deleted")
        tap("Delete my account")
        waitFor("new person (development)", timeout: 60)
    }

    // MARK: phase 3d: a widget's signal through the core, to the other phone's notification and widget

    /// On the sending phone: the "Thinking of you" widget on the Home Screen (added the first
    /// time), its kiss tapped. The widget extension seals it through the core in its own process.
    func testWidgetSignal() throws {
        try homeScreenWidget()
        let kiss = springboard.buttons.matching(NSPredicate(format: "label BEGINSWITH %@ AND label CONTAINS %@", "Send ", "kiss")).firstMatch
        XCTAssertTrue(kiss.waitForExistence(timeout: 30), "the widget's kiss; \(springboardTree())")
        kiss.tap()
        let sent = springboard.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", "sent to")).firstMatch
        XCTAssertTrue(sent.waitForExistence(timeout: 30), "“sent to …” on the widget; \(springboardTree())")
        report("FLOW-WIDGET-SENT \(sent.label.replacingOccurrences(of: " ", with: "_"))")
    }

    /// The widget in a phone's Today View before anything comes; the phone stays there.
    func testAddWidget() throws {
        try homeScreenWidget()
        report("FLOW-WIDGET-ADDED yes")
    }

    // MARK: request 491: a love note

    /// The canvas is up: how long from the link to ink, as the page itself read it (`?t=`).
    func testInkReady() throws {
        if !app.wait(for: .runningForeground, timeout: 20) { app.activate() }
        let found = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", "ink ready")).firstMatch
        XCTAssertTrue(found.waitForExistence(timeout: 90), "ink ready; showing: \(onScreen())")
        report("FLOW-INK \(found.label.split(separator: " ").compactMap { Int($0) }.map(String.init).joined(separator: " "))")
    }

    /// On the canvas (a new one, or a draw-back): one stroke drawn with a finger along the bottom of
    /// the page (the rest of the run's drawing follows it, src/world/draw/demo.js), FLOW_PAPER chosen,
    /// pictured, then "send ♡": the chat comes back.
    func testDrawNote() throws {
        ready(showing: "your love note")
        let canvas = element(startingWith: "your love note")
        // The partner's own screen comes from this phone's store a moment after the canvas.
        if let wait = settings["FLOW_SETTLE"].flatMap(Double.init) { Thread.sleep(forTimeInterval: wait) }
        if let paper = settings["FLOW_PAPER"] {
            tapControl("Paper", exactly: true)
            tapControl(paper, exactly: true)
            Thread.sleep(forTimeInterval: 0.8)
        }
        let from = canvas.coordinate(withNormalizedOffset: CGVector(dx: 0.22, dy: 0.93))
        from.press(forDuration: 0.05, thenDragTo: canvas.coordinate(withNormalizedOffset: CGVector(dx: 0.78, dy: 0.9)), withVelocity: 600, thenHoldForDuration: 0)
        Thread.sleep(forTimeInterval: 2)
        snap("drawn")
        let send = app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "send")).firstMatch
        XCTAssertTrue(send.waitForExistence(timeout: 10) && send.isEnabled, "send, with ink on the page; showing: \(onScreen())")
        if settings["FLOW_SHOT_ONLY"] == "1" { return }
        report("FLOW-SEND-AT \(Int(Date().timeIntervalSince1970 * 1000))")
        send.tap()
        ready(showing: "Message")
    }

    /// The partner's chat: the love note, tapped; it replays (pictured part way), then "draw back".
    func testOpenNote() throws {
        ready(showing: "a love note for you", timeout: 120)
        tapControl("a love note for you")
        let playing = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", "playing; tap to skip")).firstMatch
        XCTAssertTrue(playing.waitForExistence(timeout: 30), "the replay; showing: \(onScreen())")
        Thread.sleep(forTimeInterval: 0.9)
        snap("replaying")
        let back = app.webViews.buttons.matching(NSPredicate(format: "label CONTAINS %@", "draw back")).firstMatch
        XCTAssertTrue(back.waitForExistence(timeout: 30), "draw back once it has played; showing: \(onScreen())")
        Thread.sleep(forTimeInterval: 1)
        snap("replayed")
        report("FLOW-REPLAYED yes")
        if settings["FLOW_DRAW_BACK"] == "1" { back.tap() }
    }

    // MARK: request 503: a drawing on this person's screen

    /// Request 506: with the switch off, a drawing that has arrived lies over nothing (FLOW_SHOWING: the page).
    func testDrawnStaysAway() throws {
        ready(showing: settings["FLOW_SHOWING"] ?? "Message")
        let over = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@ OR label BEGINSWITH %@", "a drawing from", "yes, surprise me")).firstMatch
        XCTAssertFalse(over.waitForExistence(timeout: 12), "nothing over the page; showing: \(onScreen())")
        snap("nothing")
    }

    /// It comes over the page (FLOW_ASK: asked first), draws itself, and is wiped off with a finger
    /// (or answered: FLOW_BACK, "draw back").
    func testDrawnArrives() throws {
        if !app.wait(for: .runningForeground, timeout: 20) { app.activate() }
        if settings["FLOW_ASK"] == "1" {
            let yes = app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "yes, surprise me")).firstMatch
            XCTAssertTrue(yes.waitForExistence(timeout: 90), "asked; showing: \(onScreen())")
            Thread.sleep(forTimeInterval: 1)
            snap("asked")
            yes.tap()
        }
        let ink = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", "a drawing from")).firstMatch
        XCTAssertTrue(ink.waitForExistence(timeout: 60), "the drawing; showing: \(onScreen())")
        Thread.sleep(forTimeInterval: 1.2)
        snap("drawing")
        let back = app.webViews.buttons.matching(NSPredicate(format: "label == %@", "draw back")).firstMatch
        XCTAssertTrue(back.waitForExistence(timeout: 40), "drawn; showing: \(onScreen())")
        Thread.sleep(forTimeInterval: 1)
        snap("drawn")
        if settings["FLOW_BACK"] == "1" {
            tapControl("draw back", exactly: true)
            ready(showing: "your love note")
            return
        }
        for (i, y) in [0.32, 0.42, 0.52, 0.62].enumerated() where ink.exists {
            let from = app.coordinate(withNormalizedOffset: CGVector(dx: i % 2 == 0 ? 0.1 : 0.9, dy: y))
            from.press(forDuration: 0.05, thenDragTo: app.coordinate(withNormalizedOffset: CGVector(dx: i % 2 == 0 ? 0.55 : 0.45, dy: y)), withVelocity: 700, thenHoldForDuration: 0)
            if i == 0 { snap("wiping") }
            Thread.sleep(forTimeInterval: 0.6)
        }
        XCTAssertTrue(ink.waitForNonExistence(timeout: 5), "wiped off; showing: \(onScreen())")
        report("FLOW-WIPED yes")
    }

    /// Settings: this phone's Home Screen picture given (the library's newest).
    func testGiveScreen() throws {
        ready(showing: "add your home screen picture")
        snap("before")
        try pickPhoto(opening: "add your home screen picture")
        let done = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", "can draw on your real one now")).firstMatch
        XCTAssertTrue(done.waitForExistence(timeout: 60), "given; showing: \(onScreen())")
        Thread.sleep(forTimeInterval: 2)
        snap("given")
    }

    func testWallpaperPhoto() throws {
        ready(showing: "choose my wallpaper photo")
        try pickPhoto(opening: "choose my wallpaper photo")
        element(startingWith: "change my wallpaper photo")
        app.webViews.firstMatch.swipeUp()
        Thread.sleep(forTimeInterval: 1.5)
        snap("guide")
    }

    /// Unlocked, on the first page of the Home Screen.
    func testGoHomeUnlocked() {
        for _ in 0..<3 {
            XCUIDevice.shared.press(.home)
            Thread.sleep(forTimeInterval: 2)
        }
    }

    /// The Love note widget in one size (FLOW_PAGES: 0 small, 1 medium, 2 large), in the Today View.
    func testPlaceLoveNote() throws {
        openTodayView()
        try placeWidget(settings["FLOW_WIDGET"] ?? "Love note", pages: Int(settings["FLOW_PAGES"] ?? "1") ?? 1)
        // Its drawing draws itself first.
        Thread.sleep(forTimeInterval: 7)
        snap("placed")
    }

    /// The first Love note there: Edit Widget, "On my wallpaper".
    func testLoveNoteNoPaper() throws {
        openTodayView()
        // The large one, placed last: at the end of the Today View.
        for _ in 0..<3 {
            springboard.swipeUp()
            Thread.sleep(forTimeInterval: 1)
        }
        snap("before")
        springboard.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.6)).press(forDuration: 1.6)
        Thread.sleep(forTimeInterval: 1)
        snap("menu")
        let edit = springboard.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Edit Widget")).firstMatch
        XCTAssertTrue(edit.waitForExistence(timeout: 8), "Edit Widget; \(springboardTree())")
        edit.tap()
        Thread.sleep(forTimeInterval: 2)
        snap("options")
        let look = springboard.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", "On paper")).firstMatch
        XCTAssertTrue(look.waitForExistence(timeout: 8), "the paper choice; \(springboardTree())")
        look.tap()
        let none = springboard.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", "On my wallpaper")).firstMatch
        XCTAssertTrue(none.waitForExistence(timeout: 8), "On my wallpaper; \(springboardTree())")
        none.tap()
        Thread.sleep(forTimeInterval: 1.5)
        snap("chosen")
        XCUIDevice.shared.press(.home)
        Thread.sleep(forTimeInterval: 5)
        snap("placed")
    }

    /// Apple's Shortcuts: ilov3u's own actions, the wallpaper one run once.
    func testWallpaperShortcut() throws {
        let shortcuts = XCUIApplication(bundleIdentifier: "com.apple.shortcuts")
        shortcuts.launch()
        Thread.sleep(forTimeInterval: 4)
        for label in ["Continue", "Not Now"] where shortcuts.buttons[label].exists {
            shortcuts.buttons[label].tap()
            Thread.sleep(forTimeInterval: 1.5)
        }
        snap("opened")
        let search = shortcuts.searchFields.firstMatch
        if !search.exists { shortcuts.swipeDown() }
        XCTAssertTrue(search.waitForExistence(timeout: 8), "search; \(String(shortcuts.debugDescription.prefix(3000)))")
        search.tap()
        search.typeText("wallpaper")
        Thread.sleep(forTimeInterval: 3)
        snap("found")
        let action = shortcuts.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] %@", "drawing on my wallpaper")).firstMatch
        XCTAssertTrue(action.waitForExistence(timeout: 10), "our action; \(String(shortcuts.debugDescription.prefix(3000)))")
        action.tap()
        Thread.sleep(forTimeInterval: 6)
        snap("ran")
        // Apple's own "Set Wallpaper Photo", if this phone's Shortcuts has it: a new shortcut's actions.
        for label in ["OK", "Done", "Cancel"] where shortcuts.buttons[label].exists && shortcuts.buttons[label].isHittable { shortcuts.buttons[label].tap() }
        Thread.sleep(forTimeInterval: 2)
        shortcuts.terminate()
        shortcuts.launch()
        Thread.sleep(forTimeInterval: 3)
        let add = shortcuts.buttons.matching(NSPredicate(format: "label CONTAINS[c] %@", "Create Shortcut")).firstMatch
        if add.waitForExistence(timeout: 5) { add.tap() } else { shortcuts.coordinate(withNormalizedOffset: CGVector(dx: 0.9, dy: 0.1)).tap() }
        Thread.sleep(forTimeInterval: 3)
        let actions = shortcuts.searchFields.firstMatch
        if actions.waitForExistence(timeout: 8) {
            actions.tap()
            actions.typeText("wallpaper")
            Thread.sleep(forTimeInterval: 4)
        }
        snap("actions")
    }

    /// The whole thing, tried: a new shortcut of our action, then "Set Wallpaper Photo", run once. Each
    /// stage pictured (Shortcuts' own screens differ between iOS versions).
    func testWallpaperTried() throws {
        let shortcuts = XCUIApplication(bundleIdentifier: "com.apple.shortcuts")
        func any(_ text: String) -> XCUIElement { shortcuts.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] %@", text)).firstMatch }
        shortcuts.terminate()
        shortcuts.launch()
        Thread.sleep(forTimeInterval: 3)
        let add = shortcuts.buttons.matching(NSPredicate(format: "label CONTAINS[c] %@", "Create Shortcut")).firstMatch
        if add.waitForExistence(timeout: 5) { add.tap() } else { shortcuts.coordinate(withNormalizedOffset: CGVector(dx: 0.9, dy: 0.1)).tap() }
        for (i, name) in ["Our newest drawing on my wallpaper", "Set Wallpaper Photo"].enumerated() {
            let search = shortcuts.searchFields.firstMatch
            XCTAssertTrue(search.waitForExistence(timeout: 10), "the actions' search; \(String(shortcuts.debugDescription.prefix(4000)))")
            search.tap()
            search.typeText(name)
            Thread.sleep(forTimeInterval: 3)
            snap("search-\(i)")
            shortcuts.coordinate(withNormalizedOffset: CGVector(dx: 0.4, dy: 0.25)).tap()
            Thread.sleep(forTimeInterval: 3)
            snap("added-\(i)")
        }
        let run = shortcuts.buttons.matching(NSPredicate(format: "label ==[c] %@ OR label ==[c] %@ OR label BEGINSWITH[c] %@", "play", "Run", "Run Shortcut")).firstMatch
        report("FLOW-SHORTCUT \(shortcuts.buttons.allElementsBoundByIndex.prefix(40).map(\.label).joined(separator: "|").replacingOccurrences(of: " ", with: "_"))")
        // Once with iOS's preview ("Done", "Set as Wallpaper Pair"): the photo wallpaper it can change later.
        run.tap()
        let posters = [springboard, XCUIApplication(bundleIdentifier: "com.apple.PosterBoard"), shortcuts]
        func press(_ labels: [String], within seconds: TimeInterval) -> String? {
            let deadline = Date().addingTimeInterval(seconds)
            while Date() < deadline {
                for label in labels {
                    for app in posters {
                        let button = app.buttons.matching(NSPredicate(format: "label ==[c] %@", label)).firstMatch
                        if button.exists && button.isHittable { button.tap(); report("FLOW-SHORTCUT-PRESSED \(label)"); return label }
                    }
                }
                Thread.sleep(forTimeInterval: 0.5)
            }
            return nil
        }
        Thread.sleep(forTimeInterval: 9)
        if press(["Done"], within: 10) == nil { shortcuts.coordinate(withNormalizedOffset: CGVector(dx: 0.83, dy: 0.043)).tap() }
        Thread.sleep(forTimeInterval: 2.5)
        snap("pair")
        _ = press(["Set as Wallpaper Pair"], within: 6)
        Thread.sleep(forTimeInterval: 8)
        snap("first-done")
        // Then without it: "Show Preview" off, and run again.
        shortcuts.activate()
        Thread.sleep(forTimeInterval: 2)
        shortcuts.coordinate(withNormalizedOffset: CGVector(dx: 0.88, dy: 0.36)).tap()
        Thread.sleep(forTimeInterval: 2)
        let preview = shortcuts.switches.matching(NSPredicate(format: "label CONTAINS[c] %@", "Preview")).firstMatch
        if preview.exists, preview.value as? String == "1" { preview.switches.firstMatch.exists ? preview.switches.firstMatch.tap() : preview.coordinate(withNormalizedOffset: CGVector(dx: 0.92, dy: 0.5)).tap() }
        Thread.sleep(forTimeInterval: 1)
        report("FLOW-SHORTCUT-PREVIEW \(preview.exists ? "\(preview.value ?? "?")" : "not found")")
        snap("preview-off")
        run.tap()
        for stage in 0..<3 {
            Thread.sleep(forTimeInterval: 4)
            snap("running-\(stage)")
            _ = press(["Always Allow", "Allow"], within: 1)
        }
        XCUIDevice.shared.press(.home)
        Thread.sleep(forTimeInterval: 3)
        snap("home-after")
        XCUIDevice.shared.perform(NSSelectorFromString("pressLockButton"))
        Thread.sleep(forTimeInterval: 4)
        snap("lock-after")
    }

    private func openTodayView() {
        for _ in 0..<2 {
            XCUIDevice.shared.press(.home)
            Thread.sleep(forTimeInterval: 2)
        }
        let dock = springboard.icons.matching(NSPredicate(format: "label == %@", "Safari")).firstMatch
        for _ in 0..<4 where dock.exists && dock.isHittable {
            springboard.swipeRight()
            Thread.sleep(forTimeInterval: 2)
        }
    }

    /// The Home Screen's Love note widget (the Today View), added the first time, showing FLOW_SHOWING.
    func testLoveNoteWidget() throws {
        let showing = settings["FLOW_SHOWING"] ?? "a love note"
        // Unlocked first (the Lock Screen's own widgets are icons too, so it's told by "Locked"), the app
        // behind (the script closed it), then the first page.
        let locked = springboard.descendants(matching: .any).matching(NSPredicate(format: "label == %@ OR label BEGINSWITH %@", "Locked", "Swipe up to")).firstMatch
        for _ in 0..<5 where locked.exists || app.state == .runningForeground {
            XCUIDevice.shared.press(.home)
            Thread.sleep(forTimeInterval: 2.5)
        }
        XCTAssertFalse(locked.exists, "unlocked; \(springboardTree())")
        XCUIDevice.shared.press(.home)
        Thread.sleep(forTimeInterval: 2)
        // The Today View, left of the first page (no dock there). Never the icon grid: adding a widget
        // there crashes this Simulator's SpringBoard.
        let tile = springboard.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", showing)).firstMatch
        let dock = springboard.icons.matching(NSPredicate(format: "label == %@", "Safari")).firstMatch
        for _ in 0..<4 where !tile.exists && dock.exists && dock.isHittable {
            springboard.swipeRight()
            Thread.sleep(forTimeInterval: 2)
        }
        if !tile.waitForExistence(timeout: 4) {
            XCTAssertFalse(dock.exists && dock.isHittable, "the Today View in front; \(springboardTree())")
            try placeWidget("Love note")
        }
        XCTAssertTrue(tile.waitForExistence(timeout: 60), "“\(showing)” on the widget; \(springboardTree())")
        Thread.sleep(forTimeInterval: 2.5)
        report("FLOW-WIDGET-SHOWS \(tile.label.replacingOccurrences(of: " ", with: "_").prefix(80))")
    }

    /// The phone locked: the love note's notification on the Lock Screen (the Debug app's preview of
    /// what the extension builds, CorePlugin.previewLoveNotePush).
    func testLockedNote() throws {
        XCUIDevice.shared.perform(NSSelectorFromString("pressLockButton"))
        let note = springboard.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", settings["FLOW_SHOWING"] ?? "love note")).firstMatch
        XCTAssertTrue(note.waitForExistence(timeout: 40), "the notification on the Lock Screen; \(springboardTree())")
        Thread.sleep(forTimeInterval: 2)
        snap("banner")
        report("FLOW-LOCKED-NOTE \(note.label.replacingOccurrences(of: " ", with: "_").prefix(120))")
        // FLOW_TAP: a button there, such as iOS's "Allow" under the first Live Activity (request 542).
        guard let tap = settings["FLOW_TAP"] else { return }
        springboard.buttons.matching(NSPredicate(format: "label == %@", tap)).firstMatch.tap()
        Thread.sleep(forTimeInterval: 5)
        snap("tapped")
    }

    /// On the Lock Screen: Customize → the Lock Screen → its widgets → ilov3u's Love note (rectangular).
    /// Each stage pictured and its labels reported (the editor's tree differs between iOS versions).
    func testLockScreenWidget() throws {
        func labels(_ stage: String) {
            let texts = (try? springboard.snapshot()).map(snapshotTexts) ?? []
            report("FLOW-LOCK-TREE-\(stage) \(texts.prefix(60).joined(separator: "|").replacingOccurrences(of: "\n", with: " ").prefix(900))")
            snap(stage)
        }
        func any(_ format: String, _ text: String) -> XCUIElementQuery {
            springboard.descendants(matching: .any).matching(NSPredicate(format: format, text))
        }
        func hittable(_ query: XCUIElementQuery) -> XCUIElement? {
            query.allElementsBoundByIndex.last { $0.exists && $0.isHittable }
        }
        // Whatever happens, the editor is left (Cancel) and the phone unlocked to its Home Screen.
        addTeardownBlock { [springboard] in
            for _ in 0..<3 {
                for label in ["close", "Cancel"] {
                    let button = springboard.buttons.matching(NSPredicate(format: "label ==[c] %@", label)).firstMatch
                    if button.exists && button.isHittable { button.tap(); Thread.sleep(forTimeInterval: 1.5) }
                }
                let grabber = springboard.descendants(matching: .any).matching(NSPredicate(format: "label ==[c] %@", "Sheet Grabber")).firstMatch
                if grabber.exists && grabber.isHittable {
                    grabber.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).press(forDuration: 0.1, thenDragTo: springboard.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.99)))
                    Thread.sleep(forTimeInterval: 1.5)
                }
            }
            // Locked and woken (out of any editor), then unlocked to the Home Screen.
            for _ in 0..<2 {
                XCUIDevice.shared.perform(NSSelectorFromString("pressLockButton"))
                Thread.sleep(forTimeInterval: 1.5)
            }
            for _ in 0..<2 {
                XCUIDevice.shared.press(.home)
                Thread.sleep(forTimeInterval: 2)
            }
        }
        XCUIDevice.shared.perform(NSSelectorFromString("pressLockButton"))
        Thread.sleep(forTimeInterval: 1.5)
        XCUIDevice.shared.perform(NSSelectorFromString("pressLockButton"))
        Thread.sleep(forTimeInterval: 2.5)
        // Already there (the Lock Screen keeps its widgets when the app is installed again).
        if springboard.descendants(matching: .any).matching(NSPredicate(format: "label ==[c] %@ AND value ==[c] %@", "ilov3u", "Widget")).firstMatch.exists {
            labels("0-already")
            report("FLOW-LOCK-WIDGET already placed")
            return
        }
        springboard.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.4)).press(forDuration: 2.2)
        let customize = springboard.buttons.matching(NSPredicate(format: "label ==[c] %@", "Customize")).firstMatch
        XCTAssertTrue(customize.waitForExistence(timeout: 10), "Customize; \(springboardTree())")
        customize.tap()
        Thread.sleep(forTimeInterval: 2.5)
        labels("1-customize")
        if let face = hittable(any("label CONTAINS[c] %@", "Lock Screen")) { face.tap() } else { springboard.coordinate(withNormalizedOffset: CGVector(dx: 0.28, dy: 0.5)).tap() }
        Thread.sleep(forTimeInterval: 2.5)
        labels("2-editor")
        // iOS 26's editor: the widgets' box sits low on the page ("ADD WIDGETS"), tapped where it sits.
        springboard.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.787)).tap()
        Thread.sleep(forTimeInterval: 2.5)
        labels("3-gallery")
        let ours = any("label ==[c] %@", "ilov3u")
        for _ in 0..<6 where hittable(ours) == nil {
            springboard.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.85)).press(forDuration: 0.05, thenDragTo: springboard.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)))
            Thread.sleep(forTimeInterval: 0.8)
        }
        let entry = try XCTUnwrap(hittable(ours), "ilov3u in the Lock Screen gallery; \(springboardTree())")
        entry.tap()
        Thread.sleep(forTimeInterval: 2.5)
        labels("4-ours")
        // The app's widgets, a page each across the sheet ("page 1 of 5"): to Love note's rectangular one.
        let rectangle = springboard.descendants(matching: .any).matching(NSPredicate(format: "label ==[c] %@ AND value ==[c] %@", "ilov3u, Love note", "Widget, Rectangular"))
        for _ in 0..<8 where hittable(rectangle) == nil {
            // From the sheet's edge (the next page's peek): a drag that starts on a preview adds it.
            springboard.coordinate(withNormalizedOffset: CGVector(dx: 0.98, dy: 0.72)).press(forDuration: 0.05, thenDragTo: springboard.coordinate(withNormalizedOffset: CGVector(dx: 0.3, dy: 0.72)))
            Thread.sleep(forTimeInterval: 1.2)
        }
        labels("4-love-note")
        let note = try XCTUnwrap(hittable(rectangle) ?? hittable(any("label ==[c] %@", "ilov3u, Love note")), "the Love note widget offered; \(springboardTree())")
        note.tap()
        Thread.sleep(forTimeInterval: 2.5)
        labels("5-added")
        // The widget's page closed, the apps' sheet swiped away, then Done.
        if let close = hittable(springboard.buttons.matching(NSPredicate(format: "label ==[c] %@", "close"))) { close.tap(); Thread.sleep(forTimeInterval: 1.5) }
        let grabber = any("label ==[c] %@", "Sheet Grabber").firstMatch
        if grabber.exists {
            grabber.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).press(forDuration: 0.1, thenDragTo: springboard.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.99)))
            Thread.sleep(forTimeInterval: 1.5)
        }
        labels("6-sheet-gone")
        if let done = hittable(springboard.buttons.matching(NSPredicate(format: "label ==[c] %@", "Done"))) { done.tap(); Thread.sleep(forTimeInterval: 2.5) }
        labels("6-done")
        if springboard.buttons.matching(NSPredicate(format: "label ==[c] %@", "Customize")).firstMatch.exists {
            springboard.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.45)).tap()
            Thread.sleep(forTimeInterval: 2)
        }
        XCUIDevice.shared.perform(NSSelectorFromString("pressLockButton"))
        Thread.sleep(forTimeInterval: 1.5)
        XCUIDevice.shared.perform(NSSelectorFromString("pressLockButton"))
        Thread.sleep(forTimeInterval: 3)
        labels("7-locked")
        let placed = springboard.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] %@ OR label CONTAINS[c] %@", "love note", "draw a love note")).firstMatch
        report("FLOW-LOCK-WIDGET \(placed.exists ? "placed" : "not seen")")
    }

    /// On the other phone: its widget shows what came, opened by its notification extension
    /// through the core ("😘 from <partner>").
    func testWidgetShowsSignal() throws {
        let partner = try XCTUnwrap(settings["FLOW_PARTNER"], "FLOW_PARTNER")
        try homeScreenWidget()
        let shown = springboard.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", "from \(partner)")).firstMatch
        XCTAssertTrue(shown.waitForExistence(timeout: 60), "“from \(partner)” on the widget; \(springboardTree())")
        report("FLOW-WIDGET-SHOWS \(shown.label.replacingOccurrences(of: " ", with: "_"))")
    }

    /// The medium "Thinking of you" widget in the Today View (left of the first Home Screen page),
    /// added through the widget gallery the first time.
    private func homeScreenWidget() throws {
        XCUIDevice.shared.press(.home)
        Thread.sleep(forTimeInterval: 1.5)
        XCUIDevice.shared.press(.home)
        Thread.sleep(forTimeInterval: 1.5)
        // The Today View, left of the first page: its widgets aren't on the icon grid (adding one
        // there crashes this Simulator's SpringBoard in its grid ripple animation).
        springboard.swipeRight()
        Thread.sleep(forTimeInterval: 1.5)
        let tiles = springboard.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Send "))
        if tiles.firstMatch.waitForExistence(timeout: 3) { return }
        try placeWidget()
        if tiles.firstMatch.waitForExistence(timeout: 45) { return }
        // Now and then the widget host takes a new widget without its configuration ("Intent
        // configuration is required") and doesn't ask again for an hour: it stays a placeholder.
        // Removed and added once more, it draws.
        let ours = springboard.icons.matching(NSPredicate(format: "value == %@ AND (label CONTAINS[c] %@ OR identifier CONTAINS[c] %@ OR label CONTAINS[c] %@)", "Widget", "ilov3u", "ilov3u", "Thinking")).firstMatch
        if ours.exists {
            ours.press(forDuration: 1.5)
        } else {
            springboard.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.8)).press(forDuration: 1.5)
        }
        let remove = springboard.buttons.matching(NSPredicate(format: "label == %@", "Remove Widget")).firstMatch
        XCTAssertTrue(remove.waitForExistence(timeout: 5), "Remove Widget; \(springboardTree())")
        remove.tap()
        let confirm = springboard.alerts.buttons["Remove"]
        if confirm.waitForExistence(timeout: 5) { confirm.tap() }
        Thread.sleep(forTimeInterval: 2)
        try placeWidget()
        XCTAssertTrue(tiles.firstMatch.waitForExistence(timeout: 60), "the widget in the Today View; \(springboardTree())")
    }

    /// The gallery's medium `title` widget ("Thinking of you" unless told), added to the Today View
    /// in front.
    private func placeWidget(_ title: String = "Thinking of you", pages: Int = 1) throws {
        // Edit mode: a long press on an empty spot, then Edit → Add Widget.
        springboard.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.85)).press(forDuration: 2.5)
        let menu = springboard.buttons.matching(NSPredicate(format: "label == %@", "Edit Home Screen")).firstMatch
        if menu.waitForExistence(timeout: 3) { menu.tap() }
        let edit = springboard.buttons["Edit"]
        if edit.waitForExistence(timeout: 5) { edit.tap() }
        let add = springboard.buttons.matching(NSPredicate(format: "label == %@ OR label == %@", "Add Widget", "Add Widgets")).firstMatch
        XCTAssertTrue(add.waitForExistence(timeout: 10), "Add Widget; \(springboardTree())")
        add.tap()
        let search = springboard.searchFields.firstMatch
        XCTAssertTrue(search.waitForExistence(timeout: 10), "the widget search; \(springboardTree())")
        search.tap()
        search.typeText("ilov3u")
        let result = springboard.descendants(matching: .any).matching(NSPredicate(format: "label ==[c] %@", "ilov3u")).element(boundBy: 1)
        let any = springboard.descendants(matching: .any).matching(NSPredicate(format: "label ==[c] %@", "ilov3u")).firstMatch
        XCTAssertTrue(any.waitForExistence(timeout: 10), "ilov3u in the gallery; \(springboardTree())")
        (result.exists && result.isHittable ? result : any).tap()
        // The app's widgets, a page each (by size): to `title`, then its medium size.
        let heading = springboard.staticTexts[title]
        for _ in 0..<12 where !(heading.exists && heading.isHittable) {
            springboard.swipeLeft()
            Thread.sleep(forTimeInterval: 0.8)
        }
        XCTAssertTrue(heading.exists, "\(title) in the gallery; \(springboardTree())")
        for _ in 0..<pages {
            springboard.swipeLeft()
            Thread.sleep(forTimeInterval: 0.8)
        }
        // The gallery's own Add Widget, at the bottom of the sheet (two elements carry that label,
        // and neither reports itself hittable): tapped where it sits.
        _ = springboard.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", "Add Widget")).firstMatch.waitForExistence(timeout: 5)
        springboard.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.905)).tap()
        Thread.sleep(forTimeInterval: 3)
        let done = springboard.buttons["Done"]
        if done.waitForExistence(timeout: 5) { done.tap() }
    }

    // MARK: phase 4b: a photo, sealed on the phone; the Next meeting widget

    /// On the sending phone, in the chat: a photo from the library (the script put one there), sealed
    /// on the phone and sent; it shows in the chat once it opens.
    func testSendPhoto() throws {
        ready(showing: "Message")
        try pickPhoto()
        tap("Send", timeout: 30)
        let sent = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label == %@", "a photo")).firstMatch
        XCTAssertTrue(sent.waitForExistence(timeout: 90), "the photo in the chat; showing: \(onScreen())")
        report("FLOW-PHOTO-SENT yes")
    }

    /// The chat's photo button (or `opening`, words on screen that open a photo input: the shrine's
    /// "choose our photo"), then the library's newest photo (the one the script added) in the
    /// system picker, into the composer's tray (or the input).
    private func pickPhoto(opening: String? = nil, kind: String = "Photo") throws {
        if let opening {
            tapControl(opening)
        } else {
            tap("Add photos or videos")
        }
        // WebKit's menu for a file input, then the system photo picker (out of process; its photos
        // are in the app's tree).
        let library = app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", "Photo Library")).firstMatch
        XCTAssertTrue(library.waitForExistence(timeout: 15), "Photo Library; \(String(app.debugDescription.prefix(5000)))")
        library.tap()
        let photo = app.descendants(matching: .any).matching(NSPredicate(format: "elementType == %d AND label BEGINSWITH %@", XCUIElement.ElementType.image.rawValue, kind)).firstMatch
        XCTAssertTrue(photo.waitForExistence(timeout: 30), "a photo in the picker; \(String(app.debugDescription.prefix(5000)))")
        report("FLOW-PICKER \(app.images.allElementsBoundByIndex.prefix(8).map(\.label).joined(separator: "|").replacingOccurrences(of: " ", with: "_"))")
        // The picker's cells say they aren't hittable; tapped where they sit. The library's newest
        // photo (the one the script added) comes first.
        photo.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        Thread.sleep(forTimeInterval: 1)
        confirmPicker()
        Thread.sleep(forTimeInterval: 3)
    }

    /// The picker's own confirm. After a single pick iOS 26 shows the photo on a review screen whose
    /// Done is "…ReviewScreenDone"; the page underneath can have a "Done" of its own (the shrine's
    /// editor), which a search by label alone finds first (lists/116 run 7). Then "Add", "Done" or
    /// "Choose" (several at once), then where the check sits.
    private func confirmPicker() {
        let review = app.buttons.matching(NSPredicate(format: "identifier ENDSWITH %@", "ReviewScreenDone")).firstMatch
        if review.waitForExistence(timeout: 5) {
            review.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
            return
        }
        let confirm = app.buttons.matching(NSPredicate(format: "label == %@ OR label == %@ OR label == %@", "Add", "Done", "Choose")).firstMatch
        if confirm.waitForExistence(timeout: 5) && confirm.isHittable {
            confirm.tap()
        } else {
            app.coordinate(withNormalizedOffset: CGVector(dx: 0.905, dy: 0.126)).tap()
        }
    }

    /// When the picker says a cell's photo was taken: "Photo, December 14, 11:38 AM" (this year), or
    /// "Photo, March 30, 2018, 2:14 PM".
    private func takenAt(_ label: String) -> Date? {
        guard let comma = label.firstIndex(of: ",") else { return nil }
        let text = label[label.index(after: comma)...].trimmingCharacters(in: .whitespaces)
            .replacingOccurrences(of: "\u{202F}", with: " ").replacingOccurrences(of: "\u{00A0}", with: " ")
        let format = DateFormatter()
        format.locale = Locale(identifier: "en_US_POSIX")
        format.dateFormat = "MMMM d, yyyy, h:mm a"
        if let date = format.date(from: text) { return date }
        format.dateFormat = "yyyy MMMM d, h:mm a"
        return format.date(from: "\(Calendar.current.component(.year, from: Date())) \(text)")
    }

    /// Phase 6a: a report about the partner's photo, from the report screen (/world/me/report): the
    /// reason, the photo, send. The phone opens the photo's files, seals them again for the report and
    /// uploads them, then seals the report to the moderation key.
    func testReportPhoto() throws {
        ready(showing: "Harassment")
        tapControl("Harassment")
        tapControl("a photo or video")
        tap("send the report", timeout: 30)
        element(startingWith: "Sent. Only the person", timeout: 180)
        report("FLOW-REPORTED yes")
    }

    /// Phase 6d (QC6 F3): in the chat, the partner's sticker whose `builtin` names an address rather
    /// than one of the app's own: an empty box ("a sticker that can’t be shown"), never a picture.
    func testSeesMissingSticker() throws {
        ready(showing: "Message")
        let box = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label == %@", "a sticker that can’t be shown")).firstMatch
        XCTAssertTrue(box.waitForExistence(timeout: 120), "the empty box; showing: \(onScreen())")
        reveal(box)
        report("FLOW-STICKER-MISSING yes")
    }

    /// Phase 6d: a planned push's line (FLOW_TEXT), handed over by the script while the app wasn't
    /// running: on the Home Screen as a banner, or in Notification Center once the banner has gone.
    func testSeesNotification() throws {
        let text = try XCTUnwrap(settings["FLOW_TEXT"], "FLOW_TEXT")
        XCUIDevice.shared.press(.home)
        Thread.sleep(forTimeInterval: 1.5)
        let line = springboard.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", text)).firstMatch
        if !line.waitForExistence(timeout: 5) {
            // Notification Center, pulled down from the top left.
            let top = springboard.coordinate(withNormalizedOffset: CGVector(dx: 0.25, dy: 0.005))
            top.press(forDuration: 0.1, thenDragTo: springboard.coordinate(withNormalizedOffset: CGVector(dx: 0.25, dy: 0.7)))
        }
        XCTAssertTrue(line.waitForExistence(timeout: 30), "“\(text)” in a notification; \(springboardTree())")
        // The screen as it shows the notification, to FLOW_SHOT (the step's own screenshot comes after).
        if let shot = settings["FLOW_SHOT"] {
            FileManager.default.createFile(atPath: shot, contents: XCUIScreen.main.screenshot().pngRepresentation)
        }
        report("FLOW-PUSH-LINE-SHOWN yes")
        XCUIDevice.shared.press(.home)
    }

    /// On the other phone, in the chat: the photo opens (downloaded sealed, opened on the phone).
    func testSeesPhoto() throws {
        ready(showing: "Message")
        let photo = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label == %@", "a photo")).firstMatch
        XCTAssertTrue(photo.waitForExistence(timeout: 120), "the photo, opened; showing: \(onScreen())")
        report("FLOW-PHOTO-OPENED yes")
    }

    /// On one phone's widgets screen: the next meeting set (tomorrow evening, the sheet's start), sealed
    /// on the phone like a note.
    func testSetMeeting() throws {
        ready(showing: "home screen widgets")
        tap("next meeting")
        tap("Save", timeout: 20)
        waitForRow("next meeting", showing: "in 1 day", timeout: 60)
        report("FLOW-MEETING-SET yes")
    }

    /// On the other phone's widgets screen: the meeting arrived (its core synced), and the widgets
    /// are told to reload.
    func testSeesMeeting() throws {
        ready(showing: "home screen widgets")
        waitForRow("next meeting", showing: "in 1 day", timeout: 120)
        tap("refresh the widgets on my phone")
        Thread.sleep(forTimeInterval: 2)
        report("FLOW-MEETING-SEEN yes")
    }

    /// A row whose words start with `label` and include `detail`.
    private func waitForRow(_ label: String, showing detail: String, timeout: TimeInterval) {
        let row = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@ AND label CONTAINS %@", label, detail)).firstMatch
        XCTAssertTrue(row.waitForExistence(timeout: timeout), "“\(label) … \(detail)” on screen; showing: \(onScreen())")
    }

    /// The Next meeting widget in a phone's Today View before the meeting is set.
    func testAddConWidget() throws {
        let ticket = try conWidget()
        report("FLOW-CON-ADDED \(ticket.label.prefix(60).replacingOccurrences(of: " ", with: "_"))")
    }

    /// The Next meeting widget shows the meeting: its ticket, from the core's store on this phone.
    func testConWidgetShowsMeeting() throws {
        _ = try conWidget()
        let shown = springboard.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", "seeing each other")).firstMatch
        XCTAssertTrue(shown.waitForExistence(timeout: 90), "the meeting on the widget; \(springboardTree())")
        report("FLOW-CON-SHOWS \(shown.label.prefix(80).replacingOccurrences(of: " ", with: "_"))")
    }

    /// The medium Next meeting widget in the Today View, added through the gallery the first time.
    private func conWidget() throws -> XCUIElement {
        XCUIDevice.shared.press(.home)
        Thread.sleep(forTimeInterval: 1.5)
        XCUIDevice.shared.press(.home)
        Thread.sleep(forTimeInterval: 1.5)
        springboard.swipeRight()
        Thread.sleep(forTimeInterval: 1.5)
        let ticket = springboard.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", "Next meeting")).firstMatch
        if ticket.waitForExistence(timeout: 3) { return ticket }
        try placeWidget("Next meeting")
        XCTAssertTrue(ticket.waitForExistence(timeout: 60), "the Next meeting widget in the Today View; \(springboardTree())")
        return ticket
    }

    // MARK: phase 4a: a dated letter, its reaction, and the jar both ways

    /// On the writing phone: a letter sealed until tomorrow, the date picked in iOS's own date picker
    /// for the web view's date field. (The script then makes its day come on the throwaway server.)
    func testWriteDatedLetter() throws {
        // 2l: the letter's ritual (paper, seal, words with the date, then sealed).
        var dated = settings
        dated["FLOW_DATED"] = "1"
        try sealLetter(dated)
    }

    /// On the other phone before its day: the section opens, and nothing of the letter shows (the
    /// server holds its ciphertext, and its kind and title are sealed in it).
    func testLetterHeld() throws {
        let title = try XCTUnwrap(settings["FLOW_TITLE"], "FLOW_TITLE")
        ready(showing: "notes & letters")
        Thread.sleep(forTimeInterval: 3)
        let shown = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", title)).firstMatch
        XCTAssertFalse(shown.exists, "the letter shows before its day; showing: \(onScreen())")
    }

    /// On the other phone on its day: the letter opens from its link (where the notification goes),
    /// its words show, and it's hearted.
    func testOpenLetterAndHeart() throws {
        let title = try XCTUnwrap(settings["FLOW_TITLE"], "FLOW_TITLE")
        let text = try XCTUnwrap(settings["FLOW_TEXT"], "FLOW_TEXT")
        ready(showing: title, timeout: 90)
        waitFor(String(text.prefix(24)), timeout: 30)
        tapToggle("heart this letter", timeout: 30)
        waitFor("hearted", timeout: 20)
    }

    /// Back on the writing phone: the letter shows the reader's heart.
    func testSeesReaction() throws {
        let title = try XCTUnwrap(settings["FLOW_TITLE"], "FLOW_TITLE")
        ready(showing: title, timeout: 90)
        waitFor("their reaction ♡", timeout: 120)
    }

    /// A note put in the partner's jar, then sent on at once ("skip the wait") instead of the morning.
    func testFillJar() throws {
        let text = try XCTUnwrap(settings["FLOW_TEXT"], "FLOW_TEXT")
        ready(showing: "the note jar")
        typeArea("a little note for their jar", text)
        tap("Add")
        waitFor("in the jar ♡", timeout: 30)
        tap("skip the wait")
        waitFor("it's in your partner's jar now", timeout: 30)
    }

    /// The jar's owner, from the note's notification link (the section, the jar saying hello once
    /// the phone has the note): the jar's "pull ur new note", and the note just added.
    func testPullJar() throws {
        let text = try XCTUnwrap(settings["FLOW_TEXT"], "FLOW_TEXT")
        ready(showing: "notes & letters")
        tap("pull one", timeout: 90)
        waitFor(String(text.prefix(24)), timeout: 30)
    }

    // MARK: 2l: notes & letters (the ritual, the opening, open when, the jar, stickies, tickets)

    /// A picture of the screen right now, to FLOW_SNAPS/<FLOW_SNAP>-<name>.png, for a moment the
    /// step's own picture (taken after it) can't catch: the fold, the press, the envelope opening.
    private func snap(_ name: String) {
        guard let dir = settings["FLOW_SNAPS"], let prefix = settings["FLOW_SNAP"] else { return }
        FileManager.default.createFile(atPath: "\(dir)/\(prefix)-\(name).png", contents: XCUIScreen.main.screenshot().pngRepresentation)
    }

    /// Anything in the web view whose label contains `text` (words inside a button are part of the
    /// button's label).
    private func waitForContaining(_ text: String, timeout: TimeInterval = 30) {
        let found = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", text)).firstMatch
        XCTAssertTrue(found.waitForExistence(timeout: timeout), "“…\(text)…” on screen; showing: \(onScreen())")
    }

    /// Whatever is open over the section closed (a sheet's "close", a reveal's "Close").
    /// What the step before left open over the page (a sheet, a letter, a note), folded away: a
    /// "Close" or "close" (the partner's half says it in lower case) within a few seconds, if any.
    private func closeLeftOpen() {
        let close = app.webViews.buttons.matching(NSPredicate(format: "label ==[c] %@", "close")).firstMatch
        if close.waitForExistence(timeout: 8) { closeOverlays() }
    }

    private func closeOverlays() {
        // "Done": the house sheet (EditSheet), the shrine's editor since lists/101.
        for label in ["Close", "close", "Done"] {
            let button = app.webViews.buttons.matching(NSPredicate(format: "label == %@", label)).firstMatch
            if button.exists && button.isHittable {
                button.tap()
                Thread.sleep(forTimeInterval: 0.8)
            }
        }
    }

    /// The letter's ritual from `?compose=letter` (an open-when one from `&when=`): FLOW_PAPER,
    /// FLOW_SEAL and FLOW_FONT chosen (each optional), FLOW_TITLE and FLOW_TEXT written, FLOW_DATED=1
    /// sealed until tomorrow, FLOW_FLOWER tucked in (optional); then sealed: the fold, the seal
    /// pressed, the flight, "on its way".
    func testSealLetter() throws {
        try sealLetter(settings)
    }

    private func sealLetter(_ settings: [String: String]) throws {
        let title = try XCTUnwrap(settings["FLOW_TITLE"], "FLOW_TITLE")
        let text = try XCTUnwrap(settings["FLOW_TEXT"], "FLOW_TEXT")
        ready(showing: "choose the paper", timeout: 60)
        if let paper = settings["FLOW_PAPER"] { tapControl(paper) }
        Thread.sleep(forTimeInterval: 0.8)
        snap("paper")
        tap("next")
        waitFor("choose the seal", timeout: 15)
        if let seal = settings["FLOW_SEAL"] { tapControl(seal) }
        Thread.sleep(forTimeInterval: 0.8)
        snap("seal")
        tap("next")
        waitFor("write it", timeout: 15)
        if let font = settings["FLOW_FONT"] { tapControl(font) }
        type("title", title)
        typeArea("your letter", text)
        putKeyboardAway(near: "write it")
        if settings["FLOW_DATED"] == "1" { try pickTomorrow(in: "keep it sealed until") }
        snap("write")
        tap("next")
        waitFor("add something small", timeout: 15)
        if let flower = settings["FLOW_FLOWER"] {
            tapControl("a pressed flower")
            tapControl(flower)
            waitForContaining("tucked in", timeout: 10)
        }
        Thread.sleep(forTimeInterval: 0.5)
        snap("addins")
        tap("seal it")
        Thread.sleep(forTimeInterval: 0.35)
        snap("fold")
        Thread.sleep(forTimeInterval: 0.6)
        snap("press")
        waitFor("on its way", timeout: 60)
        Thread.sleep(forTimeInterval: 0.6)
        snap("sent")
        report("FLOW-LETTER-SEALED yes")
        tap("done")
    }

    /// The ritual's four choosing steps, each pictured (for the dark preview), then closed unsealed.
    func testRitualTour() throws {
        ready(showing: "choose the paper", timeout: 60)
        if let paper = settings["FLOW_PAPER"] { tapControl(paper) }
        Thread.sleep(forTimeInterval: 0.8)
        snap("paper")
        tap("next")
        waitFor("choose the seal", timeout: 15)
        if let seal = settings["FLOW_SEAL"] { tapControl(seal) }
        Thread.sleep(forTimeInterval: 0.8)
        snap("seal")
        tap("next")
        waitFor("write it", timeout: 15)
        if let title = settings["FLOW_TITLE"] { type("title", title) }
        if let text = settings["FLOW_TEXT"] { typeArea("your letter", text) }
        putKeyboardAway(near: "write it")
        snap("write")
        tap("next")
        waitFor("add something small", timeout: 15)
        tapControl("a pressed flower")
        Thread.sleep(forTimeInterval: 0.8)
        snap("addins")
        closeOverlays()
    }

    /// On the reader's phone, the section open: the letter (FLOW_OPEN, how its envelope starts)
    /// tapped; the envelope flies up, its seal lifts and the letter unfolds, then its words
    /// (FLOW_TEXT) come in its writer's hand. FLOW_REACT=1 hearts it.
    func testOpenLetter() throws {
        let open = try XCTUnwrap(settings["FLOW_OPEN"], "FLOW_OPEN")
        let text = try XCTUnwrap(settings["FLOW_TEXT"], "FLOW_TEXT")
        ready(showing: settings["FLOW_SHOWING"] ?? "notes & letters", timeout: 90)
        snap("before")
        tapControl(open, timeout: 60)
        Thread.sleep(forTimeInterval: 0.25)
        snap("envelope")
        Thread.sleep(forTimeInterval: 0.5)
        snap("seal-lifts")
        waitFor(String(text.prefix(20)), timeout: 30)
        Thread.sleep(forTimeInterval: 3)
        snap("letter")
        if settings["FLOW_REACT"] == "1" {
            tapToggle("heart this letter", timeout: 30)
            waitFor("hearted", timeout: 20)
        }
        report("FLOW-LETTER-OPENED yes")
    }

    /// On the writer's phone: the receipt on the letter they sent ("opened today 9:02 ♡", the seal
    /// broken), on the section and on the letter itself.
    func testSeesReceipt() throws {
        let title = try XCTUnwrap(settings["FLOW_TITLE"], "FLOW_TITLE")
        ready(showing: "letters you sent", timeout: 90)
        waitForContaining("opened today", timeout: 120)
        snap("home")
        tapControl(title)
        waitFor("opened today", timeout: 30)
        Thread.sleep(forTimeInterval: 1)
        snap("receipt")
        report("FLOW-RECEIPT-SEEN yes")
        closeOverlays()
    }

    /// Right after a check-in: the open-when nudge (one of its three lines), pictured, then kept for later.
    func testSeesNudge() throws {
        allowSystemAlerts()
        let line = waitForAny("a letter for this|for right now|there’s one for this", timeout: 60)
        Thread.sleep(forTimeInterval: 1)
        snap("nudge")
        report("FLOW-NUDGE \(line?.replacingOccurrences(of: " ", with: "_") ?? "none")")
        tap("keep it for later")
    }

    /// A screen as a link opened it: FLOW_SHOWING on it; then FLOW_TAP tapped (optional), FLOW_THEN
    /// on screen after (optional, anywhere in a label), FLOW_SWIPE that many swipes up (optional), and
    /// FLOW_CLOSE=1 closes what it opened.
    func testSees() throws {
        let showing = try XCTUnwrap(settings["FLOW_SHOWING"], "FLOW_SHOWING")
        // FLOW_CLOSE_FIRST=1: whatever the step before left open (a note, a letter) folded away first.
        if settings["FLOW_CLOSE_FIRST"] == "1" { closeLeftOpen() }
        // FLOW_WAIT: seconds to wait for it (lists/116's seed lab says "seed done" after minutes).
        ready(showing: showing, timeout: Double(settings["FLOW_WAIT"] ?? "") ?? 90)
        Thread.sleep(forTimeInterval: 1.5)
        snap("shown")
        if let target = settings["FLOW_TAP"] {
            tapControl(target, timeout: 60)
            // FLOW_ALLOW=1: the tap asks iOS something (notifications, after "off it goes!"): allowed.
            if settings["FLOW_ALLOW"] == "1" { allowSystemAlerts() }
            if let then = settings["FLOW_THEN"] { waitForContaining(then, timeout: 30) }
            Thread.sleep(forTimeInterval: 2.5)
            snap("tapped")
        }
        // FLOW_SWIPE: that many swipes up afterwards (the page scrolled on).
        if let swipes = settings["FLOW_SWIPE"].flatMap({ Int($0) }), swipes > 0 {
            for _ in 0..<swipes {
                app.webViews.firstMatch.swipeUp()
                Thread.sleep(forTimeInterval: 0.6)
            }
            Thread.sleep(forTimeInterval: 1.5)
            snap("swiped")
        }
        // FLOW_SWIPE_DOWN: that many swipes down (back up a long chat), left there.
        if let swipes = settings["FLOW_SWIPE_DOWN"].flatMap({ Int($0) }), swipes > 0 {
            for _ in 0..<swipes {
                app.webViews.firstMatch.swipeDown()
                Thread.sleep(forTimeInterval: 0.6)
            }
            Thread.sleep(forTimeInterval: 1.5)
        }
        if settings["FLOW_CLOSE"] == "1" { closeOverlays() }
    }

    /// The jar's owner: the jar tapped (it shuffles), then "pull one ♡": the note pops out (FLOW_TEXT).
    func testJarShuffleAndPull() throws {
        let text = try XCTUnwrap(settings["FLOW_TEXT"], "FLOW_TEXT")
        ready(showing: "notes & letters")
        tapControl("shuffle the jar", timeout: 90)
        Thread.sleep(forTimeInterval: 0.2)
        snap("shuffle")
        Thread.sleep(forTimeInterval: 1)
        tap("pull one", timeout: 60)
        waitFor(String(text.prefix(24)), timeout: 30)
        Thread.sleep(forTimeInterval: 1.5)
        snap("drawn")
        report("FLOW-JAR-DRAWN yes")
        closeOverlays()
    }

    // MARK: #413/#417 build 12: notes & letters as the source app's (the letter's sheet, the jar), and #409's emoji

    /// Anything in the web view whose label contains `text`.
    private func containing(_ text: String) -> XCUIElement {
        app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", text)).firstMatch
    }

    /// The letter's sheet from `?compose=letter`: FLOW_TITLE and FLOW_TEXT written (a picture of the
    /// writing), "seal it ♡", and the sealed envelope among the letters this phone wrote.
    func testWriteLetter() throws {
        let title = try XCTUnwrap(settings["FLOW_TITLE"], "FLOW_TITLE")
        let text = try XCTUnwrap(settings["FLOW_TEXT"], "FLOW_TEXT")
        ready(showing: "a new letter", timeout: 60)
        type("title", title)
        typeArea("the letter", text)
        putKeyboardAway(near: "a new letter")
        Thread.sleep(forTimeInterval: 1)
        snap("writing")
        tap("seal it")
        waitFor("sealed ♡", timeout: 30)
        report("FLOW-LETTER-SEALED yes")
        let tile = app.webViews.buttons.matching(NSPredicate(format: "label CONTAINS %@", title)).firstMatch
        XCTAssertTrue(tile.waitForExistence(timeout: 30), "the sealed letter among the ones written; showing: \(onScreen())")
        reveal(tile)
        Thread.sleep(forTimeInterval: 2)
    }

    /// The reader's phone: the new letter's envelope (pictured), tapped: it opens, and its words (FLOW_TEXT) show.
    func testOpenLetterTile() throws {
        let title = try XCTUnwrap(settings["FLOW_TITLE"], "FLOW_TITLE")
        let text = try XCTUnwrap(settings["FLOW_TEXT"], "FLOW_TEXT")
        ready(showing: "the note jar", timeout: 90)
        let tile = app.webViews.buttons.matching(NSPredicate(format: "label CONTAINS %@", title)).firstMatch
        XCTAssertTrue(tile.waitForExistence(timeout: 120), "the letter on the reader's phone; showing: \(onScreen())")
        reveal(tile)
        Thread.sleep(forTimeInterval: 1.5)
        snap("envelope")
        tile.tap()
        XCTAssertTrue(containing(String(text.prefix(24))).waitForExistence(timeout: 30), "the letter's words; showing: \(onScreen())")
        Thread.sleep(forTimeInterval: 3)
        report("FLOW-LETTER-OPENED yes")
    }

    /// The jar's owner: the jar (pictured), tapped: a note comes out, FLOW_TEXT on it.
    func testDrawJar() throws {
        let text = try XCTUnwrap(settings["FLOW_TEXT"], "FLOW_TEXT")
        // The letter opened in the step before is still over the page (the mail link doesn't fold it).
        closeLeftOpen()
        ready(showing: "the note jar", timeout: 90)
        let jar = app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "the note jar:")).firstMatch
        XCTAssertTrue(jar.waitForExistence(timeout: 120), "the jar with a note in it; showing: \(onScreen())")
        reveal(jar)
        Thread.sleep(forTimeInterval: 1.5)
        snap("jar")
        jar.tap()
        XCTAssertTrue(containing(String(text.prefix(24))).waitForExistence(timeout: 30), "the drawn note; showing: \(onScreen())")
        Thread.sleep(forTimeInterval: 2.5)
        report("FLOW-JAR-DRAWN yes")
    }

    /// #409 on the first phone, in the chat: the picker's "ours" tab, "make your first one", a doodle
    /// (a heart in six strokes), named FLOW_NAME and saved; the tab with it in (the step's picture).
    func testMakeEmoji() throws {
        let name = try XCTUnwrap(settings["FLOW_NAME"], "FLOW_NAME")
        ready(showing: "Message", timeout: 90)
        tapToggle("emoji and GIFs")
        let make = app.webViews.buttons.matching(NSPredicate(format: "label CONTAINS %@", "make your first one")).firstMatch
        XCTAssertTrue(make.waitForExistence(timeout: 20), "the ours tab's first tile; showing: \(onScreen())")
        snap("empty")
        make.tap()
        tap("draw one")
        let canvas = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label == %@", "draw your emoji")).firstMatch
        XCTAssertTrue(canvas.waitForExistence(timeout: 20), "the doodle canvas; showing: \(onScreen())")
        let points: [(CGFloat, CGFloat)] = [(0.5, 0.82), (0.14, 0.42), (0.3, 0.18), (0.5, 0.34), (0.7, 0.18), (0.86, 0.42), (0.5, 0.82)]
        for i in 0..<(points.count - 1) {
            let from = canvas.coordinate(withNormalizedOffset: CGVector(dx: points[i].0, dy: points[i].1))
            let to = canvas.coordinate(withNormalizedOffset: CGVector(dx: points[i + 1].0, dy: points[i + 1].1))
            from.press(forDuration: 0.05, thenDragTo: to)
        }
        type("its name", name)
        putKeyboardAway(near: "make one")
        Thread.sleep(forTimeInterval: 0.6)
        snap("drawn")
        tap("save it")
        let tile = app.webViews.buttons.matching(NSPredicate(format: "label == %@", ":\(name):")).firstMatch
        XCTAssertTrue(tile.waitForExistence(timeout: 60), "the new emoji in the ours tab; showing: \(onScreen())")
        Thread.sleep(forTimeInterval: 2)
        report("FLOW-EMOJI-MADE yes")
    }

    /// Then: its tile tapped (`:name:` in the field), sent; the message shows it big.
    func testSendEmoji() throws {
        let name = try XCTUnwrap(settings["FLOW_NAME"], "FLOW_NAME")
        let tile = app.webViews.buttons.matching(NSPredicate(format: "label == %@", ":\(name):")).firstMatch
        XCTAssertTrue(tile.waitForExistence(timeout: 30), "the emoji's tile; showing: \(onScreen())")
        tile.tap()
        tap("Send")
        let shown = app.webViews.images.matching(NSPredicate(format: "label == %@", ":\(name):")).firstMatch
        XCTAssertTrue(shown.waitForExistence(timeout: 60), "the emoji in the sent message; showing: \(onScreen())")
        Thread.sleep(forTimeInterval: 2)
        report("FLOW-EMOJI-SENT yes")
    }

    /// The other phone: the message with the emoji (its picture, not `:name:`), held, and the same
    /// emoji picked from the menu's row of theirs: the reaction under the message.
    func testReactWithEmoji() throws {
        let name = try XCTUnwrap(settings["FLOW_NAME"], "FLOW_NAME")
        ready(showing: "Message", timeout: 90)
        let shown = app.webViews.images.matching(NSPredicate(format: "label == %@", ":\(name):")).firstMatch
        XCTAssertTrue(shown.waitForExistence(timeout: 120), "the emoji in the partner's message; showing: \(onScreen())")
        Thread.sleep(forTimeInterval: 1)
        snap("seen")
        shown.press(forDuration: 1.0)
        // In the menu's "React" group (not the message's own picture); aria-pressed makes each
        // reaction a switch to WebKit, so any element type.
        let row = app.webViews.otherElements.matching(NSPredicate(format: "label == %@", "React")).firstMatch
        XCTAssertTrue(row.waitForExistence(timeout: 20), "the hold menu's reactions; showing: \(onScreen())")
        let mine = row.descendants(matching: .any).matching(NSPredicate(format: "label == %@", ":\(name):")).firstMatch
        XCTAssertTrue(mine.waitForExistence(timeout: 20), "the emoji in the hold menu's row; showing: \(onScreen())")
        mine.tap()
        XCTAssertTrue(containing("reactions: :\(name):").waitForExistence(timeout: 30), "the reaction under the message; showing: \(onScreen())")
        Thread.sleep(forTimeInterval: 2)
        report("FLOW-EMOJI-REACTED yes")
    }

    /// A sticky note now (`?compose=note`) or a ticket for later (`?compose=ticket`, its time left
    /// as offered): FLOW_COLOUR its paper (optional), FLOW_TITLE and FLOW_TEXT; then stuck on the
    /// partner's board, or scheduled.
    func testWriteNote() throws {
        let title = try XCTUnwrap(settings["FLOW_TITLE"], "FLOW_TITLE")
        let text = try XCTUnwrap(settings["FLOW_TEXT"], "FLOW_TEXT")
        let ticket = settings["FLOW_TICKET"] == "1"
        ready(showing: ticket ? "a ticket for later" : "a little note", timeout: 60)
        if let colour = settings["FLOW_COLOUR"] { tapControl(colour, exactly: true) }
        type("title", title)
        typeArea("the note", text)
        putKeyboardAway(near: ticket ? "a ticket for later" : "a little note")
        Thread.sleep(forTimeInterval: 0.6)
        snap("writing")
        tap(ticket ? "schedule it" : "stick it on their board")
        waitFor(ticket ? "a ticket for" : "stuck on", timeout: 30)
        report(ticket ? "FLOW-TICKET-SCHEDULED yes" : "FLOW-STICKY-SENT yes")
    }

    // MARK: phase 4c: the app switcher's cover

    /// A switch on the "you" screen (FLOW_SWITCH: its label) turned on, and saved.
    func testSwitchOn() throws {
        let label = try XCTUnwrap(settings["FLOW_SWITCH"], "FLOW_SWITCH")
        ready(showing: "privacy on this phone")
        let types = [XCUIElement.ElementType.switch, .toggle, .checkBox].map(\.rawValue)
        let control = app.webViews.descendants(matching: .any)
            .matching(NSPredicate(format: "label BEGINSWITH %@ AND elementType IN %@", label, types)).firstMatch
        XCTAssertTrue(control.waitForExistence(timeout: 30), "the “\(label)” switch; showing: \(onScreen())")
        for _ in 0..<6 where !control.isHittable {
            app.webViews.firstMatch.swipeUp()
            Thread.sleep(forTimeInterval: 0.6)
        }
        control.tap()
        waitFor("Saved.", timeout: 30)
    }

    /// The app closed as a person closes it: up from the bottom edge into the app switcher, then its
    /// card swiped away while it still runs (iOS then tells it so).
    func testCloseApp() throws {
        if !app.wait(for: .runningForeground, timeout: 15) { app.activate() }
        XCTAssertTrue(app.wait(for: .runningForeground, timeout: 60), "ready: the app in front")
        Thread.sleep(forTimeInterval: 2)
        let screen = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        func at(_ x: Double, _ y: Double) -> XCUICoordinate { screen.coordinate(withNormalizedOffset: CGVector(dx: x, dy: y)) }
        at(0.5, 0.998).press(forDuration: 0.05, thenDragTo: at(0.5, 0.55), withVelocity: 500, thenHoldForDuration: 1.2)
        Thread.sleep(forTimeInterval: 1)
        // Its card: by name where iOS gives one, else where it sits.
        let named = screen.descendants(matching: .any).matching(NSPredicate(format: "identifier CONTAINS[c] %@ OR label == %@", "love.ilov3u.app", "ilov3u")).allElementsBoundByIndex.filter { $0.frame.height > 300 }
        if let card = named.first { card.swipeUp(velocity: .fast) } else { at(0.5, 0.6).press(forDuration: 0, thenDragTo: at(0.5, 0.05), withVelocity: .fast, thenHoldForDuration: 0) }
        if !app.wait(for: .notRunning, timeout: 5) { print("FLOW-SWITCHER \(String(screen.debugDescription.prefix(6000)))") }
        XCTAssertTrue(app.wait(for: .notRunning, timeout: 15), "closed; state \(app.state.rawValue)")
        report("FLOW-CLOSED yes")
    }

    /// The app on screen (FLOW_SHOWING: words it shows, or several separated by "|", any of them),
    /// then sent away with the Home button, as on the way to the app switcher: iOS takes its picture
    /// as it goes, and the script reads it. (With the app lock on, the test runner's own launch may
    /// already have locked it: its lock screen counts.)
    func testGoHome() throws {
        let showing = try XCTUnwrap(settings["FLOW_SHOWING"], "FLOW_SHOWING").split(separator: "|").map(String.init)
        allowSystemAlerts()
        if !app.wait(for: .runningForeground, timeout: 15) {
            app.activate()
            XCTAssertTrue(app.wait(for: .runningForeground, timeout: 60), "ready: the app in front")
        }
        XCTAssertTrue(app.webViews.firstMatch.waitForExistence(timeout: 120), "ready: the app's web view")
        let any = NSCompoundPredicate(orPredicateWithSubpredicates: showing.map { NSPredicate(format: "label BEGINSWITH %@", $0) })
        let found = app.webViews.descendants(matching: .any).matching(any).firstMatch
        XCTAssertTrue(found.waitForExistence(timeout: 120), "“\(showing.joined(separator: "” or “"))” on screen; showing: \(onScreen())")
        // FLOW_STAY: seconds in front first (time to sync and count the badge).
        Thread.sleep(forTimeInterval: Double(settings["FLOW_STAY"] ?? "") ?? 2)
        XCUIDevice.shared.press(.home)
        let deadline = Date().addingTimeInterval(15)
        while app.state == .runningForeground && Date() < deadline { RunLoop.current.run(until: Date().addingTimeInterval(0.3)) }
        XCTAssertNotEqual(app.state, .runningForeground, "the app still in front after Home")
        // Time for iOS to write the picture.
        Thread.sleep(forTimeInterval: 4)
    }

    /// Back with the app lock on: "ilov3u is locked" until Face ID matches (the script offers a
    /// matching face), then the screen (FLOW_SHOWING) again.
    func testUnlocks() throws {
        let showing = try XCTUnwrap(settings["FLOW_SHOWING"], "FLOW_SHOWING")
        ready(showing: showing, timeout: 90)
        let lock = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", "ilov3u is locked")).firstMatch
        let deadline = Date().addingTimeInterval(60)
        var asked = false
        while lock.exists && Date() < deadline {
            // Asked once more by hand if the first ask didn't take.
            let button = app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "unlock with Face ID")).firstMatch
            if !asked, button.exists, button.isHittable, Date() > deadline.addingTimeInterval(-50) {
                button.tap()
                asked = true
            }
            RunLoop.current.run(until: Date().addingTimeInterval(0.5))
        }
        XCTAssertFalse(lock.exists, "still locked; showing: \(onScreen())")
        waitFor(showing)
    }

    /// Tomorrow, in the date picker iOS shows for a web view's date field (a calendar; wheels on
    /// some versions), then the picker closed.
    private func pickTomorrow(in field: String) throws {
        let input = app.webViews.descendants(matching: .any)
            .matching(NSPredicate(format: "label BEGINSWITH %@ AND elementType != %d", field, XCUIElement.ElementType.staticText.rawValue)).firstMatch
        XCTAssertTrue(input.waitForExistence(timeout: 15), "the “\(field)” field; showing: \(onScreen())")
        for _ in 0..<6 where !input.isHittable {
            app.webViews.firstMatch.swipeUp()
            Thread.sleep(forTimeInterval: 0.6)
        }
        input.tap()
        let tomorrow = try XCTUnwrap(Calendar.current.date(byAdding: .day, value: 1, to: Date()))
        let format = DateFormatter()
        format.locale = Locale(identifier: "en_US")
        format.dateFormat = "MMMM d"
        let day = format.string(from: tomorrow)
        let cell = app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@ AND NOT (label BEGINSWITH %@)", day, field)).firstMatch
        if cell.waitForExistence(timeout: 10) {
            cell.tap()
        } else if app.pickerWheels.firstMatch.exists {
            // Month, day, year wheels.
            format.dateFormat = "d"
            app.pickerWheels.element(boundBy: 1).adjust(toPickerWheelValue: format.string(from: tomorrow))
        } else {
            XCTFail("no date picker for \(day); \(String(app.debugDescription.prefix(6000)))")
        }
        Thread.sleep(forTimeInterval: 1)
        let done = app.buttons.matching(NSPredicate(format: "label == %@ OR label == %@", "Done", "Close")).firstMatch
        if done.exists && done.isHittable {
            done.tap()
        } else if app.datePickers.firstMatch.exists || app.pickerWheels.firstMatch.exists {
            app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.06)).tap()
        }
        Thread.sleep(forTimeInterval: 1)
    }

    /// A button with `aria-pressed` (the reaction bar's heart): WebKit gives it to XCTest as a toggle
    /// (or a switch), not a button.
    /// The composer's picker (request 409: "ours" first), on its GIFs tab.
    private func openGifBox() {
        tapToggle("emoji and GIFs")
        let tab = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label == %@", "GIFs")).firstMatch
        if tab.waitForExistence(timeout: 10) { tab.tap() }
    }

    private func tapToggle(_ label: String, timeout: TimeInterval = 30) {
        let types = [XCUIElement.ElementType.toggle, .switch, .button].map(\.rawValue)
        let control = app.webViews.descendants(matching: .any)
            .matching(NSPredicate(format: "label BEGINSWITH %@ AND elementType IN %@", label, types)).firstMatch
        XCTAssertTrue(control.waitForExistence(timeout: timeout), "the “\(label)” toggle; showing: \(onScreen())")
        reveal(control)
        control.tap()
    }

    /// A text area (a letter, a jar note) by its label, or the only one there.
    private func typeArea(_ label: String, _ text: String) {
        let labelled = app.webViews.textViews.matching(NSPredicate(format: "label BEGINSWITH %@", label)).firstMatch
        let area = labelled.waitForExistence(timeout: 10) ? labelled : app.webViews.textViews.firstMatch
        XCTAssertTrue(area.waitForExistence(timeout: 20), "the “\(label)” text area; showing: \(onScreen())")
        area.tap()
        area.typeText(text)
    }

    // MARK: phase 5a: the chat on the core

    /// In the chat: FLOW_TEXT typed, a few seconds of "typing…" (said by the server on the space's
    /// channel), then sent; it shows in the chat.
    func testChatSend() throws {
        let text = try XCTUnwrap(settings["FLOW_TEXT"], "FLOW_TEXT")
        ready(showing: "Message")
        typeArea("Message", text)
        Thread.sleep(forTimeInterval: 4)
        tapExactly("Send")
        waitFor(text, timeout: 60)
        report("FLOW-CHAT-SENT yes")
    }

    /// #429: on the iPad (the iPhone app in its phone shape), turned once and back, then the chat's
    /// keyboard: the composer's Send stays on screen, above the keyboard, and sends.
    func testRotateKeyboard() throws {
        ready(showing: "Message")
        XCUIDevice.shared.orientation = .landscapeLeft
        Thread.sleep(forTimeInterval: 3)
        snap("landscape")
        XCUIDevice.shared.orientation = .portrait
        Thread.sleep(forTimeInterval: 3)
        let text = "typing on the ipad"
        typeArea("Message", text)
        Thread.sleep(forTimeInterval: 2)
        snap("keyboard")
        let send = app.webViews.buttons.matching(NSPredicate(format: "label == %@", "Send")).firstMatch
        XCTAssertTrue(send.waitForExistence(timeout: 10) && send.isHittable, "Send on screen with the keyboard up; showing: \(onScreen())")
        let keyboard = app.keyboards.firstMatch
        if keyboard.exists {
            XCTAssertLessThanOrEqual(send.frame.maxY, keyboard.frame.minY + 1, "Send above the keyboard (\(send.frame) / \(keyboard.frame))")
        }
        tapExactly("Send")
        waitFor(text, timeout: 60)
    }

    /// In the chat: FLOW_TEXT (a message, or a signal's line) arrives.
    func testChatSees() throws {
        let text = try XCTUnwrap(settings["FLOW_TEXT"], "FLOW_TEXT")
        ready(showing: "Message")
        waitFor(text, timeout: 120)
        report("FLOW-CHAT-SEES yes")
    }

    /// A photo to see once: picked, "view once" on, sent; the sender's chat says "view once".
    func testSendOncePhoto() throws {
        ready(showing: "Message")
        try pickPhoto()
        tapToggle("view once")
        tapExactly("Send")
        waitFor("a view-once photo, view once", timeout: 120)
        report("FLOW-ONCE-SENT yes")
    }

    /// The other phone opens it once: the viewer, closed, then "opened" in its place.
    func testOpenOncePhoto() throws {
        ready(showing: "Message")
        element(startingWith: "a view-once photo, tap to view", timeout: 120).tap()
        let close = app.webViews.buttons.matching(NSPredicate(format: "label == %@", "Close")).firstMatch
        XCTAssertTrue(close.waitForExistence(timeout: 60), "the photo, opened; showing: \(onScreen())")
        Thread.sleep(forTimeInterval: 2)
        close.tap()
        waitFor("a view-once photo, opened", timeout: 60)
        report("FLOW-ONCE-OPENED yes")
    }

    /// A signal of their own: named (FLOW_SIGNAL, a soft hum) in the signals sheet, then sent; the
    /// chat says "You sent FLOW_PARTNER FLOW_SIGNAL".
    func testNameSignal() throws {
        let name = try XCTUnwrap(settings["FLOW_SIGNAL"], "FLOW_SIGNAL")
        let partner = try XCTUnwrap(settings["FLOW_PARTNER"], "FLOW_PARTNER")
        ready(showing: "Message")
        // aria-pressed: XCTest sees the heart as a toggle.
        tapToggle("Send a signal")
        tap("Name a signal of your own")
        // The name field (labelled "its name"; the composer is a text view, so else the first field).
        let labelled = app.webViews.textFields.matching(NSPredicate(format: "label BEGINSWITH %@ OR placeholderValue == %@", "its name", "boba run")).firstMatch
        let field = labelled.waitForExistence(timeout: 10) ? labelled : app.webViews.textFields.firstMatch
        XCTAssertTrue(field.waitForExistence(timeout: 20), "the name field; showing: \(onScreen())")
        field.tap()
        field.typeText(name)
        let hum = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label == %@", "a soft hum")).firstMatch
        if hum.waitForExistence(timeout: 5) { hum.tap() }
        tap("save it ♡")
        tap(name, timeout: 60)
        waitFor("You sent \(partner) \(name)", timeout: 60)
        report("FLOW-SIGNAL-NAMED yes")
    }

    /// The other phone sends the same named signal from its own picker (the space's catalogue).
    func testSendNamedSignal() throws {
        let name = try XCTUnwrap(settings["FLOW_SIGNAL"], "FLOW_SIGNAL")
        let partner = try XCTUnwrap(settings["FLOW_PARTNER"], "FLOW_PARTNER")
        ready(showing: "Message")
        // aria-pressed: XCTest sees the heart as a toggle.
        tapToggle("Send a signal")
        tap(name, timeout: 60)
        waitFor("You sent \(partner) \(name)", timeout: 60)
        report("FLOW-SIGNAL-SENT yes")
    }

    /// The Home Screen's ilov3u icon (the app away): its badge is FLOW_BADGE ("0": none), counted on
    /// the phone. Reports what the icon says.
    func testBadge() throws {
        let want = try XCTUnwrap(settings["FLOW_BADGE"], "FLOW_BADGE")
        let icon = springboard.icons.matching(NSPredicate(format: "label == %@", "ilov3u")).firstMatch
        XCTAssertTrue(icon.waitForExistence(timeout: 30), "the ilov3u icon; \(springboardTree())")
        let matches = { (value: String) -> Bool in
            let digits = value.filter(\.isNumber)
            return want == "0" ? digits.isEmpty : digits == want
        }
        var value = ""
        let deadline = Date().addingTimeInterval(45)
        repeat {
            value = (icon.value as? String) ?? ""
            if matches(value) { break }
            Thread.sleep(forTimeInterval: 1)
        } while Date() < deadline
        report("FLOW-BADGE \(value.isEmpty ? "none" : value.replacingOccurrences(of: " ", with: "_"))")
        XCTAssertTrue(matches(value), "the badge says “\(value)”, wanted \(want)")
    }

    // MARK: lists/69, 71, 72, 74, 75: each person's shrine, made by their partner

    /// The partner's shrine (the tab opens on it), made on this phone: the portrait (the library's
    /// newest photo) in FLOW_FRAME (optional), the name FLOW_NAME, the caption FLOW_TEXT at FLOW_PLACE,
    /// and pins about them (FLOW_REASONS, FLOW_FAVOURITES, FLOW_AMAZING, FLOW_CHEER: lines split by "|").
    func testDesignShrine() throws {
        let partner = try XCTUnwrap(settings["FLOW_PARTNER"], "FLOW_PARTNER")
        let name = try XCTUnwrap(settings["FLOW_NAME"], "FLOW_NAME")
        let caption = try XCTUnwrap(settings["FLOW_TEXT"], "FLOW_TEXT")
        let place = try XCTUnwrap(settings["FLOW_PLACE"], "FLOW_PLACE")
        ready(showing: "light a candle")
        // The portrait.
        tap("Decorate \(partner)’s shrine")
        try pickPhoto(opening: "choose a photo of \(partner)")
        if let frame = settings["FLOW_FRAME"] { tapControl(frame, exactly: true) }
        snap("editor-photo")
        tap("put it up")
        let portrait = app.webViews.images.matching(NSPredicate(format: "label == %@", partner)).firstMatch
        XCTAssertTrue(portrait.waitForExistence(timeout: 120), "the portrait; showing: \(onScreen())")
        // The name in the frame.
        tap("Decorate \(partner)’s shrine")
        tapControl("name", exactly: true)
        type("what you call \(partner)", name)
        putKeyboardAway(near: "what you call")
        snap("editor-name")
        tap("save the name")
        waitFor(name, timeout: 60)
        // The caption and its place.
        tap("Decorate \(partner)’s shrine")
        tapControl("caption", exactly: true)
        typeArea("a line under \(name)’s portrait", caption)
        type("where", place)
        putKeyboardAway(near: "where")
        tap("save the caption")
        waitFor(caption, timeout: 60)
        // The pins about them.
        for (kind, key) in [("reasons i love you", "FLOW_REASONS"), ("favourites", "FLOW_FAVOURITES"), ("amazing at", "FLOW_AMAZING"), ("how to cheer them up", "FLOW_CHEER")] {
            guard let lines = settings[key] else { continue }
            tap("Pin something about \(name)")
            tapControl(kind)
            typeArea(kind, lines.replacingOccurrences(of: "|", with: "\n"))
            putKeyboardAway(near: kind)
            tap("pin it")
            waitFor("about \(name)", timeout: 60)
            Thread.sleep(forTimeInterval: 1.5)
        }
        report("FLOW-SHRINE-DESIGNED yes")
    }

    /// In the partner's shrine: a candle lit, and an offering (FLOW_OFFERING, "a flower") left.
    /// request 445 B1 + B2 (build 15): the editor as one sheet: the photo placed in its frame and a frame
    /// from the strip, the name, the caption, a pin, each section's dot, one save; then a gift hung by the
    /// frame (FLOW_GIFT) and a candle that flares when tapped.
    func testDecorateShrine15() throws {
        let partner = try XCTUnwrap(settings["FLOW_PARTNER"], "FLOW_PARTNER")
        let name = try XCTUnwrap(settings["FLOW_NAME"], "FLOW_NAME")
        let caption = try XCTUnwrap(settings["FLOW_TEXT"], "FLOW_TEXT")
        let frame = settings["FLOW_FRAME"] ?? "pearls"
        let gift = settings["FLOW_GIFT"] ?? "a moon charm"
        ready(showing: "light a candle")
        tap("Decorate \(partner)’s shrine")
        try pickPhoto(opening: "choose a photo of \(partner)")
        tapControl(frame, exactly: true)
        Thread.sleep(forTimeInterval: 1.5)
        snap("editor-photo")
        element(startingWith: "name").tap()
        Thread.sleep(forTimeInterval: 0.8)
        type("what you call \(partner)", name)
        putKeyboardAway(near: "what you call")
        Thread.sleep(forTimeInterval: 1)
        snap("editor-name")
        element(startingWith: "caption").tap()
        Thread.sleep(forTimeInterval: 0.8)
        typeArea("a line under \(name)’s portrait", caption)
        putKeyboardAway(near: "a line under")
        element(startingWith: "pins").tap()
        Thread.sleep(forTimeInterval: 0.8)
        tapControl("reasons i love you")
        typeArea("reasons i love you", settings["FLOW_REASONS"]?.replacingOccurrences(of: "|", with: "\n") ?? "your laugh")
        putKeyboardAway(near: "reasons i love you")
        tap("add to the board")
        Thread.sleep(forTimeInterval: 1)
        snap("editor-dots")
        tapControl("save", exactly: true)
        let portrait = app.webViews.images.matching(NSPredicate(format: "label == %@", name)).firstMatch
        XCTAssertTrue(portrait.waitForExistence(timeout: 120), "the portrait; showing: \(onScreen())")
        waitFor(caption, timeout: 60)
        tap("leave something")
        tapControl("by the frame", exactly: true)
        tapControl(gift)
        waitFor(gift, timeout: 60)
        tap("light a candle")
        Thread.sleep(forTimeInterval: 2.5)
        snap("shrine")
        report("FLOW-SHRINE-15 yes")
    }

    // MARK: lists/152, the new shrine (ILOV3U_FLOW_B18)

    /// One of a sideways list's choices (a frame, a backdrop, a pin's kind): slid into sight, then tapped.
    private func slideTo(_ label: String) {
        let one = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label == %@", label)).firstMatch
        XCTAssertTrue(one.waitForExistence(timeout: 20), "“\(label)”; showing: \(onScreen())")
        let screen = app.windows.firstMatch.frame
        var slid = 0
        while slid < 16 && (one.frame.midX < 24 || one.frame.midX > screen.width - 24) {
            let y = one.frame.midY / screen.height
            let left = one.frame.midX > screen.midX
            let from = app.coordinate(withNormalizedOffset: CGVector(dx: left ? 0.8 : 0.2, dy: y))
            from.press(forDuration: 0.05, thenDragTo: app.coordinate(withNormalizedOffset: CGVector(dx: left ? 0.35 : 0.65, dy: y)))
            slid += 1
            Thread.sleep(forTimeInterval: 0.6)
        }
        // (The chosen one slides to the middle; a tap that met a neighbour is followed by another.)
        for _ in 0..<4 {
            one.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
            Thread.sleep(forTimeInterval: 1.6)
            if abs(one.frame.midX - screen.midX) < 30 { break }
        }
    }

    /// One of the editor's six parts ("photo, changed" once it holds a change).
    private func openPart(_ part: String) {
        // (The keyboard lies over the parts: the field's own tick puts it away.)
        let typed = app.webViews.buttons["Done typing"]
        if typed.exists { typed.tap(); Thread.sleep(forTimeInterval: 1) }
        let tab = app.webViews.buttons.matching(NSPredicate(format: "label == %@ OR label == %@", part, "\(part), changed")).firstMatch
        XCTAssertTrue(tab.waitForExistence(timeout: 15), "the part “\(part)”; showing: \(onScreen())")
        tab.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        Thread.sleep(forTimeInterval: 1)
    }

    /// The pencil, or the editor already open.
    private func openEditor() {
        let save = app.webViews.buttons.matching(NSPredicate(format: "label == %@", "save")).firstMatch
        if !save.exists { tap("Decorate ") }
        XCTAssertTrue(save.waitForExistence(timeout: 20), "the editor; showing: \(onScreen())")
        Thread.sleep(forTimeInterval: 1)
    }

    /// FLOW_PHOTO=1: the newest photo chosen; FLOW_FRAMES ("|"-separated): each worn and pictured;
    /// FLOW_BACKDROPS the same; FLOW_OWN=1: the newest photo or video as the backdrop; FLOW_SAVE=1: saved.
    func testShrineV3Looks() throws {
        let list = { (key: String) in (self.settings[key] ?? "").split(separator: "|").map(String.init) }
        ready(showing: "light a candle")
        openEditor()
        if settings["FLOW_PHOTO"] == "1" { try pickPhoto(opening: "choose a photo") }
        if !list("FLOW_FRAMES").isEmpty { openPart("photo") }
        for frame in list("FLOW_FRAMES") {
            slideTo(frame)
            snap("frame-\(frame.replacingOccurrences(of: " ", with: "-"))")
        }
        if !list("FLOW_BACKDROPS").isEmpty || settings["FLOW_OWN"] == "1" { openPart("backdrop") }
        for backdrop in list("FLOW_BACKDROPS") {
            slideTo(backdrop)
            snap("bg-\(backdrop.replacingOccurrences(of: " ", with: "-"))")
        }
        if settings["FLOW_OWN"] == "1" {
            try pickPhoto(opening: "your own photo or video", kind: "Video")
            Thread.sleep(forTimeInterval: 4)
            snap("bg-own")
        }
        if settings["FLOW_SAVE"] == "1" {
            tapExactly("save")
            ready(showing: "light a candle", timeout: 60)
            Thread.sleep(forTimeInterval: 3)
            snap("saved")
        }
        report("FLOW-V3-LOOKS yes")
    }

    /// The name, the caption and a pin, each pictured with the keyboard up; saved.
    func testShrineV3Words() throws {
        ready(showing: "light a candle")
        openEditor()
        openPart("name")
        typeField(startingWith: "The name on the shrine", settings["FLOW_NAME"] ?? "mochi", timeout: 20)
        Thread.sleep(forTimeInterval: 1)
        snap("name-keyboard")
        app.typeText("\n")
        Thread.sleep(forTimeInterval: 1)
        snap("name")
        openPart("caption")
        typeArea("caption", settings["FLOW_TEXT"] ?? "the calmest blue in every room")
        Thread.sleep(forTimeInterval: 1)
        snap("caption-keyboard")
        openPart("pins")
        Thread.sleep(forTimeInterval: 1)
        slideTo("Pin: amazing at")
        typeArea("amazing at", "making pancakes")
        Thread.sleep(forTimeInterval: 1)
        snap("pins-keyboard")
        tapExactly("save")
        waitFor(settings["FLOW_TEXT"] ?? "the calmest blue in every room", timeout: 60)
        Thread.sleep(forTimeInterval: 2)
        snap("saved")
        report("FLOW-V3-WORDS yes")
    }

    /// A song: FLOW_TERM looked for, the first one picked, its part slid along and heard; saved.
    func testShrineV3Song() throws {
        ready(showing: "light a candle")
        openEditor()
        openPart("song")
        Thread.sleep(forTimeInterval: 1)
        snap("song-empty")
        tap("find a song")
        Thread.sleep(forTimeInterval: 1.5)
        snap("song-search")
        let field = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@ AND elementType IN %@", "a song", [XCUIElement.ElementType.textField.rawValue, XCUIElement.ElementType.searchField.rawValue])).firstMatch
        XCTAssertTrue(field.waitForExistence(timeout: 10), "the search field; showing: \(onScreen())")
        field.tap()
        field.typeText(settings["FLOW_TERM"] ?? "clair de lune")
        allowSystemAlerts()
        Thread.sleep(forTimeInterval: 5)
        snap("song-found")
        tap("Use ", timeout: 20)
        Thread.sleep(forTimeInterval: 4)
        snap("song-part")
        let strip = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label == %@", "where the song starts")).firstMatch
        XCTAssertTrue(strip.waitForExistence(timeout: 10), "the part's strip; showing: \(onScreen())")
        strip.coordinate(withNormalizedOffset: CGVector(dx: 0.7, dy: 0.5)).press(forDuration: 0.05, thenDragTo: strip.coordinate(withNormalizedOffset: CGVector(dx: 0.3, dy: 0.5)))
        Thread.sleep(forTimeInterval: 2)
        snap("song-part-moved")
        tapExactly("save")
        element(startingWith: "plays ", timeout: 60)
        report("FLOW-V3-SONG yes")
    }

    /// A thing on the ledge, by where it stands (its accessibility box reaches further than its drawing).
    private func tapThing(_ label: String) {
        let thing = app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", label)).firstMatch
        XCTAssertTrue(thing.waitForExistence(timeout: 30), "“\(label)” on the ledge; showing: \(onScreen())")
        let from = app.windows.firstMatch.coordinate(withNormalizedOffset: .zero)
        from.withOffset(CGVector(dx: thing.frame.minX + 34, dy: thing.frame.maxY - 34)).tap()
        Thread.sleep(forTimeInterval: 1)
    }

    /// FLOW_GIFT left where the ledge offers, its card read, then hung by the frame; a rose candle
    /// chosen in the picker and lit.
    func testShrineV3Gifts() throws {
        let gift = settings["FLOW_GIFT"] ?? "a rose"
        ready(showing: "light a candle")
        // (FLOW_LEFT=1: it already stands there.)
        if settings["FLOW_LEFT"] != "1" {
            tap("leave something")
            Thread.sleep(forTimeInterval: 1.5)
            snap("picker")
            tapControl(gift, exactly: true)
            Thread.sleep(forTimeInterval: 1)
            snap("picker-big")
            tap("leave this for")
            Thread.sleep(forTimeInterval: 1.5)
            snap("placing")
            tap("leave it here")
            Thread.sleep(forTimeInterval: 3)
            snap("left")
        }
        tapThing(gift)
        snap("card")
        tapExactly("move")
        Thread.sleep(forTimeInterval: 1)
        report("FLOW-V3-PLACES \(onScreen().replacingOccurrences(of: " ", with: "_"))")
        snap("moving")
        let place = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label == %@", settings["FLOW_PLACE"] ?? "by the frame, left, middle")).firstMatch
        XCTAssertTrue(place.waitForExistence(timeout: 10), "a free place by the frame; showing: \(onScreen())")
        place.tap()
        Thread.sleep(forTimeInterval: 1)
        snap("moving-frame")
        tap("put it here")
        Thread.sleep(forTimeInterval: 3)
        snap("moved")
        tap("leave something")
        Thread.sleep(forTimeInterval: 1.5)
        tapControl("a rose candle", exactly: true)
        Thread.sleep(forTimeInterval: 1)
        snap("candle-big")
        tap("light this for")
        Thread.sleep(forTimeInterval: 1.5)
        tap("light it here")
        Thread.sleep(forTimeInterval: 5)
        snap("lit")
        report("FLOW-V3-GIFTS yes")
    }

    func testShrineGestures() throws {
        let offering = settings["FLOW_OFFERING"] ?? "a flower"
        ready(showing: "light a candle")
        tap("light a candle")
        waitFor("1 lit today", timeout: 60)
        tap("leave something")
        tapControl(offering)
        let left = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label == %@ AND elementType == %d", offering, XCUIElement.ElementType.image.rawValue)).firstMatch
        XCTAssertTrue(left.waitForExistence(timeout: 60), "“\(offering)” on the ledge; showing: \(onScreen())")
        report("FLOW-SHRINE-GESTURES yes")
    }

    /// One's own shrine, made on the other phone (opened at `?whose=mine`): the name FLOW_NAME, the
    /// caption FLOW_TEXT, the portrait (opened on this phone); the candle thanked and the offering
    /// (FLOW_OFFERING) accepted with a heart; then a wish of one's own, FLOW_WISH.
    func testOwnShrineSees() throws {
        let name = try XCTUnwrap(settings["FLOW_NAME"], "FLOW_NAME")
        let caption = try XCTUnwrap(settings["FLOW_TEXT"], "FLOW_TEXT")
        let wish = try XCTUnwrap(settings["FLOW_WISH"], "FLOW_WISH")
        let offering = settings["FLOW_OFFERING"] ?? "a flower"
        ready(showing: "light one back", timeout: 180)
        waitFor(name, timeout: 120)
        waitFor(caption, timeout: 120)
        let portrait = app.webViews.images.matching(NSPredicate(format: "label == %@", name)).firstMatch
        XCTAssertTrue(portrait.waitForExistence(timeout: 120), "the portrait, opened here; showing: \(onScreen())")
        snap("own")
        tap("a lit candle. Say thank you", timeout: 120)
        waitFor("a lit candle, thanked", timeout: 60)
        tap("\(offering). Accept it", timeout: 60)
        waitFor("\(offering), accepted", timeout: 60)
        tap("add a wish")
        type("Your wish", wish)
        tapExactly("add")
        waitFor(wish, timeout: 60)
        report("FLOW-OWN-SHRINE-SEEN yes")
    }

    /// Back on the designer's phone: the candle thanked, and the partner's wish FLOW_WISH, ticked off.
    func testShrineSeesThanks() throws {
        let name = try XCTUnwrap(settings["FLOW_NAME"], "FLOW_NAME")
        let wish = try XCTUnwrap(settings["FLOW_WISH"], "FLOW_WISH")
        ready(showing: "light a candle")
        waitFor("a lit candle, thanked", timeout: 120)
        tapToggle("\(name)’s wish: \(wish)", timeout: 120)
        waitForContaining("\(wish). Untick", timeout: 60)
        report("FLOW-SHRINE-THANKS-SEEN yes")
    }

    /// In the chat: this person's own look, FLOW_THEME and FLOW_BUBBLE, picked in the look sheet
    /// (their `look` item), then the sheet closed.
    func testPickChatLook() throws {
        let theme = try XCTUnwrap(settings["FLOW_THEME"], "FLOW_THEME")
        let bubble = try XCTUnwrap(settings["FLOW_BUBBLE"], "FLOW_BUBBLE")
        ready(showing: "Message")
        // #270: the header's palette button, "chat design"
        tap("chat design")
        waitFor("make it yours", timeout: 30)
        tapControl(theme)
        Thread.sleep(forTimeInterval: 2)
        tapControl("bubbles", exactly: true)
        tapControl(bubble)
        Thread.sleep(forTimeInterval: 3)
        tapExactly("Close")
        Thread.sleep(forTimeInterval: 2)
        report("FLOW-LOOK-PICKED yes")
    }

    // MARK: phase 5c: a check-in in each person's own day, distance once both say yes, the drawer

    /// The check-in (the script opened ilov3u://open/world?quick=status): FLOW_MOOD (a colour's
    /// name, "Rose") and FLOW_FEELING ("Happy") picked and kept, a sealed `mood` item in this
    /// person's own day. Forms of address stay off (the default).
    func testCheckIn() throws {
        let colour = try XCTUnwrap(settings["FLOW_MOOD"], "FLOW_MOOD")
        let feeling = try XCTUnwrap(settings["FLOW_FEELING"], "FLOW_FEELING")
        ready(showing: "Keep today")
        tapToggle("\(colour):")
        tapToggle("\(feeling):")
        Thread.sleep(forTimeInterval: 1)
        tap("Keep today")
        let keep = app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Keep today")).firstMatch
        let deadline = Date().addingTimeInterval(30)
        while keep.exists && Date() < deadline { RunLoop.current.run(until: Date().addingTimeInterval(0.5)) }
        XCTAssertFalse(keep.exists, "kept, and the sheet closed; showing: \(onScreen())")
        report("FLOW-CHECKED-IN yes")
    }

    /// On the Me tab: the partner's check-in line, FLOW_SHOWING ("they’re happy · rose"). WebKit
    /// gives each of the line's pieces its own text ("they’re", "happy", "·", "rose"), so the words
    /// are read in order from the screen's texts.
    func testSeesPartnerCheckIn() throws {
        let showing = try XCTUnwrap(settings["FLOW_SHOWING"], "FLOW_SHOWING")
        // us-profile v2: their half on the Us tab (its label: "<name>, … feeling happy. social battery …").
        ready(showing: settings["FLOW_READY"] ?? "our little numbers")
        let half = app.webViews.buttons.matching(NSPredicate(format: "label CONTAINS %@", showing)).firstMatch
        var text = screenText() + (half.exists ? half.label : "")
        let deadline = Date().addingTimeInterval(120)
        while !text.contains(showing) && Date() < deadline {
            RunLoop.current.run(until: Date().addingTimeInterval(2))
            text = screenText() + (half.exists ? half.label : "")
        }
        XCTAssertTrue(text.contains(showing), "“\(showing)”; showing: \(onScreen())")
        report("FLOW-PARTNER-CHECKIN \(showing.replacingOccurrences(of: " ", with: "_"))")
    }

    /// On the Me tab's meet card: distance turned on ("share roughly where I am"); iOS asks for
    /// "while using the app" location once (its words reported), and the card then shows
    /// FLOW_SHOWING ("distance shows once they turn it on too", or "about ").
    func testDistanceOn() throws {
        let showing = try XCTUnwrap(settings["FLOW_SHOWING"], "FLOW_SHOWING")
        ready(showing: "until we meet")
        tapToggle("share roughly where I am")
        let alert = springboard.alerts.firstMatch
        if alert.waitForExistence(timeout: 10) {
            let words = ([alert.label] + alert.staticTexts.allElementsBoundByIndex.map(\.label)).joined(separator: " / ")
            report("FLOW-LOCATION-ASKED \(words.replacingOccurrences(of: "\n", with: " "))")
            let allow = alert.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Allow While Using")).firstMatch
            XCTAssertTrue(allow.exists, "“while using the app” is offered; buttons: \(alert.buttons.allElementsBoundByIndex.map(\.label))")
            XCTAssertFalse(alert.buttons.matching(NSPredicate(format: "label CONTAINS[c] %@", "Always")).firstMatch.exists, "never “always”")
            allow.tap()
        }
        let shown = try distanceText(startingWith: showing)
        report("FLOW-DISTANCE \(shown.replacingOccurrences(of: " ", with: "_"))")
    }

    /// The meet card shows how far apart, "about N km" (or mi), once both turned it on.
    func testDistanceSees() throws {
        ready(showing: "until we meet")
        let shown = try distanceText(startingWith: "about ")
        report("FLOW-DISTANCE \(shown.replacingOccurrences(of: " ", with: "_"))")
    }

    /// The little drawer on the Me tab: opened (FLOW_SHOWING "it’s in your sticker book") or, on a
    /// second visit the same day, already opened ("opened today").
    func testOpenDrawer() throws {
        let showing = try XCTUnwrap(settings["FLOW_SHOWING"], "FLOW_SHOWING")
        // us-profile v2 moved the little drawer to the settings screen (/world/me/settings).
        ready(showing: settings["FLOW_READY"] ?? "settings")
        let env = app.webViews.buttons.matching(NSPredicate(format: "label CONTAINS %@ OR label CONTAINS %@", "a little surprise", "opened today")).firstMatch
        XCTAssertTrue(env.waitForExistence(timeout: 60), "the drawer; showing: \(onScreen())")
        report("FLOW-DRAWER-BEFORE \(env.label.replacingOccurrences(of: " ", with: "_"))")
        reveal(env)
        env.tap()
        let found = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", showing)).firstMatch
        XCTAssertTrue(found.waitForExistence(timeout: 60), "“\(showing)”; showing: \(onScreen())")
        reveal(found)
        report("FLOW-DRAWER \(found.label.replacingOccurrences(of: " ", with: "_"))")
    }

    // MARK: phase 5d

    /// In the chat: the GIF picker opened, FLOW_GIF picked (the development fixture's, by its
    /// title), and its bubble in the chat: the sending phone fetched it and sealed it as the
    /// message's own file (the picker closes as it goes).
    func testSendGif() throws {
        let title = try XCTUnwrap(settings["FLOW_GIF"], "FLOW_GIF")
        ready(showing: "Message")
        // A toggle (aria-pressed), not a plain button.
        openGifBox()
        // lists/100 A8: the first time, the notice before anything is asked of Klipy.
        let ok = app.webViews.buttons.matching(NSPredicate(format: "label == %@", "ok, show me GIFs")).firstMatch
        if ok.waitForExistence(timeout: 10) {
            report("FLOW-GIF-NOTICE shown")
            ok.tap()
        }
        let pick = app.webViews.buttons.matching(NSPredicate(format: "label == %@", title)).firstMatch
        XCTAssertTrue(pick.waitForExistence(timeout: 60), "“\(title)” in the picker; showing: \(onScreen())")
        // Phase 6c: KLIPY's attribution, as its terms ask: its name in the search box, the line
        // saying what KLIPY sees, and the credit under the grid.
        let search = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label == %@ OR placeholderValue == %@", "Search KLIPY", "Search KLIPY")).firstMatch
        XCTAssertTrue(search.waitForExistence(timeout: 10), "the “Search KLIPY” search box; showing: \(onScreen())")
        element(startingWith: "GIFs come from KLIPY, which sees your device’s network address", timeout: 10)
        element(startingWith: "Powered by KLIPY", timeout: 10)
        report("FLOW-KLIPY-ATTRIBUTION search box, network-address line, credit")
        Thread.sleep(forTimeInterval: 1)
        pick.tap()
        let picker = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label == %@", "Search KLIPY")).firstMatch
        let deadline = Date().addingTimeInterval(20)
        while picker.exists && Date() < deadline { RunLoop.current.run(until: Date().addingTimeInterval(0.5)) }
        XCTAssertFalse(picker.exists, "the picker closed; showing: \(onScreen())")
        let sent = app.webViews.images.matching(NSPredicate(format: "label == %@", title)).firstMatch
        XCTAssertTrue(sent.waitForExistence(timeout: 90), "the GIF in the chat; showing: \(onScreen())")
        reveal(sent)
        report("FLOW-GIF-SENT \(title)")
    }

    /// In the chat: the partner's GIF, FLOW_GIF, shown from its sealed file (the chat's own catch-up
    /// brings it; no picker is open here, so the only picture by that name is the message's).
    func testSeesGif() throws {
        let title = try XCTUnwrap(settings["FLOW_GIF"], "FLOW_GIF")
        ready(showing: "Message")
        let seen = app.webViews.images.matching(NSPredicate(format: "label == %@", title)).firstMatch
        XCTAssertTrue(seen.waitForExistence(timeout: 120), "their GIF in the chat; showing: \(onScreen())")
        reveal(seen)
        XCTAssertGreaterThan(seen.frame.width, 20, "drawn, not an empty box")
        report("FLOW-GIF-SEES \(title)")
    }

    /// The meet card's switch turned off ("stop sharing"): then FLOW_SHOWING, with no reopening.
    func testDistanceOff() throws {
        let showing = try XCTUnwrap(settings["FLOW_SHOWING"], "FLOW_SHOWING")
        ready(showing: "until we meet")
        tapToggle("stop sharing")
        var text = screenText()
        let deadline = Date().addingTimeInterval(60)
        while !text.contains(showing) && Date() < deadline {
            RunLoop.current.run(until: Date().addingTimeInterval(1))
            text = screenText()
        }
        XCTAssertTrue(text.contains(showing), "“\(showing)”; showing: \(onScreen())")
        report("FLOW-DISTANCE-OFF \(showing.replacingOccurrences(of: " ", with: "_"))")
    }

    /// On the Me tab, already open: FLOW_SHOWING (or one of its "|" choices) appears without the app
    /// being reopened (the throwaway server gives no live connection: the Me tab's 4 s catch-up).
    func testMeTabUpdates() throws {
        let showing = try XCTUnwrap(settings["FLOW_SHOWING"], "FLOW_SHOWING").split(separator: "|").map(String.init)
        ready(showing: settings["FLOW_READY"] ?? "our little numbers")
        let started = Date()
        // The screen's texts in order (WebKit splits a line into pieces), or a control's label (this
        // person's own check-in is a button).
        let labelled = { showing.contains { self.app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", $0)).firstMatch.exists } }
        var seen = showing.contains(where: screenText().contains) || labelled()
        let deadline = Date().addingTimeInterval(90)
        while !seen && Date() < deadline {
            RunLoop.current.run(until: Date().addingTimeInterval(1))
            seen = showing.contains(where: screenText().contains) || labelled()
        }
        XCTAssertTrue(seen, "“\(showing.joined(separator: "” or “"))” without reopening; showing: \(onScreen())")
        report("FLOW-ME-UPDATED \(Int(Date().timeIntervalSince(started)))s")
    }

    /// The "Check in" App Shortcut, run from the Shortcuts app with its defaults (cloud, could
    /// chat): sealed by the core with the extension key, a new `mood` item each time (the key can't
    /// edit). The app is left in the background.
    func testShortcutCheckIn() throws {
        let shortcuts = XCUIApplication(bundleIdentifier: "com.apple.shortcuts")
        shortcuts.launch()
        XCTAssertTrue(shortcuts.wait(for: .runningForeground, timeout: 30), "Shortcuts in front")
        // The first launch's welcome, if it shows.
        for label in ["Continue", "Not Now", "Get Started", "OK"] {
            let button = shortcuts.buttons.matching(NSPredicate(format: "label == %@", label)).firstMatch
            if button.waitForExistence(timeout: 2) { button.tap() }
        }
        let tab = shortcuts.tabBars.buttons.matching(NSPredicate(format: "label == %@", "Shortcuts")).firstMatch
        if tab.waitForExistence(timeout: 5) { tab.tap() }
        // The app's own App Shortcuts: a folder or section named after the app, then the tile.
        let tile = shortcuts.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@ AND NOT (label CONTAINS %@)", "Check in", "Check in with")).firstMatch
        if !tile.waitForExistence(timeout: 8) {
            let folder = shortcuts.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", "ilov3u")).firstMatch
            XCTAssertTrue(folder.waitForExistence(timeout: 20), "ilov3u's App Shortcuts in Shortcuts; tree: \(String(shortcuts.debugDescription.prefix(8000)))")
            folder.tap()
        }
        XCTAssertTrue(tile.waitForExistence(timeout: 20), "the “Check in” tile; tree: \(String(shortcuts.debugDescription.prefix(8000)))")
        report("FLOW-SHORTCUT-TILE \(tile.label.replacingOccurrences(of: " ", with: "_"))")
        tile.tap()
        // The intent's answer ("Checked in ♡", or why not) shows in a snippet over Shortcuts.
        let replies = ["Checked in", "Open ilov3u once", "didn’t go through"]
        let any = NSCompoundPredicate(orPredicateWithSubpredicates: replies.map { NSPredicate(format: "label CONTAINS %@", $0) })
        let deadline = Date().addingTimeInterval(45)
        var said: String?
        var texts = Set<String>()
        while said == nil && Date() < deadline {
            for place in [shortcuts, springboard] {
                // A snapshot: the snippet's texts come and go while they're read.
                guard let root = try? place.snapshot() else { continue }
                func walk(_ node: XCUIElementSnapshot) {
                    let label = node.label
                    if !label.isEmpty { texts.insert(label) }
                    if said == nil, any.evaluate(with: ["label": label]) { said = label }
                    node.children.forEach(walk)
                }
                walk(root)
            }
            RunLoop.current.run(until: Date().addingTimeInterval(0.4))
        }
        XCTAssertEqual(said.map { $0.contains("Checked in") }, true, "“Checked in ♡”; said: \(said ?? "nothing"); texts seen: \(texts.sorted().joined(separator: " | "))")
        report("FLOW-SHORTCUT \((said ?? "").replacingOccurrences(of: " ", with: "_"))")
        // The snippet stays over whatever is in front until it's put away.
        Thread.sleep(forTimeInterval: 1)
        for place in [shortcuts, springboard] {
            let done = place.buttons.matching(NSPredicate(format: "label == %@", "Done")).firstMatch
            if done.exists { done.tap() }
        }
        Thread.sleep(forTimeInterval: 2)
        XCUIDevice.shared.press(.home)
        Thread.sleep(forTimeInterval: 2)
    }

    /// The meet card's distance words, waited for: anything starting with `text`, after at most the
    /// card's "↔" or "♡" (so "how the app talks about you" isn't "about ").
    private func distanceText(startingWith text: String, timeout: TimeInterval = 150) throws -> String {
        let pattern = "^[^\\p{L}\\p{N}]{0,3}" + NSRegularExpression.escapedPattern(for: text) + ".*"
        let found = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label MATCHES %@", pattern)).firstMatch
        XCTAssertTrue(found.waitForExistence(timeout: timeout), "“\(text)” on the meet card; showing: \(onScreen())")
        reveal(found)
        return found.label.trimmingCharacters(in: .whitespaces)
    }

    // MARK: games (phase 7a)

    /// One of `texts` (prefixes, "|"-separated) on screen: the first that shows within `timeout`.
    @discardableResult
    private func waitForAny(_ texts: String, timeout: TimeInterval = 90) -> String? {
        let wanted = texts.split(separator: "|").map(String.init)
        let deadline = Date().addingTimeInterval(timeout)
        while Date() < deadline {
            for text in wanted where app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", text)).firstMatch.exists { return text }
            RunLoop.current.run(until: Date().addingTimeInterval(0.5))
        }
        XCTFail("one of “\(texts)” on screen; showing: \(onScreen())")
        return nil
    }

    /// A two-player game's screen (the script opened ?duo=<game>): FLOW_START taps its start button
    /// first if it shows ("challenge Sam", "let’s play ♡"), then FLOW_EXPECT (prefixes, "|"-separated).
    func testDuoOpen() throws {
        ready(showing: settings["FLOW_READY"] ?? "game menu")
        if let start = settings["FLOW_START"] {
            let button = app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", start)).firstMatch
            if button.waitForExistence(timeout: 8) { tapControl(start) }
        }
        if let expect = settings["FLOW_EXPECT"], let seen = waitForAny(expect) { report("FLOW-DUO-SEES \(seen.replacingOccurrences(of: " ", with: "_"))") }
    }

    /// Four in a row: on "your turn ♡", a piece into column FLOW_COLUMN; then FLOW_EXPECT.
    func testDuoColumn() throws {
        ready(showing: "game menu")
        if let start = settings["FLOW_START"] {
            let button = app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", start)).firstMatch
            if button.waitForExistence(timeout: 8) { tapControl(start) }
        }
        waitFor("your turn", timeout: 120)
        let column = settings["FLOW_COLUMN"] ?? "1"
        tapControl("column \(column),")
        if let expect = settings["FLOW_EXPECT"], let seen = waitForAny(expect) { report("FLOW-DUO-SEES \(seen.replacingOccurrences(of: " ", with: "_"))") }
    }

    /// Doodle post, the drawer's turn: the easy word, a stroke on the paper, sent.
    func testDoodleDraw() throws {
        ready(showing: "game menu")
        if let start = settings["FLOW_START"] {
            let button = app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", start)).firstMatch
            if button.waitForExistence(timeout: 8) { tapControl(start) }
        }
        tapControl("easy", timeout: 90)
        let paper = element(startingWith: "drawing paper", timeout: 60)
        reveal(paper)
        let from = paper.coordinate(withNormalizedOffset: CGVector(dx: 0.25, dy: 0.3))
        from.press(forDuration: 0.1, thenDragTo: paper.coordinate(withNormalizedOffset: CGVector(dx: 0.75, dy: 0.7)))
        let back = paper.coordinate(withNormalizedOffset: CGVector(dx: 0.7, dy: 0.25))
        back.press(forDuration: 0.1, thenDragTo: paper.coordinate(withNormalizedOffset: CGVector(dx: 0.3, dy: 0.75)))
        tapControl("send to")
        if let expect = settings["FLOW_EXPECT"], let seen = waitForAny(expect) { report("FLOW-DUO-SEES \(seen.replacingOccurrences(of: " ", with: "_"))") }
    }

    /// Doodle post, the guesser's turn: the letters of FLOW_WORD from the tiles, in order.
    func testDoodleGuess() throws {
        ready(showing: "game menu")
        let word = (settings["FLOW_WORD"] ?? "").replacingOccurrences(of: " ", with: "")
        waitFor("letters", timeout: 120)
        for letter in word {
            let tile = app.webViews.buttons.matching(NSPredicate(format: "label == %@ AND enabled == true", String(letter))).firstMatch
            XCTAssertTrue(tile.waitForExistence(timeout: 20), "the “\(letter)” tile; showing: \(onScreen())")
            reveal(tile)
            tile.tap()
            Thread.sleep(forTimeInterval: 0.4)
        }
        if let expect = settings["FLOW_EXPECT"], let seen = waitForAny(expect) { report("FLOW-DUO-SEES \(seen.replacingOccurrences(of: " ", with: "_"))") }
    }

    /// Hush: FLOW_EXPECT first (the other one here), then the ready stone held for 2.5 s.
    func testHushReady() throws {
        ready(showing: "game menu")
        if let start = settings["FLOW_START"] {
            let button = app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", start)).firstMatch
            if button.waitForExistence(timeout: 8) { tapControl(start) }
        }
        if let expect = settings["FLOW_EXPECT"], let seen = waitForAny(expect, timeout: 120) { report("FLOW-DUO-SEES \(seen.replacingOccurrences(of: " ", with: "_"))") }
        let stone = element(startingWith: "press and hold to say", timeout: 60)
        reveal(stone)
        stone.press(forDuration: 2.5)
        // Ready: the stone says so, or (the other one already ready) the level begins at once.
        if let seen = waitForAny("you’re ready|level 1 begins|shh", timeout: 30) { report("FLOW-HUSH-READY \(seen.replacingOccurrences(of: " ", with: "_"))") }
    }

    /// Hush: the lowest card of this hand, laid down; then FLOW_EXPECT.
    func testHushPlay() throws {
        ready(showing: "game menu")
        tapControl("play your lowest card", timeout: 90)
        if let expect = settings["FLOW_EXPECT"], let seen = waitForAny(expect) { report("FLOW-DUO-SEES \(seen.replacingOccurrences(of: " ", with: "_"))") }
    }

    // MARK: made for each other and the redesigns (phase 7b)

    /// FLOW_EXPECT (prefixes, "|"-separated) on screen, reported as FLOW-DUO-SEES.
    private func expectSeen(timeout: TimeInterval = 120) {
        if let expect = settings["FLOW_EXPECT"], let seen = waitForAny(expect, timeout: timeout) { report("FLOW-DUO-SEES \(seen.replacingOccurrences(of: " ", with: "_"))") }
    }

    /// A game's how-to, the first time it opens: "let’s play".
    private func pastHowTo() {
        let go = app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "let’s play")).firstMatch
        if go.waitForExistence(timeout: 6) {
            reveal(go)
            go.tap()
            Thread.sleep(forTimeInterval: 1)
        }
    }

    /// A text field by the start of its label, typed into once it's enabled.
    /// The keyboard put away: the web view's "Done" above it if there is one, else a tap on a heading.
    private func putKeyboardAway(near heading: String) {
        let done = app.toolbars.buttons["Done"]
        if done.waitForExistence(timeout: 3) { done.tap() } else { element(startingWith: heading).tap() }
        Thread.sleep(forTimeInterval: 1)
    }

    private func typeField(startingWith label: String, _ text: String, timeout: TimeInterval = 90) {
        let field = app.webViews.textFields.matching(NSPredicate(format: "label BEGINSWITH %@", label)).firstMatch
        XCTAssertTrue(field.waitForExistence(timeout: timeout), "the “\(label)” field; showing: \(onScreen())")
        let deadline = Date().addingTimeInterval(timeout)
        while !field.isEnabled && Date() < deadline { RunLoop.current.run(until: Date().addingTimeInterval(0.5)) }
        reveal(field)
        field.tap()
        field.typeText(text)
    }

    /// The bouquet maker: the first flower, tied, then "give it to …" (sealed and sent as a bouquet
    /// for you); then FLOW_EXPECT (the made game's "sent ♡").
    func testBouquetGive() throws {
        ready(showing: "tie it")
        // FLOW_FLOWERS (lists/116, the App Store's bouquet): that many flowers, each a different one
        // from the shelf (the first N "add …" tiles), before it's tied with its ribbon.
        let flowers = Int(settings["FLOW_FLOWERS"] ?? "") ?? 1
        if flowers <= 1 {
            tapControl("add ", timeout: 60)
        } else {
            let tiles = app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "add "))
            XCTAssertTrue(tiles.firstMatch.waitForExistence(timeout: 60), "the flowers; showing: \(onScreen())")
            for i in 0..<flowers {
                let tile = tiles.element(boundBy: i % max(tiles.count, 1))
                reveal(tile)
                tile.tap()
                Thread.sleep(forTimeInterval: 0.8)
            }
        }
        Thread.sleep(forTimeInterval: 1)
        tapControl("tie it")
        tapControl("give it to", timeout: 60)
        expectSeen()
    }

    /// A quiz of one question (FLOW_QUESTION), two answers (FLOW_CHOICES, "|"-separated) and this
    /// phone's pick (FLOW_PICK, 1-based), sent; then FLOW_EXPECT.
    func testQuizWrite() throws {
        ready(showing: "game menu")
        waitFor("write them a quiz", timeout: 60)
        typeField(startingWith: "question 1", settings["FLOW_QUESTION"] ?? "")
        for (i, choice) in (settings["FLOW_CHOICES"] ?? "").split(separator: "|").map(String.init).enumerated() {
            typeField(startingWith: "question 1, answer \(i + 1)", choice)
        }
        tapControl("my answer is choice \(settings["FLOW_PICK"] ?? "1")")
        tapControl("send to")
        expectSeen()
    }

    /// #439 (mochi): a game played or made by taps: FLOW_TAPS ("|"-separated controls, each by the
    /// start of its label, in turn), FLOW_TYPE typed into the screen's text field or area after
    /// FLOW_TYPE_AFTER taps (default: after all of them), FLOW_SEND tapped last (optional), then
    /// FLOW_EXPECT.
    func testDuoTaps() throws {
        ready(showing: "game menu")
        pastHowTo()
        let taps = (settings["FLOW_TAPS"] ?? "").split(separator: "|").map(String.init).filter { !$0.isEmpty }
        let typeAfter = Int(settings["FLOW_TYPE_AFTER"] ?? "") ?? taps.count
        for (i, label) in taps.enumerated() {
            if i == typeAfter { typeAnywhere() }
            tapControl(label, timeout: 60)
            Thread.sleep(forTimeInterval: 1)
        }
        if typeAfter >= taps.count { typeAnywhere() }
        snap("made")
        if let send = settings["FLOW_SEND"] { tapControl(send, timeout: 60) }
        expectSeen()
    }

    private func typeAnywhere() {
        guard let text = settings["FLOW_TYPE"] else { return }
        let area = app.webViews.textViews.firstMatch
        let target = area.waitForExistence(timeout: 5) ? area : app.webViews.textFields.firstMatch
        XCTAssertTrue(target.waitForExistence(timeout: 20), "a text field; showing: \(onScreen())")
        reveal(target)
        target.tap()
        target.typeText(text)
        // The keyboard put away first (FLOW_AWAY: a title on screen), or the next tap only closes it.
        let done = app.toolbars.buttons["Done"]
        if done.waitForExistence(timeout: 3) { done.tap() } else if let away = settings["FLOW_AWAY"] { element(startingWith: away).tap() }
        Thread.sleep(forTimeInterval: 1)
    }

    /// #439 (mochi): a flood: FLOW_TEXTS ("|"-separated) sent one straight after another.
    func testChatBurst() throws {
        let texts = (settings["FLOW_TEXTS"] ?? "").split(separator: "|").map(String.init)
        ready(showing: "Message")
        // Found once and kept focused, so each message goes about a second after the last.
        let area = app.webViews.textViews.matching(NSPredicate(format: "label BEGINSWITH %@", "Message")).firstMatch
        XCTAssertTrue(area.waitForExistence(timeout: 20), "the Message field; showing: \(onScreen())")
        area.tap()
        let send = app.webViews.buttons.matching(NSPredicate(format: "label == %@", "Send")).firstMatch
        for text in texts {
            area.typeText(text)
            send.tap()
        }
        waitFor(texts.last ?? "", timeout: 60)
        report("FLOW-CHAT-SENT \(texts.count)")
    }

    /// #439 (mochi): a sticker as one copied from another app (a small see-through picture) and
    /// pasted into the chat's field with the field's own Paste, then sent.
    func testPasteSticker() throws {
        ready(showing: "Message")
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        format.opaque = false
        let picture = UIGraphicsImageRenderer(size: CGSize(width: 160, height: 160), format: format).image { _ in
            UIColor(red: 0.94, green: 0.56, blue: 0.71, alpha: 1).setFill()
            let heart = UIBezierPath()
            heart.move(to: CGPoint(x: 80, y: 136))
            heart.addCurve(to: CGPoint(x: 80, y: 44), controlPoint1: CGPoint(x: -10, y: 80), controlPoint2: CGPoint(x: 40, y: 0))
            heart.addCurve(to: CGPoint(x: 80, y: 136), controlPoint1: CGPoint(x: 120, y: 0), controlPoint2: CGPoint(x: 170, y: 80))
            heart.fill()
        }
        UIPasteboard.general.setData(try XCTUnwrap(picture.pngData()), forPasteboardType: "public.png")
        let area = app.webViews.textViews.matching(NSPredicate(format: "label BEGINSWITH %@", "Message")).firstMatch
        XCTAssertTrue(area.waitForExistence(timeout: 20), "the Message field; showing: \(onScreen())")
        area.tap()
        Thread.sleep(forTimeInterval: 1.5)
        let paste = app.menuItems["Paste"].exists ? app.menuItems["Paste"] : app.buttons["Paste"]
        if !paste.waitForExistence(timeout: 3) {
            area.press(forDuration: 1.2)
        }
        let item = app.menuItems["Paste"].waitForExistence(timeout: 6) ? app.menuItems["Paste"] : app.buttons["Paste"]
        XCTAssertTrue(item.waitForExistence(timeout: 6), "Paste; showing: \(onScreen())")
        item.tap()
        Thread.sleep(forTimeInterval: 2.5)
        snap("pasted")
        tapExactly("Send")
        Thread.sleep(forTimeInterval: 3)
        report("FLOW-STICKER-SENT yes")
    }

    /// A quiz that arrived: opened, FLOW_ANSWER (its words) picked, the answers sent; then FLOW_EXPECT.
    func testQuizAnswer() throws {
        ready(showing: "game menu")
        tapControl("open the quiz", timeout: 90)
        tapControl(settings["FLOW_ANSWER"] ?? "", exactly: true, timeout: 60)
        tapControl("send my answers")
        expectSeen()
    }

    /// Us, in pieces: the library's newest photo (the script put one there), a caption
    /// (FLOW_CAPTION), 3×3, sent; then FLOW_EXPECT.
    func testPiecesSend() throws {
        ready(showing: "game menu")
        element(startingWith: "+ pick a photo", timeout: 60).tap()
        let library = app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", "Photo Library")).firstMatch
        XCTAssertTrue(library.waitForExistence(timeout: 15), "Photo Library; \(String(app.debugDescription.prefix(5000)))")
        library.tap()
        let photo = app.descendants(matching: .any).matching(NSPredicate(format: "elementType == %d AND label BEGINSWITH %@", XCUIElement.ElementType.image.rawValue, "Photo")).firstMatch
        XCTAssertTrue(photo.waitForExistence(timeout: 30), "a photo in the picker; \(String(app.debugDescription.prefix(5000)))")
        photo.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        // One photo: the picker closes on the tap (or asks to confirm).
        let confirm = app.buttons.matching(NSPredicate(format: "label == %@ OR label == %@ OR label == %@", "Add", "Done", "Choose")).firstMatch
        if confirm.waitForExistence(timeout: 4) && confirm.isHittable { confirm.tap() }
        let preview = app.webViews.images.matching(NSPredicate(format: "label == %@", "your photo")).firstMatch
        XCTAssertTrue(preview.waitForExistence(timeout: 30), "the photo, picked; showing: \(onScreen())")
        // The size first, while nothing covers it; then the caption, and the keyboard put away (a tap
        // on the heading) so the send button is in reach.
        tapControl("3×3", exactly: true)
        typeField(startingWith: "a caption", settings["FLOW_CAPTION"] ?? "")
        putKeyboardAway(near: "send a photo as a puzzle")
        tapControl("send to", timeout: 30)
        expectSeen(timeout: 180)
    }

    /// Us, in pieces, arrived: opened, then the pieces tapped in FLOW_PIECES order ("piece 3|piece 6|…",
    /// worked out by the script from the dealt tiles); then FLOW_EXPECT.
    func testPiecesSolve() throws {
        ready(showing: "game menu")
        tapControl("open the pieces", timeout: 90)
        for piece in (settings["FLOW_PIECES"] ?? "").split(separator: "|").map(String.init) {
            let tile = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label == %@", piece)).firstMatch
            XCTAssertTrue(tile.waitForExistence(timeout: 60), "\(piece); showing: \(onScreen())")
            tile.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
            Thread.sleep(forTimeInterval: 0.6)
        }
        expectSeen()
    }

    /// The secret word's desk: FLOW_WORD set for the partner today, with FLOW_NOTE; then FLOW_EXPECT.
    func testSecretWordSet() throws {
        ready(showing: "how to play")
        pastHowTo()
        tapControl("Edit the secret words")
        tapControl("+ set a word", timeout: 60)
        typeField(startingWith: "the word", settings["FLOW_WORD"] ?? "")
        if let note = settings["FLOW_NOTE"] { typeArea("a little note", note) }
        tapExactly("Save")
        expectSeen()
    }

    /// The secret word: each of FLOW_GUESSES ("|"-separated) typed and planted; then FLOW_EXPECT.
    func testSecretWordGuess() throws {
        ready(showing: "how to play")
        pastHowTo()
        // Each guess typed and sent with the keyboard's Go (the field's form), so nothing waits under the keyboard.
        for guess in (settings["FLOW_GUESSES"] ?? "").split(separator: "|").map(String.init) {
            typeField(startingWith: "your guess", "\(guess)\n")
            Thread.sleep(forTimeInterval: 4)
        }
        expectSeen()
    }

    /// Whisper grid, the whisperer's turn: FLOW_WORD whispered; then FLOW_EXPECT.
    func testWhisperGive() throws {
        ready(showing: "game menu")
        // Sent with the keyboard's Send (the whisper's form).
        typeField(startingWith: "your whisper", "\(settings["FLOW_WORD"] ?? "")\n", timeout: 120)
        expectSeen()
    }

    /// Whisper grid, the planter's turn: the two cards of FLOW_CARDS ("|"-separated) planted; then FLOW_EXPECT.
    func testWhisperPlant() throws {
        ready(showing: "game menu")
        waitFor("tap two cards for", timeout: 120)
        for word in (settings["FLOW_CARDS"] ?? "").split(separator: "|").map(String.init) {
            let card = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label == %@ OR label BEGINSWITH %@", word, "\(word), ")).firstMatch
            XCTAssertTrue(card.waitForExistence(timeout: 30), "the “\(word)” card; showing: \(onScreen())")
            reveal(card)
            card.tap()
            Thread.sleep(forTimeInterval: 0.5)
        }
        tapControl("plant these two")
        expectSeen()
    }

    // MARK: #268/#269/#270: the two-phone chat run

    /// The chat's pictures (tiles) as the web view names them: "a photo" (", opening" while it
    /// opens), "a video, 0:02", "a spoiler photo, tap to see it"; `loaded` counts only open ones.
    private func tiles(loaded: Bool = false) -> Int {
        let open = NSPredicate(format: "label == %@ OR label BEGINSWITH %@ OR label BEGINSWITH %@", "a photo", "a video, ", "a spoiler")
        let any = NSPredicate(format: "label BEGINSWITH %@ OR label BEGINSWITH %@ OR label BEGINSWITH %@", "a photo", "a video, ", "a spoiler")
        return app.webViews.buttons.matching(loaded ? open : any).count
    }

    /// Waits until the chat holds at least `total` tiles (loaded ones if `loaded`); reports the count.
    private func waitTiles(_ total: Int, loaded: Bool = false, timeout: TimeInterval = 180) -> Int {
        let deadline = Date().addingTimeInterval(timeout)
        var seen = tiles(loaded: loaded)
        while seen < total && Date() < deadline {
            RunLoop.current.run(until: Date().addingTimeInterval(1))
            seen = tiles(loaded: loaded)
        }
        return seen
    }

    /// The chat's photo button, the system picker, then the library's newest `count` items (the
    /// script added them, the newest last: the grid's end), picked newest first and added to the tray.
    /// `count` items from the photo picker's newest: pictures only, or with `video` the newest video
    /// and the newest pictures for the rest (the simulators keep their library between runs, so it
    /// holds every earlier run's video too).
    private func pickPhotos(_ count: Int, video: Bool = false) throws {
        tap("Add photos or videos")
        let library = app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", "Photo Library")).firstMatch
        XCTAssertTrue(library.waitForExistence(timeout: 15), "Photo Library; \(String(app.debugDescription.prefix(3000)))")
        library.tap()
        let cells = app.descendants(matching: .any).matching(NSPredicate(format: "elementType == %d AND (label BEGINSWITH %@ OR label BEGINSWITH %@)", XCUIElement.ElementType.image.rawValue, "Photo", "Video"))
        XCTAssertTrue(cells.firstMatch.waitForExistence(timeout: 30), "the library in the picker; \(String(app.debugDescription.prefix(3000)))")
        Thread.sleep(forTimeInterval: 1)
        // The grid in reading order (rows top to bottom, each left to right).
        let grid = cells.allElementsBoundByIndex.filter { $0.frame.width > 20 }.sorted { a, b in
            abs(a.frame.minY - b.frame.minY) > 4 ? a.frame.minY < b.frame.minY : a.frame.minX < b.frame.minX
        }
        // The picker runs in its own process, so isHittable is false for every cell: keep the ones
        // drawn wholly on the screen instead. Newest first by the date each cell's label gives: the
        // grid's own order has changed between iOS versions (oldest first once; newest first now, so
        // lists/116 run 7 took the oldest of the Simulator's own sample photos).
        let screen = app.windows.firstMatch.frame
        let shown = grid.filter { $0.frame.minY >= screen.minY && $0.frame.maxY <= screen.maxY }
        let dated = shown.map { ($0, takenAt($0.label)) }
        let byDate = dated.allSatisfy { $0.1 != nil } ? dated.sorted { $0.1! > $1.1! }.map { $0.0 } : shown
        let pictures = byDate.filter { $0.label.hasPrefix("Photo") }
        let videos = byDate.filter { $0.label.hasPrefix("Video") }
        let newest = video ? Array(videos.prefix(1)) + Array(pictures.prefix(count - 1)) : Array(pictures.prefix(count))
        XCTAssertGreaterThanOrEqual(newest.count, count, "\(count) items in the library; screen \(screen); cells \(grid.map { "\($0.label) \($0.frame)" })")
        for cell in newest {
            cell.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
            Thread.sleep(forTimeInterval: 0.4)
        }
        confirmPicker()
        element(startingWith: "\(count) of 10 attached", timeout: 60)
        // Each one ready in the tray (no "getting it ready" left).
        let loading = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label == %@", "getting it ready"))
        let deadline = Date().addingTimeInterval(60)
        while loading.count > 0 && Date() < deadline { RunLoop.current.run(until: Date().addingTimeInterval(0.5)) }
    }

    /// FLOW_COUNT items from the library in one message, FLOW_TEXT as its caption, FLOW_SPOILER=1 a
    /// spoiler; sent. The chat then shows FLOW_TOTAL tiles in all.
    func testSendAlbum() throws {
        let count = Int(settings["FLOW_COUNT"] ?? "1") ?? 1
        let total = Int(settings["FLOW_TOTAL"] ?? "\(count)") ?? count
        ready(showing: "Message")
        try pickPhotos(count, video: settings["FLOW_VIDEO"] == "1")
        if settings["FLOW_SPOILER"] == "1" { tapToggle("spoiler") }
        if let caption = settings["FLOW_TEXT"] { typeArea("Message", caption) }
        tapExactly("Send")
        let seen = waitTiles(total, timeout: 240)
        report("FLOW-ALBUM-SENT \(count) tiles=\(seen)")
        XCTAssertGreaterThanOrEqual(seen, total, "\(total) tiles in the chat; showing: \(onScreen())")
        if let caption = settings["FLOW_TEXT"] { waitFor(caption, timeout: 30) }
    }

    /// The other phone: the chat shows FLOW_TOTAL tiles, opened (FLOW_LOADED=1 waits for them to open).
    func testSeesAlbum() throws {
        let total = Int(settings["FLOW_TOTAL"] ?? "1") ?? 1
        ready(showing: "Message")
        let seen = waitTiles(total, timeout: 240)
        let open = waitTiles(settings["FLOW_LOADED"] == "1" ? total : 0, loaded: true, timeout: 120)
        report("FLOW-ALBUM-SEES tiles=\(seen) open=\(open)")
        XCTAssertGreaterThanOrEqual(seen, total, "\(total) tiles; showing: \(onScreen())")
        if let caption = settings["FLOW_TEXT"] { waitFor(caption, timeout: 30) }
    }

    /// The viewer from the newest album's first tile: its counter, two swipes to the third, a double
    /// tap to zoom and back; left open for the script's picture (FLOW_CLOSE=1 closes it with a swipe
    /// down instead, and checks it's gone).
    func testViewer() throws {
        let count = Int(settings["FLOW_COUNT"] ?? "10") ?? 10
        ready(showing: "Message")
        // Every tile in the chat, photos and videos, in order: the newest album's are the last `count`.
        let tile = NSPredicate(format: "label == %@ OR label BEGINSWITH %@", "a photo", "a video, ")
        let all = app.webViews.buttons.matching(tile).allElementsBoundByIndex
        XCTAssertGreaterThanOrEqual(all.count, count, "the album's tiles; showing: \(onScreen())")
        let first = all[all.count - count]
        reveal(first)
        first.tap()
        let counter = { (n: Int) in self.app.webViews.staticTexts.matching(NSPredicate(format: "label == %@", "\(n) / \(count)")).firstMatch }
        XCTAssertTrue(counter(1).waitForExistence(timeout: 30), "the viewer at 1 / \(count); showing: \(onScreen())")
        let view = app.webViews.firstMatch
        view.swipeLeft()
        XCTAssertTrue(counter(2).waitForExistence(timeout: 10), "swiped to 2 / \(count)")
        view.swipeLeft()
        XCTAssertTrue(counter(3).waitForExistence(timeout: 10), "swiped to 3 / \(count)")
        view.doubleTap()
        Thread.sleep(forTimeInterval: 1.2)
        view.doubleTap()
        Thread.sleep(forTimeInterval: 1.2)
        report("FLOW-VIEWER 1,2,3 of \(count), zoomed and back")
        if settings["FLOW_CLOSE"] == "1" {
            let middle = view.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
            middle.press(forDuration: 0.05, thenDragTo: view.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.95)))
            let gone = Date().addingTimeInterval(10)
            while counter(3).exists && Date() < gone { RunLoop.current.run(until: Date().addingTimeInterval(0.3)) }
            if counter(3).exists { tapExactly("Close") }
            XCTAssertFalse(counter(3).exists, "the viewer closed")
            report("FLOW-VIEWER-CLOSED swipe down")
        }
    }

    /// The viewer closed by a swipe down (the one left open for its picture).
    func testViewerClose() throws {
        let view = app.webViews.firstMatch
        let open = app.webViews.staticTexts.matching(NSPredicate(format: "label CONTAINS %@", " / ")).firstMatch
        XCTAssertTrue(open.waitForExistence(timeout: 10), "the viewer is open")
        view.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).press(forDuration: 0.05, thenDragTo: view.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.95)))
        let gone = Date().addingTimeInterval(10)
        while open.exists && Date() < gone { RunLoop.current.run(until: Date().addingTimeInterval(0.3)) }
        if open.exists { tapExactly("Close") }
        XCTAssertFalse(open.exists, "the viewer closed")
        ready(showing: "Message")
        report("FLOW-VIEWER-CLOSED swipe down")
    }

    /// A heart on FLOW_TEXT (their message: a double tap), then a reply to it from its hold menu,
    /// FLOW_REPLY, sent. The chat shows the reply under its quote.
    func testReactAndReply() throws {
        let text = try XCTUnwrap(settings["FLOW_TEXT"], "FLOW_TEXT")
        // Without FLOW_REPLY, only the heart (#285: the reply isn't run again).
        let reply = settings["FLOW_REPLY"]
        ready(showing: "Message")
        let target = element(startingWith: text, timeout: 60)
        reveal(target)
        // Still mode skips XCUITest's idle waits, so a scroll from reveal() can still be coasting:
        // iOS takes a tap on a moving scroller as "stop", and the double-tap would count once.
        Thread.sleep(forTimeInterval: 2)
        let hearted = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", "reactions:")).firstMatch
        var via = "double-tap"
        target.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).doubleTap()
        if !hearted.waitForExistence(timeout: 8) {
            via = "double-tap, second try"
            Thread.sleep(forTimeInterval: 1)
            target.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).doubleTap()
        }
        if !hearted.waitForExistence(timeout: 8) {
            // The hold menu's first reaction is the same heart.
            via = "the hold menu's heart"
            target.press(forDuration: 0.8)
            // The reactions are emoji (VoiceOver names them, the Simulator draws boxes): the heart
            // is the row's first button, left of "React with another emoji".
            let more = app.webViews.buttons.matching(NSPredicate(format: "label == %@", "React with another emoji")).firstMatch
            XCTAssertTrue(more.waitForExistence(timeout: 10), "the hold menu's reactions; showing: \(onScreen())")
            let row = app.webViews.buttons.allElementsBoundByIndex.filter { abs($0.frame.midY - more.frame.midY) < 8 && $0.frame.maxX <= more.frame.minX + 1 }
            let heart = try XCTUnwrap(row.min { $0.frame.minX < $1.frame.minX }, "the row's first reaction")
            heart.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        }
        element(startingWith: "reactions:", timeout: 30)
        report("FLOW-REACT-VIA \(via)")
        guard let reply else { return }
        Thread.sleep(forTimeInterval: 1)
        target.press(forDuration: 0.8)
        tap("reply")
        typeArea("Message", reply)
        tapExactly("Send")
        waitFor(reply, timeout: 60)
        report("FLOW-REACT-REPLY yes")
    }

    /// The sender's phone: their heart on FLOW_TEXT, and their reply FLOW_REPLY quoting it (the heart
    /// alone without FLOW_REPLY).
    func testSeesReactAndReply() throws {
        let reply = settings["FLOW_REPLY"]
        ready(showing: "Message")
        if let reply { waitFor(reply, timeout: 120) }
        element(startingWith: "reactions:", timeout: reply == nil ? 120 : 60)
        report(reply == nil ? "FLOW-SEES-REACT yes" : "FLOW-SEES-REACT-REPLY yes")
    }

    /// A message of one's own edited from its hold menu: FLOW_TEXT becomes FLOW_EDIT.
    func testEditMessage() throws {
        let text = try XCTUnwrap(settings["FLOW_TEXT"], "FLOW_TEXT")
        let edit = try XCTUnwrap(settings["FLOW_EDIT"], "FLOW_EDIT")
        ready(showing: "Message")
        let target = element(startingWith: text, timeout: 60)
        reveal(target)
        target.press(forDuration: 0.8)
        tap("edit")
        let field = app.webViews.textViews.firstMatch
        XCTAssertTrue(field.waitForExistence(timeout: 10), "the field")
        // The app puts the caret after the old words; a tap in the field's middle can move it to the
        // start (the #273 run typed the new words in front of the old), so tap at its far end.
        field.coordinate(withNormalizedOffset: CGVector(dx: 0.97, dy: 0.5)).tap()
        // the field holds the old words: cleared, then the new ones
        field.typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: text.count + 2))
        field.typeText(edit)
        tapExactly("Save the edit")
        waitFor(edit, timeout: 60)
        // The old words are gone, not kept beside the new ones.
        let both = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@ AND label CONTAINS %@", edit, text)).firstMatch
        XCTAssertFalse(both.exists, "the edit replaced the words; showing: \(onScreen())")
        report("FLOW-EDITED yes")
    }

    /// Deletes this phone's own message (its hold menu: delete, then "delete for both of us?").
    /// FLOW_TEXT names a message by its words; FLOW_TILE=first|last holds the oldest or newest album.
    /// The chat then has FLOW_TOTAL tiles (when given).
    func testUnsend() throws {
        ready(showing: "Message")
        let target: XCUIElement
        if let which = settings["FLOW_TILE"] {
            // "first": the chat's oldest album's tile; else the newest's
            let all = app.webViews.buttons.matching(NSPredicate(format: "label == %@", "a photo")).allElementsBoundByIndex
            target = try XCTUnwrap(which == "first" ? all.first : all.last, "a tile")
        } else {
            target = element(startingWith: try XCTUnwrap(settings["FLOW_TEXT"], "FLOW_TEXT"), timeout: 60)
        }
        reveal(target)
        target.press(forDuration: 0.8)
        tap("delete")
        tap("delete for both of us?")
        if let total = settings["FLOW_TOTAL"].flatMap(Int.init) {
            let deadline = Date().addingTimeInterval(60)
            while tiles() > total && Date() < deadline { RunLoop.current.run(until: Date().addingTimeInterval(1)) }
            report("FLOW-UNSENT tiles=\(tiles())")
            XCTAssertEqual(tiles(), total, "\(total) tiles left")
        } else {
            report("FLOW-UNSENT yes")
        }
    }

    /// The other phone: FLOW_TOTAL tiles once a message folded away, FLOW_TEXT showing (an edit)
    /// with its "edited" mark (FLOW_EDITED=1), or FLOW_GONE no longer there.
    func testSeesChange() throws {
        ready(showing: "Message")
        if let total = settings["FLOW_TOTAL"].flatMap(Int.init) {
            let deadline = Date().addingTimeInterval(120)
            while tiles() != total && Date() < deadline { RunLoop.current.run(until: Date().addingTimeInterval(1)) }
            report("FLOW-SEES-CHANGE tiles=\(tiles())")
            XCTAssertEqual(tiles(), total, "\(total) tiles")
        }
        if let text = settings["FLOW_TEXT"] {
            waitFor(text, timeout: 120)
            if settings["FLOW_EDITED"] == "1" { element(startingWith: "edited", timeout: 30) }
        }
        if let gone = settings["FLOW_GONE"] {
            let item = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", gone)).firstMatch
            let deadline = Date().addingTimeInterval(120)
            while item.exists && Date() < deadline { RunLoop.current.run(until: Date().addingTimeInterval(1)) }
            XCTAssertFalse(item.exists, "“\(gone)” folded away")
        }
        report("FLOW-SEES-CHANGE yes")
    }

    // MARK: lists/100 D (lists/110): the promises, on two phones

    /// The partner's message (FLOW_TEXT) reported from its own hold menu: "report" opens the report
    /// screen with it already picked ("1 picked"), then a reason and send.
    func testReportFromMessage() throws {
        let text = try XCTUnwrap(settings["FLOW_TEXT"], "FLOW_TEXT")
        ready(showing: "Message")
        let target = element(startingWith: text, timeout: 120)
        reveal(target)
        Thread.sleep(forTimeInterval: 1.5)
        target.press(forDuration: 0.8)
        tap("report", timeout: 20)
        waitFor("Harassment", timeout: 60)
        waitForContaining("1 picked", timeout: 30)
        let checked = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@ AND value == %@", String(text.prefix(20)), "1")).firstMatch
        report("FLOW-REPORT-PICKED \(checked.waitForExistence(timeout: 10) ? "yes" : "count-only")")
        Thread.sleep(forTimeInterval: 1)
        snap("picker")
        if settings["FLOW_SEND"] == "0" { return }
        tapControl("Harassment")
        tap("send the report", timeout: 30)
        element(startingWith: "Sent. Only the person", timeout: 180)
        report("FLOW-REPORTED-FROM-MESSAGE yes")
    }

    /// "a message from ilov3u" (lists/100 A4): the sheet with the operator's words (FLOW_TEXT), once;
    /// "ok" closes it (FLOW_OK=0 leaves it open for the light and dark pictures).
    func testAccountNotice() throws {
        let text = try XCTUnwrap(settings["FLOW_TEXT"], "FLOW_TEXT")
        ready(showing: "a message from ilov3u", timeout: 120)
        waitForContaining(String(text.prefix(30)), timeout: 30)
        Thread.sleep(forTimeInterval: 1.5)
        snap("notice")
        report("FLOW-NOTICE-SHOWN yes")
        if settings["FLOW_OK"] == "0" { return }
        tapExactly("ok")
        let sheet = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", "a message from ilov3u")).firstMatch
        let deadline = Date().addingTimeInterval(30)
        while sheet.exists && Date() < deadline { RunLoop.current.run(until: Date().addingTimeInterval(0.5)) }
        XCTAssertFalse(sheet.exists, "the notice closed")
        report("FLOW-NOTICE-SEEN yes")
    }

    /// A delivered notification (its line, FLOW_TEXT) no longer in Notification Center: the app took
    /// it away when the item went (CorePlugin.forgetGone). The app back in front after.
    func testNotificationGone() throws {
        let text = try XCTUnwrap(settings["FLOW_TEXT"], "FLOW_TEXT")
        XCUIDevice.shared.press(.home)
        Thread.sleep(forTimeInterval: 1.5)
        let top = springboard.coordinate(withNormalizedOffset: CGVector(dx: 0.25, dy: 0.005))
        top.press(forDuration: 0.1, thenDragTo: springboard.coordinate(withNormalizedOffset: CGVector(dx: 0.25, dy: 0.7)))
        Thread.sleep(forTimeInterval: 3)
        let line = springboard.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", text)).firstMatch
        let gone = !line.exists
        if let shot = settings["FLOW_SHOT"] {
            FileManager.default.createFile(atPath: shot, contents: XCUIScreen.main.screenshot().pngRepresentation)
        }
        report("FLOW-NOTIFICATION-GONE \(gone ? "yes" : "no")")
        XCUIDevice.shared.press(.home)
        app.activate()
        XCTAssertTrue(app.wait(for: .runningForeground, timeout: 30), "the app back in front")
        XCTAssertTrue(gone, "“\(text)” still in Notification Center; \(springboardTree())")
    }

    /// Your data → "save what’s on this phone": the phone makes the zip (with its photos) and offers
    /// it in the share sheet, which stays open for the script to read the zip; FLOW_CLOSE=1 closes it.
    func testExportZip() throws {
        if settings["FLOW_CLOSE"] == "1" {
            // iOS 26's share sheet has no Close button: a tap above it (or a swipe down) puts it away.
            let sheet = app.descendants(matching: .any).matching(NSPredicate(format: "identifier == %@ OR label == %@", "ActivityListView", "Save to Files")).firstMatch
            XCTAssertTrue(sheet.waitForExistence(timeout: 20), "the share sheet; \(String(app.debugDescription.prefix(3000)))")
            let close = app.buttons.matching(NSPredicate(format: "label == %@ OR label == %@", "Close", "Cancel")).firstMatch
            if close.waitForExistence(timeout: 2) {
                close.tap()
            } else {
                app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.12)).tap()
            }
            let deadline = Date().addingTimeInterval(10)
            while sheet.exists && Date() < deadline { RunLoop.current.run(until: Date().addingTimeInterval(0.5)) }
            if sheet.exists { sheet.swipeDown(velocity: .fast) }
            ready(showing: "save what’s on this phone")
            report("FLOW-EXPORT-CLOSED yes")
            return
        }
        ready(showing: "save what’s on this phone", timeout: 60)
        tapControl("save what’s on this phone")
        let sheet = app.descendants(matching: .any).matching(NSPredicate(format: "identifier == %@ OR label == %@ OR label == %@", "ActivityListView", "Save to Files", "Copy")).firstMatch
        XCTAssertTrue(sheet.waitForExistence(timeout: 120), "the share sheet with the zip; \(String(app.debugDescription.prefix(3000)))")
        Thread.sleep(forTimeInterval: 1.5)
        report("FLOW-EXPORT-SHEET yes")
    }

    /// A spoiler album on the other phone: its first tile tapped once shows every picture in it.
    func testRevealSpoiler() throws {
        ready(showing: "Message")
        let hidden = app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "a spoiler"))
        XCTAssertTrue(hidden.firstMatch.waitForExistence(timeout: 120), "a spoiler; showing: \(onScreen())")
        let before = hidden.count
        reveal(hidden.firstMatch)
        hidden.firstMatch.tap()
        let deadline = Date().addingTimeInterval(15)
        while hidden.count > 0 && Date() < deadline { RunLoop.current.run(until: Date().addingTimeInterval(0.5)) }
        report("FLOW-SPOILER-REVEALED \(before) at once, left \(hidden.count)")
        XCTAssertEqual(hidden.count, 0, "one tap showed all \(before)")
    }

    /// One of the seven signals (FLOW_SIGNAL, its label) from the heart; the chat says it went.
    func testSendSignal() throws {
        let name = try XCTUnwrap(settings["FLOW_SIGNAL"], "FLOW_SIGNAL")
        ready(showing: "Message")
        tapToggle("Send a signal")
        tap(name, timeout: 30)
        waitFor("You sent", timeout: 60)
        report("FLOW-SIGNAL-SENT \(name)")
    }

    // MARK: #281 A5: presence on two phones (the flow server's live stand-in, ILOV3U_FAKE_LIVE=stream)

    /// The chat's header says FLOW_STATE about them ("active", "typing…") within FLOW_WAIT seconds
    /// (60): the header's own status line (its exact words), not the typing row in the thread.
    func testSeesPresence() throws {
        let state = try XCTUnwrap(settings["FLOW_STATE"], "FLOW_STATE")
        let wait = TimeInterval(settings["FLOW_WAIT"] ?? "60") ?? 60
        ready(showing: "Message")
        let status = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label == %@", state)).firstMatch
        XCTAssertTrue(status.waitForExistence(timeout: wait), "the header says “\(state)”; showing: \(onScreen())")
        report("FLOW-PRESENCE-SEEN \(state.replacingOccurrences(of: " ", with: "_"))")
    }

    /// Typing for FLOW_SECONDS (40) without sending, one letter of FLOW_TEXT every 1.5 s (so
    /// "typing…" keeps going out to the other phone), then the field emptied again: nothing is sent.
    /// It runs alongside the other phone's testSeesPresence (scripts/ios-flow.mjs).
    func testKeepTyping() throws {
        let letters = Array(settings["FLOW_TEXT"] ?? "thinking of you")
        let seconds = TimeInterval(settings["FLOW_SECONDS"] ?? "40") ?? 40
        ready(showing: "Message")
        let labelled = app.webViews.textViews.matching(NSPredicate(format: "label BEGINSWITH %@", "Message")).firstMatch
        let field = labelled.waitForExistence(timeout: 10) ? labelled : app.webViews.textViews.firstMatch
        XCTAssertTrue(field.waitForExistence(timeout: 20), "the message field; showing: \(onScreen())")
        field.tap()
        let until = Date().addingTimeInterval(seconds)
        var typed = 0
        while Date() < until {
            field.typeText(String(letters[typed % letters.count]))
            typed += 1
            if typed == 1 { report("FLOW-TYPING-STARTED yes") }
            Thread.sleep(forTimeInterval: 1.5)
        }
        field.typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: typed + 2))
        report("FLOW-TYPING-DONE \(typed)")
    }

    /// The signals open in the composer (their drawn pictures, #281 A4), left open for the picture.
    func testOpenSignals() throws {
        // FLOW_CLOSE_FIRST=1: a sheet the step before left over the chat folded away first.
        if settings["FLOW_CLOSE_FIRST"] == "1" { closeLeftOpen() }
        ready(showing: "Message")
        tapToggle("Send a signal")
        waitFor("a big hug", timeout: 30)
        Thread.sleep(forTimeInterval: 1.5)
        report("FLOW-SIGNALS-OPEN yes")
    }

    /// The header's streak and its bubble (#277). FLOW_DAYS=0: no streak at all. Otherwise a tap on
    /// the flame shows "N days in a row" under it, which closes by itself after 2.5 s, on a second tap
    /// on the streak, and on a tap anywhere else. A close is timed only when the tap came in time
    /// (a busy Simulator's tap can take longer than the bubble lasts); the report says which.
    func testStreakTip() throws {
        let days = Int(settings["FLOW_DAYS"] ?? "1") ?? 1
        ready(showing: "Message")
        let streak = app.webViews.buttons.matching(NSPredicate(format: "label ENDSWITH %@", "in a row")).firstMatch
        if days == 0 {
            Thread.sleep(forTimeInterval: 3)
            XCTAssertFalse(streak.exists, "no streak at 0; showing: \(onScreen())")
            report("FLOW-STREAK none")
            return
        }
        let words = "\(days) \(days == 1 ? "day" : "days") in a row"
        XCTAssertTrue(streak.waitForExistence(timeout: 60), "the streak; showing: \(onScreen())")
        XCTAssertEqual(streak.label, words)
        let bubble = app.webViews.staticTexts.matching(NSPredicate(format: "label == %@", words)).firstMatch
        let flame = streak.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
        func gone(within seconds: TimeInterval) -> Bool {
            let until = Date().addingTimeInterval(seconds)
            while Date() < until {
                if !bubble.exists { return true }
                Thread.sleep(forTimeInterval: 0.15)
            }
            return !bubble.exists
        }
        var said: [String] = []
        // 1. Opens; closes by itself.
        flame.tap()
        XCTAssertTrue(bubble.waitForExistence(timeout: 3), "the bubble opened; showing: \(onScreen())")
        XCTAssertTrue(gone(within: 6), "the bubble closed by itself")
        said.append("timer")
        // 2. A second tap on the streak closes it; 3. so does a tap elsewhere: their name, just left of
        // the flame (no action of its own, unlike a message or a signal card in the thread).
        let name = streak.coordinate(withNormalizedOffset: CGVector(dx: 0, dy: 0.5)).withOffset(CGVector(dx: -22, dy: 0))
        for (how, close) in [("tap", { flame.tap() }), ("outside", { name.tap() })] {
            flame.tap()
            let opened = Date()
            XCTAssertTrue(bubble.waitForExistence(timeout: 3), "the bubble opened again; showing: \(onScreen())")
            close()
            let inTime = Date().timeIntervalSince(opened) < 2.2
            XCTAssertTrue(gone(within: inTime ? 1.0 : 4.0), "the bubble closed (\(how))")
            said.append(inTime ? how : "\(how)-late")
            Thread.sleep(forTimeInterval: 0.6)
        }
        report("FLOW-STREAK \(words.replacingOccurrences(of: " ", with: "_")) closed-by:\(said.joined(separator: ","))")
    }

    /// The other phone answers a signal in kind ("send one back ♡").
    func testAnswerSignal() throws {
        ready(showing: "Message")
        tap("send one back", timeout: 120)
        // Sent back in kind, the line is the signal's own: "You hugged Sam back", "You love Sam too".
        let answered = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@ OR (label BEGINSWITH %@ AND (label CONTAINS %@ OR label CONTAINS %@))", "You sent", "You", " back", " too")).firstMatch
        XCTAssertTrue(answered.waitForExistence(timeout: 60), "the answer in the chat; showing: \(onScreen())")
        report("FLOW-SIGNAL-ANSWERED \(answered.label)")
    }

    /// A voice note: the microphone held for FLOW_SECONDS (iOS asks once; allowed), let go to send.
    func testVoiceNote() throws {
        let seconds = Double(settings["FLOW_SECONDS"] ?? "3") ?? 3
        ready(showing: "Message")
        let mic = app.webViews.buttons.matching(NSPredicate(format: "label == %@", "Record a voice note")).firstMatch
        XCTAssertTrue(mic.waitForExistence(timeout: 20), "the microphone")
        // A tap starts it and the send button (the mic's place) sends it; at 2:00 it sends itself.
        let send = app.webViews.buttons.matching(NSPredicate(format: "label == %@", "Send voice note")).firstMatch
        mic.tap()
        allowSystemAlerts()
        if !send.waitForExistence(timeout: 8) {
            // iOS's microphone ask took the first tap: once more, now that it's allowed.
            allowSystemAlerts()
            if mic.exists { mic.tap() }
        }
        XCTAssertTrue(send.waitForExistence(timeout: 15), "recording; showing: \(onScreen())")
        Thread.sleep(forTimeInterval: seconds)
        send.tap()
        let note = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label == %@ OR label == %@", "Play voice note", "Pause voice note")).firstMatch
        XCTAssertTrue(note.waitForExistence(timeout: 90), "the voice note in the chat; showing: \(onScreen())")
        report("FLOW-VOICE-SENT yes")
    }

    /// The other phone: a voice note in the chat.
    func testSeesVoiceNote() throws {
        ready(showing: "Message")
        let note = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label == %@ OR label == %@", "Play voice note", "Pause voice note")).firstMatch
        XCTAssertTrue(note.waitForExistence(timeout: 120), "their voice note; showing: \(onScreen())")
        report("FLOW-VOICE-SEES yes")
    }

    /// The GIF box opened from the composer and left open for the script's picture.
    func testOpenGifBox() throws {
        ready(showing: "Message")
        openGifBox()
        let search = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label == %@ OR placeholderValue == %@", "Search KLIPY", "Search KLIPY")).firstMatch
        XCTAssertTrue(search.waitForExistence(timeout: 30), "the GIF box")
        Thread.sleep(forTimeInterval: 3)
        report("FLOW-GIF-BOX open")
    }

    // MARK: us-profile v2 (#247/#250/#253): the Us tab on two phones

    /// lists/116: this person's photo, from the "your half" sheet's page "decorate your picture and name" ("change your photo"):
    /// the library's newest picture (the script's demo drawing), then "done", which saves the card.
    func testCardPhoto() throws {
        ready(showing: "our little numbers")
        let mine = app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "you, ")).firstMatch
        XCTAssertTrue(mine.waitForExistence(timeout: 30), "your half; showing: \(onScreen())")
        mine.tap()
        waitFor("how are you feeling?", timeout: 30)
        settle(timeout: 5)
        // Round 4: the picture, the name and the ring have a page of their own; its "done" keeps them, then the sheet's.
        app.webViews.buttons.matching(NSPredicate(format: "label IN %@", ["decorate your picture and name", "add your name and picture"])).firstMatch.tap()
        settle(timeout: 5)
        try pickPhoto(opening: "change your photo")
        settle(timeout: 5)
        tap("done")
        Thread.sleep(forTimeInterval: 1.5)
        let done = app.webViews.buttons.matching(NSPredicate(format: "label == %@", "done")).firstMatch
        if done.waitForExistence(timeout: 5) && done.isHittable { done.tap() }
        Thread.sleep(forTimeInterval: 2)
        XCTAssertFalse(app.webViews.staticTexts["how are you feeling?"].exists, "the sheet still open; showing: \(onScreen())")
        report("FLOW-CARD-PHOTO yes")
    }

    /// This person's half: the "your half" sheet, the feeling tile FLOW_FEELING (its label, "sad"), the
    /// battery dragged to FLOW_BATTERY cells (a tap in that cell), then "done". Their tag shows both.
    func testSetToday() throws {
        let feeling = try XCTUnwrap(settings["FLOW_FEELING"], "FLOW_FEELING")
        let cells = Int(settings["FLOW_BATTERY"] ?? "") ?? 4
        ready(showing: "our little numbers")
        let mine = app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "you, ")).firstMatch
        XCTAssertTrue(mine.waitForExistence(timeout: 30), "your half; showing: \(onScreen())")
        mine.tap()
        waitFor("how are you feeling?", timeout: 30)
        settle(timeout: 5)
        // A tile is a toggle (aria-pressed), not a plain button.
        tapControl(feeling, exactly: true)
        let battery = app.webViews.sliders.matching(NSPredicate(format: "label BEGINSWITH %@", "social battery")).firstMatch
        XCTAssertTrue(battery.waitForExistence(timeout: 20), "the battery; showing: \(onScreen())")
        reveal(battery)
        // 8 cells inside a 4 pt pad, 3.5 apart, with the 6 pt nub on the right: tap inside cell N.
        let frame = battery.frame
        let cell = (frame.width - 6 - 8 - 7 * 3.5) / 8
        let x = 4 + Double(cells - 1) * (cell + 3.5) + cell * 0.7
        battery.coordinate(withNormalizedOffset: CGVector(dx: 0, dy: 0.5)).withOffset(CGVector(dx: x, dy: 0)).tap()
        let says = app.webViews.sliders.matching(NSPredicate(format: "value BEGINSWITH %@", "\(cells) of 8")).firstMatch
        XCTAssertTrue(says.waitForExistence(timeout: 10), "the battery at \(cells); it says \(String(describing: battery.value))")
        settle(timeout: 5)
        tapExactly("done")
        let tag = app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH %@ AND label CONTAINS %@ AND label CONTAINS %@", "you, ", "feeling \(feeling)", "social battery \(cells) of 8")).firstMatch
        XCTAssertTrue(tag.waitForExistence(timeout: 30), "your half says it; showing: \(onScreen())")
        report("FLOW-US-SET \(tag.label.replacingOccurrences(of: " ", with: "_"))")
    }

    /// The other phone: their half says FLOW_FEELING and FLOW_BATTERY without reopening; tapped, their
    /// sheet's first button is FLOW_COMFORT ("send i love you"), which sends and turns to "sent".
    func testSeesToday() throws {
        let feeling = try XCTUnwrap(settings["FLOW_FEELING"], "FLOW_FEELING")
        let cells = settings["FLOW_BATTERY"] ?? "4"
        ready(showing: "our little numbers")
        let theirs = app.webViews.buttons.matching(NSPredicate(format: "NOT (label BEGINSWITH %@) AND label CONTAINS %@ AND label CONTAINS %@", "you, ", "feeling \(feeling)", "social battery \(cells) of 8")).firstMatch
        XCTAssertTrue(theirs.waitForExistence(timeout: 150), "their half says “feeling \(feeling)”, \(cells) of 8; showing: \(onScreen())")
        report("FLOW-US-SEES \(theirs.label.replacingOccurrences(of: " ", with: "_"))")
        guard let comfort = settings["FLOW_COMFORT"] else { return }
        theirs.tap()
        tapExactly(comfort)
        // "sent ♡" shows for 2 s only, quicker than a busy Simulator's snapshot: it's reported, and the
        // proof is the other phone's chat (the flow's next step).
        let shown = app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "sent")).firstMatch.waitForExistence(timeout: 6)
        report("FLOW-US-COMFORT \(comfort.replacingOccurrences(of: " ", with: "_")) sent-shown=\(shown)")
        tapExactly("message")
        // The sheet's second button opens the chat (#285: both buttons work).
        let field = app.webViews.textViews.matching(NSPredicate(format: "label BEGINSWITH %@", "Message")).firstMatch
        XCTAssertTrue(field.waitForExistence(timeout: 60), "“message” opened the chat; showing: \(onScreen())")
        report("FLOW-US-MESSAGE opened-the-chat")
    }

    // MARK: helpers

    /// A control by its label (a button, a radio choice, a tab or a toggle), exactly or by its start;
    /// failing that, anything in the web view with that label (WebKit doesn't always give a
    /// `role="radio"` button a control's type), tapped where it sits.
    private func tapControl(_ label: String, exactly: Bool = false, timeout: TimeInterval = 30) {
        let types = [XCUIElement.ElementType.button, .radioButton, .tab, .toggle, .switch].map(\.rawValue)
        let named = exactly ? "label == %@" : "label BEGINSWITH %@"
        let typed = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "\(named) AND elementType IN %@", label, types)).firstMatch
        let anything = app.webViews.descendants(matching: .any).matching(NSPredicate(format: named, label)).firstMatch
        var control: XCUIElement? = nil
        let deadline = Date().addingTimeInterval(timeout)
        while control == nil && Date() < deadline {
            if typed.exists { control = typed } else if anything.exists { control = anything } else { RunLoop.current.run(until: Date().addingTimeInterval(0.5)) }
        }
        guard let control else {
            let near = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] %@", label)).allElementsBoundByIndex.prefix(8)
                .map { "\($0.elementType.rawValue):\($0.label)" }.joined(separator: ", ")
            XCTFail("the “\(label)” control (near: \(near)); showing: \(onScreen())")
            return
        }
        settle(timeout: 5)
        reveal(control)
        if control.isHittable {
            control.tap()
        } else {
            control.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        }
    }

    /// What Springboard shows, for a failed step's log (labels only).
    private func springboardTree() -> String {
        String(springboard.debugDescription.prefix(6000))
    }

    /// Before every step: the app in front and settled. The script opened it (a deep link, or its
    /// first launch) just before; the test runner's own launch may have pushed it behind, and only
    /// then is it activated. Then its web view, and `text` on screen, each with a generous wait: the
    /// web view's accessibility can take a while to load on a busy Simulator.
    /// #411: a fresh install shows the intro slideshow before the sign-in. Its "skip" goes straight to
    /// the sign-in; a phone that has seen it (or opened an invite) has no slideshow, and this goes on.
    private func skipIntro(timeout: TimeInterval = 20) {
        allowSystemAlerts()
        guard app.webViews.firstMatch.waitForExistence(timeout: 120) else { return }
        let skip = app.webViews.buttons.matching(NSPredicate(format: "label == %@", "skip")).firstMatch
        // Either comes first: the intro's "skip", or the sign-in itself (no intro). A busy Simulator can
        // take a while to load the intro's pages after a fresh install.
        let signIn = app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "new person (development)")).firstMatch
        let until = Date().addingTimeInterval(max(timeout, 90))
        while Date() < until {
            if skip.exists && skip.isEnabled && skip.isHittable {
                skip.tap()
                settle()
                return
            }
            if signIn.exists && signIn.isHittable { return }
            Thread.sleep(forTimeInterval: 0.5)
        }
    }

    private func ready(showing text: String, timeout: TimeInterval = 120) {
        // The app not in front, or its web view not there ("ready:"): the step hasn't started, and the
        // script may try it once more. The words not showing is a real failure.
        allowSystemAlerts()
        if !app.wait(for: .runningForeground, timeout: 15) {
            app.activate()
            XCTAssertTrue(app.wait(for: .runningForeground, timeout: 60), "ready: the app in front")
        }
        allowSystemAlerts()
        XCTAssertTrue(app.webViews.firstMatch.waitForExistence(timeout: 120), "ready: the app's web view")
        let found = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", text)).firstMatch
        XCTAssertTrue(found.waitForExistence(timeout: timeout), "“\(text)” on screen; showing: \(onScreen())")
        settle()
        allowSystemAlerts()
    }

    /// lists/66 U8: in the still app, until its "scene settled" flag shows (src/lib/still.js: no
    /// change on the page for 250 ms and no CSS animation running). A page that keeps changing
    /// (a live game's clock) is waited on for `timeout` at most, then the step goes on.
    private func settle(timeout: TimeInterval = 15) {
        // lists/125: with real motion, a new step takes no taps for its first 0.3 s (journey.js TWICE).
        if settings["FLOW_NOIDLE"] == "1" && settings["FLOW_STILL"] != "1" { Thread.sleep(forTimeInterval: 0.9) }
        guard settings["FLOW_STILL"] == "1" else { return }
        let flag = app.webViews.staticTexts.matching(NSPredicate(format: "label == %@", "scene settled")).firstMatch
        _ = flag.waitForExistence(timeout: timeout)
    }

    /// Anything in the web view whose accessible text starts with `text`.
    @discardableResult
    private func element(startingWith text: String, timeout: TimeInterval = 30) -> XCUIElement {
        let found = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", text)).firstMatch
        XCTAssertTrue(found.waitForExistence(timeout: timeout), "“\(text)” on screen; showing: \(onScreen())")
        return found
    }

    private func waitFor(_ text: String, timeout: TimeInterval = 30) {
        element(startingWith: text, timeout: timeout)
    }

    private func tap(_ label: String, timeout: TimeInterval = 30) {
        let button = app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", label)).firstMatch
        XCTAssertTrue(button.waitForExistence(timeout: timeout), "the “\(label)” button; showing: \(onScreen())")
        settle(timeout: 5)
        reveal(button)
        button.tap()
    }

    /// A button whose label is exactly `label` ("Send", not "Send a signal").
    private func tapExactly(_ label: String, timeout: TimeInterval = 30) {
        let button = app.webViews.buttons.matching(NSPredicate(format: "label == %@", label)).firstMatch
        XCTAssertTrue(button.waitForExistence(timeout: timeout), "the “\(label)” button; showing: \(onScreen())")
        reveal(button)
        button.tap()
    }

    /// Waits a moment for `element` to be tappable; one out of sight (under the tab bar, say, or
    /// further down a sheet) is scrolled to, the web view swiped towards it a little at a time.
    private func reveal(_ element: XCUIElement) {
        let settle = Date().addingTimeInterval(4)
        while !element.isHittable && Date() < settle { RunLoop.current.run(until: Date().addingTimeInterval(0.3)) }
        let view = app.webViews.firstMatch
        var swipes = 0
        while !element.isHittable && swipes < 10 && element.exists {
            let screen = app.windows.firstMatch.frame
            if element.frame.midY > screen.midY { view.swipeUp(velocity: .slow) } else { view.swipeDown(velocity: .slow) }
            swipes += 1
            Thread.sleep(forTimeInterval: 0.8)
        }
        // A slow swipe still coasts after 0.8 s, and still mode skips the idle waits: let it stop, so
        // the next tap isn't taken as "stop scrolling".
        if swipes > 0 { Thread.sleep(forTimeInterval: 1.2) }
    }

    private func type(_ field: String, _ text: String) {
        let input = app.webViews.textFields[field]
        XCTAssertTrue(input.waitForExistence(timeout: 30), "the “\(field)” field; showing: \(onScreen())")
        input.tap()
        // In still mode the tap can land before the web view hands the field the keyboard: wait for
        // the focus (and tap once more) instead of typing into nothing.
        let focused = { (input.value(forKey: "hasKeyboardFocus") as? Bool) ?? false }
        let until = Date().addingTimeInterval(5)
        var tapped = 1
        while !focused() && Date() < until {
            RunLoop.current.run(until: Date().addingTimeInterval(0.25))
            if !focused() && tapped < 2 && Date() > until.addingTimeInterval(-3.5) { input.tap(); tapped += 1 }
        }
        input.typeText(text)
    }

    /// A `FLOW-…` line for the script: printed, and added to FLOW_OUT (a file on the Mac; the
    /// Simulator's processes can write there) in case the printed output isn't passed on.
    private func report(_ line: String) {
        print(line)
        guard let path = settings["FLOW_OUT"], let data = "\(line)\n".data(using: .utf8) else { return }
        if let handle = FileHandle(forWritingAtPath: path) {
            handle.seekToEndOfFile()
            handle.write(data)
            try? handle.close()
        } else {
            FileManager.default.createFile(atPath: path, contents: data)
        }
    }

    /// The web view's words, for a failure message.
    /// Every text in the web view, in order, joined by spaces (one snapshot, not a query per text).
    private func screenText() -> String {
        guard let root = try? app.webViews.firstMatch.snapshot() else { return "" }
        var parts: [String] = []
        func walk(_ node: XCUIElementSnapshot) {
            let label = node.label.trimmingCharacters(in: .whitespacesAndNewlines)
            if node.elementType == .staticText, !label.isEmpty { parts.append(label) }
            node.children.forEach(walk)
        }
        walk(root)
        return parts.joined(separator: " ")
    }

    private func onScreen() -> String {
        let texts = app.webViews.staticTexts.allElementsBoundByIndex.prefix(30).map(\.label).filter { !$0.isEmpty }
        let alerts = app.alerts.allElementsBoundByIndex.map(\.label)
        return (alerts.map { "[alert] \($0)" } + texts).joined(separator: " | ")
    }

    /// The notification prompt (the app asks once paired), or iOS asking to open a link in the app:
    /// accepted, so it isn't in the way.
    private func allowSystemAlerts() {
        let alert = springboard.alerts.firstMatch
        guard alert.waitForExistence(timeout: 2) else { return }
        for label in ["Open", "Allow", "OK"] where alert.buttons[label].exists {
            alert.buttons[label].tap()
            return
        }
    }
}

/// lists/66 U8: XCTest waits before and after every tap and query for the app to go idle, which a
/// web view never does while anything on its page animates (each wait ran out at 60 s; the 7b flow
/// took ~4 h). With the app in its still mode the tests wait on its "scene settled" flag instead, so
/// that wait is switched off: XCUIApplicationProcess's quiescence waits (private; looked up by name,
/// and left alone when this Xcode has none of them, which only makes the run slow again).
enum StillMode {
    private static var done = false

    static func skipIdleWaits() {
        guard !done else { return }
        done = true
        let names = [
            "waitForQuiescenceIncludingAnimationsIdle:",
            "waitForQuiescenceIncludingAnimationsIdle:isPreEvent:",
            "waitForQuiescenceIncludingAnimationsIdle:usingActivity:isPreEvent:",
        ]
        var skipped: [String] = []
        for className in ["XCUIApplicationProcess", "XCUIApplicationImpl"] {
            guard let type = NSClassFromString(className) else { continue }
            for name in names {
                guard let method = class_getInstanceMethod(type, NSSelectorFromString(name)) else { continue }
                let encoding = method_copyReturnType(method)
                let returns = String(cString: encoding)
                free(encoding)
                guard returns == "v" || returns == "B" || returns == "c" else { continue }
                let yes = returns != "v"
                let block: Any
                switch method_getNumberOfArguments(method) {
                case 3 where yes: block = { (_: AnyObject, _: Bool) -> Bool in true } as @convention(block) (AnyObject, Bool) -> Bool
                case 3: block = { (_: AnyObject, _: Bool) in } as @convention(block) (AnyObject, Bool) -> Void
                case 4 where yes: block = { (_: AnyObject, _: Bool, _: Bool) -> Bool in true } as @convention(block) (AnyObject, Bool, Bool) -> Bool
                case 4: block = { (_: AnyObject, _: Bool, _: Bool) in } as @convention(block) (AnyObject, Bool, Bool) -> Void
                case 5 where yes: block = { (_: AnyObject, _: Bool, _: AnyObject?, _: Bool) -> Bool in true } as @convention(block) (AnyObject, Bool, AnyObject?, Bool) -> Bool
                case 5: block = { (_: AnyObject, _: Bool, _: AnyObject?, _: Bool) in } as @convention(block) (AnyObject, Bool, AnyObject?, Bool) -> Void
                default: continue
                }
                method_setImplementation(method, imp_implementationWithBlock(block))
                skipped.append("\(className).\(name)")
            }
        }
        print("FLOW-STILL idle waits skipped: \(skipped.isEmpty ? "none found" : skipped.joined(separator: ", "))")
    }
}
