import Foundation

/// What `AppCore.screenDoors()` says (request 542), from what the phone knows. Pure (ios/CardTests).
enum DoorRules {
    /// "none": iOS before 17.2 can't start a card from outside the app. "off": Live Activities are off. "wait":
    /// Apple hasn't given this phone the token that starts one yet. "on": the next drawing has its card; iOS puts
    /// its own Allow under the first one (request 568), and tells an app only of a no.
    static func card(canStart: Bool, enabled: Bool, token: Bool) -> String {
        guard canStart else { return "none" }
        guard enabled else { return "off" }
        return token ? "on" : "wait"
    }

    /// Two cards at once (the server's push and the open app's own, or two drawings): the one that stays, the same
    /// whoever asks first. `at`: when its drawing's file was written, nil when that's gone.
    static func stays(_ cards: [(id: String, at: Date?)]) -> String? {
        cards.max { ($0.at ?? .distantPast, $0.id) < ($1.at ?? .distantPast, $1.id) }?.id
    }

    /// "on": our intent ran, and it still runs when a drawing comes. "off": it never ran, or a drawing came and
    /// a minute later it hadn't. "none": no notification can start a Shortcut before iOS 27, and it never ran.
    static func shortcut(ios: Int, ranAt: Date?, drawingCame: Date?, now: Date = Date()) -> String {
        guard let ranAt else { return ios >= 27 ? "off" : "none" }
        if let came = drawingCame, ranAt < came, now.timeIntervalSince(came) > 60 { return "off" }
        return "on"
    }

    /// A card that's gone and that we didn't end: swiped off, unless iOS ended it itself (after 8 hours) or
    /// the phone was started again since.
    static func swiped(since: Date, booted: Date, now: Date = Date()) -> Bool { booted < since && now.timeIntervalSince(since) < 8 * 3600 - 60 }
}
