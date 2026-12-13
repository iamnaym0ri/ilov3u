import { madeCard } from "../_made/card.js";
import Icon from "./Icon.jsx";

export default madeCard({
  id: "fortune-send",
  order: 14,
  title: "a fortune for you",
  blurb: "write their fortune ♡",
  how: ["write a fortune for them, or send today’s slip from the fortune tin", "it goes folded in a cookie", "they crack it open ♡"],
  waiting: "a fortune cookie for you ♡",
  result: (duo) => (duo.view?.making ? "they cracked your cookie ♡" : "your fortune, from them ♡"),
  Icon,
  load: () => import("./Game.jsx"),
  credit: "written for this app",
});
