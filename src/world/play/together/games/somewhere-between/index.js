import Icon from "./Icon.jsx";

/** Names as written (partner A, partner B). */
const nameOf = (name) => name ?? "";

export default {
  id: "somewhere-between",
  kind: "fun",
  mode: "turns",
  order: 60,
  title: "somewhere between",
  Icon,
  blurb: "a clue, a dial, how in sync are we?",
  short: ["one of you sees the hidden spot", "and writes a clue that lands on it", "the other drags the needle there ♡"],
  demo: () => import("./Demo.jsx"),
  how: [
    "a card has two ends, like cosy ↔ chaotic, and a hidden spot between them",
    "one of you sees the spot and writes a little clue; the other drags the needle there",
    "closer is more points (4, 3, 2), six rounds, one score for both of you",
  ],
  // The dial and its words at their natural height: the headline and the game sit together.
  maxHeight: "calc(56vw + 330px)",
  /** The headline once it's over (the summary below shows the number). */
  result(duo) {
    const result = duo.result;
    if (!result) return null;
    if (result.ended === "stopped") return "we stopped early ♡";
    if ((result.score ?? 0) >= 20) return "one brain, two hearts ✨";
    return result.won ? "so in sync ♡ (˶ᵔ ᵕ ᵔ˶)" : "a little out of tune ♡";
  },
  /** The tile's label once played. */
  chip: (stats) => (stats?.best != null ? `best ${stats.best} of 24 ♡` : null),
  // The result waits for the last round's dial to land (Game.jsx calls duo.reveal).
  holdsReveal: true,
  revealWithin: 4000,
  /** The headline above the board while it's being played (the frame says how it ended). */
  status(duo) {
    const view = duo.view;
    if (!view || !duo.match || duo.done) return null;
    const giving = view.giver === duo.me;
    if (view.phase === "clue") return giving ? "write them a clue ♡" : `${nameOf(duo.names[view.giver])} is writing a clue…`;
    return giving ? `${nameOf(duo.names[duo.them])} is guessing…` : "where does it sit? ♡";
  },
  load: () => import("./Game.jsx"),
  credit: "a spectrum-guessing party game, played our own way; all 163 cards written for this app",
};
