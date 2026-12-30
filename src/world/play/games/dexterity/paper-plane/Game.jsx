import GameShell from "../_kit/GameShell.jsx";
import Scene from "./Scene.jsx";
import { createEngine } from "./engine.js";

const HUD = [
  { name: "score", initial: "0", label: "stamps", one: "stamp", hop: true },
  { name: "lives", kind: "hearts", initial: "3" },
  { name: "letters", label: "letters", one: "letter", hop: true },
];
const FIRST = { text: "hold to climb, let go to sink", at: 0.16, hand: { move: "tap", x: 0.68, y: 0.6 } };

// The round's report for the server, which gives the stickers it earns.
const report = (result) => ({ score: Math.round(result.score), letters: result.letters });
const over = (result) => ({
  count: result.score,
  unit: result.score === 1 ? "stamp" : "stamps",
  line: result.letters > 1 ? `${result.letters} letters delivered` : result.letters ? "one letter delivered" : "a pigeon will bring it the rest of the way",
});

export default function Game({ onFinish }) {
  return (
    <GameShell
      id="paper-plane"
      rules={
        <>
          <p>hold anywhere and the letter climbs. let go and it sinks.</p>
          <p>bring it to the other window, and they fold one back.</p>
          <p>warm air over a chimney lifts it. mind the cats.</p>
          <p>three bumps and it comes down. a heart smooths it out again.</p>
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
