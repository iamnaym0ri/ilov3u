import { deep, light, mix } from "./colour.js";
import { DollFace, DollIris, DollLashes, DollLids } from "./face.jsx";
import { BODY, along, armAcross, armAt, armEdges, armPath, footPath, legAt, legPath, n1, sockPath, through, torsoAt, torsoPath } from "./shape.js";

// The doll herself, finely drawn: skin with light from above left, real hands, and a face with depth. Her measurements are in shape.js.
// Everything here is a plain function of its props (no hooks), painted into pictures by _solo/paint.jsx.
export { BODY, along, armAcross, armAt, armEdges, armPath, footPath, legAt, legPath, n1, sockPath, through, torsoAt, torsoPath };
export { deep, light, mix };
export { HEAD, browOf } from "./face.jsx";
export const INK = "#4f3a5e";
export const ink = { stroke: INK, strokeWidth: 1, strokeLinejoin: "round", strokeLinecap: "round" };
export const thin = { stroke: INK, strokeWidth: 0.6, strokeLinejoin: "round", strokeLinecap: "round" };

export const SKINS = ["#ffe9dc", "#fbd9c4", "#f1c4a2", "#d9a07a", "#b97a56", "#8a5a3e"];
export const EYE_COLOURS = ["#6b4a9a", "#3f6aa8", "#6b4a3a", "#3f8a78", "#b04a6e", "#5a5a6e", "#c9862e", "#3a8fb0"];
export const EYE_STYLES = [
  { id: "round", name: "bright" },
  { id: "sparkle", name: "sparkly" },
  { id: "sleepy", name: "dreamy" },
  { id: "happy", name: "smiley" },
  { id: "wink", name: "wink" },
];
export const MOUTHS = [
  { id: "smile", name: "smile" },
  { id: "open", name: "giggle" },
  { id: "cat", name: "cat mouth" },
  { id: "o", name: "ooh" },
];
export const mirrorX = (x) => 240 - x;

/** The tones of a skin: lit, itself, in shade, deep in shade, its lines, its blush. */
export function skinTones(skin) {
  const at = SKINS.indexOf(skin), dark = at < 0 ? 0.3 : at / 5; // (0: the lightest, 1: the darkest)
  const warm = mix("#ea7f79", "#6d2433", Math.min(1, dark * 1.05));
  return {
    dark,
    base: skin,
    lit: mix(skin, "#fff7ec", 0.62 - dark * 0.34),
    shade: mix(skin, warm, 0.27 + dark * 0.1),
    deep: mix(skin, mix("#d05a66", "#4c1626", dark), 0.42 + dark * 0.08),
    line: mix(skin, mix("#8d3848", "#2c0f18", dark), 0.74),
    blush: mix("#ff8f9f", "#c4566a", dark),
    lip: mix("#ea7c8c", "#a43a48", dark),
  };
}
const own = (s, extra) => ({ stroke: s, strokeLinejoin: "round", strokeLinecap: "round", fill: "none", ...extra });

/** The colours of light on her, for every piece of skin (the ids are the same in every piece: painted pieces get their own). */
function Skin({ t }) {
  const limb = (id, [x1, y1], [x2, y2]) => (
    <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={x1} y1={y1} x2={x2} y2={y2}>
      <stop offset="0" stopColor={mix(t.base, t.shade, 0.32)} />
      <stop offset="0.2" stopColor={mix(t.base, t.lit, 0.75)} />
      <stop offset="0.46" stopColor={t.base} />
      <stop offset="0.8" stopColor={mix(t.base, t.shade, 0.8)} />
      <stop offset="1" stopColor={mix(t.shade, t.deep, 0.35)} />
    </linearGradient>
  );
  return (
    <defs>
      {limb("legl", [97, 262], [119, 265])}
      {limb("legr", [121.4, 262], [143.4, 259])}
      {limb("torso", [96, 178], [144, 184])}
      {limb("arml", [90.4, 170], [100, 173.400])}
      {limb("armr", [140.8, 170], [150.6, 166])}
      {limb("forer", [157, 168.400], [165.600, 174.400])}
      <radialGradient id="soft"><stop offset="0" stopColor={t.deep} stopOpacity="0.75" /><stop offset="1" stopColor={t.deep} stopOpacity="0" /></radialGradient>
      <radialGradient id="rosy"><stop offset="0" stopColor={t.blush} stopOpacity="0.55" /><stop offset="1" stopColor={t.blush} stopOpacity="0" /></radialGradient>
      <radialGradient id="glow"><stop offset="0" stopColor={t.lit} stopOpacity="0.95" /><stop offset="1" stopColor={t.lit} stopOpacity="0" /></radialGradient>
      <linearGradient id="undertheneck" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={t.deep} stopOpacity="0.85" /><stop offset="0.6" stopColor={t.deep} stopOpacity="0.5" /><stop offset="1" stopColor={t.deep} stopOpacity="0" /></linearGradient>
      <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={t.lit} stopOpacity="0" /><stop offset="0.45" stopColor={t.lit} stopOpacity="0.9" /><stop offset="1" stopColor={t.lit} stopOpacity="0" /></linearGradient>
      <linearGradient id="instep" gradientUnits="userSpaceOnUse" x1="0" y1="355.500" x2="0" y2="364"><stop offset="0" stopColor={t.base} stopOpacity="0" /><stop offset="1" stopColor={mix(t.base, t.lit, 0.25)} /></linearGradient>
      <linearGradient id="inthigh" gradientUnits="userSpaceOnUse" x1="0" y1="212" x2="0" y2="250"><stop offset="0" stopColor={t.deep} stopOpacity="0.6" /><stop offset="1" stopColor={t.deep} stopOpacity="0" /></linearGradient>
    </defs>
  );
}
const edge = (side, which, y0, y1) => { const n = Math.round((y1 - y0) / 4); return through(Array.from({ length: n + 1 }, (_, i) => { const y = y0 + ((y1 - y0) * i) / n; return [legAt(side, y)[which], y]; })); };
const flank = (which, y0, y1) => { const n = Math.round((y1 - y0) / 3); return through(Array.from({ length: n + 1 }, (_, i) => { const y = y0 + ((y1 - y0) * i) / n; return [torsoAt(y)[which], y]; })); };

function Leg({ side, t }) {
  const left = side === "left", fill = `url(#leg${left ? "l" : "r"})`, [kx, ky] = BODY.knees[side];
  const toes = left
    ? [[116.6, 370.6, 2.5], [112.6, 372.4, 1.8], [109.3, 372.8, 1.6], [106.4, 372.4, 1.45], [103.9, 371, 1.3]]
    : [[158.2, 371.6, 2.6], [154, 373.4, 1.8], [150.5, 373.2, 1.6], [147.300, 372.4, 1.45], [144.5, 371.6, 1.3]];
  return (
    <g>
      <path d={`${legPath(side, 200, 358)}`} fill={fill} />
      <path d={`${footPath(side)}Z`} fill={fill} />
      <path d={`${footPath(side)}Z`} fill="url(#instep)" />
      {/* the instep, lit; the foot turns away below it */}
      {left ? <ellipse cx="110" cy="363" rx="3.400" ry="7.500" fill="url(#glow)" opacity="0.8" /> : <ellipse cx="145.600" cy="364" rx="2.800" ry="8" transform="rotate(-50 145.600 364)" fill="url(#glow)" opacity="0.8" />}
      <path d={left ? "M118.200 368C116.400 374.600 105.800 376 101.800 371.600 104.800 375.400 113.800 377 117.400 372.800Z" : "M134 367C136.600 371 147.600 371.600 153 374.400 147 375.400 136 372.600 134 367Z"} fill={t.shade} opacity="0.75" />
      <path d={left ? "M114.800 356C114.400 361 115.800 365 118 367.600L118.200 369.600C114.800 367 112.800 361 112.800 356Z" : "M135.700 356C134.600 361 134 365 134.600 368.600 136 371 138 371.600 140.600 372 137.200 367 137 361 138 356Z"} fill={t.shade} opacity="0.55" />
      {toes.map(([x, y, r], i) => <path key={i} d={`M${n1(x - r * 0.62)} ${n1(y + r * 0.35)}a${n1(r * 0.64)} ${n1(r * 0.5)} 0 0 1 ${n1(r * 1.24)} 0`} {...own(t.deep, { strokeWidth: 0.4 })} />)}
      <path d={left ? "M114.400 373.400q.4-1.600-.4-3M110.900 374.200q.3-1.500-.4-2.600M107.800 374.200q0-1.300-.6-2.300M105 373.300q-.1-1-.6-1.900" : "M155.300 374.700q.5-1.500-.7-3M152 374.500q.3-1.300-.6-2.500M148.700 373.700q.3-1.200-.5-2.200M145.800 372.700q.3-1-.4-1.900"} {...own(t.line, { strokeWidth: 0.45, strokeOpacity: 0.75 })} />
      {/* thigh, knee, shin */}
      <path d={legPath(side, 208, 252)} fill="url(#inthigh)" opacity={left ? 0.5 : 0.8} />
      <ellipse cx={kx - 0.6} cy={ky - 2} rx="5.600" ry="6" fill="url(#rosy)" opacity="0.65" />
      <ellipse cx={kx - 1.6} cy={ky - 3.6} rx="3.200" ry="3.800" fill="url(#glow)" opacity="0.9" />
      <path d={`M${kx - 4.2} ${ky + 2.4}Q${kx - 1} ${ky + 5.4} ${kx + 3.4} ${ky + 2.2}Q${kx - 0.4} ${ky + 8} ${kx - 4.2} ${ky + 2.4}Z`} fill={t.deep} opacity="0.42" />
      <path d={`M${kx - 4.4} ${ky - 1.4}Q${kx - 4.6} ${ky + 2.6} ${kx - 1.6} ${ky + 3.8}M${kx + 3.6} ${ky - 0.6}Q${kx + 3.6} ${ky + 1.8} ${kx + 2.2} ${ky + 3}`} {...own(t.line, { strokeWidth: 0.45, strokeOpacity: 0.5 })} />
      <path d={left ? "M106.400 298C104.600 312 106 328 109.200 344 110.600 328 109.600 312 106.400 298Z" : "M132.400 298C133 312 135.400 328 138.800 344 138.600 328 136.200 312 132.400 298Z"} fill="url(#fade)" />
      <path d={left ? "M100 220C100.600 242 103.600 262 105.800 280 108 262 105.400 240 100 220Z" : "M127 224C127.400 244 129.600 262 131.600 280 134 262 132.400 242 127 224Z"} fill="url(#fade)" opacity="0.85" />
      <path d={left ? "M110.600 351.500q1.800-1.400 3 .2" : "M141.800 351.300q1.400-1.200 2.300.6"} {...own(t.line, { strokeWidth: 0.45, strokeOpacity: 0.6 })} />
      <path d={`${edge(side, 0, left ? 204 : 220, 356)}${through(footPath.points(side).reverse(), false)}`} {...own(t.line, { strokeWidth: 0.74 })} />
      <path d={edge(side, 1, left ? 220 : 208, 356)} {...own(t.line, { strokeWidth: 0.74 })} />
    </g>
  );
}

/** Neck, torso, legs and feet. (Her arms are a layer of their own, over what she wears.) */
export function DollBody({ skin }) {
  const t = skinTones(skin);
  return (
    <g>
      <Skin t={t} />
      <Leg side="right" t={t} />
      <Leg side="left" t={t} />
      {/* one leg's shadow on the other */}
      <path d="M121.200 226C122.200 240 124 252 125.600 263 127.200 250 126.600 236 124.800 224Z" fill={t.deep} opacity="0.4" />
      <path d={torsoPath(124, 218, { bottom: 3 })} fill="url(#torso)" />
      <path d="M107 214Q113 217 119.600 222.600 126 217.400 133 214" {...own(t.line, { strokeWidth: 0.5, strokeOpacity: 0.5 })} />
      {/* the head's shadow on her neck, the hollow under it */}
      <path d="M114.200 124H127.200L127.300 132C127.600 137 124 141.600 119 141.200 115.600 140.600 114.200 137 114.300 133Z" fill="url(#undertheneck)" />
      <path d="M116.600 140.500Q118.600 142.600 119.600 145.200M125.400 139.600Q123.200 142 122 145" {...own(t.line, { strokeWidth: 0.45, strokeOpacity: 0.55 })} />
      {/* collarbones */}
      <path d="M118.600 145.200C114.600 143.700 109.600 144.300 105.600 146.400 109.600 147.400 114.600 147.400 118.600 145.200ZM122.800 144.900C126.800 142.900 131.800 142.700 136 143.700 131.800 145.600 127 146.500 122.800 144.900Z" fill={t.deep} opacity="0.32" />
      <path d="M118.800 145C114.600 143.400 110 143.700 106 145.400M122.600 144.600C126.800 142.500 131.400 142 135.600 142.800" {...own(t.line, { strokeWidth: 0.5, strokeOpacity: 0.6 })} />
      <path d="M116.600 143.800C113.200 142.700 110 142.800 107 143.800M124.800 143C128.200 141.500 131.400 141 134.400 141.400" {...own(t.lit, { strokeWidth: 0.8, strokeOpacity: 0.9 })} />
      <ellipse cx="109" cy="154" rx="9" ry="8" fill="url(#glow)" opacity="0.75" />
      {/* ribs, waist, the middle line */}
      <path d="M131.600 172C133.400 180 133 186 135.400 194 137.600 200 141.600 204 143 210 143 196 137.600 190 136.600 182 137 176 139.600 170 141.600 160 138 166 134 170 131.600 172Z" fill={t.deep} opacity="0.22" />
      <path d="M120.600 174Q121.400 184 120.200 193" {...own(t.deep, { strokeWidth: 0.6, strokeOpacity: 0.4 })} />
      <path d="M119.300 197.200q.9 1.700 1.900 0" {...own(t.line, { strokeWidth: 0.6, strokeOpacity: 0.7 })} />
      <path d={flank(0, 126, 144)} {...own(t.line, { strokeWidth: 0.74 })} />
      <path d={flank(1, 126, 140.2)} {...own(t.line, { strokeWidth: 0.74 })} />
      <path d={flank(0, 162, 208)} {...own(t.line, { strokeWidth: 0.74 })} />
      <path d={flank(1, 159, 212)} {...own(t.line, { strokeWidth: 0.74 })} />
    </g>
  );
}

/** What she wears when nothing else is: a satin camisole with lace, and little bloomers. */
export function DollSlip({ top = true, bottom = true }) {
  const c = "#f0e4fb", dark = "#c3a5dc", line = "#8a67a8", lace = "#fffafd";
  const scallops = (points, r) => points.map(([x, y], i) => <path key={i} d={`M${n1(x - r)} ${n1(y)}a${r} ${r * 0.95} 0 0 0 ${r * 2} 0Z`} fill={lace} stroke={line} strokeWidth="0.4" />);
  const down = (which, y0, y1, grow) => Array.from({ length: 9 }, (_, i) => { const y = y0 + ((y1 - y0) * i) / 8; return [torsoAt(y)[which] + (which ? grow : -grow), y]; });
  const row = (x0, y0, x1, y1, dip, n) => Array.from({ length: n }, (_, i) => { const u = (i + 0.5) / n; return [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + dip * 4 * u * (1 - u)]; });
  return (
    <g>
      <defs>
        <linearGradient id="satin" gradientUnits="userSpaceOnUse" x1="98" y1="180" x2="144" y2="188">
          <stop offset="0" stopColor="#dcc7f0" /><stop offset="0.22" stopColor="#fdf7ff" /><stop offset="0.5" stopColor={c} /><stop offset="0.85" stopColor="#d3b9e8" /><stop offset="1" stopColor={dark} />
        </linearGradient>
      </defs>
      {bottom && (
        <g>
          <path d={`${through([...down(0, 193, 216, 0.9), ...[222, 228].map((y) => [legAt("left", y)[0] - 1, y])])}C100 233.400 113 234.400 119.600 230.600 120 227 120 224 120.300 221.600 120.800 224 121 227 121.600 230.400 128 234 137 233 ${n1(legAt("right", 228)[1] + 1)} 228.400${through([...[222].map((y) => [legAt("right", y)[1] + 1, y]), ...down(1, 216, 193, 0.9)], false)}Q120 199.600 ${n1(torsoAt(193)[0] - 0.9)} 193Z`} fill="url(#satin)" stroke={line} strokeWidth="0.7" strokeLinejoin="round" />
          <path d="M104 199C101 208 101 218 102.600 228M111 200.600C110 210 111 220 112.600 230M128 200.400C130 210 130 220 128.600 230M136 199C139 208 139.600 218 138.600 227M120.300 204V221" fill="none" stroke={dark} strokeWidth="0.7" strokeLinecap="round" />
          {scallops(row(94, 229, 119.6, 230.6, 3, 8), 1.7)}
          {scallops(row(121.6, 230.4, 144.2, 228, 3, 7), 1.7)}
        </g>
      )}
      {top && (
        <g>
          <path d="M107.600 143.600C106.600 150 106 155 105.600 160M132.400 141.600C133.600 148 134.400 153 135 158" fill="none" stroke={line} strokeWidth="2" strokeLinecap="round" />
          <path d="M107.600 143.600C106.600 150 106 155 105.600 160M132.400 141.600C133.600 148 134.400 153 135 158" fill="none" stroke={c} strokeWidth="1.200" strokeLinecap="round" />
          <path d={`M${n1(torsoAt(162)[0] - 0.7)} 162C104 158 109 157.600 113 159.600 116 161 118.600 163 120.600 165.400 122.600 162.600 125.400 160.400 128.600 158.800 132.600 156.800 138 156.600 ${n1(torsoAt(159.6)[1] + 0.7)} 159.600${through(down(1, 162, 198.6, 0.8), false)}Q120 205 ${n1(torsoAt(199.4)[0] - 0.8)} 199.400${through(down(0, 196, 162, 0.8), false)}Z`} fill="url(#satin)" stroke={line} strokeWidth="0.7" strokeLinejoin="round" />
          <path d="M120.600 166C120 178 119.600 190 119.400 201.600M108.600 168C108 178 110.600 188 107.600 200M133.600 166.600C133 176 130.600 186 133.400 198.600" fill="none" stroke={dark} strokeWidth="0.6" />
          <path d="M104 171Q112 176 119.800 170M121.800 169.600Q130 174.400 138 168" fill="none" stroke={dark} strokeWidth="0.7" strokeOpacity="0.8" />
          {scallops(row(100.6, 161.4, 119.8, 163.4, -3.2, 6), 1.65)}
          {scallops(row(121.4, 163, 141.4, 159, -2.6, 6), 1.65)}
          <path d="M120.600 167C117.400 163.600 114.200 164.400 114.800 166.800 115.400 169 118.600 168.600 120.600 167ZM120.600 167C123.800 163.400 127 164.200 126.400 166.600 125.800 168.800 122.600 168.600 120.600 167ZM120.400 167.400L118.400 171.600M120.800 167.400L122.800 171.400" fill="#f6a9c7" stroke="#b9517c" strokeWidth="0.5" strokeLinejoin="round" strokeLinecap="round" />
        </g>
      )}
    </g>
  );
}

// ---------------------------------------------------------------- hands
/** A finger: a soft tube along points, `r0` thick at the knuckle and `r1` at the tip. */
function finger(points, r0, r1) {
  const n = points.length - 1, left = [], right = [];
  const smooth = [];
  for (let i = 0; i < n; i++) for (let s = 0; s < 4; s++) {
    const a = points[i - 1] ?? points[i], b = points[i], c = points[i + 1], e = points[i + 2] ?? c, u = s / 4, u2 = u * u, u3 = u2 * u;
    smooth.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * u2 + (3 * b[k] - a[k] - 3 * c[k] + e[k]) * u3)));
  }
  smooth.push(points[n]);
  smooth.forEach((p, i) => {
    const q = smooth[Math.min(smooth.length - 1, i + 1)], o = smooth[Math.max(0, i - 1)], l = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1;
    const nx = -(q[1] - o[1]) / l, ny = (q[0] - o[0]) / l, r = r0 + (r1 - r0) * (i / (smooth.length - 1));
    left.push([p[0] + nx * r, p[1] + ny * r]);
    right.push([p[0] - nx * r, p[1] - ny * r]);
  });
  const end = left.at(-1), back = right.at(-1);
  return `${through(left)}A${n1(r1)} ${n1(r1)} 0 0 0 ${n1(back[0])} ${n1(back[1])}${through(right.reverse(), false)}`;
}
const place = (side, turn = 0) => { const { x, y, angle } = armAt(side, 1); return `translate(${n1(x)} ${n1(y)}) rotate(${n1(angle - 90 + turn)})`; };
// (A hand's own space: the wrist at 0, 0, the fingers down along y, the thumb towards +x.)
const EASY = {
  fingers: [
    { at: [[-3.1, 5.6], [-4.3, 9.4], [-3.7, 12.8]], r: [1.35, 0.85], nail: null },
    { at: [[-1.5, 6.6], [-2.3, 11.4], [-1.1, 15.4]], r: [1.5, 0.92] },
    { at: [[0.5, 7], [0.2, 12.4], [1.7, 16.6]], r: [1.55, 0.95] },
    { at: [[2.3, 6.6], [2.8, 11.2], [4.4, 14.8]], r: [1.5, 0.92] },
  ],
  thumb: { at: [[2.2, 1.6], [5, 5.2], [5.5, 9.6]], r: [1.7, 0.95] },
};
const OPEN = {
  fingers: [
    { at: [[-3, 5.4], [-5.8, 9], [-6.7, 12.6]], r: [1.35, 0.85] },
    { at: [[-1.5, 6.5], [-3, 11.6], [-2.5, 15.8]], r: [1.5, 0.92] },
    { at: [[0.5, 7], [0.5, 12.6], [2.1, 16.8]], r: [1.55, 0.95] },
    { at: [[2.3, 6.5], [4, 11], [6.5, 14.2]], r: [1.5, 0.92] },
  ],
  thumb: { at: [[2, 1.8], [5.6, 4.4], [8.2, 7.9]], r: [1.7, 0.95] },
};
function Hand({ pose, t, transform }) {
  const skin = mix(t.base, t.lit, 0.25), line = own(t.line, { strokeWidth: 0.7 });
  return (
    <g transform={transform}>
      {pose.fingers.map(({ at, r }, i) => (
        <g key={i}>
          <path d={finger(at, r[0], r[1])} fill={i < 2 ? mix(t.base, t.shade, 0.35) : skin} stroke={t.line} strokeWidth="0.62" strokeLinejoin="round" />
          <circle cx={at[2][0]} cy={at[2][1]} r={r[1] * 1.3} fill={t.blush} opacity="0.22" />
        </g>
      ))}
      <path d="M-3 -1C-3.300 1.600 -4.500 3.600 -4.500 6 -4.400 7.600 -3 8.400 -1.600 8.800 .4 9.400 2.600 9 3.900 7.600 4.600 5 3.400 1.600 3 -1Z" fill={skin} />
      <path d="M-4.300 5C-4 7.600 -1.600 9 .4 9 2.400 9 3.600 8.200 4 6.800 3.400 9.600 -3.600 10.200 -4.300 5Z" fill={t.shade} opacity="0.55" />
      <path d="M-3 -1C-3.300 1.600 -4.500 3.600 -4.500 6.200M3 -1C3.200 .2 3.500 1.200 3.700 2.200" {...line} />
      <path d="M-1.900 7.300q-.2 1 -.4 1.800M.1 7.700q-.1 1 -.2 1.700M2 7.300q.1 .9 .2 1.500" {...own(t.line, { strokeWidth: 0.4, strokeOpacity: 0.6 })} />
      <path d={finger(pose.thumb.at, pose.thumb.r[0], pose.thumb.r[1])} fill={mix(skin, t.lit, 0.3)} stroke={t.line} strokeWidth="0.7" strokeLinejoin="round" />
      <path d="M1.300 1C.6 .4 .8 -.6 1.800 -.4L3 1.800 2.600 3.400Z" fill={mix(skin, t.lit, 0.2)} />
    </g>
  );
}
/** The hand that holds something: the palm lies behind it, the fingers and the thumb come round it (`front`). */
function Grip({ t, front }) {
  const [x, y] = BODY.grip.at, skin = mix(t.base, t.lit, 0.25), at = `translate(${x} ${y}) rotate(${BODY.grip.angle})`;
  if (!front)
    return (
      <g transform={at}>
        <path d="M-5.600 7.600C-6 4 -5.600 -1 -4 -4.400 -1.600 -7 3 -6.600 5 -4 6.400 -1 6 3 3.600 6.600 2.400 8.600 .6 10 -.4 11Z" fill={mix(t.base, t.shade, 0.5)} stroke={t.line} strokeWidth="0.7" strokeLinejoin="round" />
      </g>
    );
  return (
    <g transform={at}>
      {[4.3, 1.5, -1.3, -4].map((dy, i) => (
        <g key={i}>
          <path d={finger([[4.6 - i * 0.05, dy + 0.5], [0.4, dy - 0.3], [-3.5 + Math.abs(i - 1.5) * 0.4, dy + 0.7]], 1.65 - (i === 0 ? 0.2 : 0), 1.25)} fill={i === 3 ? skin : mix(skin, t.shade, 0.12 + (3 - i) * 0.1)} stroke={t.line} strokeWidth="0.65" strokeLinejoin="round" />
          <path d={`M-1.600 ${dy - 0.75}Q.8 ${dy - 1.150} 3 ${dy - 0.5}`} {...own(t.lit, { strokeWidth: 0.6, strokeOpacity: 0.9 })} />
        </g>
      ))}
      <path d="M4.200 -5.400C6.300 -5.200 7 -2.600 6.600 1 6.200 4.400 4.400 7.200 2.600 9L1.800 6.800C3.400 5.400 4.300 3.600 4.400 1 4.500 -1.600 4.400 -3.400 4.200 -5.400Z" fill={mix(skin, t.shade, 0.5)} />
      <path d="M3.600 -5.600C6.400 -5.400 7 -2.600 6.600 1 6.200 4.400 4.400 7.200 2.600 9" {...own(t.line, { strokeWidth: 0.7 })} />
      <path d={`${finger([[-4.6, 5.4], [-5, 0], [-1.8, -4.4]], 1.8, 1.15)}Z`} fill={mix(skin, t.lit, 0.35)} stroke={t.line} strokeWidth="0.65" strokeLinejoin="round" />
    </g>
  );
}

function Arm({ side, t }) {
  const left = side === "left", { out, in: inner } = armEdges(side);
  const [ex, ey] = BODY.arms[side].elbow;
  return (
    <g>
      <path d={armPath(side)} fill={left ? "url(#arml)" : "url(#armr)"} />
      {!left && <path d={armPath(side, 0.501, 1)} fill="url(#forer)" />}
      {!left && <path d={through([...armEdges(side, 0.3, 0.75).out])} {...own(t.deep, { strokeWidth: 1.4, strokeOpacity: 0.35 })} />}
      <ellipse cx={ex - (left ? 1.4 : -0.4)} cy={ey + (left ? 0 : 1.6)} rx="3.400" ry="3.400" fill="url(#rosy)" opacity="0.8" />
      <ellipse cx={left ? 99 : 141.4} cy={left ? 151.400 : 148.400} rx="3.600" ry="5.600" transform={left ? "rotate(20 99 151.400)" : "rotate(-22 141.400 148.400)"} fill="url(#glow)" />
      <path d={through(out)} {...own(t.line, { strokeWidth: 0.74 })} />
      <path d={through(inner)} {...own(t.line, { strokeWidth: 0.74 })} />
      {left && <path d="M93.400 186.400q-1.600 1.700-3.200 1.500" {...own(t.line, { strokeWidth: 0.45, strokeOpacity: 0.6 })} />}
    </g>
  );
}
/** Her arms and hands. `side`: only one of them; `holds`: the right hand is round something. */
export function DollArms({ skin, side, holds = false }) {
  const t = skinTones(skin);
  return (
    <g>
      <Skin t={t} />
      {side !== "right" && <g><Hand pose={EASY} t={t} transform={place("left", -4)} /><Arm side="left" t={t} /></g>}
      {side !== "left" && <g>{holds ? <Grip t={t} /> : <Hand pose={OPEN} t={t} transform={place("right", -16)} />}<Arm side="right" t={t} /></g>}
    </g>
  );
}
/** The fingers of the right hand, over what it holds. */
export function DollGrip({ skin }) {
  return <Grip t={skinTones(skin)} front />;
}

// ---------------------------------------------------------------- the head
export { DollFace, DollIris, DollLashes, DollLids };
/** The whole head without hair. */
export function DollHead({ skin, eyes, eyeStyle = "round", mouth = "smile", brow }) {
  const t = skinTones(skin);
  return (
    <g>
      <DollFace t={t} mouth={mouth} brow={brow} eyeStyle={eyeStyle} />
      <DollIris eyes={eyes} eyeStyle={eyeStyle} />
      <DollLashes t={t} eyeStyle={eyeStyle} />
    </g>
  );
}
