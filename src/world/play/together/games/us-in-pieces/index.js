import { madeCard } from "../_made/card.js";
import Icon from "./Icon.jsx";

export default madeCard({
  id: "us-in-pieces",
  order: 13,
  title: "us, in pieces",
  blurb: "send a photo as a puzzle ♡",
  how: ["pick a photo of the two of you and write under it", "it’s cut into squares and boxed up", "they slide it back together ♡"],
  waiting: "a photo puzzle for you ♡",
  result: (duo) => {
    if (typeof duo.result?.moves !== "number") return "all in one piece ♡";
    const who = duo.view?.making ? (duo.names?.[duo.them] ?? "they") : "you";
    return `${who} did it in ${duo.result.moves} ${duo.result.moves === 1 ? "move" : "moves"} ♡`;
  },
  againLine: (duo) => (duo.view?.making ? "one more for them?" : "one of yours next?"),
  Icon,
  load: () => import("./Game.jsx"),
  credit: "the sliding-tile puzzle, written for this app",
});
