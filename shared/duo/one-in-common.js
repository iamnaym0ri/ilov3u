// one in common: a deck of 57 round cards where any two cards share
// exactly one picture (the points and lines of a projective plane of order 7, built below; 8
// pictures per card). Two ways to play, chosen in the lobby:
//
// - race (live, both here): each of you holds a card and there's one in the middle. Tap the picture
//   your card shares with the middle one: the first right tap the server sees takes the middle card,
//   which becomes your new card. A wrong tap freezes you for a second. 15 middle cards; most wins.
//   It starts once you're both in the game (either phone sends "go"); the server opens each card at
//   `goAt` (its own clock) and turns away taps before then, so a phone that heard about the card a
//   moment late isn't behind.
// - time trial (async): each of you plays the same 20 cards alone, whenever you like. The server
//   stamps the start and the last right tap; every mistake adds 2 s. The lower time wins.
//
// Original rules text and pictures (system emoji); the maths is the classic finite-geometry deck.
import { illegal, isGone, isHere, other, SEATS, randomInt, shuffled } from "./kit.js";

export const ORDER = 7;
export const PER_CARD = ORDER + 1; // 8
export const DECK_SIZE = ORDER * ORDER + ORDER + 1; // 57
export const RACE_CARDS = 15;
export const TRIAL_CARDS = 20;
export const FREEZE_MS = 1000;
export const PENALTY_MS = 2000;
export const COUNTDOWN_MS = 3000;
/** After a card is taken: the "who got it" moment, then the next card opens for both at once. */
export const NEXT_CARD_MS = 1600;
const MAX_TAPS = 40;

/** 57 cute pictures that draw well as iPhone emoji (all default-emoji code points, Unicode ≤ 12). */
export const SYMBOLS = [
  ["🐱", "cat"], ["🐶", "puppy"], ["🐰", "bunny"], ["🐻", "bear"], ["🐼", "panda"], ["🐨", "koala"],
  ["🐸", "frog"], ["🐥", "chick"], ["🐧", "penguin"], ["🦊", "fox"], ["🐷", "piggy"], ["🐹", "hamster"],
  ["🦄", "unicorn"], ["🐙", "octopus"], ["🐳", "whale"], ["🦋", "butterfly"], ["🐝", "bee"], ["🐞", "ladybug"],
  ["🐢", "turtle"], ["🦔", "hedgehog"], ["🌸", "blossom"], ["🌷", "tulip"], ["🌻", "sunflower"], ["🍀", "clover"],
  ["🌈", "rainbow"], ["🧸", "teddy"], ["🌙", "moon"], ["🌞", "sun"], ["⛄", "snowman"], ["🍄", "mushroom"],
  ["🍓", "strawberry"], ["🍒", "cherries"], ["🍑", "peach"], ["🍋", "lemon"], ["🍉", "watermelon"], ["🍇", "grapes"],
  ["🥑", "avocado"], ["🍩", "donut"], ["🍪", "cookie"], ["🧁", "cupcake"], ["🍦", "ice cream"], ["🍭", "lollipop"],
  ["🍡", "dango"], ["🍙", "rice ball"], ["🍯", "honey"], ["☕", "cocoa"], ["🎀", "ribbon"], ["🎈", "balloon"],
  ["🔔", "bell"], ["💎", "gem"], ["👑", "crown"], ["🔑", "key"], ["🍰", "cake"], ["💌", "love letter"],
  ["🎨", "paints"], ["🐚", "seashell"], ["🪐", "planet"],
].map(([emoji, name]) => ({ emoji, name }));

/**
 * The deck: 57 cards of 8 picture ids. Points of the plane are (x, y) in Z7×Z7 (ids 0–48), the
 * 7 slopes "at infinity" (49–55) and the vertical direction (56). Lines: y = mx + b plus its
 * slope point, x = c plus the vertical point, and the line at infinity. Two lines meet once.
 */
export const DECK = (() => {
  const n = ORDER;
  const cards = [];
  for (let m = 0; m < n; m += 1)
    for (let b = 0; b < n; b += 1) cards.push([...Array.from({ length: n }, (_, x) => x * n + ((m * x + b) % n)), n * n + m]);
  for (let c = 0; c < n; c += 1) cards.push([...Array.from({ length: n }, (_, y) => c * n + y), n * n + n]);
  cards.push(Array.from({ length: n + 1 }, (_, i) => n * n + i));
  return cards.map((card) => [...card].sort((a, b) => a - b));
})();

/** A small deterministic generator from a 32-bit seed (mulberry32), for things both sides derive. */
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Which emoji each plane point is in this match (a shuffle from the match's seed, so decks vary). */
function pictureMap(seed) {
  const rng = seeded(seed ^ 0x5eed);
  return shuffled(Array.from({ length: DECK_SIZE }, (_, i) => i), rng);
}
const maps = new Map();
function mapFor(seed) {
  if (!maps.has(seed)) {
    if (maps.size > 32) maps.clear();
    maps.set(seed, pictureMap(seed));
  }
  return maps.get(seed);
}

/** A card's eight picture ids in this match. */
export const cardSymbols = (seed, card) => DECK[card].map((point) => mapFor(seed)[point]);
/** The one picture two cards share (always exactly one). */
export function common(seed, a, b) {
  const mine = new Set(cardSymbols(seed, a));
  return cardSymbols(seed, b).find((symbol) => mine.has(symbol));
}
const showCard = (seed, card) => (card == null ? null : { id: card, symbols: cardSymbols(seed, card) });
const isSymbol = (value) => Number.isInteger(value) && value >= 0 && value < DECK_SIZE;
const both = (make) => ({ a: make("a"), b: make("b") });

// ---------- race ----------
//
// Fair on two phones a different distance from the server:
// - Each card opens at `goAt` (the server's clock); taps before it are turned away.
// - A tap says how long the card had been showing on that phone (`seen`). The server trusts it
//   within its own measure: never more than it measured, never more than CLAIM_SLACK_MS less.
// - The first right tap takes the card at once, but for GRACE_MS a better claim from the other
//   one (they saw it, and tapped, sooner) swaps the take. The last card "settles" after that window.
// - Live: taps count only while you're both here (`presence`, both heartbeats); a phone left alone
//   records a pause, and coming back deals a fresh middle card (from the 40 the race never uses),
//   so nobody gets to study the one that was up while the other was away.

/** How long after a take a quicker claim from the other phone can still swap it. */
export const GRACE_MS = 250;
/** A claim can be at most this much quicker than the server's own measure (the trip to it). */
export const CLAIM_SLACK_MS = 1000;
/** Taps count only while both heartbeats are this fresh (kit.js isHere; the phones pause at the same). */
export const AWAY_MS = 20_000;
/** Ending early: "gone" means not in this game at all, even before stepping away, for this long (kit.js isGone). */
export const GONE_MS = 30_000;
/** A time trial run started this long ago and not finished has been walked away from. */
export const STALE_RUN_MS = 10 * 60_000;

/** The reaction time to count: the phone's own `seen`, kept within the server's `measured`. */
export function claimFor(seen, measured) {
  const floor = Math.max(0, measured - CLAIM_SLACK_MS);
  if (!Number.isFinite(seen)) return measured;
  return Math.round(Math.min(measured, Math.max(floor, seen)));
}

function setupRace(rng, seed, starter) {
  const order = shuffled(Array.from({ length: DECK_SIZE }, (_, i) => i), rng);
  return {
    mode: "race",
    seed,
    cards: RACE_CARDS,
    phase: "waiting",
    starter: starter ?? null,
    hands: { a: order[0], b: order[1] },
    centre: order[2],
    round: 1,
    goAt: null,
    pausedAt: null,
    settleAt: null,
    taken: both(() => 0),
    frozen: both(() => 0),
    misses: both(() => 0),
    log: [],
    last: null,
    secret: { pile: order.slice(3, 2 + RACE_CARDS), spare: order.slice(2 + RACE_CARDS) },
  };
}

const raceResult = (state) => {
  const { a: takenA, b: takenB } = state.taken;
  return { winner: takenA === takenB ? "draw" : takenA > takenB ? "a" : "b", taken: state.taken, mode: "race" };
};

function moveRace(state, seat, move, now, presence) {
  // Live checks need the engine's presence (the rules' own tests may leave it out).
  const live = presence !== undefined;
  const away = (r) => live && !isHere(presence, r, now, AWAY_MS);
  const them = other(seat);
  const type = move?.type ?? "tap";

  if (type === "go") {
    // Sent by whichever phone first sees you both here; the other one's "go" is turned away.
    if (state.phase !== "waiting") illegal("already racing ♡");
    if (away(seat) || away(them)) illegal("wait for you both to be here ♡");
    return { state: { ...state, phase: "play", goAt: now + COUNTDOWN_MS, startedBy: seat } };
  }
  if (type === "pause") {
    // The one left alone says so; it only counts if the other one really has gone.
    if (state.phase !== "play") illegal("not racing ♡");
    if (!away(them)) illegal("they’re here ♡");
    return { state: { ...state, pausedAt: state.pausedAt ?? now } };
  }
  if (type === "resume") {
    if (state.phase !== "play" || state.pausedAt == null) illegal("nothing to pick up ♡");
    if (away(seat) || away(them)) illegal("wait for you both to be here ♡");
    // A fresh middle card (the one that was up may have been studied by either), after a 3 · 2 · 1.
    const [fresh, ...spare] = state.secret.spare ?? [];
    const centre = fresh ?? state.centre;
    return {
      state: {
        ...state,
        pausedAt: null,
        resumed: state.round,
        centre,
        goAt: now + COUNTDOWN_MS,
        frozen: both(() => 0),
        secret: { ...state.secret, spare: fresh == null ? state.secret.spare : [...spare, state.centre] },
      },
    };
  }
  if (type === "settle") {
    // The last card's grace window has passed: that's the race.
    if (state.phase !== "final") illegal("not yet ♡");
    if (now < state.settleAt) illegal("a moment ♡");
    return { state: { ...state, phase: "over", settleAt: null }, done: raceResult(state) };
  }
  if (type !== "tap") illegal("that move didn’t make sense");
  if (!Number.isInteger(move?.round)) illegal("that move didn’t make sense");
  const symbol = move?.symbol;
  if (!isSymbol(symbol)) illegal("tap a picture ♡");

  // A right tap on the card the other one has just taken: quicker on its own phone, it swaps.
  const last = state.last;
  if (last && move.round === last.round && last.by === them && now - last.at <= GRACE_MS) return claimBack(state, seat, move, now);
  if (state.phase === "final" || move.round !== state.round) illegal("too slow ♡");
  if (state.phase !== "play") illegal("wait for you both to be here ♡");
  if (state.pausedAt != null || away(them) || away(seat)) illegal("paused till you’re both here ♡");
  if (now < state.goAt) illegal("wait for it ♡");
  if (now < state.frozen[seat]) illegal("brr, frozen for a second ♡");
  const mine = cardSymbols(state.seed, state.hands[seat]);
  const middle = cardSymbols(state.seed, state.centre);
  if (!mine.includes(symbol) && !middle.includes(symbol)) illegal("tap a picture on the cards ♡");
  // Right for the card this phone briefly held before the other one claimed it back: not a slip.
  if (last?.swapped && last.by === them && cardSymbols(state.seed, last.card).includes(symbol) && middle.includes(symbol)) illegal("that card went to them ♡");
  if (!mine.includes(symbol) || !middle.includes(symbol)) {
    // A wrong tap: a one-second freeze, kept on the server's clock.
    return { state: { ...state, frozen: { ...state.frozen, [seat]: now + FREEZE_MS }, misses: { ...state.misses, [seat]: state.misses[seat] + 1 } } };
  }
  const measured = now - state.goAt;
  const entry = { round: state.round, by: seat, symbol, card: state.centre, ms: claimFor(move.seen, measured), measured, at: now, openedAt: state.goAt, prev: state.hands[seat] };
  const next = {
    ...state,
    taken: { ...state.taken, [seat]: state.taken[seat] + 1 },
    hands: { ...state.hands, [seat]: state.centre },
    log: [...state.log, entry],
    last: entry,
    frozen: both(() => 0),
  };
  // The last card: wait out the grace window before calling it.
  if (state.round >= state.cards) return { state: { ...next, phase: "final", goAt: null, settleAt: now + GRACE_MS } };
  const [centre, ...pile] = state.secret.pile;
  return { state: { ...next, round: state.round + 1, centre, goAt: now + NEXT_CARD_MS, secret: { pile } } };
}

/**
 * The other one took it moments ago; this tap, quicker on its own phone, takes it instead. Once per
 * card: a take that was claimed back is final (no claiming again with a smaller "seen").
 */
function claimBack(state, seat, move, now) {
  const last = state.last;
  if (last.swapped) illegal("too slow ♡");
  const hand = state.hands[seat];
  if (!(cardSymbols(state.seed, hand).includes(move.symbol) && cardSymbols(state.seed, last.card).includes(move.symbol))) illegal("too slow ♡");
  const measured = now - last.openedAt;
  const ms = claimFor(move.seen, measured);
  if (ms >= last.ms) illegal("too slow ♡");
  const entry = { round: last.round, by: seat, symbol: move.symbol, card: last.card, ms, measured, at: last.at, openedAt: last.openedAt, prev: hand, swapped: true };
  return {
    state: {
      ...state,
      taken: { ...state.taken, [last.by]: state.taken[last.by] - 1, [seat]: state.taken[seat] + 1 },
      hands: { ...state.hands, [last.by]: last.prev, [seat]: last.card },
      log: [...state.log.slice(0, -1), entry],
      last: entry,
    },
  };
}

function viewRace(state, seat, done) {
  const { secret, ...rest } = state;
  return {
    ...rest,
    hands: { a: showCard(state.seed, state.hands.a), b: showCard(state.seed, state.hands.b) },
    // The first middle card stays face down until the race is on.
    centre: state.phase === "play" ? showCard(state.seed, state.centre) : null,
    left: secret.pile.length + (state.phase === "play" || state.phase === "waiting" ? 1 : 0),
    done: Boolean(done),
  };
}

// ---------- time trial ----------
//
// Each tap says how long into the run it was on that phone (`at`, by the server's clock as the phone
// knows it). The run's time is the last right tap's `at`, kept within the server's own measure (no
// more than it measured, no more than CLAIM_SLACK_MS less), plus 2 s per slip.

const freshRun = () => ({ startsAt: null, step: 0, taps: 0, misses: 0, lastAt: 0, doneAt: null, time: null });

function setupTrial(rng, seed) {
  const order = shuffled(Array.from({ length: DECK_SIZE }, (_, i) => i), rng);
  return { mode: "trial", seed, cards: TRIAL_CARDS, runs: both(freshRun), secret: { run: order.slice(0, TRIAL_CARDS + 1) } };
}

/** A finished run's time: its counted length plus the slips. */
export const runTime = (run) => (run.doneAt == null ? null : run.ran + run.misses * PENALTY_MS);

function moveTrial(state, seat, move, now) {
  const run = state.runs[seat];
  if (move?.type === "begin") {
    if (run.startsAt != null) illegal("your run has already started ♡");
    return { state: { ...state, runs: { ...state.runs, [seat]: { ...run, startsAt: now + COUNTDOWN_MS } } } };
  }
  if (move?.type !== "taps") illegal("that move didn’t make sense");
  if (run.startsAt == null) illegal("start your run first ♡");
  if (run.doneAt != null) illegal("your run is finished ♡");
  const taps = move.taps;
  if (!Array.isArray(taps) || taps.length < 1 || taps.length > MAX_TAPS) illegal("those taps didn’t make sense");
  if (now < run.startsAt) illegal("wait for it ♡");
  const measured = now - run.startsAt;
  const next = { ...run };
  for (const tap of taps) {
    // Each tap carries its number (n) so a batch sent twice never counts twice.
    if (!Number.isInteger(tap?.n) || tap.n < next.taps) continue;
    if (tap.n > next.taps) illegal("some taps went missing, try again");
    if (tap.step !== next.step || !isSymbol(tap.symbol)) illegal("that card has gone by ♡");
    const mine = cardSymbols(state.seed, state.secret.run[next.step]);
    const middle = cardSymbols(state.seed, state.secret.run[next.step + 1]);
    // When it was, on that phone: never before the last tap, never later than the server saw it.
    const at = Math.max(next.lastAt, claimFor(tap.at, measured));
    next.taps += 1;
    next.lastAt = at;
    if (mine.includes(tap.symbol) && middle.includes(tap.symbol)) {
      next.step += 1;
      if (next.step >= state.cards) {
        next.doneAt = now;
        next.ran = at;
        next.time = runTime(next);
        break;
      }
    } else if (mine.includes(tap.symbol) || middle.includes(tap.symbol)) next.misses += 1;
    else illegal("tap a picture on the cards ♡");
  }
  const runs = { ...state.runs, [seat]: next };
  const result = { ...state, runs };
  const theirs = runs[other(seat)];
  if (next.doneAt != null && theirs.doneAt != null) {
    const times = both((r) => runs[r].time);
    const winner = times.a === times.b ? "draw" : times.a < times.b ? "a" : "b";
    return { state: result, done: { winner, times, misses: both((r) => runs[r].misses), mode: "trial" } };
  }
  return { state: result };
}

function viewTrial(state, seat, done) {
  const mine = state.runs[seat];
  const theirs = state.runs[other(seat)];
  const finished = mine.doneAt != null;
  const cards = (run) => run.map((card) => showCard(state.seed, card));
  return {
    mode: "trial",
    seed: state.seed,
    cards: state.cards,
    me: { ...mine, ...(mine.startsAt != null ? { run: cards(state.secret.run) } : {}) },
    // Their time stays hidden until you've finished yours (only how far along they are shows).
    them: {
      started: theirs.startsAt != null,
      // Only whether their run has gone stale (for "end it here"), never when it started: that would
      // let you work out their time. (Worked out when the view is read, on the server.)
      stale: theirs.startsAt != null && theirs.doneAt == null && Date.now() - theirs.startsAt > STALE_RUN_MS,
      finished: theirs.doneAt != null,
      step: theirs.step,
      ...(done || finished ? { time: theirs.time, misses: theirs.misses } : {}),
    },
    done: Boolean(done),
  };
}

// ---------- the rules ----------

export default {
  id: "one-in-common",
  kind: "versus",
  title: "one in common",
  concurrent: true,
  presence: true,
  setup({ rng, options, starter }) {
    const seed = randomInt(rng, 2 ** 31);
    return options?.mode === "trial" ? setupTrial(rng, seed) : setupRace(rng, seed, starter);
  },
  turn(state) {
    if (state.mode === "race") {
      if (state.phase === "over") return null;
      // Waiting: it's on the one who was invited to come in (the starter is already here).
      if (state.phase === "waiting") return state.starter ? other(state.starter) : "both";
      return "both";
    }
    // A time trial waits on each of you until you've played your run.
    return SEATS.filter((r) => state.runs[r].doneAt == null);
  },
  move(state, { seat, move, now, presence }) {
    return state.mode === "trial" ? moveTrial(state, seat, move, now) : moveRace(state, seat, move, now, presence);
  },
  view(state, seat, { done } = {}) {
    return state.mode === "trial" ? viewTrial(state, seat, done) : viewRace(state, seat, done);
  },
  // Ending early (the menu says which, card.endText):
  // - a race nobody really raced, or a trial the other hasn't started: it just goes away;
  // - the other one has gone (not in the game for GONE_MS, or a run started STALE_RUN_MS ago and
  //   never finished): a race is called where it stands (level: it doesn't count), a trial goes to
  //   whoever finished;
  // - otherwise (they're still here, playing): an ordinary give-up, the other one wins.
  // A race whose last card was already taken is simply finished.
  end(state, { seat, now = Date.now(), presence } = {}) {
    const them = other(seat);
    // Really gone: not in this game at all, even before a step away, for a while (a glance at
    // another app isn't gone).
    const gone = isGone(presence, them, now, GONE_MS);
    if (state.mode === "race") {
      if (state.phase === "final") return { ...raceResult(state), ended: undefined };
      if (state.phase !== "play") return { winner: null, ended: "abandoned" };
      if (!gone) return {};
      const { a: takenA, b: takenB } = state.taken;
      if (takenA === takenB) return { winner: null, ended: "abandoned" };
      return { winner: takenA > takenB ? "a" : "b", ended: "called", taken: state.taken, mode: "race" };
    }
    const mine = state.runs[seat];
    const theirs = state.runs[them];
    if (theirs.startsAt == null) return { winner: null, ended: "abandoned" };
    const walkedAway = gone || now - theirs.startsAt > STALE_RUN_MS;
    if (mine.doneAt != null && theirs.doneAt == null && walkedAway) return { winner: seat, ended: "unfinished", mode: "trial" };
    return {};
  },
  notify({ state, by, to, names, what, done }) {
    const name = names?.[by] ?? "they";
    if (what === "start")
      return state.mode === "trial"
        ? { title: "one in common ♡", body: `${name} sent you a time trial · play it whenever you like ♡` }
        : { title: "one in common ♡", body: `${name} wants to race you · come in ♡` };
    if (what === "done" && done) {
      if (done.mode === "trial") {
        const secs = (ms) => `${(ms / 1000).toFixed(1)} s`;
        const line = `you ${secs(done.times[to])} · ${name} ${secs(done.times[by])}`;
        return { title: done.winner === to ? "you were faster ✨" : done.winner === "draw" ? "a perfect tie ♡" : `${name} was faster this time ♡`, body: line };
      }
      const line = `${done.taken[to]}–${done.taken[by]}`;
      return { title: "one in common", body: done.winner === to ? `you won ${line} ✨ rematch?` : `${name} won ${done.taken[by]}–${done.taken[to]} ♡ rematch?` };
    }
    if (state.mode === "trial" && state.runs[by]?.doneAt != null && state.runs[to]?.doneAt == null)
      return { title: "one in common ♡", body: `${name} finished the run ♡ your turn, can you beat it?` };
    return null;
  },
};
