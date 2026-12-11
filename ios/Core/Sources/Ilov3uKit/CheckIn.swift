import Foundation

/// The daily check-in from Siri and Shortcuts (phase 5c; App/App/CheckInIntent.swift): a `mood`
/// item in this person's own day, sealed by the core like the app's check-in (shared/checkin.js
/// checkinBodies), never a plain route. It goes with the device's extension key, which only
/// creates items (it never edits one; ACCOUNTS.md section 2), so each Shortcut check-in is a new
/// item for the day that carries the day's note and, when none is picked, its feeling; every reader
/// takes the newest (shared/checkin.js latestMood, moodOfDay), and the app's own check-in edits it.
///
///   mood  { day: "YYYY-MM-DD" (the phone's day), zone, mood, energy 0-4, feeling?, note?, setAt }
public enum CheckIn {
    /// shared/moods.js MOODS and FEELINGS keys (scripts/test-checkin.mjs checks they match).
    public static let moods = ["rose", "iris", "night", "cloud"]
    public static let feelings = ["happy", "content", "excited", "sad", "angry", "anxious", "overwhelmed", "playful"]

    public enum Failure: Error, Equatable { case badChoice }

    /// This person's newest check-in item for `day`, if they made one.
    public static func todays(core: Core, day: String) throws -> CoreItem? {
        try core.itemsWhere(kinds: ["mood"], since: nil, limit: nil, before: nil)
            .filter { $0.mine && $0.state == "open" && body($0)["day"] as? String == day }
            .max { ($0.updatedAt, $0.version) < ($1.updatedAt, $1.version) }
    }

    static func body(_ item: CoreItem) -> [String: Any] {
        (try? JSONSerialization.jsonObject(with: Data((item.body ?? "{}").utf8))) as? [String: Any] ?? [:]
    }

    /// The item's body for this choice (nil feeling: keep the day's).
    public static func makeBody(mood: String, energy: Int, feeling: String?, day: String, zone: TimeZone, now: Date, previous: [String: Any]?) throws -> [String: Any] {
        guard moods.contains(mood), (0...4).contains(energy) else { throw Failure.badChoice }
        if let feeling, !feelings.contains(feeling) { throw Failure.badChoice }
        let keptFeeling: Any
        if let kept = feeling ?? (previous?["feeling"] as? String) { keptFeeling = kept } else { keptFeeling = NSNull() }
        var body: [String: Any] = [
            "day": day,
            "zone": zone.identifier,
            "mood": mood,
            "energy": energy,
            "feeling": keptFeeling,
            "setAt": Int(now.timeIntervalSince1970),
        ]
        if let note = previous?["note"] as? String, !note.isEmpty { body["note"] = note }
        return body
    }

    /// Seals today's check-in as a new item and sends only its own requests, with the device's
    /// extension key in whichever process runs it. Returns the item's id.
    @discardableResult
    public static func save(host: CoreHost, mood: String, energy: Int, feeling: String?, now: Date = Date(), zone: TimeZone = .current, timeout: TimeInterval = 15) throws -> String {
        let day = StatsCard.day(now, zone: zone)
        let previous = try todays(core: host.core, day: day).map(Self.body)
        let body = try makeBody(mood: mood, energy: energy, feeling: feeling, day: day, zone: zone, now: now, previous: previous)
        let json = String(decoding: try JSONSerialization.data(withJSONObject: body, options: [.sortedKeys]), as: UTF8.self)
        return try host.sendFromExtension(kind: "mood", json: json, timeout: timeout)
    }
}
