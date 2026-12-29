import AppIntents

/// A press on one of the tiles. Runs in the widget extension; when it returns, the system reloads the timeline, which reads how
/// it went. Which signals stand there is chosen in the app (Shared/WidgetSignals.swift), so the widget has nothing to edit.
struct SignalsWidgetSendIntent: AppIntent {
    static var title: LocalizedStringResource = "Send a little signal"
    static var description = IntentDescription("Sends one of the signals from the little signals widget.")
    /// Only for the widget's buttons: Shortcuts and Siri already have "Send a little tap".
    static var isDiscoverable: Bool = false

    /// One of the seven's key ("hug"), or the id of one they made.
    @Parameter(title: "Signal")
    var id: String

    init() {}

    init(id: String) {
        self.id = id
    }

    func perform() async throws -> some IntentResult {
        await SignalsWidgetSender.send(id)
        return .result()
    }
}
