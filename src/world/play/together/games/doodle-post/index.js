import Icon from "./Icon.jsx";

const hearts = (tier) => "♡".repeat(tier === "hard" ? 3 : tier === "medium" ? 2 : 1);

/**
 * The frame's big line above the board (short: one line on a 375 pt phone). While it's their turn,
 * "partner B's drawing…" only when partner B is actually here; otherwise what comes next.
 */
function headline(duo) {
  const { view, myTurn, names, them, here } = duo;
  if (!view) return null;
  const name = names[them];
  if (view.phase === "pick") return myTurn ? "pick a word to draw ✎" : here ? `${name}’s picking a word…` : `${name} picks a word next`;
  if (view.phase === "draw") return myTurn ? `draw “${view.word}” ${hearts(view.tier)}` : here ? `${name}’s drawing ✎` : `${name} draws next ✎`;
  if (view.phase === "guess") return myTurn ? `guess ${name}’s doodle ♡` : here ? `${name}’s guessing…` : `waiting for ${name}’s guess ♡`;
  return null;
}

/** How a run ended, from its result alone (the frame also shows it as "last game" on the next one). */
function ending(duo) {
  const result = duo.result;
  if (!result) return null;
  const score = result.score ?? 0;
  // How many were guessed is on the board below; the headline keeps to the hearts.
  return score ? `${score} ♡ together` : "a little run ♡";
}

export default {
  id: "doodle-post",
  kind: "fun",
  mode: "turns",
  order: 10,
  ground: "sky",
  place: () => import("./Place.jsx"),
  title: "doodle post",
  blurb: "you draw, they guess\u00a0✎",
  short: ["pick a word and draw it", "they watch it being drawn, and guess", "every right guess adds hearts ♡"],
  demo: () => import("./Demo.jsx"),
  how: [
    "pick a word and draw it with a tiny kit",
    "they watch it replay, stroke by stroke, then spell it from the letters",
    "right guesses add up ♡ easy 1, medium 2, hard 3",
    "a give-up ends the run, so see how far you get together",
  ],
  status: headline,
  result: ending,
  chip: (stats) => (stats?.best ? `best ${stats.best} ♡` : null),
  // The end of a run waits for its little reveal ("it was …") before the frame celebrates.
  holdsReveal: true,
  Icon,
  load: () => import("./Game.jsx"),
  credit: "game, words and art original",
};
