import { At, Scene } from "../../demo.jsx";
import { useBoards, useCards } from "./night-art.jsx";
import "./hush.css";

// Hush on its start page: two hands you can't see into, four numbers laid down in order, nobody says a word.
const CARDS = [
  { value: 8, mine: true, x: 128 },
  { value: 21, mine: false, x: 141 },
  { value: 46, mine: true, x: 192 },
  { value: 70, mine: false, x: 179 },
];
const Card = ({ owner, back, art, children }) => (
  <span className="hush-show__card" data-owner={owner} data-back={back || undefined} style={art}>
    {children}
  </span>
);

export default function Demo({ duo }) {
  const me = duo?.me ?? "a";
  const them = me === "a" ? "b" : "a";
  const art = { ...useCards(), ...useBoards() };
  return (
    <Scene beats={[900, 1000, 1000, 1150, 2000, 420]}>
      {(beat) => (
        <>
          <At x={160} y={120} w={306} h={232} className="hush-show" style={art} />
          {[[40, 40], [92, 22], [250, 60], [284, 30], [52, 150], [274, 160]].map(([x, y], i) => (
            <At key={i} x={x} y={y} w={3} o={(beat + i) % 3 ? 0.9 : 0.3} ms={900} style={{ borderRadius: "50%", background: "#fff6dd" }} />
          ))}
          {CARDS.map(({ value, mine, x }, i) => {
            const down = beat > i;
            return (
              <At key={value} x={down ? 160 + (i - 1.5) * 45 : x} y={down ? 120 : mine ? 200 : 40} w={42} h={58} r={down ? [-5, 3, -2, 4][i] : (x - 160) / 5 * (mine ? 1 : -1)} s={down ? 1.12 : mine ? 1 : 0.86} ms={520} style={{ zIndex: down ? i + 1 : 0 }}>
                <Card art={art} owner={mine ? me : them} back={!mine && !down}>{value}</Card>
              </At>
            );
          })}
        </>
      )}
    </Scene>
  );
}
