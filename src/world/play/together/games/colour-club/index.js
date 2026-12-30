import { madeCard } from "../_made/card.js";
import Icon from "./Icon.jsx";

export default madeCard({
  id: "colour-club",
  order: 12,
  ground: "apricot",
  title: "colour club",
  blurb: "mix a colour, they match it ♡",
  how: ["mix half a heart from six paints, and name the colour", "they mix the other half to match, by eye", "three tries; the closer the better ♡"],
  waiting: "a colour to match ♡",
  result: (duo) => (typeof duo.result?.score === "number" ? `${duo.result.score}% the same colour ♡` : "colour club ♡"),
  againLine: (duo) => (duo.view?.making ? "one more for them?" : "your turn to mix?"),
  Icon,
  load: () => import("./Game.jsx"),
  credit: "written for this app",
});
