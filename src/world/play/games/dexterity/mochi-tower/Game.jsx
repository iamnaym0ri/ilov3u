import { useRef } from "react";
import GameShell from "../_kit/GameShell.jsx";
import { createEngine } from "./engine.js";
import Scene, { useMarks } from "./Scene.jsx";

const HUD = [
  { name: "score", label: "tall", initial: "0", hop: true },
  { name: "lives", kind: "hearts", initial: "3" },
  { name: "combo", className: "dex-combo" },
];
const FIRST = { text: "tap to let it go", at: 0.6, hand: { move: "tap", x: 0.62, y: 0.68 } };

// The round's report for the server, which gives the stickers it earns (phase 7a).
const report = (result) => ({ score: Math.round(result.score), floors: result.floors, combo: result.bestCombo });
const over = (result) => ({
  count: result.floors,
  unit: "mochi tall",
  line: result.perfects > 0 ? `${result.perfects} right in the middle` : "a cosy little tower",
});

export default function Game({ onFinish }) {
  const marks = useMarks(useRef(null));
  const settings = useRef({ marks }).current;
  return (
    <GameShell
      id="mochi-tower"
      settings={settings}
      rules={
        <>
          <p>tap anywhere to let the mochi go.</p>
          <p>right in the middle is perfect, and it lines itself up.</p>
          <p>three tumbles and the tower is done.</p>
        </>
      }
      first={FIRST}
      hud={HUD}
      createEngine={createEngine}
      scene={Scene}
      report={report}
      over={over}
      onFinish={onFinish}
    />
  );
}
