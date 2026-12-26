import ActivityKit
import Foundation
import Ilov3uKit

/// The app's side of the drawings on the lock screen (request 503; Shared/DrawnActivity.swift):
/// - keeps the token that lets the server start one on this phone (iOS 17.2+) in the App Group. It isn't
///   registered anywhere: the notification extension hands it over with each ask, once the drawing is in
///   this phone's store, so nothing shows before it can be drawn (NotificationService.swift);
/// - only the newest stays, and none once it's wiped, deleted, switched off or locked.
enum DrawnOnScreen {
    static func start() {
        guard DrawnPrefs.lockScreen else {
            DrawnPrefs.startToken = nil
            return
        }
        if #available(iOS 17.2, *) {
            Task {
                for await token in Activity<DrawnAttributes>.pushToStartTokenUpdates {
                    DrawnPrefs.startToken = token.map { String(format: "%02x", $0) }.joined()
                }
            }
        }
        // One just started (iOS wakes the app for it): the ones before it go.
        Task {
            for await fresh in Activity<DrawnAttributes>.activityUpdates {
                for old in Activity<DrawnAttributes>.activities where old.id != fresh.id { await old.end(nil, dismissalPolicy: .immediate) }
            }
        }
    }

    /// Whether iOS lets ilov3u show Live Activities (Settings → ilov3u).
    static var allowed: Bool { ActivityAuthorizationInfo().areActivitiesEnabled }

    /// Wiped off, or switched off: the lock screen is theirs again.
    static func wipe() {
        Task { for activity in Activity<DrawnAttributes>.activities { await activity.end(nil, dismissalPolicy: .immediate) } }
    }

    /// After the store changed: one whose drawing is gone, or that mustn't show any more, goes.
    static func tidy(_ host: CoreHost) {
        let off = DrawnPrefs.on != true || LoveNotes.locked(host)
        for activity in Activity<DrawnAttributes>.activities where off || LoveNotes.shown(activity.content.state.id, host: host) == nil {
            Task { await activity.end(nil, dismissalPolicy: .immediate) }
        }
    }

    #if DEBUG
    /// The simulator run: Apple's push-to-start can't reach the Intel iMac's simulators, so with
    /// `--ui-test-love-push` the Debug app starts the same activity itself.
    static func preview(_ note: LoveNote) {
        guard DrawnPrefs.lockScreen, note.drawing.on != nil, DrawnPrefs.on == true else { return }
        let opaque = UUID().uuidString
        DrawnPrefs.remember(opaque, item: note.id)
        _ = try? Activity.request(attributes: DrawnAttributes(), content: .init(state: .init(id: opaque), staleDate: Date().addingTimeInterval(8 * 3600)))
    }
    #endif
}
