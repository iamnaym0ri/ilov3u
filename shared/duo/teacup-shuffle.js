// Teacup shuffle (phase 7b): one of you hides the charm under a cup and sets the shuffle, swap by
// swap; the other watches it once and picks the cup. The server keeps the shuffle secret until the
// receiver asks to watch (then their phone gets it to play the animation), and checks the pick.
// Nothing here is typed: the cups and swaps are numbers.
import { illegal } from "./kit.js";
import { madeView, receiverOnly, roles, wholeIn } from "./gift.js";

export const CUPS = 3;
export const SWAPS = [3, 12];
export const PACES = Object.freeze(["gentle", "brisk", "quick"]);

export function cleanShuffle(options) {
  const cup = wholeIn(options?.cup, 0, CUPS - 1, "hide the charm under a cup ♡");
  const swaps = options?.swaps;
  if (!Array.isArray(swaps) || swaps.length < SWAPS[0] || swaps.length > SWAPS[1]) illegal(`a shuffle is ${SWAPS[0]} to ${SWAPS[1]} swaps ♡`);
  const clean = swaps.map((pair) => {
    if (!Array.isArray(pair) || pair.length !== 2) illegal("a swap is two cups ♡");
    const [a, b] = pair.map((n) => wholeIn(n, 0, CUPS - 1, "a swap is two cups ♡"));
    if (a === b) illegal("a swap is two different cups ♡");
    return [a, b];
  });
  const pace = PACES.includes(options?.pace) ? options.pace : PACES[0];
  return { cup, swaps: clean, pace };
}

/** Where the charm ends up: each swap trades the places of two cups. */
export function charmAfter(cup, swaps) {
  let at = cup;
  for (const [a, b] of swaps) at = at === a ? b : at === b ? a : at;
  return at;
}

export default {
  id: "teacup-shuffle",
  kind: "fun",
  made: true,
  title: "teacup shuffle",
  best: null,
  setup({ starter, options }) {
    const { cup, swaps, pace } = cleanShuffle(options);
    return { ...roles(starter), phase: "sent", count: swaps.length, pace, watched: false, pick: null, private: { cup, swaps } };
  },
  turn: (state) => (state.phase === "sent" ? state.receiver : null),
  move(state, { seat, move }) {
    receiverOnly(state, seat);
    if (move?.type === "watch") {
      if (state.watched) illegal("you’ve watched it once ♡ now pick a cup");
      return { state: { ...state, watched: true } };
    }
    if (move?.type === "pick") {
      if (!state.watched) illegal("watch the shuffle first ♡");
      const pick = wholeIn(move.cup, 0, CUPS - 1, "pick a cup ♡");
      const found = charmAfter(state.private.cup, state.private.swaps) === pick;
      return { state: { ...state, phase: "done", pick }, done: { won: found, found } };
    }
    illegal("that isn’t a teacup shuffle move");
  },
  // The shuffle shows to the receiver once they've asked to watch it, and to the maker always.
  view(state, seat, context) {
    const view = madeView(state, seat, context);
    return state.watched || seat === state.maker ? { ...view, shuffle: state.private } : view;
  },
};
