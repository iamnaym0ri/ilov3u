import Icon from "./Icon.jsx";

const phrase = (duo) => duo.names?.[duo.them] ?? "them";

export default {
  id: "paper-boats",
  kind: "versus",
  mode: "turns",
  order: 42,
  title: "paper boats",
  Icon,
  blurb: "sink their little boats",
  how: ["fold your boats and set them on the pond: drag to move, tap to turn", "take turns throwing one pebble at their pond: splash, bonk, or sunk", "find every one of their boats first to win"],
  short: ["hide your boats on your pond", "take turns throwing a pebble at theirs", "sink every boat first"],
  demo: () => import("./Demo.jsx"),
  options: [
    {
      id: "pond",
      label: "pond",
      choices: [
        { value: "big", label: "big pond" },
        { value: "little", label: "little, quick" },
      ],
      default: "big",
    },
  ],
  // "again ♡" keeps the pond you picked.
  again: (duo) => (duo.view?.pond ? { pond: duo.view.pond } : undefined),
  // The ponds at their natural height: the headline and the game sit together.
  maxHeight: "calc(100vw + 160px)",
  // The result waits until the last boat has gone under (Battle.jsx calls duo.reveal).
  holdsReveal: true,
  revealWithin: 4500,
  /** The headline above the board while it's being played (the frame says how it ended). */
  status(duo) {
    const view = duo.view;
    if (!view || !duo.match || duo.done) return null;
    if (view.phase === "place") {
      if (!view.ready?.[duo.me]) return view.ready?.[duo.them] ? `${phrase(duo)} is ready ♡ you?` : "place your boats ♡";
      return `${phrase(duo)} is folding…`;
    }
    return duo.myTurn ? "your throw ♡" : null;
  },
  load: () => import("./Game.jsx"),
  credit: "classic pen-and-paper sea battle rules; game, pond and boats original",
};
