import EventKitUI
import SafariServices
import SwiftUI
import UIKit
import WebKit

/// Runs the Blue Date web app full screen and supplies the parts iOS expects from an app.
final class PageViewController: UIViewController {
    private let startURL: URL
    private let policy: LinkPolicy
    private let webView: WKWebView
    private let awayBar = AwayBar()
    private let cover = CoverView()
    private var requestedURL: URL?
    private var downloads: [ObjectIdentifier: URL] = [:]
    private var darkPage = false { didSet { updateStatusArea() } }
    private var urlObservation: NSKeyValueObservation?

    init(startURL: URL) {
        self.startURL = startURL
        policy = LinkPolicy(site: startURL)
        let configuration = WKWebViewConfiguration()
        // Calls and voice messages play in the page, including the other person's audio.
        configuration.allowsInlineMediaPlayback = true
        configuration.mediaTypesRequiringUserActionForPlayback = []
        configuration.userContentController.addUserScript(
            WKUserScript(source: Self.themeScript, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
        webView = WKWebView(frame: .zero, configuration: configuration)
        super.init(nibName: nil, bundle: nil)
        configuration.userContentController.add(WeakMessageHandler(self), name: "theme")
        configuration.userContentController.add(WeakMessageHandler(self), name: "blueDate")
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError() }

    override var preferredStatusBarStyle: UIStatusBarStyle {
        darkPage && awayBar.isHidden ? .lightContent : .darkContent
    }

    private func updateStatusArea() {
        viewIfLoaded?.backgroundColor = darkPage && awayBar.isHidden
            ? UIColor(red: 0x0B / 255, green: 0x14 / 255, blue: 0x27 / 255, alpha: 1)
            : UIColor(named: "LaunchBackground")
        setNeedsStatusBarAppearanceUpdate()
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        updateStatusArea()
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.allowsBackForwardNavigationGestures = true
        // The site pads for the home indicator. Keep scrollable content and modal controls below the status bar.
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        #if DEBUG
        webView.isInspectable = true
        #endif

        awayBar.isHidden = true
        awayBar.onReturn = { [weak self] in self?.open(path: "/account") }
        cover.onRetry = { [weak self] in self?.retry() }

        let stack = UIStackView(arrangedSubviews: [awayBar, webView])
        stack.axis = .vertical
        for subview in [stack, cover] {
            subview.translatesAutoresizingMaskIntoConstraints = false
            view.addSubview(subview)
        }
        // Shrink the page above the keyboard so the chat composer stays visible.
        view.keyboardLayoutGuide.usesBottomSafeArea = false
        NSLayoutConstraint.activate([
            stack.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            stack.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor),
            stack.trailingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.trailingAnchor),
            stack.bottomAnchor.constraint(equalTo: view.keyboardLayoutGuide.topAnchor),
            cover.topAnchor.constraint(equalTo: view.topAnchor),
            cover.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            cover.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            cover.bottomAnchor.constraint(equalTo: view.bottomAnchor),
        ])
        urlObservation = webView.observe(\.url) { [weak self] _, _ in
            MainActor.assumeIsolated { self?.updateAwayBar() }
        }
    }

    /// Opens a path on the site, or the start page when there is none.
    func open(path: String?) {
        loadViewIfNeeded()
        load(path.flatMap { URL(string: $0, relativeTo: startURL)?.absoluteURL } ?? startURL)
    }

    func open(_ route: Route) {
        switch route {
        case .path(let path): open(path: path)
        case .checkIn: show(CheckInView(details: nil))
        case .features: show(FeaturesView())
        }
    }

    private func show(_ screen: some View) {
        show(controller: UIHostingController(rootView: screen))
    }

    /// Replaces any sheet that is already open.
    private func show(controller: UIViewController) {
        loadViewIfNeeded()
        if presentedViewController != nil { dismiss(animated: false) }
        present(controller, animated: true)
    }

    private func handle(_ message: BridgeMessage) {
        switch message {
        case .tap:
            UIImpactFeedbackGenerator(style: .light).impactOccurred()
        case .success:
            UINotificationFeedbackGenerator().notificationOccurred(.success)
        case .calendar(let details):
            let store = EKEventStore()
            let editor = EKEventEditViewController()
            editor.eventStore = store
            editor.event = details.event(in: store)
            editor.editViewDelegate = self
            show(controller: editor)
        case .checkIn(let details):
            show(CheckInView(details: details))
        case .features:
            show(FeaturesView())
        }
    }

    private func load(_ url: URL) {
        requestedURL = url
        webView.load(URLRequest(url: url))
    }

    private func retry() {
        cover.showLoading()
        load(requestedURL ?? startURL)
    }

    private func updateAwayBar() {
        let away = webView.url.map { $0.scheme == "https" && !policy.isSite($0) } ?? false
        awayBar.host = webView.url?.host
        awayBar.isHidden = !away
        updateStatusArea()
    }

    private func openOutside(_ url: URL, _ destination: LinkPolicy.Destination) {
        switch destination {
        case .safari where presentedViewController == nil:
            present(SFSafariViewController(url: url), animated: true)
        case .system:
            UIApplication.shared.open(url)
        default:
            break
        }
    }

    private func showFailure(_ error: Error) {
        let error = error as NSError
        // Replaced and redirected loads also report as errors.
        if error.domain == NSURLErrorDomain && error.code == NSURLErrorCancelled { return }
        if error.domain == "WebKitErrorDomain" && error.code == 102 { return }
        darkPage = false
        cover.showFailure()
    }

    /// Public headers are light. Match the clock to the active member theme.
    private static let themeScript = """
    (() => {
      let last;
      const report = () => {
        const dark = !!document.querySelector('.member[data-theme="dark"]');
        if (dark !== last) webkit.messageHandlers.theme.postMessage(last = dark);
      };
      new MutationObserver(report).observe(document.documentElement,
        { subtree: true, childList: true, attributes: true, attributeFilter: ["data-theme"] });
      report();
    })();
    """
}

extension PageViewController: WKNavigationDelegate {
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void) {
        // Embedded frames belong to the page. New windows go to createWebViewWith.
        guard let url = navigationAction.request.url, navigationAction.targetFrame?.isMainFrame == true else {
            return decisionHandler(.allow)
        }
        if navigationAction.shouldPerformDownload, policy.isSite(webView.url) { return decisionHandler(.download) }
        let destination = policy.destination(for: url, from: webView.url)
        if destination == .app {
            if navigationAction.request.httpMethod == "GET" { requestedURL = url }
            return decisionHandler(.allow)
        }
        decisionHandler(.cancel)
        openOutside(url, destination)
    }

    func webView(_ webView: WKWebView, decidePolicyFor navigationResponse: WKNavigationResponse,
                 decisionHandler: @escaping @MainActor (WKNavigationResponsePolicy) -> Void) {
        decisionHandler(navigationResponse.canShowMIMEType ? .allow : .download)
    }

    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) {
        download.delegate = self
    }

    func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) {
        download.delegate = self
    }

    func webView(_ webView: WKWebView, didCommit navigation: WKNavigation!) {
        cover.isHidden = true
        darkPage = false
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        showFailure(error)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        // iOS can reclaim the page while the app is in the background.
        retry()
    }
}

extension PageViewController: WKUIDelegate {
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = navigationAction.request.url {
            let destination = policy.destination(for: url, from: webView.url)
            if destination == .app {
                webView.load(navigationAction.request)
            } else {
                openOutside(url, destination)
            }
        }
        return nil
    }

    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin,
                 initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType,
                 decisionHandler: @escaping @MainActor (WKPermissionDecision) -> Void) {
        // iOS still shows its own camera and microphone prompt the first time.
        let trusted = frame.isMainFrame && (policy.isSite(webView.url) || webView.url?.host == "verify.stripe.com")
        decisionHandler(trusted ? .grant : .deny)
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping @MainActor () -> Void) {
        ask(message, buttons: [("OK", .default, { completionHandler() })], ifBusy: { completionHandler() })
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping @MainActor (Bool) -> Void) {
        ask(message, buttons: [
            ("Cancel", .cancel, { completionHandler(false) }),
            ("OK", .default, { completionHandler(true) }),
        ], ifBusy: { completionHandler(false) })
    }

    private func ask(_ message: String, buttons: [(String, UIAlertAction.Style, @MainActor () -> Void)],
                     ifBusy: () -> Void) {
        // WebKit stops the app if a dialog is never answered.
        guard presentedViewController == nil else { return ifBusy() }
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        for (title, style, action) in buttons {
            alert.addAction(UIAlertAction(title: title, style: style) { _ in action() })
        }
        present(alert, animated: true)
    }
}

extension PageViewController: WKDownloadDelegate {
    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String,
                  completionHandler: @escaping @MainActor (URL?) -> Void) {
        // A new folder each time, because WebKit won't replace a file.
        let folder = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        downloads[ObjectIdentifier(download)] = folder.appending(path: suggestedFilename)
        completionHandler(downloads[ObjectIdentifier(download)])
    }

    func downloadDidFinish(_ download: WKDownload) {
        guard let file = downloads.removeValue(forKey: ObjectIdentifier(download)) else { return }
        let share = UIActivityViewController(activityItems: [file], applicationActivities: nil)
        share.completionWithItemsHandler = { _, _, _, _ in
            // The file can hold private data, so don't leave a copy behind.
            try? FileManager.default.removeItem(at: file.deletingLastPathComponent())
        }
        show(controller: share)
    }

    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
        downloads[ObjectIdentifier(download)] = nil
        ask("The download didn’t finish. Try again.", buttons: [("OK", .default, {})], ifBusy: {})
    }
}

extension PageViewController: EKEventEditViewDelegate {
    func eventEditViewController(_ controller: EKEventEditViewController, didCompleteWith action: EKEventEditViewAction) {
        controller.dismiss(animated: true)
    }
}

extension PageViewController: WKScriptMessageHandler {
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        // Stripe pages load in this view too, and must not reach the app's features.
        guard message.frameInfo.isMainFrame, policy.isSite(message.frameInfo.request.url) else { return }
        if message.name == "theme" {
            darkPage = message.body as? Bool ?? false
        } else if let request = BridgeMessage(message.body) {
            handle(request)
        }
    }
}

/// The content controller keeps its handlers alive, which would otherwise retain the page forever.
private final class WeakMessageHandler: NSObject, WKScriptMessageHandler {
    private weak var target: WKScriptMessageHandler?

    init(_ target: WKScriptMessageHandler) { self.target = target }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        target?.userContentController(controller, didReceive: message)
    }
}
