import GameShell from "../_kit/GameShell.jsx";
import { createEngine } from "./engine.js";

const HUD = [
  { name: "score", label: "points", one: "point", initial: "0", hop: true },
  { name: "time", initial: "0:45", className: "dex-time" },
  { name: "combo", className: "dex-combo" },
];
const FIRST = { hand: { move: "tap", x: 0.5, y: 0.13 } };

// The round's report for the server, which gives the stickers it earns (phase 7a).
const report = (result) => ({ score: Math.round(result.score), boops: result.boops, missed: result.missed, woke: result.woke });
const over = (result) => ({
  count: result.score,
  unit: result.score === 1 ? "point" : "points",
  line:
    result.missed === 0 && result.boops > 0
      ? "not one of them left unbooped"
      : result.woke
        ? `${result.boops} booped, ${result.woke} woken from a nap`
        : `${result.boops} booped, and nobody woken`,
});

export default function Game({ onFinish }) {
  return (
    <GameShell
      id="boop-the-cats"
      ground="mint"
      rules={
        <>
          <p>tap a cat before it ducks back into its box.</p>
          <p>the big one needs two. the black one is quick and counts double.</p>
          <p>the one in the nightcap is asleep. let it be.</p>
        </>
      }
      first={FIRST}
      hud={HUD}
      createEngine={createEngine}
      report={report}
      over={over}
      onFinish={onFinish}
    />
  );
}
