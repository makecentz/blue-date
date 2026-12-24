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

    func testOfflineShowsRetry() {
        let app = launch("http://localhost:1/")
        let retry = app.buttons["Try again"]
        XCTAssertTrue(retry.waitForExistence(timeout: 30))
        capture("offline")
        retry.tap()
        XCTAssertTrue(retry.waitForExistence(timeout: 30))
    }
}
