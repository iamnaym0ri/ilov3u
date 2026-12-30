import XCTest
@testable import CardHost

/// The pet's local reminders (App/PetReminders.swift): what of the page's list is planned.
final class PetRemindersTests: XCTestCase {
    private let now = Date(timeIntervalSince1970: 1_800_000_000)
    private func one(_ hours: Double, _ body: String = "biscuit is looking at his bowl") -> [String: Any] {
        ["at": NSNumber(value: (1_800_000_000 + hours * 3600) * 1000), "title": "biscuit", "body": body]
    }

    func testOnlyTimesToComeEarliestFirstAndTwelveAtMost() {
        let plan = PetReminders.plan([one(48), one(-1), one(24)] + (3...14).map { one(Double($0) * 24) }, now: now)
        XCTAssertEqual(plan.map { ($0.at.timeIntervalSince(now) / 3600).rounded() }, (1...12).map { Double($0) * 24 })
    }

    func testNothingWithoutWordsOrTime() {
        XCTAssertTrue(PetReminders.plan([one(5, ""), ["title": "biscuit", "body": "hello"], ["at": "soon", "body": "hello"]], now: now).isEmpty)
    }

    func testATapLeadsToTheQuestionOrToTheUsPageAndNowhereElse() {
        let paths = ["/world/me?question=1", "/world/chat", "https://example.com", ""].enumerated().map { n, path in
            one(Double(n + 1)).merging(["path": path]) { $1 }
        }
        XCTAssertEqual(PetReminders.plan(paths + [one(9)], now: now).map(\.path), ["/world/me?question=1", "/world/me", "/world/me", "/world/me", "/world/me"])
    }
}
