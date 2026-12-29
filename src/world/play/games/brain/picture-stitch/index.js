import { StitchIcon } from "../../_solo/icons.js";

export default {
  id: "picture-stitch",
  shelf: "brain",
  title: "picture stitch",
  blurb: "number clues stitch a hidden picture",
  Icon: StitchIcon,
  load: () => import("./Game.jsx"),
  credit: "line solving adapted from nonogram-solver by Thomas Rosenau (Apache-2.0); pictures and art original",
};
