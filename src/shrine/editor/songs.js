// The editor's songs (shrine v3): which can play here, what this person listened to while choosing, and one
// player for all of it, so two songs never sound at once.
import { playAloud, playPart, readSong } from "../../lib/shrineAudio.js";
import { pauseFull, playFull } from "../../lib/music.js";
import { endTurn, takeTurn } from "../../shared/music/turns.js";

const WHO = "editor"; // (its name among all that take turns to sound)

/** A song whose part can loop inside the app: Apple's. (Whole songs play in other ways: shared/music/ways.js.) */
export const songPlayable = (song) => Boolean(song && (song.preview || song.catalogId));

export const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

// ---------- what they listened to ----------
// In memory only: which songs someone looked at for their person is theirs, so it isn't written down.
const heard = new Map();
export function noteHeard(song) {
  if (!song?.url) return;
  heard.delete(song.url);
  heard.set(song.url, song);
  for (const old of [...heard.keys()].slice(0, -12)) heard.delete(old);
}
export const heardSongs = () => [...heard.values()].reverse();

// ---------- one player ----------
let now = null; // { key, stop, duck }
let turn = 0;
const listeners = new Set();
let state = { key: null, loading: false, round: null };
const say = (next) => {
  state = next;
  listeners.forEach((listener) => listener());
};
export const playerState = () => state;
export function onPlayer(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Quiet: whatever plays fades out (quickly when another begins at once). */
export function hush(over = 0.3) {
  turn += 1;
  now?.stop(over);
  now = null;
  endTurn(WHO);
  playAloud(listen, false);
  if (state.key) say({ key: null, loading: false, round: null });
}

/**
 * Plays a song's preview from `start` for `length` seconds. `key` names who asked (a row, the chooser).
 * `loop`: over and over. Resolves to whether it plays; false too when something else was asked for meanwhile.
 */
export async function listen(key, song, { start = 0, length = 30, loop = false } = {}) {
  hush(0.12);
  const mine = turn;
  // Asked for by a tap: heard with the switch on silent too.
  playAloud(listen, true);
  takeTurn(WHO, () => hush());
  say({ key, loading: true, round: null });
  try {
    const { buffer } = await readSong(song.preview);
    if (mine !== turn) return false;
    const part = playPart(buffer, {
      start,
      length,
      loop,
      fade: 0.15,
      onLoop: (p) => turn === mine && say({ key, loading: false, round: { ...p, at: Date.now() } }),
      onEnd: () => turn === mine && hush(),
    });
    now = part;
    return true;
  } catch (error) {
    if (mine === turn) hush();
    throw error;
  }
}

/** The same for a subscriber's whole song (MusicKit plays it, without fades). */
export async function listenWhole(key, song, { start = 0, length = 15 } = {}) {
  hush(0.12);
  const mine = turn;
  let again = 0;
  takeTurn(WHO, () => hush());
  say({ key, loading: true, round: null });
  now = { stop: () => (clearTimeout(again), pauseFull()), duck() {} };
  const once = async () => {
    const started = await playFull({ ...song, start });
    if (mine !== turn) return started && pauseFull(), false;
    if (!started) return hush(), false;
    say({ key, loading: false, round: { start, length, at: Date.now() } });
    again = setTimeout(once, length * 1000);
    return true;
  };
  return once();
}

/** Softer while a finger moves the part. */
export const duck = (on) => now?.duck(on);
