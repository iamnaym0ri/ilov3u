import SwiftUI
import WidgetKit

// ilov3u's widgets on the Home Screen: little signals, small with four and medium with six (Signals/, kind "ThinkingOfYouWidget"), the
// note jar, small and medium (Jar/, kind "NoteJarWidget"), and "latest from them", small, medium and large (Latest/, kind
// "LatestFromThemWidget"). What they share is WidgetViews.swift.
// Target membership: Widgets, plus ../Shared/*.swift.
//
// The older ones (Notes/, Con/, Stats/, LoveNote/) are out of the gallery since round 7 and only left out here: their folders stay and
// compile, because the notification extension, the drawing on the lock screen and the widgets' push use parts of them.

@main
struct WidgetsBundle: WidgetBundle {
    var body: some Widget {
        SignalsWidget()
        NoteJarWidget()
        LatestWidget()
        // request 503: one drawn on this person's screen, in colour on the lock screen.
        LoveNoteActivity()
    }
}
