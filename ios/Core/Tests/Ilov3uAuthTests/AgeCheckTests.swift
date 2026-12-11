import Ilov3uAuth
import XCTest

/// The age question (phase 6b): Apple's Declared Age Range where it's there, the birth year otherwise.
final class AgeCheckTests: XCTestCase {
    func testARangeAtOrAbove18IsAnAdult() {
        XCTAssertEqual(AgeCheck.decide(.range(lower: 18, upper: nil)), .adult)
        XCTAssertEqual(AgeCheck.decide(.range(lower: 21, upper: 25)), .adult)
    }

    func testARangeBelow18IsAMinor() {
        XCTAssertEqual(AgeCheck.decide(.range(lower: nil, upper: 17)), .minor)
        XCTAssertEqual(AgeCheck.decide(.range(lower: 13, upper: 15)), .minor)
    }

    func testEverythingElseFallsBackToTheBirthYear() {
        XCTAssertEqual(AgeCheck.decide(.unavailable), .askBirthYear)
        XCTAssertEqual(AgeCheck.decide(.declined), .askBirthYear)
        XCTAssertEqual(AgeCheck.decide(.range(lower: nil, upper: nil)), .askBirthYear)
        XCTAssertEqual(AgeCheck.decide(.range(lower: 16, upper: nil)), .askBirthYear, "a range that straddles 18 decides nothing")
    }

    struct Failed: Error {}

    func testNoAPIOrAFailingOneFallsBackToTheBirthYear() async {
        let none = await AgeCheck.run(nil)
        XCTAssertEqual(none, .askBirthYear, "before iOS 26 there's no API to ask")
        let failing = await AgeCheck.run { throw Failed() }
        XCTAssertEqual(failing, .askBirthYear, "the API's errors (not available, invalid request)")
        let adult = await AgeCheck.run { .range(lower: 18, upper: nil) }
        XCTAssertEqual(adult, .adult)
        let declined = await AgeCheck.run { .declined }
        XCTAssertEqual(declined, .askBirthYear)
    }
}
