import { At, Finger, Scene } from "../../demo.jsx";
import { Bed } from "./Game.jsx";
import "./garden.css";

// Letter garden on its start page: a finger draws l-o-v-e over the letters, and it blooms.
const GRID = [..."sunalomtkiverhap"];
const PATH = [4, 5, 10, 11];
const WORD = PATH.map((at) => GRID[at]).join("");
const SIZE = 190;
const spot = (at) => ({ x: 160 + ((at % 4) - 1.5) * SIZE * 0.243, y: 139 + (Math.floor(at / 4) - 1.5) * SIZE * 0.243 });

export default function Demo({ duo }) {
  const me = duo?.me ?? "a";
  return (
    <Scene beats={[900, 420, 340, 340, 340, 420, 2300, 420]} rest={5}>
      {(beat) => {
        const drawn = beat && beat < 6 ? PATH.slice(0, Math.min(4, beat - 0)) : [];
        const done = beat >= 6;
        return (
          <>
            <At x={160} y={139} w={SIZE} className="garden-show">
              <span data-owner={me} style={{ display: "contents" }}>
                <Bed size={4} grid={GRID} path={drawn} glow={drawn.length > 2 ? "new" : null} growth={done ? GRID.map((_, at) => (PATH.includes(at) ? 3 : 0)) : null} />
              </span>
            </At>
            <At x={160} y={done ? 19 : 23} o={beat ? 1 : 0} ms={420} ease="var(--pop)">
              <span className="garden-show__word" data-owner={me}>
                {done ? WORD : WORD.slice(0, drawn.length)}
                {(done || drawn.length > 2) && <i>+{done || drawn.length > 3 ? 2 : 1}</i>}
              </span>
            </At>
            <Finger {...(beat && beat < 6 ? spot(drawn.at(-1)) : done ? { x: 262, y: 250 } : { x: 60, y: 240 })} ms={320} o={beat && beat < 6 ? 1 : 0} down={beat > 0 && beat < 6} />
          </>
        );
      }}
    </Scene>
  );
}
