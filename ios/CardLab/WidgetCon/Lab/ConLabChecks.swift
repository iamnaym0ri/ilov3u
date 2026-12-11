import Foundation

// Plain checks of the model (run with the renders: `./sim.sh render …` prints them): local days,
// the countdown at the boundaries, the forgiving decoder with old, new and broken snapshots, the
// timeline's dates and the words.

enum ConLabChecks {
    nonisolated(unsafe) static var failures = 0

    static func check(_ ok: Bool, _ what: String) {
        if !ok { failures += 1 }
        print("\(ok ? "PASS" : "FAIL")  \(what)")
    }

    static func run() {
        let saved = ConWidgetDay.utcOffset
        ConWidgetDay.utcOffset = 0
        defer { ConWidgetDay.utcOffset = saved }

        // Days.
        let fairDay = ConWidgetDay("2026-05-29")!
        check(ConWidgetWords.weekday(fairDay) == "Fri", "29 May 2026 is a Friday")
        check(fairDay.civil == (2026, 5, 29), "civil round trip")
        check(ConWidgetDay("2027-02-31") == nil && ConWidgetDay("nope") == nil && ConWidgetDay(nil) == nil, "bad days are rejected")
        check(ConWidgetDay("2026-05-29T00:00:00Z") == fairDay, "a timestamp's date part is read")
        check(ConWidgetDay(containing: ConLab.at("2026-05-28 23:59:59")) == fairDay.adding(-1), "23:59:59 is still the day before")
        check(ConWidgetDay(containing: ConLab.at("2026-05-29 00:00")) == fairDay, "00:00 is the new day")
        check(fairDay.start == ISO8601DateFormatter().date(from: "2026-05-29T00:00:00Z"), "a day starts at 00:00 UTC")
        check(ConWidgetDay("2028-01-01")!.adding(-1) == ConWidgetDay("2027-12-31"), "year boundary")

        // The countdown.
        let season = ConLab.season
        func countdown(_ at: String) -> ConWidgetCountdown? { ConWidgetMoment(events: season, at: ConLab.at(at)).countdown }
        check(countdown("2026-05-25 23:59") == .days(4), "4 days out")
        check(countdown("2026-05-26 12:00") == .days(3), "3 days out is still a day count")
        check(countdown("2026-05-27 00:00") == .hours(days: 2, until: fairDay.start), "48 h out: the clock starts")
        check(countdown("2026-05-28 14:18") == .hours(days: 1, until: fairDay.start), "tomorrow: the clock")
        check(countdown("2026-05-29 00:00") == .today(doors: nil), "midnight: today")
        check(countdown("2026-05-30 09:00") == .on(day: 2, of: 3), "day 2 of 3")
        let last = ConWidgetMoment(events: season, at: ConLab.at("2026-05-31 20:00"))
        check(last.countdown == .on(day: 3, of: 3) && last.isLastDay, "last day")
        let after = ConWidgetMoment(events: season, at: ConLab.at("2026-06-01 00:00"))
        check(after.event?.id == ConLab.comics.id && after.justEnded?.id == ConLab.fair.id, "the day after: the comics weekend next, the fair was lovely")
        let twoDaysAfter = ConWidgetMoment(events: season, at: ConLab.at("2026-06-02 00:00"))
        check(twoDaysAfter.justEnded == nil, "the ribbon lasts one day")
        check(ConWidgetMoment(events: [], at: Date()).event == nil, "nothing booked")
        let doors = ConLab.scenario("doors")!.moment
        check(doors.countdown == .today(doors: ConLab.at("2026-05-29 11:00")), "doors time ahead today")
        let doorsLater = ConWidgetMoment(events: ConLab.scenario("doors")!.events, at: ConLab.at("2026-05-29 11:00"))
        check(doorsLater.countdown == .today(doors: nil), "doors open: plain today")

        // Overlap: the fair on, the plant swap starting the same weekend.
        let overlap = ConWidgetMoment(events: season, at: ConLab.at("2026-05-30 10:00"))
        check(overlap.event?.id == ConLab.fair.id && overlap.later.first?.id == ConLab.plantSwap.id, "overlap: the fair in the spotlight, the plant swap first in the programme")

        // Decoding.
        let old = #"{"nextEvent":{"title":"KITE Night Fair","startsOn":"2026-05-29","daysAway":10,"venue":"Harbour Pavilion"},"links":{"events":"ilov3u://open/world#events"}}"#
        let oldFeed = ConWidgetFeed(snapshotJSON: Data(old.utf8), now: ConLab.at("2026-05-19 10:00"))
        check(oldFeed?.events.count == 1 && oldFeed?.events.first?.dayCount == 1 && oldFeed?.events.first?.title == "KITE Night Fair", "today's server: nextEvent only")
        let new = #"""
        {"nextEvent":{"id":"kite-fair:2026","title":"KITE Night Fair","startsOn":"2026-05-29","endsOn":"2026-05-31","daysAway":-1,"venue":"Harbour Pavilion","city":"Town","tags":["music","crafts",3],"hers":true,"url":"https://example.com/kite-fair","link":"ilov3u://open/world?event=kite-fair%3A2026#events"},
         "events":[{"id":"ended:2026","title":"Yesterday","startsOn":"2026-05-27","endsOn":"2026-05-29"},
                   {"id":"kite-fair:2026","title":"KITE Night Fair","startsOn":"2026-05-29","endsOn":"2026-05-31","hers":true,"link":"ilov3u://open/world?event=kite-fair%3A2026#events"},
                   {"id":"broken","title":42,"startsOn":"soon"},
                   "not even an object",
                   {"id":"comics:2026","name":"Town Comic Days","startsOn":"2026-06-05","endsOn":"2026-06-07","hers":"yes","link":"https://evil.example/x"}],
         "links":{"events":"ilov3u://open/world#events"},"somethingNew":{"a":1}}
        """#
        let feed = ConWidgetFeed(snapshotJSON: Data(new.utf8), now: ConLab.at("2026-05-30 10:00"))
        check(feed?.events.map(\.id) == ["ended:2026", "kite-fair:2026", "comics:2026"], "new server: the list, broken items skipped, nextEvent deduplicated")
        check(feed?.events[1].hers == true && feed?.events[1].link?.absoluteString.hasPrefix("ilov3u://") == true, "partner A's pick and its own link")
        check(feed?.events[2].link == nil && feed?.events[2].hers == false && feed?.events[2].title == "Town Comic Days", "a non-app link and a wrong-typed flag are dropped; 'name' is read")
        check(ConWidgetFeed(snapshotJSON: Data("[]".utf8)) == nil && ConWidgetFeed(snapshotJSON: Data("{}".utf8))?.events.isEmpty == true, "garbage in, nothing out")

        // Timeline.
        let near = ConWidgetFeed(events: season)
        let dates = ConWidgetTimeline.dates(for: near, from: ConLab.at("2026-05-28 14:18"), ringHours: false)
        check(dates.count == 15 && dates[1] == fairDay.start, "entries: now and 14 midnights")
        let ring = ConWidgetTimeline.dates(for: near, from: ConLab.at("2026-05-28 14:18"), ringHours: true)
        check(ring.count > dates.count && ring.contains(fairDay.start.addingTimeInterval(-3600)), "the ring adds hours in the last 48")

        // Words.
        check(ConWidgetWords.shortVenue("Hall 405, Harbour Pavilion") == "Harbour Pavilion · Hall 405", "Harbour Pavilion · Hall 405")
        check(ConWidgetWords.shortVenue("Northgate Halls") == "Northgate Halls", "Northgate Halls")
        check(ConWidgetWords.shortVenue("L2 Atrium, Station Square Mall") == "Station Square Mall · L2 atrium", "Station Square Mall · L2 atrium")
        check(ConWidgetWords.shortVenue("Glasshouse Gallery, 14 Willow Walk, Town 54321") == "Glasshouse Gallery", "Glasshouse Gallery")
        check(ConWidgetWords.shortVenue("Some New Hall, Somewhere") == "Some New Hall", "an unknown venue keeps its first part")
        check(ConWidgetWords.shortRange(ConLab.fair) == "29–31 May" && ConWidgetWords.longRange(ConLab.fair) == "Fri 29 – Sun 31 May", "the fair's dates")
        check(ConWidgetWords.longRange(ConLab.exhibition) == "1 Apr – 3 May", "an exhibition's dates")
        check(ConWidgetWords.shortTitle(ConLab.fair, max: 12) == "KITE" && ConWidgetWords.shortTitle(ConLab.comics, max: 12) == nil, "short names")

        print(failures == 0 ? "ALL CHECKS PASS" : "\(failures) CHECK(S) FAILED")
    }
}
