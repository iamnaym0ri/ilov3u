import Foundation

/// How far apart the two of them are, in words (phase 5c, decision M6): the same rules as
/// shared/distance.js roundDistance, checked against one table of cases
/// (shared/fixtures/distance-rounding.json, DistanceTextTests):
///
///   under 5 km                       "close by"
///   under 100 (in the shown unit)    "about N km", N rounded to 10
///   100 and over                     "about N km", N rounded to 50
///   miles where the phone's region reads them (the US, the UK, Liberia, Myanmar and the US territories)
///
/// Never a map, never a place: only the rounded number.
public enum DistanceText {
    public static let kmPerMile = 1.609344
    public static let closeKm = 5.0
    public static let mileRegions: Set<String> = ["US", "GB", "LR", "MM", "PR", "VI", "GU", "AS", "MP", "UM"]

    public struct Rounded: Equatable {
        public var close: Bool
        public var value: Int?
        /// "km" or "mi"; nil when close by.
        public var unit: String?
        public var text: String
    }

    /// Whether a locale reads distances in miles (its region; a language alone counts as its
    /// likeliest region, as Intl.Locale.maximize does: "en" is the US).
    public static func usesMiles(_ locale: Locale = .current) -> Bool {
        if let region = locale.region?.identifier { return mileRegions.contains(region) }
        return locale.language.maximalIdentifier.split(separator: "-").last.map { mileRegions.contains(String($0)) } ?? false
    }

    /// `km` worded, or nil for no distance.
    public static func round(_ km: Double?, miles: Bool) -> Rounded? {
        guard let km, km.isFinite, km >= 0 else { return nil }
        if km < closeKm { return Rounded(close: true, value: nil, unit: nil, text: "close by") }
        let unit = miles ? "mi" : "km"
        let amount = miles ? km / kmPerMile : km
        let step = amount < 100 ? 10.0 : 50.0
        let value = max(10, Int((amount / step + 0.5).rounded(.down) * step))
        return Rounded(close: false, value: value, unit: unit, text: "about \(grouped(value)) \(unit)")
    }

    /// 1250 → "1,250" (as en-GB's toLocaleString on the page).
    static func grouped(_ value: Int) -> String {
        let format = NumberFormatter()
        format.locale = Locale(identifier: "en_GB")
        format.numberStyle = .decimal
        format.usesGroupingSeparator = true
        return format.string(from: NSNumber(value: value)) ?? String(value)
    }
}
