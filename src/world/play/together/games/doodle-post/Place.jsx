// Doodle post's place: the window over the desk is open, and outside is the garden with the lane to the letterbox. In the evening the
// moon is up and a window over there is lit (drawn in post-art.jsx). The desk itself stands in Game.jsx (it's as high as each step needs it).
import { Still } from "../../../games/_solo/paint.jsx";
import { GardenArt, night } from "./post-art.jsx";

export default function Place() {
  const dark = night();
  return <Still id={`post:garden:${dark}`} box={[0, 0, 414, 896]} width={414} className="doodle-view" style={{ width: null, height: null }}><GardenArt dark={dark} /></Still>;
}
