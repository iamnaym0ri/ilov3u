import { RhythmIcon } from "../../_solo/icons.js";

export default {
  id: "rhythm-tap",
  shelf: "dexterity",
  title: "rhythm tap",
  blurb: "tap along to three little songs",
  Icon: RhythmIcon,
  load: () => import("./Game.jsx"),
  credit: "rhythm tap: original game, chiptunes and characters; little sounds made with ZzFX by Frank Force (MIT)",
};
