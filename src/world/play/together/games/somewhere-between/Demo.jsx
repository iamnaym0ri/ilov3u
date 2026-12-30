import { At, Finger, Scene, pick, u } from "../../demo.jsx";
import { Face } from "../../Players.jsx";
import Dial, { dialPoint } from "./Dial.jsx";
import "./between.css";

// Somewhere between on its start page: a clue, a needle dragged to where it sits, and the fan folds
// away from the hidden spot.
const W = 214;
const H = (W * 222) / 300;
const TARGET = 74;

export default function Demo({ duo }) {
  const me = duo?.me ?? "a";
  const them = me === "a" ? "b" : "a";
  return (
    <Scene beats={[500, 1300, 420, 700, 800, 2500, 420]} rest={5}>
      {(beat) => {
        const value = pick(beat, [0, 50], [3, 62], [4, 72]);
        const [x, y] = dialPoint(value, 87);
        return (
          <>
            <At x={62} y={34} style={{ "--face": u(32) }}>
              <Face owner={them} />
            </At>
            <At x={beat ? 178 : 130} y={34} s={beat ? 1 : 0.3} o={beat ? 1 : 0} ms={460} ease="var(--pop)">
              <span className="sb-show__say" data-owner={them}>“a cat in a box”</span>
            </At>
            <At x={160} y={148} w={W} h={H} className="sb-show">
              <Dial colors={["#a9d3f5", "#f7b3b0"]} target={TARGET} open={beat >= 5} value={value} owner={me} ends={{ left: "cosy", right: "chaotic" }} label="the dial" />
            </At>
            <Finger x={160 - W / 2 + (x * W) / 300} y={148 - H / 2 + (y * W) / 300} o={beat >= 2 && beat < 5 ? 1 : 0} down={beat === 3 || beat === 4} ms={600} />
          </>
        );
      }}
    </Scene>
  );
}
