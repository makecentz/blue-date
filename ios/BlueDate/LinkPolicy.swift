import Foundation

/// Decides where a top-level page may open, so only Blue Date and Stripe load inside the app.
struct LinkPolicy {
    enum Destination {
        /// Load in the app.
        case app
        /// Show in a Safari sheet, which doesn't share the member's session.
        case safari
        /// Hand to iOS, such as Phone or Mail.
        case system
        case blocked
    }

    static let stripeHosts: Set<String> = ["checkout.stripe.com", "billing.stripe.com", "verify.stripe.com"]

    let site: URL

    func isSite(_ url: URL?) -> Bool {
        guard let url else { return false }
        return url.scheme == site.scheme && url.host == site.host && url.port == site.port
    }

    /// - Parameter current: The page showing now. Payment steps such as bank approval can leave
    ///   Stripe's own hosts, so any https page may follow once the member is in a Stripe flow.
    func destination(for url: URL, from current: URL?) -> Destination {
        if isSite(url) || url.absoluteString == "about:blank" { return .app }
        switch url.scheme {
        case "https":
            let inStripeFlow = current?.scheme == "https" && !isSite(current)
            return inStripeFlow || Self.stripeHosts.contains(url.host ?? "") ? .app : .safari
        case "mailto", "tel":
            return .system
        default:
            return .blocked
        }
    }
}
