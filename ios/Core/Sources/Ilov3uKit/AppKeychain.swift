// The app's own Keychain items besides the core's keys (ACCOUNTS.md section 2; the core's are in
// CoreHost.swift). One place names them all, so the host-app tests (ios/KeychainTests) check the
// same items the app and its extensions use.
//
// - The session (the sign-in's access and refresh tokens, this device's id and the account's id):
//   app-only (no access group named, so the app's own default group, which no extension can read)
//   and this device only (never in a backup, never on another phone).
// - The extension key (`ilu_…`, ACCOUNTS.md section 2): in the group the app and its extensions
//   share, this device only. It reaches only the widget, notification and signal routes.
// - Nothing here is synced: the recovery code (CoreHost.recoveryItem) is the only synced item.
import Foundation

public enum AppKeychain {
    /// The group the app and its extensions share (the App Group, which is also a Keychain group).
    public static let sharedGroup = "group.love.ilov3u.app"
    public static let sessionService = "love.ilov3u.session"
    public static let extensionService = "love.ilov3u.extension-key"

    /// The session: app-only, this device only.
    public static func sessionItem() -> CoreKeyItem {
        CoreKeyItem(service: sessionService, account: "session", group: nil)
    }

    /// The extension key: in the shared group (nil: the process's default group, for tests).
    public static func extensionKeyItem(group: String? = sharedGroup) -> CoreKeyItem {
        CoreKeyItem(service: extensionService, account: "extension-key", group: group)
    }

    /// The extension key as the widgets and the notification extension read it (nil until the app
    /// has asked the server for one, or after signing out).
    public static func extensionKey(in keys: CoreKeyStore = SystemKeychain(), group: String? = sharedGroup) -> String? {
        guard let data = try? keys.read(extensionKeyItem(group: group)), let key = String(data: data, encoding: .utf8),
              key.hasPrefix("ilu_"), key.count <= 100 else { return nil }
        return key
    }
}

/// The session's tokens, kept as one JSON value in the app-only item. The page hands its sign-in's
/// answer over and reads it back when the app starts; nothing else reads it.
public struct SessionVault {
    let keys: CoreKeyStore
    let item: CoreKeyItem

    public init(keys: CoreKeyStore = SystemKeychain(), item: CoreKeyItem = AppKeychain.sessionItem()) {
        self.keys = keys
        self.item = item
    }

    /// The stored JSON object, or nil (none, or not readable as one).
    public func read() throws -> [String: Any]? {
        guard let data = try keys.read(item) else { return nil }
        return (try? JSONSerialization.jsonObject(with: data)) as? [String: Any]
    }

    /// Keeps `value` (it must be a JSON object holding at least an access token).
    public func write(_ value: [String: Any]) throws {
        guard JSONSerialization.isValidJSONObject(value), value["accessToken"] is String else { throw CoreHostError.badInput("a session needs an access token") }
        try keys.write(try JSONSerialization.data(withJSONObject: value), to: item)
    }

    public func clear() {
        keys.remove(item)
    }
}
