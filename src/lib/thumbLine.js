// The thumb kiss on this phone, without React or the network (src/lib/thumb.js hands those in; scripts/test-thumbs.mjs
// runs two of these against the server's part, with slow lines and wrong clocks). It says "down" and "up" to the server
// one after another, so they can't overtake each other; it hears the other thumb; and it works out when both touch, by the
// server's clock, and beats with it: both phones the same beat at the same moment.
import { ALONE_MS, BEAT_MS, CLOSE_MS, HEARD_MS, KISS_MS, LEAST_MS, LINGER_MS, SAY_AGAIN_MS, atHere, heard, nextBeat, noClock, phaseOf } from "../../shared/thumbs.js";

const TRY_AGAIN_MS = 1200;
/** A word that takes longer than this is given up and said again. */
const PATIENCE_MS = 6000;
/** Heard of a kiss this long after this thumb was lifted: still this phone's (its line is slow). */
const MINE_FOR_MS = LINGER_MS + 5000;
const NOBODY = Object.freeze({ down: false, heardAt: -Infinity, liftedAt: -Infinity, now: -Infinity });

/**
 * `post(down, { signal })` tells the server and resolves its answer; `clock()` this phone's own time in ms, never
 * jumping; `beat(n)` is called on every heartbeat, `n` 0 as they touch. Returns the line: `get()` what's true now,
 * `watch(fn)`, `down()`, `up()`, `hear(name, data)` for the live channel's words, `reset()`.
 */
export function makeThumbLine({ post, clock, beat = () => {}, timers = globalThis }) {
  const watching = new Set();
  let serverClock = noClock();
  let holding = false; // a thumb is on this phone
  let wants = false; // what the server should know
  let told = false; // what it does know
  let busy = false;
  let saidAt = -Infinity;
  let downAt = -Infinity;
  let liftedAt = -Infinity;
  let rested = false; // held to the end: it takes a new press
  let theirs = NOBODY;
  let kiss = null; // { at: by the server's clock, here: by this phone's }
  let named = null; // the last moment the server named, and when that was heard: { at, heardAt }
  let ended = false; // a kiss was, and nothing new began since
  let closeFrom = -Infinity; // one was missed by a moment; said from here on
  let trouble = false;
  let next = 0; // the one timer for what changes by itself
  let beating = 0;
  let again = 0;
  let shown = { phase: "idle", holding: false, theirs: false, touchAt: null, close: false, trouble: false, rested: false };

  const theirsDown = (now = clock()) => theirs.down && now - theirs.heardAt < HEARD_MS;
  const both = (now) => wants && theirsDown(now);

  function show() {
    const now = clock();
    timers.clearTimeout(next);
    const phase = kiss ? phaseOf({ at: kiss.here, now, both: both(now) }) : "idle";
    if (phase === "after") {
      const long = now >= kiss.here + KISS_MS;
      kiss = null;
      ended = true;
      timers.clearTimeout(beating);
      if (long && holding) rest();
    }
    if (!kiss && holding && !rested && now - downAt >= ALONE_MS) rest();
    const close = !kiss && now >= closeFrom && now - closeFrom < CLOSE_MS;
    const news = { phase: kiss ? phase : ended ? "after" : "idle", holding: holding && !rested, theirs: theirsDown(now), touchAt: kiss ? kiss.here : null, close, trouble, rested };
    // What changes next, by itself.
    const soon = [];
    if (kiss) soon.push(now < kiss.here ? kiss.here : both(now) ? kiss.here + KISS_MS : kiss.here + LEAST_MS);
    if (theirs.down) soon.push(theirs.heardAt + HEARD_MS);
    if (closeFrom > -Infinity) soon.push(closeFrom, closeFrom + CLOSE_MS);
    if (holding && !rested && !kiss) soon.push(downAt + ALONE_MS);
    const at = Math.min(...soon.filter((t) => t > now));
    if (Number.isFinite(at)) next = timers.setTimeout(show, at - now + 1);
    if (Object.keys(news).every((key) => news[key] === shown[key])) return;
    shown = Object.freeze(news);
    watching.forEach((fn) => fn());
  }

  // ---------- the beat ----------
  function beatOn(late) {
    timers.clearTimeout(beating);
    if (!kiss) return;
    const now = clock();
    const { beat: n, at } = nextBeat(kiss.here, now, late);
    const mine = kiss;
    beating = timers.setTimeout(() => {
      if (kiss !== mine || phaseOf({ at: kiss.here, now: Math.max(clock(), kiss.here), both: both(clock()) }) !== "kiss") return show();
      beat(n);
      // Never the same one twice: from the middle of this beat on.
      beating = timers.setTimeout(() => beatOn(0), Math.max(0, at + BEAT_MS / 2 - clock()));
    }, Math.max(0, at - now));
  }

  function touch(at) {
    const now = clock();
    // For whoever has (or just had) a thumb on this phone: another one of theirs stays quiet.
    if (!wants && now - liftedAt > MINE_FOR_MS) return;
    named = { at, heardAt: now };
    if (kiss?.at === at) return;
    const here = atHere(serverClock, at);
    // One that's over (its word came late), or one that parted: nothing starts from it.
    if (now >= here + KISS_MS - BEAT_MS || (now >= here + LEAST_MS && !both(now))) return;
    kiss = { at, here };
    ended = false;
    closeFrom = -Infinity;
    show();
    beatOn(90);
  }

  /** Every word says a little more about the server's clock: while they're still on their way, the moment is put right. */
  function learn(word) {
    serverClock = heard(serverClock, word);
    if (!kiss || clock() > kiss.here - 150) return;
    const here = atHere(serverClock, kiss.at);
    if (Math.abs(here - kiss.here) < 20) return;
    kiss = { ...kiss, here };
    beatOn(90);
  }

  // ---------- telling the server ----------
  function tell(anyway = false) {
    timers.clearTimeout(again);
    if (busy || (!anyway && told === wants)) return;
    busy = true;
    const down = wants;
    const sent = clock();
    saidAt = sent;
    const giving = new AbortController();
    const patience = timers.setTimeout(() => giving.abort(), PATIENCE_MS);
    Promise.resolve()
      .then(() => post(down, { signal: giving.signal }))
      .then(
        (answer) => {
          const got = clock();
          told = down;
          learn({ now: answer?.now, sent, got });
          trouble = answer?.sent === false;
          if (typeof answer?.theirs === "boolean" && answer.now > theirs.now) hearTheirs(answer.theirs, answer.now);
          if (Number.isFinite(answer?.at)) touch(answer.at);
          return 0;
        },
        (error) => {
          // Said too often: a moment's rest, nothing is wrong. A lift that got lost runs out by itself on the server.
          const hurried = error?.status === 429;
          if (!hurried) trouble = true;
          if (!down && !hurried) told = false;
          return TRY_AGAIN_MS;
        },
      )
      .then((wait) => {
        timers.clearTimeout(patience);
        busy = false;
        show();
        if (told !== wants) {
          if (wait) again = timers.setTimeout(() => tell(), wait);
          else tell();
        } else if (wants) again = timers.setTimeout(() => tell(true), Math.max(0, saidAt + SAY_AGAIN_MS - clock()));
      });
  }

  function hearTheirs(down, now) {
    const here = clock();
    const were = theirsDown(here);
    theirs = { down, heardAt: here, liftedAt: down ? theirs.liftedAt : were ? here : theirs.liftedAt, now };
    // Theirs came as this one had just gone, a little too long ago to count.
    if (down && !were && !wants && !kiss && here - liftedAt < CLOSE_MS) closeFrom = here + LINGER_MS / 3;
    // (The moment's own word was here before this one: the two may change places on their way.)
    if (down && !kiss && named && here - named.heardAt < LINGER_MS) touch(named.at);
  }

  function rest() {
    rested = true;
    wants = false;
    liftedAt = clock();
    tell();
  }

  return {
    get: () => shown,
    watch(fn) {
      watching.add(fn);
      return () => watching.delete(fn);
    },
    down() {
      if (holding) return;
      const now = clock();
      holding = true;
      rested = false;
      downAt = now;
      wants = true;
      // Theirs had just gone: that was close, unless the server still counts it.
      if (!theirsDown(now) && !kiss && now - theirs.liftedAt < CLOSE_MS) closeFrom = now + LINGER_MS / 3;
      if (!kiss) ended = false;
      tell();
      show();
    },
    up() {
      if (!holding) return;
      holding = false;
      if (wants) {
        wants = false;
        liftedAt = clock();
        tell();
      }
      show();
    },
    /** What the space's channel says: `thumb` (only the partner's; `partner` is their id) and `thumbs`. */
    hear(name, data, partner) {
      if (name === "thumbs") {
        learn({ now: data?.now, got: clock() });
        if (Number.isFinite(data?.at)) touch(data.at);
      } else if (name === "thumb") {
        learn({ now: data?.now, got: clock() });
        if (!partner || data?.from !== partner || !(data.now > theirs.now)) return;
        hearTheirs(data.down === true, data.now);
      } else return;
      show();
    },
    /** The place opens or closes: what was, is over (a kiss on its way still comes). */
    clear() {
      closeFrom = -Infinity;
      ended = trouble = false;
      show();
    },
    /** Signed out, or another person: nothing is left. */
    reset() {
      for (const timer of [next, beating, again]) timers.clearTimeout(timer);
      holding = wants = told = rested = trouble = ended = false;
      named = null;
      theirs = NOBODY;
      kiss = null;
      serverClock = noClock();
      downAt = liftedAt = closeFrom = -Infinity;
      shown = Object.freeze({ phase: "idle", holding: false, theirs: false, touchAt: null, close: false, trouble: false, rested: false });
      watching.forEach((fn) => fn());
    },
  };
}
