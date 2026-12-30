// The magic folk (round 8): the elf, the fairy, the mermaid and the angel, on the same sheet as everyone else in cast.jsx (100 by
// 92, the ground at 86, looking right), and drawn as one family of their own: long hair in three tones with a band of light on
// it, eyes like cut stones, cloth with folds and a trim, and one thing each that glows. castFolk.css moves what's theirs.
import { GLINT, INK, line, soft, thin } from "./castParts.jsx";
import { HABITS } from "./critterMoves.js";
import "./castFolk.css";

const at = (o) => ({ transformOrigin: `${o[0]}px ${o[1]}px` });
/** A loose part: the outer group is carried from pose to pose (critters.jsx), the inner one has the small life in it. */
const Part = ({ c, o, live = true, children }) => (
  <g className={c} data-p="" style={at(o)}>
    {live ? (
      <g className={`${c.split(" ").at(-1)}-live`} data-p="" style={at(o)}>
        {children}
      </g>
    ) : (
      children
    )}
  </g>
);
// ---------- the face they share ----------
const BIG = 1.170; // how large the eyes are
/** `far`: the other side of the face, a touch narrower, its lashes turned the other way. */
const Side = ({ x, y, far, turned = true, children }) => <g transform={`translate(${x} ${y}) scale(${far ? (turned ? -1 : 1) * BIG * 0.93 : BIG} ${BIG})`}>{children}</g>;
const EYE = {
  white: "M-4.700.300C-4.700-3.900-2.200-5.700.200-5.700S4.400-3.700 4.300.400C4.200 3.700 2.400 5.300-.100 5.300S-4.600 3.900-4.700.300Z",
  iris: "M.200-5.300C2.700-5.300 4-3 4 .100S2.500 5.200.200 5.200-3.600 3.200-3.600.100-2.300-5.300.200-5.300Z",
  light: "M-3.500 1.300C-2 .300-.900 1.900.200 1.900S2.400.300 3.900 1.300C3.500 3.900 2.100 5.200.200 5.200S-3.100 3.900-3.500 1.300Z",
  glow: "M-2.200 3.500C-1.100 2.900 1.500 2.900 2.600 3.500 1.900 4.500 1.100 4.900.200 4.900S-1.500 4.500-2.200 3.500Z",
  lash: "M-7-2.600C-6-2.700-5.300-3.300-4.700-4.300-3.300-6.500-1.300-7.400.800-7.200 3-7 4.500-5.600 5-3.200 3.800-4.500 2.500-5 .900-5-1.300-5-3-3.700-4-.600-4.600-.700-5.100-.900-5.500-1.200-6.200-1.300-6.700-1.800-7-2.600Z",
};
/** Lashes that lift at their outer end: calm and kind. */
EYE.lifted = "M-7.300-5C-6.300-4.300-5.300-4.500-4.600-5.200-3.200-6.800-1.300-7.400.800-7.200 3-7 4.500-5.600 5-3.200 3.800-4.500 2.500-5 .900-5-1.300-5-3-3.900-3.900-1.300-4.700-1.400-5.400-1.800-5.900-2.400-6.600-3.100-7.100-3.900-7.300-5Z";
const Iris = ({ eye }) => (
  <>
    <path d={EYE.iris} fill={eye[0]} />
    <path d={EYE.light} fill={eye[1]} />
    <path d={EYE.glow} fill={eye[2]} />
    <ellipse cx=".200" cy="-.300" rx="1.500" ry="2.300" fill={INK} />
    <ellipse cx="-1.300" cy="-2.300" rx="1.500" ry="1.700" fill="#fff" />
    <circle cx="2" cy="1.700" r=".800" fill="#fff" />
  </>
);
const Lash = ({ lifted }) => (
  <>
    <path d={lifted ? EYE.lifted : EYE.lash} fill={INK} />
    <path d="M-3.700 3.200C-3.200 4.400-2.300 5.200-1.200 5.500" fill="none" {...line} strokeWidth=".800" />
  </>
);
const LIDS = <path d="M-4.700.200C-2.800 3.300 2 3.300 4 .400M-4.700.200l-1.900-.200M-3.300 2l-1.500 1M-1.100 2.800l-.6 1.400" />;
function FolkFace({ f }) {
  const [[ax, ay], [bx, by]] = f.eyes;
  const [mx, my] = f.smile;
  const both = (part) => (
    <>
      <Side x={ax} y={ay}>{part}</Side>
      <Side x={bx} y={by} far>{part}</Side>
    </>
  );
  return (
    <>
      <g fill={f.cheekFill}>
        {f.cheeks.map(([x, y], i) => (
          <g key={x}>
            <ellipse cx={x} cy={y} rx={i ? 2.9 : 3.5} ry="1.900" opacity=".450" />
            <path d={`M${x - 1.4} ${y + 0.7}l.8-1.400M${x + 0.5} ${y + 0.7}l.8-1.400`} fill="none" stroke={f.cheekFill} strokeWidth=".700" strokeLinecap="round" />
          </g>
        ))}
      </g>
      <path d={f.lifted ? `M${ax - 4.4} ${ay - 10.6}Q${ax - 1.4} ${ay - 12.6} ${ax + 2.4} ${ay - 11.2}M${bx - 2.2} ${by - 11.2}Q${bx + 1.4} ${by - 12.6} ${bx + 4.200} ${by - 10.6}` : `M${ax - 4} ${ay - 9.4}Q${ax - 0.8} ${ay - 11.6} ${ax + 2.8} ${ay - 10.3}M${bx - 2.6} ${by - 10.3}Q${bx + 0.8} ${by - 11.6} ${bx + 3.8} ${by - 9.4}`} fill="none" stroke={f.brow} strokeWidth="1.200" strokeLinecap="round" />
      <g className="cr__open">
        <g className="cr__eyes" style={at([(ax + bx) / 2, ay + 1.5])}>
          {both(<path d={EYE.white} fill="#fffdfb" />)}
          <g className="cf-iris">
            <Side x={ax} y={ay}><Iris eye={f.eye} /></Side>
            <Side x={bx} y={by} far turned={false}><Iris eye={f.eye} /></Side>
          </g>
          {both(<Lash lifted={f.lifted} />)}
        </g>
        <g className="cf-lids" fill="none" {...line} strokeWidth="1.700">
          {both(LIDS)}
        </g>
      </g>
      <g className="cr__shut" fill="none" {...line} strokeWidth="1.700">
        {both(LIDS)}
      </g>
      <g className="cr__glad" fill="none" {...line} strokeWidth="1.800">
        {both(<path d="M-4.500 1.800C-2.900-3.200 1.900-3.200 3.900 1.600M-4.500 1.800l-1.800.100M-3.600-.300l-1.700-.700" />)}
      </g>
      <g className="cr__snout" style={at([mx, my])}>
        <path d={`M${mx + 0.6} ${my - 3.9}l.7.300`} fill="none" stroke={f.nose} strokeWidth="1.100" strokeLinecap="round" />
        <path className="cr__mouth" style={at([mx, my])} d={`M${mx - 2.3} ${my}q2.300 2.100 4.600-.100`} fill="none" {...line} strokeWidth="1.400" />
        <g className="cr__laugh" style={at([mx, my + 1])}>
          <path d={`M${mx - 3.2} ${my - 0.6}c2 .700 4.400.700 6.400 0 0 3.500-1.400 5.200-3.200 5.200s-3.200-1.700-3.200-5.200Z`} fill="#8f1c36" {...line} strokeWidth="1.300" />
          <path d={`M${mx - 1.8} ${my + 3.5}c.7-1.500 2.900-1.500 3.600 0-1 1.300-2.600 1.300-3.600 0Z`} fill="#f2788a" />
        </g>
      </g>
    </>
  );
}

// ---------- the elf ----------
const E = { skin: "#ffeadd", shade: "#f8cfbf", far: "#f8d9ca", hair: "#eef1fc", hairMid: "#ccd4f1", hairDeep: "#a3acd9", shine: "#ffffff", cloak: "#3f7f61", cloakDeep: "#2d604d", cloakLit: "#6bab84", trim: "#f3cf73", linen: "#fdf8ea", linenShade: "#e7dec6", leaf: "#8cc48a" };
const LEAF = "M0 0C-2.600-2-2.900-5.200 0-8.400 2.900-5.200 2.600-2 0 0Z";
const Leaf = ({ x, y, r = 0, s = 1, fill, vein = "#3f7f61" }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
    <path d={LEAF} fill={fill} stroke={INK} strokeWidth={1.4 / s} strokeLinejoin="round" />
    <path d="M0-1V-5.500" fill="none" stroke={vein} strokeWidth={0.8 / s} strokeLinecap="round" />
  </g>
);
/** A small light that lives: a star in soft rings. */
const Light = ({ x, y }) => (
  <Part c="cf-light" o={[x, y]}>
    <circle cx={x} cy={y} r="8.500" fill="#6fe0a0" opacity=".180" />
    <circle cx={x} cy={y} r="6" fill="#7be8a8" opacity=".340" />
    <circle cx={x} cy={y} r="3.900" fill="#e9ffb8" />
    <g className="cf-star" style={at([x, y])}>
      <path d={GLINT} transform={`translate(${x} ${y}) scale(1.080)`} fill="#fff" stroke="#58b886" strokeWidth=".700" strokeLinejoin="round" />
    </g>
  </Part>
);

/** Somebody small sitting: two feet towards you. */
const Toes = ({ a = 47, b = 61, near, far, sole, sole2 = sole }) => (
  <>
    {[[b, far, sole2], [a, near, sole]].map(([x, fill, under]) => (
      <g key={x}>
        <path d={`M${x - 4.2} 86C${x - 6.8} 82 ${x - 5} 76.800 ${x} 76.800S${x + 6.8} 82 ${x + 4.2} 86Z`} fill={fill} {...line} strokeWidth="2" />
        <path d={`M${x - 1.9} 84.300C${x - 3.400} 82.600 ${x - 2.300} 80.300 ${x} 80.300S${x + 3.400} 82.600 ${x + 1.900} 84.300 ${x - 1} 85 ${x - 1.900} 84.300Z`} fill={under} />
      </g>
    ))}
  </>
);
/** Small loose magic (dust, sparks, drops, bubbles): it's gone while they are small or only a picture (castFolk.css). */
const Loose = ({ c, children }) => (
  <g className={`cf-loose ${c}`} data-p="">
    {children}
  </g>
);
const Glint = ({ x, y, s = 1, fill = "#ffe27a", edge = "#c98a2b" }) => <path d={GLINT} transform={`translate(${x} ${y}) scale(${s})`} fill={fill} stroke={edge} strokeWidth={0.9 / s} strokeLinejoin="round" />;
/** One bit of magic in the air, or a few that go together. */
const Fleck = ({ children, ...one }) => <g className="cf-fleck">{children ?? <Glint {...one} />}</g>;
const FACE = "M36.500 35C36.500 45 41.500 52.800 50 56.200 53.300 57.500 57.500 57.500 60.800 56.200 69 52.800 73.800 45 73.800 35 73.800 24 66 17 55 17S36.500 24 36.500 35Z";

// ---------- the fairy ----------
const F = { skin: "#9a5f41", far: "#84503a", lit: "#b97b57", shade: "#7d4a35", hair: "#6d3766", hairMid: "#532a50", hairLit: "#9c5a90", shine: "#d79ac6", petal: "#ff9dbb", petalLit: "#ffc9d8", petalDeep: "#e7689a", gold: "#ffd75e", green: "#79b56a" };
/** Five petals; `c`: their colour. */
const Bloom = ({ x, y, s = 1, r = 0, c = "#fff6f3" }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
    <path d="M0-1.400C-2.600-5.600 2.600-5.600 0-1.400 1.500-5.400 5.800-3.100 1.300-.400 6-.400 4.800 4.400.800 1.100 2.600 5.400-2.600 5.400-.800 1.100-4.800 4.400-6-.400-1.300-.400-5.800-3.100-1.500-5.400 0-1.400Z" fill={c} stroke={INK} strokeWidth={2.800 / s} strokeLinejoin="round" />
    <path d="M0-1.400C-2.600-5.600 2.600-5.600 0-1.400 1.500-5.400 5.800-3.100 1.300-.400 6-.400 4.800 4.400.800 1.100 2.600 5.400-2.600 5.400-.800 1.100-4.800 4.400-6-.400-1.300-.400-5.800-3.100-1.500-5.400 0-1.400Z" fill={c} stroke={c} strokeWidth=".700" />
    <circle r="1.500" fill="#ffc94d" />
  </g>
);
const WINGS = {
  near: ["M44 57C41 44 34 28 23.500 17 15 8.500 4.500 4.500 1.500 10.500-1.500 18 2.500 32 10 42 17.500 52 30 58.500 44 57Z", "M43.500 59.500C33 56.500 19 58.500 11.500 65.500 6.500 70.500 8.500 76.500 14 77 17.500 77.300 18.500 79.500 17.500 83 17.300 85.500 19.500 86.300 21.500 84.500 24.800 81.500 25.500 78.500 28 75.500 32.500 70 38.500 65.500 43.500 59.500Z"],
  far: ["M64 56C67 44 74.500 28.500 85 18.500 92.500 11.500 101.500 8.500 103.500 14.500 105.500 21.500 101 33.500 94 42 86.500 51 75.500 57 64 56Z", "M64.500 58.500C74.500 56 87 58.500 93.500 65 98 69.800 96 75 91 75.300 88 75.500 87 77.500 87.800 80.500 88 82.700 86 83.300 84.200 81.800 81.200 79 80.500 76.500 78.200 73.800 74 69 69 64.500 64.500 58.500Z"],
};

// ---------- the angel ----------
const A = { skin: "#f9d3b0", far: "#efc09a", shade: "#eeb996", hair: "#ffeebb", hairMid: "#f8d58d", hairDeep: "#dfa95a", shine: "#fffdf0", robe: "#fffdf7", robeMid: "#eef0fb", robeDeep: "#cdd5f0", gold: "#ffd45c", goldDeep: "#e0a030", wing: "#ffffff", wingMid: "#e6ebfd", wingLine: "#aab8e6" };
const n1 = (v) => Math.round(v * 10) / 10;
/** One feather from its root to its tip, `w` wide, bent a little to its left. */
const quill = ([x, y], [tx, ty], w, bend = 0.12) => {
  const [dx, dy] = [tx - x, ty - y];
  const long = Math.hypot(dx, dy);
  const [ux, uy, nx, ny] = [dx / long, dy / long, dy / long, -dx / long];
  const p = (along, side) => `${n1(x + ux * long * along + nx * (side * w + bend * long * Math.sin(Math.PI * along)))} ${n1(y + uy * long * along + ny * (side * w + bend * long * Math.sin(Math.PI * along)))}`;
  return `M${p(0, 0.3)}C${p(0.35, 0.56)} ${p(0.7, 0.62)} ${p(0.9, 0.42)} ${p(0.97, 0.32)} ${p(1.01, 0.12)} ${p(1, -0.06)} ${p(0.96, -0.36)} ${p(0.66, -0.56)} ${p(0, -0.32)}Z`;
};
/** A tall wing: long feathers fanned out from its arm, a row of short ones over them, and the arm. `m` says where a point goes. */
const wingOf = (m) => {
  const row = (list, w, way) => list.map(([a, b]) => quill(m(a), m(b), w, way));
  const [bend, tipOf] = [m([1, 0])[0] > m([0, 0])[0] ? 0.1 : -0.1, (d) => d.match(/-?[\d.]+ -?[\d.]+/g)];
  // (The uppermost of the lower feathers has a dark edge at its end alone: it lies on the next ones.)
  const top = tipOf(quill(m([31, 46]), m([4, 52.5]), 10, bend));
  return {
    end: bend > 0 ? `M${top[0]}C${top.slice(1, 7).join(" ")}` : `M${top[3]}C${top.slice(4).join(" ")}`,
    long: row([[[40, 60], [27, 71]], [[37, 56], [18, 67.5]], [[34, 51], [10, 61]], [[31, 46], [4, 52.5]], [[29, 40], [0, 42.5]], [[27, 34], [-1.5, 31.5]], [[26, 28], [0, 20.5]], [[26, 22], [4.5, 10.5]], [[27, 17], [12.5, 2.5]]], 10, bend),
    short: row([[[41, 58], [30, 63.5]], [[38, 52.5], [23.500, 57.500]], [[35, 46.500], [17.500, 49]], [[32.500, 40], [14, 39.500]], [[30.500, 33], [13, 29.500]], [[29.500, 26.500], [15, 20]], [[29.500, 20.500], [19.500, 11.500]]], 8.500, bend),
    arm: (() => {
      const p = (x, y) => m([x, y]).map(n1).join(" ");
      return `M${p(45, 61)}C${p(43.5, 47)} ${p(39.5, 33)} ${p(33.5, 22)}C${p(30.5, 16)} ${p(25, 9)} ${p(18, 4.500)}C${p(19, 12)} ${p(22, 17)} ${p(24.500, 21.500)}C${p(23.500, 25)} ${p(24.500, 28.500)} ${p(27, 31)}C${p(26.500, 35)} ${p(28, 38.500)} ${p(30.500, 40.500)}C${p(30.500, 45)} ${p(32.500, 48.500)} ${p(35.500, 50.500)}C${p(36, 55)} ${p(39.500, 59.500)} ${p(45, 61)}Z`;
    })(),
  };
};
const NEAR = wingOf(([x, y]) => [x, y]);
const FAR = wingOf(([x, y]) => [n1(64 + (44 - x) * 0.86), n1(y * 0.95 + 3)]);
/** The second, small pair, low on the back. */
const SMALL = [[[42, 63], [30, 82.500]], [[41, 63], [21.500, 81.500]], [[40, 63], [15, 77]], [[40, 62], [12.500, 70]]].map(([a, b]) => quill(a, b, 8, 0.1));
const SMALL_FAR = [[[66, 63], [77, 82]], [[67, 63], [85.500, 80.500]], [[68, 63], [91.500, 76]], [[68, 62], [94, 69.500]]].map(([a, b]) => quill(a, b, 7.500, -0.1));
const Feathers = ({ of, fill, w = 1.700, ink = A.wingLine }) => of.map((d) => <path key={d} d={d} fill={fill} stroke={ink} strokeWidth={w * 0.65} strokeLinejoin="round" />);
/** What's nearest the arm leads, the lower feathers come after it, and the long ones at the tip last (`side`: near or far). */
const Wing = ({ of, fill, mid, side, at: [wrist, elbow] }) => {
  const some = (feathers, c, rims, o) => (
    <g className={`cf-${c}--${side}-live`} data-p="" style={at(o)}>
      <path d={rims.join("")} fill="none" {...line} strokeWidth="3.700" />
      <Feathers of={feathers} fill={fill} />
    </g>
  );
  return (
    <>
      <path d={of.arm} fill="none" {...line} strokeWidth="3.700" />
      {some(of.long.slice(4), "tip", of.long.slice(4), wrist)}
      {some(of.long.slice(0, 4), "mid", [...of.long.slice(0, 3), of.end], elbow)}
      <Feathers of={of.short} fill={mid} />
      <path d={of.arm} fill={fill} stroke={A.wingLine} strokeWidth="1.100" strokeLinejoin="round" />
    </>
  );
};
/** The ring of light over the angel: it lies in the air, and its rays go round in it. */
const RAYS = Array.from({ length: 10 }, (_, i) => i * 36);

// ---------- the mermaid ----------
const M = { skin: "#b9774f", far: "#a06341", lit: "#d79a6d", shade: "#9a5d40", hair: "#2fa3ad", hairMid: "#1d7488", hairLit: "#5fd0c8", shine: "#b6f5e6", rose: "#ff93b2", orchid: "#c07ce6", violet: "#7c80ee", fin: "#ffc1de", pearl: "#fffaf2" };

const Bubble = ({ x, y, r }) => (
  <g className="cf-fleck">
    <circle cx={x} cy={y} r={r} fill="#dff8ff" fillOpacity=".620" stroke="#2f8ea8" strokeWidth="1.100" />
    <path d={`M${n1(x - r * 0.55)} ${n1(y - r * 0.1)}A${n1(r * 0.6)} ${n1(r * 0.6)} 0 0 1 ${n1(x - r * 0.05)} ${n1(y - r * 0.6)}`} fill="none" stroke="#fff" strokeWidth={r > 5 ? 1.6 : 1} strokeLinecap="round" />
  </g>
);

// ---------- what they do now and then ----------
// (Written like the ones in critterMoves.js: [when, 0 to 1, { x, y, turn, wide, tall, lean, o: how far it's to be seen }].)
const EARS = (stops) => [[".cr__ear--b", stops], [".cr__ear:not(.cr__ear--b)", stops.map(([when, { turn = 0, ...more }]) => [when, { ...more, turn: -turn }]), 40]];
/** Both wings of a pair the same way. */
const PAIR = (name, stops, late) => [[`.cf-${name}--near-live`, stops, late], [`.cf-${name}--far-live`, stops.map(([when, { turn = 0, x = 0, ...more }]) => [when, { ...more, x: -x, turn: -turn }]), late]];
/** Eyes shut from the one moment to the other, lid down first. */
const LID = { y: 1.6, wide: 1.02, tall: 0.34 };
const SHUT = ([a, b], by = 0.03) => [
  [".cr__eyes", [[a - by, {}], [a, LID], [b, LID], [b + by, {}]]],
  [".cr__open", [[a, { o: 1 }], [a + 0.001, { o: 0 }], [b, { o: 0 }], [b + 0.001, { o: 1 }]]],
  [".cr__shut", [[a, { o: 0 }], [a + 0.001, { o: 1 }], [b, { o: 1 }], [b + 0.001, { o: 0 }]]],
];
/** A small round mouth from the one moment to the other, `size` of a laugh. */
const ROUND = ([a, b], size) => [
  [".cr__mouth", [[a, { o: 1 }], [a + 0.01, { o: 0 }], [b, { o: 0 }], [b + 0.01, { o: 1 }]]],
  [".cr__laugh", [[a, { o: 0, wide: size * 0.7, tall: size * 0.6 }], [a + 0.01, { o: 1, wide: size * 0.7, tall: size * 0.6 }], [a + 0.06, { o: 1, wide: size, tall: size * 1.2 }], [b - 0.05, { o: 1, wide: size * 0.95, tall: size * 1.2 }], [b, { o: 1, wide: size * 0.8, tall: size * 0.5 }], [b + 0.01, { o: 0, wide: size * 0.8, tall: size * 0.5 }]]],
];
/** The eyes go first, the head after them, and something out there is worth a second look. */
const GAZE = (...parts) => ({
  name: "gaze",
  ms: 3000,
  head: [[0.16, { x: -0.8, turn: -3.4 }], [0.42, { x: -0.8, turn: -3.8 }], [0.58, { x: 0.8, y: -0.7, turn: 3 }], [0.86, { x: 0.7, y: -0.6, turn: 3.2 }]],
  parts: [[".cf-iris", [[0.07, { x: -1.1 }], [0.4, { x: -1.1, y: -0.2 }], [0.48, { x: 1, y: -0.6 }], [0.84, { x: 1, y: -0.6 }], [0.92, {}]]], ...parts],
});
const YAWN = { ...HABITS.yawn, name: "yawn", shut: false, parts: SHUT([0.2, 0.72], 0.05) };
/** The light leaves its hand, flies once round it, over its head and past in front, and comes home; it looks after it all the way. */
const LIFT = (() => {
  const way = [[-8, -43], [-35, -50], [-62, -45], [-76, -23], [-77, 1], [-57, 17], [-30, 21], [-7, 11]];
  const eyes = [[1, -1], [0.3, -1.4], [-0.9, -1.2], [-1.3, -0.3], [-1.3, 0.5], [-0.8, 1.1], [0.1, 1.2], [0.9, 0.7]];
  const head = [[-0.4, -4.6], [-0.9, -3.4], [-0.9, -5.4], [-0.2, -5], [0.5, -2.4], [1, 1.2], [1.1, 3], [0.8, 3.4]];
  const when = (i, late = 0) => 0.18 + i * 0.075 + late;
  return {
    name: "light",
    ms: 4600,
    head: [[0.08, { y: 0.7, turn: 2.4 }], ...head.map(([y, turn], i) => [when(i, 0.03), { y, turn }]), [0.86, { y: 0.9, turn: 1.6 }], [0.93, { turn: -0.4 }]],
    torso: [[0.08, { y: 0.4, tall: 0.985 }], [0.2, { y: -0.6, tall: 1.018, wide: 0.992 }], [0.42, { turn: -1.2, tall: 1.006 }], [0.66, { turn: 0.9 }], [0.8, { tall: 0.985, wide: 1.006 }], [0.9, {}]],
    parts: [
      [".cf-light-live", [[0.08, { x: -0.6, y: 3, wide: 0.88, tall: 0.88 }], ...way.map(([x, y], i) => [when(i), { x, y, wide: 1.14, tall: 1.14 }]), [0.79, { y: 1.6, wide: 1.4, tall: 1.4 }], [0.87, { y: -1.6, wide: 0.92, tall: 0.92 }]]],
      [".cr__arm--far", [[0.08, { turn: 7 }], [0.17, { turn: -24 }], [0.3, { turn: -12 }], [0.68, { turn: -9 }], [0.8, { turn: 7 }], [0.9, { turn: -2 }]]],
      [".cf-sparks__all", [[0.77, { o: 0, x: 6, y: 27, wide: 0.3, tall: 0.3 }], [0.8, { o: 1, x: 6, y: 27, wide: 0.6, tall: 0.6 }], [0.87, { o: 1, x: 6, y: 26, wide: 0.86, tall: 0.86, turn: 14 }], [0.97, { o: 0, x: 6, y: 31, wide: 0.96, tall: 0.96, turn: 26 }]]],
      [".cf-iris", [[0.07, { x: 0.8, y: 0.8 }], ...eyes.map(([x, y], i) => [when(i, 0.01), { x, y }]), [0.82, { x: 0.9, y: 0.6 }], [0.93, {}]]],
      // (Its ears turn after it, each when it's on their side.)
      [".cr__ear--b", [[0.1, { turn: -4 }], [0.26, { turn: 4 }], [0.38, { turn: 13 }], [0.5, { turn: 9 }], [0.62, { turn: -4 }], [0.8, { turn: 4 }], [0.9, { turn: -1 }]]],
      [".cr__ear:not(.cr__ear--b)", [[0.1, { turn: 4 }], [0.22, { turn: -13 }], [0.34, { turn: -8 }], [0.5, { turn: 3 }], [0.7, { turn: -3 }], [0.82, { turn: -10 }], [0.92, { turn: 2 }]]],
      [".cf-hair-live", [[0.1, { lean: 1.4 }], [0.28, { lean: -2.8 }], [0.46, { lean: -4 }], [0.64, { lean: 1.6 }], [0.8, { lean: 3.4 }], [0.91, { lean: -1.2 }]], 60],
    ],
  };
})();
/** A breath of wind out of the woods goes through it, and two leaves with it. */
/** (One over its head and one past its cloak: never across the face.) */
const LEAFY = ([a, b, c, d, e], r) => [[0.1, { o: 0 }], [0.15, { o: 1, x: -8, y: a, turn: -40 * r }], [0.27, { x: -30, y: b, turn: -120 * r }], [0.4, { x: -56, y: c, turn: -210 * r }], [0.54, { x: -80, y: d, turn: -300 * r }], [0.66, { o: 1, x: -102, y: e, turn: -390 * r }], [0.73, { o: 0, x: -112, y: e + 3, turn: -430 * r }], [0.98, { o: 0 }]];
const BREEZE = {
  name: "breeze",
  ms: 3400,
  head: [[0.12, { turn: -1.6 }], [0.26, { x: -0.9, y: 0.4, turn: -3.4 }], [0.5, { x: -0.8, y: 0.2, turn: -2.6 }], [0.7, { turn: 1.8 }]],
  torso: [[0.12, { turn: 0.6 }], [0.28, { turn: -2 }], [0.5, { turn: -1.6 }], [0.7, { turn: 0.9 }]],
  parts: [
    ...SHUT([0.24, 0.52]),
    [".cf-hair-live", [[0.1, { lean: 2 }], [0.27, { lean: -9.5 }], [0.36, { lean: -6 }], [0.47, { lean: -9 }], [0.64, { lean: 4 }], [0.78, { lean: -1.8 }], [0.9, { lean: 0.6 }]]],
    [".cf-cloak-live", [[0.1, { lean: 2 }], [0.29, { lean: -10, tall: 0.97 }], [0.38, { lean: -6 }], [0.49, { lean: -9.5, tall: 0.97 }], [0.66, { lean: 4 }], [0.8, { lean: -1.6 }]]],
    [".cf-lock:not(.cf-lock--far)", [[0.1, { turn: -2 }], [0.27, { turn: 12 }], [0.36, { turn: 7 }], [0.47, { turn: 11 }], [0.64, { turn: -5 }], [0.78, { turn: 2 }]], 40],
    [".cr__ear--b", [[0.1, { turn: -3 }], [0.27, { turn: 7 }], [0.35, { turn: 4 }], [0.45, { turn: 8 }], [0.62, { turn: -5 }], [0.76, { turn: 1.6 }]]],
    [".cr__ear:not(.cr__ear--b)", [[0.1, { turn: 3 }], [0.25, { turn: -13 }], [0.34, { turn: -8 }], [0.44, { turn: -13 }], [0.61, { turn: 5 }], [0.75, { turn: -1.6 }]]],
    [".cf-light-live", [[0.1, { x: 1 }], [0.28, { x: -5, y: 1 }], [0.48, { x: -4, y: -1 }], [0.68, { x: 1.6 }]]],
    [".cf-leaves__a", LEAFY([-12, -27, -31, -20, 2], 1)],
    [".cf-leaves__b", LEAFY([4, 9, 6, 9, 15], 1.2), 260],
  ],
};
/** Where a body has to be put so that it turns around its own middle (`.cr__all` turns around the ground under it). */
const spun = (turn, x, y, [cx, cy] = [4, -34]) => {
  const [c, s] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)];
  return { x: x + cx - (c * cx - s * cy), y: y + cy - (s * cx + c * cy), turn };
};
const flaps = (n, from, to, up, down) => Array.from({ length: n * 2 }, (_, i) => [from + ((to - from) * (i + 1)) / (n * 2), i % 2 ? down : up]);
/** Once right over itself in the air, and the way it flew stays there as a wreath of dust. */
const LOOP = {
  name: "loop",
  only: "stand",
  ms: 2900,
  parts: [
    [".cr__all", [[0.09, { y: 3, tall: 0.955, wide: 1.03 }], ...Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [0.16 + i * 0.036, spun((-i / 12) * 360, 11 * Math.sin(a), -10 * (1 - Math.cos(a)))]; }), [0.7, { y: 2.4, tall: 0.97, wide: 1.02 }], [0.82, { y: -1.4 }]]],
    ...PAIR("wing", [[0.08, { turn: 10, wide: 0.7 }], ...flaps(9, 0.08, 0.6, { turn: 12, wide: 0.66 }, { turn: -10, wide: 1.04 }), [0.72, { turn: -8, wide: 1.05 }], [0.86, { turn: 3 }]]),
    ...PAIR("hind", [[0.09, { turn: 8, wide: 0.76 }], ...flaps(9, 0.09, 0.61, { turn: 9, wide: 0.72 }, { turn: -8, wide: 1.03 }), [0.73, { turn: -6, wide: 1.04 }], [0.87, { turn: 2 }]]),
    [".cf-hair-live", [[0.1, { tall: 0.97, wide: 1.02 }], [0.26, { turn: 9, tall: 1.02 }], [0.42, { turn: 11, wide: 1.03 }], [0.58, { turn: 6 }], [0.7, { turn: -4, tall: 0.97, wide: 1.03 }], [0.84, { turn: 1.4 }]]],
    [".cf-skirt-live", [[0.1, { tall: 0.95, wide: 1.05 }], [0.26, { turn: 10, tall: 1.04, wide: 0.94 }], [0.42, { turn: 9, wide: 1.05 }], [0.58, { turn: 5 }], [0.71, { turn: -3, tall: 0.92, wide: 1.09 }], [0.85, { tall: 1.02, wide: 0.98 }]]],
    [".cr__arm--near", [[0.1, { turn: -8 }], [0.24, { turn: 46 }], [0.56, { turn: 52 }], [0.74, { turn: -6 }]]],
    [".cr__arm--far", [[0.1, { turn: 8 }], [0.24, { turn: -46 }], [0.56, { turn: -52 }], [0.74, { turn: 6 }]]],
    [".cf-ring__all", [[0.22, { o: 0, wide: 0.72, tall: 0.72, turn: 20 }], [0.42, { o: 0.75, wide: 0.9, tall: 0.9, turn: 8 }], [0.6, { o: 1, wide: 1, tall: 1 }], [0.76, { o: 1, y: 3, wide: 1.04, tall: 1.04, turn: -5 }], [0.95, { o: 0, y: 13, wide: 1.08, tall: 1.08, turn: -10 }]]],
  ],
};
/** Its own dust tickles: up goes the nose, and out it comes. */
const SNEEZE = {
  name: "sneeze",
  ms: 2200,
  head: [[0.14, { y: -0.6, turn: -4 }], [0.22, { y: -0.4, turn: -3 }], [0.36, { y: -1.6, turn: -9 }], [0.42, { x: 1.4, y: 2.4, turn: 9 }], [0.52, { x: 0.8, y: 1.6, turn: 6 }], [0.66, { y: -0.5, turn: -2 }], [0.8, { turn: 0.6 }]],
  parts: [
    ...SHUT([0.2, 0.56]),
    [".cr__all", [[0.36, { y: -1.4, tall: 1.025, wide: 0.99 }], [0.42, { x: -1.4, y: 0.8, turn: 2.6, tall: 0.955, wide: 1.02 }], [0.5, { x: -4, y: 0.6, turn: 1.6 }], [0.66, { x: -2.4, y: -1, tall: 1.01 }], [0.86, { x: 0.4 }]]],
    ...ROUND([0.32, 0.52], 0.4),
    ...PAIR("wing", [[0.34, { turn: 12, wide: 0.72 }], [0.42, { turn: -14, wide: 1.05 }], [0.5, { turn: 8, wide: 0.8 }], [0.58, { turn: -7, wide: 1.02 }], [0.68, { turn: 4, wide: 0.92 }], [0.8, {}]]),
    ...PAIR("hind", [[0.36, { turn: 9, wide: 0.78 }], [0.44, { turn: -11, wide: 1.04 }], [0.52, { turn: 6, wide: 0.84 }], [0.6, { turn: -5 }], [0.7, { turn: 3 }], [0.82, {}]]),
    [".cf-hair-live", [[0.36, { tall: 1.02, wide: 0.985 }], [0.44, { turn: -3, tall: 0.965, wide: 1.03 }], [0.58, { turn: 1.4, tall: 1.015 }], [0.72, {}]]],
    [".cf-skirt-live", [[0.36, { tall: 1.04, wide: 0.95 }], [0.44, { tall: 0.92, wide: 1.09 }], [0.58, { tall: 1.02, wide: 0.98 }], [0.72, {}]]],
    [".cf-puff__all", [[0.4, { o: 0, x: -12, wide: 0.15, tall: 0.15 }], [0.44, { o: 1, x: -4, wide: 0.7, tall: 0.7 }], [0.58, { o: 1, x: 3, wide: 1.02, tall: 1.02, turn: 8 }], [0.86, { o: 0, x: 5, y: 8, wide: 1.16, tall: 1.16, turn: 16 }]]],
  ],
};
/** It opens its hands and its wings, and the light over it comes on. */
const BLESS = {
  name: "bless",
  ms: 4200,
  head: [[0.12, { y: -0.4, turn: -1.6 }], [0.32, { y: 1.6, turn: 5 }], [0.64, { y: 1.6, turn: 5.4 }], [0.82, { y: -0.6, turn: -1.6 }], [0.92, { turn: 0.4 }]],
  parts: [
    ...SHUT([0.24, 0.68]),
    [".cr__all", [[0.12, { y: 1, tall: 0.985, wide: 1.006 }], [0.36, { y: -2.4, tall: 1.015, wide: 0.995 }], [0.64, { y: -2.8, tall: 1.013, wide: 0.996 }], [0.84, { y: 0.6, tall: 0.992 }]]],
    ...PAIR("wing", [[0.12, { turn: -3, wide: 0.95 }], [0.36, { turn: 9, wide: 1.05, tall: 1.03 }], [0.62, { turn: 8, wide: 1.05, tall: 1.03 }], [0.82, { turn: -4, wide: 1.01 }], [0.92, { turn: 1 }]]),
    ...PAIR("small", [[0.14, { turn: 3 }], [0.4, { turn: -12, wide: 1.06, tall: 1.05 }], [0.64, { turn: -11, wide: 1.05, tall: 1.05 }], [0.84, { turn: 4 }], [0.93, { turn: -1 }]]),
    [".cr__arm--near", [[0.12, { turn: -7 }], [0.36, { turn: 27 }], [0.64, { turn: 25 }], [0.84, { turn: -4 }]]],
    [".cr__arm--far", [[0.12, { turn: 7 }], [0.36, { turn: -27 }], [0.64, { turn: -25 }], [0.84, { turn: 4 }]]],
    [".cf-halo-live", [[0.14, { y: 1.4 }], [0.38, { y: -3, wide: 1.09, tall: 1.09, turn: -3 }], [0.62, { y: -3.4, wide: 1.09, tall: 1.09, turn: 2 }], [0.84, { y: 1 }], [0.93, { y: -0.3 }]]],
    [".cf-stars__all", [[0.3, { o: 0, y: -8, wide: 0.8, tall: 0.8 }], [0.42, { o: 1, y: -5, wide: 0.93, tall: 0.93 }], [0.6, { o: 1, y: 2, turn: 4 }], [0.8, { o: 0, y: 10, wide: 1.04, tall: 1.04, turn: 8 }]]],
  ],
};
/** It shakes its feathers out, as birds do, lays them right again, and one of them has come loose. */
const RUFFLE = (() => {
  const shakes = (n, from, size, by) => Array.from({ length: n }, (_, i) => [from + i * 0.02, by((i % 2 ? -1 : 1) * size * Math.sin((Math.PI * (i + 1)) / (n + 1)))]);
  return {
    name: "ruffle",
    ms: 5200,
    head: [[0.04, { y: 0.6, turn: 2 }], [0.12, { y: 0.8, turn: 3.4 }], [0.22, { y: 0.6, turn: 2 }], [0.28, { y: -0.7, turn: -2 }], [0.36, { turn: -3 }], [0.62, { x: -0.8, y: 0.8, turn: -5 }], [0.8, { x: -0.8, y: 1.4, turn: -5.6 }], [0.92, { turn: 0.5 }]],
    parts: [
      [".cr__all", [[0.05, { y: 0.6, tall: 0.975, wide: 1.012 }], ...shakes(7, 0.08, 1.7, (turn) => ({ y: 0.4, turn, tall: 0.98 })), [0.28, { y: -1, tall: 1.02 }], [0.38, {}]]],
      ...PAIR("wing", [[0.05, { turn: 5, wide: 0.86 }], ...shakes(8, 0.075, 5.4, (turn) => ({ turn: 3 + turn, wide: 0.93 })), [0.28, { turn: -7, wide: 1.05 }], [0.35, { turn: 1.4 }], [0.42, {}]]),
      ...PAIR("small", [[0.06, { turn: 6, wide: 0.88 }], ...shakes(8, 0.083, -6, (turn) => ({ turn: 3 + turn, wide: 0.94 })), [0.29, { turn: -7, wide: 1.04 }], [0.36, { turn: 1 }], [0.43, {}]]),
      [".cf-halo-live", [[0.06, { y: 0.8 }], [0.13, { y: 0.6, turn: 3 }], [0.18, { y: 0.4, turn: -3 }], [0.23, { turn: 2 }], [0.3, { y: -1.4 }], [0.37, {}]]],
      [".cf-hair-live", [[0.08, { lean: 1.4 }], [0.13, { lean: -1.8 }], [0.18, { lean: 1.8 }], [0.24, { lean: -1.2 }], [0.31, { tall: 0.985 }], [0.38, {}]]],
      // (Down it goes from side to side, as a feather does, and it's level where it turns back.)
      [".cf-plume__one", [[0.18, { o: 0, x: 5, y: -4, turn: 30, wide: 0.6, tall: 0.6 }], [0.22, { o: 1, x: 2, y: -5, turn: 14 }], [0.35, { x: -7, y: 6, turn: -24 }], [0.49, { x: 7, y: 15, turn: 22 }], [0.63, { x: -5, y: 23, turn: -20 }], [0.77, { x: 5, y: 32, turn: 14 }], [0.84, { o: 1, x: 2, y: 35, turn: 2 }], [0.93, { o: 0, x: 2, y: 35.5 }]]],
      [".cf-iris", [[0.32, {}], [0.38, { x: -1.1, y: -0.2 }], [0.6, { x: -1.1, y: 0.5 }], [0.84, { x: -1.1, y: 1 }], [0.92, {}]]],
    ],
  };
})();
/** Up goes the tail, and flat down on the water with it. */
const SPLASH = {
  name: "splash",
  ms: 2600,
  head: [[0.16, { y: -0.5, turn: -4 }], [0.28, { y: -0.6, turn: -5 }], [0.4, { y: 1.4, turn: 4 }], [0.52, { y: -0.6, turn: -2.4 }], [0.68, { turn: 1 }]],
  parts: [
    [".cr__all", [[0.24, { y: 1.4, turn: 2.6 }], [0.37, { y: -2.4, turn: -3 }], [0.5, { y: 1.2, turn: 1.4 }], [0.66, { y: -0.6, turn: -0.6 }]]],
    [".cr__swish", [[0.2, { turn: 11 }], [0.28, { turn: 13 }], [0.37, { turn: -16 }], [0.46, { turn: -14 }], [0.64, { turn: 4 }], [0.8, { turn: -1 }]]],
    [".cf-fin-live", [[0.2, { turn: 14 }], [0.29, { turn: 20, wide: 1.05 }], [0.38, { turn: -52, wide: 1.06 }], [0.47, { turn: -46 }], [0.66, { turn: 9 }], [0.82, { turn: -2 }]]],
    [".cf-hair-live", [[0.24, { tall: 1.02 }], [0.38, { tall: 0.94, wide: 1.06 }], [0.54, { tall: 1.03, wide: 0.98 }], [0.7, {}]], 50],
    [".cf-wave-live", [[0.37, {}], [0.44, { tall: 1.26 }], [0.55, { tall: 0.88 }], [0.68, { tall: 1.06 }], [0.8, {}]]],
    [".cf-foam-live", [[0.37, {}], [0.42, { tall: 1.34 }], [0.54, { tall: 0.84 }], [0.67, { tall: 1.08 }], [0.8, {}]]],
    [".cf-drops__all", [[0.365, { o: 0, x: -20, y: 14, wide: 0.5, tall: 0.4 }], [0.39, { o: 1, x: -20, y: 7, wide: 0.62, tall: 0.75 }], [0.47, { o: 1, x: -19, y: -9, wide: 0.86 }], [0.52, { x: -19, y: -11 }], [0.62, { o: 1, x: -18, y: 4, wide: 0.94 }], [0.68, { o: 0, x: -18, y: 16, wide: 0.94 }]]],
    [".cf-iris", [[0.14, { x: -1.2, y: 0.4 }], [0.44, { x: -1.2, y: 0.4 }], [0.6, {}]]],
  ],
};
/** It blows one big bubble and watches it go. */
const BLOW = {
  name: "bubble",
  ms: 4200,
  head: [[0.08, { y: -0.6, turn: -3 }], [0.16, { x: 0.8, y: 0.8, turn: 3 }], [0.36, { x: 1, y: 0.8, turn: 3.6 }], [0.5, { y: -0.6, turn: -3 }], [0.72, { y: -1, turn: -6 }], [0.8, { y: 0.8, turn: 1.6 }], [0.9, { turn: -0.4 }]],
  parts: [
    ...ROUND([0.09, 0.41], 0.3),
    [".cf-blown__one", [[0.13, { o: 0, wide: 0.08, tall: 0.08 }], [0.16, { o: 1, wide: 0.2, tall: 0.2 }], [0.36, { o: 1, wide: 0.9, tall: 0.9 }], [0.42, { x: 1.4, y: -1, wide: 1.06, tall: 0.94 }], [0.5, { x: 5, y: -8, wide: 0.95, tall: 1.05 }], [0.62, { x: 8, y: -22, wide: 1.03, tall: 0.98 }], [0.75, { o: 1, x: 5, y: -36 }], [0.77, { o: 0.6, x: 5, y: -37.500, wide: 1.3, tall: 1.3 }], [0.79, { o: 0, x: 5, y: -38, wide: 1.5, tall: 1.5 }]]],
    [".cf-iris", [[0.12, { x: 1.1, y: 0.7 }], [0.4, { x: 1.1, y: 0.6 }], [0.54, { x: 1.2, y: -0.6 }], [0.74, { x: 1, y: -1.3 }], [0.86, { x: 0.4, y: 0.2 }], [0.94, {}]]],
    [".cf-hair-live", [[0.1, { lean: 1 }], [0.4, { lean: -1.4 }], [0.6, { lean: 1.8, wide: 1.02 }], [0.82, { lean: -1 }]], 60],
  ],
};

/** (`flows`: their breath, nod and tail go on from where they were into a new pose, like all their other parts.) */
export const FOLK = {
  elf: {
    gait: "two",
    stride: 30,
    label: "elf",
    flows: "",
    idle: [LIFT, GAZE(...EARS([[0.1, { turn: 6 }], [0.4, { turn: 4 }], [0.52, { turn: 10 }], [0.84, { turn: 8 }]])), BREEZE, "shift", YAWN],
    legs: [
      { k: "bf", x: 58.5, foot: "fine", fill: "#7d5743", toe: "#7d5743" },
      { k: "bn", x: 46.5, foot: "fine", fill: "#a67657", toe: "#a67657" },
    ],
    back: (
      <Part c="cr__tail cr__sprig cf-hair" o={[55, 28]}>
        <path d="M55 16C38 16 33 28 32.500 42 32 54 28 61 25.500 68.500 24 73 21.500 76 17.500 77.200 22 79.700 27.500 78.800 30.500 76 30.700 78.800 29.500 81.200 26.500 83 33.500 83.700 39 80.200 41 74.500L69.500 74.500C71 79.500 75.500 82.700 81.500 82.700 79.300 80.700 78.500 78.500 78.500 76 81.500 78.500 86 79 90 77.200 86.300 75.500 84 72.500 82.800 68.500 80.500 60.500 77.500 53 77.500 42 77.500 28 72 16 55 16Z" fill={E.hairMid} {...line} strokeWidth="2.200" />
        <path d="M34.500 50C33.500 59 30.500 65 28.500 74M38 56C37.500 64 36.500 71 33.500 77.500M76 52C77 60 79.300 66 80 74" {...soft} stroke={E.hairDeep} strokeWidth="1.500" />
        <path d="M32.500 60C31 65 28.800 70 26 74.500M80.300 61C81.500 66 83 70 86 74.300" {...soft} stroke={E.hair} strokeWidth="1.900" />
      </Part>
    ),
    torso: {
      at: [54, 82],
      art: (
        <>
          <path d="M46 55C43.500 63 42 71 41 78 45 81 50 80.200 53 78 56 80.200 61.500 81 65.500 78 64.500 70 63 62 60.500 55Z" fill={E.linen} {...line} />
          <path d="M49.300 69C48.800 72.500 48.300 75 47.600 77.600M57.600 69C58.100 72.500 58.600 75 59.300 77.400" {...soft} stroke={E.linenShade} strokeWidth="1.700" />
          <path d="M44 66.300C49 68.500 57.500 68.500 62.500 66.300" fill="none" {...line} strokeWidth="3.800" />
          <path d="M44 66.300C49 68.500 57.500 68.500 62.500 66.300" {...soft} stroke={E.trim} strokeWidth="1.700" />
          <Part c="cf-cloak" o={[54, 57]}>
          <path d="M46.500 54.500C39.500 58.500 34 68 30.500 79 35.500 82 40.500 81.800 44.300 79 44.500 70.500 47.500 62 52 56Z" fill={E.cloak} {...line} />
          <path d="M60.500 54.500C67.500 58.500 73 68 76.500 79 71.500 82 66.500 81.800 62.700 79 62.300 70.500 60 62 56 56Z" fill={E.cloakDeep} {...line} />
          <path d="M43 78C43.300 70.500 46 63 50 57.500M64 78C63.600 70.500 61.500 63 58 57.500" {...soft} stroke={E.trim} strokeWidth="1.300" />
          <path d="M35.500 78.300c-1.700-1.300-2-3.300-.1-5.100 1.800 1.700 1.800 3.700.1 5.100ZM39.700 78.600c-1.500-1.500-1.500-3.500.5-5.100 1.500 1.900 1.300 3.900-.5 5.100ZM67.500 78.600c1.500-1.500 1.500-3.500-.5-5.100-1.500 1.900-1.300 3.900.5 5.100ZM71.700 78.300c1.700-1.300 2-3.300.1-5.100-1.800 1.700-1.800 3.700-.1 5.100Z" fill={E.leaf} />
          </Part>
          <path d="M43 60.500C44.500 54.500 49 53 54 53S63.500 54.500 65 60.500C61.500 60.500 58 62.500 54 66.300 50 62.500 46.500 60.500 43 60.500Z" fill={E.cloakLit} {...line} strokeWidth="1.900" />
          <path d="M48 60C48.800 57.800 50 56.300 51.500 55.300M60 60C59.200 57.800 58 56.300 56.500 55.300" {...soft} stroke={E.cloak} strokeWidth="1.100" />
          <path d="M54 56.500l2.400 3.100L54 63l-2.400-3.400Z" fill="#8ff0d0" {...thin} strokeWidth="1.300" />
          <Light x={90} y={51} />
        </>
      ),
    },
    fx: (
      <>
        <Loose c="cf-motes">
          <Fleck x={86} y={47} s={0.42} fill="#efffc4" edge="#4fae7c" />
          <Fleck x={93} y={46} s={0.34} fill="#fff" edge="#4fae7c" />
        </Loose>
        <Loose c="cf-sparks">
          <g className="cf-sparks__all" style={at([84, 22])}>
            {[[84, 10, 0.75], [95, 17, 0.55], [94, 29, 0.6], [84, 34, 0.5], [73, 29, 0.6], [73, 16, 0.55]].map(([x, y, k], n) => <path key={n} d={n % 2 ? LEAF : GLINT} transform={`translate(${x} ${y}) rotate(${n * 60 + 20}) scale(${n % 2 ? k * 0.9 : k})`} fill={n % 2 ? "#8cc48a" : "#efffc4"} stroke={n % 2 ? INK : "#4fae7c"} strokeWidth={n % 2 ? 1.6 : 1.3} strokeLinejoin="round" />)}
          </g>
        </Loose>
        <Loose c="cf-leaves">
          <g className="cf-leaves__a" style={at([96, 34])}><Leaf x={96} y={38} r={-70} s={0.85} fill="#8cc48a" /></g>
          <g className="cf-leaves__b" style={at([100, 60])}><Leaf x={100} y={64} r={-120} s={0.7} fill="#6bab84" /></g>
        </Loose>
      </>
    ),
    head: {
      at: [54, 55],
      art: (
        <>
          <g className="cr__ear" data-p="" style={at([73, 43])}>
            <path d="M71.500 38C79.500 36 90.500 33 100 26.500 95.500 36.500 85.500 45 72.500 47.500Z" fill={E.far} {...line} strokeWidth="2" />
            <path d="M77.500 41.500C83.500 39.500 88.500 36.800 93 33" {...soft} stroke="#eeaaa2" strokeWidth="1.700" />
          </g>
          <g className="cr__ear cr__ear--b" data-p="" style={at([37, 43])}>
            <path d="M38 38C29 36.300 15.500 33.500 3.500 26.500 9 38 22.500 46.500 37 48Z" fill={E.skin} {...line} strokeWidth="2" />
            <path d="M31.500 42.800C24.500 41 17 38 11.500 33.500" {...soft} stroke="#f2aba2" strokeWidth="1.900" />
          </g>
          <path d={FACE} fill={E.skin} {...line} strokeWidth="2.100" />
          <path d="M38 36C45 42 65 42 72.500 35.500L72 27H39Z" fill={E.shade} />
          <path d="M59 24.500C57.500 30 55 34.500 49.300 38.500 50.300 36 50.500 34 50 32 48 36.500 44.500 39.500 39.700 41 39.500 44 38.500 47 36.500 49.500L33 47C29.500 35.500 31.500 22 41 15.500 45.500 12.500 50.500 11.200 55.500 11.200 55.800 9.300 57.500 7.500 60.500 7 59.200 8.700 59 10.200 59.500 11.600 71 13.500 79 23.500 79 36 79 40 78.500 44 77.500 47.500L74.300 48.500C73.300 45.500 73 42.500 73 39.500 69.500 38.500 66 36.300 63.800 33 64 35.200 64.700 37 66 39 61.500 35.500 59.800 29.500 59 24.500Z" fill={E.hair} {...line} strokeWidth="2" />
          <path d="M59 24.500C58.300 20.500 57 17 54.500 14.500M45.500 33.500C43 35.800 40 37.300 36.500 37.800M69 34C71.300 35.700 73.500 36.500 76 36.600M34.500 36C34.500 39 34.800 42 35.500 45" {...soft} stroke={E.hairDeep} strokeWidth="1.200" />
          <path d="M37.500 27.700C39.500 22.800 44 19 50 17.700 48.700 19.300 48.200 20.800 48.300 22.600 44.500 23.300 40.800 25 37.500 27.700ZM51.500 17.500l1.900-.2-.8 4.800-2.200.200ZM62.500 17.700C67.500 18.900 72 22.500 74 27.300 71.200 24.900 67.800 23.300 64 22.600 63.900 20.900 63.500 19.300 62.500 17.700Z" fill={E.shine} />
          <path d="M34.300 31C41 27.500 50 25.500 58.800 28.200 66 25.700 72 27.800 76.300 31" fill="none" {...line} strokeWidth="2.700" />
          <path d="M34.300 31C41 27.500 50 25.500 58.800 28.200 66 25.700 72 27.800 76.300 31" {...soft} stroke={E.trim} strokeWidth="1.200" />
          <path d="M59 27l1.900 2.600L59 34l-1.900-4.400Z" fill="#8ff0d0" {...thin} strokeWidth="1.200" />
        </>
      ),
      front: (
        <>
          <g className="cr__sprig cf-lock" data-p="" style={at([36, 42])}>
            <path d="M33.600 38C31 48 30.800 57 33.400 65 34.500 68.300 36.300 71.300 38.800 73.700 38.400 69.600 38.800 66 39.700 62 41.200 55.500 41 48 39.600 39Z" fill={E.hair} />
            <path d="M33 42C31 51 31 58 33.400 65 34.500 68.300 36.300 71.300 38.800 73.700 38.400 69.600 38.800 66 39.700 62 41 56.500 41 50 40 43.500" fill="none" {...line} strokeWidth="1.900" />
            <path d="M36.500 45C35.700 50.500 35.700 54.500 36.300 58" {...soft} stroke={E.hairMid} strokeWidth="1.400" />
            <path d="M32.900 61.500l6.600-.9M33.900 64.700l5.200-.7" {...soft} stroke={INK} strokeWidth="2.800" />
            <path d="M32.900 61.500l6.600-.9M33.900 64.700l5.200-.7" {...soft} stroke={E.trim} strokeWidth="1.300" />
          </g>
          <g className="cr__sprig cf-lock cf-lock--far" data-p="" style={at([74.5, 42])}>
            <path d="M73 39C71.800 48 72 55 73.300 61.500 74 65 73.800 68.500 72.500 72 76 68.500 78.200 64 78.700 58.500 79.200 52 78.800 45 78 38Z" fill={E.hairMid} />
            <path d="M73 43.500C71.900 49.500 72 55 73.300 61.500 74 65 73.800 68.500 72.500 72 76 68.500 78.200 64 78.700 58.500 79.100 53 78.900 47.500 78.300 42" fill="none" {...line} strokeWidth="1.900" />
          </g>
          <Leaf x={37} y={31.500} r={-62} s={1.050} fill="#8cc48a" />
          <Leaf x={36.500} y={30} r={-14} s={1.150} fill="#6bab84" />
        </>
      ),
    },
    arms: {
      near: { at: [44.5, 59], art: <><path d="M27.500 74C25 75.500 24.300 78.300 26 80.200 28.300 82 31.500 81 32.800 78.500Z" fill={E.skin} {...line} strokeWidth="1.900" /><path d="M47 57C40 57.500 34 62 29.500 67.500 27 70.500 24.800 73 23 74.500 27 78.500 33.500 80.500 38.500 79.500 39.500 74 43 69 48 66" fill={E.linen} {...line} strokeWidth="2.100" /><path d="M25.500 72.700C29 76 34 77.700 38.800 77.300" {...soft} stroke={E.trim} strokeWidth="1.500" /><path d="M38 65.500C35.500 68 34 70.500 33 73" {...soft} stroke={E.linenShade} strokeWidth="1.600" /></> },
      far: { at: [63, 59], art: <><path d="M80.500 62.800C83 63.800 85.300 63.600 87.700 62.300 90.200 61.300 92 63.300 90.800 65.700 89.200 68.700 85.300 70.300 80.800 69.500Z" fill={E.far} {...line} strokeWidth="1.900" /><path d="M61 57.500C68 57.500 75.500 59.500 82.800 61.300 84.300 66.500 83 72.500 79.500 77.500 73 76.500 65.500 72.500 60 66" fill={E.linenShade} {...line} strokeWidth="2.100" /><path d="M81 62.800C81.800 67 80.800 71.600 78.300 75.300" {...soft} stroke={E.trim} strokeWidth="1.500" /></> },
    },
    lap: { art: <Toes a={47} b={61.5} near="#a67657" far="#7d5743" sole="#7d5743" sole2="#5f4132" /> },
    down: 5,
    face: { Own: FolkFace, eyes: [[47.300, 43.500], [65, 43.500]], smile: [57.200, 52], cheeks: [[44, 51.700], [68.500, 51.500]], cheekFill: "#f58a8a", brow: "#9ba3cf", nose: "#e08d7e", eye: ["#5f3fae", "#a983f0", "#ecd9ff"] },
  },

  fairy: {
    gait: "float",
    stride: 34,
    label: "fairy",
    flows: "",
    idle: [LOOP, GAZE(), SNEEZE, YAWN],
    down: 8,
    lap: { art: <Toes a={48} b={60} near={F.skin} far={F.far} sole="#c98d74" sole2="#a87058" /> },
    base: (
      <Loose c="cf-ring">
        <g className="cf-ring__all" style={at([52, 44])}>
          {Array.from({ length: 14 }, (_, n) => [n1(52 + 47 * Math.sin(n * 0.4488)), n1(43 - 42 * Math.cos(n * 0.4488)), [1, 0.62, 0.8][n % 3], n]).map(([x, y, k, n]) => (
            <Glint key={n} x={x} y={y} s={k} fill={["#ffe27a", "#ffc2dc", "#fff"][n % 3]} edge={["#c98a2b", "#c4578c", "#8f7fd0"][n % 3]} />
          ))}
        </g>
      </Loose>
    ),
    back: (
      <>
        <Part c="cf-hind cf-hind--far" o={[64, 58]}>
          <path d={WINGS.far[1]} fill="#c9b6ff" opacity=".720" />
          <path d="M69 60.500C77 60.500 86 63 91.500 68M71.500 63.500C77 66 81.500 70 84.500 76" fill="none" stroke="#fff" strokeWidth="1.200" strokeLinecap="round" opacity=".850" />
          <path d={WINGS.far[1]} fill="none" {...line} strokeWidth="1.700" />
        </Part>
        <Part c="cf-hind cf-hind--near" o={[44, 59]}>
          <path d={WINGS.near[1]} fill="#d3c1ff" opacity=".760" />
          <path d="M39 61.500C30 61.500 20.500 64 14.500 69.500M36.500 65C30 67.500 25 72 21.500 78.500" fill="none" stroke="#fff" strokeWidth="1.300" strokeLinecap="round" opacity=".900" />
          <path d={WINGS.near[1]} fill="none" {...line} strokeWidth="1.800" />
        </Part>
        <Part c="cf-wing cf-wing--far" o={[64, 57]}>
          <path d={WINGS.far[0]} fill="#a9e4f5" opacity=".740" />
          <path d="M67 53C75 40 86 26 98.500 16C99.500 26 95 36 88 43.500 81.500 50 74 53 67 53Z" fill="#d9c2ff" opacity=".650" />
          <path d="M84.500 30.500C90 25 94.500 20.500 98.500 16 99 21.500 98 27.500 95.500 33 91.500 34 87.500 33.300 84.500 30.500Z" fill="#ffc6de" opacity=".700" />
          <path d="M66 54.500C74 39.500 86 23.500 99.500 13.500M70 48.500C80 43.500 92 35 99 27M76 40C80 33 84 26.500 86.500 21" fill="none" stroke="#fff" strokeWidth="1.300" strokeLinecap="round" opacity=".850" />
          <path d={WINGS.far[0]} fill="none" {...line} strokeWidth="1.700" />
        </Part>
        <Part c="cf-wing cf-wing--near" o={[44, 58]}>
          <path d={WINGS.near[0]} fill="#b5ecf8" opacity=".800" />
          <path d="M39 52C32 39 20 24 5.500 13.500 3.500 23 7.500 33 14 41 20.500 48.500 29.500 52.500 39 52Z" fill="#e3ccff" opacity=".700" />
          <path d="M20 29C14 22.500 9.500 18 5.500 13.500 4.500 19 5.300 25 7.800 30.500 12.500 32 16.500 31.500 20 29Z" fill="#ffc6de" opacity=".800" />
          <path d="M40.500 53.500C32.500 38 20 21.500 5 11M36 47C25.500 42.500 13.500 34 6 25M29.500 37C26 29.500 22.500 23.500 18.500 18.500" fill="none" stroke="#fff" strokeWidth="1.400" strokeLinecap="round" opacity=".900" />
          <path d={WINGS.near[0]} fill="none" {...line} strokeWidth="1.800" />
        </Part>
        <Part c="cr__tail cr__sprig cf-hair" o={[55, 28]}>
          <path d="M55 15C37 13 26 25 28 38 22 40.500 21 47.500 25.500 51 20.500 54 21 61.500 26 63.500 25 69 29 73 34 71.500 37 74 41.500 73 43 69.500H67C68.500 73.500 73.500 74.500 76.500 71.500 81.500 72.500 85.500 68 84 63.500 88.500 61 88.500 54 84 51 87.500 47 86.500 40.500 81.500 38 83.500 25 73 13 55 15Z" fill={F.hairMid} {...line} strokeWidth="2.200" />
          <path d="M29.500 42.500C26 43.500 25.500 47 28 48.800M29.500 55C26 55.500 25 59.500 28 61.300M35 64C31.500 64 30 67 32 68.800M80 42.500C83.500 43.500 84 47 81.500 48.800M80 55C83.500 55.500 84.500 59.500 81.500 61.300M75.500 64C79 64 80 67 78 68.800" {...soft} stroke={F.hairLit} strokeWidth="2" />
        </Part>
      </>
    ),
    torso: {
      at: [54, 78],
      art: (
        <>
          <Part c="cr__bit--legs cf-legs" live={false} o={[54, 72]}>
            <path d="M57 70L58 78C58 81.800 59.800 84.800 62 85 64.200 84.800 64.300 81.500 63.400 78.300L62.800 70Z" fill={F.far} {...line} strokeWidth="1.900" />
            <path d="M46.500 70.500L47.500 79.500C47.500 83.300 49.300 86.300 51.600 86.500 53.900 86.300 54 83 53 79.800L52.700 70.500Z" fill={F.skin} {...line} strokeWidth="1.900" />
          </Part>
          <Part c="cf-skirt" o={[54.5, 61]}>
          <path d="M44 63C39 66 36 71.500 36.500 77 40.500 77.500 43.500 76 45.500 73.500 46 77 48.500 79.800 52 81 55 79.500 56.800 77 57.300 74 59 77 61.800 79 65.300 79.300 67.300 77 67.800 74.500 67.300 72 69.800 74 72.500 74.800 75.500 74.300 75 69.500 71.500 65.500 65.500 62.500Z" fill={F.petalDeep} {...line} strokeWidth="2" />
          <path d="M46 61C39 62 33 66.500 31.500 73 35.500 74.500 40 73.500 43 71 43.500 73.500 45.500 75.500 48.500 76.500 51.500 74.500 53 72 53.300 69.500 55.300 72.500 58.500 74.300 62 74.300 64 71.800 64.700 69.300 64.300 67 67.500 69.300 71.500 70 75.500 69 74 64.500 69.500 61.500 63 60.500Z" fill={F.petal} {...line} strokeWidth="2" />
          <path d="M35.500 71C37.500 67.500 40.500 65 44 63.500M48.300 73C48 69.500 48.300 66.500 49.300 64M60.500 71.300C59.800 68.500 58.800 66 57.300 64M72 67C69.500 65 66.800 63.800 64 63.300" {...soft} stroke={F.petalLit} strokeWidth="1.700" />
          </Part>
          <path d="M46.500 53C45 56 44.800 59.500 45.500 62.500 50 65 59.500 65 64 62 64.500 59 64 56 62.500 53Z" fill={F.petal} {...line} strokeWidth="2" />
          <path d="M46 61.700C51 64 58.500 64 63.800 61.300" fill="none" {...line} strokeWidth="3.800" />
          <path d="M46 61.700C51 64 58.500 64 63.800 61.300" {...soft} stroke={F.green} strokeWidth="1.800" />
        </>
      ),
    },
    head: {
      at: [54, 55],
      art: (
        <>
          <path d={FACE} fill={F.skin} {...line} strokeWidth="2.100" />
          <path d="M38 36C45 43 65 43 72.500 35.500L72 27H39Z" fill={F.shade} />
          <path d="M42.500 50C45.500 53 49 55 52.500 55.500" {...soft} stroke={F.lit} strokeWidth="1.900" />
          <path d="M36.500 48.500C32 48 29.500 44 31 40 27 37.500 27 31.500 31 29 29.500 24 33 19.500 37.500 19.800 39 14.500 44.500 12 49 14 52 10 58.500 9.800 62 13.200 66.500 11.500 72 14 73 18.800 78 19.500 80.500 24.500 79 29 82.500 32 82 37.500 78.800 39.800 80 44 77 48 73 48 73.500 44 73.300 40 71.800 36.500 68 38 64 36.500 62.300 32.800 60 37 54.500 38.300 51 35 49 38.800 45 40.300 41 39 39.500 42 38.700 45.500 36.500 48.500Z" fill={F.hair} {...line} strokeWidth="2.100" />
          <path d="M34 38.500C35.500 36.500 38 36 40 37M34 27.500C35.500 25.800 38 25.500 40 26.500M50.500 34.500C50 32 51.500 29.500 54 29M62.300 32.500C62 30 63.300 27.800 65.500 27.200M76 36.500C75.500 34.500 73.800 33.300 71.800 33.500" {...soft} stroke={F.hairMid} strokeWidth="1.500" />
          <path d="M41 24C42.500 20.500 45.500 18.300 49 17.800M53 16.500C55.500 15 58.500 15 61 16.500M66 17.500C69 18 71.500 20 72.500 22.800" {...soft} stroke={F.shine} strokeWidth="2.200" />
        </>
      ),
      front: (
        <>
          <Leaf x={33} y={31} r={-105} s={0.9} fill={F.green} />
          <Leaf x={45} y={15.500} r={-20} s={0.8} fill={F.green} />
          <Bloom x={48} y={16.500} s={1.150} r={10} c="#ffd3df" />
          <Bloom x={38} y={24} s={1.650} r={-14} />
        </>
      ),
    },
    arms: {
      near: { at: [45, 57], art: <><path d="M46.500 55C40.500 57 35 61.500 32 66.500 30.500 69.500 34.500 72 37 69.700 40.300 66.500 44 64 47.500 62.500" fill={F.skin} {...line} strokeWidth="2" /><path d="M49.500 53.300C44 52 39.500 54.500 37.800 59 41 61.800 45.500 62.300 49 60.800" fill={F.petalLit} {...line} strokeWidth="1.900" /></> },
      far: { at: [63.5, 56.5], art: <><path d="M63 55C69 56.500 74.500 60.500 77.500 65.300 79 68.200 75.300 70.800 72.800 68.600 69.500 65.600 66 63.500 62.500 62.200" fill={F.far} {...line} strokeWidth="2" /><path d="M60.500 53.200C65.500 52 69.500 54.300 71 58.300 67.800 61 64.300 61.600 61 60.500" fill={F.petal} {...line} strokeWidth="1.900" /></> },
    },
    fx: (
      <>
        <Loose c="cf-dust">
          <Fleck>
            <Glint x={19} y={55} s={0.9} />
            <Glint x={28} y={62} s={0.55} fill="#fff" edge="#8f7fd0" />
            <Glint x={15} y={66} s={0.5} fill="#ffc2dc" edge="#c4578c" />
          </Fleck>
          <Fleck>
            <Glint x={87} y={54} s={0.75} fill="#ffc2dc" edge="#c4578c" />
            <Glint x={95} y={61} s={0.55} />
            <Glint x={83} y={66} s={0.6} fill="#fff" edge="#8f7fd0" />
          </Fleck>
        </Loose>
        <Loose c="cf-puff">
          <g className="cf-puff__all" style={at([78, 52])}>
            {[[76, 45, 0.55], [86, 50, 0.7], [80, 57, 0.45], [91, 43, 0.42], [93, 58, 0.5]].map(([x, y, k], n) => <path key={x} d={GLINT} transform={`translate(${x} ${y}) scale(${k})`} fill={["#ffe27a", "#ffc2dc", "#fff"][n % 3]} stroke={["#c98a2b", "#c4578c", "#8f7fd0"][n % 3]} strokeWidth={0.9 / k} strokeLinejoin="round" />)}
          </g>
        </Loose>
      </>
    ),
    face: { Own: FolkFace, eyes: [[47.300, 43.500], [65, 43.500]], smile: [57.200, 52], cheeks: [[44, 51.700], [68.500, 51.500]], cheekFill: "#ff8078", brow: "#3a1a2c", nose: "#c98a66", eye: ["#b4640f", "#ffb938", "#fff3a6"] },
  },

  angel: {
    gait: "float",
    stride: 34,
    label: "angel",
    flows: "",
    idle: [BLESS, GAZE(), RUFFLE, YAWN],
    down: 7,
    lap: { art: <Toes a={48} b={60} near={A.skin} far={A.far} sole="#ffc3ac" sole2="#eba68f" /> },
    back: (
      <>
        <g className="cf-glow" data-p="" style={at([54, 40])}>
          <circle cx="54" cy="40" r="46" fill="#ffe9a6" opacity=".160" />
          <circle cx="54" cy="38" r="36" fill="#fff3c4" opacity=".260" />
        </g>
        <Part c="cf-small cf-small--far" o={[66, 62]}>
          <path d={SMALL_FAR.join("")} fill="none" {...line} strokeWidth="3.500" />
          <Feathers of={SMALL_FAR} fill={A.wingMid} />
        </Part>
        <Part c="cf-small cf-small--near" o={[43, 62]}>
          <path d={SMALL.join("")} fill="none" {...line} strokeWidth="3.500" />
          <Feathers of={SMALL} fill={A.wing} />
        </Part>
        <Part c="cf-wing cf-wing--far" o={[64, 59]}>
          <Wing of={FAR} fill="#eef2fe" mid="#dbe2fa" side="far" at={[[77, 26], [70, 53]]} />
        </Part>
        <Part c="cf-wing cf-wing--near" o={[44, 60]}>
          <Wing of={NEAR} fill={A.wing} mid={A.wingMid} side="near" at={[[28.5, 23], [37, 53]]} />
        </Part>
        <Part c="cr__tail cr__sprig cf-hair" o={[55, 28]}>
          <path d="M55 15C37 14 31 27 32 41 32.500 50 27.500 55 27 62 26.600 67.500 30.500 70.500 29.500 75 28.900 77.500 27 79.200 24.500 79.800 29.500 82 34.800 80.500 37.300 76 37.500 78.500 36.800 80.500 35.300 82.200 40.500 81.500 43.700 78 44 73H65C66 78 69.300 81.200 74.300 81.700 73 80 72.300 78 72.500 75.800 75.300 80 80.300 81.300 85.500 79.200 83 78.500 81.800 77 81.300 74.800 80.500 70 83.300 67.500 82.800 62 82.200 55 77.500 50 78 41 79 27 73 14 55 15Z" fill={A.hairMid} {...line} strokeWidth="2.200" />
          <path d="M35 48C34 55 30.500 58 31.300 64 31.800 68 34 70.500 33 75.500M39 56C38 62 40 67 38.800 72M75.500 48C76.300 55 79.500 58 78.800 64 78.300 68 76.300 70.500 77.300 74.500" {...soft} stroke={A.hairDeep} strokeWidth="1.500" />
          <path d="M31.500 55C29.500 58.500 28.800 61.500 29.500 65M79.500 55.500C81 58.500 81.500 61.500 80.800 65" {...soft} stroke={A.shine} strokeWidth="1.700" />
        </Part>
      </>
    ),
    torso: {
      at: [54, 78],
      art: (
        <>
          <g className="cr__bit--legs cf-legs" data-p="" style={at([54, 74])}>
            <path d="M57 74L57.500 80.500C57.600 83.600 59.200 85.500 61.500 85.400 64 85.200 64.200 82.500 63.400 79.800L62.600 74Z" fill={A.far} {...line} strokeWidth="1.900" />
            <path d="M46.500 74.500L47 82C47.200 85 48.800 86.800 51.200 86.600 53.600 86.300 53.700 83.700 52.900 81L52.300 74.500Z" fill={A.skin} {...line} strokeWidth="1.900" />
          </g>
          <Part c="cf-hem" o={[54, 60]}>
            <path d="M46 57C42.500 64 37.500 71.500 33 78 36 81.500 41 82 44.500 79.300 47 82.700 52 83.200 55 80.300 58 82.700 63 82.300 65.500 79 69 81 73.500 79.800 76 76.500 71 70.500 66.500 64 63 57Z" fill={A.robe} {...line} strokeWidth="2.100" />
            <path d="M44.800 75.500C45.500 71 47.200 67 49.500 63M55 76.500C55.200 72 55.100 68 54.500 64M64.800 75.200C63.800 71 62.200 67.500 60 64" {...soft} stroke={A.robeDeep} strokeWidth="1.400" />
            <path d="M35.500 76.800C38.500 79.200 41.500 79.300 44.300 76.700 47 80 51.800 80.500 55 77.700 58 80 62.500 79.700 65.200 76.500 68 78.200 71 77.700 73.800 75.300" {...soft} stroke={A.gold} strokeWidth="1.500" />
          </Part>
          <path d="M46.500 53.500C44.800 57 44.500 60.500 45 64 50.500 66.500 59 66.500 64.300 63.700 64.800 60 64.300 56.500 62.500 53.500Z" fill={A.robe} {...line} strokeWidth="2.100" />
          <path d="M45.300 62.700C50.500 65.200 59 65.200 64.300 62.500" fill="none" {...line} strokeWidth="4.200" />
          <path d="M45.300 62.700C50.500 65.200 59 65.200 64.300 62.500" {...soft} stroke={A.gold} strokeWidth="2.100" />
          <path d="M54.800 67.300C52.800 65.800 51.300 64.300 51.300 62.500 51.300 60.300 54 59.800 54.800 61.700 55.600 59.800 58.300 60.300 58.300 62.500 58.300 64.300 56.800 65.800 54.800 67.300Z" fill="#7cc8ff" {...thin} strokeWidth="1.300" />
        </>
      ),
    },
    head: {
      at: [54, 55],
      art: (
        <>
          <path d={FACE} fill={A.skin} {...line} strokeWidth="2.100" />
          <path d="M38 36C45 43 65 43 72.500 35.500L72 27H39Z" fill={A.shade} />
          <path d="M34.500 50C29 41 29 24.500 39.500 16.500 44 13 50 11.300 55.500 11.500 70.500 11.500 80 23 79.300 37 79.100 42 78.200 46 76.500 49.500 74.300 47 73.200 43.500 73 40 68.800 39.300 64.800 36.800 62.500 32.500 61.700 35.300 60.300 37.500 58 39 58.300 36.300 57.300 33.800 55.300 31.500 52.500 36.500 47.300 40 40 41 39.700 45 38 48 34.500 50Z" fill={A.hair} {...line} strokeWidth="2" />
          <path d="M55.300 31.500C54 27 54.500 21.500 57.500 17M44 36.500C41.500 37.800 39 38.500 36.300 38.500M69 36C71 37.300 73.500 38 76 37.800M62.500 32.500C61.300 29.500 61.300 26 62.500 23" {...soft} stroke={A.hairDeep} strokeWidth="1.200" />
          <path d="M36.500 29.500C38 23.500 43 19 49.500 17.500 48 19.300 47.500 21 47.700 23 43.500 23.800 39.700 26 36.500 29.500ZM51.500 17.200l2-.2-1 5.200-2.200.200ZM64 18C69 19.300 73.300 23 75 28.300 72.300 25.500 69 23.800 65.300 23 65.300 21.200 65 19.500 64 18Z" fill={A.shine} />
        </>
      ),
      front: (
        <>
          <g className="cr__sprig cf-lock" data-p="" style={at([36, 42])}>
            <path d="M33.800 38C31.500 45 33.800 50 32.500 56 31.500 61 34.500 64.500 38.500 65 36.800 61.500 40 58 40.300 52.500 40.500 48 39 44.500 39.800 40Z" fill={A.hair} />
            <path d="M33 43C32.300 47.500 33.700 51 32.500 56 31.500 61 34.500 64.500 38.500 65 36.800 61.500 40 58 40.300 52.500 40.500 49 39.500 46.500 39.600 43.500" fill="none" {...line} strokeWidth="1.900" />
          </g>
          <g className="cr__sprig cf-lock cf-lock--far" data-p="" style={at([74.500, 42])}>
            <path d="M73 39C73.800 44 72 48 72.300 52.500 72.700 57.500 75.500 60.500 74 64 78 63 80.500 59.500 79.300 55 78 50 80 45 78 38Z" fill={A.hairMid} />
            <path d="M73 43C73.500 46.500 72 49 72.300 52.500 72.700 57.500 75.500 60.500 74 64 78 63 80.500 59.500 79.300 55 78.200 50.500 79.300 47 78.900 43" fill="none" {...line} strokeWidth="1.900" />
          </g>
          <Part c="cf-halo" o={[55, 6]}>
            <g transform="translate(55 7) rotate(-6)">
              <ellipse rx="20" ry="6.200" fill="none" stroke="#ffe48a" strokeWidth="7" opacity=".350" />
              <g transform="scale(1 .33)">
                <g className="cf-rays">
                  {RAYS.map((deg, i) => (
                    <path key={deg} transform={`rotate(${deg})`} d={i % 2 ? "M21-2.200L25.500 0 21 2.200Z" : "M21-4.200L30 0 21 4.200Z"} fill="#ffe27a" stroke={A.goldDeep} strokeWidth="1.400" strokeLinejoin="round" />
                  ))}
                </g>
              </g>
              <ellipse rx="19" ry="5.800" fill="none" {...line} strokeWidth="4" />
              <ellipse rx="19" ry="5.800" fill="none" stroke={A.gold} strokeWidth="2" />
              <path d="M-15-3.200C-9-5.500-2-6 4-5.600" {...soft} stroke="#fffbe0" strokeWidth="1.100" />
            </g>
          </Part>
        </>
      ),
    },
    arms: {
      near: { at: [45, 57], art: <><path d="M30.500 69.500C28 70.800 27 73.700 28.700 75.700 31 77.500 34.300 76.500 35.500 74Z" fill={A.skin} {...line} strokeWidth="1.900" /><path d="M48 54C41 55 35.500 59.500 31.500 64.500 29 67.500 27 69 25 70 28.500 74.500 35 76.500 40 75 41.500 70.500 44.500 66 49 63.500" fill={A.robe} {...line} strokeWidth="2.100" /><path d="M27.500 68.500C31 72 35.500 73.500 40.300 73" {...soft} stroke={A.gold} strokeWidth="1.500" /><path d="M39.500 62.500C37 65 35.500 67.300 34.500 69.700" {...soft} stroke={A.robeDeep} strokeWidth="1.400" /></> },
      far: { at: [63.5, 56.5], art: <><path d="M78 68.500C80.500 69.500 81.500 72.300 80 74.300 77.800 76.200 74.500 75.300 73.300 73Z" fill={A.far} {...line} strokeWidth="1.900" /><path d="M61.500 54C68 55 73.500 59 77.500 63.500 79.500 66 81.500 67.500 83.500 68.500 80.500 73 74.500 75.300 69 74 67.500 69.500 64.500 65.500 60.500 63" fill={A.robeMid} {...line} strokeWidth="2.100" /><path d="M81 67.300C77.500 70.700 73.500 72.300 68.700 72" {...soft} stroke={A.gold} strokeWidth="1.500" /></> },
    },
    fx: (
      <>
        <Loose c="cf-plume">
          <g className="cf-plume__one" style={at([5, 40])}>
            <path d="M17 41C12 36.500 1 36 -7 44.500 -8.500 46.300 -8 48 -6 48.300 -3.500 48.700-1.500 48.300 .500 48.800 7.500 50 14.500 47 17 41Z" fill="#fff" {...line} strokeWidth="1.800" />
            <path d="M15.500 42.500C12 47 6 48.900 .800 47.700-1.500 47.200-3.500 47.600-5.500 47.200 2 46 9 44.500 15.500 42.500Z" fill="#cfdafb" />
            <path d="M21 39.500C14 42.500 5 44.500 -4 46.300" fill="none" stroke="#6f84cc" strokeWidth="1.300" strokeLinecap="round" />
          </g>
        </Loose>
        <Loose c="cf-stars">
          <g className="cf-stars__all" style={at([54, 36])}>
            {Array.from({ length: 9 }, (_, n) => [n1(54 + 45 * Math.sin(n * 0.698 + 0.3)), n1(36 - 38 * Math.cos(n * 0.698 + 0.3)), [0.95, 0.6, 0.75][n % 3], n]).map(([x, y, k, n]) => <path key={n} d={GLINT} transform={`translate(${x} ${y}) scale(${k})`} fill={n % 2 ? "#fff" : "#ffe27a"} stroke="#d79a2e" strokeWidth={0.9 / k} strokeLinejoin="round" />)}
          </g>
        </Loose>
      </>
    ),
    face: { Own: FolkFace, eyes: [[47.300, 43.500], [65, 43.500]], smile: [57.200, 52], cheeks: [[45.800, 51.700], [67.200, 51.500]], cheekFill: "#ff8f82", brow: "#c98a3c", lifted: true, nose: "#d98d6c", eye: ["#2f67c2", "#74c0ff", "#dcf6ff"] },
  },

  mermaid: {
    gait: "float",
    stride: 44,
    label: "mermaid",
    flows: "",
    idle: [SPLASH, GAZE(), BLOW, YAWN],
    down: 0,
    base: (
      <>
      <Loose c="cf-drops">
        <g className="cf-drops__all" style={at([50, 80])}>
          {[[10, 58, -30], [2, 68, -50], [22, 50, -12], [82, 56, 24], [94, 66, 46], [70, 50, 8]].map(([x, y, r]) => <path key={x} transform={`translate(${x} ${y}) rotate(${r})`} d="M0-4.600C2-1.800 3-.300 3 1.400A3 3 0 0 1-3 1.400C-3-.300-2-1.800 0-4.600Z" fill="#a8e3f2" stroke={INK} strokeWidth="1.400" strokeLinejoin="round" />)}
        </g>
      </Loose>
      <Part c="cf-wave" o={[50, 86]}>
        <path d="M3 86C2 78 8.500 73.500 15.500 76 20.500 78 25.500 79 30 76 36 72 43 72 48 75.500 54 79.500 61 79 66 73.500 70.500 68 78.500 63.500 87 65.500 95 67.500 98 75 93.500 79 89.500 82.300 84 80 85 75.800 82 78.500 83 83.500 88 86Z" fill="#62bfe0" {...line} />
        <path d="M71.500 77C74.500 72 80 69 86 70M9 81.500C12 79.500 15 80 18 81.500" {...soft} stroke="#d4f4fb" strokeWidth="2.400" />
      </Part>
      </>
    ),
    tail: {
      at: [46, 72],
      art: (
        <>
          <Part c="cf-fin" o={[17.5, 61]}>
            <path d="M18 63C10 60 1.500 51 -2 35.500 5 35.500 11.500 38.500 15 44.500 16.500 37.500 23 31 33.500 28.500 34.500 41.500 29.500 55.500 18 63Z" fill={M.fin} {...line} strokeWidth="2" />
            <path d="M16.500 59C10.500 54.500 5.500 47.500 2.500 40M18 58.500C16.500 54 15.500 50 15.200 45M19.500 58.500C24.500 52 28 43.500 29.500 34" {...soft} stroke="#e98fd0" strokeWidth="1.400" />
            <path d="M12.500 54C9.500 51 7 47.500 5 43.500M23.500 52C26 47.500 27.700 42.500 28.500 38" {...soft} stroke="#fff" strokeWidth="1.300" opacity=".900" />
          </Part>
          <path d="M70.500 60C72.500 72 62.500 83 46 83.500 29.500 84 16 76 13.500 61L21.500 59.500C24 68 31.500 72.500 38.500 70.500 44 69 46.500 65.500 47 60Z" fill={M.orchid} {...line} strokeWidth="2.200" />
          <path d="M14.800 61.500L21 60.300C22.500 65 25.500 68.500 29.500 70.200 27.500 72 27.500 74.500 28.800 77 26.500 77.200 25 78 24.200 79 18.500 75 15.500 69 14.800 61.500Z" fill={M.violet} />
          <path d="M48 60.500H69.400C70.500 66 68.700 71.500 64.700 75.500 63.300 73.300 61 72.800 59 74 57.700 71.800 55.300 71.300 53.200 72.700 52 70.300 49.800 69.500 47.500 70.500 46.800 69 46 68.300 45 68 47 66 48 63.500 48 60.500Z" fill={M.rose} />
          <path className="cf-shimmer" d="M33 74.500c2-.6 3.700.2 4.500 2.200M40 73.300c2-.6 3.700.2 4.500 2.200M36.500 79c1.900-.6 3.500.2 4.200 1.900M44 78.500c1.900-.6 3.500.2 4.200 1.900M51 77.300c1.900-.6 3.500.2 4.200 1.700M52 66.500c1.900-.6 3.400.200 4 1.900M58.500 66.800c1.900-.6 3.400.200 4 1.900M20 67.500c1.800-.2 3 .600 3.500 2.300" {...soft} stroke="#fff" strokeWidth="1.300" opacity=".750" />
        </>
      ),
    },
    back: (
      <Part c="cr__tail cr__sprig cf-hair" o={[56, 26]}>
        <path d="M57 14C39 13 31 26 33 40 34 48 28.500 52.500 22 50 23 56 28.500 59.500 34 57.500 32 63 27 65.500 21.500 64 25 70.500 34 71.500 40.500 66H73C79.500 72 89 71.500 92.500 65 87.500 66.500 83 64 81 58.500 86 60 91 57 91.500 51 85.500 53 80 48 81 40 82.500 26 75 13 57 14Z" fill={M.hairMid} {...line} strokeWidth="2.200" />
        <path d="M35.500 47C34.500 52.500 31 55 27 54.500M39 58C36.500 63.500 32.500 66.500 28 66.800M78.500 47C79.500 53 83 55.500 87 55M75 58C78 64 82 66.800 86.500 67" {...soft} stroke={M.hairLit} strokeWidth="1.900" />
      </Part>
    ),
    torso: {
      at: [58, 80],
      art: (
        <>
          <path d="M49.500 52C47 55.500 46.500 59 47 63 53 66.500 64.500 66.500 70.500 62.500 70.800 58.500 69.500 55 67 52Z" fill={M.skin} {...line} strokeWidth="2.100" />
          <path d="M48.500 56.500C49.500 53.500 53.500 53 57.800 56 62 53 66.500 53.500 68.500 56.500 67.500 60.300 61.500 61.300 57.800 58.500 54.500 61.300 49.500 60.500 48.500 56.500Z" fill="#ffd9ec" {...line} strokeWidth="1.700" />
          <path d="M57.500 57C55.500 56 53.500 55.800 51.500 56.300M58.500 57C60.500 56 62.800 55.800 65 56.300" {...soft} stroke="#ee9cc8" strokeWidth="1.100" />
          <path d="M47.300 62.800C53 66.300 64 66.300 70.300 62.500" fill="none" {...line} strokeWidth="4.200" strokeDasharray=".100 3.500" />
          <path d="M47.300 62.800C53 66.300 64 66.300 70.300 62.500" {...soft} stroke={M.pearl} strokeWidth="2.500" strokeDasharray=".100 3.500" />
        </>
      ),
    },
    head: {
      at: [57, 54],
      art: (
        <g transform="translate(2.500 -1)">
          <path d={FACE} fill={M.skin} {...line} strokeWidth="2.100" />
          <path d="M38 36C45 43 65 43 72.500 35.500L72 27H39Z" fill={M.shade} />
          <path d="M42.500 50C45.500 53 49 55 52.500 55.500" {...soft} stroke={M.lit} strokeWidth="1.900" />
          <path d="M34 50C29 41 29 25 39.500 16.800 44 13.300 50 11.500 55.500 11.500 71 11.500 80.300 23.500 79.500 37.500 79.400 40 79.300 42 79 44L73.500 45C73 43 73 41.500 73 39.500 66 39.500 57.500 35.500 52.500 27.500 51 33.500 46.500 38.500 40 40.500 40 44.500 38 48 34 50Z" fill={M.hair} {...line} strokeWidth="2" />
          <path d="M52.500 27.500C51.500 22.500 53 18 56.500 14.700M44.500 35.500C42 37.300 39.500 38 36.500 38M62 34C66.500 36.500 71 37.500 75.800 37" {...soft} stroke={M.hairMid} strokeWidth="1.300" />
          <path d="M37 28.500C38.500 23 43 18.700 49 17.300 47.500 19 47 20.800 47.200 22.700 43.300 23.500 39.800 25.500 37 28.500ZM59 16.800C67 17.500 73.500 22 75.500 28.500 72 24.500 66.500 22.300 60 22.200 60 20.300 59.700 18.500 59 16.800Z" fill={M.shine} />
        </g>
      ),
      front: (
        <g transform="translate(2.500 -1)">
          <g className="cr__sprig cf-lock" data-p="" style={at([36, 42])}>
            <path d="M33.700 38C31.500 45 34 50 32 55.500 30.500 60 26.500 60.500 24 59.500 25.500 63.500 32.500 65.500 36.800 61 40.300 57 40.500 52 40 47.500 39.800 45 39.500 42.500 39.800 39.500Z" fill={M.hair} />
            <path d="M33 43C32.500 47.500 33.500 51.500 32 55.500 30.500 60 26.500 60.500 24 59.500 25.500 63.500 32.500 65.500 36.800 61 40.300 57 40.500 52 40 47.500 39.800 46 39.700 44.800 39.700 43.500" fill="none" {...line} strokeWidth="1.900" />
          </g>
          <g className="cr__sprig cf-lock cf-lock--far" data-p="" style={at([74.500, 42])}>
            <path d="M73 38C73.300 44 71 48 72 53 73 58.500 78 61.500 84.500 58.500 81.500 57.500 80 55.500 80 52 80 47.500 80.500 43 79 37Z" fill={M.hair} />
            <path d="M73 42.500C73 46 71.200 49.500 72 53 73 58.500 78 61.500 84.500 58.500 81.500 57.500 80 55.500 80 52 80 48.500 80.300 45 79.500 41" fill="none" {...line} strokeWidth="1.900" />
          </g>
          <path d="M39.500 18.500L41.400 23.200 46.300 23.400 42.500 26.600 43.800 31.500 39.500 28.700 35.200 31.500 36.500 26.600 32.700 23.400 37.600 23.200Z" fill="#ffc15a" {...thin} />
          <circle cx="47.500" cy="18.300" r="2.200" fill={M.pearl} {...thin} strokeWidth="1.400" />
          <circle cx="52.500" cy="15.500" r="1.800" fill={M.pearl} {...thin} strokeWidth="1.400" />
        </g>
      ),
    },
    arms: {
      near: { at: [49.5, 56], art: <path d="M51 53.500C44.500 55 39 59.500 36 65 35 68.300 39 70.500 41.300 68 44.500 64.500 48 62 52 60.800" fill={M.skin} {...line} strokeWidth="2" /> },
      far: { at: [67.5, 56], art: <path d="M66 53.500C72.500 55 78 59 81 64 82 67.500 78 69.500 75.800 67.300 73 64.500 69.300 62 65.300 60.800" fill={M.far} {...line} strokeWidth="2" /> },
    },
    fx: (
      <>
      <Loose c="cf-bubbles">
        <Bubble x={14} y={72} r={2.600} />
        <Bubble x={84} y={62} r={2} />
      </Loose>
      <Loose c="cf-blown">
        <g className="cf-blown__one" style={at([66, 51])}><Bubble x={73} y={49} r={7.500} /></g>
      </Loose>
      <Part c="cf-foam" o={[50, 86]}>
        <path d="M7 86C9 81 14.500 79.500 19.500 82 24 84.500 29 84 33 81 38 77.500 45 78 49.500 81 54 84 59.500 83.500 63.500 81 68 78.500 74 80 76.500 86Z" fill="#a8e3f2" {...line} />
        <path d="M11.500 83.500C14 81.500 16.500 82 19 83.300M37 82.300C40 80.800 43.500 81.300 46 83M65.500 82.500C68 81.300 70.500 82 72.500 83.500" {...soft} stroke="#fff" strokeWidth="2" />
      </Part>
      </>
    ),
    face: { Own: FolkFace, eyes: [[49.800, 42.500], [67.500, 42.500]], smile: [59.700, 51], cheeks: [[46.500, 50.700], [71, 50.500]], cheekFill: "#ff7f74", brow: "#134f61", nose: "#8a4f36", eye: ["#0f7d86", "#3fd6c8", "#d6fff0"] },
  },
};
