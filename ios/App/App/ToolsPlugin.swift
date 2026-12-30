import AVFoundation
import Capacitor
import CoreImage
import CoreImage.CIFilterBuiltins
import UIKit
import WidgetKit

/// Small native tools for the page (src/lib/tools.js), registered in MainViewController, so the app
/// needs no QR or sharing library:
/// - qrImage({ text } | { bytes }): a QR code as a PNG data URL (Core Image), for invite links and the
///   safety code (its bytes, base64);
/// - scanQr({ title }): the camera, until a QR code is seen; answers { text, bytes } (bytes base64,
///   for binary codes like the safety code's). Cancelling rejects "cancelled";
/// - share({ text, url, file: { name, text | base64 } }): the share sheet (a file goes through a
///   temporary copy that is removed afterwards);
/// - pushEnvironment(): { env } "development" or "production", the build's aps-environment (the same
///   ILOV3U_APS_ENVIRONMENT setting, through Info.plist's Ilov3uPushEnvironment), so the server
///   sends this phone's notifications through the APNs host its token belongs to (phase 6a);
/// - allows(), ask({ what }), openSettings({ what }): what the phone lets ilov3u do (AskingPhone.swift);
/// - widgetSignals(), setWidgetSignals({ four, six }): which signals the little signals widget shows, small and
///   medium (Shared/WidgetSignals.swift). Both answer { four, six }, ids only; an empty list: nothing chosen;
/// - widgetKinds(): { kinds }: the Home Screen widgets this build has, so the page about them shows no other;
/// - petReminders({ list: [{ at, title, body, path? }] }) -> { planned }: the phone's own reminders (the pet, today's
///   question), `at` in ms (PetReminders.swift). The list replaces the one before; an empty one takes them back.
@objc(ToolsPlugin)
public class ToolsPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "ToolsPlugin"
    public let jsName = "AppTools"
    public let pluginMethods: [CAPPluginMethod] = ["qrImage", "scanQr", "share", "pushEnvironment", "allows", "ask", "openSettings", "widgetSignals", "setWidgetSignals", "widgetKinds", "petReminders"].map { CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise) }

    // MARK: push

    @objc func pushEnvironment(_ call: CAPPluginCall) {
        let env = Bundle.main.object(forInfoDictionaryKey: "Ilov3uPushEnvironment") as? String
        call.resolve(["env": env == "production" ? "production" : "development"])
    }

    // MARK: the pet

    @objc func petReminders(_ call: CAPPluginCall) {
        let list = (call.getArray("list") ?? []).compactMap { $0 as? [String: Any] }
        Task { @MainActor in call.resolve(["planned": await PetReminders.set(list)]) }
    }

    // MARK: the little signals widget

    @objc func widgetSignals(_ call: CAPPluginCall) {
        let kept = WidgetSignals.saved()
        call.resolve(["four": kept.four, "six": kept.six])
    }

    /// A list left out stays as it was.
    @objc func setWidgetSignals(_ call: CAPPluginCall) {
        let kept = WidgetSignals.save(four: call.getArray("four"), six: call.getArray("six"))
        WidgetCenter.shared.reloadTimelines(ofKind: WidgetSignals.kind)
        call.resolve(["four": kept.four, "six": kept.six])
    }

    /// Every widget one can add (Widgets/WidgetsMain.swift).
    @objc func widgetKinds(_ call: CAPPluginCall) {
        call.resolve(["kinds": [WidgetSignals.kind, "NoteJarWidget", LatestFromThem.kind]])
    }

    // MARK: QR codes

    @objc func qrImage(_ call: CAPPluginCall) {
        let data: Data
        if let text = call.getString("text") {
            data = Data(text.utf8)
        } else if let b64 = call.getString("bytes"), let bytes = Data(base64Encoded: b64) {
            data = bytes
        } else {
            return call.reject("Nothing to draw", "bad_input")
        }
        guard data.count <= 1024 else { return call.reject("Too much for one code", "bad_input") }
        let size = CGFloat(min(max(call.getDouble("size") ?? 240, 64), 1024))
        guard let png = ToolsPlugin.qr(data, size: size) else { return call.reject("The code couldn't be drawn", "failed") }
        call.resolve(["image": "data:image/png;base64," + png.base64EncodedString()])
    }

    /// A QR code (error correction M) scaled with whole pixels to about `size` points at 3x.
    static func qr(_ data: Data, size: CGFloat) -> Data? {
        let filter = CIFilter.qrCodeGenerator()
        filter.message = data
        filter.correctionLevel = "M"
        guard let output = filter.outputImage else { return nil }
        let scale = max(1, floor(size * 3 / output.extent.width))
        let scaled = output.transformed(by: CGAffineTransform(scaleX: scale, y: scale))
        guard let cg = CIContext().createCGImage(scaled, from: scaled.extent) else { return nil }
        return UIImage(cgImage: cg).pngData()
    }

    // MARK: scanning

    private var scanner: ScannerController?

    @objc func scanQr(_ call: CAPPluginCall) {
        let title = call.getString("title") ?? "Scan the code"
        DispatchQueue.main.async { [self] in
            guard scanner == nil else { return call.reject("The camera is already open", "busy") }
            guard AVCaptureDevice.default(for: .video) != nil else { return call.reject("There's no camera here", "no_camera") }
            let controller = ScannerController(title: title) { [weak self] result in
                self?.scanner = nil
                switch result {
                case let .some(code): call.resolve(["text": code.text ?? NSNull(), "bytes": code.bytes?.base64EncodedString() ?? NSNull()])
                case .none: call.reject("Cancelled", "cancelled")
                }
            }
            scanner = controller
            bridge?.viewController?.present(controller, animated: true)
        }
    }

    // MARK: sharing

    @objc func share(_ call: CAPPluginCall) {
        var items: [Any] = []
        if let text = call.getString("text") { items.append(text) }
        if let link = call.getString("url").flatMap(URL.init(string:)) { items.append(link) }
        var temporary: URL?
        if let file = call.getObject("file"), let name = (file["name"] as? String).map(ToolsPlugin.safeName) {
            let data = (file["base64"] as? String).flatMap { Data(base64Encoded: $0) } ?? (file["text"] as? String).map { Data($0.utf8) }
            guard let data else { return call.reject("The file was empty", "bad_input") }
            let dir = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
            do {
                try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
                let url = dir.appendingPathComponent(name)
                try data.write(to: url, options: [.completeFileProtection])
                temporary = dir
                items.append(url)
            } catch {
                return call.reject("The file couldn't be prepared", "failed")
            }
        }
        guard !items.isEmpty else { return call.reject("Nothing to share", "bad_input") }
        DispatchQueue.main.async { [self] in
            let sheet = UIActivityViewController(activityItems: items, applicationActivities: nil)
            sheet.completionWithItemsHandler = { _, completed, _, _ in
                if let temporary { try? FileManager.default.removeItem(at: temporary) }
                call.resolve(["completed": completed])
            }
            if let view = bridge?.viewController?.view {
                sheet.popoverPresentationController?.sourceView = view
                sheet.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.maxY - 40, width: 1, height: 1)
            }
            bridge?.viewController?.present(sheet, animated: true)
        }
    }

    /// A plain file name: letters, digits, dot, dash and underscore only.
    static func safeName(_ name: String) -> String {
        let kept = String(name.unicodeScalars.filter { CharacterSet.alphanumerics.contains($0) || ".-_".unicodeScalars.contains($0) }.prefix(80))
        return kept.isEmpty || kept.hasPrefix(".") ? "ilov3u-file" : kept
    }
}

/// The camera, full screen, with a cancel button; it stops at the first QR code it sees.
private final class ScannerController: UIViewController, AVCaptureMetadataOutputObjectsDelegate {
    struct Code {
        let text: String?
        let bytes: Data?
    }

    private let session = AVCaptureSession()
    private let heading: String
    private var finish: ((Code?) -> Void)?

    init(title: String, finish: @escaping (Code?) -> Void) {
        heading = title
        self.finish = finish
        super.init(nibName: nil, bundle: nil)
        modalPresentationStyle = .fullScreen
    }

    required init?(coder: NSCoder) { nil }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black
        let label = UILabel()
        label.text = heading
        label.textColor = .white
        label.font = .preferredFont(forTextStyle: .headline)
        label.textAlignment = .center
        label.numberOfLines = 0
        let cancel = UIButton(type: .system)
        cancel.setTitle("Cancel", for: .normal)
        cancel.titleLabel?.font = .preferredFont(forTextStyle: .body)
        cancel.tintColor = .white
        cancel.addTarget(self, action: #selector(cancelTapped), for: .touchUpInside)
        for v in [label, cancel] {
            v.translatesAutoresizingMaskIntoConstraints = false
            view.addSubview(v)
        }
        NSLayoutConstraint.activate([
            label.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor, constant: 24),
            label.leadingAnchor.constraint(equalTo: view.leadingAnchor, constant: 24),
            label.trailingAnchor.constraint(equalTo: view.trailingAnchor, constant: -24),
            cancel.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor, constant: -24),
            cancel.centerXAnchor.constraint(equalTo: view.centerXAnchor),
        ])
        AVCaptureDevice.requestAccess(for: .video) { [weak self] granted in
            DispatchQueue.main.async { granted ? self?.startCamera() : self?.close(nil) }
        }
    }

    private func startCamera() {
        guard let device = AVCaptureDevice.default(for: .video), let input = try? AVCaptureDeviceInput(device: device), session.canAddInput(input) else { return close(nil) }
        session.addInput(input)
        let output = AVCaptureMetadataOutput()
        guard session.canAddOutput(output) else { return close(nil) }
        session.addOutput(output)
        output.setMetadataObjectsDelegate(self, queue: .main)
        output.metadataObjectTypes = [.qr]
        let preview = AVCaptureVideoPreviewLayer(session: session)
        preview.videoGravity = .resizeAspectFill
        preview.frame = view.bounds
        view.layer.insertSublayer(preview, at: 0)
        DispatchQueue.global(qos: .userInitiated).async { [session] in session.startRunning() }
    }

    func metadataOutput(_ output: AVCaptureMetadataOutput, didOutput metadataObjects: [AVMetadataObject], from connection: AVCaptureConnection) {
        guard let code = metadataObjects.compactMap({ $0 as? AVMetadataMachineReadableCodeObject }).first(where: { $0.type == .qr }) else { return }
        var bytes: Data?
        if let descriptor = code.descriptor as? CIQRCodeDescriptor { bytes = QRPayload.bytes(descriptor) }
        close(Code(text: code.stringValue, bytes: bytes))
    }

    @objc private func cancelTapped() { close(nil) }

    private func close(_ code: Code?) {
        guard let finish else { return }
        self.finish = nil
        session.stopRunning()
        dismiss(animated: true) { finish(code) }
    }
}

/// The raw bytes of a QR code's byte-mode payload (the safety code's QR is binary, so its text form
/// isn't enough): the error-corrected payload's segments, read per ISO/IEC 18004.
enum QRPayload {
    static func bytes(_ descriptor: CIQRCodeDescriptor) -> Data? {
        let payload = [UInt8](descriptor.errorCorrectedPayload)
        var reader = BitReader(bytes: payload)
        var out = [UInt8]()
        let version = descriptor.symbolVersion
        while let mode = reader.read(4), mode != 0 {
            guard mode == 4 else { return out.isEmpty ? nil : Data(out) } // only byte mode is ours
            guard let count = reader.read(version < 10 ? 8 : 16) else { break }
            for _ in 0..<count {
                guard let byte = reader.read(8) else { return Data(out) }
                out.append(UInt8(byte))
            }
        }
        return Data(out)
    }

    struct BitReader {
        let bytes: [UInt8]
        var position = 0

        mutating func read(_ bits: Int) -> Int? {
            guard position + bits <= bytes.count * 8 else { return nil }
            var value = 0
            for _ in 0..<bits {
                let bit = (bytes[position / 8] >> (7 - position % 8)) & 1
                value = (value << 1) | Int(bit)
                position += 1
            }
            return value
        }
    }
}
