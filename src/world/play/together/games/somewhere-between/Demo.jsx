import { At, Finger, Scene, pick, u } from "../../demo.jsx";
import { Face } from "../../Players.jsx";
import Dial, { dialPoint } from "./Dial.jsx";
import "./between.css";

// Somewhere between on its start page: a clue, the ring slid to where it sits, and the spot lights up.
const W = 268;
const TARGET = 74;

export default function Demo({ duo }) {
  const me = duo?.me ?? "a";
  const them = me === "a" ? "b" : "a";
  return (
    <Scene beats={[500, 1300, 420, 700, 900, 3000, 420]} rest={5}>
      {(beat) => {
        const value = pick(beat, [0, 50], [3, 62], [4, 72]);
        const [x, y] = dialPoint(value, 146);
        return (
          <>
            <At x={160} y={112} w={W} h={(W * 204) / 360} className="sb-show">
              <Dial colors={["#6fb4f5", "#ff7fa6"]} target={TARGET} open={beat >= 5} value={value} owner={me} label="the lamp">
                <div className="sb-card" data-owner={them}>
                  <span className="sb-card__who">
                    <Face owner={them} />
                  </span>
                  <div className="sb-card__words">{beat > 0 && <q className="sb-clue">a cat in a box</q>}</div>
                </div>
              </Dial>
            </At>
            <At x={160} y={214} className="sb-show__ends" style={{ width: u(268) }}>
              <span>cosy</span>
              <span>chaotic</span>
            </At>
            <Finger x={160 - W / 2 + (x * W) / 360} y={112 - (W * 204) / 720 + (y * W) / 360} o={beat >= 2 && beat < 5 ? 1 : 0} down={beat === 3 || beat === 4} ms={600} />
          </>
        );
      }}
    </Scene>
  );
}
