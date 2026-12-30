import { madeCard } from "../_made/card.js";
import Icon from "./Icon.jsx";

export default madeCard({
  id: "teacup-shuffle",
  order: 15,
  ground: "butter",
  place: () => import("./Place.jsx"),
  title: "teacup shuffle",
  blurb: "hide a star, mix up the cups ♡",
  how: ["hide the star under a teacup", "mix the cups up, swap by swap", "they watch it once and pick a cup ♡"],
  waiting: "three teacups for you ♡",
  result: (duo) => {
    const who = duo.view?.making ? (duo.names?.[duo.them] ?? "they") : "you";
    return duo.result?.found ? `${who} found the star ♡` : `the star got past ${duo.view?.making ? who : "you"} ♡`;
  },
  againLine: (duo) => (duo.view?.making ? "one more for them?" : "your turn to hide it?"),
  Icon,
  load: () => import("./Game.jsx"),
  credit: "written for this app; cups drawn for it",
});
