import Capacitor
import Foundation
import Ilov3uKit
import StoreKit

/// Where distance is off (phase 6c; Ilov3uKit's DistanceRegion, src/lib/region.js), registered in
/// MainViewController as "AppRegion". It reads StoreKit's App Store storefront when the app opens and
/// listens for changes (`Storefront.updates`), and hands each answer to RegionGate, which
/// LocationPlugin asks before any location request:
/// - state() → { storefront: "KOR" | … | null, distanceAllowed }: after StoreKit's first answer (or
///   three seconds, then what this phone last knew).
/// - "regionChange" event, with the same, whenever it changes.
/// - units() → { miles, hour24 }: the phone's own measurement system and clock (lists/125, Ilov3uKit's
///   PhoneUnits), asked at every launch and return (src/lib/region.js phoneUnits).
/// Nothing about the storefront or the units leaves the phone.
@objc(RegionPlugin)
public class RegionPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "RegionPlugin"
    public let jsName = "AppRegion"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "state", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "units", returnType: CAPPluginReturnPromise),
    ]

    private var watch: Task<Void, Never>?
    private var first: Task<Void, Never>?

    override public func load() {
        RegionGate.shared.onChange { [weak self] state in
            self?.notifyListeners("regionChange", data: state.json, retainUntilConsumed: true)
        }
        // When the app opens: StoreKit's current storefront, then every change.
        first = Task.detached(priority: .userInitiated) {
            RegionGate.shared.apply(storefront: await Storefront.current?.countryCode)
        }
        watch = Task.detached(priority: .utility) {
            for await storefront in Storefront.updates {
                RegionGate.shared.apply(storefront: storefront.countryCode)
            }
        }
    }

    deinit {
        watch?.cancel()
        first?.cancel()
    }

    @objc func units(_ call: CAPPluginCall) {
        call.resolve(PhoneUnits.json())
    }

    @objc func state(_ call: CAPPluginCall) {
        let first = self.first
        Task {
            // StoreKit's first answer, but never more than three seconds of waiting.
            await withTaskGroup(of: Void.self) { group in
                group.addTask { await first?.value }
                group.addTask { try? await Task.sleep(nanoseconds: 3_000_000_000) }
                await group.next()
                group.cancelAll()
            }
            call.resolve(RegionGate.shared.state.json)
        }
    }
}
