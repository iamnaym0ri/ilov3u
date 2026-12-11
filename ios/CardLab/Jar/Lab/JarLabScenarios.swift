import SwiftUI

// Sample notes and scripted state changes for the lab. A script is the card's states over time, as
// the host would set them; `story(at:)` replays it into the JarStory the card would hold at that time.

enum LabNotes {
    static let byline = "— your person ♡"
    static let short = JarPulledNote(text: "a slow morning with you beats any plan i could make.", byline: byline, label: "for the lazy sundays")
    static let medium = JarPulledNote(text: "the list can wait. stretch, have a glass of water, step outside for five minutes, and come back to it. i'm cheering for you either way.",
                                      byline: byline, label: "for the too-much-to-do days")
    static let mediumNoLabel = JarPulledNote(text: medium.text, byline: byline, label: nil)
    static let long = JarPulledNote(text: "this is a long one, so get comfy. i keep a little list in my head of the small things you do without noticing: how you hum when you cook, how you always save the last bite for me, how you say goodnight to the plants. none of it is big and all of it is my favourite. if today has been loud, find a quiet corner, put the kettle on and let the day be smaller for a while. you don't have to be brilliant or busy for me to be glad you exist. i'm counting the sleeps until we're in the same room again, and when we are, the kettle's on me. that's all. off you go, you wonderful person 🌷",
                                    byline: byline, label: "a long one, for a quiet evening")
    static let longNoLabel = JarPulledNote(text: long.text, byline: byline, label: nil)
    static let mediumLong = JarPulledNote(text: "remember the afternoon the rain caught us halfway across the park and we gave up on staying dry? we sat under that tree until it passed and it was the best part of the day. i hope today has a rain-shower moment of its own: a small detour that ends up being the good bit.",
                                          byline: byline, label: "for the restless days")
    static let tiny = JarPulledNote(text: "hello. you're lovely.", byline: byline, label: "for any day")
    static let noByline = JarPulledNote(text: "a glass of water and a deep breath 💧", byline: "", label: "for the grumpy days")
}

struct LabScript {
    var name: String
    var heading: String
    var newCount: Int?
    var initial: JarCardState
    /// (seconds, state)
    var events: [(Double, JarCardState)]
    var range: ClosedRange<Double>
    var fps: Double
    var reduceMotion = false

    /// Scene time starts at an arbitrary reference so absolute-time loops look as they would live.
    static let epoch: Double = 10_000

    func story(at t: Double) -> JarStory {
        var story = JarStory(initial: initial)
        for (time, state) in events where time <= t {
            story.advance(to: state, at: Self.epoch + time)
        }
        return story
    }

    var times: [Double] {
        let count = Int(((range.upperBound - range.lowerBound) * fps).rounded()) + 1
        return (0..<count).map { range.lowerBound + Double($0) / fps }
    }
}

enum LabScenarios {
    static let morning = "2 new little notes in your jar ❤️"
    static let reminder = "a little note has been waiting since this morning ♡"

    static func all() -> [LabScript] {
        [
            // The jar waiting: the app's idle loops (wiggle every 4.5 s).
            LabScript(name: "waiting-badge2", heading: morning, newCount: 2, initial: .waiting, events: [], range: 0...4.5, fps: 30),
            LabScript(name: "waiting-badge1", heading: reminder, newCount: 1, initial: .waiting, events: [], range: 2.9...4.4, fps: 10),
            LabScript(name: "waiting-badge3", heading: "3 new little notes in your jar ❤️", newCount: 3, initial: .waiting, events: [], range: 2.9...4.4, fps: 10),
            LabScript(name: "waiting-nil", heading: "a little love is waiting in your jar ❤️", newCount: nil, initial: .waiting, events: [], range: 2.9...4.4, fps: 10),
            // Finding a note (long network wait).
            LabScript(name: "pulling-loop", heading: morning, newCount: 2, initial: .waiting, events: [(0.5, .pulling)], range: 0.3...3.3, fps: 30),
            // The full pull from the waiting jar.
            LabScript(name: "pull-medium", heading: morning, newCount: 2, initial: .waiting,
                      events: [(1.0, .pulling), (2.35, .pulled(LabNotes.medium))], range: 0.6...6.2, fps: 60),
            LabScript(name: "pull-short", heading: reminder, newCount: 1, initial: .waiting,
                      events: [(0.5, .pulling), (1.1, .pulled(LabNotes.short))], range: 0.4...5.2, fps: 30),
            LabScript(name: "pull-long", heading: morning, newCount: 2, initial: .waiting,
                      events: [(0.5, .pulling), (1.4, .pulled(LabNotes.long))], range: 0.4...5.6, fps: 30),
            // A fast network: 0.2 s of pulling.
            LabScript(name: "pull-fast", heading: morning, newCount: 2, initial: .waiting,
                      events: [(0.5, .pulling), (0.7, .pulled(LabNotes.medium))], range: 0.4...4.6, fps: 30),
            // Pull another: the read note is swept aside, the small jar gives up another.
            LabScript(name: "repeat", heading: morning, newCount: 2, initial: .pulled(LabNotes.short),
                      events: [(0.6, .pulling), (1.55, .pulled(LabNotes.medium))], range: 0.4...5.6, fps: 60),
            LabScript(name: "repeat-shorter", heading: morning, newCount: nil, initial: .pulled(LabNotes.long),
                      events: [(0.5, .pulling), (1.0, .pulled(LabNotes.tiny))], range: 0.4...5.0, fps: 30),
            // It didn't work.
            LabScript(name: "failed", heading: morning, newCount: 2, initial: .waiting,
                      events: [(0.5, .pulling), (2.0, .failed("the jar got a little stuck. try again?"))], range: 0.3...3.2, fps: 30),
            LabScript(name: "failed-after", heading: morning, newCount: nil, initial: .pulled(LabNotes.medium),
                      events: [(0.5, .pulling), (1.6, .failed("the jar got a little stuck. try again?"))], range: 0.3...2.8, fps: 20),
            // Reduce Motion: crossfades only.
            LabScript(name: "reduce-motion", heading: morning, newCount: 2, initial: .waiting,
                      events: [(0.5, .pulling), (1.5, .pulled(LabNotes.medium))], range: 0.3...2.3, fps: 20, reduceMotion: true),
        ]
    }

    /// Resting notes, for stills.
    static let rests: [(String, JarPulledNote, Int?)] = [
        ("tiny", LabNotes.tiny, 2), ("short", LabNotes.short, nil), ("medium", LabNotes.medium, 2), ("medium-nolabel", LabNotes.mediumNoLabel, nil),
        ("medium-long", LabNotes.mediumLong, 2), ("long", LabNotes.long, 3), ("long-nolabel", LabNotes.longNoLabel, nil), ("nobyline", LabNotes.noByline, nil),
    ]
}
