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
/** But whoever leaves the section they were both in says so sooner: until then it's on both screens, and they no longer look at the same. */
export const PARTS_MS = 1000;
/** So many of the last words are kept. */
const KEPT = 60;
/** So far back the live channel says everything again to whoever joins it (src/lib/realtime.js): a little less than that. */
export const TOLD_MS = 118_000;
export const WORDS = Object.freeze(["at", "call", "stay", "goes"]);
/** What it does on both screens at once. The last three are somebody's doing. (An app that doesn't know one lets it walk there and sit.) */
export const ACTS = Object.freeze(["walk", "run", "hop", "sit", "lie", "stroke", "eat", "drink"]);

const other = (who) => (who === "me" ? "them" : "me");

/**
 * Nothing heard yet. `marks`: where each of them stands (null: nowhere it could be; undefined: not said yet), `said`: when that was;
 * `calls`: [{ by, at, x, y, stay }], the newest last; `since`: nothing from before that is known here any more.
 */
export const nobody = (since = -Infinity) => ({ marks: { me: undefined, them: undefined }, said: { me: -Infinity, them: -Infinity }, calls: [], since });

/** (In the same thousandth of a second, both phones still take them in the same order.) */
const inTime = (a, b) => a.at - b.at || (a.x ?? 0) - (b.x ?? 0) || (a.y ?? 0) - (b.y ?? 0);

/** What was said by `who` ("me", "them") at the server's moment `at`. Their words may come twice, and in any order. */
export function hears(state, who, { what, mark, x, y, at }) {
  let next = state;
  if (mark !== undefined && (who === "me" || at >= state.said[who])) {
    if (mark !== state.marks[who] || at !== state.said[who]) next = { ...state, marks: { ...state.marks, [who]: mark }, said: { ...state.said, [who]: at } };
  }
  if ((what !== "call" && what !== "stay") || next.calls.some((one) => one.at === at && one.by === who)) return next;
  const calls = [...next.calls, { by: who, at, x, y, stay: what === "stay" }].sort(inTime);
  const gone = calls.length > KEPT ? calls.shift() : null;
  return { ...next, calls, since: gone ? Math.max(next.since, gone.at) : next.since };
}

/** What I said at `was` by this phone's count was at `at` by the server's (null: it never got there, so it's taken back). */
export function saidAt(state, was, at) {
  const known = state.calls.some((one) => one.by === "me" && one.at === at); // (the channel was quicker than the answer)
  const calls = state.calls.flatMap((one) => (one.by !== "me" || one.at !== was || was === at ? [one] : at === null || known ? [] : [{ ...one, at }]));
  return { ...state, calls: calls.sort(inTime) };
}

/** Whoever was away has to say anew where they are. */
export const wentAway = (state) => (state.marks.them === null ? state : { ...state, marks: { ...state.marks, them: null } });

/** New on the channel, or away too long: what was before `since` isn't known here. */
export const knownFrom = (state, since) => ({ ...state, calls: state.calls.filter((one) => one.at >= since), since });

/** Whom it loves most; loved the same, whoever did something for it last, and before anybody did, the `first` of the two. */
const homeOf = ({ favour, last, first }) => (favour === "me" || favour === "them" ? favour : last === "me" || last === "them" ? last : first ? "me" : "them");

/**
 * All that was called until `now`, one after the other: { is: with whom it is, goal: where it belongs, until: how long, moves: when it sets
 * off for there, call: the last one, { at, by, was, goes } }. At home, unless somebody has called it over and that's not long ago. Only
 * what was said lately counts, so a phone that has just come knows the same as one that was there all the time.
 */
function story({ calls, since }, who, now) {
  const home = homeOf(who), same = who.favour === "both";
  let [is, goal, until, moves, mine, call] = [home, home, Infinity, Infinity, -Infinity, null];
  const passes = (at) => {
    if (moves <= at) (is = goal), (moves = Infinity);
    if (until <= at) (is = goal = home), (until = moves = Infinity);
  };
  for (const [n, one] of calls.entries()) {
    if (one.at > now) break;
    passes(one.at);
    const was = is;
    if (one.stay) {
      // (It only says so while it's there. Who called it there may have been before this phone knew anything.)
      if (one.by !== home && (goal === one.by || (!n && one.at - since < STAYS_MS))) (goal = one.by), (until = one.at + STAYS_MS);
      if (!n) is = goal;
      continue;
    }
    if (one.by === home) [goal, until, mine] = [home, Infinity, one.at];
    else if (same || one.at - mine > TOGETHER_MS) [goal, until] = [one.by, one.at + STAYS_MS];
    moves = goal === is ? Infinity : one.at + (one.by === home && !same ? JUMPS_MS : LISTENS_MS);
    call = { at: one.at, by: one.by, x: one.x, y: one.y, was, goes: goal === one.by };
  }
  passes(now);
  return { is, goal, until, moves, call };
}

/**
 * How it stands at `now`. `who`: { favour: "me" | "them" | "both", last: "me" | "them" | null, who did something for it last, first: this
 * person is the first of the two (by id, the same on both phones) }; `together`: both have the app open and hear each other.
 * { with: "me" | "them", both, here, dear, called: null | { at, goes, x, y }, next: ms until something changes by itself, or null }
 */
export function stands(state, { now, together, ...who }) {
  const { marks, calls } = state;
  const dear = homeOf(who);
  const alone = (by) => ({ with: by, both: false, here: by === "me", dear, called: null, next: null });
  if (!together || marks.me === undefined || marks.them === undefined || marks.them === null) return alone("me");
  if (marks.me === null) return alone("them");
  const both = marks.me === marks.them;
  const { is, until, moves, call } = story(state, who, now);
  const wait = call ? call.at + (call.by === dear && who.favour !== "both" ? JUMPS_MS : LISTENS_MS) - now : 0;
  const hears = wait > 0 && call.by === "them" && (both || call.was === "me");
  const called = hears ? { at: call.at, goes: both || call.goes, x: call.x, y: call.y } : null;
  const next = Math.min(until - now, moves - now, wait > 0 ? wait : Infinity);
  return { with: is, both, here: both || is === "me", dear, called, next: next === Infinity ? null : Math.max(1, next) };
}
