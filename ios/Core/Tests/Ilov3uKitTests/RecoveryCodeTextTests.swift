import XCTest
@testable import Ilov3uKit

/// The recovery code's alert: seven groups of four, whatever the core's separators.
final class RecoveryCodeTextTests: XCTestCase {
    func testTheCoresDashesArentCountedIntoTheGroups() {
        XCTAssertEqual(
            RecoveryCodeText.grouped("ABCD-EFGH-JKMN-PQRS-TVWX-YZ01-2345"),
            "ABCD EFGH JKMN PQRS TVWX YZ01 2345"
        )
    }

    func testANewCodeShowsAsSevenGroupsOfFour() throws {
        let shown = RecoveryCodeText.grouped(try newRecoveryCode())
        XCTAssertNotNil(shown.range(of: "^[0-9A-Z]{4}( [0-9A-Z]{4}){6}$", options: .regularExpression), "seven groups of four")
    }

    func testPlainOrSpacedTheSame() {
        XCTAssertEqual(RecoveryCodeText.grouped("abcdEFGH jkmn"), "abcd EFGH jkmn")
        XCTAssertEqual(RecoveryCodeText.grouped(""), "")
    }
}
