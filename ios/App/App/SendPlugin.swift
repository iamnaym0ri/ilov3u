import Capacitor
import Foundation
import Ilov3uKit
import UniformTypeIdentifiers

/// The page's way to iOS's photo picker and to the messages that send themselves (src/lib/sendJobs.js; the work is
/// SendJobs.swift). A pick is one chosen photo or film; a job is one message on its way. The page never gets a file's bytes,
/// only its address on the stage (StageFiles.swift). Events: `pick`, `job`, `sent`.
@objc(SendPlugin)
public class SendPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "SendPlugin"
    public let jsName = "AppSend"
    public let pluginMethods: [CAPPluginMethod] = ["start", "pick", "take", "takePiece", "drop", "send", "retry", "takeBack", "heard"]
        .map { CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise) }

    override public func load() {
        SendJobs.shared.listen { [weak self] event, data in self?.notifyListeners(event, data: data) }
    }

    /// The page starts: `{ jobs }`, what's still on its way from before.
    @objc func start(_ call: CAPPluginCall) {
        SendJobs.shared.start { call.resolve(["jobs": $0]) }
    }

    /// `{ picks: [{ id, type }] }` the moment the picker closes; `limit`: how many still fit; `use`: "backdrop" for the shrine's.
    @objc func pick(_ call: CAPPluginCall) {
        let use = call.getString("use").flatMap { SendRules.Use(rawValue: $0) }
        let limit = call.getInt("limit") ?? 1
        guard limit > 0 else { return call.resolve(["picks": [[String: Any]]()]) }
        DispatchQueue.main.async { [weak self] in
            guard let screen = self?.bridge?.viewController else { return call.resolve(["picks": [[String: Any]]()]) }
            PhotoPicker.show(over: screen, limit: limit) { choices in
                SendJobs.shared.choose(choices, for: use) { call.resolve(["picks": $0]) }
            }
        }
    }

    /// A pasted or dropped file: `{ id }`, then its bytes with `takePiece`.
    @objc func take(_ call: CAPPluginCall) {
        let mime = call.getString("mime") ?? ""
        let isFilm = call.getString("type") == "video"
        let ending = UTType(mimeType: mime)?.preferredFilenameExtension ?? (isFilm ? "mov" : "jpg")
        SendJobs.shared.take(isFilm: isFilm, ending: ending) { id in
            if let id { call.resolve(["id": id]) } else { call.reject("The file couldn't be prepared", "disk") }
        }
    }

    @objc func takePiece(_ call: CAPPluginCall) {
        guard let id = call.getString("id"), let data = Data(base64Encoded: call.getString("data") ?? "") else { return call.reject("id and data (base64) are needed", "bad_input") }
        SendJobs.shared.takePiece(id, data, isLast: call.getBool("last") ?? false) { isWritten in
            if isWritten { call.resolve() } else { call.reject("The file couldn't be written", "disk") }
        }
    }

    @objc func drop(_ call: CAPPluginCall) {
        SendJobs.shared.drop(call.getString("id") ?? "")
        call.resolve()
    }

    /// A message with picks (`files`), or words right behind one (none). Answers once it's written down. `kind` "media": no
    /// message, only an item of its own that names the file; `sent` says which, and the page answers with `heard`.
    @objc func send(_ call: CAPPluginCall) {
        guard let clientId = call.getString("clientId"), !clientId.isEmpty, let body = call.getString("body"),
              (try? JSONSerialization.jsonObject(with: Data(body.utf8))) is [String: Any] else { return call.reject("clientId and body are needed", "bad_input") }
        var job = SendJob(
            clientId: clientId, body: body, viewOnce: call.getBool("viewOnce") ?? false, note: call.getString("note") ?? "{}",
            at: call.getDouble("at") ?? Date().timeIntervalSince1970 * 1000, files: (call.getArray("files") ?? []).compactMap { $0 as? String }
        )
        if call.getString("kind") == "media" { job.kind = "media" }
        SendJobs.shared.send(job) { why in
            if let why { call.reject("The message couldn't be written down", why) } else { call.resolve() }
        }
    }

    @objc func heard(_ call: CAPPluginCall) {
        SendJobs.shared.heard(call.getString("clientId") ?? "")
        call.resolve()
    }

    @objc func retry(_ call: CAPPluginCall) {
        SendJobs.shared.retry(call.getString("clientId") ?? "")
        call.resolve()
    }

    /// `{ gone }`: false when it had just been sent.
    @objc func takeBack(_ call: CAPPluginCall) {
        SendJobs.shared.takeBack(call.getString("clientId") ?? "") { call.resolve(["gone": $0]) }
    }
}
