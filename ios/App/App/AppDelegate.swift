import UIKit
import Capacitor
import Ilov3uKit

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?
    #if DEBUG
    private static var previewed = false
    #endif

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // Each kind of notification gets its buttons ("♡ back", "Reply", "Open"), and the delegate is
        // set before launch finishes so a button pressed while the app was closed is still heard
        // (Notifications.swift).
        AppNotificationCategories.register()
        NotificationDelegate.shared.install()
        // Drawings on the lock screen (request 503).
        DrawnOnScreen.start()
        // Photos and films still on their way go on (SendJobs.swift).
        SendJobs.begin()
        #if DEBUG
        NotificationCenter.default.addObserver(forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main) { _ in
            if !AppDelegate.previewed { AppDelegate.previewed = true; DrawnOnScreen.previewFromArguments() }
        }
        #endif
        return true
    }

    func applicationWillResignActive(_ application: UIApplication) {
        // Sent when the application is about to move from active to inactive state. This can occur for certain types of temporary interruptions (such as an incoming phone call or SMS message) or when the user quits the application and it begins the transition to the background state.
        // Use this method to pause ongoing tasks, disable timers, and invalidate graphics rendering callbacks. Games should use this method to pause the game.
    }

    func applicationDidEnterBackground(_ application: UIApplication) {
        // Use this method to release shared resources, save user data, invalidate timers, and store enough application state information to restore your application to its current state in case it is terminated later.
        // If your application supports background execution, this method is called instead of applicationWillTerminate: when the user quits.
    }

    func applicationWillEnterForeground(_ application: UIApplication) {
        // Called as part of the transition from the background to the active state; here you can undo many of the changes made on entering the background.
    }

    func applicationDidBecomeActive(_ application: UIApplication) {
        // Restart any tasks that were paused (or not yet started) while the application was inactive. If the application was previously in the background, optionally refresh the user interface.
    }

    func applicationWillTerminate(_ application: UIApplication) {
        // Closed (request 498): the partner's phone shows it at once. The page is already gone, so it's
        // said here, and iOS waits a moment for it. A suspended app isn't told it was swiped away: then
        // the server lets "in the background" run out by itself.
        PresenceWord.sayClosed()
    }

    // iOS put a photo or a film up while the app was away, and started it for the rest (SendJobs.swift).
    func application(_ application: UIApplication, handleEventsForBackgroundURLSession identifier: String, completionHandler: @escaping () -> Void) {
        SendJobs.woken(completionHandler)
    }

    // Native notifications (@capacitor/push-notifications): hand Apple's device token, or the
    // failure, to the web side, which registers it with ilov3u for this install.
    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
        NotificationCenter.default.post(name: .capacitorDidRegisterForRemoteNotifications, object: deviceToken)
    }

    func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
        NotificationCenter.default.post(name: .capacitorDidFailToRegisterForRemoteNotifications, object: error)
    }

    func application(_ application: UIApplication,
                     configurationForConnecting connectingSceneSession: UISceneSession,
                     options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let config = UISceneConfiguration(name: "Default Configuration",
                                          sessionRole: connectingSceneSession.role)
        config.delegateClass = SceneDelegate.self
        return config
    }
}

/// The app's last word to the server as iOS ends it: POST /widget/presence with this device's narrow
/// extension key. Whether the app is open, and nothing else.
enum PresenceWord {
    static func sayClosed() {
        guard let base = CoreHostConfig.extensionApiBase(allowedHosts: RustCore.allowedApiHosts), let key = AppKeychain.extensionKey() else { return }
        var request = URLRequest(url: base.appendingPathComponent("widget/presence"), cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 2)
        request.httpMethod = "POST"
        request.setValue("Bearer \(key)", forHTTPHeaderField: "Authorization")
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = Data(#"{"state":"inactive"}"#.utf8)
        let done = DispatchSemaphore(value: 0)
        URLSession.shared.dataTask(with: request) { _, _, _ in done.signal() }.resume()
        _ = done.wait(timeout: .now() + 2)
    }
}
