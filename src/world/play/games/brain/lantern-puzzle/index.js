// Lantern corridor (id lantern-puzzle): the website's lantern puzzle grown into levels, 3×3 to 5×5,
// with a par for each corridor. The website keeps its own version (MoreMascotGames.jsx).
import { LanternIcon } from "../../_solo/icons.js";

export default {
  id: "lantern-puzzle",
  shelf: "brain",
  order: 13,
  title: "lantern corridor",
  blurb: "light every lantern in the corridor",
  Icon: LanternIcon,
  load: () => import("./Game.jsx"),
  credit: "Lantern corridor: our own game (a lights-out puzzle; the par solver is written for it)",
};
