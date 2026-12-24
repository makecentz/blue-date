import XCTest
@testable import BlueDate

final class LinkPolicyTests: XCTestCase {
    private let policy = LinkPolicy(site: URL(string: "https://beta.example/discover")!)
    private let home = URL(string: "https://beta.example/home")!

    private func destination(_ url: String, from current: URL? = nil) -> LinkPolicy.Destination {
        policy.destination(for: URL(string: url)!, from: current ?? home)
    }

    func testBlueDatePagesStayInTheApp() {
        XCTAssertEqual(destination("https://beta.example/matches/1?x=2"), .app)
    }

    func testLookalikeOriginsLeaveTheApp() {
        XCTAssertEqual(destination("https://beta.example.evil.test/"), .safari)
        XCTAssertEqual(destination("https://beta.example@evil.test/"), .safari)
        XCTAssertEqual(destination("https://beta.example:444/"), .safari)
        XCTAssertEqual(destination("http://beta.example/"), .blocked)
        XCTAssertEqual(destination("https://checkout.stripe.com.evil.test/"), .safari)
    }

    func testStripeStepsStayInTheApp() {
        for host in LinkPolicy.stripeHosts {
            XCTAssertEqual(destination("https://\(host)/session"), .app)
        }
        let checkout = URL(string: "https://checkout.stripe.com/c/pay")!
        XCTAssertEqual(destination("https://bank.example/approve", from: checkout), .app)
        XCTAssertEqual(destination("https://bank.example/approve"), .safari)
    }

    func testOtherSchemes() {
        XCTAssertEqual(destination("tel:911"), .system)
        XCTAssertEqual(destination("mailto:help@beta.example"), .system)
        XCTAssertEqual(destination("javascript:alert(1)"), .blocked)
        XCTAssertEqual(destination("file:///etc/hosts"), .blocked)
    }

    func testTheBundledStartPageIsSecure() throws {
        let value = try XCTUnwrap(Bundle.main.object(forInfoDictionaryKey: "BDStartURL") as? String)
        XCTAssertEqual(URL(string: value)?.scheme, "https")
    }
}
