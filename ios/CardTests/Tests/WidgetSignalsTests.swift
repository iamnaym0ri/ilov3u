import XCTest
@testable import CardHost

/// The pure part of the little signals widget's choice (Shared/WidgetSignals.swift): what is kept, and what stands in each place.
final class WidgetSignalsTests: XCTestCase {
    private let own = "0f8fad5b-d9cb-469f-a165-70867728950e"
    private let other = "7c9e6679-7425-40de-944b-e07fc1f90ae7"

    func testNothingChosen() {
        XCTAssertEqual(WidgetSignals.places([], count: 4, own: [own]), ["thinking", "love", "hug", "kiss"])
        XCTAssertEqual(WidgetSignals.places([], count: 6, own: []), ["thinking", "love", "hug", "kiss", "miss", "night"])
    }

    func testTheOrderIsTheList() {
        XCTAssertEqual(WidgetSignals.places(["night", own, "eat", "hug"], count: 4, own: [own]), ["night", own, "eat", "hug"])
    }

    func testAShortListIsFilledUp() {
        XCTAssertEqual(WidgetSignals.places(["love", own], count: 4, own: [own]), ["love", own, "thinking", "hug"])
    }

    func testOneThatIsGoneLeavesItsPlaceAndComesBack() {
        let chosen = ["hug", own, "thinking", other]
        XCTAssertEqual(WidgetSignals.places(chosen, count: 4, own: [other]), ["hug", "love", "thinking", other])
        XCTAssertEqual(WidgetSignals.places(chosen, count: 4, own: []), ["hug", "love", "thinking", "kiss"])
        XCTAssertEqual(WidgetSignals.places(chosen, count: 4, own: [own, other]), chosen)
    }

    func testSixPlacesAreAlwaysFull() {
        let gone = (0..<6).map { "gone-\($0)" }
        XCTAssertEqual(WidgetSignals.places(gone, count: 6, own: []), ["thinking", "love", "hug", "kiss", "miss", "night"])
    }

    func testWhatComesInIsCleaned() {
        let list: [Any] = ["hug", 7, "hug", "", String(repeating: "x", count: 81), own, "love", "kiss", "miss"]
        XCTAssertEqual(WidgetSignals.clean(list, most: 4), ["hug", own, "love", "kiss"])
        XCTAssertEqual(WidgetSignals.clean(list, most: 6), ["hug", own, "love", "kiss", "miss"])
    }

    func testAListLeftOutStays() throws {
        let name = "widget-signals-tests"
        let defaults = try XCTUnwrap(UserDefaults(suiteName: name))
        defer { defaults.removePersistentDomain(forName: name) }
        XCTAssertEqual(WidgetSignals.saved(in: defaults), WidgetSignals())
        WidgetSignals.save(four: ["kiss"], six: ["hug", own], in: defaults)
        XCTAssertEqual(WidgetSignals.save(four: nil, six: ["night"], in: defaults), WidgetSignals(four: ["kiss"], six: ["night"]))
        XCTAssertEqual(WidgetSignals.saved(in: defaults), WidgetSignals(four: ["kiss"], six: ["night"]))
    }
}
