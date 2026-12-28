import AuthenticationServices
import Capacitor
import CryptoKit
import SafariServices
import UIKit

/// What the page can ask the phone for. The page's side is src/lib/mobile/native.ts,
/// Android's is MelloxPlugin.java.
@objc(MelloxPlugin)
final class MelloxPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "MelloxPlugin"
    let jsName = "Mellox"
    let pluginMethods: [CAPPluginMethod] = [
        "openBrowser", "connect", "setBars", "googleSignIn", "appleSignIn", "saveStart", "saveChunk", "saveEnd",
        "print",
    ].map { CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise) }

    /// Where a finished sign-in comes back to. Only the session that asked hears it.
    private static let scheme = "ai.mellox.app"

    weak var root: RootViewController?
    private var session: ASWebAuthenticationSession?
    private var appleCall: CAPPluginCall?

    private struct Saving {
        let file: URL
        let mime: String
        let handle: FileHandle
    }

    private var files: [String: Saving] = [:]
    /// Capacitor calls plugins off the main thread; one queue keeps the pieces in order.
    private let queue = DispatchQueue(label: "ai.mellox.app.files")

    private func httpsURL(_ call: CAPPluginCall) -> URL? {
        guard let url = URL(string: call.getString("url") ?? ""), url.scheme == "https", url.host != nil else {
            call.reject("Only https addresses can be opened.")
            return nil
        }
        return url
    }

    /// Text that is safe as one query value: `+` and `&` included.
    private static func encoded(_ value: String) -> String {
        let safe = CharacterSet(charactersIn: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~")
        return value.addingPercentEncoding(withAllowedCharacters: safe) ?? ""
    }

    @objc func openBrowser(_ call: CAPPluginCall) {
        guard let url = httpsURL(call) else { return }
        DispatchQueue.main.async {
            self.root?.top.present(SFSafariViewController(url: url), animated: true)
            call.resolve()
        }
    }

    @objc func setBars(_ call: CAPPluginCall) {
        let dark = call.getBool("dark") ?? false
        // Only while something dims the page; otherwise the page's own colour.
        let top = UIColor(hex: call.getString("top"))
        let bottom = UIColor(hex: call.getString("bottom"))
        DispatchQueue.main.async {
            self.root?.setBars(dark: dark, top: top, bottom: bottom)
            call.resolve()
        }
    }

    // MARK: - Connecting an account

    /// A provider's sign-in in Apple's own sign-in window. It starts on a Mellox page
    /// that marks this browser as the app's (/api/mobile/connect), so when the provider
    /// returns, the server hands the address back here and the app's session finishes it.
    @objc func connect(_ call: CAPPluginCall) {
        guard let url = httpsURL(call),
              let start = URL(string: "https://\(Links.host)/api/mobile/connect?to=\(Self.encoded(url.absoluteString))")
        else { return }
        signIn(at: start, scheme: Self.scheme, headers: ["X-Mellox-App": "1"]) { [weak self] result in
            if case let .success(back) = result,
               let path = back.queryValue("to"), path.hasPrefix("/"),
               let page = URL(string: "https://\(Links.host)\(path)") {
                self?.root?.open(page)
            }
            // Closed by the person: nothing to say, the page still offers Connect.
            call.resolve()
        }
    }

    private func signIn(
        at url: URL,
        scheme: String,
        headers: [String: String] = [:],
        done: @escaping (Result<URL, Error>) -> Void
    ) {
        DispatchQueue.main.async {
            self.session?.cancel()
            let session = ASWebAuthenticationSession(url: url, callback: .customScheme(scheme)) { back, error in
                DispatchQueue.main.async {
                    if let back { done(.success(back)) } else { done(.failure(error ?? URLError(.cancelled))) }
                }
            }
            session.additionalHeaderFields = headers
            session.presentationContextProvider = self
            self.session = session
            if !session.start() { done(.failure(URLError(.cancelled))) }
        }
    }

    // MARK: - Signing in to Mellox

    /// Google in the same sign-in window, with a code only this app can exchange
    /// (PKCE; an iPhone client has no secret). Answers with an ID token for Supabase.
    @objc func googleSignIn(_ call: CAPPluginCall) {
        let suffix = ".apps.googleusercontent.com"
        guard let clientId = call.getString("clientId"), clientId.hasSuffix(suffix), let nonce = call.getString("nonce")
        else {
            call.reject("Missing Google sign-in details.")
            return
        }
        let scheme = "com.googleusercontent.apps." + clientId.dropLast(suffix.count)
        let redirect = scheme + ":/oauth2redirect"
        let verifier = Self.random()
        let state = Self.random()
        let challenge = Data(SHA256.hash(data: Data(verifier.utf8))).base64URL
        let query = [
            "client_id": clientId, "redirect_uri": redirect, "response_type": "code",
            "scope": "openid email profile", "code_challenge": challenge, "code_challenge_method": "S256",
            "nonce": nonce, "state": state, "prompt": "select_account",
        ]
        guard let url = URL(string: "https://accounts.google.com/o/oauth2/v2/auth?" + Self.form(query)) else { return }
        signIn(at: url, scheme: scheme) { result in
            switch result {
            case let .failure(error):
                let closed = (error as? ASWebAuthenticationSessionError)?.code == .canceledLogin
                    || (error as? URLError)?.code == .cancelled
                if closed {
                    call.reject("Sign-in was cancelled.", "CANCELLED")
                } else {
                    call.reject("Google sign-in didn't open. Try again.")
                }
            case let .success(back):
                if back.queryValue("error") == "access_denied" {
                    call.reject("Sign-in was cancelled.", "CANCELLED")
                    return
                }
                guard back.queryValue("state") == state, let code = back.queryValue("code") else {
                    call.reject("Google sign-in returned nothing usable.")
                    return
                }
                Self.exchange([
                    "client_id": clientId, "code": code, "code_verifier": verifier,
                    "redirect_uri": redirect, "grant_type": "authorization_code",
                ], call: call)
            }
        }
    }

    private static func exchange(_ fields: [String: String], call: CAPPluginCall) {
        var request = URLRequest(url: URL(string: "https://oauth2.googleapis.com/token")!)
        request.httpMethod = "POST"
        request.setValue("application/x-www-form-urlencoded", forHTTPHeaderField: "Content-Type")
        request.httpBody = Data(form(fields).utf8)
        URLSession.shared.dataTask(with: request) { data, _, _ in
            let answer = data.flatMap { try? JSONSerialization.jsonObject(with: $0) } as? [String: Any]
            if let token = answer?["id_token"] as? String {
                call.resolve(["idToken": token])
            } else {
                call.reject("Google sign-in didn't finish. Try again.")
            }
        }.resume()
    }

    private static func form(_ fields: [String: String]) -> String {
        fields.map { "\($0.key)=\(encoded($0.value))" }.joined(separator: "&")
    }

    private static func random() -> String {
        SymmetricKey(size: .bits256).withUnsafeBytes { Data($0) }.base64URL
    }

    /// The phone's own Apple sheet. The name comes only the very first time.
    @objc func appleSignIn(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if let earlier = self.appleCall { earlier.reject("Sign-in was cancelled.", "CANCELLED") }
            self.appleCall = call
            let request = ASAuthorizationAppleIDProvider().createRequest()
            request.requestedScopes = [.fullName, .email]
            request.nonce = call.getString("nonce")
            let controller = ASAuthorizationController(authorizationRequests: [request])
            controller.delegate = self
            controller.presentationContextProvider = self
            controller.performRequests()
        }
    }

    // MARK: - Saving files

    /// Files the page made arrive in pieces, so a long video never sits in memory twice.
    @objc func saveStart(_ call: CAPPluginCall) {
        let mime = call.getString("mime") ?? "application/octet-stream"
        let name = call.getString("name")
        queue.async {
            do {
                let file = try PhoneFiles.temporary(named: name)
                try Data().write(to: file)
                let id = UUID().uuidString
                self.files[id] = Saving(file: file, mime: mime, handle: try FileHandle(forWritingTo: file))
                call.resolve(["id": id])
            } catch {
                call.reject("The file couldn't be saved. Check the space left on your phone.")
            }
        }
    }

    @objc func saveChunk(_ call: CAPPluginCall) {
        let id = call.getString("id") ?? ""
        let data = Data(base64Encoded: call.getString("data") ?? "")
        queue.async {
            guard let saving = self.files[id], let data else {
                call.reject("The file couldn't be saved.")
                return
            }
            do {
                try saving.handle.write(contentsOf: data)
                call.resolve()
            } catch {
                self.discard(id)
                call.reject("The file couldn't be saved. Check the space left on your phone.")
            }
        }
    }

    @objc func saveEnd(_ call: CAPPluginCall) {
        let id = call.getString("id") ?? ""
        let cancel = call.getBool("cancel") ?? false
        queue.async {
            guard let saving = self.files[id] else {
                call.reject("The file couldn't be saved.")
                return
            }
            if cancel {
                self.discard(id)
                call.resolve()
                return
            }
            self.files[id] = nil
            try? saving.handle.close()
            DispatchQueue.main.async {
                PhoneFiles.deliver(saving.file, mime: saving.mime, over: self.root) { saved in
                    call.resolve(["saved": saved])
                }
            }
        }
    }

    /// The iPhone's print screen, which also saves as PDF.
    @objc func print(_ call: CAPPluginCall) {
        guard let html = call.getString("html") else {
            call.reject("Nothing to print.")
            return
        }
        let name = Links.safeName(call.getString("name"))
        DispatchQueue.main.async {
            let info = UIPrintInfo(dictionary: nil)
            info.jobName = name
            info.outputType = .general
            let printer = UIPrintInteractionController.shared
            printer.printInfo = info
            printer.printFormatter = UIMarkupTextPrintFormatter(markupText: html)
            printer.present(animated: true)
            call.resolve()
        }
    }

    private func discard(_ id: String) {
        guard let saving = files.removeValue(forKey: id) else { return }
        try? saving.handle.close()
        PhoneFiles.discard(saving.file)
    }
}

extension MelloxPlugin: ASWebAuthenticationPresentationContextProviding,
    ASAuthorizationControllerPresentationContextProviding, ASAuthorizationControllerDelegate {
    func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        root?.view.window ?? ASPresentationAnchor()
    }

    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        root?.view.window ?? ASPresentationAnchor()
    }

    func authorizationController(
        controller: ASAuthorizationController,
        didCompleteWithAuthorization authorization: ASAuthorization
    ) {
        let call = appleCall
        appleCall = nil
        guard let person = authorization.credential as? ASAuthorizationAppleIDCredential,
              let token = person.identityToken.flatMap({ String(data: $0, encoding: .utf8) })
        else {
            call?.reject("Apple sign-in returned nothing usable.")
            return
        }
        let name = person.fullName.map { PersonNameComponentsFormatter().string(from: $0) } ?? ""
        call?.resolve([
            "idToken": token,
            "name": name,
            // Lets the server end Apple's side when the account is deleted.
            "code": person.authorizationCode.flatMap { String(data: $0, encoding: .utf8) } ?? "",
        ])
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        let call = appleCall
        appleCall = nil
        if (error as? ASAuthorizationError)?.code == .canceled {
            call?.reject("Sign-in was cancelled.", "CANCELLED")
        } else {
            call?.reject("Apple sign-in didn't finish. Try again.")
        }
    }
}

private extension Data {
    var base64URL: String {
        base64EncodedString()
            .replacingOccurrences(of: "+", with: "-")
            .replacingOccurrences(of: "/", with: "_")
            .replacingOccurrences(of: "=", with: "")
    }
}

private extension UIColor {
    /// "#rrggbb", or nil for anything else.
    convenience init?(hex: String?) {
        guard let hex, hex.count == 7, hex.hasPrefix("#"), let value = Int(hex.dropFirst(), radix: 16)
        else { return nil }
        self.init(
            red: CGFloat((value >> 16) & 0xFF) / 255,
            green: CGFloat((value >> 8) & 0xFF) / 255,
            blue: CGFloat(value & 0xFF) / 255,
            alpha: 1
        )
    }
}

private extension URL {
    func queryValue(_ name: String) -> String? {
        URLComponents(url: self, resolvingAgainstBaseURL: false)?.queryItems?.first { $0.name == name }?.value
    }
}
