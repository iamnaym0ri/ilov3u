import { useState } from "react";
import { PANEL } from "../../../../../../shared/duo/folded-monsters.js";
import { At, Scene } from "../../demo.jsx";
import { line, oval } from "../_draw/strokes.js";
import { Unfold } from "./Game.jsx";
import "./fold.css";

// Folded monsters on its start page: a folded paper opens, fold by fold, on a creature neither of you
// planned, and gets its two names.
const H = PANEL;
const dot = (kit, x, y) => line(kit, [[x, y], [x + 4, y + 4]]);
const PARTS = [
  [
    line(5, oval(500, 380, 270, 230)),
    line(5, [[340, 200], [250, 60], [410, 160]]),
    line(5, [[660, 200], [750, 60], [590, 160]]),
    line(1, oval(500, 350, 88, 88)),
    dot(1, 512, 356),
    line(3, oval(500, 470, 110, 60, 0.05, 0.45, 12)),
    line(1, [[440, 515], [452, 548], [470, 526]]),
    line(5, [[430, 606], [420, H]]),
    line(5, [[570, 606], [580, H]]),
  ],
  [
    line(9, [[420, 0], [260, 150], [230, 420], [330, H]]),
    line(9, [[580, 0], [740, 150], [770, 420], [670, H]]),
    line(9, [[270, 190], [90, 90], [60, 220]]),
    line(9, [[730, 190], [910, 90], [940, 220]]),
    ...[[430, 220], [560, 300], [430, 420], [590, 500]].map(([x, y]) => line(3, oval(x, y, 34, 34))),
  ],
  [
    line(7, [[330, 0], [350, 300], [300, 560], [170, 600]]),
    line(7, [[670, 0], [650, 300], [700, 560], [830, 600]]),
    line(7, [[430, 120], [500, 210], [570, 120]]),
    line(7, [[500, 210], [500, 590], [440, 640], [560, 640]]),
    line(1, [[170, 600], [140, 640]]),
    line(1, [[830, 600], [860, 640]]),
  ],
];

export default function Demo({ duo }) {
  const me = duo?.me ?? "a";
  const them = me === "a" ? "b" : "a";
  return (
    <Scene beats={[3100, 700, 2300, 420]} rest={2}>
      {(beat) => (
        <>
          <At x={160} y={120} w={92} h={207} className="fold-show">
            <Paper />
          </At>
          <At x={62} y={beat >= 1 ? 76 : 90} r={-5} s={beat >= 1 ? 1 : 0.3} o={beat >= 1 ? 1 : 0} ms={480} ease="var(--pop)">
            <span className="fold-tag fold-tag--show" data-owner={me}>
              <strong>sir noodle</strong>
            </span>
          </At>
          <At x={262} y={beat >= 2 ? 158 : 172} r={4} s={beat >= 2 ? 1 : 0.3} o={beat >= 2 ? 1 : 0} ms={480} ease="var(--pop)">
            <span className="fold-tag fold-tag--show" data-owner={them}>
              <strong>big toes</strong>
            </span>
          </At>
        </>
      )}
    </Scene>
  );
}

/** It unfolds once a round, then lies still. */
function Paper() {
  const [play, setPlay] = useState(() => !matchMedia("(prefers-reduced-motion: reduce)").matches);
  return <Unfold parts={PARTS} play={play} onSettled={() => setPlay(false)} quiet />;
}
