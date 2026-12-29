// Puts a page into our book for the canvas's own page (world/draw/DrawPage.jsx), which opens before the rest of the app: what
// that takes is fetched once there's ink, not before.
import { useEffect } from "react";
import { useKeepDoodle } from "../play/gallery/useArtworks.js";

export default function Keeper({ into }) {
  const keep = useKeepDoodle();
  useEffect(() => into(keep), [into, keep]);
  return null;
}
