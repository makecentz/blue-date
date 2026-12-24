import LocalAuthentication
import SwiftUI
import UIKit

/// Optional Face ID, Touch ID or passcode lock. Also hides the app in the app switcher while it is on.
@MainActor
@Observable
final class AppLock {
    static let shared = AppLock()
    private static let key = "appLock"

    private(set) var isOn = UserDefaults.standard.bool(forKey: key)
    private(set) var isLocked: Bool
    private var isAsking = false
    @ObservationIgnored private var shield: UIWindow?

    private init() { isLocked = UserDefaults.standard.bool(forKey: Self.key) }

    /// Both directions need the owner, so nobody holding an unlocked phone can switch it off.
    /// - Returns: A message when the lock couldn't be changed.
    func set(_ on: Bool) async -> String? {
        var reason: NSError?
        guard LAContext().canEvaluatePolicy(.deviceOwnerAuthentication, error: &reason) else {
            return "Set a passcode in iPhone Settings first."
        }
        guard await confirmOwner(on ? "Turn on the Blue Date lock" : "Turn off the Blue Date lock") else { return nil }
        isOn = on
        UserDefaults.standard.set(on, forKey: Self.key)
        return nil
    }

    func attach(to scene: UIWindowScene) {
        let window = UIWindow(windowScene: scene)
        window.windowLevel = .alert + 1
        window.rootViewController = UIHostingController(rootView: LockView(lock: self))
        window.isHidden = !isLocked
        shield = window
    }

    func willResignActive() {
        // Face ID's own prompt also makes the app inactive.
        if isOn && !isAsking { shield?.isHidden = false }
    }

    func didEnterBackground() {
        if isOn { isLocked = true }
    }

    func didBecomeActive() {
        if isLocked { Task { await unlock() } } else { shield?.isHidden = true }
    }

    func unlock() async {
        guard isLocked, !isAsking else { return }
        // Someone who removes their passcode afterwards must not be locked out of the app.
        let canAsk = LAContext().canEvaluatePolicy(.deviceOwnerAuthentication, error: nil)
        if canAsk {
            guard await confirmOwner("Unlock Blue Date") else { return }
        }
        isLocked = false
        shield?.isHidden = true
    }

    private func confirmOwner(_ reason: String) async -> Bool {
        isAsking = true
        defer { isAsking = false }
        return (try? await LAContext().evaluatePolicy(.deviceOwnerAuthentication, localizedReason: reason)) ?? false
    }
}

private struct LockView: View {
    let lock: AppLock

    var body: some View {
        ZStack {
            Color.white.ignoresSafeArea()
            Image("LaunchLogo").accessibilityLabel("Blue Date")
            if lock.isLocked {
                Button("Unlock") { Task { await lock.unlock() } }
                    .buttonStyle(.borderedProminent)
                    .buttonBorderShape(.capsule)
                    .controlSize(.large)
                    .frame(maxHeight: .infinity, alignment: .bottom)
                    .padding(.bottom, 48)
            }
        }
        .tint(Color(brandBlue))
        .environment(\.colorScheme, .light)
    }
}
