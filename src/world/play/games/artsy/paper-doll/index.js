import { PaperDollIcon } from "../../_solo/icons.js";

// paper doll: a chibi doll, a big wardrobe, themed sets, and a lookbook of saved looks.
export default {
  id: "paper-doll",
  shelf: "artsy",
  order: 30,
  title: "paper doll",
  blurb: "dress the doll up, try a set, save the look",
  Icon: PaperDollIcon,
  load: () => import("./Game.jsx"),
  credit: "paper doll: doll, hair, wardrobe and scenes drawn for this app; dragging by @use-gesture (MIT)",
};
