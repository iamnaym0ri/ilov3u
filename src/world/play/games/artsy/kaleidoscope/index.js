import { KaleidoscopeIcon } from "../../_solo/icons.js";

// kaleidoscope: one stroke, turned and mirrored around the centre into a flower, in a ring that turns (Game.jsx).
export default {
  id: "kaleidoscope",
  shelf: "artsy",
  order: 50,
  title: "kaleidoscope",
  blurb: "one stroke, mirrored into a flower",
  Icon: KaleidoscopeIcon,
  load: () => import("./Game.jsx"),
  credit: "kaleidoscope: brush strokes by perfect-freehand (MIT, Steve Ruiz)",
};
