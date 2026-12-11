import UIKit

/// The host for the Keychain tests (KeychainHostTests): an empty app whose only job is to give the
/// test bundle a real app's Keychain, with the same App Group the real app has, on the Simulator.
/// A package's tests run without a host app and get -34018 (no Keychain entitlement) there.
@main
final class HostApp: UIResponder, UIApplicationDelegate {
    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        let window = UIWindow(frame: UIScreen.main.bounds)
        window.rootViewController = UIViewController()
        window.makeKeyAndVisible()
        self.window = window
        return true
    }
}
