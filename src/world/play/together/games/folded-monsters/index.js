import Icon from "./Icon.jsx";

const PARTS = ["head", "body", "legs"];

export default {
  id: "folded-monsters",
  kind: "fun",
  mode: "turns",
  order: 20,
  title: "folded monsters",
  blurb: "draw a creature together, folded ✂︎",
  short: ["draw the head, then fold it over", "they add the body, you the legs", "unfold it, and name what you made ♡"],
  ground: "apricot",
  place: () => import("./Place.jsx"),
  demo: () => import("./Demo.jsx"),
  how: [
    "a paper folded in three: head, body, legs",
    "you only see the edge of the last part peeking past the fold",
    "then it unfolds ✨ you both name it, and it goes in the monster book",
  ],
  /** The frame's big line above the board (one line on a 375 pt phone); "drawing…" only when they're here. */
  status: (duo) => {
    const { view, myTurn, names, them, here } = duo;
    if (!view) return null;
    const part = PARTS[view.part];
    if (view.phase === "draw") return myTurn ? `draw the ${part} ✎` : here ? `${names[them]}’s drawing the ${part}` : `${names[them]} draws the ${part} next`;
    return myTurn ? "give it a name ♡" : `waiting for ${names[them]}’s name…`;
  },
  /** How it ended, from the result alone. (Its names are sealed: the board says them, once it has opened them.) */
  result: (duo) => (duo.result?.won ? "a new monster ♡" : "this one stayed folded ♡"),
  chip: (stats) => (stats?.won ? `${stats.won} ${stats.won === 1 ? "monster" : "monsters"} ♡` : null),
  // The finish waits for both names to land on the page before the frame celebrates.
  holdsReveal: true,
  Icon,
  load: () => import("./Game.jsx"),
  credit: "the folded-paper drawing game, written for this app; art original",
};
