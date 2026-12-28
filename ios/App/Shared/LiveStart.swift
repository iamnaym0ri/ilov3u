import Foundation
#if canImport(Ilov3uKit)
import Ilov3uKit

/// The drawing on the lock screen in colour (requests 503, 539): an extension can't start a Live Activity,
/// so once the drawing's strokes are in the card's own file (Shared/DrawnCard.swift) it asks the server to have
/// Apple start one here. What goes up: this phone's start token and an opaque id made up for it, whose meaning
/// stays on this phone; and, in quiet hours only, whether they're awake (`awake`, request 568). An open app starts its card itself
/// (App/DrawnOnScreen.swift).
enum LiveStart {
    /// True when Apple took it.
    static func ask(item: String, drawing: [String: Any], at: Date = .distantPast, awake: Bool? = nil, timeout: TimeInterval) -> Bool {
        guard let token = DrawnPrefs.startToken, let base = CoreHostConfig.extensionApiBase(allowedHosts: RustCore.allowedApiHosts),
              let key = AppKeychain.extensionKey() else { return false }
        let opaque = UUID().uuidString
        guard DrawnCards.write(opaque, item: item, drawing: drawing, now: max(Date(), at)) else { return false }
        var request = URLRequest(url: base.appendingPathComponent("widget/live-start"), cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: timeout)
        request.httpMethod = "POST"
        request.setValue("Bearer \(key)", forHTTPHeaderField: "Authorization")
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        var body: [String: Any] = ["token": token, "id": opaque]
        if let awake { body["awake"] = awake }
        request.httpBody = try? JSONSerialization.data(withJSONObject: body)
        let done = DispatchSemaphore(value: 0)
        let answer = Answer()
        URLSession.shared.dataTask(with: request) { data, response, _ in
            if (response as? HTTPURLResponse) != nil { 
                answer.started = LiveStart.started(data)
                // Apple knows this token no more: the app's next one takes its place.
                if LiveStart.dead(data), DrawnPrefs.startToken == token { DrawnPrefs.startToken = nil }
            }
            done.signal()
        }.resume()
        _ = done.wait(timeout: .now() + timeout)
        let started = answer.started
        // Refused: no card will read it. No answer in time: one may still come, so its file stays.
        if started == false { DrawnCards.forget(opaque) }
        return started == true
    }

    /// The server's `{ started }`; anything else is a no.
    static func started(_ data: Data?) -> Bool {
        data.flatMap { (try? JSONSerialization.jsonObject(with: $0)) as? [String: Any] }?["started"] as? Bool ?? false
    }

    /// The server's `{ dead }`: Apple said the start token is over.
    static func dead(_ data: Data?) -> Bool {
        data.flatMap { (try? JSONSerialization.jsonObject(with: $0)) as? [String: Any] }?["dead"] as? Bool ?? false
    }

    private final class Answer: @unchecked Sendable {
        private let lock = NSLock()
        private var value: Bool?
        var started: Bool? {
            get { lock.withLock { value } }
            set { lock.withLock { value = newValue } }
        }
    }
}
#endif
