import Capacitor
import CoreLocation
import Foundation
import Ilov3uKit
import WeatherKit

/// The weather where this phone is (request 542), from Apple's WeatherKit, registered in MainViewController as
/// "AppWeather":
/// - now() -> { sky, wind, temp, at, fahrenheit }, or null: no entitlement in this build, location never
///   allowed (it never asks), or no answer;
/// - mornings({ on, cold, hot }) -> { planned }: Mornings.swift;
/// - quiet({ start, end } | {}): this person's quiet hours, for the mornings (src/lib/morningQuiet.js);
/// - attribution() -> { mark: { light, dark }, legal }, or null: Apple's mark and its page, which must be shown.
/// Apple gets the approximate place, rounded to a tenth of a degree (about 10 km); our server gets nothing.
///
/// WeatherKit is ticked on the App ID since request 548. With ILOV3U_WEATHERKIT (Config/Base.xcconfig)
/// empty the entitlement stays out, and everything here answers null.
@objc(WeatherPlugin)
public class WeatherPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "WeatherPlugin"
    public let jsName = "AppWeather"
    public let pluginMethods: [CAPPluginMethod] = ["now", "mornings", "quiet", "attribution"].map { CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise) }

    static var here: Bool { (Bundle.main.object(forInfoDictionaryKey: "Ilov3uWeather") as? String)?.isEmpty == false }
    static var fahrenheit: Bool { UnitTemperature(forLocale: .current) == .fahrenheit }

    private var last: (at: Date, said: [String: Any])?

    @objc func now(_ call: CAPPluginCall) {
        Task { @MainActor in
            if let last, Date().timeIntervalSince(last.at) < 15 * 60 { return call.resolve(last.said) }
            guard let said = try? await Self.read() else { return call.resolve() }
            last = (Date(), said)
            call.resolve(said)
        }
    }

    /// What Apple says of here, or nil without the entitlement or a place; throws what WeatherKit throws.
    @MainActor
    private static func read() async throws -> [String: Any]? {
        guard here, let place = await RoughPlace.now() else { return nil }
        let current = try await WeatherService.shared.weather(for: place, including: .current)
        return [
            "sky": WeatherWords.sky(current.condition),
            "wind": WeatherWords.wind(current.wind.speed.converted(to: .kilometersPerHour).value),
            "temp": Int(current.temperature.converted(to: .celsius).value.rounded()),
            "at": Int(current.date.timeIntervalSince1970),
            "fahrenheit": fahrenheit,
        ]
    }

    private static func source() async throws -> [String: Any] {
        let from = try await WeatherService.shared.attribution
        return ["mark": ["light": from.combinedMarkLightURL.absoluteString, "dark": from.combinedMarkDarkURL.absoluteString], "legal": from.legalPageURL.absoluteString]
    }

    #if DEBUG
    /// `--ui-test-weather` (request 548): what the page would be told, or the error's domain and code, for the run to read.
    static func prove(to file: URL) async {
        func said(_ ask: () async throws -> [String: Any]?) async -> Any {
            do { return try await ask() ?? NSNull() } catch { return ["domain": (error as NSError).domain, "code": (error as NSError).code] as [String: Any] }
        }
        // Each as it comes, with how long it took: one that never answers is seen too.
        var all: [String: Any] = ["here": here]
        func write() { try? JSONSerialization.data(withJSONObject: all, options: [.sortedKeys, .prettyPrinted]).write(to: file) }
        write()
        for (name, ask) in [("attribution", source), ("now", read)] as [(String, () async throws -> [String: Any]?)] {
            let from = Date()
            all[name] = await said(ask)
            all["\(name) took"] = (Date().timeIntervalSince(from) * 100).rounded() / 100
            write()
        }
    }
    #endif

    @objc func mornings(_ call: CAPPluginCall) {
        let cold = call.getArray("cold", String.self) ?? [], hot = call.getArray("hot", String.self) ?? []
        let on = call.getBool("on") ?? false
        Task { @MainActor in
            guard on else {
                await Mornings.off()
                return call.resolve(["planned": 0])
            }
            // No forecast now: what's planned stays.
            guard Self.here, let place = await RoughPlace.now(),
                  let (hours, days) = try? await WeatherService.shared.weather(for: place, including: .hourly, .daily) else { return call.resolve(["planned": NSNull()]) }
            let calendar = Calendar.current
            let ahead: [Mornings.Day] = (0..<4).compactMap { offset in
                guard let date = calendar.date(byAdding: .day, value: offset, to: Date()), let day = days.forecast.first(where: { calendar.isDate($0.date, inSameDayAs: date) }) else { return nil }
                let before = hours.forecast.filter { calendar.isDate($0.date, inSameDayAs: date) && (6..<12).contains(calendar.component(.hour, from: $0.date)) }
                    .map { $0.temperature.converted(to: .celsius).value }.max()
                let warmest = day.highTemperature.converted(to: .celsius).value
                return Mornings.Day(day: calendar.dateComponents([.year, .month, .day], from: date), beforeNoon: before ?? warmest, warmest: warmest)
            }
            // Today's counts only until 7:45: three mornings from there.
            let next = ahead.filter { day in
                var when = day.day
                when.hour = Mornings.hour
                when.minute = Mornings.minute
                return calendar.date(from: when).map { $0 > Date() } ?? false
            }.prefix(3)
            call.resolve(["planned": await Mornings.set(Array(next), cold: cold, hot: hot, fahrenheit: Self.fahrenheit)])
        }
    }

    @objc func quiet(_ call: CAPPluginCall) {
        if let start = call.getString("start"), let end = call.getString("end") { Mornings.quiet = .init(start: start, end: end) } else { Mornings.quiet = nil }
        guard Mornings.inQuiet(Mornings.quiet) else { return call.resolve() }
        Task {
            await Mornings.off()
            call.resolve()
        }
    }

    @objc func attribution(_ call: CAPPluginCall) {
        guard Self.here else { return call.resolve() }
        Task {
            guard let from = try? await Self.source() else { return call.resolve() }
            call.resolve(from)
        }
    }
}

/// Where this phone is, roughly, only if location is already allowed (and never where distance is off).
@MainActor
private final class RoughPlace: NSObject, @preconcurrency CLLocationManagerDelegate {
    private let manager = CLLocationManager()
    private var done: CheckedContinuation<CLLocation?, Never>?

    static func now() async -> CLLocation? {
        guard RegionGate.shared.distanceAllowed else { return nil }
        let asking = RoughPlace()
        let status = asking.manager.authorizationStatus
        guard status == .authorizedWhenInUse || status == .authorizedAlways else { return nil }
        return await asking.find().map { CLLocation(latitude: ($0.coordinate.latitude * 10).rounded() / 10, longitude: ($0.coordinate.longitude * 10).rounded() / 10) }
    }

    private func find() async -> CLLocation? {
        if let known = manager.location, -known.timestamp.timeIntervalSinceNow < 3600 { return known }
        return await withCheckedContinuation { continuation in
            done = continuation
            manager.desiredAccuracy = kCLLocationAccuracyReduced
            manager.delegate = self
            manager.requestLocation()
        }
    }

    private func finish(_ location: CLLocation?) {
        done?.resume(returning: location)
        done = nil
    }
    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) { finish(locations.last) }
    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) { finish(nil) }
}
