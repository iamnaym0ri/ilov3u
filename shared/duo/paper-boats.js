// paper boats: a head-to-head sea battle on a little pond. Both fold
// their boats and set them on the water at the same time (drag, turn, shuffle, "ready"); then they
// take turns throwing one pebble at the other's pond. A pebble goes splash (nothing there), hits a
// boat, or sinks it (all its squares hit; the sunk boat is shown to the thrower). Sink every boat to
// win. Classic pen-and-paper rules, written for this app; pond, boats and words are our own.
//
// Secrets: each player's boats live in `state.private[seat].boats`; the other one only ever sees the
// boats they've sunk (`state.sunk`), until the match is over and both fleets are shown.
import { illegal, isSeat, other, randomInt } from "./kit.js";

/**
 * Pond sizes (a lobby option). "big" is the design's 8×8 with boats of 4, 3, 3, 2, 2: a careful
 * thrower needs about 40 pebbles to clear it. "little" (6×6; 3, 3, 2) takes about 20, for a quick
 * match across time zones.
 */
export const PONDS = {
  big: { size: 8, fleet: [4, 3, 3, 2, 2] },
  little: { size: 6, fleet: [3, 3, 2] },
};
export const DEFAULT_POND = "big";

/** The squares a boat covers (row-major indexes), or null if it runs off the pond. */
export function boatCells(boat, len, size) {
  const at = boat?.at;
  if (!Number.isInteger(at) || at < 0 || at >= size * size) return null;
  const row = Math.floor(at / size);
  const col = at % size;
  if (boat.dir === "v" ? row + len > size : col + len > size) return null;
  return Array.from({ length: len }, (_, i) => (boat.dir === "v" ? at + i * size : at + i));
}

/** Why this fleet can't go on the pond ("" when it can). Boats may touch, never overlap. */
export function fleetProblem(boats, fleet, size) {
  if (!Array.isArray(boats) || boats.length !== fleet.length) return "place all your boats ♡";
  const taken = new Set();
  for (let i = 0; i < fleet.length; i += 1) {
    const boat = boats[i];
    if (!boat || typeof boat !== "object" || (boat.dir !== "h" && boat.dir !== "v")) return "a boat got lost, shuffle?";
    const cells = boatCells(boat, fleet[i], size);
    if (!cells) return "a boat is off the pond";
    for (const cell of cells) {
      if (taken.has(cell)) return "boats can’t sit on each other";
      taken.add(cell);
    }
  }
  return "";
}

/** Just `{ at, dir }` for each boat, in fleet order (whatever else a phone sent is dropped). */
const tidy = (boats) => boats.map((boat) => ({ at: boat.at, dir: boat.dir }));

/**
 * A random fleet. With `apart`, no two boats touch (not even corner to corner), which looks tidy and
 * is fairer to find; it falls back to touching only if the pond is too crowded.
 */
export function randomFleet(rng, fleet, size, { apart = true } = {}) {
  for (let attempt = 0; attempt < 400; attempt += 1) {
    const spaced = apart && attempt < 300;
    const blocked = new Set();
    const boats = [];
    let ok = true;
    // Longest first: they're the hardest to fit.
    const order = fleet.map((len, i) => [len, i]).sort((a, b) => b[0] - a[0]);
    for (const [len, i] of order) {
      let placed = false;
      for (let tries = 0; tries < 60 && !placed; tries += 1) {
        const dir = rng() < 0.5 ? "h" : "v";
        const boat = { at: randomInt(rng, size * size), dir };
        const cells = boatCells(boat, len, size);
        if (!cells || cells.some((cell) => blocked.has(cell))) continue;
        boats[i] = boat;
        for (const cell of cells) {
          blocked.add(cell);
          if (!spaced) continue;
          const row = Math.floor(cell / size);
          const col = cell % size;
          for (let dr = -1; dr <= 1; dr += 1)
            for (let dc = -1; dc <= 1; dc += 1) {
              const r = row + dr;
              const c = col + dc;
              if (r >= 0 && r < size && c >= 0 && c < size) blocked.add(r * size + c);
            }
        }
        placed = true;
      }
      if (!placed) {
        ok = false;
        break;
      }
    }
    if (ok) return boats;
  }
  throw new Error("paper boats: couldn’t fit the fleet");
}

/** Which of `boats` sits on `at` (its index), or -1. */
export function boatAt(boats, fleet, size, at) {
  for (let i = 0; i < boats.length; i += 1) if (boatCells(boats[i], fleet[i], size)?.includes(at)) return i;
  return -1;
}

const pondOf = (options) => (Object.hasOwn(PONDS, options?.pond) ? options.pond : DEFAULT_POND);

export default {
  id: "paper-boats",
  kind: "versus",
  title: "paper boats",

  setup({ first, rng, options }) {
    const pond = pondOf(options);
    const { size, fleet } = PONDS[pond];
    return {
      pond,
      size,
      fleet,
      phase: "place",
      first,
      turn: null,
      ready: { a: false, b: false },
      // Pebbles each one has thrown at the other's pond: { at, hit, sunk? (the boat's index) }.
      shots: { a: [], b: [] },
      // Boats that went under, by whose boat it was: { i, at, dir, len }.
      sunk: { a: [], b: [] },
      last: null,
      // A tidy fleet to start from, so "ready" right away is fine too.
      private: { a: { boats: randomFleet(rng, fleet, size) }, b: { boats: randomFleet(rng, fleet, size) } },
    };
  },

  turn(state) {
    if (state.phase === "place") return ["a", "b"].filter((seat) => !state.ready[seat]);
    return state.turn;
  },

  move(state, { seat, move }) {
    if (!isSeat(seat)) illegal("who’s that?");
    const type = move?.type;
    if (type === "ready") {
      if (state.phase !== "place") illegal("the pebbles are already flying ♡");
      if (state.ready[seat]) illegal("your boats are on the water ♡");
      const problem = fleetProblem(move.boats, state.fleet, state.size);
      if (problem) illegal(problem);
      const ready = { ...state.ready, [seat]: true };
      const both = ready.a && ready.b;
      return {
        state: {
          ...state,
          ready,
          phase: both ? "shoot" : "place",
          turn: both ? state.first : null,
          private: { ...state.private, [seat]: { boats: tidy(move.boats) } },
          last: { by: seat, what: "ready" },
        },
      };
    }
    if (type === "shoot") {
      if (state.phase !== "shoot") illegal("set your boats on the water first ♡");
      if (state.turn !== seat) illegal("it’s their turn ♡");
      const at = move.at;
      if (!Number.isInteger(at) || at < 0 || at >= state.size * state.size) illegal("aim at their pond ♡");
      if (state.shots[seat].some((shot) => shot.at === at)) illegal("a pebble already landed there");
      const target = other(seat);
      const boats = state.private[target].boats;
      const i = boatAt(boats, state.fleet, state.size, at);
      const hits = new Set([...state.shots[seat].filter((shot) => shot.hit).map((shot) => shot.at), at]);
      const sank = i >= 0 && boatCells(boats[i], state.fleet[i], state.size).every((cell) => hits.has(cell));
      const shot = i < 0 ? { at, hit: false } : sank ? { at, hit: true, sunk: i } : { at, hit: true };
      const shots = { ...state.shots, [seat]: [...state.shots[seat], shot] };
      const sunk = sank ? { ...state.sunk, [target]: [...state.sunk[target], { i, ...boats[i], len: state.fleet[i] }] } : state.sunk;
      const won = sunk[target].length === state.fleet.length;
      const next = { ...state, shots, sunk, turn: won ? null : target, last: { by: seat, what: "shoot", at, hit: shot.hit, sunk: sank ? i : null, n: shots[seat].length } };
      return won ? { state: next, done: { winner: seat, shots: shots[seat].length } } : { state: next };
    }
    illegal("that move isn’t part of paper boats");
  },

  /** Your own boats, every pebble, and the boats that sank; both fleets once it's over. */
  view(state, seat, { done } = {}) {
    const { private: fleets, ...rest } = state;
    return { ...rest, mine: fleets?.[seat] ?? null, ...(done ? { fleets } : {}) };
  },

  /** The words on the other phone's notification; null when this move needn't buzz them. */
  notify({ state, by, to, names, what }) {
    const who = names?.[by] ?? "they";
    if (what === "start") return { title: `${who} wants to play paper boats ♡`, body: "fold your boats and set them on the pond" };
    if (what === "done") return { title: "paper boats", body: `${who} found your last boat ♡ rematch?` };
    const last = state.last;
    if (!last || last.by !== by) return null;
    if (last.what === "ready") {
      // Still folding theirs: a gentle "your turn to fold". Both ready: only the first thrower hears.
      if (state.phase === "place") return { title: "paper boats ♡", body: `${who}’s boats are on the water ♡ fold yours?` };
      return state.first === to ? { title: "paper boats ♡", body: `${who}’s boats are on the water. you throw first ♡` } : null;
    }
    if (last.sunk != null) return { title: "paper boats ♡", body: `${who} sank one of your boats! your turn ♡` };
    if (last.hit) return { title: "paper boats ♡", body: `${who} hit your boat! your turn ♡` };
    return { title: "paper boats ♡", body: `${who}’s pebble went splash. your turn ♡` };
  },
};
