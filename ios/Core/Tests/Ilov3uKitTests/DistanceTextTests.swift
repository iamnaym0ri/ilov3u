// The distance rounding table (phase 5c, decision M6): Ilov3uKit DistanceText words every case in
// shared/fixtures/distance-rounding.json exactly as shared/distance.js does (scripts/test-distance.mjs
// runs the same table on the page's side), in km and in miles, and reads miles from the same regions.
import Foundation
import XCTest
@testable import Ilov3uKit

final class DistanceTextTests: XCTestCase {
    private func table() throws -> [String: Any] {
        let url = URL(fileURLWithPath: #filePath)
            .deletingLastPathComponent() // Ilov3uKitTests
            .deletingLastPathComponent() // Tests
            .deletingLastPathComponent() // Core
            .deletingLastPathComponent() // ios
            .deletingLastPathComponent() // the repository
            .appendingPathComponent("shared/fixtures/distance-rounding.json")
        return try XCTUnwrap(try JSONSerialization.jsonObject(with: Data(contentsOf: url)) as? [String: Any])
    }

    func testEveryCaseInTheTableIsWordedTheSameAsThePage() throws {
        let cases = try XCTUnwrap(try table()["cases"] as? [[String: Any]])
        XCTAssertGreaterThanOrEqual(cases.count, 20)
        var miles = 0
        for row in cases {
            let km = try XCTUnwrap((row["km"] as? NSNumber)?.doubleValue)
            let inMiles = try XCTUnwrap(row["miles"] as? Bool)
            let text = try XCTUnwrap(row["text"] as? String)
            if inMiles { miles += 1 }
            XCTAssertEqual(DistanceText.round(km, miles: inMiles)?.text, text, "\(km) km, miles: \(inMiles)")
        }
        XCTAssertGreaterThan(miles, 3, "the table has miles cases")
    }

    func testTheRulesHold() {
        // Close by under 5 km, in either unit.
        XCTAssertEqual(DistanceText.round(4.9, miles: true), .init(close: true, value: nil, unit: nil, text: "close by"))
        // To 10 under 100, to 50 from 100.
        XCTAssertEqual(DistanceText.round(63, miles: false)?.value, 60)
        XCTAssertEqual(DistanceText.round(130, miles: false)?.value, 150)
        XCTAssertEqual(DistanceText.round(1_234, miles: false)?.text, "about 1,250 km")
        // Never "about 0".
        XCTAssertEqual(DistanceText.round(5.1, miles: false)?.value, 10)
        XCTAssertEqual(DistanceText.round(5.1, miles: true)?.text, "about 10 mi")
        // No distance, no words.
        XCTAssertNil(DistanceText.round(nil, miles: false))
        XCTAssertNil(DistanceText.round(-1, miles: false))
        XCTAssertNil(DistanceText.round(.nan, miles: false))
    }

    func testMilesFollowTheRegion() throws {
        let regions = try XCTUnwrap(try table()["regions"] as? [[String: Any]])
        XCTAssertFalse(regions.isEmpty)
        for row in regions {
            let locale = try XCTUnwrap(row["locale"] as? String)
            let miles = try XCTUnwrap(row["miles"] as? Bool)
            XCTAssertEqual(DistanceText.usesMiles(Locale(identifier: locale)), miles, locale)
        }
    }
}
