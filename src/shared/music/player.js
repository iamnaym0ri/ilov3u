// The whole song, wherever it plays from (round 4): Apple Music, Spotify, YouTube, or Apple's 30 seconds where a page
// has no part of its own to loop. One player for the app, one state, whatever plays: the card shows `phase` with its
// record, its arm and its line, and never has to know the service.
//
//   idle      nothing was asked for
//   loading   asked for, not heard yet
//   playing   it's heard
//   paused    by a tap here, in the service itself, or because it can't go on now (`why`)
//   tap       YouTube wants its own picture tapped first
//   over      it played to its end
//   no        it can't be played this way; `why` says it, and the next tap goes the next way
//
// `why`: "away" (YouTube left the screen), "interrupted" (a call), "closed" (the Spotify app was), "gone", "refused",
// "offline" (YouTube), "member", "not_installed", "not_premium", "cancelled", "failed".
//
// No React and no phone in here: the drivers bring the sound (drivers.js), the tests bring their own.
import { keyOf, wayKey } from "./ways.js";

export const QUIET = Object.freeze({ phase: "idle", place: null, from: null, song: null, key: null, by: null, way: null, why: null, mark: null });
const CROSSED_MS = 700;
/** What a tap can still bring back. */
const HELD = new Set(["paused", "tap"]);

/**
 * `waysFor(song, broken)`: the ways to hear it, best first (ways.js). `drivers[by](ask)`: begins, and returns
 * `{ pause(), resume(at), stop() }`; `ask`: `{ song, way, at, place, from, tell }`, and `tell({ is, at, length, why })` says what
 * happens: "loading", "playing", "paused", "time", "tap", "over", or "failed" (`next`: go on to the next way at once).
 * `turn`: { take(stop), end() }, one sound at a time (turns.js).
 */
export function makePlayer({ waysFor, drivers, turn, now = () => Date.now() }) {
  let state = QUIET;
  let run = null; // what the driver gave: { pause, resume, stop }
  let serial = 0; // anything older than this one is no longer listened to
  const broken = new Set();
  const listeners = new Set();
  const say = (next) => {
    state = Object.freeze({ ...state, ...next });
    listeners.forEach((listener) => listener());
  };

  /** Where it is by now, in seconds. */
  const place = () => {
    const { mark, phase } = state;
    if (!mark) return 0;
    return phase === "playing" ? mark.at + (now() - mark.since) / 1000 : mark.at;
  };
  /** A new mark only when the line would be seen to jump: the bead travels by itself in between. */
  const marked = (at, length, phase) => {
    const { mark } = state;
    const next = Number.isFinite(at) ? at : place();
    const long = Number.isFinite(length) && length > 0 ? length : (mark?.length ?? null);
    if (mark && phase === state.phase && long === mark.length && Math.abs(next - place()) < 1.2) return mark;
    return { at: next, length: long, since: now() };
  };

  function quiet() {
    serial += 1;
    const was = run;
    run = null;
    was?.stop();
  }
  /** Tries the ways of `song` from `list[i]` on. */
  function go(song, where, list, i) {
    quiet();
    const mine = serial;
    const way = list[i] ?? null;
    if (!way) {
      turn.end();
      return void say({ ...QUIET, phase: "no", place: where.place, song, key: keyOf(song), why: "failed" });
    }
    turn.take(() => api.pause());
    say({ phase: "loading", place: where.place, from: where.from ?? null, song, key: keyOf(song), by: way.by, way, why: null, mark: { at: way.from ?? 0, length: way.whole ? (song.duration ?? null) : null, since: now() } });
    const tell = (told) => {
      if (mine !== serial) return;
      const { is, at, length, why = null } = told;
      if (is === "failed") {
        // What this song will never do here isn't tried again; a lost connection may be back the next time.
        if (told.forGood) broken.add(wayKey(song, way.by));
        if (told.next && list[i + 1]) return go(song, where, list, i + 1);
        quiet();
        turn.end();
        return say({ phase: "no", why: why ?? "failed" });
      }
      if (is === "over") {
        quiet();
        turn.end();
        return say({ phase: "over", why: null });
      }
      if (is === "time") return state.phase === "playing" && say({ mark: marked(at, length, "playing") });
      // A pause that crossed with its start: the pause counts. (Later on it's YouTube's own play button, or the lock screen's.)
      if (is === "playing" && state.phase === "paused" && now() - (state.held ?? -Infinity) < CROSSED_MS) return run?.pause();
      if (!["loading", "playing", "paused", "tap"].includes(is)) return undefined;
      if (is === "playing") turn.take(() => api.pause());
      // (The service confirms a pause of ours: why it was stays.)
      return say({ phase: is, why: is === "paused" && state.phase === "paused" ? (why ?? state.why) : why, mark: marked(at, length, is) });
    };
    const made = drivers[way.by]({ song, way, at: where.at ?? way.from ?? 0, place: where.place, from: where.from ?? null, tell });
    if (mine === serial) run = made;
    else made?.stop();
  }

  const api = {
    state: () => state,
    watch: (listener) => (listeners.add(listener), () => listeners.delete(listener)),
    place,
    broken: () => broken,
    /** Whether `song` is the one in hand at `where`. */
    has: (song, where) => state.place === where && state.key === keyOf(song) && state.phase !== "idle",
    /**
     * Plays it, best way first. `place`: whose card asked ("shrine", "chat:<id>"); `from`: that card, for what comes
     * out of it; `by`: this way and no better one.
     */
    hear(song, { place: where, from = null, by = null }) {
      const list = waysFor(song, broken).filter((way) => way.by !== "open");
      go(song, { place: where, from }, list, Math.max(0, list.findIndex((way) => way.by === by)));
    },
    /** `why`: it isn't the listener who pauses it. */
    pause(why = null) {
      if (!["loading", "playing", "tap"].includes(state.phase)) return;
      const at = place();
      // Not heard yet: there's nothing to hold, so it's put away.
      if (state.phase === "loading" && !why) return api.stop();
      run?.pause();
      turn.end();
      say({ phase: "paused", why, held: now(), mark: state.mark ? { ...state.mark, at, since: now() } : null });
    },
    resume() {
      if (!HELD.has(state.phase) || !run) return;
      const at = place();
      turn.take(() => api.pause());
      say({ phase: "loading", why: null, held: null, mark: state.mark ? { ...state.mark, at, since: now() } : null });
      run.resume(at);
    },
    /** The button: a pause while it sounds (or is about to), else on from where it was, else from the start. */
    toggle(song, where) {
      if (api.has(song, where.place)) {
        if (state.phase === "playing" || state.phase === "loading") return api.pause();
        if (HELD.has(state.phase) && run) return api.resume();
      }
      return api.hear(song, where);
    },
    /** Put away: the record is a record again. */
    stop() {
      if (state.phase === "idle") return;
      quiet();
      turn.end();
      state = QUIET;
      listeners.forEach((listener) => listener());
    },
    /** `where` is no longer in front of anyone. */
    leave(where) {
      if (state.place === where) api.stop();
    },
  };
  return api;
}
