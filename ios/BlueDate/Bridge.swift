import EventKit
import Foundation

/// What a Blue Date page can ask the app to do. Keep in step with src/lib/iphone.ts.
enum BridgeMessage: Equatable {
    case tap
    case success
    case calendar(DateDetails)
    case checkIn(DateDetails?)
    case features

    init?(_ body: Any) {
        guard let body = body as? [String: Any], let type = body["type"] as? String else { return nil }
        switch type {
        case "haptic":
            self = body["style"] as? String == "success" ? .success : .tap
        case "calendar":
            guard let details = DateDetails(body) else { return nil }
            self = .calendar(details)
        case "checkIn":
            self = .checkIn(DateDetails(body))
        case "features":
            self = .features
        default:
            return nil
        }
    }
}

struct DateDetails: Equatable {
    let title: String
    let venue: String
    let starts: Date

    init(title: String, venue: String, starts: Date) {
        self.title = title
        self.venue = venue
        self.starts = starts
    }

    init?(_ body: [String: Any]) {
        guard let title = body["title"] as? String, let venue = body["venue"] as? String,
              let starts = (body["starts"] as? String).flatMap(Self.date) else { return nil }
        self.init(title: title, venue: venue, starts: starts)
    }

    /// Postgres sends fractional seconds only when there are some.
    private static func date(_ text: String) -> Date? {
        (try? Date(text, strategy: .iso8601)) ?? (try? Date(text, strategy: Date.ISO8601FormatStyle(includingFractionalSeconds: true)))
    }

    func event(in store: EKEventStore) -> EKEvent {
        let event = EKEvent(eventStore: store)
        event.title = title
        event.location = venue
        event.startDate = starts
        event.endDate = starts.addingTimeInterval(60 * 60)
        event.addAlarm(EKAlarm(relativeOffset: -30 * 60))
        return event
    }
}
