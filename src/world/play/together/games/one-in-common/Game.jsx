import Race from "./Race.jsx";
import Trial from "./Trial.jsx";
import "./common.css";

// one in common: a live race or an async time trial, chosen in the
// lobby. Rules: shared/duo/one-in-common.js.
export default function Game({ duo }) {
  if (!duo.view) return null;
  return duo.view.mode === "trial" ? <Trial duo={duo} /> : <Race duo={duo} />;
}
