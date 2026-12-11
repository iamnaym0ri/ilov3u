import Capacitor
import Ilov3uKit
import UIKit
import WebKit

/// The shrine as a picture (phase 5b; src/lib/shareImage.js), registered in MainViewController:
/// share({ x, y, width, height, title }) snapshots that part of the page as it's shown, redraws it
/// as a clean PNG (Ilov3uKit ShareImage: no location or any other metadata) and opens the share sheet
/// with only that picture. Answers `{ shared }`. The temporary file is removed when the sheet closes.
/// Nothing is uploaded, and there is no link to a public copy.
@objc(ShrineSharePlugin)
public class ShrineSharePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "ShrineSharePlugin"
    public let jsName = "ShrineShare"
    public let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "share", returnType: CAPPluginReturnPromise)]

    @objc func share(_ call: CAPPluginCall) {
        guard let x = call.getDouble("x"), let y = call.getDouble("y"), let width = call.getDouble("width"), let height = call.getDouble("height"),
              width >= 8, height >= 8
        else { return call.reject("Nothing to draw", "bad_input") }
        let title = String((call.getString("title") ?? "").prefix(80))
        DispatchQueue.main.async { [weak self] in
            guard let self, let webView = self.webView, let presenter = self.bridge?.viewController else { return call.reject("Not ready", "failed") }
            let rect = CGRect(x: x, y: y, width: width, height: height).intersection(webView.bounds)
            guard rect.width >= 8, rect.height >= 8 else { return call.reject("Nothing to draw", "bad_input") }
            let configuration = WKSnapshotConfiguration()
            configuration.rect = rect
            configuration.afterScreenUpdates = true
            webView.takeSnapshot(with: configuration) { image, _ in
                guard let raw = image?.pngData(), let clean = ShareImage.clean(raw) else { return call.reject("The picture couldn't be drawn", "failed") }
                let file = FileManager.default.temporaryDirectory.appendingPathComponent("ilov3u-shrine-\(UUID().uuidString).png")
                do {
                    try clean.write(to: file, options: [.atomic, .completeFileProtection])
                } catch {
                    return call.reject("The picture couldn't be kept", "failed")
                }
                var items: [Any] = [file]
                if !title.isEmpty { items.append(title) }
                let sheet = UIActivityViewController(activityItems: items, applicationActivities: nil)
                sheet.popoverPresentationController?.sourceView = webView
                sheet.popoverPresentationController?.sourceRect = rect
                sheet.completionWithItemsHandler = { _, completed, _, _ in
                    try? FileManager.default.removeItem(at: file)
                    call.resolve(["shared": completed])
                }
                presenter.present(sheet, animated: true)
            }
        }
    }
}
