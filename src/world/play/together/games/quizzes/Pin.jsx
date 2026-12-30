import { Painted } from "../../../games/_solo/paint.jsx";
import { PinArt } from "./cork-art.jsx";
import "./pin.css";

/** A drawing pin seen from the front, light from above left. */
export const Pin = ({ tone = "red", className = "" }) => (
  <Painted now id={`quiz:pin:${tone}`} box={[0, 0, 26, 28]} width={24} className={`bo-pin ${className}`.trim()} style={{ width: null, height: null }}><PinArt tone={tone} /></Painted>
);
