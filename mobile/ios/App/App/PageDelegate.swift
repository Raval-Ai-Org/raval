import Capacitor
import SafariServices
import UIKit
import WebKit

/// Decides where each address opens, saves downloads and shows the offline page.
/// Everything else goes on to Capacitor's own delegate.
final class PageDelegate: NSObject, WKNavigationDelegate {
    private static let offline = URL(string: "capacitor://localhost/offline.html")!

    nonisolated(unsafe) private let capacitor: WebViewDelegationHandler
    private weak var root: RootViewController?
    private let files: PhoneFiles

    init(capacitor: WebViewDelegationHandler, root: RootViewController) {
        self.capacitor = capacitor
        self.root = root
        files = PhoneFiles(root: root)
    }

    override func responds(to selector: Selector!) -> Bool {
        super.responds(to: selector) || capacitor.responds(to: selector)
    }

    override func forwardingTarget(for selector: Selector!) -> Any? {
        capacitor.responds(to: selector) ? capacitor : super.forwardingTarget(for: selector)
    }

    func webView(
        _ webView: WKWebView,
        decidePolicyFor action: WKNavigationAction,
        decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
    ) {
        // Frames (the sign-in check, YouTube) load where they are.
        if let frame = action.targetFrame, !frame.isMainFrame {
            capacitor.webView(webView, decidePolicyFor: action, decisionHandler: decisionHandler)
            return
        }
        guard let url = action.request.url else {
            decisionHandler(.cancel)
            return
        }
        if url == Self.offline || url.absoluteString == "about:blank" {
            decisionHandler(.allow)
            return
        }
        switch Links.place(of: url) {
        case .app:
            if action.shouldPerformDownload {
                decisionHandler(.download)
            } else if action.targetFrame == nil {
                // target=_blank: the app is one window, so it opens in this one.
                decisionHandler(.cancel)
                webView.load(action.request)
            } else {
                capacitor.webView(webView, decidePolicyFor: action, decisionHandler: decisionHandler)
            }
        case .download:
            decisionHandler(.download)
        case .browser:
            decisionHandler(.cancel)
            openInBrowser(url)
        case .system:
            decisionHandler(.cancel)
            UIApplication.shared.open(url)
        case .blocked:
            decisionHandler(.cancel)
        }
    }

    func openInBrowser(_ url: URL) {
        root?.top.present(SFSafariViewController(url: url), animated: true)
    }

    func webView(
        _ webView: WKWebView,
        decidePolicyFor response: WKNavigationResponse,
        decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void
    ) {
        let disposition = (response.response as? HTTPURLResponse)?
            .value(forHTTPHeaderField: "Content-Disposition")?.lowercased() ?? ""
        let isFile = disposition.hasPrefix("attachment") || !response.canShowMIMEType
        decisionHandler(response.isForMainFrame && isFile ? .download : .allow)
    }

    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) {
        download.delegate = files
    }

    func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) {
        download.delegate = files
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        capacitor.webView(webView, didFinish: navigation)
        root?.pageShown()
    }

    func webView(
        _ webView: WKWebView,
        didFailProvisionalNavigation navigation: WKNavigation!,
        withError error: Error
    ) {
        let error = error as NSError
        // A newer page took over (-999), or the load became a download (102): not offline.
        let replaced = error.domain == NSURLErrorDomain && error.code == NSURLErrorCancelled
        let handedOn = error.domain == "WebKitErrorDomain" && error.code == 102
        if replaced || handedOn { return }
        webView.load(URLRequest(url: Self.offline))
    }
}
