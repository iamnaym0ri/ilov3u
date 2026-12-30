// The room under the shelf the two of them sit on: papered with little moons in the evening, and once they sit down to play the light
// goes out and there's only the table, in the dark. The window, the candles and the racks are the game's own.
import { useBoards, useMoonPaper } from "./night-art.jsx";
import "./hush.css";

export default function NightRoom({ state }) {
  const lit = state === "lobby" || state === "making";
  return (
    <div className="bo-hu-room" style={{ ...useBoards(), ...useMoonPaper() }}>
      <div className="bo-hu-room__night" />
      <div className="bo-hu-room__evening" data-out={!lit || undefined} />
    </div>
  );
}
