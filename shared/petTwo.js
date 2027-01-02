// One pet on two phones (round 15): with whom it is right now, and who's calling it. Both phones know the same few things, by the
// same clock (the server's, as shared/thumbs.js has it): in which section each of them stands, who called it when, and whom it loves
// most (src/lib/pet.js favourOf, from what both did for it). From these they work out the same answer, each for itself. Nobody
// decides for the other one, and the server only passes a word on. Pure: scripts/test-pet-two.mjs.
//
//   Only one of them is there     it's with them.
//   Both in the same section      it's on both screens, in one place. The phone of whom it loves most says where it strolls.
//   In different ones             it's with whom it loves most; a call brings it over for a while. Called by the other one it listens first
//                                 and looks round; called by its favourite it's off at once. When both call, the favourite is heard.

/** A call, or care given where it is, keeps it there so long. */
export const STAYS_MS = 90_000;
/** It hears the other one, turns its head, and then goes. */
export const LISTENS_MS = 1400;
/** Its favourite calls: it's nearly gone already. */
export const JUMPS_MS = 450;
/** Calls so close to one another are one moment, and then its favourite is heard. */
export const TOGETHER_MS = 2000;
/** A section counts once somebody has stood in it so long: it doesn't run after a finger that leafs through them. */
export const STANDS_MS = 2500;
/** So many of the last calls are kept: twenty minutes of stroking without a break, and it goes home all the same. */
const KEPT = 40;
export const WORDS = Object.freeze(["at", "call", "stay", "goes"]);
export const ACTS = Object.freeze(["walk", "run", "hop", "sit", "lie"]);

const other = (who) => (who === "me" ? "them" : "me");

/** Nothing heard yet. `marks`: where each of them stands (null: nowhere it could be; undefined: not said yet); `calls`: [{ by, at, x, y, stay }], the newest last. */
export const nobody = () => ({ marks: { me: undefined, them: undefined }, calls: [] });

/** What was said by `who` ("me", "them") at the server's moment `at`. */
export function hears(state, who, { what, mark, x, y, at }) {
  const marks = mark === undefined ? state.marks : { ...state.marks, [who]: mark };
  if (what !== "call" && what !== "stay") return mark === undefined || mark === state.marks[who] ? state : { ...state, marks };
  const calls = [...state.calls, { by: who, at, x, y, stay: what === "stay" }].sort((a, b) => a.at - b.at).slice(-KEPT);
  return { marks, calls };
}

/** What I said at `was` by this phone's count was at `at` by the server's (null: it never got there, so it's taken back). */
export function saidAt(state, was, at) {
  const calls = state.calls.flatMap((one) => (one.by !== "me" || one.at !== was ? [one] : at === null ? [] : [{ ...one, at }]));
  return { ...state, calls: calls.sort((a, b) => a.at - b.at) };
}

/** Whom it listens to first. Loved the same: whoever was last with it, and before anybody called, the `first` of the two. */
function dearest(calls, { favour, first }, at) {
  if (favour === "me" || favour === "them") return favour;
  return calls.findLast((one) => one.at <= at)?.by ?? (first ? "me" : "them");
}

/** With whom it would be at `at`, if it were as quick as a thought. */
function claimed(calls, who, at) {
  const rest = calls.filter((one) => one.at <= at);
  const dear = dearest(calls, who, at);
  const [mine, theirs] = [dear, other(dear)].map((by) => rest.findLast((one) => one.by === by && !one.stay));
  if (!theirs) return dear;
  const last = rest.findLast((one) => one.by === theirs.by).at;
  const kept = at - last < STAYS_MS;
  return kept && !(mine && mine.at >= theirs.at - TOGETHER_MS) ? theirs.by : dear;
}

/**
 * How it stands at `now`. `who`: { favour: "me" | "them" | "both", first: this person is the first of the two (by id, the same on both
 * phones) }; `together`: both have the app open and hear each other.
 * { with: "me" | "them", both, here, dear, called: null | { at, goes, x, y }, next: ms until something changes by itself, or null }
 */
export function stands(state, { now, together, ...who }) {
  const { marks, calls } = state;
  const dear = dearest(calls, who, now);
  const alone = (by) => ({ with: by, both: false, here: by === "me", dear, called: null, next: null });
  if (!together || marks.me === undefined || marks.them === undefined || marks.them === null) return alone("me");
  if (marks.me === null) return alone("them");
  const both = marks.me === marks.them;
  const end = claimed(calls, who, now);
  const call = calls.findLast((one) => !one.stay && one.at <= now);
  let [by, called] = [end, null];
  const soon = [];
  if (call) {
    const since = now - call.at;
    const before = claimed(calls.filter((one) => one !== call), who, call.at);
    const goes = claimed(calls, who, call.at) === call.by;
    const wait = dear === call.by && who.favour !== "both" ? JUMPS_MS : LISTENS_MS;
    if (since < wait) {
      soon.push(wait - since);
      if (before !== call.by) by = before;
      if (call.by === "them" && (both || before === "me")) called = { at: call.at, goes: both || goes, x: call.x, y: call.y };
    }
  }
  if (end !== dear) soon.push(calls.findLast((one) => one.by === end).at + STAYS_MS - now);
  return { with: by, both, here: both || by === "me", dear, called, next: soon.length ? Math.max(1, Math.min(...soon)) : null };
}
