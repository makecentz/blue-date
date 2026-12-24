import AppIntents
import Foundation

enum Route: Equatable {
    case path(String)
    case checkIn
    case features
}

/// Carries requests from Siri, shortcuts and notifications to the screen, which may not exist yet.
@MainActor
final class Router {
    static let shared = Router()
    private var waiting: Route?
    var handler: ((Route) -> Void)? {
        didSet {
            guard let handler, let route = waiting else { return }
            waiting = nil
            handler(route)
        }
    }

    func open(_ route: Route) {
        if let handler { handler(route) } else { waiting = route }
    }
}

enum AppSection: String, AppEnum {
    case messages, likes, plans

    static let typeDisplayRepresentation: TypeDisplayRepresentation = "Section"
    static let caseDisplayRepresentations: [AppSection: DisplayRepresentation] = [
        .messages: "Messages", .likes: "Likes", .plans: "Plans",
    ]

    var path: String {
        switch self {
        case .messages: "/matches"
        case .likes: "/likes"
        case .plans: "/plans"
        }
    }
}

struct OpenSection: AppIntent {
    static let title: LocalizedStringResource = "Open Blue Date"
    static let openAppWhenRun = true

    @Parameter(title: "Section") var section: AppSection

    @MainActor
    func perform() async throws -> some IntentResult {
        Router.shared.open(.path(section.path))
        return .result()
    }
}

struct StartCheckIn: AppIntent {
    static let title: LocalizedStringResource = "Set a Date Check-In"
    static let openAppWhenRun = true

    @MainActor
    func perform() async throws -> some IntentResult {
        Router.shared.open(.checkIn)
        return .result()
    }
}

struct BlueDateShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(intent: OpenSection(),
                    phrases: ["Open my \(\.$section) in \(.applicationName)", "Show \(.applicationName) \(\.$section)"],
                    shortTitle: "Open Blue Date", systemImageName: "heart")
        AppShortcut(intent: StartCheckIn(),
                    phrases: ["Set a date check-in with \(.applicationName)", "Start a \(.applicationName) check-in"],
                    shortTitle: "Date Check-In", systemImageName: "checkmark.shield")
    }
}
