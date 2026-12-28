import Foundation

/// Where an address opens. The iPhone half of Links.java: keep the two in step
/// (src/lib/mobile/shells.test.ts compares them).
enum Links {
    static let host = "mellox.ai"

    enum Place {
        /// A Mellox page: stays in the app.
        case app
        /// A stored file: saved to the phone.
        case download
        /// Any other website: a browser over the app.
        case browser
        /// mailto: and tel:
        case system
        /// Everything else (file:, javascript:, other apps' schemes) is refused.
        case blocked
    }

    /// Pages that may be opened inside Mellox from outside it: where a provider's
    /// sign-in and Mellox's own emails return.
    private static let returnPaths = [
        "/api/integrations/",
        "/integrations/",
        "/app/social/connected",
        "/auth/callback",
        "/reset-password",
    ]

    static func place(of url: URL) -> Place {
        let scheme = url.scheme?.lowercased() ?? ""
        let name = url.host?.lowercased() ?? ""
        if scheme == "mailto" || scheme == "tel" { return .system }
        guard scheme == "https" || scheme == "http" else { return .blocked }
        // "https://mellox.ai@evil.com" has another host; a name in front is never ours.
        if scheme == "https", name == host, url.user == nil, url.port == nil { return .app }
        if scheme == "https", name.hasSuffix(".r2.cloudflarestorage.com") { return .download }
        return .browser
    }

    static func isReturn(_ url: URL) -> Bool {
        guard place(of: url) == .app else { return false }
        // Standardized first, so "/integrations/../projects" can't slip through.
        let path = url.standardized.path
        return returnPaths.contains { path.hasPrefix($0) || path + "/" == $0 }
    }

    /// A file name with nothing that could leave the folder it is saved in.
    static func safeName(_ raw: String?) -> String {
        let parts = (raw ?? "").components(
            separatedBy: CharacterSet(charactersIn: "\\/:*?\"<>|").union(.controlCharacters)
        )
        var name = parts.filter { !$0.isEmpty }.joined(separator: "-")
            .trimmingCharacters(in: .whitespaces)
        while name.hasPrefix(".") { name.removeFirst() }
        name = String(name.suffix(140))
        return name.isEmpty ? "mellox-file" : name
    }
}
