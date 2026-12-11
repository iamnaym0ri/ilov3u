import SwiftUI
import WidgetKit

// ilov3u's Home Screen and Lock Screen widgets, all read from the core's store on this phone.
// Target membership: Widgets, plus ../Shared/*.swift. The little note is Notes/NotesWidget.swift
// (same kind, "LittleNoteWidget", so a widget already placed carries on as the new one), and the next
// con is Con/ConWidget.swift (kind "NextConWidget"), thinking of you is Signals/ (kind "ThinkingOfYouWidget"),
// and our stats is Stats/StatsWidget.swift (kind "StatsWidget", phase 5c).

@main
struct WidgetsBundle: WidgetBundle {
    var body: some Widget {
        NotesWidget()
        NoteJarWidget()
        SignalsWidget()
        ConWidget()
        StatsWidget()
    }
}

struct NoteJarWidget: Widget {
    var body: some WidgetConfiguration {
        // A note released into the jar wakes it with the widgets' push (iOS 26, Notes/NotesWidgetPush.swift).
        if #available(iOS 26.0, *) {
            return base.pushHandler(NotesWidgetPushHandler.self)
        } else {
            return base
        }
    }

    private var base: some WidgetConfiguration {
        StaticConfiguration(kind: "NoteJarWidget", provider: AppProvider()) { entry in
            NoteJarView(entry: entry)
        }
        .configurationDisplayName("Note jar")
        .description("A red heart on the jar when new notes are waiting.")
        .supportedFamilies([.systemSmall])
    }
}
