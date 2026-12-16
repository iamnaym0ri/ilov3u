// The song card (lists/71 section 4; refs v7): full width, white (a card that holds an object), the
// cover art from the song's provider (its own picture, with the provider's link kept on the song) or
// a vinyl record when there's none, the little equaliser bars while it plays (resting when paused,
// still with Reduce Motion), "playing for {name}", the title and artist, and play or pause.
import SongArtwork from "../../shared/music/SongArtwork.jsx";
import { EqBars, Vinyl } from "./art.jsx";

/** Where the song came from, said the way its provider asks (the link back goes with the card). */
export function providerOf(url = "") {
  if (/spotify\.com/.test(url)) return "Spotify";
  if (/music\.apple\.com/.test(url)) return "Apple Music";
  if (/youtu\.?be/.test(url)) return "YouTube";
  if (/soundcloud\.com/.test(url)) return "SoundCloud";
  return null;
}

const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

/** The mute, remembered on this phone (lib/shrineAudio.js). */
export function MuteButton({ muted, onToggle }) {
  return (
    <button type="button" className="shrine-mute" onClick={onToggle} aria-pressed={muted} aria-label={muted ? "Unmute the song" : "Mute the song"}>
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path className="shrine-mute__speaker" d="M4.6 9.4h3.2L12 5.6v12.8l-4.2-3.8H4.6Z" />
        {muted ? <path d="m15.6 9.6 4.8 4.8m0-4.8-4.8 4.8" /> : <path d="M15.4 8.8c1.8 1.8 1.8 4.6 0 6.4M17.8 6.6c3 3 3 7.8 0 10.8" />}
      </svg>
    </button>
  );
}

/**
 * The song card belongs to the page (request 445 B2, lists/144 note 5): the song's artwork as the label
 * of a turning record, a brass arm laid on it while it plays, the card in the page's softest colour, and
 * a pearl that travels along a thread through the chosen part (`round`, from useShrineSong). Spotify and YouTube keep "listen", which
 * opens their app: nothing of theirs can play inside this one.
 */
export function SongCard({ songs, name, designer, player }) {
  const song = songs?.[0];
  if (!song) return designer ? <p className="shrine-song shrine-song--empty">{`a song for ${name} goes here`}</p> : null;
  const loop = player?.kind === "loop";
  const playing = Boolean(loop && player.playing && !player.muted);
  const provider = providerOf(song.url);
  const round = playing ? player.round : null;
  const part = song.clip ? `${clock(song.clip.start)}–${clock(song.clip.start + song.clip.length)}` : null;
  return (
    <section className="shrine-song" id="shrine-song" aria-label={`A song for ${name}`} data-playing={playing || undefined}>
      <span className="shrine-song__record" aria-hidden="true">
        <span className="shrine-song__disc">
          <span className="shrine-song__label">{song.cover ? <SongArtwork song={song} eager /> : <Vinyl />}</span>
        </span>
        <img className="shrine-song__arm" src="/frames/song-arm.webp" alt="" draggable={false} />
      </span>
      <span className="shrine-song__words">
        <span className="shrine-song__for">
          <EqBars playing={playing} />
          {playing ? `playing for ${name}` : `a song for ${name}`}
        </span>
        <strong>{song.title ?? "a song"}</strong>
        {(song.artist || provider) && (
          <small>
            {song.artist}
            {song.artist && provider ? " · " : ""}
            {provider && (
              <a href={song.url} target="_blank" rel="noreferrer">
                {provider}
              </a>
            )}
          </small>
        )}
        {loop && (
          <span className="shrine-song__part" aria-label={part ? `plays ${part} on a loop` : "plays on a loop"}>
            <span className="shrine-song__track">
              {round && <span key={round.at} className="shrine-song__progress" style={{ "--length": `${round.length}s` }} />}
            </span>
          </span>
        )}
      </span>
      {loop ? (
        <button
          type="button"
          className="shrine-song__play"
          onClick={() => (player.muted ? player.setMuted(false) : player.setHeld(!player.held))}
          aria-label={playing ? `Pause ${song.title ?? "the song"}` : `Play ${song.title ?? "the song"}`}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            {playing ? <path d="M9 7v10M15 7v10" /> : <path d="M9 6.6v10.8l8.4-5.4Z" />}
          </svg>
        </button>
      ) : (
        <a className="shrine-pill shrine-song__listen" href={song.url} target="_blank" rel="noreferrer">
          listen
        </a>
      )}
    </section>
  );
}
