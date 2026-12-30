import { At, Finger, Scene, pick, u } from "../../demo.jsx";
import { Face } from "../../Players.jsx";
import { Bloom } from "../_words/Bloom.jsx";
import { useCards } from "./field-art.jsx";
import "./whisper.css";

// Whisper grid on its start page: a word is whispered, the other one plants two cards, and they bloom.
const WORDS = ["bus", "moon", "sofa", "dolphin", "tree", "candle", "sheep", "sock", "milk"];
const TWO = [1, 5];
const spot = (i) => ({ x: 62 + (i % 3) * 98, y: 112 + Math.floor(i / 3) * 46 });

export default function Demo({ duo }) {
  const them = duo?.me === "b" ? "a" : "b", art = useCards();
  return (
    <Scene beats={[700, 1500, 650, 550, 700, 550, 2300, 420]} rest={6}>
      {(beat) => (
        <>
          <At x={72} y={44} style={{ "--face": u(34) }}>
            <Face owner={them} />
          </At>
          <At x={beat ? 172 : 120} y={42} s={beat ? 1 : 0.3} o={beat ? 1 : 0} ms={480} ease="var(--pop)">
            <span className="wg-show__say" data-owner={them}>“midnight”</span>
          </At>
          {WORDS.map((word, i) => {
            const nth = TWO.indexOf(i);
            const on = nth >= 0 && beat >= (nth ? 5 : 3);
            const grown = nth >= 0 && beat >= 6;
            return (
              <At key={word} {...spot(i)} y={spot(i).y - (on && !grown ? 5 : 0)} w={90} h={38} r={on && !grown ? -2 : 0} ms={260} ease="var(--pop)" style={{ zIndex: on ? 2 : 0 }}>
                <span className="wg-show__card" style={art} data-drawn={art ? "" : undefined} data-on={(on && !grown) || undefined} data-grown={grown || undefined}>
                  {word}
                  {grown && <Bloom tone={them === "a" ? 0 : 1} />}
                </span>
              </At>
            );
          })}
          <Finger {...pick(beat, [0, { x: 250, y: 260, o: 0 }], [2, { ...at(1), o: 1 }], [4, { ...at(5), o: 1 }], [6, { x: 270, y: 250, o: 0 }])} down={beat === 3 || beat === 5} />
        </>
      )}
    </Scene>
  );
}
const at = (i) => ({ x: spot(i).x + 22, y: spot(i).y + 12 });
