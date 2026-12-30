import { madeCard } from "../_made/card.js";
import Icon from "./Icon.jsx";

export default madeCard({
  id: "quizzes",
  order: 16,
  ground: "lilac",
  place: () => import("./Place.jsx"),
  title: "quizzes",
  blurb: "how well do you know me? ♡",
  how: ["write one to five questions, with two to four answers each", "pick your own answers; they stay hidden", "they answer too, and you both see where you matched ♡"],
  waiting: "a quiz for you ♡",
  result: (duo) => (typeof duo.result?.score === "number" ? `${duo.result.score} of ${duo.result.total} matched ♡` : "a quiz, answered ♡"),
  againLine: (duo) => (duo.view?.making ? "one more for them?" : "your turn to ask?"),
  Icon,
  load: () => import("./Game.jsx"),
  credit: "written for this app",
});
