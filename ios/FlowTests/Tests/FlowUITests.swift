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
/// FLOW_SONG (a song link), FLOW_MOOD and FLOW_FEELING (a check-in's), FLOW_GIF (a GIF's title),
/// (phase 6c: the KLIPY picker's attribution, the Privacy Policy link at sign-in and Help & contact),
/// (phase 6d: a sticker from outside the app shown as an empty box, a planned push's line),
/// FLOW_OUT (where `FLOW-…`
/// lines also go).
final class FlowUITests: XCTestCase {
    private let app = XCUIApplication(bundleIdentifier: "love.ilov3u.app")
    private let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    private var settings: [String: String] { ProcessInfo.processInfo.environment }

    override func setUp() {
        continueAfterFailure = false
    }

    // MARK: the steps

    func testSignUp() throws {
        let name = try XCTUnwrap(settings["FLOW_NAME"], "FLOW_NAME")
        // The script started the app with its console going to a file; it's brought to the front, not
        // started again. The opening scene fades out over the sign-in screen first.
        ready(showing: "new person (development)")
        Thread.sleep(forTimeInterval: 1.5)
        tap("new person (development)")
        type("The year you were born", "1990")
        tap("Continue")
        tap("Keep my recovery code myself", timeout: 60)
        let alert = app.alerts["Your recovery code"]
        XCTAssertTrue(alert.waitForExistence(timeout: 30), "the recovery code is shown natively")
        alert.buttons["Done"].tap()
        type("Your name", name)
        tap("Continue")
        waitFor("Pair with your partner", timeout: 30)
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
        ready(showing: "Make an invite")
        tap("Make an invite")
        tap("Make the invite")
        let link = element(startingWith: "https://ilov3u.love/pair#", timeout: 60)
        waitFor("Expires in")
        report("FLOW-INVITE \(link.label)")
    }

    /// The script opened `ilov3u://pair#<secret>`: a universal link needs the real domain's
    /// association file, and the app's own scheme takes the same path (deepLinkPath → /world/pair,
    /// the secret held in memory).
    func testJoin() throws {
        let inviter = try XCTUnwrap(settings["FLOW_PARTNER"], "FLOW_PARTNER")
        ready(showing: "\(inviter) invited you")
        tap("Join \(inviter)")
        let next = app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@ OR label BEGINSWITH %@", "Almost there", "Your safety code")).firstMatch
        XCTAssertTrue(next.waitForExistence(timeout: 60), "joined")
    }

    func testSafetyCode() {
        ready(showing: "Your safety code", timeout: 180)
        allowSystemAlerts()
        let groups = app.webViews.staticTexts.matching(NSPredicate(format: "label MATCHES %@", "^[0-9]{5}$"))
        let deadline = Date().addingTimeInterval(30)
        while groups.count < 12 && Date() < deadline { RunLoop.current.run(until: Date().addingTimeInterval(0.5)) }
        XCTAssertEqual(groups.count, 12, "60 digits in 12 groups")
        let digits = (0..<groups.count).map { groups.element(boundBy: $0).label }.joined()
        report("FLOW-SAFETY \(digits)")
    }

    func testCompareLater() {
        ready(showing: "Compare later")
        tap("Compare later")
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
    private func placeWidget(_ title: String = "Thinking of you") throws {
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
        springboard.swipeLeft()
        Thread.sleep(forTimeInterval: 0.8)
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
    private func pickPhoto(opening: String? = nil) throws {
        if let opening {
            element(startingWith: opening).tap()
        } else {
            tap("Add photos or videos")
        }
        // WebKit's menu for a file input, then the system photo picker (out of process; its photos
        // are in the app's tree).
        let library = app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", "Photo Library")).firstMatch
        XCTAssertTrue(library.waitForExistence(timeout: 15), "Photo Library; \(String(app.debugDescription.prefix(5000)))")
        library.tap()
        let photo = app.descendants(matching: .any).matching(NSPredicate(format: "elementType == %d AND label BEGINSWITH %@", XCUIElement.ElementType.image.rawValue, "Photo")).firstMatch
        XCTAssertTrue(photo.waitForExistence(timeout: 30), "a photo in the picker; \(String(app.debugDescription.prefix(5000)))")
        // The picker's cells say they aren't hittable; tapped where they sit. The library's newest
        // photo (the one the script added) comes first.
        photo.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        Thread.sleep(forTimeInterval: 1)
        // Picking several at once: the picker's check (or "Add") confirms.
        let confirm = app.buttons.matching(NSPredicate(format: "label == %@ OR label == %@ OR label == %@", "Add", "Done", "Choose")).firstMatch
        if confirm.waitForExistence(timeout: 5) && confirm.isHittable {
            confirm.tap()
        } else {
            app.coordinate(withNormalizedOffset: CGVector(dx: 0.905, dy: 0.126)).tap()
        }
        Thread.sleep(forTimeInterval: 3)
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
        let title = try XCTUnwrap(settings["FLOW_TITLE"], "FLOW_TITLE")
        let text = try XCTUnwrap(settings["FLOW_TEXT"], "FLOW_TEXT")
        ready(showing: "a new letter")
        try pickTomorrow(in: "keep it sealed until")
        waitFor("no date, your partner can open it now", timeout: 10)
        type("title", title)
        typeArea("the letter", text)
        tap("Seal it")
        waitFor("sealed ♡", timeout: 30)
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
        tap("pull ur new note", timeout: 90)
        waitFor(String(text.prefix(24)), timeout: 30)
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

    // MARK: phase 5b: the shrine, decorated for each other; each person's chat look; a song

    /// The shrine (the app's home), decorated: the hero photo (the library's newest) in FLOW_FRAME,
    /// the look's background FLOW_BACKGROUND, the bio FLOW_TEXT and a note FLOW_PIN on the board.
    /// Each change is a sealed item and a notice for the partner; the page says so ("You …").
    func testDecorateShrine() throws {
        let bio = try XCTUnwrap(settings["FLOW_TEXT"], "FLOW_TEXT")
        let frame = try XCTUnwrap(settings["FLOW_FRAME"], "FLOW_FRAME")
        let background = try XCTUnwrap(settings["FLOW_BACKGROUND"], "FLOW_BACKGROUND")
        let note = try XCTUnwrap(settings["FLOW_PIN"], "FLOW_PIN")
        ready(showing: "OUR LITTLE SHRINE")
        // The hero photo, in its frame.
        tap("Add a hero photo")
        try pickPhoto(opening: "choose our photo")
        tapControl(frame, exactly: true)
        tap("put it up ♡")
        waitFor("You swapped the hero photo", timeout: 120)
        // The look.
        tap("decorate ♡")
        tapControl("look", exactly: true)
        tapControl(background, exactly: true)
        tap("redecorate ♡")
        waitFor("You redecorated", timeout: 60)
        // The bio.
        tap("write a few lines")
        typeArea("The bio", bio)
        tap("save the bio ♡")
        waitFor("You rewrote the bio", timeout: 60)
        waitFor(bio, timeout: 30)
        // A note on the board.
        tap("Pin something")
        typeArea("The pin", note)
        tap("pin it ♡")
        waitFor("You pinned something new", timeout: 60)
        waitFor(note, timeout: 30)
        report("FLOW-SHRINE-DECORATED yes")
    }

    /// On the other phone's shrine: what FLOW_PARTNER set (the photo, the bio FLOW_TEXT, the note
    /// FLOW_PIN) and their notices; a FLOW_REACT reaction on the bio's notice.
    func testShrineSees() throws {
        let bio = try XCTUnwrap(settings["FLOW_TEXT"], "FLOW_TEXT")
        let note = try XCTUnwrap(settings["FLOW_PIN"], "FLOW_PIN")
        let partner = try XCTUnwrap(settings["FLOW_PARTNER"], "FLOW_PARTNER")
        let reaction = try XCTUnwrap(settings["FLOW_REACT"], "FLOW_REACT")
        ready(showing: "OUR LITTLE SHRINE")
        waitFor("\(partner) rewrote the bio", timeout: 120)
        waitFor(bio, timeout: 60)
        waitFor(note, timeout: 60)
        waitFor("\(partner) swapped the hero photo", timeout: 30)
        // The hero photo, opened on this phone (its alt text: "<me> & <partner> together").
        let photo = app.webViews.images.matching(NSPredicate(format: "label ENDSWITH %@", "\(partner) together")).firstMatch
        XCTAssertTrue(photo.waitForExistence(timeout: 120), "the hero photo; showing: \(onScreen())")
        report("FLOW-SHRINE-SEEN yes")
        tapToggle("React \(reaction) to \(partner) rewrote the bio")
        Thread.sleep(forTimeInterval: 3)
        report("FLOW-SHRINE-REACTED yes")
    }

    /// Back on the decorating phone: the partner's FLOW_REACT on its notice.
    func testShrineSeesReaction() throws {
        let reaction = try XCTUnwrap(settings["FLOW_REACT"], "FLOW_REACT")
        ready(showing: "OUR LITTLE SHRINE")
        waitFor("their \(reaction)", timeout: 120)
        report("FLOW-SHRINE-REACTION yes")
    }

    /// In the chat: this person's own look, FLOW_THEME and FLOW_BUBBLE, picked in the look sheet
    /// (their `look` item), then the sheet closed.
    func testPickChatLook() throws {
        let theme = try XCTUnwrap(settings["FLOW_THEME"], "FLOW_THEME")
        let bubble = try XCTUnwrap(settings["FLOW_BUBBLE"], "FLOW_BUBBLE")
        ready(showing: "Message")
        tap("Chat design")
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

    /// The shrine's song: FLOW_SONG (an Apple Music link) pasted in the music tab, looked up on the
    /// phone (title, cover, preview); the shrine then offers to play it.
    func testAddSongLink() throws {
        let link = try XCTUnwrap(settings["FLOW_SONG"], "FLOW_SONG")
        ready(showing: "OUR LITTLE SHRINE")
        tap("add a song for the two of you")
        let field = app.webViews.textFields.matching(NSPredicate(format: "label BEGINSWITH %@ OR placeholderValue BEGINSWITH %@", "paste a song link", "Apple Music, Spotify")).firstMatch
        XCTAssertTrue(field.waitForExistence(timeout: 30), "the song link field; showing: \(onScreen())")
        field.tap()
        field.typeText(link)
        tapExactly("add")
        waitFor("You changed the song", timeout: 90)
        let play = app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Play ")).firstMatch
        XCTAssertTrue(play.waitForExistence(timeout: 60), "the song, ready to play; showing: \(onScreen())")
        report("FLOW-SONG-ADDED \(play.label.replacingOccurrences(of: " ", with: "_"))")
    }

    /// On the other phone's shrine: the song plays its 30-second preview (the button says "Pause …").
    func testPlaySong() throws {
        ready(showing: "OUR LITTLE SHRINE")
        let play = app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Play ")).firstMatch
        XCTAssertTrue(play.waitForExistence(timeout: 120), "the song; showing: \(onScreen())")
        reveal(play)
        play.tap()
        let pause = app.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Pause ")).firstMatch
        // "Pause …" only once the audio says it's playing (the preview: this phone has no Apple
        // Music subscription; the words "Playing a preview" are inside the button, under its label).
        XCTAssertTrue(pause.waitForExistence(timeout: 60), "the song playing; showing: \(onScreen())")
        report("FLOW-SONG-PLAYING preview")
        Thread.sleep(forTimeInterval: 4)
        XCTAssertTrue(pause.exists, "still playing after a few seconds")
        pause.tap()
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
        ready(showing: "until we meet")
        var text = screenText()
        let deadline = Date().addingTimeInterval(120)
        while !text.contains(showing) && Date() < deadline {
            RunLoop.current.run(until: Date().addingTimeInterval(2))
            text = screenText()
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
        ready(showing: "until we meet")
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
        tapToggle("GIFs")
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
        ready(showing: "until we meet")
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
        allowSystemAlerts()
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
    }

    private func type(_ field: String, _ text: String) {
        let input = app.webViews.textFields[field]
        XCTAssertTrue(input.waitForExistence(timeout: 30), "the “\(field)” field; showing: \(onScreen())")
        input.tap()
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
