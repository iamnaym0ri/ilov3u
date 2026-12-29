import { MochiIcon } from "../../_solo/icons.js";

export default {
  id: "mochi-tower",
  shelf: "dexterity",
  title: "mochi tower",
  blurb: "stack swaying mochi as high as you can",
  Icon: MochiIcon,
  load: () => import("./Game.jsx"),
  credit: "mochi tower: stacking rules adapted from tower_game by iamkun (MIT, © 2018 BMQB, Inc); little sounds made with ZzFX by Frank Force (MIT)",
};
