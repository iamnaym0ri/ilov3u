import AVFoundation
import Capacitor
import CoreLocation
import Ilov3uKit
import MusicKit
import Photos
import UIKit
import UserNotifications

/// What the phone lets ilov3u do (request 542), each "on", "ask" (never asked), "off" (Settings decides) or
/// "none" (not on this phone, or not in this region). `ask` shows iOS's own question at once.
enum AskingPhone {
    static let whats = ["notifications", "microphone", "camera", "photos", "location", "music", "lockscreen"]

    static func all() async -> [String: Any] {
        var said: [String: Any] = [:]
        for what in whats { said[what] = await state(what) }
        return said
    }

    static func state(_ what: String) async -> String {
        switch what {
        case "notifications":
            switch await UNUserNotificationCenter.current().notificationSettings().authorizationStatus {
            case .notDetermined: return "ask"
            case .denied: return "off"
            default: return "on"
            }
        case "microphone": return media(.audio)
        // The simulator has none.
        case "camera": return AVCaptureDevice.default(for: .video) == nil ? "none" : media(.video)
        case "photos":
            switch PHPhotoLibrary.authorizationStatus(for: .addOnly) {
            case .notDetermined: return "ask"
            case .authorized, .limited: return "on"
            default: return "off"
            }
        case "location":
            guard RegionGate.shared.distanceAllowed else { return "none" }
            switch await MainActor.run(body: { CLLocationManager().authorizationStatus }) {
            case .notDetermined: return "ask"
            case .authorizedWhenInUse, .authorizedAlways: return "on"
            default: return "off"
            }
        case "music":
            switch MusicAuthorization.currentStatus {
            case .notDetermined: return "ask"
            case .authorized: return "on"
            default: return "off"
            }
        case "lockscreen":
            let card = DrawnOnScreen.cardDoor
            return card == "waiting" ? "ask" : card
        default: return "none"
        }
    }

    private static func media(_ type: AVMediaType) -> String {
        switch AVCaptureDevice.authorizationStatus(for: type) {
        case .notDetermined: return "ask"
        case .authorized: return "on"
        default: return "off"
        }
    }

    /// iOS's own question, only while it was never answered.
    static func ask(_ what: String) async -> String {
        guard await state(what) == "ask" else { return await state(what) }
        switch what {
        case "notifications": _ = try? await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .badge, .sound])
        case "microphone": _ = await AVCaptureDevice.requestAccess(for: .audio)
        case "camera": _ = await AVCaptureDevice.requestAccess(for: .video)
        case "photos": _ = await PHPhotoLibrary.requestAuthorization(for: .addOnly)
        case "location": await LocationQuestion().ask()
        case "music": _ = await MusicAuthorization.request()
        case "lockscreen":
            let name = await CorePlugin.partnerName()
            _ = await MainActor.run { DrawnOnScreen.askEarly(name: name) }
        default: break
        }
        return await state(what)
    }
}

/// "While using the app", once.
@MainActor
private final class LocationQuestion: NSObject, @preconcurrency CLLocationManagerDelegate {
    private var manager: CLLocationManager?
    private var done: CheckedContinuation<Void, Never>?

    func ask() async {
        await withCheckedContinuation { continuation in
            done = continuation
            let manager = CLLocationManager()
            self.manager = manager
            manager.delegate = self
            manager.requestWhenInUseAuthorization()
        }
    }

    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        guard manager.authorizationStatus != .notDetermined else { return }
        done?.resume()
        done = nil
    }
}

extension ToolsPlugin {
    @objc func allows(_ call: CAPPluginCall) {
        Task { call.resolve(await AskingPhone.all()) }
    }

    @objc func ask(_ call: CAPPluginCall) {
        guard let what = call.getString("what"), AskingPhone.whats.contains(what) else { return call.reject("Ask for what?", "bad_input") }
        Task { call.resolve(["state": await AskingPhone.ask(what)]) }
    }

    /// ilov3u's own page in the phone's Settings; for notifications, theirs.
    @objc func openSettings(_ call: CAPPluginCall) {
        let page = call.getString("what") == "notifications" ? UIApplication.openNotificationSettingsURLString : UIApplication.openSettingsURLString
        DispatchQueue.main.async {
            guard let url = URL(string: page) else { return call.resolve(["opened": false]) }
            UIApplication.shared.open(url) { opened in call.resolve(["opened": opened]) }
        }
    }
}
