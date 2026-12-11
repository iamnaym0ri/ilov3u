import SwiftUI
import WidgetKit

// The "Little note" widget: the newest little note from the partner, taped down on the Home Screen.
// Small, medium and large on the Home Screen (and StandBy), rectangular on the Lock Screen. When
// this person's own last note is newer, it shows that, stamped "they opened it ♡" once it's opened.
//
// Target membership: Widgets (this folder, its Fonts/, ../../Shared/*.swift). The notes come from
// the core's store on this phone; the notification service extension opens each one as its push
// lands and reloads the widget. With locked notifications on, it shows no words (`.locked`).

struct NotesWidget: Widget {
    var body: some WidgetConfiguration {
        // iOS 26 can also wake it with a WidgetKit push (NotesWidgetPush.swift); before that, the
        // notification service extension and the timeline do it.
        if #available(iOS 26.0, *) {
            return base.pushHandler(NotesWidgetPushHandler.self)
        } else {
            return base
        }
    }

    private var base: some WidgetConfiguration {
        StaticConfiguration(kind: NotesWidgetMailbox.kind, provider: NotesWidgetProvider()) { entry in
            NotesWidgetEntryView(entry: entry)
        }
        .configurationDisplayName("Little note")
        .description("The newest little note, passed to you and taped right here.")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .accessoryRectangular])
        // The paper comes nearly to the edges; the widget keeps its own small margins.
        .contentMarginsDisabled()
    }
}

struct NotesWidgetEntryView: View {
    @Environment(\.widgetFamily) private var family
    @Environment(\.widgetRenderingMode) private var renderingMode
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.showsWidgetContainerBackground) private var showsBackground

    let entry: NotesWidgetEntry

    var body: some View {
        GeometryReader { proxy in
            NotesWidgetCanvas(entry: entry, look: look(proxy.size))
        }
        .widgetURL(link)
        .containerBackground(for: .widget) {
            if family == .accessoryRectangular {
                Color.clear
            } else {
                NotesWidgetDesk(dark: colorScheme == .dark)
            }
        }
    }

    private func look(_ size: CGSize) -> NotesWidgetLook {
        let kind: NotesWidgetLook.Size
        switch family {
        case .systemSmall: kind = .small
        case .systemLarge, .systemExtraLarge: kind = .large
        case .accessoryRectangular, .accessoryCircular, .accessoryInline: kind = .rectangular
        default: kind = .medium
        }
        return NotesWidgetLook(size: kind, tinted: renderingMode != .fullColor, dark: colorScheme == .dark,
                               background: showsBackground, canvas: size)
    }

    /// The note or letter itself; the mail page otherwise.
    private var link: URL? {
        entry.scene.note?.link ?? URL(string: "ilov3u://open/world/mail")
    }
}
