import ActivityKit
import Foundation

/// A drawing on the lock screen (request 503): a Live Activity that carries an opaque id only. What it
/// stands for, and its ink, are in a file on this phone (DrawnCard.swift).
/// Target membership: App (starts one itself while it's open; ends them) and Widgets (draws it).
struct DrawnAttributes: ActivityAttributes {
    /// The server's push carries `id` and nothing else. `turn` is only ever set on this phone (request 539): it
    /// makes iOS paint a card once more.
    struct ContentState: Codable, Hashable {
        var id: String
        var turn: Int?
    }
}
