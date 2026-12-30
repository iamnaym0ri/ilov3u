import { madeCard } from "../_made/card.js";
import Icon from "./Icon.jsx";

export default madeCard({
  id: "fortune-send",
  order: 14,
  ground: "mint",
  place: () => import("./Place.jsx"),
  title: "a fortune for you",
  blurb: "write their fortune ♡",
  how: ["write their fortune, or send today’s slip from the fortune tin", "it’s folded into a cookie", "they crack it open ♡"],
  waiting: "a fortune cookie for you ♡",
  result: (duo) => (duo.view?.making ? `${duo.names?.[duo.them] ?? "they"} cracked it open ♡` : `a fortune from ${duo.names?.[duo.them] ?? "them"} ♡`),
  Icon,
  load: () => import("./Game.jsx"),
  credit: "written for this app",
});
