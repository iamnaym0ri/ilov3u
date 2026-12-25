import AppIntents
import SwiftUI
import WidgetKit

// The love note's Control (iOS 18+; request 491): in Control Center, on the Lock Screen or the Action
// button, one tap opens the app straight on the canvas (ilov3u://open/world/draw: the cold start goes
// there first, MainViewController.launchPath).

@available(iOS 18.0, *)
struct LoveNoteControl: ControlWidget {
    var body: some ControlWidgetConfiguration {
        StaticControlConfiguration(kind: "LoveNoteControl") {
            ControlWidgetButton(action: OpenLoveNoteCanvas()) {
                Label("Love note", systemImage: "pencil.and.scribble")
            }
        }
        .displayName("Draw a love note")
        .description("Opens ilov3u straight on the canvas.")
    }
}

@available(iOS 18.0, *)
struct OpenLoveNoteCanvas: AppIntent {
    static let title: LocalizedStringResource = "Draw a love note"
    static let description = IntentDescription("Opens ilov3u straight on the canvas.")

    func perform() async throws -> some IntentResult & OpensIntent {
        .result(opensIntent: OpenURLIntent(URL(string: "ilov3u://open/world/draw")!))
    }
}
