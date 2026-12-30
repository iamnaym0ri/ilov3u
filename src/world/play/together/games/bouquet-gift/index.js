import { madeCard } from "../_made/card.js";
import Icon from "./Icon.jsx";

export default madeCard({
  id: "bouquet-gift",
  order: 10,
  ground: "mint",
  title: "a bouquet for you",
  blurb: "make a bouquet, give it ♡",
  how: ["pick the flowers, the paper and the ribbon", "tie it and give it to them", "they unwrap it, and it’s theirs ♡"],
  waiting: "a bouquet for you ♡",
  result: (duo) => (duo.view?.making ? `${duo.names?.[duo.them] ?? "they"} opened your bouquet ♡` : `flowers from ${duo.names?.[duo.them] ?? "them"} ♡`),
  Icon,
  load: () => import("./Game.jsx"),
  credit: "written for this app; flowers drawn for it",
});
