import { useEffect, useMemo, useState } from "react";
import "./PaintMixer.css";

const toHex = (rgb) => `#${rgb.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
const Blob = ({ paint, big }) => (
  <svg viewBox="0 0 60 60" aria-hidden="true" style={{ "--paint": paint }} className={big ? "ez-mix__blob ez-mix__blob--big" : "ez-mix__blob"}>
    <path d="M31 4c12-1 24 7 25 21 1 15-8 30-25 31C15 57 4 46 4 31 4 15 16 5 31 4Z" />
    <path d="M15 24c2-7 7-11 13-12" />
  </svg>
);

/** Two paints and how much of each, mixed as paint does it (lib/paintMix.js): blue and yellow make green. `first`: the one in the hand. */
export default function PaintMixer({ palette, first, onUse }) {
  const [mixer, setMixer] = useState(null);
  const [failed, setFailed] = useState(false);
  const [two, setTwo] = useState(() => [first ?? palette[0], palette.find((paint) => paint !== first && paint !== "#ffffff") ?? palette[1]]);
  const [which, setWhich] = useState(1); // the one the next tap changes
  const [t, setT] = useState(0.5);
  useEffect(() => {
    import("../../lib/paintMix.js").then((code) => setMixer(code.default ?? code)).catch(() => setFailed(true));
  }, []);
  const [a, b] = two;
  const mixed = useMemo(() => (mixer ? toHex(mixer.lerp(a, b, t)) : null), [mixer, a, b, t]);
  const way = useMemo(() => (mixer ? [0, 0.2, 0.4, 0.6, 0.8, 1].map((x) => toHex(mixer.lerp(a, b, x))).join() : `${a},${b}`), [mixer, a, b]);
  const well = (i, label) => (
    <button type="button" className="ez-mix__well" aria-pressed={which === i} aria-label={label} onClick={() => setWhich(i)}>
      <Blob paint={two[i]} />
    </button>
  );
  return (
    <div className="ez-mix">
      <div className="ez-mix__top">
        {well(0, "the first paint")}
        <span className="ez-mix__sign" aria-hidden="true">+</span>
        {well(1, "the second paint")}
        <span className="ez-mix__sign" aria-hidden="true">=</span>
        <Blob paint={mixed ?? "transparent"} big />
      </div>
      <input type="range" min="0" max="100" value={Math.round(t * 100)} aria-label="more of the first, or of the second" style={{ "--ez-way": way }} onChange={(event) => setT(Number(event.target.value) / 100)} />
      <div className="ez-mix__paints">
        {palette.map((paint) => (
          <button key={paint} type="button" aria-label={`paint ${paint}`} aria-pressed={two[which] === paint} style={{ "--paint": paint }} onClick={() => setTwo((had) => had.map((each, i) => (i === which ? paint : each)))} />
        ))}
      </div>
      <button type="button" className="ez-act ez-mix__use" disabled={!mixed} onClick={() => onUse(mixed)}>
        {failed ? "it didn’t open. try again?" : "paint with this"}
      </button>
    </div>
  );
}
