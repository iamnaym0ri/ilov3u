import { madeCard } from "../_made/card.js";
import Icon from "./Icon.jsx";

export default madeCard({
  id: "doll-gift",
  order: 11,
  title: "dress them up",
  blurb: "pick a look for them ♡",
  how: ["dress the paper doll in the dress-up game", "save the look, then “dress them up in it”", "they open it and see what you picked ♡"],
  waiting: "a look picked for you ♡",
  result: (duo) => (duo.view?.making ? "they saw your look ♡" : "a look, picked just for you ♡"),
  Icon,
  load: () => import("./Game.jsx"),
  credit: "written for this app; the doll and the clothes drawn for it",
});
