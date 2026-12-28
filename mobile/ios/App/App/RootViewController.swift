import Capacitor
import UIKit
import WebKit

/// Mellox is the live web app; this only gives it what a browser tab would.
///
/// The page sits inside the safe area and above the keyboard, so no screen has to
/// know about the notch, the home bar or the keyboard. The strips around it take
/// the page's own colour (`setBars`).
final class RootViewController: UIViewController, UIGestureRecognizerDelegate {
    private static let darkKey = "mellox.dark"

    private let web = WebViewController()
    private let cover = UIImageView(image: UIImage(named: "Splash"))
    /// The strip by the home bar; the one by the clock is the view itself.
    private let foot = UIView()
    private var pages: PageDelegate?
    private var dark = UserDefaults.standard.bool(forKey: RootViewController.darkKey)

    override var preferredStatusBarStyle: UIStatusBarStyle { dark ? .lightContent : .darkContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        web.plugin.root = self
        addChild(web)
        // Asking for the view builds the web view and starts loading.
        let page: UIView = web.view
        page.translatesAutoresizingMaskIntoConstraints = false
        foot.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(foot)
        view.addSubview(page)
        NSLayoutConstraint.activate([
            foot.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor),
            foot.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            foot.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            foot.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            page.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            page.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor),
            page.trailingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.trailingAnchor),
            // The guide rests on the safe area's bottom while no keyboard shows.
            page.bottomAnchor.constraint(equalTo: view.keyboardLayoutGuide.topAnchor),
        ])
        web.didMove(toParent: self)

        if let webView = web.webView, let capacitor = webView.navigationDelegate as? WebViewDelegationHandler {
            let pages = PageDelegate(capacitor: capacitor, root: self)
            webView.navigationDelegate = pages // held weakly by the web view
            self.pages = pages
        }

        // The launch picture stays until the first page is drawn: no blank screen.
        cover.contentMode = .center
        cover.frame = view.bounds
        cover.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        view.addSubview(cover)

        let back = UIScreenEdgePanGestureRecognizer(target: self, action: #selector(swipedBack))
        back.edges = .left
        back.delegate = self
        view.addGestureRecognizer(back)
        paint()
    }

    // MARK: - Look

    /// `top` and `bottom` are set while a sheet or an alert dims the page, so the
    /// strips around it dim with it.
    func setBars(dark: Bool, top: UIColor?, bottom: UIColor?) {
        self.dark = dark
        UserDefaults.standard.set(dark, forKey: Self.darkKey)
        UIView.animate(withDuration: 0.2, delay: 0, options: .allowUserInteraction) {
            self.paint(top: top, bottom: bottom)
        }
    }

    private func paint(top: UIColor? = nil, bottom: UIColor? = nil) {
        // The same colours as --ds-frame-bg in the web app's styles.css.
        let colour = dark ? UIColor(red: 12 / 255, green: 13 / 255, blue: 15 / 255, alpha: 1) : .white
        view.backgroundColor = top ?? colour
        foot.backgroundColor = bottom ?? colour
        cover.backgroundColor = colour
        web.webView?.backgroundColor = colour
        web.webView?.scrollView.backgroundColor = colour
        setNeedsStatusBarAppearanceUpdate()
    }

    func pageShown() {
        guard cover.superview != nil, cover.alpha == 1 else { return }
        UIView.animate(withDuration: 0.25, animations: { self.cover.alpha = 0 }) { _ in
            self.cover.removeFromSuperview()
        }
    }

    // MARK: - Moving around

    /// A Mellox page that must open here: a finished sign-in or a link from an email.
    func open(_ url: URL) {
        guard Links.isReturn(url) else { return }
        web.webView?.load(URLRequest(url: url))
    }

    func openReturn(_ activity: NSUserActivity) {
        guard activity.activityType == NSUserActivityTypeBrowsingWeb, let url = activity.webpageURL else { return }
        open(url)
    }

    /// Swipe from the left edge: closes what is open first (the page decides),
    /// then goes one page back. The same rule as Android's Back.
    @objc private func swipedBack(_ gesture: UIScreenEdgePanGestureRecognizer) {
        guard gesture.state == .ended, let webView = web.webView,
              gesture.translation(in: view).x > 60 || gesture.velocity(in: view).x > 500
        else { return }
        webView.evaluateJavaScript("Boolean(window.__melloxBack && window.__melloxBack())") { handled, _ in
            if handled as? Bool != true, webView.canGoBack { webView.goBack() }
        }
    }

    func gestureRecognizer(
        _ gestureRecognizer: UIGestureRecognizer,
        shouldRecognizeSimultaneouslyWith otherGestureRecognizer: UIGestureRecognizer
    ) -> Bool { true }

    /// The screen on top, to show a browser or the share sheet over.
    var top: UIViewController {
        var screen: UIViewController = self
        while let next = screen.presentedViewController, !next.isBeingDismissed { screen = next }
        return screen
    }

    func say(_ message: String) {
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default))
        top.present(alert, animated: true)
    }
}

/// Capacitor's web view, with Mellox's own plugin.
final class WebViewController: CAPBridgeViewController {
    let plugin = MelloxPlugin()

    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(plugin)
    }
}
