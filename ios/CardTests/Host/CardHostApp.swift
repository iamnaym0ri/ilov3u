import UIKit

/// The host for the card tests (CardHostTests): an empty app that compiles the notification cards
/// the way the content extension does (ios/scripts/card-tests.rb), so the tests can draw them.
@main
final class CardHostApp: UIResponder, UIApplicationDelegate {
    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        let window = UIWindow(frame: UIScreen.main.bounds)
        window.rootViewController = UIViewController()
        window.makeKeyAndVisible()
        self.window = window
        return true
    }
}
