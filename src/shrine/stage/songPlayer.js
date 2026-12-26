// What the shrine's song does, and why it's quiet when it is (request 519). No React and no phone in here:
// useShrineSong.js gives it the real sound and draws its state; the tests give it their own.
//
// - A tap (play, unmute) always plays, whatever else is on, and aloud with the switch on silent too, until a
//   pause or the shrine closes. A song that starts by itself obeys the switch (request 522).
// - Only a song that starts by itself asks whether another app plays, and never about ourselves: turning
//   to the other shrine carries on, and our own sound is put to sleep before the question.
// - What stopped it from outside (a call, Siri, the lock) is over sooner or later: it's tried again until it
//   sounds, unless it was paused or muted.
// - `playing` is what is heard. `trouble` says why it isn't, when it should be:
//     "other"        another app plays; a tap plays over it
//     "interrupted"  the phone took the sound (a call, Siri); it comes back by itself
//     "load"         the song couldn't be fetched; a tap tries again
//     "touch"        the phone wants a touch first; any touch starts it

/** How long one song goes out while the next one comes in, as the page turns, in seconds. */
export const CROSS = 0.9;
/** Just after our own sound, or a call, the phone may still say "something plays": asked again, this often. */
const ASK_AGAIN_MS = 700;
const ASK_TIMES = 5;
/** How often an interrupted song tries to come back. */
const COME_BACK_MS = 2000;

const QUIET = Object.freeze({ playing: false, round: null, trouble: null });

/**
 * `sound`: { aloud(on), wake(), renew(), running(), sleep(), onState(fn), load(preview), play(buffer, clip, { onLoop }) }
 * `music`: { status(), play(song, start), pause(), state(), others() }
 */
export function makeSongPlayer({ sound, music, clip: placedIn, now = () => Date.now(), later = setTimeout, cancel = clearTimeout }) {
  let want = { song: null, enabled: false, shown: true, muted: false, held: false };
  let state = QUIET;
  let turn = 0; // the start under way or playing; anything older gives up
  let on = null; // { song, stop(over) }: what sounds
  let trying = null; // the song being started
  let timer = 0;
  const listeners = new Set();

  const say = (next) => {
    const all = { ...state, ...next };
    if (all.playing === state.playing && all.round === state.round && all.trouble === state.trouble) return;
    state = all;
    listeners.forEach((listener) => listener());
  };
  const wanted = () => Boolean(want.enabled && want.shown && want.song && !want.muted && !want.held);
  const keyOf = (song) => (song ? JSON.stringify([song.id, song.preview, song.catalogId, song.clip]) : null);

  function silence(over) {
    turn += 1;
    cancel(timer);
    trying = null;
    const was = on;
    on = null;
    was?.stop(over);
  }

  /** Whether another app plays. Ours sleeps first; one "yes" isn't believed, but the card says it at once. */
  async function others(mine) {
    for (let i = 1; ; i += 1) {
      await sound.sleep();
      if (!(await music.others())) return false;
      if (mine !== turn || i >= ASK_TIMES) return true;
      say({ playing: false, round: null, trouble: "other" });
      await new Promise((done) => later(done, ASK_AGAIN_MS));
      if (mine !== turn) return true;
    }
  }

  /** `ask`: it starts by itself, so another app's sound comes first. */
  async function start({ ask, tap = false }) {
    silence();
    const mine = turn;
    const { song } = want;
    trying = keyOf(song);
    const gone = () => mine !== turn;
    const clip = song.clip ?? { start: 0, length: 15 };
    if (ask) sound.aloud(false);
    if (ask && (await others(mine))) return gone() ? undefined : giveUp("other");
    if (gone()) return undefined;
    if (clip.whole && song.catalogId && (await music.status()).subscriber) {
      if (gone()) return undefined;
      if (await whole(song, clip, gone)) return undefined;
      if (gone()) return undefined;
    }
    const buffer = await sound.load(song.preview).catch(() => null);
    if (gone()) return undefined;
    if (!buffer) return giveUp("load");
    let runs = await sound.running();
    // A sound that an interruption broke for good: a tap makes a new one.
    if (!runs && tap && !gone()) runs = await sound.renew();
    if (gone()) return undefined;
    // onState, a touch or the next try starts it.
    if (!runs) return giveUp(state.trouble === "interrupted" ? "interrupted" : "touch", true);
    const part = sound.play(buffer, placedIn(clip, buffer.duration), { onLoop: (p) => !gone() && say({ round: { ...p, at: now() } }) });
    on = { song: trying, stop: (over) => part.stop(over) };
    trying = null;
    say({ playing: true, trouble: null });
    return undefined;
  }

  function giveUp(trouble, again = false) {
    trying = null;
    say({ playing: false, round: null, trouble });
    if (again) comeBack();
  }

  /** A subscriber's whole song from its part, again at the part's end (MusicKit has no fades of its own). */
  async function whole(song, clip, gone) {
    const once = async () => {
      const began = await music.play(song, clip.start);
      // Left while it was starting: nothing may go on playing behind it.
      if (gone()) return began && !on && music.pause(), true;
      if (!began) return false;
      on = { song: keyOf(song), whole: true, stop: () => music.pause() };
      trying = null;
      say({ playing: true, trouble: null, round: { start: clip.start, length: clip.length, at: now() } });
      const until = now() + clip.length * 1000;
      const look = async () => {
        const is = await music.state();
        if (gone()) return;
        if (is === "interrupted") return cut();
        // Paused from the Control Center or the lock screen: that's a pause, not a fault.
        if (is === "paused") return api.set({ held: true });
        if (now() >= until) {
          if (!(await once()) && !gone()) cut();
          return;
        }
        timer = later(look, Math.min(1000, Math.max(50, until - now())));
      };
      timer = later(look, 1000);
      return true;
    };
    return once();
  }

  /** The phone took the sound away. */
  function cut() {
    silence(0);
    say({ playing: false, round: null, trouble: "interrupted" });
    comeBack();
  }
  function comeBack() {
    cancel(timer);
    timer = later(() => {
      if (wanted() && !on && !trying) start({ ask: false });
    }, COME_BACK_MS);
  }

  sound.onState((running) => {
    if (on && !on.whole && !running) cut();
    else if (running && !on && !trying && wanted() && (state.trouble === "interrupted" || state.trouble === "touch")) start({ ask: false });
  });

  /** Brings what sounds in line with what's wanted. */
  function follow({ tap = false } = {}) {
    if (!wanted()) {
      silence();
      sound.aloud(false);
      say(QUIET);
      return;
    }
    const key = keyOf(want.song);
    if (!tap && (on?.song === key || trying === key)) return;
    const turned = Boolean(on) && on.song !== key;
    if (turned) {
      silence(CROSS);
      say({ playing: false, round: null });
    }
    // Ours was sounding a moment ago (the page turned): nothing to ask.
    start({ ask: !tap && !turned, tap });
  }

  const api = {
    state: () => state,
    watch: (listener) => (listeners.add(listener), () => listeners.delete(listener)),
    held: () => want.held,
    /** What the page says: { song, enabled, shown, muted, held }, any of them. */
    set(next, how) {
      const before = want;
      want = { ...want, ...next };
      if (before.held !== want.held) listeners.forEach((listener) => listener());
      follow(how);
    },
    /** Unmute, by a tap: it plays, a pause from before is over. */
    unmute() {
      sound.aloud(true);
      sound.wake();
      api.set({ muted: false, held: false }, { tap: true });
    },
    /** The card's button: a pause when it's heard, else play, whatever is on. */
    toggle() {
      if (state.playing) return api.set({ held: true });
      // At once, inside the tap: later iOS may not count it as one.
      sound.aloud(true);
      sound.wake();
      return api.set({ held: false }, { tap: true });
    },
    /** Any touch: a song that waited for one starts. */
    touched() {
      if (state.trouble === "touch" && wanted()) {
        sound.wake();
        start({ ask: false, tap: true });
      }
    },
    /** The shrine is left. */
    end() {
      want = { ...want, enabled: false };
      silence();
      sound.aloud(false);
      say(QUIET);
    },
  };
  return api;
}
