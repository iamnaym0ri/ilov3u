// Apple Music for the page (phase 5b; MIGRATION-MAP section 5, decision M1). The app's Music plugin
// (ios/App/App/MusicPlugin.swift) answers src/lib/music.js through here: catalogue search with
// artwork and 30-second previews for everyone, and the whole song for Apple Music subscribers
// (played by the plugin, inside the app). MusicKit itself stays in the app target: this file holds
// what the page is told and what it may ask, over a `MusicCatalog` the tests stub.
//
// Nothing here reaches our server: the search words go to Apple through MusicKit, and a picked song
// becomes a sealed `song` item on the phone (src/lib/shrine.js).
import Foundation

/// A song from the Apple Music catalogue.
public struct CatalogSong: Equatable, Sendable {
    public let id: String
    public let title: String
    public let artist: String
    public let album: String?
    public let artwork: URL?
    public let preview: URL?
    public let url: URL?
    public let duration: TimeInterval?

    public init(id: String, title: String, artist: String, album: String? = nil, artwork: URL? = nil, preview: URL? = nil, url: URL? = nil, duration: TimeInterval? = nil) {
        self.id = id
        self.title = title
        self.artist = artist
        self.album = album
        self.artwork = artwork
        self.preview = preview
        self.url = url
        self.duration = duration
    }
}

/// What this phone may do with Apple Music: search and previews once `authorized`, the whole song
/// only for a `subscriber` (one who can play catalogue content).
public struct MusicAccess: Equatable, Sendable {
    public let authorized: Bool
    public let subscriber: Bool

    public init(authorized: Bool, subscriber: Bool) {
        self.authorized = authorized
        self.subscriber = authorized && subscriber
    }

    public static let none = MusicAccess(authorized: false, subscriber: false)
}

/// The catalogue: MusicKit in the app (`AppleMusicCatalog`), a stub in the tests.
public protocol MusicCatalog: Sendable {
    func access() async -> MusicAccess
    func requestAccess() async -> MusicAccess
    func search(term: String, limit: Int) async throws -> [CatalogSong]
    /// Apple's most played songs in this phone's country, most played first.
    func mostPlayed(limit: Int) async throws -> [CatalogSong]
}

public extension MusicCatalog {
    func mostPlayed(limit: Int) async throws -> [CatalogSong] { [] }
}

public enum MusicBridgeError: Error, Equatable {
    case notAuthorized
}

public enum MusicBridge {
    public static let maxTerm = 80
    public static let defaultLimit = 12
    public static let maxLimit = 25

    /// The page's search words, trimmed and cut to `maxTerm`; nil when there's nothing to look for.
    public static func term(_ raw: String?) -> String? {
        let words = (raw ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        guard !words.isEmpty else { return nil }
        return String(words.prefix(maxTerm))
    }

    /// How many results to ask for: `defaultLimit` unless the page asked for 1...`maxLimit`.
    public static func limit(_ raw: Int?) -> Int {
        guard let raw else { return defaultLimit }
        return min(max(raw, 1), maxLimit)
    }

    /// An Apple Music catalogue id: digits only (what `play` takes).
    public static func isCatalogId(_ id: String?) -> Bool {
        guard let id, !id.isEmpty, id.count <= 20 else { return false }
        return id.allSatisfy { $0.isASCII && $0.isNumber }
    }

    /// `{ available, authorized, subscriber }` for `status()` and `authorize()`.
    public static func status(_ access: MusicAccess) -> [String: Any] {
        ["available": true, "authorized": access.authorized, "subscriber": access.subscriber]
    }

    private static func https(_ url: URL?) -> String? {
        guard let url, url.scheme?.lowercased() == "https" else { return nil }
        return url.absoluteString
    }

    /// One song as the page reads it (`searchCatalog` in src/lib/music.js). Only https links pass;
    /// a song without an https link to open it by isn't offered.
    public static func json(_ song: CatalogSong) -> [String: Any]? {
        guard isCatalogId(song.id), let url = https(song.url) else { return nil }
        var out: [String: Any] = ["id": song.id, "title": String(song.title.prefix(200)), "artist": String(song.artist.prefix(200)), "url": url]
        if let album = song.album { out["album"] = String(album.prefix(200)) }
        if let artwork = https(song.artwork) { out["artwork"] = artwork }
        if let preview = https(song.preview) { out["preview"] = preview }
        if let duration = song.duration, duration.isFinite, duration > 0 { out["duration"] = Int(duration.rounded()) }
        return out
    }

    /// `search({ term, limit })`: `{ songs: [...] }`. No words, no request. Asks for access first
    /// when the person hasn't been asked yet; refused, it throws `notAuthorized`.
    public static func search(_ catalog: MusicCatalog, term raw: String?, limit rawLimit: Int?) async throws -> [String: Any] {
        guard let words = term(raw) else { return ["songs": [[String: Any]]()] }
        var access = await catalog.access()
        if !access.authorized { access = await catalog.requestAccess() }
        guard access.authorized else { throw MusicBridgeError.notAuthorized }
        let songs = try await catalog.search(term: words, limit: limit(rawLimit))
        return ["songs": songs.prefix(limit(rawLimit)).compactMap(json)]
    }

    /// `charts({ limit })`: `{ songs: [...] }`, the most played songs, for the shrine's suggestions before
    /// anything is typed. Never asks for access: not allowed yet, it throws `notAuthorized`.
    public static func charts(_ catalog: MusicCatalog, limit rawLimit: Int?) async throws -> [String: Any] {
        guard await catalog.access().authorized else { throw MusicBridgeError.notAuthorized }
        let songs = try await catalog.mostPlayed(limit: limit(rawLimit))
        return ["songs": songs.prefix(limit(rawLimit)).compactMap(json)]
    }
}
