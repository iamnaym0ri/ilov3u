import Icon from "./Icon.jsx";

const other = (role) => (role === "a" ? "b" : "a");

/** The bottom strip's line (the frame adds the nudge and "again"). */
function status(duo) {
  const { view, me, names, result } = duo;
  if (!view?.cards || !me) return null;
  const themName = names[other(me)] ?? "they";
  if (duo.done) {
    if (!result || result.ended) return null;
    if (result.won) return `all six pairs ♡ ${result.score} ${result.score === 1 ? "drop" : "drops"} of dew left`;
    return `so close ♡ ${result.found} of ${result.total} pairs`;
  }
  if (view.phase === "clue") return view.giver === me ? "one word for one pair ♡" : `${themName}’s turn to whisper`;
  if (view.phase === "plant") return view.giver === me ? `${themName} is planting` : "your turn to plant two ♡";
  return null;
}

export default {
  id: "whisper-grid",
  kind: "team",
  mode: "turns",
  order: 20,
  title: "whisper grid",
  blurb: "one word for two cards: grow the pairs together",
  short: ["you each know three secret pairs", "whisper one word for two cards", "they plant two… and it blooms ♡"],
  demo: () => import("./Demo.jsx"),
  how: [
    "a garden of 24 cards; you each hold a secret key: three pairs (♥ ◆ ★) and two weeds",
    "whisper one word for one of your pairs; your partner plants two cards",
    "the right two bloom; otherwise they hear how many were halves of your pairs, never which",
    "each whisper takes a drop of dew, a weed one more: grow all six pairs before the 12 drops are gone ♡",
  ],
  status,
  result: (duo) => (duo.result?.won && !duo.result.ended ? "all six pairs! ♡" : undefined),
  chip: (stats) => (stats?.best != null ? `best: ${stats.best} ${stats.best === 1 ? "drop" : "drops"} left ♡` : stats?.played ? `${stats.played} played ♡` : undefined),
  Icon,
  // A lavender field at dawn (Place.jsx).
  ground: "lilac",
  place: () => import("./Place.jsx"),
  load: () => import("./Game.jsx"),
  credit: "original noun list; clue check uses the ENABLE2K word list (public domain); game and art original",
};
