import { madeCard } from "../_made/card.js";
import Icon from "./Icon.jsx";

export default madeCard({
  id: "doll-gift",
  order: 11,
  ground: "blush",
  title: "dress them up",
  blurb: "pick a look for them ♡",
  how: ["pick a whole look from the wardrobe", "give it to them, doors shut", "they open them and see what you picked ♡"],
  waiting: "a look picked for you ♡",
  result: (duo) => (duo.view?.making ? `${duo.names?.[duo.them] ?? "they"} opened your look ♡` : `picked for you by ${duo.names?.[duo.them] ?? "them"} ♡`),
  Icon,
  load: () => import("./Game.jsx"),
  credit: "written for this app; the doll and the clothes drawn for it",
});
