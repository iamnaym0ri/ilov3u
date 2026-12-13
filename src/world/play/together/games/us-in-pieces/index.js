import { madeCard } from "../_made/card.js";
import Icon from "./Icon.jsx";

export default madeCard({
  id: "us-in-pieces",
  order: 13,
  title: "us, in pieces",
  blurb: "send a photo as a puzzle ♡",
  how: ["pick a photo of the two of you and write a caption", "it’s cut into squares on their phone", "they slide it back together ♡"],
  waiting: "a photo puzzle for you ♡",
  result: (duo) => (typeof duo.result?.moves === "number" ? `back together in ${duo.result.moves} moves ♡` : "all in one piece ♡"),
  Icon,
  load: () => import("./Game.jsx"),
  credit: "the sliding-tile puzzle, written for this app",
});
