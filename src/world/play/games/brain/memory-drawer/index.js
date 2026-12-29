// the memory drawer, on the brain shelf: three cabinet sizes and a best for each. The website
// keeps its own version (src/world/play/MascotGames.jsx).
import { DrawerIcon } from "../../_solo/icons.js";

export default {
  id: "memory-drawer",
  shelf: "brain",
  order: 10,
  title: "memory drawer",
  blurb: "open two drawers at a time and find the pairs",
  Icon: DrawerIcon,
  load: () => import("./Game.jsx"),
  credit: "Mascot’s memory drawer: our own game",
};
