import { KEEP_GARDEN_AFTER_MS } from "../../../../../../shared/duo/_words/garden.js";
import Icon from "./Icon.jsx";

const other = (role) => (role === "a" ? "b" : "a");

/** The end headline when a match was ended before the other one played (the default lines otherwise). */
function result(duo) {
  const { result: done, me, names } = duo;
  if (done?.ended !== "unplayed") return undefined;
  const them = other(me);
  if (done.winner === me) return "you kept your garden ♡";
  if (done.winner === them) return `${names[them] ?? "they"} kept their garden ♡`;
  return "ended early ♡";
}

/**
 * The ⋯ menu's end. If they never started their round: a day after yours ended you can end it and
 * keep your garden; before that, ending is the usual give-up, and the menu says when keeping opens.
 */
function endText(duo) {
  const { view, me, names } = duo;
  const them = other(me);
  const mine = view?.rounds?.[me];
  if (!mine || mine.ended == null || view.rounds[them]?.began != null) return undefined;
  const name = names[them] ?? "they";
  const left = mine.ended + KEEP_GARDEN_AFTER_MS - (duo.serverNow?.() ?? Date.now());
  if (left <= 0)
    return {
      label: "end it and keep your garden",
      confirm: `${name} hasn’t played yet ♡ end it and keep your garden? it won’t count as a win ♡`,
      cancel: "no, keep waiting ♡",
      stay: "keep waiting ♡",
    };
  const hours = Math.ceil(left / 3600_000);
  return {
    label: `let ${name} have this one`,
    confirm: `${name} hasn’t played yet ♡ in ${hours} ${hours === 1 ? "hour" : "hours"} you can end it and keep your garden. give this one to ${name} now?`,
    cancel: "no, keep waiting ♡",
    stay: "keep waiting ♡",
  };
}

/** The bottom strip's line: where each of your gardens is (the frame adds the nudge and "again"). */
function status(duo) {
  const { view, me, names, result } = duo;
  if (!view?.rounds || !me) return null;
  const them = other(me);
  const themName = names[them] ?? "they";
  if (duo.done) {
    if (!result || result.ended || !result.scores) return null;
    const mine = result.scores[me];
    const theirs = result.scores[them];
    if (result.winner === "draw") return `a draw, ${mine} each ♡`;
    return result.winner === me ? `you won ${mine} to ${theirs} ✨` : `${themName} won ${theirs} to ${mine} ♡`;
  }
  const mine = view.rounds[me];
  const theirs = view.rounds[them];
  if (mine.began == null) return theirs.ended ? "your turn ✿" : "your garden is ready ♡";
  if (mine.ended == null) return "your round ✿";
  return theirs.began != null && !theirs.ended ? `${themName} is playing now…` : `waiting for ${themName} ♡`;
}

export default {
  id: "letter-garden",
  kind: "versus",
  mode: "rounds",
  order: 10,
  title: "letter garden",
  blurb: "the same letters, 80 seconds each",
  short: ["the same letters for both of you", "swipe letters that touch into words", "80 seconds each, whenever you like ♡"],
  demo: () => import("./Demo.jsx"),
  how: [
    "you both get the same garden of letters, 80 seconds each",
    "swipe through touching letters to make words, 3 or more",
    "longer words score more · shared words count for both ♡",
  ],
  options: [
    {
      id: "size",
      label: "garden",
      choices: [
        { value: 4, label: "cosy 4×4" },
        { value: 5, label: "big 5×5" },
      ],
      default: 4,
    },
  ],
  status,
  result,
  endText,
  // The strip's quiet line on your turn: during your 80 seconds, a tip instead of "no rush".
  note: (duo) => {
    const mine = duo.view?.rounds?.[duo.me];
    return mine?.began != null && mine.ended == null ? "longer words bloom bigger ✿" : undefined;
  },
  // On the stones of a terrace, seen from above (Place.jsx).
  ground: "kraft",
  place: () => import("./Place.jsx"),
  // The result waits for the gardens to be laid side by side (Game.jsx calls duo.reveal).
  holdsReveal: true,
  // "again ♡" plants the same size of garden (DuoStage asks the card for the rematch's options).
  again: (duo) => (duo.view?.size ? { size: duo.view.size } : undefined),
  Icon,
  load: () => import("./Game.jsx"),
  credit: "words from the ENABLE2K list (public domain); offensive words kept out with LDNOOBW (CC BY 4.0); game and art original",
};
