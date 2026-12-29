// The song card (lists/71 section 4; refs v7): full width, a plain card that holds an object. The cover art from
// the song's provider is the label of a record (its own picture, with the provider's link kept on the song), the
// little equaliser bars go while it plays (resting when paused, still with Reduce Motion), "playing for {name}",
// the title and artist, and play or pause. Under it, one line says how much of it plays and from where (round 4), with
// "hear it all" while only a part does, and the headphones that change how this person listens.
import { useRef } from "react";
import Cinema from "../../shared/music/Cinema.jsx";
import SongArtwork from "../../shared/music/SongArtwork.jsx";
import { SERVICE_NAMES, muchOf, waysOf } from "../../shared/music/ways.js";
import { haptic } from "../../lib/native.js";
import { EqBars } from "./art.jsx";
import { showPencil } from "./Stage.jsx";
import { sings, wicky } from "./taps/board.js";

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
export const Record = () => (
  <svg className="shrine-song__disc" viewBox="0 0 72 72" focusable="false">
    <circle cx="36" cy="36" r="35" fill="var(--i-ink-2)" stroke="var(--i-ink-4)" strokeWidth="1.5" />
    <path d="M36 1A35 35 0 0 1 71 36A35 35 0 0 1 36 71A35 35 0 0 0 63 36A35 35 0 0 0 36 1Z" fill="var(--i-ink-3)" />
    <circle cx="36" cy="36" r="29" fill="none" stroke="var(--i-ink-1)" strokeWidth="1" opacity=".5" />
    <circle cx="36" cy="36" r="23.4" fill="none" stroke="var(--i-ink-1)" strokeWidth="1" opacity=".5" />
    <path d="M11.4 28A26 26 0 0 1 21 14.8" fill="none" stroke="var(--it-shine)" strokeWidth="2.4" strokeLinecap="round" opacity=".62" />
  </svg>
);
/** The arm: a brass foot, a bent rod, its head. It lies beside the record until the song plays. */
export const Arm = () => (
  <svg className="shrine-song__arm" viewBox="0 0 26 58" focusable="false">
    <path d="M17 9V34L9 48" fill="none" stroke="var(--i-gold-4)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M17 9V34L9 48" fill="none" stroke="var(--i-gold-2)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M11.6 45.4L5.6 55" stroke="var(--i-ink-4)" strokeWidth="7" strokeLinecap="round" />
    <circle cx="17" cy="9" r="6.6" fill="var(--i-gold-2)" stroke="var(--i-gold-4)" strokeWidth="1.6" />
    <circle cx="17" cy="9" r="2.2" fill="var(--i-gold-4)" />
  </svg>
);
/** The label when a song has no picture: the two of you, a heart cut in two inks. */
export const Label = () => (
  <svg viewBox="0 0 32 32" focusable="false">
    <path d="M0 0H32V32H0Z" fill="var(--i-lilac-2)" />
    <path d="M16 0H32V32H16Z" fill="var(--i-red-2)" />
    <path d="M16 8C12.6 2.6 5 4.6 5 11.4C5 17.6 11.4 22.6 16 26.6Z" fill="var(--i-red-2)" />
    <path d="M16 8C19.4 2.6 27 4.6 27 11.4C27 17.6 20.6 22.6 16 26.6Z" fill="var(--i-lilac-2)" />
  </svg>
);

/** Why it's quiet when it should play (songPlayer.js, shared/music/player.js), in a few words, on the line where the bead would travel. */
export const WHY = {
  other: "other music is on. tap to play",
  interrupted: "back in a moment",
  load: "it didn’t load. tap to try again",
  touch: "tap to play",
  away: "paused while you were away",
  gone: "YouTube can’t play it here",
  refused: "YouTube can’t play it here",
  offline: "no connection. tap to try again",
  closed: "Spotify was closed. tap to go on",
  not_installed: "Spotify isn’t on this phone",
  not_premium: "Spotify needs Premium for this",
  cancelled: "Spotify wasn’t opened. try again?",
  failed: "it didn’t work. tap to try again",
};

/** The line the song travels along: its part, round and round, or the whole of it. */
function Line({ part, round, mark, phase, why }) {
  const whole = Boolean(mark);
  const runs = whole ? Boolean(mark.length) : Boolean(round);
  return (
    <span className="shrine-song__part" data-why={why ? "" : undefined} data-phase={whole ? phase : undefined} aria-label={whole ? undefined : part ? `plays ${part} on a loop` : "plays on a loop"} aria-hidden={whole || undefined}>
      <span className="shrine-song__track">
        {runs &&
          (whole ? (
            <span key={mark.since} className="shrine-song__progress" data-whole="" style={{ "--length": `${mark.length}s`, animationDelay: `${-Math.min(mark.at, mark.length)}s`, transform: `translateX(${Math.min(100, (mark.at / mark.length) * 100).toFixed(2)}%)` }} />
          ) : (
            <span key={round.at} className="shrine-song__progress" style={{ "--length": `${round.length}s` }} />
          ))}
      </span>
      <span className="shrine-song__why" aria-live="polite">
        {why}
      </span>
    </span>
  );
}

const Headphones = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M4.8 14.6V12a7.2 7.2 0 0 1 14.4 0v2.6" />
    <path className="is-full" d="M4 15.4c0-1.3.8-2 2-2h1.2c.6 0 1 .4 1 1v4.2c0 .6-.4 1-1 1H6c-1.2 0-2-.7-2-2ZM20 15.4c0-1.3-.8-2-2-2h-1.2c-.6 0-1 .4-1 1v4.2c0 .6.4 1 1 1H18c1.2 0 2-.7 2-2Z" />
  </svg>
);

/**
 * How much of it plays, and from where. The service's name leads to the song there, as each of them asks; the empty
 * `song-mark` before it is the place of its own mark (the builder puts the official ones in).
 */
function Foot({ way, song, more, onMore, onHow }) {
  const label = useRef("hear it all");
  if (more) label.current = more;
  const much = muchOf(way, song);
  const name = SERVICE_NAMES[way?.service] ?? null;
  return (
    <span className="shrine-song__foot">
      <span key={`${much}${name}`} className="shrine-song__from">
        {much}
        {name && (
          <>
            {way.by === "open" ? " " : " · "}
            <i className="song-mark" data-service={way.service} aria-hidden="true" />
            <a href={way.url} target="_blank" rel="noreferrer" aria-label={`${song.title ?? "the song"} on ${name}`}>
              {name}
            </a>
          </>
        )}
      </span>
      <button type="button" className="shrine-song__more" data-shown={Boolean(more) || undefined} inert={!more} onClick={onMore}>
        {label.current}
      </button>
      {onHow && (
        <button type="button" className="shrine-song__how" onClick={onHow} aria-label="how you listen">
          <Headphones />
        </button>
      )}
    </span>
  );
}

/** The button: play, pause, or the arrow that opens it in its own app; a ring around it while the sound is on its way. */
function Play({ way, playing, phase, title, onToggle }) {
  const opens = way?.by === "open" && !playing && phase !== "loading";
  const stops = playing || phase === "loading";
  const signs = (
    <>
      <svg viewBox="0 0 24 24" data-shown={(!stops && !opens) || undefined} aria-hidden="true" focusable="false">
        <path d="M9 6.6v10.8l8.4-5.4Z" />
      </svg>
      <svg viewBox="0 0 24 24" data-shown={stops || undefined} aria-hidden="true" focusable="false">
        <path d="M8.6 7v10M15.4 7v10" />
      </svg>
      <svg className="is-line" viewBox="0 0 24 24" data-shown={opens || undefined} aria-hidden="true" focusable="false">
        <path d="M8 16 16.2 7.8M9.4 7.4h7.2v7.2" />
      </svg>
      <span className="shrine-song__ring" data-shown={phase === "loading" || undefined} aria-hidden="true">
        <i />
      </span>
    </>
  );
  const song = title ?? "the song";
  if (opens)
    return (
      <a className="shrine-song__play" href={way.url} target="_blank" rel="noreferrer" onClick={() => haptic("light")} aria-label={`Open ${song} in ${SERVICE_NAMES[way.service] ?? "its app"}`}>
        {signs}
      </a>
    );
  return (
    <button type="button" className="shrine-song__play" onClick={onToggle} aria-label={stops ? `Pause ${song}` : `Play ${song}`}>
      {signs}
    </button>
  );
}

const NOTHING = Object.freeze({ kind: null, playing: false, muted: false, trouble: null, round: null });

/**
 * The song card belongs to the page (request 445 B2, lists/144 note 5): the song's artwork as the label
 * of a turning record, a brass arm laid on it while it plays, and a bead that travels along a line through the
 * chosen part (`round`, from useShrineSong) or through all of it (`mark`). When YouTube plays, a little drive-in
 * comes out from under it (Cinema.jsx). `front`: this shrine is the one in front. `says`: another first line than
 * "a song for {name}" (the chat's). `place`: whose card this is, for the player.
 */
export function SongCard({ songs, name, designer, player, front = true, says = null, place = "shrine" }) {
  const root = useRef(null);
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
  const now = player ?? NOTHING;
  const phase = now.phase ?? "part";
  const ways = now.ways ?? waysOf(song);
  const way = now.way ?? ways[0] ?? null;
  const playing = Boolean(now.playing && !now.muted);
  const whole = phase !== "part";
  const lined = whole || way?.by !== "open" || now.kind === "loop";
  const why = playing || (now.muted && !whole) ? null : phase === "tap" ? "tap the picture to start it" : phase === "loading" ? (way?.by === "spotify" ? "hopping over to Spotify" : null) : (WHY[now.trouble] ?? null);
  const part = song.clip ? `${clock(song.clip.start)}–${clock(song.clip.start + song.clip.length)}` : null;
  const other = ways.find((one) => one.by !== "youtube" && one.by !== "open");
  return (
    <section ref={root} className="shrine-song" id={front && place === "shrine" ? "shrine-song" : undefined} aria-label={says ?? `A song for ${name}`} data-playing={playing || undefined} data-phase={whole ? phase : undefined}>
      <div className="shrine-song__card">
        <span className="shrine-song__record" aria-hidden="true" onClick={(event) => wicky(event.currentTarget)}>
          <Record />
          <span className="shrine-song__label">{song.cover ? <SongArtwork song={song} eager /> : <Label />}</span>
          <Arm />
        </span>
        <span className="shrine-song__words">
          <span className="shrine-song__for">
            {says ?? (playing ? `playing for ${name}` : `a song for ${name}`)}
            <EqBars playing={playing} />
          </span>
          <strong>{song.title ?? "a song"}</strong>
          {song.artist && <small>{song.artist}</small>}
          {lined && <Line part={part} round={playing && !whole ? now.round : null} mark={whole ? now.mark : null} phase={phase} why={why} />}
        </span>
        <Play way={way} playing={playing} phase={phase} title={song.title} onToggle={() => {
          haptic("light");
          if (!playing && phase !== "loading") sings(root.current.querySelector(".shrine-song__record"));
          now.toggle?.(root.current);
        }} />
        <Foot way={way} song={song} more={now.more ?? null} onMore={() => (haptic("light"), now.all?.(root.current))} onHow={now.how} />
      </div>
      <Cinema show={Boolean(now.film)} place={place} state={now.film ? { phase, why: now.trouble, way: now.film } : null} root={root} onFold={() => (haptic("light"), now.fold?.())} other={other ? `hear ${muchOf(other, song)}` : null} onOther={() => (haptic("light"), now.other?.(other, root.current))} />
    </section>
  );
}
