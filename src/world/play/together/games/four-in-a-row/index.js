import Icon from "./Icon.jsx";

export default {
  id: "four-in-a-row",
  kind: "versus",
  mode: "turns",
  // The result waits for the last piece to land (Game.jsx calls duo.reveal).
  holdsReveal: true,
  // Its natural height (the board is square-ish and width-bound): the headline sits right above it.
  maxHeight: "calc(96vw + 18px)",
  order: 40,
  title: "four in a row",
  blurb: "drop hearts and stars, line up four",
  how: ["drop a piece into a column, it falls to the bottom", "four of yours in a line wins: across, down or slanted", "press, slide to aim, let go to drop"],
  Icon,
  load: () => import("./Game.jsx"),
  credit: "classic pen-and-paper rules; game and art original",
};
