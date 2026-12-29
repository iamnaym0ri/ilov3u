import XCTest
@testable import CardHost

/// The pet's local reminders (App/PetReminders.swift): what of the page's list is planned.
final class PetRemindersTests: XCTestCase {
    private let now = Date(timeIntervalSince1970: 1_800_000_000)
    private func one(_ hours: Double, _ body: String = "biscuit is looking at his bowl") -> [String: Any] {
        ["at": NSNumber(value: (1_800_000_000 + hours * 3600) * 1000), "title": "biscuit", "body": body]
    }

    func testOnlyTimesToComeEarliestFirstAndFourAtMost() {
        let plan = PetReminders.plan([one(48), one(-1), one(24), one(72), one(96), one(120)], now: now)
        XCTAssertEqual(plan.map { ($0.at.timeIntervalSince(now) / 3600).rounded() }, [24, 48, 72, 96])
    }

    func testNothingWithoutWordsOrTime() {
        XCTAssertTrue(PetReminders.plan([one(5, ""), ["title": "biscuit", "body": "hello"], ["at": "soon", "body": "hello"]], now: now).isEmpty)
    }
}
