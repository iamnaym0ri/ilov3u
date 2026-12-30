import { ByNumberIcon } from "../../_solo/icons.js";

// colour by number: original lilac line-art pictures, tap the numbered shapes to paint them.
export default {
  id: "colour-by-number",
  shelf: "artsy",
  order: 20,
  title: "colour by number",
  blurb: "tap the numbers, watch it bloom",
  Icon: ByNumberIcon,
  load: () => import("./Game.jsx"),
  credit: "colour by number: pictures drawn for this app; zoom and pan with @use-gesture (MIT)",
};
