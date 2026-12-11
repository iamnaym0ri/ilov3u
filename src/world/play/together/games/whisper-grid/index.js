import Icon from "./Icon.jsx";

const other = (role) => (role === "a" ? "b" : "a");

/** The bottom strip's line (the frame adds the nudge and "again"). */
function status(duo) {
  const { view, me, names, result } = duo;
  if (!view?.cards || !me) return null;
  const themName = names[other(me)] ?? "they";
  if (duo.done) {
    if (!result || result.ended) return null;
    if (result.won) return `found them all ♡ ${result.score} ${result.score === 1 ? "petal" : "petals"} left`;
    return `so close ♡ ${result.found} of ${result.total} blooms`;
  }
  if (view.phase === "clue") return view.giver === me ? "one word, one number ♡" : `${themName}’s turn to whisper`;
  if (view.phase === "guess") return view.giver === me ? `${themName} is guessing` : "your turn to guess ✿";
  return null;
}

export default {
  id: "whisper-grid",
  kind: "team",
  mode: "turns",
  order: 20,
  title: "whisper grid",
  blurb: "one-word clues, find the blooms together",
  how: [
    "you each have a secret key: ✿ blooms for your partner to find, ✹ thorns that end the game",
    "whisper one word and how many of your blooms it fits",
    "a bloom keeps going; a plain card (a leaf) ends the turn",
    "each turn uses a petal: find all 13 blooms together before the 10 fall ♡",
  ],
  status,
  result: (duo) => (duo.result?.won && !duo.result.ended ? "all 13 blooms! ♡" : undefined),
  chip: (stats) => (stats?.best != null ? `best: ${stats.best} ${stats.best === 1 ? "petal" : "petals"} ♡` : stats?.played ? `${stats.played} played ♡` : undefined),
  // The result waits for the card that ended it to have its moment (Game.jsx calls duo.reveal),
  // after any playback of their picks: allow for it.
  holdsReveal: true,
  revealWithin: 9000,
  Icon,
  load: () => import("./Game.jsx"),
  credit: "original noun list; clue check uses the ENABLE2K word list (public domain); game and art original",
};
