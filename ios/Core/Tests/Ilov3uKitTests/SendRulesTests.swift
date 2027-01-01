// How photos and films are sent (Ilov3uKit SendRules.swift and SendLine.swift): the plan for a film, the one ring, what an
// error means, and what goes on after the app was closed at each step. The page's side tries the same rules in
// scripts/test-send-rules.mjs, which also holds the numbers of the two against each other.
import Foundation
import XCTest
@testable import Ilov3uKit

final class SendRulesTests: XCTestCase {
    private func film(_ seconds: Double, _ width: Int, _ height: Int, mbit: Double, fps: Double = 30, isHDR: Bool = false, isPlain: Bool = true) -> SendRules.Film {
        SendRules.Film(seconds: seconds, width: width, height: height, bytes: Int64(mbit * 1_000_000 * seconds / 8), fps: fps, isHDR: isHDR, isPlain: isPlain)
    }

    private func smaller(_ film: SendRules.Film) throws -> SendRules.Smaller {
        guard case let .shrink(goal) = SendRules.plan(film) else { throw MediaError.noFile }
        return goal
    }

    func testASmallFilmGoesAsItIs() {
        XCTAssertEqual(SendRules.plan(film(20, 1920, 1080, mbit: 4.8)), .keep)
        XCTAssertEqual(SendRules.plan(film(200, 720, 1280, mbit: 2)), .keep)
    }

    func testTheGoalsByLength() throws {
        let short = try smaller(film(24, 2160, 3840, mbit: 60, fps: 60))
        XCTAssertEqual([short.width, short.height, short.bps], [1080, 1920, 5_000_000])
        XCTAssertEqual(short.fps, 60)
        let longer = try smaller(film(61.5, 3840, 2160, mbit: 60, fps: 60))
        XCTAssertEqual([longer.width, longer.height, longer.bps], [1280, 720, 2_500_000])
        XCTAssertEqual(longer.fps, 30)
        XCTAssertLessThan(longer.bytes, SendRules.maxBytes)
    }

    func testWhatIsAlwaysMadeAnewAndWhatNeverGoes() {
        for one in [film(10, 1920, 1080, mbit: 4, isHDR: true), film(10, 1920, 1080, mbit: 4, isPlain: false)] {
            guard case .shrink = SendRules.plan(one) else { return XCTFail("HDR and rare codecs are made anew") }
        }
        XCTAssertEqual(SendRules.plan(film(300.6, 640, 480, mbit: 1)), .keep)
        XCTAssertEqual(SendRules.plan(film(302, 640, 480, mbit: 1)), .refuse(.long))
        XCTAssertEqual(SendRules.plan(film(0, 640, 480, mbit: 1)), .refuse(.unread))
        XCTAssertTrue(SendRules.goesAsItIs(bytes: 190 << 20))
        XCTAssertFalse(SendRules.goesAsItIs(bytes: 190 << 20, left: true))
    }

    func testTheShrinesOwnFilm() {
        // Always made anew (it loses its sound), 1280 on the long side, and far under what the page is handed as it is.
        for one in [film(15.4, 2160, 3840, mbit: 60, fps: 60), film(15, 3840, 2160, mbit: 50, isHDR: true), film(9, 720, 1280, mbit: 2)] {
            guard case let .shrink(goal) = SendRules.plan(one, for: .backdrop) else { return XCTFail("always made anew") }
            XCTAssertEqual(max(goal.width, goal.height), 1280)
            XCTAssertLessThanOrEqual(goal.bps, 3_000_000)
            XCTAssertLessThanOrEqual(goal.fps, 30)
            XCTAssertLessThan(goal.bytes, SendRules.backdropBytes * 6 / 10)
        }
        XCTAssertEqual(SendRules.plan(film(16, 720, 1280, mbit: 2), for: .backdrop), .refuse(.long))
        XCTAssertEqual(SendRules.plan(film(0, 720, 1280, mbit: 2), for: .backdrop), .refuse(.unread))
        XCTAssertEqual(SendRules.plan(film(20, 1920, 1080, mbit: 4.8), for: nil), .keep, "a message's film as ever")
        XCTAssertFalse(SendRules.goesAsItIs(bytes: 13 << 20, for: .backdrop))
        XCTAssertTrue(SendRules.goesAsItIs(bytes: 13 << 20, for: nil))
    }

    func testTheRingRunsOnceAndNeverBack() {
        let shares = SendRules.Shares(isFilm: true, seconds: 24, bytes: 190_000_000, out: 15_000_000)
        let from = SendPoint(.shrink, 0.5)
        XCTAssertEqual(SendRules.ring([(shares, from, from)]), 0)
        var shown = 0.0
        for step in [SendPoint(.shrink, 0.9), SendPoint(.clean), SendPoint(.seal), SendPoint(.link), SendPoint(.up, 0.2), SendPoint(.up, 0.8), SendPoint(.link), SendPoint(.up, 0.1)] {
            let next = SendRules.ring([(shares, step, from)], shown: shown)
            XCTAssertGreaterThanOrEqual(next, shown)
            XCTAssertLessThan(next, 100)
            shown = next
        }
        XCTAssertEqual(SendRules.ring([(shares, SendPoint(.there), from)], shown: shown), 100)
        XCTAssertEqual(SendRules.readying(shares, SendPoint(.seal)), 100)
    }

    func testWhatAnErrorMeans() {
        XCTAssertEqual(SendRules.after(.up, status: 409), .there)
        XCTAssertEqual(SendRules.after(.up, status: 403), .link)
        XCTAssertEqual(SendRules.after(.up, status: 403, tries: 5), .fail(.failed))
        XCTAssertEqual(SendRules.after(.link, status: 0, tries: 99), .rest(.offline, wait: 300))
        XCTAssertEqual(SendRules.after(.link, status: 401), .rest(.locked, wait: nil))
        XCTAssertEqual(SendRules.after(.link, status: 402), .fail(.noRoom))
        XCTAssertEqual(SendRules.after(.link, status: 503, tries: 1), .rest(.offline, wait: 2))
    }

    func testNeverTwice() {
        func item(_ place: Int64, _ clientId: String?, _ state: String) -> SendRules.Written { .init(id: "i\(place)", place: place, clientId: clientId, state: state) }
        XCTAssertNil(SendRules.gone(clientId: "c1", mark: 40, in: [item(39, "c0", "open"), item(41, "c2", "open"), item(42, nil, "waiting"), item(12, nil, "deleted")]))
        XCTAssertEqual(SendRules.gone(clientId: "c1", mark: 40, in: [item(41, "c1", "open")])?.id, "i41")
        XCTAssertEqual(SendRules.gone(clientId: "c1", mark: 40, in: [item(41, nil, "viewed")])?.id, "i41")
    }
}

final class SendLineTests: XCTestCase {
    private let reference = #"{"key":"a2V5","hash":"aGFzaA","size":10,"sealed_size":26}"#

    private func parcel(_ id: String, _ role: String, object: String? = nil, linkAt: Double? = nil, thereAt: Double? = nil) -> SendParcel {
        var one = SendParcel(role: role, name: "\(id)-\(role)", reference: reference, bytes: 100, mime: role == "full" ? "video/mp4" : "image/jpeg", width: 1080, height: 1920)
        one.object = object
        if let linkAt { one.link = SendParcel.Link(url: "https://storage.example/one", method: "PUT", headers: [:], at: linkAt) }
        one.thereAt = thereAt
        return one
    }

    private func line(_ step: SendStep, parcels: [SendParcel] = []) -> SendLine {
        var line = SendLine()
        var film = SendFile(id: "f1", isFilm: true)
        film.at = SendPoint(step)
        film.duration = 24.04
        film.width = 1080
        film.height = 1920
        film.mime = "video/mp4"
        film.parcels = parcels
        line.files["f1"] = film
        line.add(SendJob(clientId: "c1", body: #"{"type":"image","clientId":"c1","text":"hi","album":[{"type":"video","part":0}]}"#, viewOnce: false, note: "{}", at: 1_000, files: ["f1"]))
        line.add(SendJob(clientId: "c2", body: #"{"type":"text","clientId":"c2","text":"after it"}"#, viewOnce: false, note: "{}", at: 1_001, files: []))
        return line
    }

    private func left(original: Bool = false, ready: Bool = false, sealed: Bool = false) -> (String) -> SendLine.Left {
        { _ in SendLine.Left(original: original, ready: ready) { _ in sealed } }
    }

    func testClosedAtEveryStep() {
        let now = 1_000_000.0
        var one = line(.load)
        one.comeBack(left(), now: now)
        XCTAssertEqual(one.job("c1")?.why, .lost, "it never left the picker")
        XCTAssertEqual(one.next?.clientId, "c2", "and it holds nobody up")

        one = line(.shrink)
        one.comeBack(left(original: true), now: now)
        XCTAssertEqual(one.files["f1"]?.at.step, .shrink)

        one = line(.seal)
        one.comeBack(left(ready: true), now: now)
        XCTAssertEqual(one.files["f1"]?.at.step, .seal)

        // Sealed, but one of the two was only half written.
        one = line(.link, parcels: [parcel("f1", "full"), parcel("f1", "thumb")])
        one.comeBack(left(ready: true), now: now)
        XCTAssertEqual(one.files["f1"]?.at.step, .seal)
        XCTAssertEqual(one.files["f1"]?.parcels.count, 0)

        one = line(.up, parcels: [parcel("f1", "full", object: "o1", linkAt: now - 60), parcel("f1", "thumb", object: "o2", linkAt: now - 60, thereAt: now - 50)])
        one.comeBack(left(sealed: true), now: now)
        XCTAssertEqual(one.files["f1"]?.parcels.map(\.object), ["o1", "o2"], "a good link is kept")
        XCTAssertNil(one.next)

        one = line(.up, parcels: [parcel("f1", "full", object: "o1", linkAt: now - 9_000), parcel("f1", "thumb", object: "o2", linkAt: now - 9_000, thereAt: now - 8_000)])
        one.comeBack(left(sealed: true), now: now)
        XCTAssertEqual(one.files["f1"]?.parcels.map(\.object), [nil, "o2"], "an old one is asked for again, what's up stays up")

        one = line(.there, parcels: [parcel("f1", "full", object: "o1", linkAt: now - 90_000, thereAt: now - 90_000)])
        one.comeBack(left(sealed: true), now: now)
        XCTAssertEqual(one.files["f1"]?.at.step, .link, "the server has cleared it away by now")
    }

    func testInTheOrderTheyWereSent() {
        var one = line(.there, parcels: [parcel("f1", "full", object: "o1", linkAt: 1, thereAt: 1)])
        XCTAssertEqual(one.next?.clientId, "c1")
        one.files["f1"]?.parcels[0].thereAt = nil
        one.files["f1"]?.measure()
        XCTAssertNil(one.next, "the words wait behind the film")
        one.fail("c1", .noRoom)
        XCTAssertEqual(one.next?.clientId, "c2")
        one.again("c1")
        XCTAssertEqual(one.job("c1")?.state, .going)
        XCTAssertEqual(one.job("c1")?.shown, 0)
        XCTAssertNil(one.next)
    }

    private func place() -> SendJournal {
        SendJournal(folder: FileManager.default.temporaryDirectory.appendingPathComponent("sends-\(UUID().uuidString)", isDirectory: true))
    }

    func testAnOlderJournalIsReadToo() throws {
        let journal = place()
        defer { journal.forget() }
        var one = line(.up, parcels: [parcel("f1", "full", object: "o1", linkAt: 60)])
        one.jobs[0].tries = 2
        try journal.write(one)
        XCTAssertEqual(try journal.read(), one.lasting, "nothing is lost on the way")
        // The same, from an app that knew only what can't be missing.
        let url = journal.folder.appendingPathComponent("jobs.json")
        var all = try XCTUnwrap(try JSONSerialization.jsonObject(with: Data(contentsOf: url)) as? [String: Any])
        let needed: Set<String> = ["clientId", "body", "files", "id", "isFilm", "parcels", "role", "name", "reference", "bytes"]
        func bare(_ value: Any) -> [String: Any] { (value as? [String: Any] ?? [:]).filter { needed.contains($0.key) } }
        all["jobs"] = (all["jobs"] as? [Any] ?? []).map(bare)
        all["files"] = (all["files"] as? [String: Any] ?? [:]).mapValues { value -> [String: Any] in
            var file = bare(value)
            file["parcels"] = (file["parcels"] as? [Any] ?? []).map(bare)
            return file
        }
        try JSONSerialization.data(withJSONObject: all).write(to: url)
        let read = try journal.read()
        XCTAssertEqual(read.jobs.map(\.clientId), ["c1", "c2"])
        XCTAssertEqual(read.jobs.map(\.state), [.going, .going])
        XCTAssertEqual(read.files["f1"]?.parcels.map(\.name), ["f1-full"])
        XCTAssertEqual(read.files["f1"]?.parcels.first?.sent, 0)
        XCTAssertFalse(journal.hasAside)
    }

    func testOneThatCantBeReadIsSetAsideWithItsFiles() throws {
        let journal = place()
        defer { journal.forget() }
        try journal.write(line(.seal))
        let url = journal.folder.appendingPathComponent("jobs.json"), good = try Data(contentsOf: url)
        try Data("{\"jobs\":7}".utf8).write(to: url)
        try Data([1]).write(to: journal.sealed("f1-full"))
        var read = try journal.read()
        XCTAssertEqual(read, SendLine())
        XCTAssertTrue(journal.hasAside)
        XCTAssertFalse(journal.isThere)
        journal.tidy(read)
        XCTAssertTrue(FileManager.default.fileExists(atPath: journal.sealed("f1-full").path), "its files are left alone")
        // New messages go on meanwhile; an app that can read the old line takes it up again, before them.
        read.add(SendJob(clientId: "c3", body: "{}", viewOnce: false, note: "{}", at: 2_000, files: []))
        try journal.write(read)
        try good.write(to: journal.folder.appendingPathComponent("jobs-aside.json"))
        XCTAssertEqual(try journal.read().jobs.map(\.clientId), ["c1", "c2", "c3"])
        XCTAssertFalse(journal.hasAside)
        XCTAssertEqual(try journal.read().jobs.map(\.clientId), ["c1", "c2", "c3"], "and it's written down")
        // Not for ever.
        try Data("no".utf8).write(to: url)
        _ = try journal.read()
        XCTAssertTrue(journal.hasAside)
        _ = try journal.read(now: Date().addingTimeInterval(SendJournal.asideSeconds + 60))
        XCTAssertFalse(journal.hasAside)
    }

    func testTakingBackOneThatMayHaveGone() {
        var one = line(.there, parcels: [parcel("f1", "full", object: "o1", linkAt: 1, thereAt: 1)])
        XCTAssertEqual(one.back("c1"), .now)
        one.change("c1") { $0.mark = 40 }
        XCTAssertEqual(one.back("c1"), .ask(mark: 40), "closed right as it went: only the store knows")
        let store = [SendRules.Written(id: "i41", place: 41, clientId: "c1", state: "open")]
        XCTAssertNil(SendRules.gone(clientId: "c1", mark: 40, in: []), "it isn't there: taken back")
        XCTAssertEqual(SendRules.gone(clientId: "c1", mark: 40, in: store)?.id, "i41")
        one.finish("c1", as: "i41")
        XCTAssertEqual(one.back("c1"), .unknown)
        XCTAssertEqual(one.next?.clientId, "c2")
    }

    func testTheShrinesFilmHasALineOfItsOwn() throws {
        // A film in the chat still goes up; the shrine's is there, and doesn't wait for it.
        var one = line(.up, parcels: [parcel("f1", "full", object: "o1", linkAt: 1)])
        var film = SendFile(id: "f2", isFilm: true)
        film.use = .backdrop
        film.parcels = [parcel("f2", "full", object: "o3", linkAt: 1, thereAt: 1)]
        film.measure()
        one.files["f2"] = film
        var job = SendJob(clientId: "b1", body: "{\"clientId\":\"b1\"}", viewOnce: false, note: "{}", at: 3, files: ["f2"])
        job.kind = "media"
        one.add(job)
        XCTAssertEqual(one.nexts.map(\.clientId), ["b1"])
        XCTAssertEqual(try one.body(of: job), job.body, "its words are left as they are")
        XCTAssertEqual(CoreHost.mediaFiles(try one.media(of: job)).map(\.object), ["o3"])

        // It went: known until the page has written down what it became, also when the app is closed in between.
        let done = one.finish("b1", as: "i9")
        XCTAssertEqual(done.map(\.id), ["f2"])
        XCTAssertNil(one.job("b1"))
        XCTAssertNil(one.files["f2"])
        XCTAssertEqual(one.made?.map(\.item), ["i9"])
        let journal = place()
        defer { journal.forget() }
        one.remove("c1")
        one.remove("c2")
        try journal.write(one)
        var read = try journal.read()
        XCTAssertEqual(read.made?.first?.clientId, "b1")
        read.heard("b1")
        XCTAssertNil(read.made)
        try journal.write(read)
        XCTAssertFalse(journal.isThere)
        // A message leaves nothing behind.
        var chat = line(.there, parcels: [parcel("f1", "full", object: "o1", linkAt: 1, thereAt: 1)])
        chat.finish("c1", as: "i1")
        XCTAssertNil(chat.made)
    }

    func testTheItemNamesItsFiles() throws {
        let one = line(.there, parcels: [parcel("f1", "full", object: "o1", linkAt: 1, thereAt: 1), parcel("f1", "thumb", object: "o2", linkAt: 1, thereAt: 1)])
        let job = try XCTUnwrap(one.job("c1"))
        let files = CoreHost.mediaFiles(try one.media(of: job))
        XCTAssertEqual(files.map(\.object), ["o1", "o2"])
        XCTAssertEqual(files.map(\.role), ["full", "thumb"])
        XCTAssertEqual(files.first?.duration, 24.04)
        XCTAssertEqual(files.first?.size, 10)
        let body = try XCTUnwrap(try JSONSerialization.jsonObject(with: Data(try one.body(of: job).utf8)) as? [String: Any])
        let entry = try XCTUnwrap((body["album"] as? [[String: Any]])?.first)
        XCTAssertEqual(entry["duration"] as? Double, 24)
        XCTAssertEqual(entry["width"] as? Int, 1080)
        XCTAssertEqual(entry["mime"] as? String, "video/mp4")
        XCTAssertEqual(body["text"] as? String, "hi")
        XCTAssertNil(try one.media(of: try XCTUnwrap(one.job("c2"))))
    }

    func testWrittenDownAndReadAgain() throws {
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent("sends-\(UUID().uuidString)", isDirectory: true)
        defer { try? FileManager.default.removeItem(at: folder) }
        let journal = SendJournal(folder: folder)
        XCTAssertEqual(try journal.read(), SendLine())
        var one = line(.seal)
        one.files["tray"] = SendFile(id: "tray", isFilm: false)
        try journal.write(one)
        let read = try journal.read()
        XCTAssertEqual(read.jobs, one.jobs)
        XCTAssertEqual(Set(read.files.keys), ["f1"], "a tray isn't written down")
        try Data([1]).write(to: journal.sealed("left-over"))
        journal.tidy(read)
        XCTAssertFalse(FileManager.default.fileExists(atPath: journal.sealed("left-over").path))
        try journal.write(SendLine())
        XCTAssertFalse(journal.isThere)
    }
}
