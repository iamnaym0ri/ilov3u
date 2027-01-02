// The four beds side by side on a long shelf, each with its name on it: a tap, and it has to be tried at once (PetStage.jsx `bed`).
import { haptic } from "../../../lib/native.js";
import { BEDS } from "../../../lib/petWear.js";
import { Paw } from "../Note.jsx";
import { BedPicture } from "./Nook.jsx";
import "./home.css";

const SHORT = { wicker: "willow", round: "soft", house: "house", box: "box" };
export default function BedShelf({ value, name, onPick }) {
  return (
    <div className="ph-beds" role="radiogroup" aria-label="its bed">
      {Object.entries(BEDS).map(([key, words]) => (
        <button key={key} type="button" role="radio" aria-checked={value === key} aria-label={words} onClick={() => (haptic("selection"), onPick(key))}>
          <span className="ph-beds__one">
            <BedPicture bed={key} name={name} warm={false} scale={0.63} />
          </span>
          <span className="ph-beds__says">
            {value === key && <Paw size={10} />}
            {SHORT[key]}
          </span>
        </button>
      ))}
    </div>
  );
}
