import { madeCard } from "../_made/card.js";
import Icon from "./Icon.jsx";

export default madeCard({
  id: "teacup-shuffle",
  order: 15,
  title: "teacup shuffle",
  blurb: "hide a charm, shuffle the cups ♡",
  how: ["hide the charm under a teacup", "set the shuffle, swap by swap", "they watch it once and pick a cup ♡"],
  waiting: "three teacups for you ♡",
  result: (duo) => (duo.result?.found ? "found the charm ♡" : "the charm got away ♡"),
  Icon,
  load: () => import("./Game.jsx"),
  credit: "written for this app; cups drawn for it",
});
