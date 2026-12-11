import Foundation

/// The age question (phase 6b, ACCOUNTS.md section 8): Apple's Declared Age Range where the phone has
/// it (iOS 26), and the birth-year question otherwise. The app asks Apple for one gate, 18: the
/// answer is a range, or that the person declined to share. Only the decision leaves here
/// (adult, minor, or ask the year); the range Apple gave is dropped once checked, and the server keeps
/// only the date the question was answered.
public enum AgeCheck {
    /// What Apple's API gave, in the terms the decision needs.
    public enum Outcome: Equatable {
        /// No Declared Age Range here (before iOS 26, or the API answered "not available").
        case unavailable
        /// The person chose not to share.
        case declined
        /// The shared range (either bound may be open).
        case range(lower: Int?, upper: Int?)
    }

    public enum Decision: String, Equatable {
        case adult
        case minor
        /// Fall back to the birth-year question.
        case askBirthYear
    }

    public static let gate = 18

    public static func decide(_ outcome: Outcome) -> Decision {
        guard case let .range(lower, upper) = outcome else { return .askBirthYear }
        if let lower, lower >= gate { return .adult }
        if let upper, upper < gate { return .minor }
        return .askBirthYear
    }

    /// Runs `ask` (the API, or nothing where it's missing) and decides; an error falls back to the year.
    public static func run(_ ask: (() async throws -> Outcome)?) async -> Decision {
        guard let ask else { return .askBirthYear }
        do {
            return decide(try await ask())
        } catch {
            return .askBirthYear
        }
    }
}
