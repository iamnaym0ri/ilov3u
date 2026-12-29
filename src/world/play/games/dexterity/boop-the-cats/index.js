import { BoopIcon } from "../../_solo/icons.js";

export default {
  id: "boop-the-cats",
  shelf: "dexterity",
  title: "boop the cats",
  blurb: "boop them before they duck back in",
  Icon: BoopIcon,
  load: () => import("./Game.jsx"),
  credit: "boop the cats: original game and kittens; little sounds made with ZzFX by Frank Force (MIT)",
};
