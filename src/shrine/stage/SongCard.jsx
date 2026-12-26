// The song card (lists/71 section 4; refs v7): full width, a plain card that holds an object. The cover art from
// the song's provider is the label of a record (its own picture, with the provider's link kept on the song), the
// little equaliser bars go while it plays (resting when paused, still with Reduce Motion), "playing for {name}",
// the title and artist, and play or pause.
import SongArtwork from "../../shared/music/SongArtwork.jsx";
import { haptic } from "../../lib/native.js";
import { EqBars } from "./art.jsx";
import { showPencil } from "./Stage.jsx";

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
        <path className="shrine-mute__off" data-shown={muted || undefined} d="m15.6 9.6 4.8 4.8m0-4.8-4.8 4.8" />
        <path className="shrine-mute__on" data-shown={!muted || undefined} d="M15.4 8.8c1.8 1.8 1.8 4.6 0 6.4M17.8 6.6c3 3 3 7.8 0 10.8" />
      </svg>
    </button>
  );
}

/** The record: flat, two grooves, one gleam that stays where the light is. Only its label turns. */
const Record = () => (
  <svg className="shrine-song__disc" viewBox="0 0 72 72" focusable="false">
    <circle cx="36" cy="36" r="35" fill="var(--i-ink-2)" stroke="var(--i-ink-4)" strokeWidth="1.5" />
    <path d="M36 1A35 35 0 0 1 71 36A35 35 0 0 1 36 71A35 35 0 0 0 63 36A35 35 0 0 0 36 1Z" fill="var(--i-ink-3)" />
    <circle cx="36" cy="36" r="29" fill="none" stroke="var(--i-ink-1)" strokeWidth="1" opacity=".5" />
    <circle cx="36" cy="36" r="23.4" fill="none" stroke="var(--i-ink-1)" strokeWidth="1" opacity=".5" />
    <path d="M11.4 28A26 26 0 0 1 21 14.8" fill="none" stroke="var(--it-shine)" strokeWidth="2.4" strokeLinecap="round" opacity=".62" />
  </svg>
);
/** The arm: a brass foot, a bent rod, its head. It lies beside the record until the song plays. */
const Arm = () => (
  <svg className="shrine-song__arm" viewBox="0 0 26 58" focusable="false">
    <path d="M17 9V34L9 48" fill="none" stroke="var(--i-gold-4)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M17 9V34L9 48" fill="none" stroke="var(--i-gold-2)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M11.6 45.4L5.6 55" stroke="var(--i-ink-4)" strokeWidth="7" strokeLinecap="round" />
    <circle cx="17" cy="9" r="6.6" fill="var(--i-gold-2)" stroke="var(--i-gold-4)" strokeWidth="1.6" />
    <circle cx="17" cy="9" r="2.2" fill="var(--i-gold-4)" />
  </svg>
);
/** The label when a song has no picture: the two of you, a heart cut in two inks. */
const Label = () => (
  <svg viewBox="0 0 32 32" focusable="false">
    <path d="M0 0H32V32H0Z" fill="var(--i-lilac-2)" />
    <path d="M16 0H32V32H16Z" fill="var(--i-red-2)" />
    <path d="M16 8C12.6 2.6 5 4.6 5 11.4C5 17.6 11.4 22.6 16 26.6Z" fill="var(--i-red-2)" />
    <path d="M16 8C19.4 2.6 27 4.6 27 11.4C27 17.6 20.6 22.6 16 26.6Z" fill="var(--i-lilac-2)" />
  </svg>
);

/** Why it's quiet when it should play (songPlayer.js), in a few words, on the line where the bead would travel. */
const WHY = {
  other: "other music is on. tap to play",
  interrupted: "back in a moment",
  load: "it didn’t load. tap to try again",
  touch: "tap to play",
};

/**
 * The song card belongs to the page (request 445 B2, lists/144 note 5): the song's artwork as the label
 * of a turning record, a brass arm laid on it while it plays, and a bead that travels along a line through the
 * chosen part (`round`, from useShrineSong). Spotify and YouTube keep "listen", which opens their app: nothing
 * of theirs can play inside this one. `front`: this shrine is the one in front.
 */
export function SongCard({ songs, name, designer, player, front = true }) {
  const song = songs?.[0];
  if (!song)
    return designer ? (
      <button type="button" className="shrine-song shrine-song--empty" onClick={showPencil}>
        <span className="shrine-song__record" aria-hidden="true">
          <Record />
          <span className="shrine-song__label">
            <Label />
          </span>
          <Arm />
        </span>
        <span className="shrine-song__words">
          <strong>{`a song for ${name}`}</strong>
          <small>it plays when the shrine opens</small>
        </span>
      </button>
    ) : null;
  const loop = player?.kind === "loop" || (player?.kind === null && Boolean(song.preview || song.catalogId));
  const playing = Boolean(loop && player.playing && !player.muted);
  const provider = providerOf(song.url);
  const round = playing ? player.round : null;
  const why = loop && !playing && !player.muted ? WHY[player.trouble] : null;
  const part = song.clip ? `${clock(song.clip.start)}–${clock(song.clip.start + song.clip.length)}` : null;
  return (
    <section className="shrine-song" id={front ? "shrine-song" : undefined} aria-label={`A song for ${name}`} data-playing={playing || undefined}>
      <span className="shrine-song__record" aria-hidden="true">
        <Record />
        <span className="shrine-song__label">{song.cover ? <SongArtwork song={song} eager /> : <Label />}</span>
        <Arm />
      </span>
      <span className="shrine-song__words">
        <span className="shrine-song__for">
          {playing ? `playing for ${name}` : `a song for ${name}`}
          <EqBars playing={playing} />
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
          <span className="shrine-song__part" data-why={why ? "" : undefined} aria-label={part ? `plays ${part} on a loop` : "plays on a loop"}>
            <span className="shrine-song__track">
              {round && <span key={round.at} className="shrine-song__progress" style={{ "--length": `${round.length}s` }} />}
            </span>
            <span className="shrine-song__why" aria-live="polite">
              {why}
            </span>
          </span>
        )}
      </span>
      {loop ? (
        <button
          type="button"
          className="shrine-song__play"
          onClick={() => (haptic("light"), player.toggle())}
          aria-label={playing ? `Pause ${song.title ?? "the song"}` : `Play ${song.title ?? "the song"}`}
        >
          <svg viewBox="0 0 24 24" data-shown={!playing || undefined} aria-hidden="true" focusable="false">
            <path d="M9 6.6v10.8l8.4-5.4Z" />
          </svg>
          <svg viewBox="0 0 24 24" data-shown={playing || undefined} aria-hidden="true" focusable="false">
            <path d="M8.6 7v10M15.4 7v10" />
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
