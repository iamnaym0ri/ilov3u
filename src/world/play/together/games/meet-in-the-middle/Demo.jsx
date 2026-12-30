import { At, Scene, pick } from "../../demo.jsx";
import { Bloom } from "./Game.jsx";
import { useFibre } from "../_tables/paper.jsx";
import "./middle.css";

// Meet in the middle on its start page: two words, then two nearer ones, then the same one, twice.
const STEPS = [
  ["sea", "mountain"],
  ["island", "river"],
  ["waterfall", "waterfall"],
];

export default function Demo({ duo }) {
  const me = duo?.me ?? "a", paper = useFibre();
  const sides = [me, me === "a" ? "b" : "a"];
  return (
    <Scene beats={[500, 1500, 1500, 1300, 2300, 420]} rest={4}>
      {(beat) => (
        <>
          {STEPS.map((words, i) =>
            words.map((word, side) => {
              const there = beat > i;
              const past = beat > i + 1;
              const met = beat >= 4 && i === 2;
              const left = side === 0 ? -1 : 1;
              const y = met ? 150 : past ? pick(beat, [2, 74], [3, 38 + i * 44]) : there ? [100, 126, 150][i] : 214;
              return (
                <At key={word + side} x={160 + left * (met ? 10 : there ? [84, 76, 78][i] : 22)} y={y} w={i === 2 ? 118 : 108} h={42} s={met ? 0.7 : there ? (past ? 0.86 : 1) : 0.4} o={met || !there ? 0 : past ? 0.8 : 1} ms={560} wait={there && !past && !met ? side * 90 : 0}>
                  <span className="mim-show" style={paper} data-owner={sides[side]}>
                    {word}
                  </span>
                </At>
              );
            }),
          )}
          {beat >= 4 && (
            <At x={160} y={158} w={170} h={150} className="mim-show--bloom">
              <Bloom word="waterfall" />
            </At>
          )}
        </>
      )}
    </Scene>
  );
}
