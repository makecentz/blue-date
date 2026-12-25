import EventKit
import XCTest
@testable import BlueDate

final class BridgeTests: XCTestCase {
    func testReadsMessagesFromThePage() throws {
        let date = ["title": "Coffee", "venue": "Main St Cafe", "starts": "2027-01-02T18:30:00+00:00"]
        let details = DateDetails(title: "Coffee", venue: "Main St Cafe", starts: Date(timeIntervalSince1970: 1_798_914_600))
        XCTAssertEqual(BridgeMessage(date.merging(["type": "calendar"]) { $1 }), .calendar(details))
        XCTAssertEqual(BridgeMessage(date.merging(["type": "checkIn", "starts": "2027-01-02T18:30:00.000Z"]) { $1 }), .checkIn(details))
        XCTAssertEqual(BridgeMessage(["type": "checkIn"]), .checkIn(nil))
        XCTAssertEqual(BridgeMessage(["type": "features"]), .features)
        XCTAssertEqual(BridgeMessage(["type": "haptic", "style": "success"]), .success)
    }

    func testIgnoresMalformedMessages() {
        XCTAssertNil(BridgeMessage("features"))
        XCTAssertNil(BridgeMessage(["type": "unknown"]))
        XCTAssertNil(BridgeMessage(["type": "calendar", "title": "Coffee", "venue": "Cafe", "starts": "soon"]))
    }

    func testCalendarEventHasAReminder() {
        let details = DateDetails(title: "Coffee", venue: "Cafe", starts: .now)
        let event = details.event(in: EKEventStore())
        XCTAssertEqual(event.location, "Cafe")
        XCTAssertEqual(event.alarms?.first?.relativeOffset, -1800)
    }

    @MainActor
    func testSuggestedCheckInIsNeverInThePast() {
        let now = Date(timeIntervalSince1970: 1_798_914_600)
        let later = DateDetails(title: "", venue: "", starts: now + 7200)
        XCTAssertEqual(CheckInView.suggestedTime(for: later, now: now), now + 10800)
        let past = DateDetails(title: "", venue: "", starts: now - 86400)
        XCTAssertEqual(CheckInView.suggestedTime(for: past, now: now), now + 300)
    }

    @MainActor
    func testRequestsWaitForTheScreen() {
        let router = Router()
        var opened: [Route] = []
        router.open(.path("/likes"))
        router.handler = { opened.append($0) }
        router.open(.checkIn)
        XCTAssertEqual(opened, [.path("/likes"), .checkIn])
    }
}
