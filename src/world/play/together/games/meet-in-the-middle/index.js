import Icon from "./Icon.jsx";

/** Names as written (partner A, partner B). */
const nameOf = (name) => name ?? "";

export default {
  id: "meet-in-the-middle",
  kind: "team",
  mode: "rounds",
  order: 70,
  title: "meet in the middle",
  Icon,
  // Prompt + chain + your word: about as tall as the other boards, so it ends where theirs do.
  maxHeight: "calc(56vw + 330px)",
  blurb: "find the same word together ♡",
  short: ["you both pick a word, in secret", "then a word in between those two", "until you say the same one ♡"],
  demo: () => import("./Demo.jsx"),
  how: ["you both type any word in secret, then both show", "now each types a word between those two: show again, and again", "say the same word to win. fewer steps is better"],
  /** The headline once it's over: steps, not points. */
  result(duo) {
    const result = duo.result;
    if (!result) return null;
    if (result.ended === "stopped") return "we stopped here ♡";
    if (!result.won) return "ten steps of almost ♡";
    const n = result.score;
    return `you met in ${n} ${n === 1 ? "step" : "steps"} ♡`;
  },
  /** The tile's label once played. */
  chip: (stats) => (stats?.best != null ? `met in ${stats.best} ${stats.best === 1 ? "step" : "steps"} ♡` : null),
  // The result waits for the last 3-2-1 and the bloom (Game.jsx calls duo.reveal).
  holdsReveal: true,
  revealWithin: 7500,
  /** The headline above the board while it's being played (the frame says how it ended). */
  status(duo) {
    const view = duo.view;
    if (!view || !duo.match || duo.done) return null;
    const them = nameOf(duo.names[duo.them]);
    if (!view.picked?.[duo.me]) {
      if (view.picked?.[duo.them]) return `${them}’s in ♡ your turn`;
      return view.chain?.length ? "what’s in between? ♡" : "any word at all ♡";
    }
    return `waiting for ${them}…`;
  },
  load: () => import("./Game.jsx"),
  credit: "a word game friends play aloud, made our own: our matching, our words",
};
