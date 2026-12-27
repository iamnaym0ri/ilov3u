import AppIntents

// Siri and the Shortcuts app: "Send a heart with ilov3u", "Check in with ilov3u". App target only (one
// AppShortcutsProvider per app; the widget extension shares the intent, not the phrases).
// Every phrase has to contain the app's name (there are no alternative app names in Info.plist).
struct AppShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(
            intent: SendTapIntent(),
            phrases: [
                "Send a heart with \(.applicationName)",
                "Send a \(\.$tap) with \(.applicationName)",
                "Tell \(.applicationName) I’m thinking of you",
            ],
            shortTitle: "Send a ♡",
            systemImageName: "heart.fill"
        )
        // The daily check-in (phase 5c): a mood item through the core. No colour to say any more
        // (lists/110 fix 3: today's colour is gone).
        AppShortcut(
            intent: CheckInIntent(),
            phrases: [
                "Check in with \(.applicationName)",
            ],
            shortTitle: "Check in",
            systemImageName: "sun.and.horizon"
        )
        #if ILOV3U_WALLPAPER
        // Requests 503, 539: for "Set Wallpaper Photo" in an automation.
        AppShortcut(
            intent: DrawingOnWallpaperIntent(),
            phrases: [
                "Our newest drawing with \(.applicationName)",
            ],
            shortTitle: "Drawing on my wallpaper",
            systemImageName: "scribble.variable"
        )
        #endif
    }
}
