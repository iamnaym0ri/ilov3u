import Foundation
import WidgetKit

// iOS 26: WidgetKit push updates. The server can wake this widget with an APNs push of type
// `widgets` (topic love.ilov3u.app.push-type.widgets, payload {"aps":{"content-changed":true}}),
// which reloads its timeline like reloadTimelines does. It's an extra path on top of the
// notification service extension: it also reaches partner A's widget when partner A has notifications turned
// off, for notes delivered quietly at night, and partner B's widget the moment partner A opens partner B's note.
// Apple budgets these pushes like reloads, so the server sends one per real change only.
//
// WidgetKit hands the push token to this handler (never to UNUserNotificationCenter). It is kept in
// the App Group (notesWidget.pushToken) and sent to POST /api/widget/push-token with this device's
// extension key (server/routes/widget.js; the token belongs to the device). The server sends the
// push whenever an item for this person lands (server/push/widgets.js): a wake-up with no content,
// the widget reads what's new from the core's store. Every widget that names this handler is woken.
// Needs: the Push Notifications capability (aps-environment) on the Widgets target.

enum NotesWidgetPush {
    /// On since phase 4b (POST /api/widget/push-token). The card labs turn it off.
    nonisolated(unsafe) static var uploads = true

    static func store(_ token: Data) -> String {
        let hex = token.map { String(format: "%02x", $0) }.joined()
        NotesWidgetMailbox.defaults?.set(hex, forKey: NotesWidgetMailbox.pushTokenKey)
        return hex
    }

    static func upload(_ hex: String) async {
        guard uploads, AppAPI.isSetUp, let key = AppAPI.key else { return }
        var request = URLRequest(url: AppAPI.base.appendingPathComponent("api/widget/push-token"),
                                 cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 20)
        request.httpMethod = "POST"
        request.setValue("Bearer \(key)", forHTTPHeaderField: "Authorization")
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        #if DEBUG
        let environment = "development"
        #else
        let environment = "production"
        #endif
        request.httpBody = try? JSONSerialization.data(withJSONObject: ["token": hex, "env": environment])
        _ = try? await URLSession.shared.data(for: request)
    }
}

@available(iOS 26.0, *)
struct NotesWidgetPushHandler: WidgetPushHandler {
    init() {}

    func pushTokenDidChange(_ pushInfo: WidgetPushInfo, widgets: [WidgetInfo]) {
        let hex = NotesWidgetPush.store(pushInfo.token)
        Task { await NotesWidgetPush.upload(hex) }
    }
}
