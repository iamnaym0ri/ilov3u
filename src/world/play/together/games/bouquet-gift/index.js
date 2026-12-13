import { madeCard } from "../_made/card.js";
import Icon from "./Icon.jsx";

export default madeCard({
  id: "bouquet-gift",
  order: 10,
  title: "a bouquet for you",
  blurb: "make a bouquet, give it ♡",
  how: ["make a bouquet in the bouquet maker", "tie it up and tap “give it”", "they unwrap it, and it’s theirs ♡"],
  waiting: "a bouquet for you ♡",
  result: (duo) => (duo.view?.making ? "they opened your bouquet ♡" : "a bouquet, just for you ♡"),
  Icon,
  load: () => import("./Game.jsx"),
  credit: "written for this app; flowers drawn for it",
});
