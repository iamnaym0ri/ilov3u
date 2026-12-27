// What brings the sound to the one player (player.js): MusicKit, the Spotify app, YouTube's own player, and Apple's 30
// seconds. Each begins when it's asked to, says what happens, and can be paused, resumed and put away.
import { askForMusic, fullPlace, musicStatus, pauseFull, playFull, spotify, spotifyReady } from "../../lib/music.js";
import { isMuted, noteWhole, playAloud, setMuted } from "../../lib/shrineAudio.js";
import { listensNow, memberNow, noteMember } from "./listen.js";
import { makePlayer } from "./player.js";
import { endTurn, takeTurn } from "./turns.js";
import { NOT_HERE, openTube } from "./tube.js";
import { waysOf } from "./ways.js";

const LOOK_MS = 1000;
const WHO = "whole"; // (this player's name among those that take turns)

/** Apple Music, whole, for a member. The phone asks once whether ilov3u may; it's asked on the way to the sound. */
function apple({ song, way, at, tell }) {
  let gone = false;
  let timer = 0;
  let held = false;
  let began = 0; // our own count, for an app that can't say where it is
  let from = at;
  const look = async () => {
    const is = await fullPlace();
    if (gone) return;
    const by = is.at ?? from + (Date.now() - began) / 1000;
    const length = is.duration ?? song.duration ?? null;
    if (is.state === "interrupted") {
      if (!held) tell({ is: "paused", why: "interrupted", at: by });
      held = true;
    } else if (is.state === "paused") {
      // From the Control Center or the lock screen: a pause like any other.
      if (!held) tell({ is: "paused", at: by });
      held = true;
    } else if (is.state === "stopped") return tell({ is: "over" });
    else if (is.state === "playing" || is.state === null) {
      if (held) {
        held = false;
        began = Date.now();
        from = by;
        noteWhole(true);
        tell({ is: "playing", at: by, length });
      } else tell({ is: "time", at: by, length });
    }
    timer = setTimeout(look, LOOK_MS);
  };
  const begin = async (start) => {
    if (!(await playFull({ ...song, catalogId: way.id, start }))) return false;
    if (gone) return pauseFull(), true;
    held = false;
    began = Date.now();
    from = start;
    tell({ is: "playing", at: start, length: song.duration ?? null });
    clearTimeout(timer);
    timer = setTimeout(look, LOOK_MS);
    return true;
  };
  (async () => {
    let status = await musicStatus();
    if (status.available && !status.authorized) status = { available: true, ...(await askForMusic().catch(() => status)) };
    if (gone) return;
    noteMember(status);
    // No membership after all: the next way at once, and the card says which one that is.
    if (!status.subscriber) return tell({ is: "failed", why: "member", next: true });
    if (!(await begin(at)) && !gone) tell({ is: "failed", why: "offline", next: true });
  })();
  return {
    pause() {
      held = true;
      pauseFull();
    },
    resume: async (start) => {
      if (!(await begin(start)) && !gone) tell({ is: "failed", why: "offline" });
    },
    stop() {
      gone = true;
      clearTimeout(timer);
      pauseFull();
    },
  };
}

/** The Spotify app. The first time it comes to the front for a moment, and hands back. */
function inSpotify({ way, at, tell }) {
  let gone = false;
  const off = spotify.on(({ state, at: by, duration }) => {
    if (gone) return;
    if (state === "gone") tell({ is: "paused", why: "closed", at: by });
    else tell({ is: state === "ended" ? "over" : state, at: by, length: duration });
  });
  const begin = async (start) => {
    let is = await spotify.state();
    if (gone) return;
    // (Neither of these changes while the app runs: the next tap goes the next way.)
    if (is.installed === false) return tell({ is: "failed", why: "not_installed", forGood: true });
    if (!is.connected) is = await spotify.connect();
    if (gone) return;
    if (is.error || is.premium === false) return tell({ is: "failed", why: is.error ?? "not_premium", forGood: !is.error || is.error.startsWith("not_") });
    const began = await spotify.play({ uri: way.id, at: start });
    if (gone) return void spotify.pause();
    if (began.error || !began.playing) return tell({ is: "failed", why: began.error ?? "failed" });
    noteWhole(true);
    tell({ is: "playing", at: start, length: began.duration ?? null });
  };
  begin(at);
  return {
    pause() {
      noteWhole(false);
      spotify.pause();
    },
    async resume(start) {
      const is = await spotify.state();
      if (gone) return;
      if (!is.connected) return begin(start);
      const back = await spotify.resume();
      if (gone) return;
      if (back.error) return begin(start);
      noteWhole(true);
      tell({ is: "playing", at: start });
    },
    stop() {
      gone = true;
      off();
      noteWhole(false);
      spotify.pause();
    },
  };
}

/** Apple's 30 seconds, once through, where a card has no loop of its own (the chat). */
function part({ song, tell }) {
  const audio = new Audio(song.preview);
  playAloud(part, true);
  let gone = false;
  const at = () => ({ at: audio.currentTime, length: Number.isFinite(audio.duration) ? audio.duration : 30 });
  audio.addEventListener("playing", () => !gone && tell({ is: "playing", ...at() }));
  audio.addEventListener("pause", () => !gone && !audio.ended && tell({ is: "paused", ...at() }));
  audio.addEventListener("ended", () => !gone && tell({ is: "over" }));
  audio.addEventListener("error", () => !gone && tell({ is: "failed", why: "offline" }));
  const begin = () => audio.play().catch(() => !gone && tell({ is: "failed", why: "offline" }));
  begin();
  return {
    pause: () => audio.pause(),
    resume() {
      playAloud(part, true);
      begin();
    },
    stop() {
      gone = true;
      audio.pause();
      audio.removeAttribute("src");
      playAloud(part, false);
    },
  };
}

// ---------- YouTube ----------
const WAIT_MS = 12_000; // no word from its page by then: there's no connection
const TAP_MS = 3200; // told to play and nothing moves: it wants its own picture tapped
const SLOW_MS = 9000; // ... unless it says that it's fetching
let wanted = null; // the video asked for: the little cinema takes it up (Cinema.jsx)
const cinemas = new Set();

/** The film the cinema at `place` should show, or null: `{ mount(host), opened(), away() }`. */
export const filmNow = () => wanted;
export function onFilm(listener) {
  cinemas.add(listener);
  return () => cinemas.delete(listener);
}
const newFilm = (film) => {
  wanted = film;
  cinemas.forEach((listener) => listener());
};

/** The video waits until its screen stands (the cinema says so), then it plays: never a sound before its picture. */
function youtube({ way, at, place, from, tell }) {
  let tube = null;
  let ready = false;
  let open = false;
  let gone = false;
  let on = true; // it's meant to play
  let timer = 0;
  const later = (fn, ms) => {
    clearTimeout(timer);
    timer = setTimeout(() => !gone && fn(), ms);
  };
  const go = () => {
    if (!ready || !open || !on || gone) return;
    tube.play();
    later(() => tell({ is: "tap", at }), TAP_MS);
  };
  const heard = ({ is, at: by, length, code }) => {
    if (gone) return;
    if (is === "ready") {
      ready = true;
      clearTimeout(timer);
      return go();
    }
    if (is === "failed") return tell({ is: "failed", why: NOT_HERE[code] ?? "offline", forGood: Boolean(NOT_HERE[code]) });
    if (is === "playing") {
      clearTimeout(timer);
      noteWhole(true);
      // (Its own button counts as much as ours; but nothing plays that nobody can see.)
      if (!open) return tube.pause();
      on = true;
      playAloud(youtube, true);
      return tell({ is: "playing", at: by, length });
    }
    if (is === "paused") {
      noteWhole(false);
      return tell({ is: "paused", at: by, length });
    }
    if (is === "ended") return tell({ is: "over" });
    if (is === "loading") return on && later(() => tell({ is: "tap", at }), SLOW_MS);
    if (is === "time") return tell({ is: "time", at: by, length });
    return undefined;
  };
  const film = {
    place,
    from,
    id: way.id,
    mount(host) {
      if (gone || tube) return;
      tube = openTube(host, { id: way.id, from: at, onSay: heard });
      later(() => tell({ is: "failed", why: "offline" }), WAIT_MS);
    },
    opened() {
      open = true;
      tube?.show();
      go();
    },
    /** Out of sight for good (the tab changed): its frame goes, and with it every sound. */
    unmount() {
      open = false;
      ready = false;
      tube?.end();
      tube = null;
    },
  };
  // (After this driver has been handed over: the cinema answers at once when it's still up.)
  queueMicrotask(() => !gone && newFilm(film));
  return {
    pause() {
      on = false;
      clearTimeout(timer);
      noteWhole(false);
      tube?.pause();
    },
    resume() {
      on = true;
      if (ready && open) go();
    },
    stop() {
      gone = true;
      clearTimeout(timer);
      noteWhole(false);
      playAloud(youtube, false);
      film.unmount();
      if (wanted === film) newFilm(null);
    },
  };
}

/** Everything a song can be heard by, for this listener, now. */
export const waysNow = (song, broken = player.broken()) => waysOf(song, { listens: listensNow(), member: memberNow(), spotify: spotifyReady(), broken });

export const player = makePlayer({
  waysFor: (song, broken) => waysNow(song, broken),
  drivers: { apple, spotify: inSpotify, youtube, part },
  turn: { take: (stop) => takeTurn(WHO, stop), end: () => endTurn(WHO) },
});
// Play is a wish to hear it: the mute from before is over (as it always was on the shrine's card).
export function hearAloud() {
  if (isMuted()) setMuted(false);
}
