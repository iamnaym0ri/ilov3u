import Capacitor
import CoreLocation
import Foundation
import Ilov3uKit

/// The phone's approximate location for distance (phase 5c, decision M6; src/lib/location.js),
/// registered in MainViewController as "AppLocation":
/// - status() → { status: "notDetermined" | "denied" | "restricted" | "whenInUse", reduced }
/// - request() → { granted, denied }: asks for "while using the app" once (after that, Settings
///   decides). Never "always", never a background mode.
/// - current({ ask }) → { lat, lon, accuracy }: one fix, approximate (Info.plist's
///   NSLocationDefaultAccuracyReduced, and kCLLocationAccuracyReduced here), only while the app is
///   open. The page hands it to the core, which rounds it again and seals it; nothing is kept here.
/// Phase 6c: in an App Store storefront where distance is off (South Korea; RegionPlugin and
/// Ilov3uKit's RegionGate), request() and current() refuse with "region" and never ask iOS.
@objc(LocationPlugin)
public class LocationPlugin: CAPPlugin, CAPBridgedPlugin, CLLocationManagerDelegate {
    public let identifier = "LocationPlugin"
    public let jsName = "AppLocation"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "request", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "current", returnType: CAPPluginReturnPromise),
    ]

    /// Made on the main thread (CLLocationManager wants a run loop); its delegate calls come there.
    private var manager: CLLocationManager?
    private var waitingForAnswer: [CAPPluginCall] = []
    private var waitingForFix: [CAPPluginCall] = []
    private var fixTimeout: DispatchWorkItem?

    private func onMain(_ work: @escaping (CLLocationManager) -> Void) {
        DispatchQueue.main.async { [weak self] in
            guard let self else { return }
            if self.manager == nil {
                let manager = CLLocationManager()
                manager.delegate = self
                manager.desiredAccuracy = kCLLocationAccuracyReduced
                manager.pausesLocationUpdatesAutomatically = true
                self.manager = manager
            }
            work(self.manager!)
        }
    }

    private static func name(_ status: CLAuthorizationStatus) -> String {
        switch status {
        case .notDetermined: return "notDetermined"
        case .denied: return "denied"
        case .restricted: return "restricted"
        // "Always" is never asked for; if Settings gave it, it reads as while-in-use here.
        case .authorizedWhenInUse, .authorizedAlways: return "whenInUse"
        @unknown default: return "denied"
        }
    }

    private static func allowed(_ status: CLAuthorizationStatus) -> Bool {
        status == .authorizedWhenInUse || status == .authorizedAlways
    }

    @objc func status(_ call: CAPPluginCall) {
        onMain { manager in
            call.resolve(["status": Self.name(manager.authorizationStatus), "reduced": manager.accuracyAuthorization == .reducedAccuracy])
        }
    }

    @objc func request(_ call: CAPPluginCall) {
        guard RegionGate.shared.distanceAllowed else { return call.reject("Distance isn’t available in your region", "region") }
        onMain { [weak self] manager in
            guard let self else { return }
            let status = manager.authorizationStatus
            guard status == .notDetermined else {
                return call.resolve(["granted": Self.allowed(status), "denied": status == .denied || status == .restricted])
            }
            self.waitingForAnswer.append(call)
            manager.requestWhenInUseAuthorization()
        }
    }

    @objc func current(_ call: CAPPluginCall) {
        let ask = call.getBool("ask") ?? false
        guard RegionGate.shared.distanceAllowed else { return call.reject("Distance isn’t available in your region", "region") }
        onMain { [weak self] manager in
            guard let self else { return }
            let status = manager.authorizationStatus
            if status == .notDetermined, ask {
                self.waitingForFix.append(call)
                manager.requestWhenInUseAuthorization()
                return
            }
            guard Self.allowed(status) else { return call.reject("Location is off for ilov3u", "denied") }
            self.waitingForFix.append(call)
            self.startFix(manager)
        }
    }

    /// A place iOS found this recently is as good as a new one for "about N km", and it's there at once.
    private static let recent: TimeInterval = 10 * 60

    private func startFix(_ manager: CLLocationManager) {
        if let known = manager.location, known.horizontalAccuracy >= 0, -known.timestamp.timeIntervalSinceNow < Self.recent {
            return finishFix(known, failure: nil)
        }
        guard fixTimeout == nil else { return }
        let timeout = DispatchWorkItem { [weak self] in self?.finishFix(nil, failure: "timeout") }
        fixTimeout = timeout
        DispatchQueue.main.asyncAfter(deadline: .now() + 20, execute: timeout)
        manager.requestLocation()
    }

    private func finishFix(_ location: CLLocation?, failure: String?) {
        fixTimeout?.cancel()
        fixTimeout = nil
        let calls = waitingForFix
        waitingForFix = []
        for call in calls {
            if let location {
                call.resolve(["lat": location.coordinate.latitude, "lon": location.coordinate.longitude, "accuracy": location.horizontalAccuracy])
            } else {
                call.reject("No location just now", failure ?? "unavailable")
            }
        }
    }

    public func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        let status = manager.authorizationStatus
        guard status != .notDetermined else { return }
        let answered = waitingForAnswer
        waitingForAnswer = []
        for call in answered {
            call.resolve(["granted": Self.allowed(status), "denied": status == .denied || status == .restricted])
        }
        guard !waitingForFix.isEmpty else { return }
        if Self.allowed(status) {
            startFix(manager)
        } else {
            let calls = waitingForFix
            waitingForFix = []
            calls.forEach { $0.reject("Location is off for ilov3u", "denied") }
        }
    }

    public func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard let last = locations.last else { return }
        finishFix(last, failure: nil)
    }

    public func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        let code = (error as? CLError)?.code == .denied ? "denied" : "unavailable"
        finishFix(nil, failure: code)
    }
}
