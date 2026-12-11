import UserNotifications

// The lab's notification service extension. Since phase 4a the real one opens content pushes
// through the core and the widget reads the core's store; the lab has no core, so this one only
// passes the notification on.
final class NotificationService: UNNotificationServiceExtension {
    override func didReceive(_ request: UNNotificationRequest,
                             withContentHandler contentHandler: @escaping (UNNotificationContent) -> Void) {
        contentHandler(request.content)
    }
}
