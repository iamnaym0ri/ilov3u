import XCTest
@testable import Ilov3uKit

/// Phase 6c: distance is off in South Korea's App Store storefront ("KOR"), whatever the phone's
/// language or place; an unknown storefront keeps the last one known on this phone.
final class DistanceRegionTests: XCTestCase {
    private var store: UserDefaults!
    private let suite = "ilov3u.tests.region.\(UUID().uuidString)"

    override func setUp() {
        store = UserDefaults(suiteName: suite)
    }

    override func tearDown() {
        store.removePersistentDomain(forName: suite)
    }

    func testKoreaStorefrontTurnsDistanceOff() {
        XCTAssertFalse(DistanceRegion.allowed(storefront: "KOR"))
        XCTAssertFalse(DistanceRegion.allowed(storefront: "kor"))
        XCTAssertFalse(DistanceRegion.allowed(storefront: " KOR "))
        for other in ["USA", "GBR", "JPN", "PRK", "FRA", "KO", "KR"] {
            XCTAssertTrue(DistanceRegion.allowed(storefront: other), other)
        }
        XCTAssertTrue(DistanceRegion.allowed(storefront: nil), "unknown, and never known: allowed")
        XCTAssertTrue(DistanceRegion.allowed(storefront: ""))
        let state = DistanceRegion.State(storefront: "KOR")
        XCTAssertEqual(state.json["storefront"] as? String, "KOR")
        XCTAssertEqual(state.json["distanceAllowed"] as? Bool, false)
        XCTAssertTrue(DistanceRegion.State(storefront: nil).json["storefront"] is NSNull)
    }

    func testTheGateRemembersTheStorefrontAndTellsChanges() {
        let gate = RegionGate(store: store)
        XCTAssertTrue(gate.distanceAllowed)
        var told: [DistanceRegion.State] = []
        gate.onChange { told.append($0) }
        XCTAssertFalse(gate.apply(storefront: "KOR").distanceAllowed)
        XCTAssertFalse(gate.distanceAllowed)
        XCTAssertEqual(told.map(\.storefront), ["KOR"])
        // StoreKit not answering keeps Korea; the same answer again tells nobody.
        XCTAssertFalse(gate.apply(storefront: nil).distanceAllowed)
        gate.apply(storefront: "kor")
        XCTAssertEqual(told.count, 1)
        // The next launch starts from what was known.
        XCTAssertFalse(RegionGate(store: store).distanceAllowed)
        // Moving the App Store account to another country turns it back.
        XCTAssertTrue(gate.apply(storefront: "USA").distanceAllowed)
        XCTAssertEqual(told.map(\.storefront), ["KOR", "USA"])
        XCTAssertTrue(RegionGate(store: store).distanceAllowed)
    }
}
