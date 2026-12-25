import UIKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    func application(_ application: UIApplication,
                     didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        CheckIn.shared.activate()
        return true
    }
}

final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    private let page = PageViewController(startURL: AppConfig.startURL)

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let scene = scene as? UIWindowScene else { return }
        let window = UIWindow(windowScene: scene)
        window.rootViewController = page
        self.window = window
        window.makeKeyAndVisible()
        AppLock.shared.attach(to: scene)
        page.open(path: options.shortcutItem?.type)
        #if DEBUG
        // Settings needs a signed-in member, so tests open this screen directly.
        if ProcessInfo.processInfo.environment["BLUE_DATE_SCREEN"] == "features" { Router.shared.open(.features) }
        #endif
        Router.shared.handler = { [page] in page.open($0) }
    }

    func sceneDidBecomeActive(_ scene: UIScene) { AppLock.shared.didBecomeActive() }
    func sceneWillResignActive(_ scene: UIScene) { AppLock.shared.willResignActive() }
    func sceneDidEnterBackground(_ scene: UIScene) { AppLock.shared.didEnterBackground() }

    func windowScene(_ windowScene: UIWindowScene, performActionFor shortcutItem: UIApplicationShortcutItem,
                     completionHandler: @escaping (Bool) -> Void) {
        page.open(path: shortcutItem.type)
        completionHandler(true)
    }
}

enum AppConfig {
    /// The hosted beta from Info.plist. Debug builds can point at a local server instead.
    static var startURL: URL {
        #if DEBUG
        if let override = ProcessInfo.processInfo.environment["BLUE_DATE_URL"], let url = URL(string: override) {
            return url
        }
        #endif
        guard let value = Bundle.main.object(forInfoDictionaryKey: "BDStartURL") as? String,
              let url = URL(string: value) else { fatalError("BDStartURL is missing from Info.plist") }
        return url
    }
}
