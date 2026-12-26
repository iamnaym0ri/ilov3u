import ActivityKit
import Foundation

/// A drawing on the lock screen (request 503): a Live Activity that carries an opaque id only. What it
/// stands for is on this phone (`DrawnPrefs.item`), and its ink is in the core's store.
/// Target membership: App (starts none itself; ends them) and Widgets (draws it).
struct DrawnAttributes: ActivityAttributes {
    struct ContentState: Codable, Hashable { var id: String }
}
