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
        let shot = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        shot.name = name
        shot.lifetime = .keepAlways
        add(shot)
    }

    func testWelcome() {
        let app = launch("http://localhost:3100/")
        XCTAssertTrue(app.webViews.links.firstMatch.waitForExistence(timeout: 30))
        capture("welcome")
    }

    func testSignInFormWorksWithTheKeyboard() {
        let app = launch("http://localhost:3100/login")
        XCTAssertTrue(app.webViews.staticTexts["Welcome back"].waitForExistence(timeout: 30))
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
        XCTAssertTrue(app.webViews.staticTexts["Deluxe"].firstMatch.waitForExistence(timeout: 30))
        capture("plans")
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
        retry.tap()
        XCTAssertTrue(retry.waitForExistence(timeout: 30))
    }
}
