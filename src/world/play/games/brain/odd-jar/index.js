// Odd jar, on the brain shelf: an endless run of the shelves, three hearts, one jar that
// differs in a single detail. The website keeps its own five-mystery version (MascotGames.jsx).
import { OddJarIcon } from "../../_solo/icons.js";

export default {
  id: "odd-jar",
  shelf: "brain",
  order: 11,
  title: "odd jar",
  blurb: "one jar isn’t like the others",
  Icon: OddJarIcon,
  load: () => import("./Game.jsx"),
  credit: "Find the odd jar: our own game",
};
