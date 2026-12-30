import { At, Finger, Scene } from "../../demo.jsx";
import { Green, Water } from "./Garden.jsx";
import { PaperBoat, Star, Stone } from "./Pond.jsx";
import "./boats.css";

// Paper boats on its start page: three pebbles at their pond. Only water; a bonk; and the boat goes under.
const S = 36;
const X = (col) => 160 + (col - 3) * S;
const Y = (row) => 124 + (row - 2) * S;
const THROWS = [[1, 1], [3, 2], [4, 2]];
export default function Demo({ duo }) {
  const them = duo?.me === "b" ? "a" : "b";
  return (
    <Scene beats={[600, 420, 700, 420, 800, 420, 1900, 420]}>
      {(beat) => {
        const landed = (i) => beat >= 2 + i * 2;
        const aim = beat < 2 ? 0 : beat < 4 ? 1 : 2;
        return (
          <>
            <At x={160} y={124} w={S * 7} h={S * 5} className="pb-pond pb-pond--theirs" style={{ "--n": 7 }}>
              <span className="pb-pond__water" />
            </At>
            <At x={160} y={124} w={S * 7} h={S * 5} className="pb-show__stones" data-owner={them}>
              <Water wide={350} tall={250} theirs />
              <Green wide={350} tall={250} theirs />
            </At>
            {Array.from({ length: 35 }, (_, i) => (
              <At key={i} x={X(i % 7)} y={Y(Math.floor(i / 7))} w={5} className="pb-show__dot" />
            ))}
            <At x={X(3.5)} y={Y(2)} w={S * 2} h={S} o={beat >= 6 ? 0.95 : 0} s={beat >= 6 ? 1 : 0.7} r={beat >= 6 ? -5 : 4} ease="var(--pop)" data-owner={them}>
              <PaperBoat len={2} owner={them} face="sunk" />
            </At>
            {THROWS.map(([col, row], i) => (
              <At key={i} x={X(col)} y={Y(row)} w={i ? 26 : 30} o={landed(i) && !(beat >= 6 && i) ? 1 : 0} s={landed(i) ? 1 : 0.2} ease="var(--pop)" ms={300}>
                {i ? <Star /> : <Stone />}
              </At>
            ))}
            {THROWS.map(([col, row], i) => (
              <At key={`ring${i}`} x={X(col)} y={Y(row)} w={30} o={landed(i) ? 0 : beat === 1 + i * 2 ? 0.9 : 0} s={landed(i) ? 2 : 0.4} ms={620} className="pb-show__ring" />
            ))}
            {THROWS.map(([col, row], i) => (
              <At key={`stone${i}`} className="pb-show__pebble" x={beat >= 1 + i * 2 ? X(col) : 160} y={beat >= 1 + i * 2 ? Y(row) : 236} w={14} s={beat >= 1 + i * 2 ? 0.9 : 1.5} o={beat === 1 + i * 2 ? 1 : 0} ms={400} ease="cubic-bezier(.2,.7,.5,1)">
                <Stone dry />
              </At>
            ))}
            <Finger x={X(THROWS[aim][0]) + 6} y={Y(THROWS[aim][1]) + 9} down={beat % 2 === 1} o={beat < 6 ? 1 : 0} />
          </>
        );
      }}
    </Scene>
  );
}
