import Icon from "./Icon.jsx";

export default {
  id: "four-in-a-row",
  kind: "versus",
  mode: "turns",
  // The result waits for the last piece to land (Game.jsx calls duo.reveal).
  holdsReveal: true,
  // At a stall of the fair (Place.jsx): the board stands on its counter, right above the line that speaks.
  ground: "apricot",
  place: () => import("./Place.jsx"),
  order: 40,
  title: "four in a row",
  blurb: "drop hearts and stars, line up four",
  how: ["drop a piece into a column, it falls to the bottom", "four of yours in a line wins: across, down or slanted", "press, slide to aim, let go to drop"],
  short: ["take turns dropping a piece", "four in a line wins: across, down or slanted", "keep an eye on theirs"],
  Icon,
  demo: () => import("./Demo.jsx"),
  load: () => import("./Game.jsx"),
  credit: "classic pen-and-paper rules; game and art original",
};
