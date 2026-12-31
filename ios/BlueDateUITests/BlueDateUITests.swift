import XCTest

/// Runs against a local site at localhost:3100. See ios/README.md.
final class BlueDateUITests: XCTestCase {
    override func setUp() { continueAfterFailure = false }

    private func launch(_ url: String) -> XCUIApplication {
        let app = XCUIApplication()
        app.launchEnvironment["BLUE_DATE_URL"] = url
        app.launch()
        return app
    }

    private func capture(_ name: String) {
        // WebKit exposes controls to XCTest before it paints the first frame.
        // Allow the photos to decode, then capture two consecutive stable frames.
        // Animated screens still get a capture when the sampling window ends.
        var frame = XCUIScreen.main.screenshot()
        let start = ProcessInfo.processInfo.systemUptime
        repeat {
            Thread.sleep(forTimeInterval: 0.5)
            let next = XCUIScreen.main.screenshot()
            let elapsed = ProcessInfo.processInfo.systemUptime - start
            let settled = elapsed >= 2 && frame.pngRepresentation == next.pngRepresentation
            frame = next
            if settled || elapsed >= 6 { break }
        } while true
        let shot = XCTAttachment(screenshot: frame)
        shot.name = name
        shot.lifetime = .keepAlways
        add(shot)
    }

    private func reveal(_ element: XCUIElement, in app: XCUIApplication,
                        file: StaticString = #filePath, line: UInt = #line) {
        XCTAssertTrue(element.waitForExistence(timeout: 45), "Missing \(element)", file: file, line: line)
        for _ in 0..<5 where !element.isHittable {
            if element.frame.midY < app.frame.midY { app.swipeDown() }
            else { app.swipeUp() }
        }
        XCTAssertTrue(element.isHittable, "Offscreen \(element)", file: file, line: line)
    }

    func testWelcome() {
        let app = launch("http://localhost:3100/")
        let join = app.webViews.links["Join for free"].firstMatch
        XCTAssertTrue(join.waitForExistence(timeout: 30))
        capture("welcome")
        join.tap()
        XCTAssertTrue(app.webViews.buttons["Send confirmation email"].waitForExistence(timeout: 20))
        capture("signup")
        let signIn = app.webViews.links["Sign in"].firstMatch
        reveal(signIn, in: app)
        signIn.tap()
        XCTAssertTrue(app.webViews.buttons["Send sign-in email"].waitForExistence(timeout: 20))
    }

    func testSignInFormWorksWithTheKeyboard() {
        let app = launch("http://localhost:3100/login")
        XCTAssertTrue(app.webViews.buttons["Send sign-in email"].waitForExistence(timeout: 30))
        XCTAssertGreaterThan(app.webViews.firstMatch.frame.minY, app.frame.minY)
        capture("sign-in")
        let email = app.webViews.textFields.firstMatch
        email.tap()
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 10))
        email.typeText("test@example.com")
        XCTAssertEqual(email.value as? String, "test@example.com")
        XCTAssertLessThanOrEqual(email.frame.maxY, app.keyboards.firstMatch.frame.minY)
        capture("sign-in-keyboard")
    }

    func testPlans() {
        let app = launch("http://localhost:3100/pricing")
        // WebKit exposes the plan buttons with aria-pressed as switches.
        let plans = app.webViews.switches
        XCTAssertTrue(plans["Deluxe"].waitForExistence(timeout: 30))
        XCTAssertTrue(app.webViews.staticTexts["Chat with your matches. Swipe without limits."].exists)
        capture("plans")
        plans["VIP"].tap()
        XCTAssertTrue(app.webViews.staticTexts["Browse privately and get priority in matching."].waitForExistence(timeout: 10))
        capture("vip")
        plans["Free"].tap()
        XCTAssertTrue(app.webViews.staticTexts["Browse and match."].waitForExistence(timeout: 10))
        capture("free")
    }

    func testDemoFromMatchToDate() {
        let app = launch("http://localhost:3100/#app-tour")
        let buttons = app.webViews.buttons
        let discover = buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Preview Discover")).firstMatch
        reveal(discover, in: app)
        discover.tap()
        let like = buttons["Like Maya in demo"]
        reveal(like, in: app)
        like.tap()
        let chat = buttons["Send a message"]
        reveal(chat, in: app)
        capture("match")
        chat.tap()
        let plan = buttons["Find a time"]
        reveal(plan, in: app)
        capture("chat-demo")
        plan.tap()
        let finish = buttons["Back to Discover"]
        reveal(finish, in: app)
        capture("plan-demo")
        finish.tap()
        XCTAssertTrue(like.waitForExistence(timeout: 10))
    }

    func testDashboard() {
        let app = launch("http://localhost:3100/ios-test")
        XCTAssertTrue(app.webViews.links["Plan a date"].firstMatch.waitForExistence(timeout: 30))
        XCTAssertTrue(app.webViews.links["Local events"].firstMatch.waitForExistence(timeout: 10))
        capture("dashboard")
    }

    func testPracticeSwipes() {
        let app = launch("http://localhost:3100/ios-test?swipe=1")
        let buttons = app.webViews.buttons
        XCTAssertTrue(buttons["Like"].waitForExistence(timeout: 30))
        capture("discover")
        // Stay away from iOS's edge-based back navigation gesture.
        let left = app.coordinate(withNormalizedOffset: CGVector(dx: 0.23, dy: 0.5))
        let right = app.coordinate(withNormalizedOffset: CGVector(dx: 0.77, dy: 0.5))
        left.press(forDuration: 0.12, thenDragTo: right)
        let resume = buttons["Keep practicing"]
        XCTAssertTrue(resume.waitForExistence(timeout: 10))
        let close = buttons["Close match"]
        XCTAssertTrue(close.isHittable)
        XCTAssertGreaterThanOrEqual(close.frame.minY, app.webViews.firstMatch.frame.minY)
        capture("mutual-like")
        resume.tap()
        XCTAssertTrue(buttons["Pass"].waitForExistence(timeout: 10))
        right.press(forDuration: 0.12, thenDragTo: left)
        // The visual counter is three text nodes. Assert the active profile announcement instead.
        XCTAssertTrue(app.webViews.staticTexts["Claire, 32. 1 left."].waitForExistence(timeout: 10))
        capture("after-pass")
        buttons["Reset demo"].tap()
        XCTAssertTrue(app.webViews.staticTexts["Maya, 30. 3 left."].waitForExistence(timeout: 10))
        buttons["Exit demo"].tap()
        XCTAssertTrue(app.webViews.links["Plan a date"].firstMatch.waitForExistence(timeout: 10))
    }

    func testSafetyPageOpensTheCheckIn() {
        let app = launch("http://localhost:3100/safety")
        let button = app.webViews.buttons["Set a date check-in"]
        XCTAssertTrue(button.waitForExistence(timeout: 30))
        for _ in 0..<8 where !button.isHittable { app.swipeUp() }
        button.tap()
        XCTAssertTrue(app.navigationBars["Date check-in"].waitForExistence(timeout: 10))
        capture("check-in")
        app.buttons["Set check-in"].tap()
        let allow = XCUIApplication(bundleIdentifier: "com.apple.springboard").buttons["Allow"]
        if allow.waitForExistence(timeout: 5) { allow.tap() }
        let finish = app.buttons["I’m OK, end check-in"]
        XCTAssertTrue(finish.waitForExistence(timeout: 10))
        capture("check-in-active")
        finish.tap()
        XCTAssertTrue(app.buttons["Set check-in"].waitForExistence(timeout: 10))
    }

    func testIPhoneFeatures() {
        let app = XCUIApplication()
        app.launchEnvironment = ["BLUE_DATE_URL": "http://localhost:3100/", "BLUE_DATE_SCREEN": "features"]
        app.launch()
        XCTAssertTrue(app.switches["Lock with Face ID"].waitForExistence(timeout: 30))
        capture("iphone-features")
    }

    func testOfflineShowsRetry() {
        let app = launch("http://localhost:3999/")
        let retry = app.buttons["Try again"]
        XCTAssertTrue(retry.waitForExistence(timeout: 30))
        capture("offline")
        XCUIDevice.shared.orientation = .landscapeLeft
        defer { XCUIDevice.shared.orientation = .portrait }
        XCTAssertTrue(retry.isHittable)
        XCTAssertTrue(app.frame.contains(retry.frame))
        capture("offline-landscape")
        retry.tap()
        XCTAssertTrue(retry.waitForExistence(timeout: 30))
        XCTAssertTrue(app.staticTexts["Can’t connect"].exists)
    }
}
