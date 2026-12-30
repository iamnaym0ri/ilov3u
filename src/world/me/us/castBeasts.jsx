// The magic beasts (round 8): the baby dragon, the unicorn, the phoenix, the yeti, the little imp and the small ghost.
// Drawn on the same sheet as everyone in cast.jsx (100 by 92, the ground at 86, looking right), but each has a body of its
// own (`Body`), so manes, plumes and flames can lie in as many layers as they need. castBeasts.css moves them.
import { useId } from "react";
import { GLINT, HEART, INK, line, soft, thin } from "./castParts.jsx";
import "./critters.css";
import "./castBeasts.css";

const r = (n) => Math.round(n * 100) / 100;
const at = (x, y) => ({ transformOrigin: `${x}px ${y}px` });

// ---------- what long soft things are drawn with ----------
/** A smooth line on through all the points. */
const through = (p) =>
  p.slice(0, -1).map((b, i) => {
    const [a, c, d] = [p[i - 1] ?? b, p[i + 1], p[i + 2] ?? p[i + 1]];
    return `C${r(b[0] + (c[0] - a[0]) / 6)} ${r(b[1] + (c[1] - a[1]) / 6)} ${r(c[0] - (d[0] - b[0]) / 6)} ${r(c[1] - (d[1] - b[1]) / 6)} ${r(c[0])} ${r(c[1])}`;
  }).join("");
/** Points [x, y, half the width] made fine: with which way is "beside" at each. */
const fine = (p, n = 4) => {
  const out = [];
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, d] = [p[i - 1] ?? p[i], p[i], p[i + 1], p[i + 2] ?? p[i + 1]];
    for (let k = 0; k < n + (i === p.length - 2 ? 1 : 0); k++) {
      const t = k / n;
      const mix = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
      const go = (j) => 0.5 * (c[j] - a[j] + 2 * (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t + 3 * (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t);
      const [dx, dy] = [go(0), go(1)];
      const l = Math.hypot(dx, dy) || 1;
      out.push([mix(0), mix(1), Math.max(0, mix(2)), dy / l, -dx / l]);
    }
  }
  return out;
};
const beside = (list, k) => list.map(([x, y, w, nx, ny]) => [x + nx * w * k, y + ny * w * k]);
/** A tapering strand (a lock of hair, a horn, a tail) from its root round its tip and back; open at the root. */
const strand = (p) => {
  const all = fine(p);
  const [one, two] = [beside(all, 1), beside(all, -1).reverse()];
  return `M${r(one[0][0])} ${r(one[0][1])}${through(one)}${through(two)}`;
};
/** A line along a strand, `k` (-1 to 1) beside its middle, from share `a` to share `b` of it. */
const vein = (p, k = 0, a = 0, b = 1) => {
  const all = fine(p);
  const some = beside(all.slice(Math.round(a * (all.length - 1)), Math.round(b * (all.length - 1)) + 1), k);
  return `M${r(some[0][0])} ${r(some[0][1])}${through(some)}`;
};
/** Lines across a strand (a horn's rings), `lean` further along on its far side. */
const rings = (p, list, lean = 0) => {
  const all = fine(p, 10);
  const pick = (t, k) => { const [x, y, w, nx, ny] = all[Math.min(all.length - 1, Math.max(0, Math.round(t * (all.length - 1))))]; return [x + nx * w * k, y + ny * w * k]; };
  return list.map((t) => { const [a, b, c] = [pick(t, -1), pick(t + lean / 2 + 0.03, 0), pick(t + lean, 1)]; return `M${r(a[0])} ${r(a[1])}Q${r(b[0])} ${r(b[1])} ${r(c[0])} ${r(c[1])}`; }).join("");
};
/** Fur: valley, tip, valley, tip … clockwise (`way` -1: the other way round). The long side of every tuft is round, the short one
    hollow, so it hangs the way it was combed. */
const tufts = (p, way = 1) =>
  p.slice(0, -1).map(([x, y], i) => {
    const [u, v] = p[i + 1];
    const tip = i % 2 ? i : i + 1;
    const long = (a, b) => (p[a] && p[b] ? Math.hypot(p[a][0] - p[b][0], p[a][1] - p[b][1]) : 0);
    const s = (long(i, i + 1) >= (i < tip ? long(tip, tip + 1) : long(tip - 1, tip)) ? 0.24 : -0.1) * way;
    return `Q${r((x + u) / 2 + (v - y) * s)} ${r((y + v) / 2 - (u - x) * s)} ${u} ${v}`;
  }).join("");

const Strand = ({ p, fill, w = 2, ink = INK, shine, k = 0.35, a = 0.15, b = 0.72, sw = 1.8, children }) => (
  <>
    <path d={strand(p)} fill={fill} {...line} stroke={ink} strokeWidth={w} />
    {shine && <path d={vein(p, k, a, b)} {...soft} stroke={shine} strokeWidth={sw} />}
    {children}
  </>
);

// ---------- light ----------
const useName = () => `cb${useId().replace(/[^a-z0-9]/gi, "")}`;
/** A shape filled from one colour over into the next; `stops`: [share, colour, how solid]. */
const Shade = ({ d, from = [0, 0], to = [0, 92], stops, round, ...rest }) => {
  const id = useName();
  const list = stops.map(([o, c, s = 1]) => <stop key={o} offset={o} stopColor={c} stopOpacity={s} />);
  return (
    <>
      {round ? <radialGradient id={id} gradientUnits="userSpaceOnUse" cx={round[0]} cy={round[1]} r={round[2]}>{list}</radialGradient> : <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]}>{list}</linearGradient>}
      <path d={d} fill={`url(#${id})`} {...rest} />
    </>
  );
};
/** A soft light around a point. */
const Glow = ({ x, y, size, c, o = 0.9 }) => <Shade d={`M${x - size} ${y}a${size} ${size} 0 1 1 0 .01Z`} round={[x, y, size]} stops={[[0, c, o], [0.35, c, o * 0.55], [1, c, 0]]} />;

// ---------- parts ----------
/** Holds a pose: goes on from wherever it is when the pose changes (critterMoves.js). `role`: whose way it goes there (a lock of
    hair goes like an ear), `late`: how much after the body, in ms. */
const Part = ({ c, o, role, late, neck, children }) => <g className={c} data-p="" data-role={role} data-late={late} data-neck={neck && ""} style={at(...o)}>{children}</g>;
/** A light that is only there for a moment: it goes out from as bright as it was. */
const Spark = ({ c, o, children }) => <g className={`cb-spark ${c}`} data-p="" data-o="" style={at(...o)}>{children}</g>;
/** Its own small life. (It rests while the pose moves the part around it, and comes to rest softly.) */
const Life = ({ c, o, children }) => <g className={c} data-p="" data-role="bit" style={at(...o)}>{children}</g>;
/** What goes on and on, whatever it does. */
const Free = ({ c, o, children }) => <g className={c} style={at(...o)}>{children}</g>;

/** Eyes like jewels: dark above, lit from below. `iris`: [dark, middle, bright]. */
function Jewels({ eyes, iris, rx = 4.1, ry = 5.4, slit = false, lash = true, ink = INK, children }) {
  return (
    <g className="cr__open">
      <g className="cr__eyes" style={at((eyes[0][0] + eyes[1][0]) / 2, eyes[0][1] + 1)}>
        {eyes.map(([x, y], i) => {
          const [w, h] = [i ? rx * 0.9 : rx, ry];
          const out = i ? 1 : -1;
          return (
            <g key={x}>
              <ellipse cx={x} cy={y} rx={w} ry={h} fill={ink} />
              <Shade d={`M${r(x - w * 0.78)} ${r(y + h * 0.1)}a${r(w * 0.78)} ${r(h * 0.8)} 0 1 1 0 .01Z`} from={[x, y - h * 0.6]} to={[x, y + h * 0.9]} stops={[[0, iris[0]], [0.5, iris[1]], [1, iris[2]]]} />
              <ellipse cx={r(x + 0.2)} cy={r(y + 0.2)} rx={r(w * (slit ? 0.2 : 0.36))} ry={r(h * (slit ? 0.56 : 0.42))} fill={ink} />
              <path d={`M${r(x - w * 0.42)} ${r(y + h * 0.58)}Q${r(x)} ${r(y + h * 0.86)} ${r(x + w * 0.46)} ${r(y + h * 0.54)}`} {...soft} stroke="#fff" strokeWidth=".9" opacity=".55" />
              <ellipse cx={r(x - w * 0.3)} cy={r(y - h * 0.4)} rx={r(w * 0.38)} ry={r(h * 0.3)} fill="#fff" />
              <circle cx={r(x + w * 0.42)} cy={r(y + h * 0.28)} r={r(w * 0.18)} fill="#fff" />
              {lash && <path d={`M${r(x + out * w * 1.28)} ${r(y - h * 0.62)}Q${r(x + out * w * 0.95)} ${r(y - h * 0.72)} ${r(x + out * w * 0.7)} ${r(y - h * 0.74)}`} fill="none" {...line} stroke={ink} strokeWidth="1.7" />}
            </g>
          );
        })}
        {children}
      </g>
    </g>
  );
}
/** Shut in sleep, and laughing. */
function Lids({ eyes, w = 4.2, ink = INK }) {
  const lid = (from, up) => eyes.map(([x, y], i) => `M${r(x - (i ? w * 0.9 : w))} ${r(y + from)}q${r(i ? w * 0.9 : w)} ${r(w * up)} ${r((i ? w * 0.9 : w) * 2)} 0`).join("");
  return (
    <>
      <path className="cr__shut" d={lid(0.6, 0.95)} fill="none" {...line} stroke={ink} strokeWidth="2.2" />
      <path className="cr__glad" d={lid(2, -1.6)} fill="none" {...line} stroke={ink} strokeWidth="2.4" />
    </>
  );
}
const Cheeks = ({ list, c, o = 0.5 }) => (
  <g fill={c} opacity={o}>
    {list.map(([x, y, w = 3.4]) => <ellipse key={x} cx={x} cy={y} rx={w} ry={w * 0.62} />)}
  </g>
);
/** A laughing mouth around x, y. */
const Laugh = ({ x, y, s = 1, fang, turn = 0 }) => (
  <g className="cr__laugh" style={at(x, y + 1)}>
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>
      <path d="M-4.200 .2c2.600.8 5.800.8 8.400 0 0 4.200-1.800 6.400-4.200 6.400s-4.200-2.200-4.200-6.400Z" fill="#8f1c36" {...line} strokeWidth="1.600" />
      <path d="M-2.300 5.200c.8-2 3.800-2 4.600 0-1.300 1.600-3.300 1.600-4.600 0Z" fill="#f2788a" />
      {fang && <path d="M1.200 .9h2.100l-1 2.300Z" fill="#fff" />}
    </g>
  </g>
);

/** A leg with claws, standing at x: a thigh that comes out of the body, a slim ankle, a paw that turns in it. */
function ClawLeg({ k, x, top = 62, w = 10, fill, shade, toe, stride }) {
  const [a, b] = [r(x - w / 2), r(x + w / 2)];
  const back = k.startsWith("b"); // (bn, bf: a back leg)
  const d = back ? `M${r(a - 3)} ${top + 3}C${r(a - 4.4)} ${top + 9} ${r(a - 1)} ${top + 12.5} ${r(a + 0.4)} ${top + 15}L${r(a + 0.5)} 81H${r(b - 0.6)}L${r(b - 0.4)} ${top + 15}C${r(b + 2.6)} ${top + 11} ${r(b + 2.8)} ${top + 5} ${r(b + 0.6)} ${top}` : `M${r(a - 0.6)} ${top + 4}C${r(a - 0.4)} ${top + 9} ${r(a + 0.6)} ${top + 13} ${r(a + 0.3)} 81H${r(b - 0.6)}C${r(b - 0.8)} ${top + 14} ${r(b + 1)} ${top + 10} ${r(b + 0.8)} ${top + 4}`;
  const pivot = top + 2;
  return (
    <g className={`cr__leg cr__leg--${k}`} data-p="" style={{ ...at(x, pivot), "--a": `${r((Math.atan((stride * 0.62) / 2 / (86 - pivot)) * 180) / Math.PI)}deg` }}>
      <path d={d} fill={fill} {...line} />
      {shade && <path d={`M${r(a + 2)} ${top + 9}C${r(a + 2.4)} ${top + 12} ${r(a + 2.6)} ${top + 15} ${r(a + 2.4)} 79`} {...soft} stroke={shade} strokeWidth="2" />}
      <g className="cr2-paw" data-p="" style={at(x - 0.4, 80)}>
        <path d={`M${r(a + 0.4)} 79.500C${r(a - 1.2)} 83 ${r(a - 0.6)} 86 ${r(a + 2.6)} 86H${r(b + 3)}C${r(b + 6)} 86 ${r(b + 5.6)} 81.600 ${r(b + 2)} 80.600 ${r(b + 0.6)} 80.200 ${r(b - 0.2)} 79.800 ${r(b - 0.6)} 79`} fill={toe} {...line} />
        <path d={`M${r(b + 0.2)} 86.200l1.100-3 1.300 3ZM${r(b + 3.4)} 86l.6-2.700 1.700 2.200Z`} fill="#fff3cf" {...thin} strokeWidth="1.100" />
      </g>
    </g>
  );
}

// ---------- the small acts they do now and then (critterMoves.js says how to read them) ----------
const size = (n, m = n) => ({ wide: n, tall: m });
const ACTS = {
  /** The dragon: a tickle, a deep breath, and out comes a small flame. */
  sneeze: {
    ms: 2000, shut: [0.26, 0.6],
    torso: [[0.3, { turn: -2.4 }], [0.38, { x: -0.6, y: 1, turn: 2.6 }], [0.54, { turn: -0.6 }]],
    head: [[0.12, { y: -0.6, turn: -4 }], [0.18, { y: -0.4, turn: -3 }], [0.33, { x: -2, y: -2.2, turn: -14 }], [0.39, { x: 3, y: 3.4, turn: 11 }], [0.5, { x: 2.4, y: 2.4, turn: 8 }], [0.68, { y: -0.6, turn: -3 }], [0.82, { turn: 1 }]],
    ear: [[0.33, { turn: 10 }], [0.42, { turn: -16 }], [0.56, { turn: 6 }], [0.72, { turn: -2 }]],
    parts: [
      [".cb-wing", 20, [[0.32, { turn: 9 }], [0.41, { turn: -17 }], [0.56, { turn: 5 }], [0.74, { turn: -2 }]]],
      [".cb-tip", 40, [[0.32, { turn: 8 }], [0.42, { turn: -20 }], [0.56, { turn: 12 }], [0.74, { turn: -4 }]]],
      [".cb-puff", 0, [[0.365, { o: 0, ...size(0.2) }], [0.385, { o: 1, ...size(0.8) }], [0.44, { o: 1, x: 1, turn: -4, ...size(1.65) }], [0.51, { o: 1, x: 3, y: -2, turn: 5, ...size(1.2) }], [0.58, { o: 0, x: 6, y: -5, ...size(0.4) }]]],
      [".cb-smoke-ring", 0, [[0.56, { o: 0, ...size(0.3) }], [0.63, { o: 1, x: 1, y: -1, ...size(0.85) }], [0.8, { o: 1, x: 4, y: -7, turn: 8, ...size(1.05) }], [0.95, { o: 0, x: 7, y: -13, turn: 14, ...size(1.3) }]]],
    ],
  },
  /** The dragon opens its wings as wide as they go, and is very big for a moment. */
  spread: {
    ms: 2600, shut: [0.3, 0.64],
    torso: [[0.12, { y: 0.8, tall: 0.97 }], [0.34, { y: -1, turn: -3.6, tall: 1.02 }], [0.6, { y: -1, turn: -4 }], [0.8, { y: 0.6, tall: 0.985 }]],
    head: [[0.12, { y: 1.6, turn: 4 }], [0.34, { x: -1.6, y: -3.4, turn: -8 }], [0.6, { x: -1.6, y: -3.6, turn: -9 }], [0.8, { y: 1, turn: 2 }]],
    tail: [[0.14, { turn: 5 }], [0.4, { turn: -7 }], [0.62, { turn: -5 }], [0.84, { turn: 3 }]],
    parts: [[".cb-wing", 0, [[0.12, { turn: -12, wide: 0.92 }], [0.34, { turn: 13, ...size(1.12) }], [0.42, { turn: 9, ...size(1.1) }], [0.5, { turn: 13, ...size(1.12) }], [0.6, { turn: 10, ...size(1.1) }], [0.76, { turn: -13, wide: 0.93 }], [0.89, { turn: 3 }]]]],
  },
  /** The unicorn throws its mane back, lock after lock. */
  toss: {
    ms: 2100,
    ear: [[0.14, { turn: -8 }], [0.3, { turn: 9 }], [0.46, { turn: -6 }], [0.62, {}]],
    parts: [
      [".cb-neck", 0, [[0.15, { turn: 9 }], [0.33, { turn: -14 }], [0.48, { turn: 5 }], [0.63, { turn: -3 }], [0.8, { turn: 1 }]]],
      ...[1, 2, 3].map((n) => [`.cb-lock--${n}`, n * 45, [[0.15, { turn: -9 }], [0.33, { turn: 19 }], [0.5, { turn: -16 }], [0.66, { turn: 8 }], [0.84, { turn: -3 }]]]),
    ],
  },
  /** It scrapes the ground with one hoof, and something glitters there. */
  scrape: {
    ms: 2300, only: "stand",
    parts: [
      [".cr__leg--fn", 0, [[0.09, { turn: 2 }], [0.2, { y: -0.6, turn: -27 }], [0.3, { turn: -11 }], [0.42, { turn: 9 }], [0.54, { y: -0.6, turn: -27 }], [0.64, { turn: -11 }], [0.76, { turn: 9 }], [0.87, { y: -1, turn: 1 }]]],
      [".cr__leg--fn .cb-shank", 0, [[0.09, { turn: 6 }], [0.2, { turn: 54 }], [0.3, { turn: 3 }], [0.42, { turn: -4 }], [0.54, { turn: 54 }], [0.64, { turn: 3 }], [0.76, { turn: -4 }], [0.87, { turn: 18 }]]],
      [".cb-neck", 40, [[0.2, { turn: 6 }], [0.42, { turn: 11 }], [0.54, { turn: 7 }], [0.76, { turn: 11 }], [0.9, { turn: -2 }]]],
      [".cb-glim", 0, [[0.36, { o: 0, x: 24, ...size(0.6) }], [0.44, { o: 1, x: 21 }], [0.6, { o: 0.8, x: 20, y: -1.5 }], [0.72, { o: 1, x: 21 }], [0.94, { o: 0, x: 19, y: -5, ...size(0.8) }]]],
    ],
  },
  /** It shuts its eyes, and a star comes out of the horn. */
  star: {
    ms: 2700, shut: [0.2, 0.74],
    parts: [
      [".cb-neck", 0, [[0.14, { turn: 5 }], [0.36, { turn: -9 }], [0.68, { turn: -10 }], [0.84, { turn: 3 }]]],
      [".cb-star", 0, [[0.3, { o: 0, turn: -30, ...size(0.2) }], [0.42, { o: 1, turn: 8, ...size(2) }], [0.54, { o: 1, turn: 24, ...size(1.3) }], [0.66, { o: 1, turn: 40, ...size(1.75) }], [0.8, { o: 0, turn: 68, ...size(0.2) }]]],
    ],
  },
  /** The phoenix puts its feathers in order. */
  preen: {
    ms: 2900, shut: [0.28, 0.72],
    torso: [[0.12, { tall: 1.012 }], [0.32, { turn: -3 }], [0.64, { turn: -3.4 }], [0.84, { turn: 0.8 }]],
    head: [[0.11, { y: -1, turn: -4 }], [0.3, { x: -8, y: 8, turn: 27 }], [0.38, { x: -7.4, y: 7, turn: 22 }], [0.46, { x: -8.4, y: 8.4, turn: 28 }], [0.54, { x: -7.4, y: 7, turn: 22 }], [0.62, { x: -8.4, y: 8.4, turn: 28 }], [0.8, { y: -1.4, turn: -5 }], [0.9, { turn: 1 }]],
    parts: [
      [".cr__arm--near", 0, [[0.28, { turn: 20 }], [0.46, { turn: 25 }], [0.64, { turn: 20 }], [0.82, { turn: -5 }]]],
      [".cb-feather--1", 30, [[0.3, { turn: -9 }], [0.64, { turn: -9 }], [0.84, { turn: 3 }]]],
      [".cb-feather--3", 30, [[0.3, { turn: 9 }], [0.64, { turn: 9 }], [0.84, { turn: -3 }]]],
    ],
  },
  /** A small flare: it burns a little brighter, and is surprised itself. */
  flare: {
    ms: 1800,
    torso: [[0.16, { y: 0.6, ...size(1.035, 0.95) }], [0.33, { y: -1.4, ...size(0.99, 1.045) }], [0.5, { ...size(1.01, 0.985) }], [0.66, {}]],
    head: [[0.17, { y: 1.4, turn: 4 }], [0.35, { y: -1.4, turn: -6 }], [0.56, { turn: 1.4 }]],
    parts: [
      [".cb-crown", 0, [[0.17, { turn: -11 }], [0.34, { turn: 13, ...size(1.1) }], [0.54, { turn: 4 }], [0.74, { turn: -4 }]]],
      [".cr__arm--near", 0, [[0.16, { turn: -7 }], [0.33, { turn: 36 }], [0.5, { turn: 22 }], [0.72, { turn: -5 }]]],
      [".cb-flare", 0, [[0.2, { o: 0, ...size(0.4, 0.3) }], [0.33, { o: 0.8, lean: -3, ...size(0.78, 0.74) }], [0.42, { o: 0.75, lean: 4, ...size(0.74, 0.7) }], [0.52, { o: 0.6, lean: -3, ...size(0.76, 0.8) }], [0.72, { o: 0, ...size(0.7, 1) }]]],
    ],
  },
  /** The yeti breathes in, and out: a cloud of frost. */
  frost: {
    ms: 2500,
    torso: [[0.26, { y: -0.6, ...size(1.02, 1.045) }], [0.42, { ...size(1.012, 0.955) }], [0.64, { ...size(1.006, 0.975) }], [0.82, { tall: 1.01 }]],
    head: [[0.26, { y: -1, turn: -7 }], [0.42, { x: 1, y: 1, turn: 5 }], [0.64, { x: 0.6, turn: 3.4 }], [0.84, { turn: -1.4 }]],
    parts: [
      [".cr__arm--near", 30, [[0.26, { turn: 9 }], [0.44, { turn: -5 }], [0.7, { turn: 2 }]]],
      [".cr__arm--far", 30, [[0.26, { turn: -9 }], [0.44, { turn: 5 }], [0.7, { turn: -2 }]]],
      [".cb-frost", 0, [[0.34, { o: 0, x: -2, ...size(0.25) }], [0.42, { o: 1, x: 1, ...size(0.85) }], [0.6, { o: 1, x: 6, y: -2, ...size(1.25) }], [0.84, { o: 0, x: 13, y: -7, ...size(1.5) }]]],
    ],
  },
  /** It scratches its belly, and that is lovely. */
  scratch: {
    ms: 2500, shut: [0.26, 0.7],
    torso: [[0.2, { turn: 2.6 }], [0.66, { turn: 3 }], [0.84, { turn: -0.8 }]],
    head: [[0.22, { y: 1, turn: 6 }], [0.44, { y: 0.4, turn: 8 }], [0.66, { y: 1, turn: 6 }], [0.84, { turn: -2 }]],
    parts: [[".cr__arm--near", 0, [[0.1, { turn: 6 }], [0.24, { turn: -40 }], [0.32, { turn: -30 }], [0.4, { turn: -41 }], [0.48, { turn: -30 }], [0.56, { turn: -41 }], [0.64, { turn: -31 }], [0.82, { turn: 6 }]]]],
  },
  /** The imp throws its flame up and catches it. */
  juggle: {
    ms: 2200,
    eyes: [[0.14, { x: 1, y: 0.8 }], [0.36, { x: 1.4, y: -1.6 }], [0.46, { x: 1.4, y: -1.6 }], [0.6, { x: 1.2, y: 0.8 }], [0.78, {}]],
    head: [[0.14, { y: 0.8, turn: 3 }], [0.38, { y: -0.8, turn: -5 }], [0.62, { y: 1, turn: 4 }], [0.8, { turn: -1 }]],
    torso: [[0.14, { tall: 0.975, wide: 1.012 }], [0.28, { tall: 1.02 }], [0.62, { tall: 0.98, wide: 1.01 }], [0.8, {}]],
    parts: [
      [".cr__arm--far", 0, [[0.14, { turn: 11 }], [0.25, { turn: -13 }], [0.46, { turn: -4 }], [0.62, { turn: 9 }], [0.78, { turn: -3 }]]],
      [".cb-hell", 0, [[0.14, { ...size(1.12, 0.85) }], [0.24, { x: 3, y: -5, ...size(0.9, 1.22), go: "cubic-bezier(.1, .6, .5, 1)" }], [0.41, { x: 9.5, y: -23, go: "cubic-bezier(.5, 0, .9, .5)" }], [0.6, { y: 0.6, ...size(1.16, 0.8) }], [0.72, { y: -0.6, ...size(0.94, 1.12) }], [0.84, { ...size(1.03, 0.97) }]]],
      [".cb-whip__end", 60, [[0.2, { turn: 14 }], [0.4, { turn: -14 }], [0.62, { turn: 18 }], [0.8, { turn: -6 }]]],
    ],
  },
  /** It has an idea, and snickers. */
  snicker: {
    ms: 2300, shut: [0.24, 0.72],
    torso: [[0.18, { turn: 3.4, tall: 0.97, wide: 1.012 }], ...[0.3, 0.38, 0.46, 0.54, 0.62].map((t, i) => [t, { y: i % 2 ? -0.8 : 0, turn: 3.6, tall: i % 2 ? 1 : 0.97 }]), [0.82, { turn: -1 }]],
    head: [[0.2, { y: 1, turn: 5 }], ...[0.32, 0.4, 0.48, 0.56, 0.64].map((t, i) => [t, { y: i % 2 ? -0.6 : 1, turn: i % 2 ? 3 : 6 }]), [0.84, { turn: -2 }]],
    ear: [[0.2, { turn: -8 }], [0.64, { turn: -8 }], [0.84, { turn: 4 }]],
    parts: [
      [".cr__arm--near", 0, [[0.2, { turn: -26 }], [0.64, { turn: -28 }], [0.84, { turn: 5 }]]],
      [".cb-bat--near", 30, [[0.2, { turn: 10 }], [0.34, { turn: -8 }], [0.44, { turn: 8 }], [0.54, { turn: -8 }], [0.66, { turn: 6 }], [0.84, { turn: -2 }]]],
      [".cb-bat--far", 30, [[0.2, { turn: -10 }], [0.34, { turn: 8 }], [0.44, { turn: -8 }], [0.54, { turn: 8 }], [0.66, { turn: -6 }], [0.84, { turn: 2 }]]],
      [".cb-whip__end", 0, [[0.22, { turn: 22 }], [0.36, { turn: -14 }], [0.5, { turn: 22 }], [0.64, { turn: -14 }], [0.82, { turn: 6 }]]],
    ],
  },
  /** The ghost lifts its lantern: is somebody there? */
  lantern: {
    ms: 3000,
    eyes: [[0.2, { x: 1.4 }], [0.36, { x: 2, y: -0.6 }], [0.52, { x: 1.2, y: 0.4 }], [0.68, { x: 2, y: -0.4 }], [0.82, {}]],
    head: [[0.34, { x: 1.4, y: -0.6, turn: 3 }], [0.68, { x: 1.6, y: -0.6, turn: 3.4 }], [0.86, { x: -0.4, turn: -1 }]],
    torso: [[0.14, { turn: -2 }], [0.36, { x: 1, turn: 5 }], [0.68, { x: 1.4, turn: 6 }], [0.86, { turn: -1.4 }]],
    parts: [
      [".cr__arm--far", 0, [[0.12, { turn: 7 }], [0.34, { x: 3, y: -7, turn: -34 }], [0.52, { x: 3, y: -6.4, turn: -32 }], [0.68, { x: 3, y: -7, turn: -35 }], [0.86, { turn: 5 }]]],
      [".cb-lamp", 0, [[0.12, { turn: -9 }], [0.26, { turn: 14 }], [0.38, { turn: 42 }], [0.48, { turn: 30 }], [0.58, { turn: 37 }], [0.68, { turn: 33 }], [0.8, { turn: -4 }], [0.9, { turn: 6 }]]],
    ],
  },
  /** It is nearly not there any more, and then it is again. */
  boo: {
    ms: 2800,
    parts: [[".cr__torso", 0, [[0.14, { o: 1, ...size(1.03, 0.96) }], [0.36, { o: 0.14, y: -3, ...size(0.97, 1.06) }], [0.58, { o: 0.14, y: -3.4, x: 1, ...size(0.97, 1.06) }], [0.7, { o: 1, y: 0.6, ...size(1.06, 0.93) }], [0.82, { o: 1, y: -0.8, ...size(0.985, 1.025) }], [0.92, { o: 1 }]]]],
  },
};

// ---------- the baby dragon ----------
const DRAGON = (() => {
  const c = { skin: "#3dab96", deep: "#25776d", light: "#8fe0c4", plate: "#ffe7ae", plateDeep: "#eebf72", horn: "#fff1c9", hornDeep: "#e3b566" };
  const wing = "M45 53C44 40 36 20 23.500 8.500C16 4.500 5 5.500-2.500 11.500C4 16 6 23 1.500 30.500C8.500 31.500 12.500 36.500 11.500 44.500C20 43 28.500 48 33 58Z";
  const arm = [[45.500, 54, 3.600], [39, 32, 2.700], [24.500, 9.600, 2], [10.500, 5.400, 1.500], [-2.300, 11.500, 0.500]];
  const sunset = [[0, "#ffe08a"], [0.42, "#ff9d58"], [1, "#d9486a"]];
  const Wing = () => (
    <>
      <Shade d={wing} round={[41, 55, 58]} stops={sunset} {...line} />
      <path d="M24.500 10.500C17 15.500 8 23 2.200 30.200M25 11C21.500 21 16.500 33 12 43.800M27.500 14C29.500 26 32 42 33 55.500" fill="none" {...line} strokeWidth="1.600" />
      <path d="M9 11.500C7 13 5.500 14.200 4.200 15M34.500 33C36 38 36.700 42.500 36.800 47" {...soft} stroke="#fff0b8" strokeWidth="1.800" opacity=".85" />
      <path d={strand(arm)} fill={c.skin} {...line} strokeWidth="2" />
      <path d={vein(arm, -0.2, 0.12, 0.62)} {...soft} stroke={c.light} strokeWidth="1.500" />
      <path d="M23.500 9C21.700 6 21.700 3.200 23.200.400 25.300 2.300 26.600 4.800 26.700 7.600Z" fill={c.horn} {...thin} />
    </>
  );
  const tailA = [[31, 65, 7.2], [20, 74.500, 6], [8.500, 77, 4.400], [0, 72.500, 3.300], [-3, 67, 2.700]];
  const tailB = [[-1.500, 71, 3.100], [-4, 63.500, 2.400], [-3.800, 56.500, 1.600], [-2, 51, 0.500]];
  const hornNear = [[56.500, 20, 4.700], [50.500, 11, 3.900], [42, 5.500, 2.700], [33.500, 5.500, 0.400]];
  const hornFar = [[78.500, 19.500, 3.800], [77.500, 10, 3.200], [72.500, 2, 2.200], [65, -2.500, 0.400]];
  const eyes = [[60.500, 34.500], [78.800, 33.500]];
  return {
    gait: "four",
    stride: 30,
    label: "baby dragon",
    idle: ["look", ACTS.sneeze, ACTS.spread, "yawn"],
    whole: false,
    legs: [{ k: "bn", x: 29 }],
    torso: { at: [27, 74] },
    head: { at: [60, 54] },
    face: { eyes, smile: [80.500, 43.500, 5], cheeks: [[55, 43]] },
    Body: () => (
      <g className="cr__all" data-p="" style={at(50, 86)}>
        <Part c="cr__tail" o={[27, 67]}>
          <Life c="cb-tail" o={[27, 67]}>
            <Part c="cb-tip" o={[-2.200, 69.500]} role="tail" late={210}>
              <Life c="cb-tip__in" o={[-2.200, 69.500]}>
                <Shade d="M-2 61C-8.500 61-13 56-13.300 49.500C-10.300 50.300-8.300 49.300-7.300 47C-5.800 43.300-2.500 40.500 2.500 39.500C2 43 3.200 45.300 6 46.500C7.200 53 4 59.500-2 61Z" round={[-2, 62, 23]} stops={sunset} {...line} strokeWidth="2" />
                <path d="M-3.200 59.500C-6 57-8.500 54.300-11 52M-2.800 58C-2.500 52.500-1.300 47-.4 43M-1.500 59C.8 55.800 2.800 52 4.200 48.500" fill="none" {...line} strokeWidth="1.500" />
                <path d={strand(tailB)} fill={c.skin} {...line} strokeWidth="2.200" />
              </Life>
            </Part>
            <path d={strand(tailA)} fill={c.skin} stroke="none" />
            <path d={vein(tailA, 1, 0, 0.94)} fill="none" {...line} />
            <path d={vein(tailA, -1, 0, 0.94)} fill="none" {...line} />
            <path d={vein(tailA, -0.350, 0.300, 0.900)} {...soft} stroke={c.deep} strokeWidth="2.600" />
            <path d={vein(tailA, 0.450, 0.350, 0.850)} {...soft} stroke={c.light} strokeWidth="1.700" />
          </Life>
        </Part>
        <ClawLeg k="bf" x={38} top={64} w={9.500} fill={c.deep} toe={c.deep} stride={30} />
        <ClawLeg k="ff" x={65.500} top={63} w={9} fill={c.deep} toe={c.deep} stride={30} />
        <Part c="cr__torso" o={[27, 74]}>
          <Part c="cb-wing cb-wing--far" o={[55, 50]} role="wing" late={110}>
            <Life c="cb-wing__in cb-wing__in--far" o={[55, 50]}>
              <g transform="translate(10.500 -3.500)"><path d={wing} fill="#b8406a" {...line} /><path d="M24.500 10.500C17 15.500 8 23 2.200 30.200M25 11C21.500 21 16.500 33 12 43.800" fill="none" {...line} strokeWidth="1.600" /><path d={strand(arm)} fill={c.deep} {...line} strokeWidth="2" /></g>
            </Life>
          </Part>
          <g className="cr__breath" data-p="" data-role="bit" style={at(50, 78)}>
            <path d="M18.500 57C20 52.500 23 50 26.500 48.500 27.500 51 29 52.500 31.500 53M29.500 51C31.500 47.500 34.500 45.500 38 44.800 38.600 47.600 40 49.500 42.500 50.500" fill="#ff9d58" {...line} strokeWidth="2" />
            <path d="M19.500 63.500C18.500 54.500 26 50 36 50.500C45 51 52 46.500 61 46C71 45.800 76.500 54 74.800 63C73 71.500 65 74.500 54 74.200L32 75C24 75.200 20.200 70.500 19.500 63.500Z" fill={c.skin} {...line} />
            <path d="M64 48C73 49.500 76.500 56 74.800 63C73.200 70.800 66 74.200 56 74.200C61.500 69.500 64.500 60 64 48Z" fill={c.plate} />
            <path d="M65 57.500C68.500 58.800 72 58.800 75 57.800M63.800 63.500C67 65.300 71 65.600 74.300 64.600M61.500 69C64.500 70.800 68 71.300 71 70.600" {...soft} stroke={c.plateDeep} strokeWidth="1.800" />
            <path d="M64 48C64.500 60 61.500 69.500 56 74.200" fill="none" {...line} strokeWidth="1.700" />
            <Life c="cb-ember" o={[69, 59]}>
              <Glow x={69} y={59} size={13} c="#ff7a1c" o={0.950} />
              <path d={HEART} transform="translate(69.500 61) scale(.62)" fill="#fff3b8" />
            </Life>
            <path d="M23.500 69C28 72 36 72.300 44 71.500" {...soft} stroke={c.deep} strokeWidth="2.800" />
            <path d="M43 60.500c1.700-1.500 3.900-1.500 5.200.1M49.500 65c1.700-1.500 3.900-1.500 5.200.1M50.500 56.500c1.500-1.300 3.400-1.300 4.600.1M27 57.500C29.500 54.800 33 53.800 36.500 53.900" {...soft} stroke={c.light} strokeWidth="1.700" />
          </g>
          <Part c="cb-wing cb-wing--near" o={[45, 53]} role="wing" late={60}>
            <Life c="cb-wing__in" o={[45, 53]}><Wing /></Life>
          </Part>
        </Part>
        <ClawLeg k="bn" x={29} top={62} w={10.500} fill={c.skin} shade={c.light} toe={c.skin} stride={30} />
        <ClawLeg k="fn" x={57} top={62} w={9.500} fill={c.skin} shade={c.light} toe={c.skin} stride={30} />
        <g className="cr__haunch">
          <path d="M23.500 84.500C18 78 23 61.500 33.500 62.500C43 63.500 46.500 73.500 42 83Z" fill={c.skin} />
          <path d="M31 63C41 61.500 47 72 42.500 81.500" fill="none" {...line} strokeWidth="2" />
          <path d="M30 69.500C34.500 68 38.500 70.300 39.500 74.500" {...soft} stroke={c.light} strokeWidth="2" />
          <path d="M26 86C22 86 22.500 78.800 27.500 78.600H42.500C49 78.900 49.500 86 43 86Z" fill={c.skin} {...line} />
          <path d="M40 86.200l1.200-3.200 1.500 3.200ZM44 86l.7-3 1.900 2.300Z" fill="#fff3cf" {...thin} strokeWidth="1.100" />
        </g>
        <g className="cr__paws">
          {[[c.deep, 82], [c.skin, 71]].map(([fill, x]) => (
            <g key={x}>
              <path d={`M${x - 7} 86C${x - 10.500} 85.500 ${x - 10} 79 ${x - 5} 78.500H${x + 4}C${x + 9.500} 78.800 ${x + 9.500} 86 ${x + 4.500} 86Z`} fill={fill} {...line} />
              <path d={`M${x + 1.400} 86.200l1.100-3 1.400 3ZM${x + 5.200} 86l.6-2.700 1.800 2.200Z`} fill="#fff3cf" {...thin} strokeWidth="1.100" />
            </g>
          ))}
        </g>
        <Part c="cr__head" o={[60, 54]}>
          <g className="cr__nod" data-p="" data-role="bit" style={at(60, 54)}>
            <path d={strand(hornFar)} fill={c.hornDeep} {...line} strokeWidth="2.100" />
            <Part c="cr__ear" o={[49, 40]}>
              <Shade d="M52 29.500C46 26 39.500 24.800 33 26C35.300 29.200 35.600 31.800 34.600 34.400C31.800 35.300 29.900 37.200 28.800 40C32 41 34 42.500 34.500 45C33.800 47.300 34 49.700 35 52C41 52.300 47.500 50.500 52 46.500Z" round={[53, 39, 27]} stops={[[0, "#2f9c8a"], [0.500, "#7fe0c8"], [1, "#e9fff2"]]} {...line} strokeWidth="2.100" />
              <path d="M48.500 33.300C44 30.400 39.700 28.700 36 28M47.500 39C41.700 38.400 36.500 38.700 31.700 39.500M48 44.500C44 46.300 40.300 48.600 37.500 50.800" fill="none" {...line} strokeWidth="1.500" />
            </Part>
            <path d="M44.500 37.500C43.500 24.500 52.500 15 65.500 15C78 15 86 22 87 31.500C91 33.500 93.500 37.500 92.300 42.500C91 47.800 86 50.300 80 50.500C75 55.300 67.500 56.500 60.500 55.500C51 54 45.200 46.500 44.500 37.500Z" fill={c.skin} {...line} />
            <path d="M66.500 55.900C74 56 78.500 53.500 80 50.500C86 50.300 91 47.800 92.300 42.500C87.500 46.800 81.500 47 75 48.500C70 49.700 66.800 52 66.500 55.900Z" fill={c.plate} />
            <path d="M44.500 37.500C43.500 24.500 52.500 15 65.500 15C78 15 86 22 87 31.500C91 33.500 93.500 37.500 92.300 42.500C91 47.800 86 50.300 80 50.500C75 55.300 67.500 56.500 60.500 55.500C51 54 45.200 46.500 44.500 37.500Z" fill="none" {...line} />
            <path d="M46 41.500C50 48.500 57 51.500 66.500 50.800C66 52.300 66 54 66 54.700C64 54.800 62 54.600 60.600 54.400C52.600 53 47.600 48.300 46 41.500Z" fill={c.deep} />
            <path d="M48.500 30C50 25 53.500 21.300 58 19.300" {...soft} stroke={c.light} strokeWidth="2.600" />
            <path d="M61.500 16.500C59.800 12 60.500 7.800 63.800 4.500C64.500 7.300 66 8.900 68 9.700C68.600 7.300 70.200 5.300 72.800 4C72.800 8 75.500 11.500 75.300 17C70.500 19 65.500 18.800 61.500 16.500Z" fill="#ff9d58" {...line} strokeWidth="2" />
            <path d="M63.700 14.500C63 12.500 63 11 63.500 9.300M70.700 14.700C70.500 12.900 70.700 11.300 71.300 9.800" {...soft} stroke="#ffd98f" strokeWidth="1.500" />
            <path d="M66 22.500c1.500-1.200 3.300-1.200 4.500 0M68.800 18.800c1.200-1 2.500-1 3.500 0" {...soft} stroke={c.light} strokeWidth="1.500" />
            <path d={strand(hornNear)} fill={c.horn} {...line} strokeWidth="2.100" />
            <path d={rings(hornNear, [0.260, 0.420, 0.580])} {...soft} stroke={c.hornDeep} strokeWidth="1.700" />
            <Cheeks list={[[53.500, 43], [73, 42.800, 2.600]]} c="#ff8a6b" o={0.600} />
            <Jewels eyes={eyes} iris={["#7a2f1c", "#f08a24", "#ffe06a"]} rx={5.300} ry={7} slit lash={false} />
            <Lids eyes={eyes} w={5} />
            <g className="cr__snout" style={at(84, 41)}>
              <path d="M85.500 36.200l.01.900M89.300 36.800l.01.800" fill="none" {...line} strokeWidth="1.900" />
              <g className="cr__mouth">
                <path d="M83.500 44.700l1.400 2.900 1.300-3.200Z" fill="#fff" {...line} strokeWidth="1.100" />
                <path d="M75.500 43.500C78 46 84.500 46 88.800 42.600" fill="none" {...line} strokeWidth="1.900" />
              </g>
              <Laugh x={82} y={43} s={1.050} fang turn={-6} />
            </g>
            <Spark c="cb-smoke-ring" o={[91, 37]}>
              <path d="M92 37.500C90 35.500 91 32.500 93.800 32.800 95 30.500 98.500 31 98.800 33.600 101.300 34 101.200 37.600 98.600 37.800 97 39.600 93.500 39.500 92 37.500Z" fill="#fff8ef" {...line} strokeWidth="1.400" />
            </Spark>
            <Spark c="cb-puff" o={[91, 45]}><Fire x={91} y={46} s={0.950} turn={62} c={["#f2552e", "#ffb63d", "#fff6c4"]} /></Spark>
            <Spark c="cb-puff-heart" o={[99, 38]}>
              <path d={HEART} transform="translate(99 38) scale(1.450)" fill="#ff5a3d" stroke={INK} strokeWidth="1.300" strokeLinejoin="round" />
              <path d={HEART} transform="translate(99 38.600) scale(.8)" fill="#ffc04a" />
            </Spark>
          </g>
        </Part>
      </g>
    ),
  };
})();

// ---------- the unicorn ----------
/** A slim leg with a knee: the shank swings in it, its hoof hidden in long hair. */
function HorseLeg({ k, x, top = 60, fill, shade, hair, hoof, stride }) {
  const back = k.startsWith("b"); // (bn, bf: a back leg)
  const pivot = top + 2;
  const upper = back ? `M${x - 5.500} ${top - 1}C${x - 6.500} ${top + 6} ${x - 3.500} ${top + 9} ${x - 3} 74.500M${x + 2} 74.500C${x + 2.400} ${top + 9} ${x + 6} ${top + 6} ${x + 5} ${top - 2}` : `M${x - 3.600} ${top}C${x - 3.200} ${top + 6} ${x - 2.700} ${top + 9} ${x - 2.700} 74.500M${x + 2.300} 74.500C${x + 2.400} ${top + 9} ${x + 3.800} ${top + 5} ${x + 3.800} ${top}`;
  const whole = back ? `M${x - 5.500} ${top - 1}C${x - 6.500} ${top + 6} ${x - 3.500} ${top + 9} ${x - 3} 74.500A2.600 2.600 0 0 0 ${x + 2} 74.500C${x + 2.400} ${top + 9} ${x + 6} ${top + 6} ${x + 5} ${top - 2}` : `M${x - 3.600} ${top}C${x - 3.200} ${top + 6} ${x - 2.700} ${top + 9} ${x - 2.700} 74.500A2.600 2.600 0 0 0 ${x + 2.300} 74.500C${x + 2.400} ${top + 9} ${x + 3.800} ${top + 5} ${x + 3.800} ${top}`;
  return (
    <g className={`cr__leg cr__leg--${k}`} data-p="" style={{ ...at(x, pivot), "--a": `${r((Math.atan((stride * 0.62) / 2 / (86 - pivot)) * 180) / Math.PI)}deg` }}>
      <g className="cb-shank" data-p="" style={at(x - 0.400, 74.500)}>
        <path d={`M${x - 2.900} 74C${x - 2.600} 77 ${x - 2.500} 79 ${x - 2.700} 81H${x + 2.100}C${x + 1.900} 79 ${x + 2.100} 77 ${x + 2.200} 74`} fill={fill} {...line} strokeWidth="2.100" />
        <path d={`M${x - 3.400} 81.500L${x - 4.400} 84.600C${x - 4.600} 85.600 ${x - 4} 86 ${x - 3.200} 86H${x + 3.800}C${x + 4.900} 86 ${x + 5.200} 85.200 ${x + 4.800} 84.400L${x + 3} 81Z`} fill={hoof} {...line} strokeWidth="2.100" />
        <path d={`M${x - 2.600} 78.300C${x - 4.600} 79.800 ${x - 5.600} 81.800 ${x - 6} 84.200C${x - 4.600} 84 ${x - 3.600} 83.500 ${x - 2.900} 82.700C${x - 2.400} 83.600 ${x - 1.600} 84.200 ${x - 0.500} 84.600C${x - 0.200} 83.700 ${x + 0.100} 83.100 ${x + 0.600} 82.500C${x + 1.300} 83.200 ${x + 2.300} 83.500 ${x + 3.600} 83.500C${x + 3.300} 81.500 ${x + 2.900} 79.900 ${x + 2} 78.300Z`} fill={hair} {...thin} strokeWidth="1.500" />
      </g>
      <path d={whole} fill={fill} />
      <path d={upper} fill="none" {...line} strokeWidth="2.100" />
      {shade && <path d={`M${x - 1.500} ${top + 9}C${x - 1.200} ${top + 11} ${x - 1.100} ${top + 13} ${x - 1.200} 74.500`} {...soft} stroke={shade} strokeWidth="1.700" />}
    </g>
  );
}
const UNICORN = (() => {
  const c = { coat: "#fffdff", shade: "#d9d2f3", far: "#cfc7ec", gold: "#f6c65a" };
  const star = "#fff4cf";
  const LOCKS = {
    a: [[60, 8, 4], [50.500, 8, 5.600], [41, 14, 5.800], [35, 24, 4.600], [27, 30, 2.600], [18.500, 28.500, 0.300]],
    b: [[57, 17, 5], [47, 21, 6.500], [39, 31, 6], [34.500, 41.500, 4.200], [27, 47, 2.300], [19, 45.500, 0.300]],
    d: [[55, 28, 5], [47, 33.500, 6.200], [41.500, 43, 5.400], [38, 53, 3.600], [31.500, 58.500, 1.900], [25, 57.500, 0.300]],
    e: [[54, 39, 4.600], [48, 45.500, 5], [45, 54, 4], [42.500, 61.500, 2.400], [37, 66, 0.300]],
    f: [[64.500, 6, 3.600], [70.500, 7.500, 4], [75, 11.500, 3], [78, 17, 1.600], [82, 19.500, 0.300]],
    g: [[63.500, 6, 4.200], [57, 12, 4.500], [53.500, 21, 3.700], [53.500, 30, 2.100], [49, 36, 0.300]],
    t: [[23, 50, 3.500], [14, 44.500, 6], [5, 48.500, 7], [0.500, 59, 6], [-2, 69, 3.800], [-8, 74, 0.300]],
    u: [[23, 52, 4], [15, 51, 6], [9.500, 59, 6.400], [8, 69, 5], [4.500, 77, 3], [-2, 80.500, 0.300]],
    v: [[23.500, 54, 3.500], [19, 59, 5], [16.500, 67, 5], [15.500, 75, 3.600], [11, 82.500, 0.300]],
  };
  /** One lock of starlight: from its colour at the root to light at its end. */
  const Lock = ({ k, from, to, shine = "#fff" }) => {
    const p = LOCKS[k];
    const [a, b] = [p[0], p.at(-1)];
    return (
      <>
        <Shade d={strand(p)} from={a} to={b} stops={[[0.050, from], [0.600, to], [1, star]]} {...line} strokeWidth="2" />
        <path d={vein(p, 0.300, 0.120, 0.660)} {...soft} stroke={shine} strokeWidth="1.700" opacity=".75" />
        <path d={vein(p, -0.350, 0.300, 0.800)} {...soft} stroke={from} strokeWidth="1.400" opacity=".7" />
      </>
    );
  };
  const horn = [[71, 11, 3.500], [73.800, 2, 2.600], [76.500, -7, 1.500], [79, -16, 0.200]];
  const eyes = [[64.500, 25], [79.500, 23.500]];
  return {
    gait: "four",
    stride: 34,
    label: "unicorn",
    idle: [ACTS.toss, ACTS.scrape, "look", ACTS.star],
    whole: false,
    stands: true, // (it waves on its feet)
    legs: [{ k: "bn", x: 30 }],
    torso: { at: [28, 68] },
    head: { at: [62, 45] }, // (where a scarf goes: wear.jsx hangs it into the neck, the innermost `cr__breath`)
    face: { eyes, smile: [86, 37.500, 3], cheeks: [[60, 34]] },
    Body: () => (
      <g className="cr__all" data-p="" style={at(50, 86)}>
        <Part c="cr__tail" o={[23, 52]}>
          <Part c="cb-lock cb-lock--t3" o={[23, 54]} role="lock" late={205}><Lock k="v" from="#8fcdf0" to="#cfeefb" /></Part>
          <Part c="cb-lock cb-lock--t2" o={[23, 52]} role="lock" late={160}><Lock k="u" from="#e59ccb" to="#f9cfe4" /></Part>
          <Part c="cb-lock cb-lock--t1" o={[23, 50]} role="lock" late={115}><Lock k="t" from="#8579e0" to="#b9aef6" /></Part>
        </Part>
        <HorseLeg k="bf" x={38} top={60} fill={c.far} hair="#e6e0f8" hoof="#d79f35" stride={34} />
        <HorseLeg k="ff" x={63.500} top={60} fill={c.far} hair="#e6e0f8" hoof="#d79f35" stride={34} />
        <Part c="cr__torso" o={[28, 68]}>
          <g className="cb-breath" data-p="" data-role="bit" style={at(50, 78)}>
            <path d="M20 57.500C19.500 49 26 45 34.500 46C42.500 47 49 46 54.500 43.500C65 42.500 71 50.500 69.500 58.500C68 66 60 68.800 51 67.300C45 66.300 40.500 66.500 35.500 68C26.500 70.500 20.500 66 20 57.500Z" fill={c.coat} {...line} />
            <path d="M22.500 62.500C27 66.500 34 65.500 40 64C47 62.300 56 65.500 67.800 61.500C65 66.800 58.500 68.300 51 67C45 66 40.500 66.200 35.500 67.500C29 69.300 24.300 67.300 22.500 62.500Z" fill={c.shade} />
          </g>
          <Part c="cb-neck" o={[58, 56]} role="head" neck>
            <g className="cb-neck__in cr__breath" data-p="" data-role="bit" style={at(58, 56)}>
              <path d="M47.500 57C49.500 46 52 36 53 26L74 32C72.500 41 73 50 69.500 58.500C64 65 52 64.500 47.500 57Z" fill={c.coat} />
              <path d="M47.500 57C49.500 46 52 36 53 26M74 34C72.800 42 73 50 69.500 58.500" fill="none" {...line} />
              <path d="M71 41C70.500 47 69.500 53 65.500 58.500C68 58.500 69.500 57.500 70 56.500C71.500 51 71.500 46 72.300 40Z" fill={c.shade} />
              <Part c="cb-lock cb-lock--4" o={[54, 39]} role="lock" late={250}><Lock k="e" from="#8fcdf0" to="#cfeefb" /></Part>
              <Part c="cb-lock cb-lock--3" o={[55, 28]} role="lock" late={205}><Lock k="d" from="#e59ccb" to="#f9cfe4" /></Part>
              <Part c="cr__head" o={[62, 32]} role="bit" late={90}>
                <g className="cr__nod" data-p="" data-role="bit" style={at(62, 32)}>
                  <Part c="cb-lock cb-lock--2" o={[57, 17]} role="lock" late={160}><Lock k="b" from="#a98ff0" to="#d6c5fb" /></Part>
                  <Part c="cb-lock cb-lock--1" o={[60, 8]} role="lock" late={115}><Lock k="a" from="#8579e0" to="#b9aef6" /></Part>
                  <path d="M74.500 9C75.500 2.500 78.500-2 83-4.500C85 .5 84.500 7 81 12Z" fill={c.far} {...line} strokeWidth="2.100" />
                  <path d="M50 24C49.500 13.500 57 6.500 67 6.500C76.500 6.500 83.500 12 85 20C86 24.500 90 27.500 92.300 31.500C94.500 36 92 41 86.500 41.500C81.500 41.900 78 40 73.500 40.500C62 42 50.800 36 50 24Z" fill={c.coat} {...line} />
                  <path d="M52 29C56.500 36 65 37.500 73 36.500C79 35.800 85 38.500 92.500 35.500C92 38.800 89.800 40.800 86.500 41C81.500 41.400 78 39.500 73.500 40C63 41.300 54.500 37 52 29Z" fill={c.shade} />
                  <path d="M83.500 36.500C86 33 89.500 32 92.300 32.500C93.700 36.500 91.500 40.500 86.500 41C84 41.200 82.500 39.500 83.500 36.500Z" fill="#f4d5e6" />
                  <Cheeks list={[[59, 34], [76.500, 33, 2.800]]} c="#f27da6" o={0.550} />
                  <Jewels eyes={eyes} iris={["#40307f", "#7f73e4", "#bdf0ff"]} rx={4.900} ry={6.500} />
                  <Lids eyes={eyes} w={4.700} />
                  <g className="cr__snout" style={at(87, 36)}>
                    <path d="M89.300 34.300l.4.700" fill="none" {...line} strokeWidth="1.900" />
                    <path className="cr__mouth" d="M82.500 37.600C84 39.300 86.500 39.500 88.500 38.300" fill="none" {...line} strokeWidth="1.700" />
                    <Laugh x={85} y={37} s={0.750} turn={-6} />
                  </g>
                  <Part c="cr__ear" o={[57.500, 12]}>
                    <path d="M53.500 14C49.500 6.500 50-1 53.500-7C59-3 62 4 61.500 11.500Z" fill={c.coat} {...line} strokeWidth="2.100" />
                    <path d="M55.300 10C53.300 5.500 53.300 1 54.600-2.600C57.600 .8 59 5 58.800 9.300Z" fill="#f4c3dd" />
                  </Part>
                  <Life c="cb-horn-light" o={[76, -6]}><Glow x={76} y={-6} size={14} c="#ffe58a" o={0.900} /></Life>
                  <Shade d={strand(horn)} from={[71, 12]} to={[79, -16]} stops={[[0, "#f1ab3c"], [0.450, "#ffe08c"], [1, "#fffbe6"]]} {...line} strokeWidth="2" />
                  <path d={rings(horn, [0.120, 0.280, 0.430, 0.570, 0.700], 0.100)} fill="none" {...thin} stroke="#a8641f" strokeWidth="1.300" />
                  <Spark c="cb-star" o={[79, -14]}><path d={GLINT} transform="translate(79 -14) scale(1.350)" fill="#fffdf0" stroke="#d79f35" strokeWidth="1" strokeLinejoin="round" /></Spark>
                  <Part c="cb-lock cb-lock--5" o={[64, 7]} role="lock" late={295}>
                    <Lock k="g" from="#a98ff0" to="#d6c5fb" />
                    <Lock k="f" from="#8579e0" to="#b9aef6" />
                  </Part>
                </g>
              </Part>
            </g>
          </Part>
        </Part>
        <HorseLeg k="bn" x={30} top={60} fill={c.coat} shade={c.shade} hair="#fff" hoof={c.gold} stride={34} />
        <HorseLeg k="fn" x={56} top={60} fill={c.coat} shade={c.shade} hair="#fff" hoof={c.gold} stride={34} />
        <g className="cr__haunch">
          <path d="M66 77C73 75.500 80 78 83.500 80.500 86.500 83 86 86 83 86H70Z" fill={c.far} {...line} />
          <path d="M55 73.500C61 71.500 71 73.500 76.500 77.500 80.500 80.500 80 86 75.500 86H62.500V81.500C66 81.500 68 81.700 70 81.500 65.500 79.500 60 79.500 55.500 79Z" fill={c.coat} {...line} />
          <path d="M63 81.300L58 81.800C56 82.600 56 85.800 57.800 86H64Z" fill={c.gold} {...line} strokeWidth="2.100" />
          <path d="M25.500 71C22.500 79 25 86 31 86H46.500L46.500 79.500C44 79.800 42.500 79.500 41.500 78.500 45 73 40 66.500 34 67Z" fill={c.coat} />
          <path d="M24.500 72C22.800 80 25.500 86 31 86H46.500V79.500C44 79.800 41.500 79.300 38 78M36 68C42.500 69.500 44.500 74 42 78.500" fill="none" {...line} />
          <path d="M46 79.200L51.500 79.800C53.500 80.800 53.500 85.500 52 86H45.500Z" fill={c.gold} {...line} strokeWidth="2.100" />
          <path d="M43.500 78.200C45.500 80.500 45.500 84 44 86.500 46.500 86.300 48 85 48.300 83.500 49.300 82.500 49.300 80.500 48 79.300Z" fill="#fff" {...line} strokeWidth="1.700" />
        </g>
        <Spark c="cb-glim" o={[40, 86]}>
          <path d={GLINT} transform="translate(33 82.500) scale(.8)" fill="#fff" stroke="#b18cf0" strokeWidth="1" strokeLinejoin="round" />
          <path d={GLINT} transform="translate(26 78.500) scale(.5)" fill="#fff" stroke="#b18cf0" strokeWidth="1.300" strokeLinejoin="round" />
          <path d={GLINT} transform="translate(39.500 85) scale(.45)" fill="#fff3c0" stroke="#d79f35" strokeWidth="1.300" strokeLinejoin="round" />
        </Spark>
      </g>
    ),
  };
})();

/** A flame that stands on 0, 0 and is 14 high: outside, inside, heart of it. */
const FLAME = "M0 0C-4.600 0-6.600-3-6-6.300-5.500-8.900-3.200-10.300-3-14 .1-12.600 1.500-10.600 1.500-8.300 2.500-8.800 3.200-9.700 3.500-11 5.800-8.800 6.600-6 5.800-3.500 5-1.200 2.800 0 0 0Z";
const Fire = ({ x, y, s = 1, c, w = 1.9, ink = INK, turn = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>
    <path d={FLAME} fill={c[0]} {...line} stroke={ink} strokeWidth={r(w / s)} />
    <path d={FLAME} transform="translate(.2 -.4) scale(.66 .64)" fill={c[1]} />
    <path d={FLAME} transform="translate(.2 -.5) scale(.34 .36)" fill={c[2]} />
  </g>
);

// ---------- the phoenix ----------
const PHOENIX = (() => {
  const c = { gold: "#ffd35c", sun: "#ff9a3d", red: "#dd3a4c", wine: "#a3264f", violet: "#7b3fa0", core: "#fff3b0" };
  const AURA = "M50 88C26 88 10 75 11 55C12 45 18 40 16 27C25 31 29.500 37 31 44C33 32 39 24 36 7C49 15 55 26 55 37C58 29 65 24 67 11C78 22 81 35 79 46C83 43 86 38 86.500 31C96 45 94 65 87 75C80 84 66 88 50 88Z";
  /** Asleep it burns down: a dark skin over everything but the embers (castBeasts.css). */
  const Ash = ({ d }) => <path className="cb-ash" d={d} fill="#5c1246" />;
  /** A long plume that opens into a flame at its end. */
  const Plume = ({ p, w = 2, eye = 0.700 }) => {
    const all = fine(p);
    const [x, y, , nx, ny] = all[Math.round(eye * (all.length - 1))];
    const turn = r((Math.atan2(-nx, ny) * 180) / Math.PI) + 90;
    return (
      <>
        <Shade d={strand(p)} from={p[0]} to={p.at(-1)} stops={[[0, c.sun], [0.350, c.red], [0.700, c.wine], [1, c.violet]]} {...line} strokeWidth={w} />
        <Ash d={strand(p)} />
        <path d={vein(p, 0.200, 0.060, 0.500)} {...soft} stroke={c.gold} strokeWidth="1.300" />
        <g transform={`translate(${r(x)} ${r(y)}) rotate(${turn})`}>
          <path d="M0 4.600C-2.900 4.600-3.600 1.800-2.800-.6-2-2.800-.4-4-.1-7 1.900-4.600 3.500-2.800 3.300.5 3.200 3 2.200 4.600 0 4.600Z" fill={c.sun} />
          <path d="M.1 3.700C-1.500 3.700-1.900 2.100-1.300.7-.9-.6-.1-1.200.1-3 1.300-1.600 1.900-.4 1.800 1.300 1.700 2.800 1.200 3.700 .1 3.700Z" fill={c.core} />
        </g>
      </>
    );
  };
  const P = {
    t1: [[37, 63, 2.600], [26, 61.500, 2.300], [14.500, 55, 2.300], [6.500, 45, 3.600], [2.500, 35, 5.200], [3, 26, 3.200], [6.500, 18.500, 0.200]],
    t2: [[37, 66, 2.600], [25, 68.500, 2.300], [12.500, 66, 2.400], [3, 59, 3.800], [-3, 50, 5], [-4, 41.500, 3], [-2, 35, 0.200]],
    t3: [[38, 69, 2.600], [28, 75.500, 2.300], [16, 77.500, 2.500], [5.500, 75, 4], [-2.500, 69, 5], [-7, 62, 2.800], [-8, 56, 0.200]],
    c1: [[59, 15, 1.700], [54, 8, 1.500], [47.500, 4.500, 2.200], [41, 3, 3.500], [35, 4, 2.100], [30.500, 7, 0.200]],
    c2: [[63, 13, 1.800], [60, 4, 1.600], [54.500, -2.500, 2.600], [48, -6, 4], [41.500, -6, 2.300], [36.500, -4, 0.200]],
    c3: [[67.500, 13, 1.600], [67.500, 4.500, 1.500], [64, -4, 2.400], [58.500, -10, 3.400], [52.500, -12.500, 1.800], [48, -12.500, 0.200]],
    f1: [[43, 53, 4], [31, 63, 4.800], [20.500, 71, 3.400], [11, 75.500, 0.300]],
    f2: [[45, 55, 4], [35, 66.500, 4.800], [26, 75, 3.400], [17, 80.500, 0.300]],
    f3: [[48, 57, 4], [41, 68.500, 4.600], [34.500, 76.500, 3.200], [27, 82.500, 0.300]],
  };
  const eyes = [[57, 30], [74.500, 29]];
  const tuft = [[51, 32, 3], [43.500, 30, 3.300], [36.500, 25, 2.400], [31.500, 18.500, 0.200]];
  const Shank = ({ k, x, fill }) => (
    <g className={`cr__leg cr__leg--${k}`} data-p="" style={{ ...at(x, 68), "--a": "20.100deg" }}>
      <path d={`M${x} 68V80.500L${x + 7} 84.200M${x} 80.500L${x + 2.500} 84.400M${x} 80.500L${x - 4.500} 84.200`} fill="none" {...line} strokeWidth="4.600" />
      <path d={`M${x} 68V80.500L${x + 7} 84.200M${x} 80.500L${x + 2.500} 84.400M${x} 80.500L${x - 4.500} 84.200`} {...soft} stroke={fill} strokeWidth="2.100" />
    </g>
  );
  return {
    gait: "two",
    stride: 21,
    label: "phoenix",
    idle: ["look", ACTS.preen, ACTS.flare, "shake"],
    whole: false,
    down: 7,
    torso: { at: [51, 82] },
    head: { at: [62, 42] },
    face: { eyes, beak: true, cheeks: [[51, 38], [78, 37]] },
    Body: () => (
      <g className="cr__all" data-p="" style={at(50, 86)}>
        <Spark c="cb-flare" o={[50, 84]}>
          <Shade d={AURA} round={[52, 66, 66]} stops={[[0, "#fff0a0", 0.950], [0.450, "#ff9d45", 0.850], [1, "#e0405a", 0.450]]} />
          <path d={AURA} transform="translate(17.500 29.800) scale(.66)" fill="#fff3b4" opacity=".7" />
        </Spark>
        <Shank k="bf" x={61} fill="#c97a24" />
        <Shank k="bn" x={49} fill="#f0a63a" />
        <Part c="cr__torso" o={[50, 86]}>
          <g className="cr__breath" data-p="" data-role="bit" style={at(50, 82)}>
            <Part c="cr__tail" o={[37, 66]}>
              <Part c="cb-plume cb-plume--3" o={[38, 69]} role="lock" late={210}><Plume p={P.t3} /></Part>
              <Part c="cb-plume cb-plume--2" o={[37, 66]} role="lock" late={160}><Plume p={P.t2} /></Part>
              <Part c="cb-plume cb-plume--1" o={[37, 63]} role="lock" late={110}><Plume p={P.t1} /></Part>
            </Part>
            <Shade d="M52 36C44 42 35 51 32.500 61.500C30.500 71 38.500 78 50.500 78C63.500 78 74 70 75 57C75.600 49 74.500 42 72 36Z" from={[76, 50]} to={[34, 68]} stops={[[0, c.gold], [0.450, c.sun], [1, c.red]]} {...line} />
            <path d="M62 63c1 1.600 2.800 1.600 3.800 0M67.500 58.500c.9 1.500 2.500 1.500 3.500 0M57.500 69c1 1.600 2.800 1.600 3.800 0M65 69.500c.9 1.400 2.400 1.400 3.300 0" {...soft} stroke="#e8792a" strokeWidth="1.800" />
            <Ash d="M52 36C44 42 35 51 32.500 61.500C30.500 71 38.500 78 50.500 78C63.500 78 74 70 75 57C75.600 49 74.500 42 72 36Z" />
            <g className="cb-coal" data-p="" data-o="" style={at(54, 62)}>
              <Glow x={54} y={62} size={22} c="#ff7a1c" o={0.900} />
              <path d="M41 58L47 61.500 45.500 66.500 52 70.500M47 61.500L55 58.500M52 70.500L60 67 66.500 69M60 67L63 60 70 57.500" fill="none" stroke="#ff9a2e" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M41 58L47 61.500 45.500 66.500 52 70.500M47 61.500L55 58.500M52 70.500L60 67 66.500 69M60 67L63 60 70 57.500" fill="none" stroke="#fff0a8" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
            </g>
            <Part c="cr__arm cr__arm--near" o={[47, 47]}>
              <Part c="cb-feather cb-feather--1" o={[44, 52]} role="lock"><Shade d={strand(P.f1)} from={[43, 53]} to={[12, 76]} stops={[[0, c.wine], [1, c.violet]]} {...line} strokeWidth="2" /><Ash d={strand(P.f1)} /></Part>
              <Part c="cb-feather cb-feather--2" o={[46, 54]} role="lock"><Shade d={strand(P.f2)} from={[45, 55]} to={[18, 80]} stops={[[0, c.wine], [1, c.violet]]} {...line} strokeWidth="2" /><Ash d={strand(P.f2)} /></Part>
              <Part c="cb-feather cb-feather--3" o={[48, 55]} role="lock"><Shade d={strand(P.f3)} from={[48, 57]} to={[28, 82]} stops={[[0, c.wine], [1, c.violet]]} {...line} strokeWidth="2" /><Ash d={strand(P.f3)} /></Part>
              <path d="M54 44C44 43.500 33 51.500 26.500 63.500C30.500 62.300 33.300 62.800 35 64.800C36.500 62.300 39 62 41 64.300C43 61.500 46 61.300 48.300 63.500C54 58.500 57 50.500 54 44Z" fill={c.red} {...line} strokeWidth="2" />
                <Ash d="M54 44C44 43.500 33 51.500 26.500 63.500C30.500 62.300 33.300 62.800 35 64.800C36.500 62.300 39 62 41 64.300C43 61.500 46 61.300 48.300 63.500C54 58.500 57 50.500 54 44Z" />
              <path d="M54 44C47 43.800 39.500 48.300 34.500 55.500C37.500 54.800 39.700 55.500 41.300 57.300C43 55.300 45.500 55 47.700 56.800C52 53.500 54.800 49 54 44Z" fill={c.sun} {...line} strokeWidth="1.700" />
                <Ash d="M54 44C47 43.800 39.500 48.300 34.500 55.500C37.500 54.800 39.700 55.500 41.300 57.300C43 55.300 45.500 55 47.700 56.800C52 53.500 54.800 49 54 44Z" />
              <path d="M49.500 47C46 47.600 43 49.300 40.800 51.500" {...soft} stroke={c.core} strokeWidth="2" />
            </Part>
            <Part c="cr__head" o={[62, 42]}>
              <g className="cr__nod" data-p="" data-role="bit" style={at(62, 42)}>
                <Part c="cb-crown" o={[63, 15]}>
                  <Part c="cb-crown__in cb-crown__in--1" o={[59, 15]} role="lock" late={100}><Plume p={P.c1} w={1.800} eye={0.620} /></Part>
                  <Part c="cb-crown__in cb-crown__in--2" o={[63, 13]} role="lock" late={140}><Plume p={P.c2} w={1.800} eye={0.620} /></Part>
                  <Part c="cb-crown__in cb-crown__in--3" o={[67, 13]} role="lock" late={180}><Plume p={P.c3} w={1.800} eye={0.620} /></Part>
                </Part>
                <path d="M47 34C44.500 38.500 42 42 38.500 44.500C42 45.500 44.700 45.200 47.200 44.200C46.300 48 44.700 51 42 53.500C47.200 53.700 51.200 52.200 54 49.200C54.600 53 54.400 56 53.200 59C57.800 57 61 54 62.700 50C64.300 53.300 66.700 55.700 70 57.300C70.800 54 70.800 51 70 48C73 49.700 76 50.200 79.500 49.700C77 46.500 76.800 43 78 38Z" fill={c.gold} {...line} strokeWidth="2" />
                <Ash d="M47 34C44.500 38.500 42 42 38.500 44.500C42 45.500 44.700 45.200 47.200 44.200C46.300 48 44.700 51 42 53.500C47.200 53.700 51.200 52.200 54 49.200C54.600 53 54.400 56 53.200 59C57.800 57 61 54 62.700 50C64.300 53.300 66.700 55.700 70 57.300C70.800 54 70.800 51 70 48C73 49.700 76 50.200 79.500 49.700C77 46.500 76.800 43 78 38Z" />
                <path d="M49 48.300C50.800 47.500 52.300 46.400 53.500 45M58.300 53C59.700 51 60.500 49 60.900 46.800M68 52C67.200 50 66.700 48.300 66.500 46.500" {...soft} stroke="#f0902f" strokeWidth="1.700" />
                <Part c="cr__ear" o={[51, 32]}>
                  <Shade d={strand(tuft)} from={tuft[0]} to={tuft[3]} stops={[[0, c.sun], [0.450, c.red], [1, c.violet]]} {...line} strokeWidth="2" />
                  <path d={vein(tuft, 0.250, 0.150, 0.700)} {...soft} stroke={c.gold} strokeWidth="1.300" />
                </Part>
                <Shade d="M44.500 28.500C44.500 17.500 52.500 10.500 63 10.500C74 10.500 82 18 82 28.500C82 39.500 73.500 46 63 46C52.500 46 44.500 39 44.500 28.500Z" from={[50, 14]} to={[70, 44]} stops={[[0, c.sun], [0.450, "#ffd566"], [1, "#fff0b0"]]} {...line} />
                <Shade d="M45.700 24.500C47.800 16.500 54.500 11.600 63 11.600C72 11.600 78.800 16.800 80.900 24.500C77.500 20.700 73.500 19.700 70.600 21.500C68.600 22.900 67.300 25 66.200 28C64.800 24.800 62.700 22.500 59.700 21.300C55 19.600 49.700 21 45.700 24.500Z" from={[52, 12]} to={[70, 28]} stops={[[0, c.red], [1, "#f4603f"]]} />
                <path d="M50.500 19C52.700 16.500 55.700 15 59 14.500" {...soft} stroke="#ff9f86" strokeWidth="2.200" />
                <path d="M46.700 36C49.800 42 56 44.900 63 44.900C70 44.900 76.700 42 79.700 36C76.500 38.700 73 40.500 68 41C60 41.700 52 40.500 46.700 36Z" fill="#f6a840" opacity=".6" />
                <Ash d="M44.500 28.500C44.500 17.500 52.500 10.500 63 10.500C74 10.500 82 18 82 28.500C82 39.500 73.500 46 63 46C52.500 46 44.500 39 44.500 28.500Z" />
                <path d="M66.300 12.800L69 16.600 66.700 21.200 64 16.900Z" fill="#ff4f79" {...thin} strokeWidth="1.400" />
                <path d="M66.300 15l1 1.500" {...soft} stroke="#fff" strokeWidth="1" />
                <Cheeks list={[[51, 37.800], [79, 36.800, 2.200]]} c="#f2574f" o={0.450} />
                <Jewels eyes={eyes} iris={["#5a1230", "#d23a50", "#ffd24f"]} rx={5.100} ry={6.900} />
                <Lids eyes={eyes} w={4.900} />
                <g className="cr__snout" style={at(68.500, 36)}>
                  <path className="cr__laugh" d="M65 38C65.500 42.500 71.500 44 73.700 40Z" fill="#8f1c36" {...line} strokeWidth="1.500" />
                  <path d="M63.700 35.600C65.700 33 71.300 32.900 74 35.200C75.700 37 75.900 39.600 74.700 42.100C73 40.300 69.900 40.500 67.400 39.600C64.900 38.700 63 37.300 63.700 35.600Z" fill="#f7a531" {...line} strokeWidth="1.800" />
                  <path d="M66.500 35.700C68.300 34.800 70.600 34.900 72.200 35.800" {...soft} stroke="#ffe9b4" strokeWidth="1.300" />
                </g>
              </g>
            </Part>
          </g>
        </Part>
        <g className="cr__lap">
          <path d="M53 85.500C52.500 82.500 55.500 81.500 57 83.500 58 81.800 61 82 61.500 84 63 82.800 65.500 83.800 65 86H53Z" fill="#c97a24" {...line} strokeWidth="1.900" />
          <path d="M40 85.500C39.500 82.500 42.500 81.500 44 83.500 45 81.800 48 82 48.500 84 50 82.800 52.500 83.800 52 86H40Z" fill="#f0a63a" {...line} strokeWidth="1.900" />
        </g>
        {[[3, 22, 1], [37, -6, 2], [-3, 50, 3]].map(([x, y, n]) => (
          <Free key={n} c={`cb-mote cb-mote--${n}`} o={[x, y]}><path d={FLAME} transform={`translate(${x} ${y + 2}) scale(.34)`} fill="#ffd35c" stroke="#e8622c" strokeWidth="3.600" strokeLinejoin="round" /></Free>
        ))}
      </g>
    ),
  };
})();

// ---------- the yeti ----------
const FLAKE = "M0-6.500V6.500M-5.600-3.250 5.600 3.250M-5.600 3.250 5.600-3.250M-1.700-5.200 0-3.700 1.700-5.200M-1.700 5.200 0 3.700 1.700 5.200M-5.300-1.200-3.200-1.850-3.600-4.100M5.300 1.200 3.200 1.850 3.600 4.100M-5.300 1.200-3.200 1.850-3.600 4.100M5.300-1.200 3.200-1.850 3.600-4.100";
const Flake = ({ x, y, s = 1, ink = "#5b86c8" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} strokeLinecap="round" strokeLinejoin="round" fill="none">
    <path d={FLAKE} stroke={ink} strokeWidth="3.400" />
    <path d={FLAKE} stroke="#fff" strokeWidth="1.500" />
  </g>
);
const YETI = (() => {
  const c = { fur: "#fbfdff", mid: "#d5e3f7", deep: "#a9c3ea", skin: "#7fb4e8", skinDeep: "#5a8fd0", skinLight: "#b5dcf8", ice: [[0, "#5fb0ea"], [0.500, "#b5e8fb"], [1, "#f4ffff"]] };
  const hem = [[23, 57], [14.500, 68.500], [21, 68], [17.500, 79], [26, 76], [27.500, 84.500], [36.500, 79], [42, 86], [50, 80], [58, 86], [63.500, 79], [73, 84], [74, 76], [83.500, 78.500], [80, 68], [87.500, 68], [79.500, 56.500]];
  const mantle = [[25, 51], [17, 61], [24.500, 60.500], [24, 69.500], [33, 64], [38.500, 73], [46, 66], [53, 74], [59.500, 65.500], [68.500, 70.500], [70, 62.500], [80.500, 64], [78, 51]];
  const mane = [[34, 50], [26, 52.500], [29.500, 43.500], [19.500, 45], [27, 34.500], [17.500, 34], [27.500, 25.500], [20.500, 21.500], [32, 18], [31, 8.500], [40.500, 12.500], [46, 3], [50.500, 10], [60, 1], [62, 10], [73.500, 8.500], [71.500, 16], [83, 21.500], [77, 25], [87, 34.500], [78, 34.500], [85, 46], [75.500, 44], [77.500, 54], [69, 50.500], [64.500, 58.500], [58, 53.500], [50.500, 59.500], [46.500, 53.500], [38, 57.500], [34, 50]];
  const hornNear = [[40, 16.500, 4.700], [33.500, 9.500, 3.900], [29.500, 0, 2.500], [31, -9.500, 0.200]];
  const hornFar = [[68, 14, 4.300], [74.500, 6.500, 3.500], [77.500, -2.500, 2.100], [75.500, -11, 0.200]];
  const eyes = [[47.500, 34.500], [65, 34]];
  const Horn = ({ p }) => (
    <>
      <Shade d={strand(p)} from={p[0]} to={p.at(-1)} stops={c.ice} {...line} strokeWidth="2.100" />
      <path d={vein(p, 0.350, 0.120, 0.750)} {...soft} stroke="#fff" strokeWidth="1.500" />
      <path d={rings(p, [0.300, 0.520], -0.120)} {...soft} stroke="#fff" strokeWidth="1.200" opacity=".85" />
    </>
  );
  /** Three flakes go round it: each is there twice, behind it and in front of it, and only one of the two is ever seen. */
  const ROUND = [[1, 0.720], [2, 0.540], [3, 0.620]];
  const Foot = ({ k, x, fill, fur }) => (
    <g className={`cr__leg cr__leg--${k}`} data-p="" style={{ ...at(x + 2, 86), "--s": "8.700px" }}>
      <path d={`M${x - 7} 73L${x - 8.200} 81.500C${x - 8.800} 84.800 ${x - 7} 86 ${x - 4} 86H${x + 9}C${x + 14.500} 86 ${x + 14} 79.600 ${x + 8.500} 79L${x + 7.500} 73Z`} fill={fill} {...line} />
      <path d={`M${x + 3.800} 85.600v-2.300M${x + 8.300} 85.500v-2.300`} fill="none" {...line} strokeWidth="1.500" />
      <path d={`M${x - 8.500} 72L${x - 9.800} 79.500 ${x - 5.600} 77.800 ${x - 3} 81.500 ${x} 77.800 ${x + 3.600} 80.500 ${x + 5} 77 ${x + 9.400} 78 ${x + 8} 72Z`} fill={fur} {...line} strokeWidth="1.900" />
    </g>
  );
  return {
    gait: "two",
    stride: 29,
    label: "tiny yeti",
    idle: ["look", ACTS.frost, ACTS.scratch, "shift", "yawn"],
    whole: false,
    torso: { at: [51, 82] },
    head: { at: [54, 50] },
    face: { eyes, smile: [57, 44], cheeks: [[41, 42], [71, 41.500]] },
    Body: () => (
      <g className="cr__all" data-p="" style={at(50, 86)}>
        {ROUND.map(([n, s]) => <Free key={n} c={`cb-orbit cb-orbit--${n}`} o={[52, 46]}><Flake x={52} y={46} s={s} /></Free>)}
        <Foot k="bf" x={61} fill={c.skinDeep} fur={c.mid} />
        <Foot k="bn" x={41} fill={c.skin} fur={c.fur} />
        <Part c="cr__torso" o={[50, 86]}>
          <g className="cr__breath" data-p="" data-role="bit" style={at(50, 82)}>
            <Part c="cr__arm cr__arm--far" o={[75, 53]}>
              <path d="M84 70.500C81.500 73.500 82.500 78 86 79.300L87.500 77.500 88.800 79.600C90.500 79.500 91.500 78.600 92 77.300L94 77.800C95.800 74.500 94.500 70.500 91 69Z" fill={c.skinDeep} {...line} />
              <path d="M73 48.500C81.500 49.500 90 57 94 67.500L89.800 68 91 72.500 86.500 70.500 85 74.500 81.500 70 78 71.500C77.500 66.500 75 62.500 71 60Z" fill={c.mid} {...line} />
            </Part>
            <path d={`M34 45C29 48 25 52 23 57${tufts(hem, -1)}C77.500 51 74 48 69 45Z`} transform="translate(0 -1)" fill={c.deep} {...line} />
            <path d={`M34 45C29 48 25 52 23 57${tufts(hem, -1)}C77.500 51 74 48 69 45Z`} transform="translate(5.100 2.800) scale(.9)" fill={c.fur} />
            <path d="M37 73.500l2 4M48 75l1.800 4.500M60 74.500l-.4 4.500M70 72l-.8 3.800M30 70l1.500 3.500" {...soft} stroke={c.mid} strokeWidth="2.200" />
            <Life c="cb-fur cb-fur--mantle" o={[52, 48]}>
              <path d={`M35 43C30 45.500 27 48 25 51${tufts(mantle, -1)}C76 48 73 45 68 43Z`} fill={c.fur} {...line} strokeWidth="2" />
              <path d="M31 57l1.500 3.500M39.500 60l2.500 5M50.500 61.500l2.500 5.500M61 60.500l2 4M70 57.500l2.500 3.500" {...soft} stroke={c.deep} strokeWidth="2.200" />
            </Life>
            <Part c="cr__head" o={[54, 50]}>
              <g className="cr__nod" data-p="" data-role="bit" style={at(54, 50)}>
                <Part c="cr__ear" o={[68, 16]}><Horn p={hornFar} /></Part>
                <Part c="cr__ear cr__ear--b" o={[40, 17]}><Horn p={hornNear} /></Part>
                <path d={`M34 50${tufts(mane)}Z`} fill={c.fur} {...line} />
                <path d="M33 25.500C34.500 21 37.500 17.500 41.500 15.500M69 17C72 19 74.300 21.800 75.500 25M36 47.500C39.500 51.500 44 53.500 49.500 54M70 48.500C67 51 63.500 52.700 60 53.300" {...soft} stroke={c.mid} strokeWidth="2.600" />
                <Shade d="M36 36C34.500 24.500 41 19.500 48 21C52 18.300 60 18.300 64 21C71.500 19.500 77.300 25 75.800 36C74.300 46.300 66.500 51 56 51S37.500 46.500 36 36Z" from={[56, 19]} to={[56, 52]} stops={[[0, "#6fa6e2"], [0.600, "#8cc2f0"], [1, "#a8d8f8"]]} {...line} strokeWidth="2.100" />
                <path d="M56 22.300L58.200 25 56 28.300 53.800 25Z" fill="#e9fdff" stroke="#fff" strokeWidth="1" strokeLinejoin="round" />
                <path d="M42 27.600C43.800 25.200 46.800 24 50 24.300M70.300 27.100C68.600 24.700 65.800 23.600 62.600 23.900" fill="none" {...line} strokeWidth="4.300" />
                <path d="M42 27.600C43.800 25.200 46.800 24 50 24.300M70.300 27.100C68.600 24.700 65.800 23.600 62.600 23.900" {...soft} stroke="#fff" strokeWidth="2.100" />
                <Cheeks list={[[41, 42.500], [71.500, 42, 3]]} c="#e87aa5" o={0.550} />
                <Jewels eyes={eyes} iris={["#1d2c66", "#3a78d6", "#a9f3ff"]} rx={4.800} ry={6.200} lash={false} />
                <Lids eyes={eyes} w={4.700} />
                <g className="cr__snout" style={at(57, 42)}>
                  <path d="M54.600 40.300C55.600 39.500 58.700 39.500 59.700 40.300 59.900 41.600 58.400 42.700 57.100 42.700S54.400 41.600 54.600 40.300Z" fill="#3f6bb2" />
                  <g className="cr__mouth">
                    <path d="M53.200 46l1-2.200 1.300 2.500ZM59.300 46.300l1.300-2.500 1 2.200Z" fill="#fff" {...line} strokeWidth=".9" />
                    <path d="M51.800 45C54.300 47.800 60 47.800 62.500 44.800" fill="none" {...line} strokeWidth="1.700" />
                  </g>
                  <Laugh x={57.200} y={44.300} s={0.950} />
                </g>
                <Spark c="cb-frost" o={[66, 46]}>
                  <path d="M68 47C66.500 44.500 68.500 42 71 42.800 72 40 76.500 39.500 78 42.300 81.500 41.300 84.500 44 83.300 47 84.500 50 81 52.300 78.500 50.800 76.500 53 72.500 52.300 71.800 50 69.800 50.800 67.500 49.300 68 47Z" fill="#eefaff" stroke="#8fbbe6" strokeWidth="1.300" opacity=".92" />
                  <path d="M73.500 46.500c1-1.300 3-1.300 3.700 0M78 48.300c.8-1 2-1 2.600 0" {...soft} stroke="#b9dcf5" strokeWidth="1.300" />
                </Spark>
              </g>
            </Part>
            <Part c="cr__arm cr__arm--near" o={[31, 53]}>
              <path d="M10.500 71C7.500 73.500 7.300 77.800 9.800 80.500L11.800 79.200 12.800 81.600C15 82.300 16.800 81.700 18 80.200L20 81C23 78.500 22.800 74 20 71.500Z" fill={c.skin} {...line} />
              <path d="M36 47.500C25 48.500 13.500 57.500 8.500 69.500L13 69.800 11.500 74.500 16.500 72.200 18.500 77 22.300 71.800 26.500 74C27.500 67.500 31.500 62.500 37.500 60" fill={c.fur} {...line} />
              <path d="M27 54.500C22.500 57.500 19 61.500 16.500 66" {...soft} stroke={c.mid} strokeWidth="2.600" />
            </Part>
          </g>
        </Part>
        <g className="cr__lap">
          {[[66, c.skinDeep], [44, c.skin]].map(([x, fill]) => (
            <g key={x}>
              <path d={`M${x - 6.500} 86C${x - 10.500} 84.400 ${x - 10} 76.600 ${x - 6.500} 73.600 ${x - 3} 70.800 ${x + 3} 70.800 ${x + 6.500} 73.600 ${x + 10} 76.600 ${x + 10.500} 84.400 ${x + 6.500} 86Z`} fill={fill} {...line} />
              <path d={`M${x - 3.600} 83.400C${x - 6} 81.400 ${x - 4} 78.200 ${x} 78.200S${x + 6} 81.400 ${x + 3.600} 83.400 ${x - 2} 84.400 ${x - 3.600} 83.400ZM${x - 4.500} 76l.01.01M${x} 74.600l.01.01M${x + 4.500} 76l.01.01`} fill={c.skinLight} stroke={c.skinLight} strokeWidth="2.200" strokeLinecap="round" />
            </g>
          ))}
        </g>
        {ROUND.map(([n, s]) => <Free key={n} c={`cb-orbit cb-orbit--near cb-orbit--${n}`} o={[52, 46]}><Flake x={52} y={46} s={s} /></Free>)}
        <Spark c="cb-snow" o={[52, 14]}>
          {[[18, 2, 0.850], [34, -12, 0.600], [52, -17, 1], [71, -11, 0.650], [87, 3, 0.800]].map(([x, y, s]) => <Flake key={x} x={x} y={y} s={s} />)}
          {[[26, -8], [43, -4], [61, -6], [79, -5]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.200" fill="#fff" stroke="#5b86c8" strokeWidth="1" />)}
        </Spark>
      </g>
    ),
  };
})();

// ---------- the little imp ----------
const IMP = (() => {
  const c = { skin: "#ee8ba1", deep: "#c75e84", light: "#f9b6bf", hair: "#4f2b62", hairDeep: "#351a45", hairLight: "#a567c4", coat: "#5a3570", coatDeep: "#402452", lining: "#e8407b", gold: "#ffcf5c" };
  const hornNear = [[43.500, 18, 4.800], [36.500, 11, 4], [33, 1.500, 2.700], [37, -8, 0.200]];
  const hornFar = [[69, 16, 4.300], [76, 9.500, 3.600], [80, 0.500, 2.300], [77.500, -8.500, 0.200]];
  const tailA = [[44, 72, 2.600], [35, 79.500, 2.500], [23.500, 81.500, 2.400], [12, 78, 2.300], [6, 71.500, 2.200]];
  const tailB = [[8.500, 75, 2.300], [3.500, 68.500, 2.200], [2, 61.500, 2], [3.500, 56, 1.900]];
  const eyes = [[47.500, 38.500], [66.500, 38]];
  const Horn = ({ p }) => (
    <>
      <Shade d={strand(p)} from={p[0]} to={p.at(-1)} stops={[[0, "#3a1a44"], [0.500, "#8d2a5c"], [1, "#ff6f8e"]]} {...line} strokeWidth="2.100" />
      <path d={vein(p, 0.300, 0.150, 0.700)} {...soft} stroke="#ff9db4" strokeWidth="1.400" />
      <path d={rings(p, [0.200, 0.360], 0.040)} {...soft} stroke="#c8527f" strokeWidth="1.300" />
    </>
  );
  const Wing = ({ far }) => (
    <>
      <Shade d="M43 64C40 52 28 43 7 40.500C11 45.500 11.800 51 9.500 57C15.500 56.300 20 58.500 21.800 63.500C27 62 32 64 34.500 70Z" round={[43, 64, 37]} stops={far ? [[0, "#8a2f63"], [1, "#54305f"]] : [[0, "#ff6d8c"], [0.500, "#b03a76"], [1, "#6a3a80"]]} {...line} strokeWidth="2.100" />
      <path d="M28 49.500C22.500 51.500 16 54 10.500 56.500M32.500 54C28.500 57 25 60.300 22 63.300" fill="none" {...line} strokeWidth="1.500" />
      <path d={strand([[43.500, 65, 2.400], [39, 55.500, 2], [28, 47.500, 1.600], [7, 40.500, 0.300]])} fill={c.coatDeep} {...line} strokeWidth="1.900" />
    </>
  );
  const Boot = ({ k, x, fill, cuff }) => (
    <g className={`cr__leg cr__leg--${k}`} data-p="" style={{ ...at(x + 2, 86), "--s": "8.400px" }}>
      <path d={`M${x - 4} 70L${x - 4.600} 80.800C${x - 5.200} 84.600 ${x - 4} 86 ${x - 1.400} 86H${x + 7.800}C${x + 11.400} 86 ${x + 11.600} 83 ${x + 10} 80.400C${x + 8.800} 81.400 ${x + 7} 81.300 ${x + 5.600} 80.200 ${x + 4.600} 79.300 ${x + 4.400} 78 ${x + 4.400} 76L${x + 4.400} 70`} fill={fill} {...line} />
      <path d={`M${x - 5.800} 73.500L${x - 5.400} 78.200 ${x - 1.800} 76.400 ${x + 0.400} 79 ${x + 2.600} 76.400 ${x + 5.800} 77.600 ${x + 5.600} 73.500Z`} fill={cuff} {...line} strokeWidth="1.800" />
    </g>
  );
  return {
    gait: "two",
    stride: 28,
    label: "little imp",
    idle: [ACTS.juggle, "look", ACTS.snicker, "yawn"],
    whole: false,
    torso: { at: [53, 82] },
    head: { at: [55, 54] },
    face: { eyes, smile: [58.500, 48, 5], cheeks: [[42, 46]] },
    Body: () => (
      <g className="cr__all" data-p="" style={at(50, 86)}>
        <Boot k="bf" x={60} fill={c.coatDeep} cuff="#9c2a5a" />
        <Boot k="bn" x={46} fill={c.coat} cuff={c.lining} />
        <Part c="cr__torso" o={[50, 86]}>
          <g className="cr__breath" data-p="" data-role="bit" style={at(50, 82)}>
            <Part c="cb-bat cb-bat--far" o={[66, 60]}>
              <Life c="cb-bat__in cb-bat__in--far" o={[66, 60]}><g transform="translate(109 -2) scale(-1 1)"><Wing far /></g></Life>
            </Part>
            <Part c="cb-bat cb-bat--near" o={[42, 62]}>
              <Life c="cb-bat__in" o={[42, 62]}><Wing /></Life>
            </Part>
            <Part c="cr__tail" o={[43, 72]}>
              <Life c="cb-whip" o={[43, 72]}>
                <Part c="cb-whip__end" o={[7.500, 73.500]}>
                  <Life c="cb-whip__tip" o={[7.500, 73.500]}>
                    <path d={strand(tailB)} fill={c.deep} {...line} strokeWidth="2" />
                    <g transform="translate(4 49.500) rotate(10) scale(1.620)">
                      <path d={HEART} fill="#ff3f74" stroke={INK} strokeWidth="1.400" strokeLinejoin="round" />
                      <path d="M-2.600-1.800C-2.500-2.500-2-2.900-1.400-2.900" {...soft} stroke="#ffc1cf" strokeWidth=".9" />
                    </g>
                  </Life>
                </Part>
                <path d={strand(tailA)} fill={c.skin} />
                <path d={vein(tailA, 1, 0, 0.960)} fill="none" {...line} strokeWidth="2" />
                <path d={vein(tailA, -1, 0, 0.960)} fill="none" {...line} strokeWidth="2" />
              </Life>
            </Part>
            <Part c="cr__arm cr__arm--far" o={[66, 59]}>
              <path d="M63.500 56C70 57 76 61.500 80.500 64.500 82 62.500 84 61.300 86.500 61.500L90 65.500C88 70 84.500 73 80 72.500 73.500 71.300 67.500 68 62.500 64.500Z" fill={c.coatDeep} {...line} />
              <path d="M85.500 65C83.800 62.700 81.800 61.700 80.800 60 82.300 58.700 84.500 59 86 60 87.300 58.500 89.500 58.300 90.700 59.600 92.700 58.900 95.200 60 94.700 62.200 94.200 64.300 92.300 66 90.700 67.200Z" fill={c.deep} {...line} strokeWidth="2" />
              <Part c="cb-hell" o={[89, 57]}>
                <Glow x={89} y={49} size={15} c="#ff5fa0" o={0.500} />
                <Free c="cb-lick" o={[89, 57]}><Fire x={89} y={57} s={1.050} c={["#d42a6a", "#ff7fae", "#fff0f4"]} /></Free>
              </Part>
            </Part>
            <path d="M44 55C39.500 60 36 67 34.500 73.500L31 80 40.500 76.300 45 81 51.500 76.500 58 81 63.500 76.300 73 79.500 71 73C69.500 66.500 67 60 64 55Z" fill={c.coat} {...line} />
            <path d="M35.500 73.800L33.300 78 40.700 75 45.100 79.300 51.500 74.900 57.900 79.300 63.500 74.900 71 77.800 70 73.500 63.500 72 58 76 51.500 72 45 76 40 72.300Z" fill={c.lining} />
            <path d="M42 66C41 68.500 40.300 70.500 39.800 72.500" {...soft} stroke="#7c5290" strokeWidth="2.300" />
            <path d="M54.500 60V71.500" fill="none" {...line} strokeWidth="1.600" />
            <path d="M33.500 47.500C36.500 55 44 60 54.500 61 64.500 60 72.500 55 76 47C77 53 75 58 71 61.500 66.500 60.800 60 61.500 54.500 65.500 49 61.800 43 61 38.500 62 34.500 58.500 32.500 53 33.500 47.500Z" fill={c.coatDeep} {...line} strokeWidth="2.100" />
            <g transform="translate(54.500 65.500) scale(1.060)">
              <path d={HEART} fill={c.gold} {...line} strokeWidth="1.700" />
              <path d="M-2.600-1.800C-2.500-2.500-2-2.900-1.400-2.900" {...soft} stroke="#fff8d8" strokeWidth="1.100" />
            </g>
            <Part c="cr__head" o={[55, 54]}>
              <g className="cr__nod" data-p="" data-role="bit" style={at(55, 54)}>
                <Part c="cr__ear" o={[74, 40]}>
                  <path d="M72.500 35C77.500 28 84.500 24 93 22.800 90.500 31.500 84 39 73.500 42.500Z" fill={c.deep} {...line} strokeWidth="2.100" />
                </Part>
                <Part c="cr__ear cr__ear--b" o={[36, 41]}>
                  <path d="M37.500 35.500C31.500 29.500 23 27 13.500 27.500 17.500 37 26 43.500 36.500 45.500Z" fill={c.skin} {...line} strokeWidth="2.100" />
                  <path d="M32 38.500C28 34.800 24 32.700 19.500 31.500" {...soft} stroke={c.deep} strokeWidth="2.600" />
                  <path d="M22.500 38.500a2 2 0 1 0 .01 0Z" fill="none" stroke={INK} strokeWidth="3" /><path d="M22.500 38.500a2 2 0 1 0 .01 0Z" fill="none" stroke={c.gold} strokeWidth="1.300" />
                </Part>
                <path d="M34 37.500C34 25 43 16.500 55 16.500 67.500 16.500 76 25 76 37.500 76 47.500 68.500 55 58 56.800 46 57.500 34 49.500 34 37.500Z" fill={c.skin} {...line} />
                <path d="M35.500 41C37.500 48.500 45 53.300 57.500 53.300 62 52.700 66 51.200 69.300 48.500 66.500 52.300 62.500 55 58 55.700 47.500 56.300 37.500 50 35.500 41Z" fill={c.deep} />
                <Cheeks list={[[41.500, 47], [72.300, 46.500, 2.800]]} c="#ff5a78" o={0.550} />
                <Jewels eyes={eyes} iris={["#7a2418", "#f2a01e", "#fff08a"]} rx={5} ry={6.200} slit lash={false}>
                  <path d="M41 30.500H53.500L53.800 36.800C50 33.900 46 33.300 41.300 34.900ZM61 30.500H72.800L72.300 34.300C68.500 32.700 64.500 33.200 61.200 36.300Z" fill={c.skin} />
                  <path d="M41 36.300C45.500 33.300 50 33.800 54 37.200M60.900 36.800C64.500 33.300 68.500 32.900 72.800 35.700" fill="none" {...line} strokeWidth="2.300" />
                </Jewels>
                <Lids eyes={eyes} w={5} />
                <g className="cr__snout" style={at(58, 47.500)}>
                  <g className="cr__mouth">
                    <path d="M61.300 48.900L64.300 47.100 63.900 51.300Z" fill="#fff" {...line} strokeWidth="1.100" />
                    <path d="M52 47.200C55.500 50.700 62 50.300 66.500 45.300M65.200 44.400L67.700 46.200" fill="none" {...line} strokeWidth="1.900" />
                  </g>
                  <Laugh x={58.500} y={46.300} s={1.080} fang turn={-5} />
                </g>
                <Horn p={hornFar} />
                <Horn p={hornNear} />
                <Part c="cb-fringe" o={[55, 18]}>
                  <path d="M34.500 41C30 32 31.500 21 39 15 44 11 50 9.500 55.500 9.700 53.500 7 53.500 4 55.500 .5 57.500 4.500 61 7.700 66 10 73.500 13.500 79 21 77.500 32.500 77.300 35.500 76.800 38 75.500 40.500 74 37.300 73 34 72.800 30.500 70.500 32.500 68 33.700 65 34 65.800 31 65.500 28 64 25 61 30.500 56 34 49.500 35 51 32 51.300 29.300 50.500 26.500 47 31 43 34 38.800 35.300 37.600 37.300 37 39.500 36.700 42 35.800 42.300 35 42 34.500 41Z" fill={c.hair} {...line} strokeWidth="2.100" />
                  <path d="M38.500 27C40.500 21.500 45 18 51 16.800M58.500 16.600C64 16.800 69 19.300 71.500 24" {...soft} stroke={c.hairLight} strokeWidth="2.600" />
                  <path d="M55.700 26.500C57.700 24.500 58.700 22.500 59 20.500M43.500 29.500C45 28 46 26.300 46.500 24.500" {...soft} stroke={c.hairDeep} strokeWidth="1.500" />
                </Part>
              </g>
            </Part>
            <Part c="cr__arm cr__arm--near" o={[44, 60]}>
              <path d="M31 70.500C28 72.300 26.600 74.600 27.800 76 28.600 76.900 29.700 76.500 30.400 75.700 29.800 77.800 30.600 79.700 32.100 79.700 33.300 79.700 33.700 78.700 33.800 77.500 34.700 79.200 36.700 79.600 37.600 78.300 38.700 76.700 39 74.500 38.800 72.500Z" fill={c.skin} {...line} strokeWidth="2" />
              <path d="M46.500 56.500C38.500 58.500 32 64.500 29 71.500L40 75.500C41.500 71.500 44.500 68 48 65.500" fill={c.coat} {...line} />
              <path d="M30.300 69L41.200 73" fill="none" stroke={c.lining} strokeWidth="2.200" />
            </Part>
            <Spark c="cb-hell-heart" o={[89, 48]}>
                <Glow x={89} y={48} size={17} c="#ff5fa0" o={0.550} />
                <path d={HEART} transform="translate(89 48) scale(1.750)" fill="#ff3f74" stroke={INK} strokeWidth="1.200" strokeLinejoin="round" />
                <path d={HEART} transform="translate(89 48.600) scale(.95)" fill="#ffc1d6" />
              </Spark>
          </g>
        </Part>
        <g className="cr__lap">
          {[[66, c.coatDeep, "#9c2a5a"], [47, c.coat, c.lining]].map(([x, fill, sole]) => (
            <g key={x}>
              <path d={`M${x - 5} 86C${x - 8.500} 84 ${x - 8} 77.500 ${x - 5} 74.500 ${x - 2.300} 72 ${x + 2.300} 72 ${x + 5} 74.500 ${x + 8} 77.500 ${x + 8.500} 84 ${x + 5} 86Z`} fill={fill} {...line} />
              <path d={`M${x - 2.800} 83.600C${x - 5} 81.500 ${x - 3.500} 76.800 ${x} 76.800S${x + 5} 81.500 ${x + 2.800} 83.600 ${x - 1.400} 84.600 ${x - 2.800} 83.600Z`} fill={sole} />
            </g>
          ))}
        </g>
      </g>
    ),
  };
})();

// ---------- the small ghost ----------
const GHOST = (() => {
  const body = "M39 -2C35 3.500 34 9 37 14.500C29 20 25.500 29.500 26 41C26.300 53 26.500 62 30.500 69.500C36 78.500 44 81.500 54 80C68.500 77.500 77.500 61 78.500 41C79.300 26.500 70.500 13.500 57 11C49.500 9.500 43 5.500 39-2Z";
  const eyes = [[49.500, 40], [68.500, 39.500]];
  const S = {
    s: [[47, 53, 5], [39, 55.500, 6.400], [30.500, 59.500, 5.800], [22.500, 65.500, 3.600], [15, 72, 0.200]],
    a: [[50, 62, 14], [38, 72, 11.500], [24.500, 76.500, 8], [11.500, 74.500, 4.800], [2, 68, 2.300], [-4, 65.500, 0.200]],
    b: [[56, 66, 11], [47, 77, 8.500], [35, 83.500, 5.800], [23, 85, 3.300], [13, 82, 0.200]],
    d: [[62, 66, 10], [59, 77, 7], [52, 85, 4.200], [43, 89, 0.200]],
  };
  const mist = [[0, "#efeaff", 0.950], [0.450, "#b9b3ee", 0.850], [1, "#8f9be8", 0]];
  const Wisp = ({ p }) => {
    const [a, b] = [p[0], p.at(-1)];
    const id = useName();
    return (
      <>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]}><stop offset=".12" stopColor="#6a55a6" stopOpacity="0" /><stop offset=".36" stopColor="#6a55a6" /><stop offset="1" stopColor="#6a55a6" stopOpacity=".35" /></linearGradient>
        <Shade d={strand(p)} from={a} to={b} stops={mist} stroke={`url(#${id})`} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d={vein(p, 0.350, 0.250, 0.800)} {...soft} stroke="#fff" strokeWidth="1.600" opacity=".7" />
      </>
    );
  };
  const Skin = () => {
    const id = useName();
    return (
      <>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="50" y1="52" x2="46" y2="82"><stop offset="0" stopColor={INK} /><stop offset=".9" stopColor={INK} stopOpacity="0" /></linearGradient>
        <Shade d={body} from={[56, 10]} to={[46, 82]} stops={[[0, "#fff"], [0.480, "#f4f0ff"], [0.720, "#cfc9f5", 0.900], [1, "#a9aaf0", 0]]} stroke={`url(#${id})`} strokeWidth="2.300" strokeLinejoin="round" />
      </>
    );
  };
  return {
    gait: "float",
    stride: 40,
    label: "small ghost",
    idle: [ACTS.lantern, "look", ACTS.boo, "sway"],
    whole: true,
    down: 2,
    torso: { at: [52, 78] },
    head: { at: [52, 60] },
    face: { eyes, smile: [60, 50], cheeks: [[42.500, 49.500], [74, 49]] },
    Body: () => (
      <g className="cr__all" data-p="" style={at(50, 86)}>
        <Free c="cb-aura" o={[53, 42]}><Glow x={53} y={42} size={46} c="#cfd4ff" o={0.550} /></Free>
        <Part c="cr__torso" o={[50, 86]}>
          <g className="cr__breath" data-p="" data-role="bit" style={at(50, 82)}>
            <Part c="cr__tail" o={[50, 62]}>
              <Life c="cb-smoke cb-smoke--3" o={[62, 66]}><Wisp p={S.d} /></Life>
              <Life c="cb-smoke cb-smoke--2" o={[56, 66]}><Wisp p={S.b} /></Life>
              <Life c="cb-smoke cb-smoke--1" o={[50, 62]}><Wisp p={S.a} /></Life>
            </Part>
            <Part c="cr__arm cr__arm--far" o={[77, 54]}>
              <Part c="cb-lamp" o={[87.500, 55]}>
                <Life c="cb-lamp__in" o={[87.500, 55]}>
                  <Glow x={87.500} y={70} size={22} c="#ffc65a" o={0.700} />
                  <path d="M87.500 55V60.500" fill="none" stroke={INK} strokeWidth="3.400" strokeLinecap="round" /><path d="M87.500 55V60.500" {...soft} stroke="#e2304f" strokeWidth="1.500" />
                  <path d="M83.500 62.500C83.500 58.700 91.500 58.700 91.500 62.500" fill="none" {...line} strokeWidth="1.900" />
                  <path d="M79 66.500L83 62H92L96 66.500Z" fill="#6a4a86" {...line} strokeWidth="2" />
                  <Shade d="M80.500 66.500H94.500L93.300 79H81.700Z" round={[87.500, 74, 9]} stops={[[0, "#fffbe0"], [0.500, "#ffd964"], [1, "#ff9f3a"]]} {...line} strokeWidth="2" />
                  <Free c="cb-lick" o={[87.500, 78.500]}>
                    <g transform="translate(87.500 78.300) scale(.62)"><path d={FLAME} fill="#ff7a2c" /><path d={FLAME} transform="translate(.2 -.4) scale(.62 .6)" fill="#fffbe6" /></g>
                  </Free>
                  <path d="M84.300 67V78.500M90.700 67V78.500" fill="none" stroke={INK} strokeWidth="1.200" />
                  <path d="M80 79H95L93.500 82.300H81.500Z" fill="#6a4a86" {...line} strokeWidth="2" />
                  <path d="M87.500 82.500V85.500" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" /><path d="M87.500 83V86" {...soft} stroke="#e2304f" strokeWidth="1.300" />
                </Life>
              </Part>
              <path d="M74.500 47.500C81.500 46.500 88 49.500 91 54.500 89 58.500 83 60 75.500 59.500Z" fill="#e6e0fb" {...line} strokeWidth="2.100" />
            </Part>
            <Skin />
            <path d="M28.500 45C28.500 55 29 62 32.500 69C36 75 40 77.500 46 78C38 70 34.500 60 34.500 47C34.500 35.500 37.500 26 43 18.500C33.500 23.500 28.300 33 28.500 45Z" fill="#b7aeea" opacity=".55" />
            <Free c="cb-warm" o={[80, 60]}><Shade d="M57 12.200C70 14.500 77.900 27 77.300 41C76.500 60 68 76 54 78.800C46 79.500 36 77 29 72C32 40 40 22 57 12.200Z" round={[88, 66, 48]} stops={[[0, "#ffae3d", 0.950], [0.500, "#ffd27a", 0.550], [1, "#ffe6b0", 0]]} /></Free>
            <path d="M41 6C40.500 9.500 42 13 45.500 15.500M63 17.500C67.500 20 70.800 23.800 72.500 28.500" {...soft} stroke="#fff" strokeWidth="2.600" />
            <Part c="cr__head" o={[52, 60]}>
              <g className="cr__nod" data-p="" data-role="bit" style={at(52, 60)}>
                <Cheeks list={[[42, 50.500], [75, 49.800, 2.600]]} c="#f0709a" o={0.450} />
                <Jewels eyes={eyes} iris={["#2b2060", "#5f63dc", "#a5f4ff"]} rx={5.800} ry={8.200} lash={false} />
                <Lids eyes={eyes} w={5.300} />
                <g className="cr__snout" style={at(60, 50)}>
                  <path className="cr__mouth" d="M57 50.500C58.500 52.800 61.800 52.800 63.300 50.300" fill="none" {...line} strokeWidth="1.900" />
                  <Laugh x={60.200} y={49.500} s={0.950} />
                </g>
              </g>
            </Part>
            <Part c="cr__arm cr__arm--near" o={[40, 54]}>
              <Shade d={strand(S.s)} from={[46, 52]} to={[17, 72]} stops={[[0, "#fdfcff"], [0.500, "#ece7ff"], [1, "#a9b2f2", 0.600]]} {...line} strokeWidth="2.100" />
              <path d={vein(S.s, 0.500, 0.250, 0.750)} {...soft} stroke="#fff" strokeWidth="1.700" />
              <path d={vein(S.s, -0.450, 0.200, 0.700)} {...soft} stroke="#b9afe9" strokeWidth="1.700" />
            </Part>
          </g>
        </Part>
        <g className="cb-fox">
          <Free c="cb-fox__a" o={[14, 40]}><Glow x={14} y={36} size={9} c="#59d9ff" o={0.500} /><Fire x={14} y={41} s={0.620} c={["#2f9fe0", "#8fecff", "#fff"]} w={1.500} ink="#1f5fa8" /></Free>
          <Free c="cb-fox__b" o={[90, 24]}><Glow x={90} y={21} size={7} c="#59d9ff" o={0.500} /><Fire x={90} y={24} s={0.480} c={["#2f9fe0", "#8fecff", "#fff"]} w={1.400} ink="#1f5fa8" /></Free>
        </g>
      </g>
    ),
  };
})();

export const BEASTS = { dragon: DRAGON, unicorn: UNICORN, phoenix: PHOENIX, yeti: YETI, imp: IMP, ghost: GHOST };
