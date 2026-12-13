import { madeCard } from "../_made/card.js";
import Icon from "./Icon.jsx";

export default madeCard({
  id: "colour-club",
  order: 12,
  title: "colour club",
  blurb: "mix a colour, they match it ♡",
  how: ["mix a colour from six paints, drop by drop, and name it", "they see your colour and mix their own to match, by eye", "three tries; the closer the better ♡"],
  waiting: "a colour to match ♡",
  result: (duo) => (typeof duo.result?.score === "number" ? `${duo.result.score}% the same colour ♡` : "colour club ♡"),
  Icon,
  load: () => import("./Game.jsx"),
  credit: "written for this app",
});
