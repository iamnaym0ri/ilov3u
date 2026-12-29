import { At, Finger, Scene, pick, u } from "../../demo.jsx";
import { Face } from "../../Players.jsx";
import Dial, { dialPoint } from "./Dial.jsx";
import "./between.css";

// Somewhere between on its start page: a clue, a needle dragged to where it sits, and the hidden spot
// swings in under it.
const W = 236;
const TARGET = 74;

export default function Demo({ duo }) {
  const me = duo?.me ?? "a";
  const them = me === "a" ? "b" : "a";
  return (
    <Scene beats={[500, 1300, 420, 700, 800, 2500, 420]} rest={5}>
      {(beat) => {
        const value = pick(beat, [0, 50], [3, 62], [4, 72]);
        const [x, y] = dialPoint(value, 82);
        return (
          <>
            <At x={62} y={44} style={{ "--face": u(32) }}>
              <Face owner={them} />
            </At>
            <At x={beat ? 178 : 130} y={43} s={beat ? 1 : 0.3} o={beat ? 1 : 0} ms={460} ease="var(--pop)">
              <span className="sb-show__say" data-owner={them}>“a cat in a box”</span>
            </At>
            <At x={160} y={146} w={W} h={(W * 122) / 220} className="sb sb-show">
              <Dial colors={["#a9d3f5", "#f7b3b0"]} target={beat >= 5 ? TARGET : null} swing={beat >= 5 ? "show" : null} value={value} owner={me} label="the dial" />
            </At>
            <At x={78} y={224}><span className="demo-word">cosy</span></At>
            <At x={240} y={224}><span className="demo-word">chaotic</span></At>
            <Finger x={42 + (x * W) / 220} y={146 - (W * 61) / 220 + (y * W) / 220} o={beat >= 2 && beat < 5 ? 1 : 0} down={beat === 3 || beat === 4} ms={600} />
          </>
        );
      }}
    </Scene>
  );
}
