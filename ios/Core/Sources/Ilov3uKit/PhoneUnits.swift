import Foundation

/// What the phone itself uses for distances and the clock (lists/125): Settings → General → Language &
/// Region (its region, measurement system and 24-hour time). The app is localised in English only, so
/// its web view's language says "en-US" on every iPhone; the app asks here instead (RegionPlugin
/// `units`, src/lib/region.js, shared/phoneUnits.js), and the widgets read it directly.
public enum PhoneUnits {
    /// Miles unless the phone measures in metric (the US and the UK systems read distances in miles).
    public static func usesMiles(_ locale: Locale = .autoupdatingCurrent) -> Bool {
        locale.measurementSystem != .metric
    }

    /// Whether the phone shows a 24-hour clock: the locale's own hour pattern, as the Clock and the
    /// status bar read it (the 24-Hour Time switch included).
    public static func hour24(_ locale: Locale = .autoupdatingCurrent) -> Bool {
        let pattern = DateFormatter.dateFormat(fromTemplate: "j", options: 0, locale: locale) ?? "h a"
        return !pattern.contains("a") && (pattern.contains("H") || pattern.contains("k"))
    }

    /// `{ miles, hour24 }` for the page.
    public static func json(_ locale: Locale = .autoupdatingCurrent) -> [String: Any] {
        ["miles": usesMiles(locale), "hour24": hour24(locale)]
    }

    /// The page's start (MainViewController): `window.__ILOV3U_PHONE_UNITS__ = {"miles":…,"hour24":…};`.
    public static func pageScript(_ locale: Locale = .autoupdatingCurrent) -> String {
        "window.__ILOV3U_PHONE_UNITS__ = {\"miles\":\(usesMiles(locale)),\"hour24\":\(hour24(locale))};"
    }

    /// "9:41 pm" or "21:41", as the page writes it (shared/phoneUnits.js clockText).
    public static func clock(_ date: Date, timeZone: TimeZone = .current, locale: Locale = .autoupdatingCurrent) -> String {
        let format = DateFormatter()
        format.locale = Locale(identifier: "en_US_POSIX")
        format.timeZone = timeZone
        if hour24(locale) {
            format.dateFormat = "HH:mm"
        } else {
            format.dateFormat = "h:mm a"
            format.amSymbol = "am"
            format.pmSymbol = "pm"
        }
        return format.string(from: date)
    }
}
