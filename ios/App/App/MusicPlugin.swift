import AVFAudio
import Capacitor
import Ilov3uKit
import MusicKit
import UIKit

/// Apple Music for the page (phase 5b; src/lib/music.js), registered in MainViewController:
/// - status(): `{ available, authorized, subscriber }`;
/// - authorize(): the system's Apple Music prompt (once), then the same answer;
/// - search({ term, limit }): `{ songs: [{ id, title, artist, album, artwork, preview, url, duration }] }`
///   from the catalogue (artwork and 30-second previews for everyone);
/// - charts({ limit }): `{ songs }`, Apple's most played songs here (the editor's suggestions); never asks;
/// - play({ id, start }): the whole song inside the app, for an Apple Music subscriber only, from
///   `start` seconds (request 445 B1: the shrine's chosen part): `{ playing }`;
/// - pause();
/// - playback(): `{ state, at, duration }` (seconds; `duration` when it's known), what the whole song does now: "playing", "paused", "interrupted" or "stopped";
/// - otherAudio(): `{ playing }`, whether something plays outside this process. The web view's own sound is
///   made in another process, so it counts too: the page asks only while its own sleeps (request 519).
/// MusicKit needs the MusicKit App Service turned on for the app's App ID (the owner's step, in the
/// developer portal); until then search refuses and the page plays previews from its own lookup.
/// What the page may ask and what it's told live in Ilov3uKit (MusicBridge, tested with a stub).
@objc(MusicPlugin)
public class MusicPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "MusicPlugin"
    public let jsName = "Music"
    public let pluginMethods: [CAPPluginMethod] = ["status", "authorize", "search", "charts", "play", "pause", "playback", "otherAudio"].map { CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise) }

    private let catalog = AppleMusicCatalog()

    @objc func status(_ call: CAPPluginCall) {
        Task {
            call.resolve(MusicBridge.status(await catalog.access()))
        }
    }

    @objc func authorize(_ call: CAPPluginCall) {
        Task {
            call.resolve(MusicBridge.status(await catalog.requestAccess()))
        }
    }

    @objc func search(_ call: CAPPluginCall) {
        let term = call.getString("term")
        let limit = call.getInt("limit")
        Task {
            do {
                call.resolve(try await MusicBridge.search(catalog, term: term, limit: limit))
            } catch MusicBridgeError.notAuthorized {
                call.reject("Apple Music isn't allowed for ilov3u", "not_authorized")
            } catch {
                call.reject("Apple Music search didn't answer", "failed")
            }
        }
    }

    @objc func charts(_ call: CAPPluginCall) {
        let limit = call.getInt("limit")
        Task {
            do {
                call.resolve(try await MusicBridge.charts(catalog, limit: limit))
            } catch MusicBridgeError.notAuthorized {
                call.reject("Apple Music isn't allowed for ilov3u", "not_authorized")
            } catch {
                call.reject("Apple Music's chart didn't answer", "failed")
            }
        }
    }

    @objc func play(_ call: CAPPluginCall) {
        guard let id = call.getString("id"), MusicBridge.isCatalogId(id) else { return call.reject("Not a song", "bad_input") }
        Task { @MainActor in
            guard await catalog.access().subscriber else { return call.resolve(["playing": false]) }
            do {
                let request = MusicCatalogResourceRequest<Song>(matching: \.id, equalTo: MusicItemID(id))
                guard let song = try await request.response().items.first else { return call.resolve(["playing": false]) }
                let player = ApplicationMusicPlayer.shared
                player.queue = [song]
                // Prepared and placed before it plays, so the chosen part starts without a moment of the opening.
                try await player.prepareToPlay()
                if let start = call.getDouble("start"), start > 0, start < (song.duration ?? .infinity) {
                    player.playbackTime = start
                }
                try await player.play()
                call.resolve(["playing": true])
            } catch {
                call.resolve(["playing": false])
            }
        }
    }

    @objc func playback(_ call: CAPPluginCall) {
        Task { @MainActor in
            let state: String
            switch ApplicationMusicPlayer.shared.state.playbackStatus {
            case .playing, .seekingForward, .seekingBackward: state = "playing"
            case .paused: state = "paused"
            case .interrupted: state = "interrupted"
            default: state = "stopped"
            }
            // Where it is and how long it is, in seconds (request 542).
            var said: [String: Any] = ["state": state]
            let player = ApplicationMusicPlayer.shared
            if player.playbackTime.isFinite { said["at"] = player.playbackTime }
            if case let .song(song) = player.queue.currentEntry?.item, let duration = song.duration { said["duration"] = duration }
            call.resolve(said)
        }
    }

    @objc func otherAudio(_ call: CAPPluginCall) {
        call.resolve(["playing": AVAudioSession.sharedInstance().isOtherAudioPlaying])
    }

    @objc func pause(_ call: CAPPluginCall) {
        Task { @MainActor in
            ApplicationMusicPlayer.shared.pause()
            call.resolve()
        }
    }
}

/// The Apple Music catalogue through MusicKit.
struct AppleMusicCatalog: MusicCatalog {
    func access() async -> MusicAccess {
        guard MusicAuthorization.currentStatus == .authorized else { return .none }
        let subscription = try? await MusicSubscription.current
        return MusicAccess(authorized: true, subscriber: subscription?.canPlayCatalogContent ?? false)
    }

    func requestAccess() async -> MusicAccess {
        if MusicAuthorization.currentStatus == .notDetermined { _ = await MusicAuthorization.request() }
        return await access()
    }

    func search(term: String, limit: Int) async throws -> [CatalogSong] {
        var request = MusicCatalogSearchRequest(term: term, types: [Song.self])
        request.limit = limit
        let response = try await request.response()
        return response.songs.map(Self.song)
    }

    func mostPlayed(limit: Int) async throws -> [CatalogSong] {
        var request = MusicCatalogChartsRequest(kinds: [.mostPlayed], types: [Song.self])
        request.limit = limit
        let response = try await request.response()
        return (response.songCharts.first?.items ?? []).map(Self.song)
    }

    private static func song(_ song: Song) -> CatalogSong {
        CatalogSong(
            id: song.id.rawValue,
            title: song.title,
            artist: song.artistName,
            album: song.albumTitle,
            artwork: song.artwork?.url(width: 300, height: 300),
            preview: song.previewAssets?.first?.url,
            url: song.url,
            duration: song.duration
        )
    }
}
