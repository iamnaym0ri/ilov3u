// Herb sequence, on the brain shelf: the notes, one herb longer each time, three hearts. The
// website keeps its own three-note version (src/world/play/MoreMascotGames.jsx).
import { HerbSequenceIcon } from "../../_solo/icons.js";

export default {
  id: "herb-sequence",
  shelf: "brain",
  order: 12,
  title: "herb sequence",
  blurb: "play the herbs back in their order, one more each time",
  Icon: HerbSequenceIcon,
  load: () => import("./Game.jsx"),
  credit: "Herb sequence: our own game",
};
