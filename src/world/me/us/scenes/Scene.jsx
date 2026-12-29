// What lives behind the two of them at the top of the Us page: snow that falls, petals, fireflies. Quiet on purpose: a
// dozen small things at most, each one layer that only moves and fades, always behind their faces and their words, and a
// little of it that has settled on the edge of the card below (`Settled`). It stands still off the screen and for whoever
// asked for less motion.
import { Fragment, memo, useRef } from "react";
import { useResting } from "../../../../shared/resting.js";
import { sceneOf } from "./list.js";
import { MORE, MORE_SAMPLES, MORE_SETTLED } from "./more.jsx";
import "./moves.css";
import "./scenes.css";
import "./moreMoves.css";
import "./more.css";

const HEART = "M12 20.4C5.6 16 2.8 12.7 2.8 9.1 2.8 6.3 4.9 4.3 7.5 4.3c1.8 0 3.5 1 4.5 2.7 1-1.7 2.7-2.7 4.5-2.7 2.6 0 4.7 2 4.7 4.8 0 3.6-2.8 6.9-9.2 11.3Z";
const svg = (box, inner) => (
  <svg viewBox={box} focusable="false">
    {inner}
  </svg>
);
const Star = () => svg("0 0 24 24", <path d="M12 1.6c.9 6.3 4.1 9.5 10.4 10.4-6.3.9-9.5 4.1-10.4 10.4C11.1 16.1 7.9 12.9 1.6 12 7.9 11.1 11.1 7.9 12 1.6Z" />);
const Flake = () =>
  svg(
    "0 0 24 24",
    <g fill="none" stroke="var(--c1)" strokeWidth="1.9" strokeLinecap="round">
      {[0, 60, 120].map((turn) => (
        <path key={turn} transform={`rotate(${turn} 12 12)`} d="M12 2.5v19M9.5 4.9 12 7.3l2.5-2.4M9.5 19.1 12 16.7l2.5 2.4" />
      ))}
    </g>,
  );
const Petal = () => svg("0 0 24 24", (
  <>
    <path fill="var(--c1)" d="M12 22C5 17.5 3.6 9.7 7.6 3.2c1.5.3 3.1 1.2 4.4 2.7 1.3-1.5 2.9-2.4 4.4-2.7C20.4 9.7 19 17.5 12 22Z" />
    <path fill="none" stroke="var(--c2)" strokeWidth="1.3" strokeLinecap="round" d="M12 19c-.7-3.2-.7-6 0-8.6" />
  </>
));
const Leaf = () => svg("0 0 24 24", (
  <>
    <path fill="var(--c1)" d="M4.2 19.8C2.4 10.8 8 3.6 20.4 3.6c.6 12.2-6.6 18-15.2 15.4Z" />
    <path fill="none" stroke="var(--c2)" strokeWidth="1.4" strokeLinecap="round" d="M2.8 21.6 14.5 9.6M8.6 15.6l-.5-4.3M8.6 15.6l4.5.5" />
  </>
));
const Wing = ({ side }) => svg("0 0 14 22", (
  <g transform={side === "right" ? "translate(14 0) scale(-1 1)" : undefined}>
    <path fill="var(--c1)" d="M14 11.4C12.6 5 8 .9 3.6 1.3-.3 1.7-.1 7.5 3 10.2c2.6 2.2 7.4 2.3 11 1.2Z" />
    <path fill="var(--c2)" d="M14 11.2c-3.8-.3-8.2.7-9.5 3.6-1.3 3 .9 6.3 3.6 5.9 3.2-.5 5.3-4.7 5.9-9.5Z" />
    <circle cx="5" cy="5.6" r="1.5" fill="#fff" opacity=".75" />
  </g>
));
const Butterfly = () => (
  <>
    <i className="us-sc-wing" data-side="left"><Wing side="left" /></i>
    <i className="us-sc-wing" data-side="right"><Wing side="right" /></i>
    <b />
  </>
);
const Heart = () => svg("0 0 24 24", <path fill="var(--c1)" d={HEART} />);

/** Spread out so that no two stand together: the places are always the same ones. */
const spread = (many, make) => Array.from({ length: many }, (_, i) => make(i, (i * 0.7549 + 0.13) % 1, (i * 0.5698 + 0.37) % 1));
/** Three depths: the small far ones slow and faint, the near ones bigger. */
const DEEP = [[0.62, 1.35, 0.7], [0.82, 1.12, 0.85], [1.08, 0.92, 1]];
const flow = (many, how, size, seconds, Art, tones = 1) =>
  spread(many, (i, across, late) => {
    const [scale, slow, seen] = DEEP[i % 3];
    const lasts = (seconds + (i % 4) * 0.9) * slow;
    return { x: 3 + across * 91, w: size * scale, how: `${how}-${i % 3}`, lasts, late: late * lasts, seen, tone: i % tones, Art };
  });
const BITS = {
  snow: [...flow(11, "us-sc-snow", 9, 13, null), ...flow(3, "us-sc-snow", 17, 15, Flake).map((bit, i) => ({ ...bit, x: [16, 55, 84][i], late: [2, 9, 14][i], w: [15, 17, 13][i] }))],
  hearts: flow(10, "us-sc-rise", 17, 13, Heart, 3),
  petals: flow(10, "us-sc-flutter", 15, 14, Petal, 2),
  leaves: flow(8, "us-sc-flutter", 19, 14, Leaf, 3),
  bubbles: flow(9, "us-sc-rise", 26, 15, null),
  fireflies: spread(9, (i, across, down) => ({ x: 5 + across * 88, y: 40 + down * 330, w: 7 + (i % 3) * 2, how: `us-sc-wander-${i % 3}`, lasts: 17 + (i % 4) * 3, late: i * 2.3, blink: 3.4 + (i % 3) * 0.9, seen: 1 })),
  butterflies: [
    { x: 24, y: 58, w: 25, how: "us-sc-flit-0", lasts: 19, late: 3, tone: 0, seen: 1, Art: Butterfly },
    { x: 71, y: 168, w: 20, how: "us-sc-flit-1", lasts: 23, late: 9, tone: 1, seen: 1, Art: Butterfly },
    { x: 46, y: 276, w: 17, how: "us-sc-flit-0", lasts: 27, late: 16, tone: 2, seen: 0.9, Art: Butterfly },
  ],
  stars: [
    ...spread(17, (i, across, down) => ({ x: 3 + across * 93, y: 14 + down * 300, w: [6, 9, 13][i % 3], blink: i % 2 ? 0 : 3.8 + (i % 5) * 0.8, late: i * 0.9, seen: [0.6, 0.8, 1][i % 3], Art: Star })),
    { x: 72, y: 34, w: 74, how: "shoot", lasts: 15, late: 11, seen: 1 },
  ],
};

const Bit = ({ bit, still }) => (
  <i
    className="us-sc-bit"
    data-how={bit.how}
    data-tone={bit.tone}
    data-art={bit.Art ? undefined : ""}
    style={{
      left: `${bit.x.toFixed(1)}%`,
      ...(bit.y != null ? { top: `${Math.round(bit.y)}px` } : {}),
      width: `${bit.w.toFixed(1)}px`,
      "--seen": bit.seen,
      ...(still ? {} : { animation: [bit.how && `${bit.how === "shoot" ? "us-sc-shoot" : bit.how} ${bit.lasts.toFixed(1)}s linear -${bit.late.toFixed(1)}s infinite`, bit.blink && `us-sc-blink ${bit.blink.toFixed(1)}s ease-in-out -${bit.late.toFixed(1)}s infinite`].filter(Boolean).join(", ") || undefined }),
    }}
  >
    {bit.Art ? <bit.Art /> : null}
  </i>
);

/** The scene itself, behind whatever stands in the same place. */
export const Scene = memo(function Scene({ scene }) {
  const box = useRef(null);
  useResting(box);
  const key = sceneOf(scene);
  return (
    <div ref={box} className="us-sc" aria-hidden="true">
      {key && (
        <div key={key} className="us-sc-in" data-sc={key}>
          {MORE[key] ?? BITS[key].map((bit, i) => <Bit key={i} bit={bit} />)}
        </div>
      )}
    </div>
  );
});

/** A still, small picture of a scene, to choose it by. */
export const SceneSample = memo(function SceneSample({ scene }) {
  const key = sceneOf(scene);
  if (!key) return <span className="us-sc-sample" />;
  if (MORE_SAMPLES[key]) return <span className="us-sc-sample us-sc-in" data-sc={key}>{MORE_SAMPLES[key]}</span>;
  const few = { butterflies: 2, stars: 9 }[key] ?? 6;
  const at = key === "butterflies" ? [[20, 44], [60, 18]] : [[14, 20], [70, 16], [42, 52], [86, 56], [22, 68], [56, 14], [6, 48], [34, 22], [62, 74]];
  return (
    <span className="us-sc-sample us-sc-in" data-sc={key}>
      {BITS[key].slice(0, few).map((bit, i) => (
        <Bit key={i} still bit={{ ...bit, x: at[i][0], y: (at[i][1] / 100) * 66 - 4, w: bit.w * (key === "butterflies" ? 1.3 : key === "bubbles" ? 0.62 : 0.85) }} />
      ))}
    </span>
  );
});

// What came down (or sat down) and stays on the edge of the card.
const Snowed = ({ w, d }) => (
  <svg width={w} height="15" viewBox={`0 0 ${w} 15`} focusable="false">
    <path d={d} />
  </svg>
);
const SETTLED = {
  snow: (
    <>
      <i style={{ left: 16, bottom: -4 }}><Snowed w={118} d="M2 12.5C5 7.6 13 8.6 19 6.2 27 2.9 37 2.2 46 4.8c7 2 12-.6 20 .5 9 1.3 13 4.6 22 4.3 10-.3 20 .2 28 3.2.8 1.4-1 2.2-3 2.2H6c-3 0-4.7-1-4-2.5Z" /></i>
      <i style={{ right: 18, bottom: -4 }}><Snowed w={78} d="M2 13c4-4.6 11-3 18-5.6 8-3 16-3.4 24-.6 8 2.7 18 2 32 6.2.7 1.3-1 2-3 2H5c-2.6 0-3.7-.8-3-2Z" /></i>
    </>
  ),
  hearts: (
    <>
      <i data-tone="0" style={{ left: 30, bottom: -3, width: 17, rotate: "-14deg" }}><Heart /></i>
      <i data-tone="1" style={{ left: 45, bottom: -3, width: 12, rotate: "12deg" }}><Heart /></i>
    </>
  ),
  petals: (
    <>
      <i data-tone="0" style={{ left: 34, bottom: -5, width: 15, rotate: "78deg" }}><Petal /></i>
      <i data-tone="1" style={{ left: 50, bottom: -4, width: 12, rotate: "-64deg" }}><Petal /></i>
      <i data-tone="0" style={{ right: 46, bottom: -5, width: 14, rotate: "104deg" }}><Petal /></i>
    </>
  ),
  leaves: (
    <>
      <i data-tone="0" style={{ left: 28, bottom: -5, width: 20, rotate: "38deg" }}><Leaf /></i>
      <i data-tone="1" style={{ left: 47, bottom: -4, width: 15, rotate: "-20deg" }}><Leaf /></i>
      <i data-tone="2" style={{ right: 40, bottom: -5, width: 18, rotate: "30deg" }}><Leaf /></i>
    </>
  ),
  butterflies: <i className="us-sc-sits" data-tone="1" style={{ left: 40, bottom: 0, width: 17 }}><Butterfly /></i>,
  fireflies: <i className="us-sc-sits" data-lit="" style={{ right: 56, bottom: 0, width: 8 }} />,
  stars: <i data-tone="0" style={{ left: 36, bottom: -2, width: 14, rotate: "14deg" }}><Star /></i>,
  bubbles: (
    <>
      <i data-ball="" style={{ left: 32, bottom: -1, width: 20 }} />
      <i data-ball="" style={{ left: 50, bottom: -1, width: 12 }} />
    </>
  ),
};
export const Settled = memo(function Settled({ scene }) {
  const box = useRef(null);
  useResting(box);
  const key = sceneOf(scene);
  const what = key && (SETTLED[key] ?? MORE_SETTLED[key]);
  return <span ref={box} className="us-sc-settled" data-sc={key ?? undefined} aria-hidden="true">{what && <Fragment key={key}>{what}</Fragment>}</span>;
});
