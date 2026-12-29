import { PetalsIcon } from "../../_solo/icons.js";

export default {
  id: "petal-catch",
  shelf: "dexterity",
  title: "petal catch",
  blurb: "catch the petals, keep away from the burrs",
  Icon: PetalsIcon,
  load: () => import("./Game.jsx"),
  credit: "petal catch: original game; little sounds made with ZzFX by Frank Force (MIT)",
};
