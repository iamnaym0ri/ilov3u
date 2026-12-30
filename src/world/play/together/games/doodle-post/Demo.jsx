import { At, Finger, Scene } from "../../demo.jsx";
import Sketch from "../_draw/Sketch.jsx";
import { line, oval } from "../_draw/strokes.js";
import { useFibre } from "../_tables/paper.jsx";
import "./doodle.css";

// Doodle post on its start page: a doodle draws itself, and the word is spelled from the letters.
const CAT = [
  line(1, oval(500, 560, 285, 245, -0.62, 0.4), 620, 0),
  line(1, [[262, 420], [232, 170], [408, 330]], 240),
  line(1, [[592, 330], [768, 170], [738, 420]], 240),
  line(1, [[400, 520], [400, 556]], 90),
  line(1, [[600, 520], [600, 556]], 90),
  line(3, [[478, 630], [522, 630], [500, 652], [478, 630]], 130),
  line(1, [[500, 660], [470, 705], [425, 690]], 140),
  line(1, [[500, 660], [530, 705], [575, 690]], 140),
  line(0, [[290, 620], [120, 590]], 90, 60),
  line(0, [[290, 665], [130, 690]], 90, 60),
  line(0, [[710, 620], [880, 590]], 90, 60),
  line(0, [[710, 665], [870, 690]], 90, 60),
];
const TILES = [..."toance"];
const SPELL = [4, 2, 0]; // c, a, t
const tileAt = (i) => ({ x: 160 + (i - 2.5) * 38, y: 221 });
const slotAt = (i) => ({ x: 160 + (i - 1) * 34, y: 185 });

export default function Demo() {
  const paper = useFibre();
  return (
    <Scene beats={[3300, 480, 480, 480, 1900, 420]} rest={4}>
      {(beat) => {
        const placed = Math.min(3, beat);
        return (
          <>
            <At x={160} y={87} w={148} h={148}>
              <Sketch className="doodle-show" strokes={CAT} mode={beat === 4 && matchMedia("(prefers-reduced-motion: reduce)").matches ? "still" : "replay"} height={975} label="a doodle of a cat" />
            </At>
            {SPELL.map((_, i) => (
              <At key={i} {...slotAt(i)} w={30} h={31}>
                <span className="doodle-show__blank" />
              </At>
            ))}
            {TILES.map((letter, i) => {
              const nth = SPELL.indexOf(i);
              const down = nth >= 0 && nth < placed;
              return (
                <At key={letter} {...(down ? slotAt(nth) : tileAt(i))} y={down ? slotAt(nth).y - (beat === 4 ? 3 : 0) : 221} w={32} h={30} s={beat === 4 && down ? 1.12 : 1} o={beat === 4 && !down ? 0.35 : 1} ms={340} ease="var(--pop)" wait={beat === 4 && down ? nth * 60 : 0}>
                  <span className="doodle-show__tile" style={paper} data-right={(beat === 4 && down) || undefined}>{letter}</span>
                </At>
              );
            })}
            <Finger {...(beat > 0 && beat < 4 ? { ...tileAt(SPELL[beat - 1]), o: 1 } : { x: 280, y: 250, o: 0 })} ms={300} />
          </>
        );
      }}
    </Scene>
  );
}
