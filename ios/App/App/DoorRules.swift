import Foundation

/// What `AppCore.screenDoors()` says (request 542), from what the phone knows. Pure (ios/CardTests).
enum DoorRules {
    /// "none": iOS before 17.2 can't start a card from outside the app. iOS tells an app only that Live
    /// Activities are off, never that somebody said yes: "on" means it was asked and they aren't off.
    static func card(canStart: Bool, enabled: Bool, answered: Bool, helloStands: Bool) -> String {
        guard canStart else { return "none" }
        guard enabled else { return "off" }
        if answered { return "on" }
        return helloStands ? "waiting" : "ask"
    }

    /// "on": our intent ran, and it still runs when a drawing comes. "off": it never ran, or a drawing came and
    /// a minute later it hadn't. "none": no notification can start a Shortcut before iOS 27, and it never ran.
    static func shortcut(ios: Int, ranAt: Date?, drawingCame: Date?, now: Date = Date()) -> String {
        guard let ranAt else { return ios >= 27 ? "off" : "none" }
        if let came = drawingCame, ranAt < came, now.timeIntervalSince(came) > 60 { return "off" }
        return "on"
    }

    /// iOS's question was seen: the first card's own token came after they left the app, or the phone was
    /// locked meanwhile, and the card is still there now they're back.
    static func helloAnswered(left: Bool, locked: Bool, tokenCame: Bool, stands: Bool) -> Bool {
        left && stands && (locked || tokenCame)
    }

    /// A card that's gone and that we didn't end: swiped off, unless iOS ended it itself (after 8 hours) or
    /// the phone was started again since.
    static func swiped(since: Date, booted: Date, now: Date = Date()) -> Bool { booted < since && now.timeIntervalSince(since) < 8 * 3600 - 60 }
}
