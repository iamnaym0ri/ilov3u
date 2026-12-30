import { At, Finger, Scene } from "../../demo.jsx";
import { Back, Front, Piece } from "./Board.jsx";

// Four in a row on its start page: two pieces each, then the two moves that make four.
const X = (col) => 160 + (col - 3) * 26.29;
const Y = (row) => 61.4 + row * 26.24;
const SET = [["a", 2, 5], ["a", 3, 5], ["b", 3, 4], ["b", 2, 4]];
const FALL = "cubic-bezier(.45,0,1,.75)";

export default function Demo({ duo }) {
  const me = duo?.me ?? "a";
  const them = me === "a" ? "b" : "a";
  const mine = (owner) => (owner === "a" ? me : them);
  return (
    <Scene beats={[700, 520, 520, 700, 560, 620, 520, 560, 1700, 420]}>
      {(beat) => {
        const won = beat >= 8;
        return (
          <>
            <At x={160} y={127} w={200} h={171} className="four-show__back"><Back /></At>
            {SET.map(([owner, col, row]) => (
              <At key={`${col}${row}`} x={X(col)} y={Y(row)} w={23.5}><Piece owner={mine(owner)} /></At>
            ))}
            {/* Mine, carried over the columns and let go; theirs; and mine again. */}
            <At x={X(beat < 1 ? 5 : 4)} y={beat < 3 ? 26 : Y(5)} w={23.5} ms={beat < 3 ? 420 : 330} ease={beat < 3 ? "var(--move)" : FALL}><Piece owner={me} /></At>
            <At x={X(4)} y={beat < 5 ? 26 : Y(4)} o={beat < 4 ? 0 : 1} w={23.5} ms={300} ease={FALL}><Piece owner={them} /></At>
            <At x={X(beat < 6 ? 4 : 5)} y={beat < 7 ? 26 : Y(5)} o={beat < 6 ? 0 : 1} w={23.5} ms={beat < 7 ? 400 : 330} ease={beat < 7 ? "var(--move)" : FALL}><Piece owner={me} /></At>
            <At x={160} y={127} w={200} h={171} className="four-show__front"><Front /></At>
            {[2, 3, 4, 5].map((col, i) => (
              <At key={col} x={X(col)} y={Y(5)} w={23.5} s={won ? 1.22 : 0.9} o={won ? 1 : 0} wait={won ? i * 90 : 0} ease="var(--pop)" className="four-show__win"><Piece owner={me} ring /></At>
            ))}
            <Finger x={X(beat < 1 ? 5 : beat < 4 ? 4 : beat < 6 ? 4.6 : 5) + 7} y={beat < 4 || (beat >= 6 && beat < 8) ? 62 : 84} o={beat < 4 || (beat >= 6 && beat < 8) ? 1 : 0} down={(beat > 0 && beat < 3) || beat === 6} />
          </>
        );
      }}
    </Scene>
  );
}
