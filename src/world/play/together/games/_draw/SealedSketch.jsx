import Sketch from "./Sketch.jsx";
import { useSealedDrawing } from "./sealed.js";

/** A sealed drawing (by item id) on its paper: blank until it opens, then like <Sketch>. */
export default function SealedSketch({ id, mode = "still", ...props }) {
  const { strokes } = useSealedDrawing(id);
  return <Sketch {...props} strokes={strokes ?? []} mode={strokes ? mode : "blank"} />;
}
