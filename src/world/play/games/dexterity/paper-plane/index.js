import { PaperPlaneIcon } from "../../_solo/icons.js";

export default {
  id: "paper-plane",
  shelf: "dexterity",
  title: "paper plane",
  blurb: "fly a letter over the roofs to their window",
  Icon: PaperPlaneIcon,
  load: () => import("./Game.jsx"),
  credit: "paper plane: our own game (hold to climb, let go to sink; the way through, the drawings and the sounds are written for it)",
};
