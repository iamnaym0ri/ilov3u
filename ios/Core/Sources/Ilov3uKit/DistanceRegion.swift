import Foundation

/// Where distance is off (phase 6c): South Korea's App Store storefront (StoreKit's
/// `Storefront.countryCode`, "KOR"), checked when the app opens and whenever the storefront changes
/// (the app's RegionPlugin). There distance has no switch and never asks for location, and the
/// person's own location items are deleted (src/lib/region.js); the partner reads "distance isn't
/// available in your partner's region".
///
/// The storefront is the App Store account's country, not where the phone is: it never needs the
/// location it guards. An unknown storefront (StoreKit hasn't answered yet, or can't) keeps the last
/// one known on this phone, and is allowed only when none ever was.
public enum DistanceRegion {
    /// ISO 3166-1 alpha-3, as StoreKit names storefronts.
    public static let distanceOff: Set<String> = ["KOR"]

    /// Whether distance may be on in this storefront (nil: unknown).
    public static func allowed(storefront: String?) -> Bool {
        guard let code = storefront?.trimmingCharacters(in: .whitespaces).uppercased(), !code.isEmpty else { return true }
        return !distanceOff.contains(code)
    }

    /// What the page is told: `{ storefront, distanceAllowed }`.
    public struct State: Equatable {
        public var storefront: String?
        public var distanceAllowed: Bool { DistanceRegion.allowed(storefront: storefront) }

        public init(storefront: String?) {
            self.storefront = storefront
        }

        public var json: [String: Any] {
            ["storefront": storefront ?? NSNull(), "distanceAllowed": distanceAllowed]
        }
    }
}

/// The storefront this phone last knew, kept across launches (UserDefaults), and told to whoever
/// listens when it changes. The app's RegionPlugin feeds it StoreKit's answers; LocationPlugin asks
/// it before any location request.
public final class RegionGate: @unchecked Sendable {
    public static let shared = RegionGate()
    public static let storeKey = "ilov3u.region.storefront"

    private let store: UserDefaults
    private let lock = NSLock()
    private var current: String?
    private var listeners: [(DistanceRegion.State) -> Void] = []

    public init(store: UserDefaults = .standard) {
        self.store = store
        current = store.string(forKey: Self.storeKey)
    }

    public var state: DistanceRegion.State {
        lock.lock()
        defer { lock.unlock() }
        return DistanceRegion.State(storefront: current)
    }

    public var distanceAllowed: Bool { state.distanceAllowed }

    /// StoreKit's answer: a code is kept (and told, if it changed); nil keeps what was known.
    @discardableResult
    public func apply(storefront: String?) -> DistanceRegion.State {
        let code = storefront?.trimmingCharacters(in: .whitespaces).uppercased()
        lock.lock()
        guard let code, !code.isEmpty, code != current else {
            let unchanged = DistanceRegion.State(storefront: current)
            lock.unlock()
            return unchanged
        }
        current = code
        store.set(code, forKey: Self.storeKey)
        let state = DistanceRegion.State(storefront: code)
        let told = listeners
        lock.unlock()
        told.forEach { $0(state) }
        return state
    }

    /// Called with the new state each time the storefront changes.
    public func onChange(_ listener: @escaping (DistanceRegion.State) -> Void) {
        lock.lock()
        listeners.append(listener)
        lock.unlock()
    }
}
