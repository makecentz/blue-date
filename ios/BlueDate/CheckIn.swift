import SwiftUI
import UserNotifications

/// A reminder on this iPhone that asks whether a date is going OK. Nothing leaves the phone
/// unless the member shares it.
@MainActor
@Observable
final class CheckIn: NSObject, UNUserNotificationCenterDelegate {
    static let shared = CheckIn()
    private static let key = "checkInAt"
    private static let requests = ["check-in", "check-in-again"]
    private static let safe = "safe"
    static let followUp: TimeInterval = 15 * 60

    private(set) var due = UserDefaults.standard.object(forKey: key) as? Date

    /// Call once at launch, before a notification can be delivered.
    func activate() {
        let center = UNUserNotificationCenter.current()
        center.delegate = self
        center.setNotificationCategories([
            UNNotificationCategory(identifier: "check-in", actions: [
                UNNotificationAction(identifier: Self.safe, title: "I’m OK", options: .authenticationRequired),
            ], intentIdentifiers: []),
        ])
    }

    /// - Returns: A message when the reminder couldn't be set.
    func start(at date: Date) async -> String? {
        let center = UNUserNotificationCenter.current()
        guard (try? await center.requestAuthorization(options: [.alert, .sound])) == true else {
            return "Allow notifications for Blue Date in iPhone Settings, then try again."
        }
        // The lock screen shows only this, never who or where.
        let content = UNMutableNotificationContent()
        content.title = "Are you OK?"
        content.body = "Tap to check in."
        content.sound = .default
        content.categoryIdentifier = "check-in"
        content.interruptionLevel = .active
        do {
            for (id, time) in zip(Self.requests, [date, date + Self.followUp]) {
                let trigger = UNTimeIntervalNotificationTrigger(timeInterval: max(1, time.timeIntervalSinceNow), repeats: false)
                try await center.add(UNNotificationRequest(identifier: id, content: content, trigger: trigger))
            }
        } catch {
            finish()
            return "The check-in couldn’t be set. Try again."
        }
        due = date
        UserDefaults.standard.set(date, forKey: Self.key)
        return nil
    }

    func finish() {
        due = nil
        UserDefaults.standard.removeObject(forKey: Self.key)
        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers: Self.requests)
        center.removeDeliveredNotifications(withIdentifiers: Self.requests)
    }

    nonisolated func userNotificationCenter(_ center: UNUserNotificationCenter,
                                            willPresent notification: UNNotification) async -> UNNotificationPresentationOptions {
        [.banner, .sound]
    }

    nonisolated func userNotificationCenter(_ center: UNUserNotificationCenter,
                                            didReceive response: UNNotificationResponse) async {
        let action = response.actionIdentifier
        await MainActor.run {
            if action == Self.safe { finish() } else { Router.shared.open(.checkIn) }
        }
    }
}

struct CheckInView: View {
    let details: DateDetails?
    private let checkIn = CheckIn.shared
    @State private var time: Date
    @State private var problem: String?
    @State private var isSaving = false
    @Environment(\.dismiss) private var dismiss

    init(details: DateDetails?) {
        self.details = details
        _time = State(initialValue: Self.suggestedTime(for: details, now: .now))
    }

    /// An hour into the date, or two hours from now without one.
    static func suggestedTime(for details: DateDetails?, now: Date) -> Date {
        let suggested = details.map { $0.starts + 60 * 60 } ?? now + 2 * 60 * 60
        return max(suggested, now + 5 * 60)
    }

    var plan: String {
        guard let details else { return "I’m going on a date. Can you check in with me around \(time.formatted(date: .omitted, time: .shortened))?" }
        return "I’m meeting someone at \(details.venue) on \(details.starts.formatted(date: .abbreviated, time: .shortened)). "
            + "Can you check in with me around \(time.formatted(date: .omitted, time: .shortened))?"
    }

    var body: some View {
        NavigationStack {
            Form {
                if let due = checkIn.due { active(due) } else { setup }
                SwiftUI.Section {
                    Link("Call 911", destination: URL(string: "tel:911")!).foregroundStyle(.red)
                } footer: {
                    Text("Blue Date doesn’t track your location or contact anyone for you.")
                }
            }
            .navigationTitle("Date check-in")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .confirmationAction) { Button("Done") { dismiss() } } }
        }
        .tint(Color(brandBlue))
    }

    @ViewBuilder private var setup: some View {
        SwiftUI.Section {
            DatePicker("Ask me at", selection: $time, in: Date.now...)
            Button(isSaving ? "Setting…" : "Set check-in") {
                isSaving = true
                Task {
                    problem = await checkIn.start(at: time)
                    isSaving = false
                }
            }
            .disabled(isSaving)
            if let problem { Text(problem).foregroundStyle(.red) }
        } footer: {
            Text("Your iPhone will ask if you’re OK, and again 15 minutes later if you don’t answer.")
        }
        SwiftUI.Section("Tell someone you trust") {
            Text(plan)
            ShareLink("Share my plan", item: plan)
        }
    }

    @ViewBuilder private func active(_ due: Date) -> some View {
        SwiftUI.Section {
            LabeledContent("We’ll ask at", value: due.formatted(date: .abbreviated, time: .shortened))
            Button("I’m OK, end check-in") { checkIn.finish() }
        }
        SwiftUI.Section("Tell someone you trust") {
            ShareLink("Share “I’m safe”", item: "Just checking in. I’m safe.")
            ShareLink("Ask for a call", item: "Can you call me now, please?")
        }
    }
}
