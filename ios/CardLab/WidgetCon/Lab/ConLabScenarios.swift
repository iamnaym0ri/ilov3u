import Foundation

// Sample events for the lab, all made up for ilov3u (names, places and dates), plus a few edge
// cases. Nothing here reaches the server.

enum ConLab {
    static func day(_ text: String) -> ConWidgetDay { ConWidgetDay(text)! }

    /// "2026-05-28 14:18:30" read as local time.
    static func at(_ text: String) -> Date {
        let parts = text.split(separator: " ")
        let d = day(String(parts[0]))
        let hms = parts.count > 1 ? parts[1].split(separator: ":").compactMap { Double($0) } : []
        let seconds = (hms.first ?? 0) * 3600 + (hms.count > 1 ? hms[1] : 0) * 60 + (hms.count > 2 ? hms[2] : 0)
        return d.start.addingTimeInterval(seconds)
    }

    static func event(_ id: String, _ title: String, _ from: String, _ to: String, venue: String?, tags: [String], hers: Bool, opensAt: Date? = nil) -> ConWidgetEvent {
        ConWidgetEvent(id: id, title: title, first: day(from), last: day(to), venue: venue, city: "",
                       tags: tags, hers: hers, link: URL(string: "ilov3u://open/world?event=\(id)#events"), opensAt: opensAt)
    }

    static let fair = event("kite-fair:2026", "KITE Night Fair", "2026-05-29", "2026-05-31",
                           venue: "Harbour Pavilion", tags: ["kites", "lanterns", "street food"], hers: true)
    static let plantSwap = event("plant-swap:2026", "PS12 Plant Swap", "2026-05-30", "2026-05-31",
                                 venue: "Old Mill Courtyard, Hall A&B", tags: ["plants", "swap"], hers: false)
    static let comics = event("inkwell-comics:2026", "Inkwell Comics Weekend", "2026-06-05", "2026-06-07",
                              venue: "Northgate Halls", tags: ["comics", "games", "illustration"], hers: true)
    static let zines = event("pocket-press:2026", "Pocket Press Zine Fair / Minis", "2026-06-13", "2026-06-14",
                             venue: "Hall 2, Northgate Halls", tags: ["zines", "artist alley", "risograph"], hers: false)
    static let longFest = event("puppetry-festival:2026", "Midsummer Puppetry, Paper Theatre & Shadow Play Festival", "2026-06-26", "2026-06-27",
                                venue: "Harbour Pavilion, East Wing", tags: ["puppetry", "theatre", "workshops"], hers: false)
    static let carBoot = event("car-boot:2026", "BOOT one-day car boot sale", "2026-06-20", "2026-06-20",
                               venue: "The Tram Shed, 7 Canal Row", tags: ["vintage", "car boot"], hers: false)
    static let exhibition = event("botanical-prints:2026", "The Botanical Prints Exhibition", "2026-04-01", "2026-05-03",
                                  venue: "Glasshouse Gallery, 14 Willow Walk", tags: ["prints", "exhibition"], hers: true)
    static let makersWeek = event("makers-week:2026", "Makers Week", "2026-03-30", "2026-04-05",
                                  venue: "L2 Atrium, Station Square", tags: ["crafts", "makers", "marketplace"], hers: false)
    static let tabletop = event("tabletop-days:2026", "Tabletop Days", "2026-10-03", "2026-10-04",
                                venue: "Northgate Halls, Hall 7", tags: ["games", "tabletop", "card games"], hers: false)

    static let season = [fair, plantSwap, comics, zines, carBoot, longFest]

    struct Scenario {
        let name: String
        let note: String
        let now: Date
        let events: [ConWidgetEvent]
        var state: ConWidgetEntry.State = .ready

        var feed: ConWidgetFeed { ConWidgetFeed(events: events, eventsLink: URL(string: "ilov3u://open/world#events")) }
        var entry: ConWidgetEntry { ConWidgetEntry(date: now, feed: feed, state: state) }
        var moment: ConWidgetMoment { ConWidgetMoment(events: feed.events, at: now) }
    }

    static let scenarios: [Scenario] = [
        Scenario(name: "far", note: "10 days to the fair", now: at("2026-05-19 14:00"), events: season),
        Scenario(name: "near2", note: "in 2 days: 33 h clock", now: at("2026-05-27 15:00"), events: season),
        Scenario(name: "near", note: "tomorrow: 9 h 41 m clock", now: at("2026-05-28 14:18:48"), events: season),
        Scenario(name: "today", note: "day one of the fair", now: at("2026-05-29 10:30"), events: season),
        Scenario(name: "doors", note: "day one, doors at 11:00 (if the server sends opensAt)", now: at("2026-05-29 09:47:30"),
                 events: [event("kite-fair:2026", "KITE Night Fair", "2026-05-29", "2026-05-31",
                                venue: "Harbour Pavilion", tags: ["kites", "lanterns", "street food"], hers: true,
                                opensAt: at("2026-05-29 11:00"))] + Array(season.dropFirst())),
        Scenario(name: "ongoing", note: "the fair, day 2 of 3", now: at("2026-05-30 16:00"), events: season),
        Scenario(name: "lastday", note: "the fair's last day", now: at("2026-05-31 12:00"), events: season),
        Scenario(name: "ended", note: "the morning after: the fair was lovely, next up the comics weekend", now: at("2026-06-01 09:00"), events: season),
        Scenario(name: "oneday", note: "a one-day car boot sale, today", now: at("2026-06-20 11:00"), events: [carBoot, longFest]),
        Scenario(name: "exhibition", note: "a five-week exhibition, day 15", now: at("2026-04-15 15:00"), events: [exhibition, fair, plantSwap, comics]),
        Scenario(name: "longname", note: "a long name, not partner A's pick", now: at("2026-06-15 20:00"), events: [longFest, tabletop]),
        Scenario(name: "faraway", note: "three-digit days", now: at("2026-06-28 12:00"), events: [tabletop]),
        Scenario(name: "endednone", note: "the last con ended yesterday, nothing next", now: at("2026-06-28 12:00"), events: [longFest]),
        Scenario(name: "none", note: "nothing on the calendar", now: at("2026-05-28 14:00"), events: []),
        Scenario(name: "setup", note: "before the app's first open", now: at("2026-05-28 14:00"), events: [], state: .notSetUp),
    ]

    static func scenario(_ name: String) -> Scenario? { scenarios.first { $0.name == name } }

    // MARK: Live scenarios for the lab's own widgets (relative to the real clock)

    /// The season moved so that `kind` happens around now.
    static func live(_ kind: String, now: Date) -> [ConWidgetEvent] {
        let today = ConWidgetDay(containing: now)
        func shifted(_ e: ConWidgetEvent, by days: Int) -> ConWidgetEvent {
            ConWidgetEvent(id: e.id, title: e.title, first: e.first.adding(days), last: e.last.adding(days), venue: e.venue,
                           city: e.city, tags: e.tags, hers: e.hers, link: e.link, opensAt: e.opensAt)
        }
        let anchor: Int  // where the fair's first day lands, relative to today
        switch kind {
        case "far": anchor = 10
        case "near": anchor = 1
        case "today": anchor = 0
        case "ongoing": anchor = -1
        case "ended": anchor = -3
        case "none": return []
        case "exhibition":
            let shift = today.adding(-14).number - exhibition.first.number
            let later = today.adding(9).number - fair.first.number
            return [shifted(exhibition, by: shift)] + season.map { shifted($0, by: later) }
        default: anchor = 10
        }
        let shift = today.adding(anchor).number - fair.first.number
        return season.map { shifted($0, by: shift) }
    }
}

// MARK: - The staged midnight (live page and demo widget)

/// Stages a local "midnight" a few seconds away (by moving the day boundary), with the fair
/// starting at it, so the hours clock can be watched running out and the ticket turning to today.
enum ConLabDemo {
    nonisolated(unsafe) static var midnight = Date()

    static func stage(secondsToMidnight: Double, anchor: Date = Date()) {
        stage(at: anchor.addingTimeInterval(secondsToMidnight))
    }

    static func stage(at date: Date) {
        let target = date.timeIntervalSince1970.rounded()
        let rem = target.truncatingRemainder(dividingBy: 86_400)
        ConWidgetDay.utcOffset = rem == 0 ? 0 : 86_400 - rem
        midnight = Date(timeIntervalSince1970: target)
    }

    /// the fair tomorrow (from the staged day), then the rest of the season after it.
    static func feed() -> ConWidgetFeed {
        let tomorrow = ConWidgetDay(containing: midnight)
        let shift = tomorrow.number - ConLab.fair.first.number
        let events = ConLab.season.map { e in
            ConWidgetEvent(id: e.id, title: e.title, first: e.first.adding(shift), last: e.last.adding(shift), venue: e.venue,
                           city: e.city, tags: e.tags, hers: e.hers, link: e.link, opensAt: nil)
        }
        return ConWidgetFeed(events: events)
    }
}

