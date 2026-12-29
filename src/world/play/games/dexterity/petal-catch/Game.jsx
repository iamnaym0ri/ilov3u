import GameShell from "../_kit/GameShell.jsx";
import Watchers from "../_kit/Watchers.jsx";
import { createEngine } from "./engine.js";

const HUD = [
  { name: "score", initial: "0", label: "petals", one: "petal", hop: true },
  { name: "lives", kind: "hearts", initial: "3" },
  { name: "streak", className: "dex-combo" },
];
const FIRST = { text: "slide to catch the petals", at: 0.6, hand: { move: "right", x: 0.5, y: 0.8 } };

// The round's report for the server, which gives the stickers it earns (phase 7a).
const report = (result) => ({ score: Math.round(result.score), caught: result.caught, streak: result.bestStreak });
const over = (result) => ({
  count: result.score,
  unit: result.score === 1 ? "petal" : "petals",
  line: result.bestStreak >= 5 ? `${result.bestStreak} in a row without a miss` : "a soft little handful",
});

export default function Game({ onFinish }) {
  return (
    <GameShell
      id="petal-catch"
      rules={
        <>
          <p>slide anywhere: the basket follows your finger.</p>
          <p>stars are worth five, a heart gives a heart back.</p>
          <p>keep away from the burrs. three of them and the round is done.</p>
        </>
      }
      first={FIRST}
      hud={HUD}
      createEngine={createEngine}
      scene={Watchers}
      report={report}
      over={over}
      onFinish={onFinish}
    />
  );
}
