import Photos
import UIKit
import WebKit

/// Puts a finished file on the phone: pictures and videos in Photos, everything
/// else through the share sheet (Save to Files, Mail, AirDrop…).
final class PhoneFiles: NSObject, WKDownloadDelegate {
    private weak var root: RootViewController?
    private var targets: [ObjectIdentifier: URL] = [:]
    private var types: [ObjectIdentifier: String] = [:]

    init(root: RootViewController) {
        self.root = root
    }

    /// A new, empty place for one file, so two files of one name never meet.
    static func temporary(named name: String?) throws -> URL {
        let folder = FileManager.default.temporaryDirectory
            .appendingPathComponent(UUID().uuidString, isDirectory: true)
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        return folder.appendingPathComponent(Links.safeName(name))
    }

    static func discard(_ file: URL) {
        try? FileManager.default.removeItem(at: file.deletingLastPathComponent())
    }

    /// Answers true when the person now has the file, false when they closed the sheet.
    static func deliver(_ file: URL, mime: String, over root: RootViewController?, done: @escaping (Bool) -> Void) {
        let isPicture = mime.hasPrefix("image/")
        guard isPicture || mime.hasPrefix("video/") else {
            share(file, over: root, done: done)
            return
        }
        PHPhotoLibrary.requestAuthorization(for: .addOnly) { status in
            guard status == .authorized || status == .limited else {
                DispatchQueue.main.async { share(file, over: root, done: done) }
                return
            }
            PHPhotoLibrary.shared().performChanges({
                if isPicture {
                    PHAssetChangeRequest.creationRequestForAssetFromImage(atFileURL: file)
                } else {
                    PHAssetChangeRequest.creationRequestForAssetFromVideo(atFileURL: file)
                }
            }, completionHandler: { saved, _ in
                DispatchQueue.main.async {
                    if saved {
                        discard(file)
                        done(true)
                    } else {
                        // Photos doesn't take every kind (SVG): offer Files instead.
                        share(file, over: root, done: done)
                    }
                }
            })
        }
    }

    private static func share(_ file: URL, over root: RootViewController?, done: @escaping (Bool) -> Void) {
        guard let root else {
            discard(file)
            done(false)
            return
        }
        let sheet = UIActivityViewController(activityItems: [file], applicationActivities: nil)
        sheet.completionWithItemsHandler = { activity, completed, _, _ in
            // Closing one app inside the sheet reports here too; wait for the sheet itself.
            if !completed, activity != nil { return }
            discard(file)
            done(completed)
        }
        // An iPad shows it as a pop-over and needs to know where.
        sheet.popoverPresentationController?.sourceView = root.view
        sheet.popoverPresentationController?.sourceRect = CGRect(
            x: root.view.bounds.midX, y: root.view.bounds.maxY - 80, width: 1, height: 1
        )
        root.top.present(sheet, animated: true)
    }

    // MARK: - WKDownloadDelegate

    func download(
        _ download: WKDownload,
        decideDestinationUsing response: URLResponse,
        suggestedFilename: String,
        completionHandler: @escaping (URL?) -> Void
    ) {
        guard let file = try? Self.temporary(named: suggestedFilename) else {
            completionHandler(nil)
            return
        }
        targets[ObjectIdentifier(download)] = file
        types[ObjectIdentifier(download)] = response.mimeType ?? ""
        completionHandler(file)
    }

    func downloadDidFinish(_ download: WKDownload) {
        let id = ObjectIdentifier(download)
        guard let file = targets.removeValue(forKey: id) else { return }
        let mime = types.removeValue(forKey: id) ?? ""
        Self.deliver(file, mime: mime, over: root) { [weak self] saved in
            if saved, mime.hasPrefix("image/") || mime.hasPrefix("video/") { self?.root?.say("Saved to your phone") }
        }
    }

    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
        let id = ObjectIdentifier(download)
        if let file = targets.removeValue(forKey: id) { Self.discard(file) }
        types.removeValue(forKey: id)
        root?.say("The file couldn't be saved. Check your connection and try again.")
    }
}
