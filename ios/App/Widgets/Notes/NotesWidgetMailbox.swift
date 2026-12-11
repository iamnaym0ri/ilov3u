import Foundation
import WidgetKit

// The little-note widget's own corner of the App Group (group.love.ilov3u.app). Notes themselves
// come from the core's store (RustCore.snapshot); only what the widget's own peel did is kept here,
// so a peeled note unfolds at once, before its opened mark has gone.
//
// Keys (all prefixed, so they never meet the other widgets' keys):
//   notesWidget.opened     ids of notes peeled on this phone, newest last, at most 40
//   notesWidget.pushToken  hex WidgetKit push token (iOS 26), for the server

enum NotesWidgetMailbox {
    /// The widget's kind. Kept from the first version of the widget, so a widget partner A already
    /// placed carries on as the new one.
    static let kind = "LittleNoteWidget"
    static let groupID = "group.love.ilov3u.app"

    static let openedKey = "notesWidget.opened"
    static let pushTokenKey = "notesWidget.pushToken"
    /// Written by older builds (a note's words from its push): removed on the next reload.
    static let retiredKeys = ["notesWidget.latest", "notesWidget.previous"]

    static var defaults: UserDefaults? { UserDefaults(suiteName: groupID) }

    static func openedIDs() -> Set<String> {
        for key in retiredKeys where defaults?.object(forKey: key) != nil { defaults?.removeObject(forKey: key) }
        return Set((defaults?.stringArray(forKey: openedKey) ?? []).map { $0.lowercased() })
    }

    static func isOpened(_ id: String?) -> Bool {
        guard let id else { return false }
        return openedIDs().contains(id.lowercased())
    }

    /// The note was peeled on the widget: it shows open straight away.
    static func markOpened(_ id: String, reload: Bool = true) {
        let id = id.lowercased()
        var ids = defaults?.stringArray(forKey: openedKey) ?? []
        guard !ids.contains(id) else { return }
        ids.append(id)
        defaults?.set(Array(ids.suffix(40)), forKey: openedKey)
        if reload { WidgetCenter.shared.reloadTimelines(ofKind: kind) }
    }
}
