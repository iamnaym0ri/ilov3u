// Us, in pieces (phase 7b): send a photo as a slide puzzle. The maker picks a photo (sealed media,
// `media:<id>`) and writes a caption; both go in one sealed `play` item (part "photo"), so the
// server never sees the picture or the words. The puzzle is cut on the phones: the server deals only
// the order of the tiles (numbers), and checks the receiver's slides put them back.
import { illegal } from "./kit.js";
import { madeItem, madeView, receiverOnly, roles, wholeIn } from "./gift.js";
import { SIZES, isSolved, newPuzzle, slide } from "../games/slidePuzzle.js";

export const MAX_SLIDES = 4000;

export default {
  id: "us-in-pieces",
  kind: "fun",
  made: true,
  title: "us, in pieces",
  best: "low",
  part: "photo",
  setup({ starter, options, rng }) {
    const n = options?.n;
    if (!SIZES.includes(n)) illegal(`pick ${SIZES.join(", ")} pieces a side ♡`);
    const { tiles } = newPuzzle(n, rng);
    return { ...roles(starter), item: madeItem(options, "your photo"), phase: "sent", n, tiles, slides: null };
  },
  sealedOptions: (options) => (options?.item ? [options.item] : []),
  turn: (state) => (state.phase === "sent" ? state.receiver : null),
  move(state, { seat, move }) {
    receiverOnly(state, seat);
    if (move?.type !== "solve" || !Array.isArray(move.slides) || move.slides.length < 1 || move.slides.length > MAX_SLIDES) illegal("that isn’t an us in pieces move");
    let puzzle = { n: state.n, tiles: [...state.tiles], moves: 0 };
    for (const at of move.slides) {
      wholeIn(at, 0, state.n * state.n - 1, "that tile isn’t on the board");
      const next = slide(puzzle, at);
      if (next === puzzle) illegal("that tile can’t slide ♡");
      puzzle = next;
    }
    if (!isSolved(puzzle)) illegal("not quite back together yet ♡");
    return { state: { ...state, phase: "done", slides: puzzle.moves }, done: { won: true, moves: puzzle.moves, size: state.n } };
  },
  view: madeView,
};
