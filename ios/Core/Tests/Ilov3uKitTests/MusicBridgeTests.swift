import Foundation
import XCTest
@testable import Ilov3uKit

/// The MusicKit search bridge (phase 5b) over a stubbed catalogue: what the page may ask, what it's
/// told, and when the person is asked for Apple Music access.
final class MusicBridgeTests: XCTestCase {
    actor Calls {
        var searches: [(String, Int)] = []
        var asked = 0
        func searched(_ term: String, _ limit: Int) { searches.append((term, limit)) }
        func ask() { asked += 1 }
    }

    struct StubCatalog: MusicCatalog {
        let calls = Calls()
        var now: MusicAccess
        var afterAsking: MusicAccess
        var songs: [CatalogSong]
        var failure: Error?

        func access() async -> MusicAccess { now }
        func requestAccess() async -> MusicAccess {
            await calls.ask()
            return afterAsking
        }
        func search(term: String, limit: Int) async throws -> [CatalogSong] {
            await calls.searched(term, limit)
            if let failure { throw failure }
            return songs
        }
        func mostPlayed(limit: Int) async throws -> [CatalogSong] {
            if let failure { throw failure }
            return songs
        }
    }

    private let sample = CatalogSong(
        id: "1440833098",
        title: "A Sample Song",
        artist: "Sample Artist",
        album: "Sample Album",
        artwork: URL(string: "https://example.com/art/300x300.jpg"),
        preview: URL(string: "https://example.com/preview.m4a"),
        url: URL(string: "https://music.apple.com/us/album/sample/1440833000?i=1440833098"),
        duration: 201.6
    )

    func testSearchAnswersTheSongsAsThePageReadsThem() async throws {
        let catalog = StubCatalog(now: MusicAccess(authorized: true, subscriber: false), afterAsking: .none, songs: [sample])
        let answer = try await MusicBridge.search(catalog, term: "  sample  ", limit: 5)
        let songs = try XCTUnwrap(answer["songs"] as? [[String: Any]])
        XCTAssertEqual(songs.count, 1)
        let song = songs[0]
        XCTAssertEqual(song["id"] as? String, "1440833098")
        XCTAssertEqual(song["title"] as? String, "A Sample Song")
        XCTAssertEqual(song["artist"] as? String, "Sample Artist")
        XCTAssertEqual(song["album"] as? String, "Sample Album")
        XCTAssertEqual(song["artwork"] as? String, "https://example.com/art/300x300.jpg")
        XCTAssertEqual(song["preview"] as? String, "https://example.com/preview.m4a")
        XCTAssertEqual(song["url"] as? String, "https://music.apple.com/us/album/sample/1440833000?i=1440833098")
        XCTAssertEqual(song["duration"] as? Int, 202)
        let searches = await catalog.calls.searches
        XCTAssertEqual(searches.map(\.0), ["sample"], "The words are trimmed")
        XCTAssertEqual(searches.map(\.1), [5])
        let asked = await catalog.calls.asked
        XCTAssertEqual(asked, 0, "Already allowed: nobody is asked again")
        // The answer is JSON the bridge can hand the page.
        XCTAssertTrue(JSONSerialization.isValidJSONObject(answer))
    }

    /// lists/152: the shrine's suggestions before anything is typed; they never ask for access.
    func testChartsAnswerTheSameSongsAndNeverAsk() async throws {
        let allowed = StubCatalog(now: MusicAccess(authorized: true, subscriber: false), afterAsking: .none, songs: [sample, sample, sample])
        let answer = try await MusicBridge.charts(allowed, limit: 2)
        let songs = try XCTUnwrap(answer["songs"] as? [[String: Any]])
        XCTAssertEqual(songs.map { $0["id"] as? String }, ["1440833098", "1440833098"])
        let notYet = StubCatalog(now: .none, afterAsking: MusicAccess(authorized: true, subscriber: false), songs: [sample])
        do {
            _ = try await MusicBridge.charts(notYet, limit: nil)
            XCTFail("Not allowed yet: no songs")
        } catch {
            XCTAssertEqual(error as? MusicBridgeError, .notAuthorized)
        }
        let asked = await notYet.calls.asked
        XCTAssertEqual(asked, 0, "Suggestions never put up Apple's question")
    }

    func testOnlyHttpsLinksAndRealIdsReachThePage() async throws {
        let plain = CatalogSong(id: "77", title: "t", artist: "a", artwork: URL(string: "http://example.com/a.jpg"), preview: URL(string: "http://example.com/p.m4a"), url: URL(string: "https://music.apple.com/us/song/t/77"))
        let noLink = CatalogSong(id: "78", title: "t", artist: "a", url: nil)
        let badId = CatalogSong(id: "l.abc", title: "t", artist: "a", url: URL(string: "https://music.apple.com/us/song/t/1"))
        let catalog = StubCatalog(now: MusicAccess(authorized: true, subscriber: true), afterAsking: .none, songs: [plain, noLink, badId])
        let answer = try await MusicBridge.search(catalog, term: "t", limit: nil)
        let songs = try XCTUnwrap(answer["songs"] as? [[String: Any]])
        XCTAssertEqual(songs.count, 1)
        XCTAssertNil(songs[0]["artwork"], "An http cover is left out")
        XCTAssertNil(songs[0]["preview"], "An http preview is left out")
        let limits = await catalog.calls.searches.map(\.1)
        XCTAssertEqual(limits, [MusicBridge.defaultLimit])
    }

    func testNoWordsNoRequestAndTheLimitsHold() async throws {
        let catalog = StubCatalog(now: .none, afterAsking: .none, songs: [sample])
        let empty = try await MusicBridge.search(catalog, term: "   ", limit: 3)
        XCTAssertEqual((empty["songs"] as? [Any])?.count, 0)
        let searches = await catalog.calls.searches
        let asked = await catalog.calls.asked
        XCTAssertTrue(searches.isEmpty)
        XCTAssertEqual(asked, 0, "Nothing to look for: nobody is asked")
        XCTAssertEqual(MusicBridge.term(String(repeating: "a", count: 200))?.count, MusicBridge.maxTerm)
        XCTAssertEqual(MusicBridge.limit(0), 1)
        XCTAssertEqual(MusicBridge.limit(500), MusicBridge.maxLimit)
        XCTAssertTrue(MusicBridge.isCatalogId("1440833098"))
        XCTAssertFalse(MusicBridge.isCatalogId("i.abc"))
        XCTAssertFalse(MusicBridge.isCatalogId(""))
        XCTAssertFalse(MusicBridge.isCatalogId(String(repeating: "1", count: 21)))
        XCTAssertFalse(MusicBridge.isCatalogId("١٢٣"), "Other digits aren't an id")
    }

    func testThePersonIsAskedOnceAndARefusalStopsTheSearch() async throws {
        let refused = StubCatalog(now: .none, afterAsking: .none, songs: [sample])
        do {
            _ = try await MusicBridge.search(refused, term: "sample", limit: nil)
            XCTFail("A refusal throws")
        } catch {
            XCTAssertEqual(error as? MusicBridgeError, .notAuthorized)
        }
        let refusedAsked = await refused.calls.asked
        let refusedSearches = await refused.calls.searches
        XCTAssertEqual(refusedAsked, 1)
        XCTAssertTrue(refusedSearches.isEmpty, "Refused: the catalogue is never searched")

        let allowed = StubCatalog(now: .none, afterAsking: MusicAccess(authorized: true, subscriber: false), songs: [sample])
        let answer = try await MusicBridge.search(allowed, term: "sample", limit: nil)
        let songs = answer["songs"] as? [[String: Any]]
        XCTAssertEqual(songs?.count, 1)
        let allowedAsked = await allowed.calls.asked
        XCTAssertEqual(allowedAsked, 1)
    }

    func testACatalogueFailureReachesThePage() async {
        struct Offline: Error {}
        let catalog = StubCatalog(now: MusicAccess(authorized: true, subscriber: false), afterAsking: .none, songs: [], failure: Offline())
        do {
            _ = try await MusicBridge.search(catalog, term: "sample", limit: nil)
            XCTFail("The failure is thrown")
        } catch {
            XCTAssertTrue(error is Offline)
        }
    }

    func testStatusSaysWhoHearsTheWholeSong() {
        XCTAssertEqual(MusicBridge.status(MusicAccess(authorized: true, subscriber: true))["subscriber"] as? Bool, true)
        XCTAssertEqual(MusicBridge.status(MusicAccess(authorized: false, subscriber: true))["subscriber"] as? Bool, false, "Not allowed: never a subscriber")
        XCTAssertEqual(MusicBridge.status(.none)["authorized"] as? Bool, false)
        XCTAssertEqual(MusicBridge.status(.none)["available"] as? Bool, true)
    }
}
