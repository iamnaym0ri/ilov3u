// The six places behind her (doll space, x −80…320, y −20…420; she stands at y ≈ 372). Finely drawn but quiet: soft light, few strong
// lines, everything a little paler than she is. Plain functions without hooks, painted once.
import { between, blend, chance, drape, dusk, glow, lerp, n2, p2, pen, put, road, steps, threadOf, through, trace } from "./cloth.js";
import { Roses } from "./sew.jsx";

const X0 = -80, X1 = 320, Y0 = -20, Y1 = 420;
const sheet = `M${X0} ${Y0}H${X1}V${Y1}H${X0}Z`;
const Fade = ({ id, stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1, ...rest }) => (
  <linearGradient id={id} x1={x1} y1={y1} x2={x2} y2={y2} {...rest}>
    {stops.map(([at, c, o = 1]) => <stop key={at} offset={at} stopColor={c} stopOpacity={o} />)}
  </linearGradient>
);
const Glow = ({ id, stops, ...rest }) => (
  <radialGradient id={id} {...rest}>
    {stops.map(([at, c, o = 1]) => <stop key={at} offset={at} stopColor={c} stopOpacity={o} />)}
  </radialGradient>
);
/** Light round where she stands, so that the place steps back behind her. */
const Air = ({ id, c = "#fffaf6", o = 0.5, y = 206 }) => (
  <g>
    <defs><Glow id={id} stops={[[0, c, o], [0.55, c, o * 0.55], [1, c, 0]]} /></defs>
    <ellipse cx="120" cy={y} rx="150" ry="212" fill={`url(#${id})`} />
  </g>
);
/** Where she stands: a soft shadow under her feet. */
const Under = ({ c, y = 374, rx = 46 }) => [1, 0.72, 0.46].map((k) => <ellipse key={k} cx="122" cy={y} rx={rx * k} ry={7.5 * k} fill={c} opacity="0.16" />);

/** Leaves strewn over blobs [[x, y, rx, ry], …] as one path; `lit` pushes them towards the light. */
function leaves(blobs, { n = 40, size = 5, seed = 1, shift = 0, wide = 0.42 }) {
  const next = chance(seed);
  let d = "";
  for (const [x, y, rx, ry] of blobs)
    for (let i = 0; i < n; i++) {
      const a = next() * 6.283, r = Math.sqrt(next()), long = size * lerp(0.7, 1.3, next()), way = -1.9 + (next() - 0.5) * 3.2;
      const cx = x + Math.cos(a) * rx * r - shift * rx, cy = y + Math.sin(a) * ry * r - shift * ry;
      const [tip, l, k] = [[Math.cos(way) * long, Math.sin(way) * long], [Math.cos(way - 1) * long * wide, Math.sin(way - 1) * long * wide], [Math.cos(way + 1) * long * wide, Math.sin(way + 1) * long * wide]];
      const from = [cx, cy], to = [cx + tip[0], cy + tip[1]];
      d += road([["M", from], ["Q", [cx + l[0], cy + l[1]], to], ["Q", [cx + k[0], cy + k[1]], from], ["Z"]], false);
    }
  return d;
}
/** A mass of leaves: a dark bed, then leaves in three lights. */
const Bush = ({ blobs, c, n = 34, size = 5, seed = 1 }) => (
  <g>
    {blobs.map(([x, y, rx, ry], i) => <ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} fill={dusk(c, 0.5)} />)}
    <path d={leaves(blobs.map(([x, y, a, b]) => [x, y, a * 1.06, b * 1.06]), { n, size, seed })} fill={dusk(c, 0.34)} />
    <path d={leaves(blobs, { n, size: size * 0.95, seed: seed + 3, shift: 0.1 })} fill={c} />
    <path d={leaves(blobs.map(([x, y, a, b]) => [x, y, a * 0.78, b * 0.72]), { n: Math.round(n * 0.6), size: size * 0.85, seed: seed + 7, shift: 0.28 })} fill={glow(c, 0.36)} />
  </g>
);
/** Floor boards or tiles that run away from us, towards (`cx`, `cy`). */
const boards = (from, n, cx = 120, cy = 150, spread = 640) => steps(n, -0.5, 0.5).map((u) => { const x = cx + u * spread, at = (y) => lerp(x, cx, (Y1 - y) / (Y1 - cy)); return `M${p2(at(from), from)}L${p2(x, Y1)}`; }).join("");
/** A finely turned thing: the outline of its right half, mirrored at x. */
const turned = (x, half) => { const pts = trace(half); return `${through(pts.map(([a, b]) => [x + a, b]))}${through([...pts].reverse().map(([a, b]) => [x - a, b]), false)}Z`; };

// ---------------------------------------------------------------- the dressing room
const GOLD = "#dcb98a";
/** A dress or blouse on a hanger, seen from the side of the rail. */
function OnHanger({ x, y, w, long, c, seed, print }) {
  const d = drape({ rows: [[y + 8, x - w * 0.42, x + w * 0.42, 1], [y + 8 + long * 0.3, x - w * 0.36, x + w * 0.38, 2], [y + 8 + long, x - w * 0.62, x + w * 0.62, 4]], folds: 4, seed, deep: 1.8, over: 2 });
  const line = threadOf(c);
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d={`M${p2(x, y)}V${y - 6}q0-3 2.400-3`} fill="none" stroke="#b9936a" strokeWidth="1" />
      <path d={d.outline()} fill={c} stroke={line} strokeOpacity="0.75" strokeWidth="1" />
      {d.parts.slice(1).map(({ i, a }) => <path key={i} d={between(d.side(i, 0, a.v0), d.side(i, 0.5, a.v0).map(([px, py], n) => { const [qx, qy] = d.side(i, 0, a.v0)[n]; return [lerp(qx, px, 0.2 + n * 0.1), lerp(qy, py, 0.2 + n * 0.1)]; }))} fill={dusk(c, 0.6)} opacity="0.34" />)}
      {d.parts.map(({ i, b }) => <path key={i} d={between(d.side(i, 0.55, b.v0), d.side(i, 0.8, b.v0))} fill={glow(c, 0.7)} opacity="0.4" />)}
      {d.parts.slice(0, -1).map(({ i, b }) => <path key={i} d={pen(d.side(i, 1, b.v0), 0.7, 0, 1, 0.9)} fill={line} opacity="0.6" />)}
      {print}
      <path d={`M${p2(x - w * 0.42, y + 8)}C${p2(x - w * 0.36, y + 3)} ${p2(x - 3, y + 1)} ${p2(x, y)}C${p2(x + 3, y + 1)} ${p2(x + w * 0.36, y + 3)} ${p2(x + w * 0.42, y + 8)}Q${p2(x, y + 11)} ${p2(x - w * 0.42, y + 8)}Z`} fill={blend(c, "#ffffff", 0.2)} stroke={line} strokeOpacity="0.7" strokeWidth="0.8" />
      <path d={d.outline()} fill="#f6e3e2" opacity="0.18" />
    </g>
  );
}
function Room() {
  const panels = [-74, -4, 66, 136, 206, 276];
  return (
    <g>
      <defs>
        <Fade id="rmW" stops={[[0, "#f3dfe0"], [0.6, "#f8e8e5"], [1, "#f5e0dc"]]} />
        <Fade id="rmP" stops={[[0, "#fdf6f1"], [1, "#f4e4dd"]]} />
        <Fade id="rmF" stops={[[0, "#d9b69b"], [0.35, "#e6c9b0"], [1, "#efd8c3"]]} />
        <Fade id="rmG" x2={1} y2={1} stops={[[0, "#f7efe9"], [0.35, "#e9dfe6"], [0.62, "#f8f1ec"], [1, "#e4d3da"]]} />
        <Fade id="rmB" x2={1} y2={0.3} stops={[[0, "#f3dcb6"], [0.4, GOLD], [0.7, "#f0d5ab"], [1, "#b98d62"]]} />
        <Glow id="rmL" stops={[[0, "#fff4d8", 0.95], [0.4, "#fff0d2", 0.42], [1, "#fff0d2", 0]]} />
        <Glow id="rmR" cx="0.42" cy="0.4" r="0.7" stops={[[0, "#fbeeed"], [0.75, "#f2d5d8"], [1, "#e8c1c8"]]} />
        <Fade id="rmS" x2={0.7} y2={1} stops={[[0, "#fffdf6", 0.62], [1, "#fffdf6", 0]]} />
      </defs>
      <path d={sheet} fill="url(#rmW)" />
      {/* wallpaper: fine stripes and a small sprig */}
      <path d={steps(20, 0, 20).map((i) => `M${X0 + i * 20} ${Y0}h9V236h-9Z`).join("")} fill="#fffaf7" opacity="0.42" />
      <path d={steps(20, 0, 20).flatMap((i) => steps(6, 0, 6).map((k) => { const x = X0 + 4.5 + i * 20, y = -8 + k * 40 + (i % 2) * 20; return `M${p2(x, y + 6)}V${n2(y - 1)}M${p2(x, y + 3)}q-3-.500-3.400-3.500q3 .200 3.400 3.500ZM${p2(x, y + 4.5)}q3-.500 3.400-3.500q-3 .200-3.400 3.500ZM${p2(x, y - 1)}q-2-1.500 0-4.200q2 2.700 0 4.200Z`; })).join("")} fill="#e2b7bd" stroke="#e2b7bd" strokeWidth="0.500" opacity="0.4" />
      {/* light from a window on the left */}
      <path d="M-10-20 62-20 214 236 128 236ZM84-20 122-20 268 228 228 236Z" fill="url(#rmS)" />
      {/* wainscot */}
      <path d={`M${X0} 236H${X1}V322H${X0}Z`} fill="url(#rmP)" />
      <path d={`M${X0} 232H${X1}V238H${X0}Z`} fill="#fffaf5" /><path d={`M${X0} 238.500H${X1}`} stroke="#dcbdb6" strokeWidth="0.900" /><path d={`M${X0} 232H${X1}`} stroke="#e6cbc4" strokeWidth="0.700" />
      {panels.map((x) => (
        <g key={x} fill="none" strokeLinejoin="round">
          <path d={`M${x} 248h60v62h-60Z`} fill="#fbf0ea" stroke="#dfc2ba" strokeWidth="0.800" /><path d={`M${x + 1.2} 309V249.200h58`} stroke="#d9b6ae" strokeWidth="0.900" opacity="0.7" /><path d={`M${x + 1.2} 311.200h60V249`} stroke="#ffffff" strokeWidth="1.200" />
          <path d={`M${x + 5} 253h50v52h-50Z`} stroke="#e8d0c8" strokeWidth="0.700" />
        </g>
      ))}
      <path d={`M${X0} 316H${X1}V326H${X0}Z`} fill="#fffaf5" stroke="#dfc2ba" strokeWidth="0.700" />
      {/* floor */}
      <path d={`M${X0} 326H${X1}V${Y1}H${X0}Z`} fill="url(#rmF)" /><path d={`M${X0} 326H${X1}V332H${X0}Z`} fill="#a87b63" opacity="0.25" />
      <path d={boards(326, 26)} stroke="#c39a7c" strokeWidth="0.700" opacity="0.7" fill="none" />
      <path d="M-60 344h24M10 338h16M196 340h18M262 350h24M-30 392h30M236 398h34M286 372h20" stroke="#c39a7c" strokeWidth="0.700" opacity="0.7" />
      {/* the mirror */}
      <g strokeLinejoin="round">
        <path d="M200 350C199 262 198 190 200 150 202 116 222 96 246 96S290 116 292 150C294 190 293 262 292 350Z" fill="#a87b63" opacity="0.18" transform="translate(7 5)" />
        <path d="M200 348C199 262 198 190 200 150 202 116 222 96 246 96S290 116 292 150C294 190 293 262 292 348Z" fill="url(#rmB)" stroke="#a97e55" strokeWidth="0.900" />
        <path d="M206.500 342C205.500 262 204.500 192 206.500 152 208.500 121 226 102.500 246 102.500S283.500 121 285.500 152C287.500 192 286.500 262 285.500 342Z" fill="url(#rmG)" stroke="#a97e55" strokeWidth="0.800" />
        <path d="M214 330 262 118 274 128 226 334ZM234 334 280 142 283 150 242 336Z" fill="#fff" opacity="0.38" />
        <path d="M203.300 340C202.300 262 201.300 191 203.300 151 205.300 118 224 99.300 246 99.300" fill="none" stroke="#fff6e2" strokeWidth="1" opacity="0.8" />
        <path d="M246 96C240 88 230 90 230 96 236 94 241 97 246 101 251 97 256 94 262 96 262 90 252 88 246 96ZM246 94C243 88 243 84 246 80 249 84 249 88 246 94Z" fill="url(#rmB)" stroke="#a97e55" strokeWidth="0.800" />
      </g>
      {/* the rail with clothes */}
      <g strokeLinecap="round">
        <path d="M-66 352V112M34 352V112" stroke="#a97e55" strokeWidth="3.400" /><path d="M-66 352V112M34 352V112" stroke="#efd4aa" strokeWidth="1.800" />
        <OnHanger x={-52} y={124} w={26} long={120} c="#dfa7b6" seed={2} /><OnHanger x={-34} y={124} w={26} long={148} c="#f3e2cf" seed={5} /><OnHanger x={-14} y={124} w={27} long={112} c="#c9b5dc" seed={7} /><OnHanger x={5} y={124} w={26} long={136} c="#f6eef0" seed={11} /><OnHanger x={22} y={124} w={24} long={104} c="#b9cfd0" seed={13} />
        <path d="M-70 115H38" stroke="#a97e55" strokeWidth="3.600" /><path d="M-70 114.600H38" stroke="#f3dcb6" strokeWidth="1.700" />
        <circle cx="-71" cy="115" r="3" fill="#e9caa0" stroke="#a97e55" strokeWidth="0.700" /><circle cx="39" cy="115" r="3" fill="#e9caa0" stroke="#a97e55" strokeWidth="0.700" />
        <path d="M-76 354h20M24 354h20" stroke="#a97e55" strokeWidth="3" /><path d="M-66 318H34" stroke="#c69e72" strokeWidth="1.800" />
      </g>
      {/* hat boxes under it */}
      {[[-58, 334, 34, 20, "#efc7cf"], [-52, 318, 26, 15, "#f7ead9"]].map(([x, y, w, h, c]) => (
        <g key={y} stroke={threadOf(c)} strokeWidth="0.700" strokeLinejoin="round"><path d={`M${x} ${y}v${h}q${w / 2} 5 ${w} 0v${-h}Z`} fill={c} /><path d={`M${x + w * 0.62} ${y}v${h + 1.6}h5v${-h - 1}Z`} fill={glow(c, 0.6)} strokeWidth="0.400" /><path d={`M${x - 1.5} ${y - 5}v5q${w / 2 + 1.5} 5.500 ${w + 3} 0v-5Z`} fill={blend(c, "#ffffff", 0.35)} /><ellipse cx={x + w / 2} cy={y - 5} rx={w / 2 + 1.5} ry="3.400" fill={blend(c, "#ffffff", 0.55)} /></g>
      ))}
      {/* a wall lamp */}
      <circle cx="172" cy="116" r="46" fill="url(#rmL)" /><path d="M172 134v14q0 5-5 5" fill="none" stroke="#b98d62" strokeWidth="1.800" /><path d="M163 134 167 112H177L181 134Q172 138 163 134Z" fill="#fff3da" stroke="#d3ab7e" strokeWidth="0.800" /><path d="M165.500 126q6.500 3 13 0" stroke="#e8cda6" strokeWidth="0.600" fill="none" />
      {/* the rug */}
      <ellipse cx="121" cy="377" rx="122" ry="25" fill="#a87b63" opacity="0.2" />
      <path d={steps(90, 0, 1).map((t) => { const a = t * 6.283; return `M${p2(120 + Math.cos(a) * 118, 374 + Math.sin(a) * 23)}L${p2(120 + Math.cos(a) * 122.5, 374 + Math.sin(a) * 25)}`; }).join("")} stroke="#f3dcd9" strokeWidth="1.100" />
      <ellipse cx="120" cy="374" rx="118" ry="23" fill="url(#rmR)" stroke="#d3a3ac" strokeWidth="0.800" /><ellipse cx="120" cy="374" rx="108" ry="20.400" fill="none" stroke="#fdf4f2" strokeWidth="1.800" /><ellipse cx="120" cy="374" rx="103" ry="19" fill="none" stroke="#dba9b3" strokeWidth="0.600" strokeDasharray="3 2.200" />
      <Air id="rmA" o={0.42} />
      <Under c="#8d4f5c" />
    </g>
  );
}

// ---------------------------------------------------------------- the garden in the evening
function Garden() {
  const green = "#8fb37e", next = chance(41), hedge = steps(13, X0 - 6, X1 + 6).map((x, i) => [x, 246 + (i % 2) * 5, 21, 25]);
  const lower = steps(13, X0 - 6, X1 + 6).map((x, i) => [x + 9, 278 + (i % 3) * 3, 21, 24]);
  const roses = Array.from({ length: 26 }, (_, i) => { const x = X0 + 8 + (i * (X1 - X0 - 10)) / 25; return [x + (next() - 0.5) * 9, 232 + next() * 62, lerp(4.2, 7.4, next()), ["#f2b3c0", "#fbe3dc", "#e58ba0", "#fdf3e6"][Math.floor(next() * 4)], next() * 360]; });
  const arch = (r, y) => `M${120 - r} ${y}V150A${r} ${n2(r * 0.94)} 0 0 1 ${120 + r} 150V${y}`;
  const over = steps(18, 0.06, 0.94).map((t) => { const a = Math.PI * (1 - t); return [120 + Math.cos(a) * 101, 152 - Math.sin(a) * 95, 12, 10]; });
  const posts = steps(5, 160, 262).flatMap((y, i) => [[18.5 + (i % 2) * 3, y, 9, 13], [221.5 - (i % 2) * 3, y + 6, 9, 13]]);
  return (
    <g>
      <defs>
        <Fade id="gaS" stops={[[0, "#c9d3ec"], [0.28, "#ecd9e6"], [0.5, "#fbdccb"], [0.66, "#fdeccd"]]} />
        <Glow id="gaU" stops={[[0, "#fffbe8"], [0.16, "#fff3cf", 0.95], [0.5, "#ffe4b4", 0.42], [1, "#ffe0b0", 0]]} />
        <Fade id="gaG" stops={[[0, "#b9cf94"], [0.4, "#a9c58b"], [1, "#94b67d"]]} />
        <Fade id="gaP" stops={[[0, "#eedbc6"], [1, "#f6e9d9"]]} />
        <Fade id="gaH" stops={[[0, "#fff1cd", 0.45], [0.4, "#fff1cd", 0], [1, "#4f7a63", 0.35]]} />
      </defs>
      <path d={sheet} fill="url(#gaS)" />
      <circle cx="206" cy="168" r="120" fill="url(#gaU)" />
      <path d="M-80 58C-52 48-34 54-16 50 2 42 24 48 40 54 20 60-30 62-80 66ZM176 34C204 24 226 32 244 28 268 24 296 30 320 26V38C288 42 214 42 176 34ZM-40 92C-14 84 12 90 34 88 20 96-14 98-40 92Z" fill="#fff6ee" opacity="0.66" />
      {/* trees far behind, paler the further away */}
      <path d="M-80 214C-70 176-50 170-40 184-30 150-6 152-2 182 10 166 28 172 32 190 48 180 66 186 72 200 110 196 140 200 166 200 172 178 192 172 202 188 210 158 236 156 244 184 256 164 280 168 284 190 296 176 312 178 320 190V250H-80Z" fill="#c3cfb8" opacity="0.72" />
      <path d="M-80 226C-66 204-50 206-42 214-30 194-10 198-4 216 14 206 26 212 34 222 90 214 150 216 204 222 216 204 234 202 242 214 256 198 278 202 284 216 298 206 312 208 320 214V260H-80Z" fill="#acc3a0" opacity="0.8" />
      {/* the hedge with its roses */}
      <Bush blobs={hedge} c={green} n={30} size={6} seed={5} />
      <Bush blobs={lower} c={blend(green, "#6f9c78", 0.3)} n={26} size={6} seed={9} />
      <path d={`M${X0} 222H${X1}V312H${X0}Z`} fill="url(#gaH)" />
      <Roses id="ra" at={roses} />
      {/* lawn and path */}
      <path d={`M${X0} 304C0 298 60 302 120 300S260 302 ${X1} 304V${Y1}H${X0}Z`} fill="url(#gaG)" />
      <path d={`M${X0} 304C0 298 60 302 120 300S260 302 ${X1} 304V314C240 310 0 310 ${X0} 314Z`} fill="#5f8a68" opacity="0.35" />
      <path d="M92 301C80 330 40 372 4 420H238C200 372 160 330 150 301Z" fill="url(#gaP)" stroke="#d9bf9f" strokeWidth="0.800" />
      <path d="M96 316q12 4 24 0t28 1M82 334q14 5 26 1t24 0 28 2M64 356q18 6 34 1t30 1 26-1 26 3M42 382q20 7 38 1t36 1 36-2 44 4M22 406q24 7 44 1t44 1 50-2 58 4M108 301v14M132 301v15M100 317l-6 18M124 317v18M150 318l8 18M88 338l-14 20M110 337l-6 21M138 337l6 21M162 340l14 20M78 360l-20 24M112 360l-4 24M146 360l6 23M174 361l22 25M66 386l-18 22M104 386l-6 22M146 386l8 21M190 388l24 22" fill="none" stroke="#d3b796" strokeWidth="0.800" opacity="0.75" />
      <path d={Array.from({ length: 120 }, () => { const left = next() < 0.5, y = 312 + next() * 104, edge = left ? lerp(92, 6, (y - 301) / 119) : lerp(150, 236, (y - 301) / 119), x = left ? lerp(X0, edge - 3, next()) : lerp(edge + 3, X1, next()), h = 3 + (y - 300) * 0.05; return `M${p2(x, y)}q-.600-${n2(h * 0.6)}-1.600-${n2(h)}M${p2(x + 1.2, y)}q.200-${n2(h * 0.6)} 1-${n2(h * 1.1)}`; }).join("")} stroke="#7ba06c" strokeWidth="0.800" fill="none" opacity="0.8" strokeLinecap="round" />
      {/* the arch she stands under */}
      <path d={arch(104, 312)} fill="none" stroke="#c9ab92" strokeWidth="3" /><path d={arch(98, 312)} fill="none" stroke="#e3ccb4" strokeWidth="2" />
      <path d={steps(9, 170, 300).map((y) => `M16 ${n2(y)}h6M218 ${n2(y)}h6`).join("")} stroke="#d5b99f" strokeWidth="1.400" />
      <Bush blobs={over} c={green} n={13} size={6} seed={21} /><Bush blobs={posts} c={green} n={9} size={5.4} seed={27} />
      <Roses id="ro" at={[...over.filter((_, i) => i % 2 === 0).map(([x, y], i) => [x + (i % 3) * 3 - 3, y + (i % 2) * 5 - 1, [8, 6.4, 9][i % 3], ["#f0a5b6", "#fdeee4", "#f6c6cb"][i % 3], i * 57]), ...posts.filter((_, i) => i % 3 !== 1).map(([x, y], i) => [x, y, [5.4, 6.6][i % 2], ["#fdeee4", "#f0a5b6", "#f6c6cb"][i % 3], i * 77])]} />
      {/* petals on the path, light in the air */}
      <path d={Array.from({ length: 16 }, () => { const x = 40 + next() * 165, y = 326 + next() * 84, t = next() * 3; return `M${p2(x, y)}q${n2(2 + t * 0.4)}-1.900 4 0q-1.500 1.700-4 0Z`; }).join("")} fill="#eeb0bc" opacity="0.9" />
      {[[-46, 150, 5], [40, 120, 3], [262, 118, 6], [190, 96, 3.4], [288, 210, 4], [70, 210, 2.6], [172, 246, 3]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#fff6d8" opacity="0.5" />)}
      <Air id="gaA" c="#fff6e6" o={0.5} />
      <Under c="#7a5a4a" />
    </g>
  );
}

// ---------------------------------------------------------------- under the cherry tree
const PETAL = "M0 0C-3-1-4.400-4.800-2.600-7.400-1.800-7.200-.700-6.600 0-5.700.700-6.600 1.800-7.200 2.600-7.400 4.400-4.800 3-1 0 0Z";
/** One cherry blossom, seen at a slant when `flat` is under 1. */
const Cherry = ({ x, y, s = 1, turn = 0, flat = 1, c = "#fbd3de" }) => (
  <g transform={`translate(${n2(x)} ${n2(y)}) rotate(${n2(turn)}) scale(${n2(s)} ${n2(s * flat)})`}>
    {[0, 72, 144, 216, 288].map((r) => <path key={r} d={PETAL} transform={`rotate(${r})`} fill={r % 144 ? c : glow(c, 0.4)} stroke="#dd93a8" strokeWidth="0.450" />)}
    <circle r="1.700" fill="#e98fa8" opacity="0.75" />
    <path d={[10, 50, 95, 140, 190, 230, 275, 320].map((r) => { const [[a, b], [e, g]] = put([[0, -1], [0, -3.4]], 0, 0, r); return `M${p2(a, b)}L${p2(e, g)}`; }).join("")} stroke="#c9607f" strokeWidth="0.350" /><path d={[10, 50, 95, 140, 190, 230, 275, 320].map((r) => { const [[e, g]] = put([[0, -3.4]], 0, 0, r); return `M${p2(e - 0.35, g)}h.700`; }).join("")} stroke="#e9b04a" strokeWidth="0.900" strokeLinecap="round" />
  </g>
);
const Limb = ({ d, w, to = 0.2 }) => { const pts = trace(d, 10); return <g><path d={pen(pts, w, 1, to, 0.02)} fill="#8d6a63" stroke="#6d4a4a" strokeWidth="0.600" /><path d={pen(pts.map(([x, y]) => [x - w * 0.12, y - w * 0.2]), w * 0.3, 1, to, 0.05)} fill="#b8938a" opacity="0.8" /></g>; };
function Sakura() {
  const next = chance(77);
  const cloud = (cx, cy, rx, ry, n) => Array.from({ length: n }, () => { const a = next() * 6.283, r = Math.sqrt(next()); return [cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]; });
  const far = [[-66, 176, 34, 26], [-28, 162, 36, 28], [14, 178, 32, 23], [228, 170, 36, 27], [270, 160, 38, 30], [312, 176, 30, 24]];
  const masses = [[-62, 6, 44, 28], [-20, -2, 46, 26], [28, -6, 44, 21], [-66, 52, 28, 24], [76, -14, 36, 15], [286, -6, 46, 24], [244, -14, 34, 16], [312, 34, 22, 24]];
  const puff = (list, c, n, size, seed) => { const chanced = chance(seed); let d = ""; for (const [x, y, rx, ry] of list) for (let i = 0; i < n; i++) { const a = chanced() * 6.283, r = Math.sqrt(chanced()), s = size * lerp(0.6, 1.3, chanced()); d += `M${p2(x + Math.cos(a) * rx * r - s, y + Math.sin(a) * ry * r)}a${n2(s)} ${n2(s * 0.86)} 0 1 1 ${n2(s * 2)} 0a${n2(s)} ${n2(s * 0.86)} 0 1 1-${n2(s * 2)} 0Z`; } return <path d={d} fill={c} />; };
  return (
    <g>
      <defs>
        <Fade id="saS" stops={[[0, "#d8e6f4"], [0.32, "#f3e6ee"], [0.55, "#fdebe6"], [0.75, "#fbeedd"]]} />
        <Fade id="saG" stops={[[0, "#c5d5a4"], [0.3, "#b6cc98"], [1, "#a0bd89"]]} />
        <Fade id="saW" stops={[[0, "#dce9f2"], [0.5, "#eadfe9"], [1, "#d3e2ea"]]} />
        <Fade id="saP" stops={[[0, "#ecdccd"], [1, "#f7ecdf"]]} />
      </defs>
      <path d={sheet} fill="url(#saS)" />
      <path d="M-80 214C-40 176-10 190 24 168 52 150 70 158 92 176 128 196 150 180 178 162 206 148 236 176 262 170 290 164 304 180 320 190V260H-80Z" fill="#cfd8e6" opacity="0.75" />
      <path d="M-80 230C-30 206 40 210 92 218 150 226 230 206 320 224V266H-80Z" fill="#c1d0c4" opacity="0.8" />
      {/* trees on the other bank */}
      {far.map(([x, y]) => <path key={x} d={`M${x - 2} 244L${x - 1} ${y}L${x + 2} 244Z`} fill="#a98886" opacity="0.7" />)}
      {puff(far, "#eebccb", 13, 9, 3)}{puff(far.map(([x, y, a, b]) => [x - 3, y - 4, a * 0.86, b * 0.8]), "#f8d6df", 13, 7, 5)}{puff(far.map(([x, y, a, b]) => [x - 8, y - 9, a * 0.6, b * 0.5]), "#fdeaee", 9, 5, 7)}
      {/* the water */}
      <path d="M-80 246H320V288H-80Z" fill="url(#saW)" /><path d="M-60 256h30M-18 262h22M30 254h26M90 266h34M150 256h24M200 264h30M250 256h26M280 270h30M-40 276h40M60 278h24M176 276h36" stroke="#ffffff" strokeWidth="1.100" opacity="0.8" strokeLinecap="round" />
      {puff(far.map(([x, , a]) => [x, 252, a * 0.9, 4]), "#f0c6d2", 8, 3.4, 9)}
      {/* the little bridge */}
      <g strokeLinejoin="round" strokeLinecap="round">
        <path d="M196 288C216 262 244 254 268 254S306 262 326 282L326 292C302 272 288 266 268 266S224 272 204 294Z" fill="#c98a80" stroke="#9b5f5c" strokeWidth="0.700" /><path d="M196 288C216 262 244 254 268 254S306 262 326 282" fill="none" stroke="#eab9ad" strokeWidth="1.400" />
        <path d="M200 280V262M222 262V242M246 254V234M270 252V232M294 257V237M316 270V250" stroke="#9b5f5c" strokeWidth="3" /><path d="M200 280V262M222 262V242M246 254V234M270 252V232M294 257V237M316 270V250" stroke="#d99c90" strokeWidth="1.700" />
        <path d="M196 266C216 244 242 235 268 235S304 243 324 258M198 274C218 252 244 244 268 244S304 251 322 266" fill="none" stroke="#9b5f5c" strokeWidth="2.400" /><path d="M196 266C216 244 242 235 268 235S304 243 324 258M198 274C218 252 244 244 268 244S304 251 322 266" fill="none" stroke="#dfa497" strokeWidth="1.300" />
      </g>
      {/* the bank and the stones one walks on */}
      <path d="M-80 292C-30 278 40 284 96 288 160 292 240 280 320 290V420H-80Z" fill="url(#saG)" /><path d="M-80 292C-30 278 40 284 96 288 160 292 240 280 320 290" fill="none" stroke="#93b07e" strokeWidth="1" />
      {[[134, 304, 20, 5], [104, 317, 24, 6], [142, 332, 28, 7], [100, 350, 32, 8.4], [178, 404, 44, 11], [48, 398, 44, 11]].map(([x, y, rx, ry], i) => (
        <g key={i}><path d={through(steps(9, 0, 1).slice(0, -1).map((t) => { const a = t * 6.283, r = 1 + 0.07 * Math.sin(i * 3 + t * 17); return [x + Math.cos(a) * rx * r, y + ry * 0.24 + Math.sin(a) * ry * r]; }), true, true)} fill="#b5a398" /><path d={through(steps(9, 0, 1).slice(0, -1).map((t) => { const a = t * 6.283, r = 1 + 0.07 * Math.sin(i * 3 + t * 17); return [x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r]; }), true, true)} fill="url(#saP)" stroke="#c3ae9f" strokeWidth="0.600" /></g>
      ))}
      <ellipse cx="121" cy="377" rx="62" ry="15" fill="#b5a398" /><ellipse cx="120" cy="374" rx="62" ry="15" fill="url(#saP)" stroke="#c3ae9f" strokeWidth="0.700" /><path d="M78 370q18-6 40-7M140 382q18-1 30-7" fill="none" stroke="#dcc8b8" strokeWidth="0.800" />
      <path d={Array.from({ length: 110 }, () => { const x = lerp(X0, X1, next()), y = 298 + next() * 118, h = 3 + (y - 290) * 0.045; return Math.abs(x - 120) < 58 + (y - 300) * 0.3 ? "" : `M${p2(x, y)}q-.600-${n2(h * 0.6)}-1.600-${n2(h)}M${p2(x + 1.2, y)}q.200-${n2(h * 0.6)} 1-${n2(h * 1.1)}`; }).join("")} stroke="#86a874" strokeWidth="0.800" fill="none" opacity="0.8" strokeLinecap="round" />
      <path d={Array.from({ length: 70 }, () => { const x = lerp(X0, X1, next()), y = 296 + next() * 120, s = 0.6 + (y - 290) / 130; return `M${p2(x, y)}q${n2(2.2 * s)}-${n2(2.1 * s)} ${n2(4.4 * s)}-.200q-${n2(1.8 * s)} ${n2(1.7 * s)}-${n2(4.4 * s)}.200Z`; }).join("")} fill="#f7cbd6" />
      {/* the branch above her, full of flowers */}
      <Limb d="M-92 116C-64 84-44 70-26 48-8 26 28 20 66 12 82 8 96 2 108-6" w={13} /><Limb d="M-28 50C-6 54 16 64 34 60 46 58 54 52 62 54" w={5} /><Limb d="M336 74C314 48 296 30 268 18 248 10 232 8 216-4" w={9} /><Limb d="M276 22C262 34 246 40 234 38" w={3.6} />
      {puff(masses, "#eab3c4", 15, 8.5, 13)}{puff(masses.map(([x, y, a, b]) => [x - 3, y - 3, a * 0.94, b * 0.9]), "#f6cbd7", 17, 6.4, 15)}{puff(masses.map(([x, y, a, b]) => [x - 7, y - 7, a * 0.7, b * 0.6]), "#fde4ea", 11, 5, 17)}
      {masses.flatMap(([x, y, rx, ry], k) => cloud(x, y + 4, rx * 1.02, ry * 1.02, 9).map(([a, b], i) => <Cherry key={`${k}-${i}`} x={a} y={b} s={lerp(0.62, 1.06, next())} turn={next() * 360} flat={lerp(0.62, 1, next())} c={["#fbd3de", "#fde2e8", "#f7c2d1"][i % 3]} />))}
      {[[36, 61, 1], [60, 52, 0.9], [18, 64, 0.8], [240, 41, 0.9], [227, 36, 0.7], [104, 0, 0.8], [92, 6, 1]].map(([x, y, s]) => <Cherry key={x} x={x} y={y} s={s} turn={x * 7} />)}
      {/* petals on their way down */}
      {Array.from({ length: 22 }, (_, i) => { const x = lerp(-70, 310, next()), y = lerp(70, 290, next()); return <path key={i} d={PETAL} transform={`translate(${n2(x)} ${n2(y)}) rotate(${n2(next() * 360)}) scale(${n2(lerp(0.45, 0.85, next()))} ${n2(lerp(0.3, 0.8, next()))})`} fill={i % 2 ? "#f9cdd9" : "#fde4ea"} stroke="#e3a1b4" strokeWidth="0.400" />; })}
      <Air id="saA" o={0.44} />
      <Under c="#7a5560" />
    </g>
  );
}

// ---------------------------------------------------------------- on a stage
/** A curtain's cloth: a drape in velvet, with quiet folds. */
function Curtain({ d, c, id }) {
  const line = dusk(c, 1);
  return (
    <g strokeLinejoin="round">
      <path d={d.outline()} fill={c} stroke={line} strokeWidth="1" />
      {[...d.parts].reverse().map(({ i }) => (
        <g key={i}>
          <path d={d.shape(i, 0, 1, 0)} fill={c} />
          {i > 0 && [1, 0.66, 0.34].map((k) => <path key={k} d={between(d.side(i, 0), d.side(i, 0.62 * k))} fill={dusk(c, 0.75)} opacity="0.34" />)}
          <path d={between(d.side(i, 0.6), d.side(i, 0.92))} fill={glow(c, 0.42)} opacity="0.5" /><path d={between(d.side(i, 0.72), d.side(i, 0.84))} fill={glow(c, 0.65)} opacity="0.5" />
          {i < d.count - 1 && <path d={pen(d.side(i, 1), 1, 0.6, 1, 0.5)} fill={line} opacity="0.65" />}
        </g>
      ))}
      <path d={d.outline()} fill={`url(#${id})`} />
    </g>
  );
}
function Stage() {
  const red = "#b8566e", gold = "#e3bf82";
  const left = drape({ rows: [[-24, -92, 58, 2], [96, -92, 40, 6], [196, -92, -12, 7], [214, -90, -22, 5], [260, -92, -6, 4], [342, -94, 4, 6]], folds: 8, seed: 6, deep: 2.4, over: 4, from: [0, 0.05], bend: 0.6 });
  const right = drape({ rows: [[-24, 182, 332, 2], [96, 200, 332, 6], [196, 252, 332, 7], [214, 262, 330, 5], [260, 246, 332, 4], [342, 236, 334, 6]], folds: 8, seed: 9, deep: 2.4, over: 4, from: [0, 0.05], bend: 0.6 });
  const swag = (x0, x1, low, seed) => {
    const next = chance(seed), at = (t, k) => { const x = lerp(x0, x1, t), s = Math.sin(Math.PI * t); return [x, -22 + 6 * k + s * low * k + s * 6]; };
    const rows = steps(7, 0.16, 1), line = (k) => steps(12).map((t) => at(t, k));
    return (
      <g key={x0} strokeLinejoin="round">
        <path d={`${through(line(0))}${through(line(1).reverse(), false)}Z`} fill={red} stroke={dusk(red, 1)} strokeWidth="1" />
        {rows.slice(0, -1).map((k, i) => <g key={i}><path d={between(line(k), line(k + 0.085))} fill={dusk(red, 0.8)} opacity="0.42" /><path d={between(line(k + 0.03), line(k + 0.05 + next() * 0.02))} fill={dusk(red, 1)} opacity="0.35" /><path d={between(line(k - 0.06), line(k - 0.02)).replace(/$/, "")} fill={glow(red, 0.5)} opacity="0.5" /></g>)}
        <path d={between(line(0.95), line(1))} fill={gold} stroke="#a97e4d" strokeWidth="0.500" />
        <path d={steps(34, 0.02, 0.98).map((t) => { const [x, y] = at(t, 1); return `M${p2(x, y)}v5.500`; }).join("")} stroke="#d1a867" strokeWidth="1.200" /><path d={steps(34, 0.02, 0.98).map((t) => { const [x, y] = at(t, 1); return `M${p2(x - 0.3, y)}v5`; }).join("")} stroke="#f3dcae" strokeWidth="0.500" />
      </g>
    );
  };
  const tie = (x, flip) => (
    <g transform={`translate(${x} 205) ${flip ? "scale(-1 1)" : ""}`} strokeLinejoin="round" strokeLinecap="round">
      <path d="M-70-10C-40-2-14 4 10 1" fill="none" stroke="#a97e4d" strokeWidth="5.600" /><path d="M-70-10C-40-2-14 4 10 1" fill="none" stroke={gold} strokeWidth="4.200" /><path d={steps(15, -66, 8).map((v) => `M${n2(v)} ${n2(-11 + (v + 70) * 0.17 - Math.max(0, v) * 0.1)}l2.600 4`).join("")} stroke="#f6e2b6" strokeWidth="0.800" />
      <path d="M4 3C6 10 5 14 5 18" fill="none" stroke="#a97e4d" strokeWidth="1.600" /><path d="M1 18C1 14 9 14 9 18L10.500 21H-.500Z" fill={gold} stroke="#a97e4d" strokeWidth="0.600" /><path d="M-.500 21H10.500L12.500 42Q5 44.500-2.500 42Z" fill={gold} stroke="#a97e4d" strokeWidth="0.600" /><path d="M1 22-.500 42M3.500 22 2.500 43M6 22 6.500 43M8.500 22 10 42" stroke="#a97e4d" strokeWidth="0.500" /><path d="M2.300 23 1 41" stroke="#fbeecb" strokeWidth="0.700" />
    </g>
  );
  return (
    <g>
      <defs>
        <Glow id="stB" cx="0.5" cy="0.46" r="0.62" stops={[[0, "#e9d9ec"], [0.45, "#c7b3d6"], [1, "#8d78ad"]]} />
        <Fade id="stC" stops={[[0, "#5f1f3c", 0.42], [0.2, "#5f1f3c", 0.05], [0.7, "#5f1f3c", 0], [1, "#5f1f3c", 0.35]]} />
        <Fade id="stF" stops={[[0, "#b98a72"], [0.3, "#d6ab8c"], [1, "#e6c3a3"]]} />
        <Glow id="stL" stops={[[0, "#fffaec", 0.95], [0.6, "#fff4dc", 0.6], [1, "#fff4dc", 0]]} />
        <Fade id="stR" stops={[[0, "#fffbea", 0.6], [0.75, "#fff7e2", 0.22], [1, "#fff7e2", 0]]} />
      </defs>
      <path d={sheet} fill="url(#stB)" />
      {/* the painted scene at the back: a moon, clouds, a castle in the distance */}
      <circle cx="172" cy="104" r="25" fill="#fdf3dc" opacity="0.85" /><circle cx="172" cy="104" r="33" fill="#fdf3dc" opacity="0.22" /><path d="M164 96a4 3.400 0 1 0 .1 0ZM180 110a5.500 4.600 0 1 0 .1 0ZM170 116a2.600 2.200 0 1 0 .1 0Z" fill="#ecdcc0" opacity="0.7" />
      <path d="M-10 336V262h6v-16l7-14 7 14v16h9v-34l9-20 9 20v20h8v-30l7-15 7 15v44h9v-14l6-12 6 12v88Z" fill="#a08abf" opacity="0.62" /><path d="M8 262v8h3v-8ZM27 250v9h3v-9ZM52 246v9h3v-9ZM29 270v9h3v-9Z" fill="#fdeec6" opacity="0.8" />
      <path d="M-30 300C0 272 40 286 66 292 104 276 150 276 176 290 210 274 250 280 270 300V340H-30Z" fill="#8f79b3" opacity="0.6" /><path d="M-30 318C20 300 70 306 110 312 160 300 220 300 270 318V342H-30Z" fill="#7d68a3" opacity="0.6" />
      <path d="M40 146c4-10 16-12 21-5 5-9 20-9 23 1 9-3 17 4 14 10H36c-5-1-3-6 4-6ZM150 158c3-8 13-9 17-3 5-8 17-7 19 1 7-2 13 3 11 8H146c-4-1-2-6 4-6Z" fill="#f4ecf6" opacity="0.7" />
      {[[62, 86, 3], [96, 60, 2.4], [136, 76, 2], [206, 66, 2.6], [120, 122, 2], [76, 116, 1.7], [198, 146, 2]].map(([x, y, r]) => <path key={x} d={`M${x} ${y - r * 1.6}Q${x + r * 0.2} ${y - r * 0.2} ${x + r * 1.6} ${y}Q${x + r * 0.2} ${y + r * 0.2} ${x} ${y + r * 1.6}Q${x - r * 0.2} ${y + r * 0.2} ${x - r * 1.6} ${y}Q${x - r * 0.2} ${y - r * 0.2} ${x} ${y - r * 1.6}Z`} fill="#fff6dc" opacity="0.9" />)}
      {/* boards, and the light on them */}
      <path d={`M${X0} 336H${X1}V${Y1}H${X0}Z`} fill="url(#stF)" /><path d={boards(336, 24, 120, 210, 760)} stroke="#a0705a" strokeWidth="0.800" opacity="0.55" fill="none" /><path d={`M${X0} 336H${X1}V342H${X0}Z`} fill="#6b3f45" opacity="0.4" />
      <path d="M8 352h14M60 346h12M204 350h16M-30 380h24M240 384h26M70 400h28M160 408h30" stroke="#a0705a" strokeWidth="0.800" opacity="0.6" />
      <path d="M92-20H132L214 374H26Z" fill="url(#stR)" /><ellipse cx="120" cy="374" rx="112" ry="26" fill="url(#stL)" />
      <Curtain d={left} c={red} id="stC" /><Curtain d={right} c={red} id="stC" />
      {tie(-20, false)}{tie(260, true)}
      {swag(-96, 26, 44, 3)}{swag(214, 336, 44, 5)}{swag(18, 124, 38, 7)}{swag(116, 222, 38, 11)}
      {/* footlights */}
      {steps(7, -66, 306).map((x) => <g key={x}><path d={`M${n2(x - 9)} 419a9 9 0 0 1 18 0Z`} fill="#e3bf82" stroke="#a97e4d" strokeWidth="0.700" /><path d={`M${n2(x - 6)} 412a7 6 0 0 1 12 0Z`} fill="#fff8e2" /></g>)}
      <Air id="stA" c="#fff6ec" o={0.34} y={214} />
      <Under c="#6b3f45" />
    </g>
  );
}

// ---------------------------------------------------------------- a balcony at night
function Night() {
  const next = chance(23), stone = "#b9b0d2";
  const star = (x, y, r, o = 0.9) => <path key={`${x}${y}`} d={`M${p2(x, y - r * 1.7)}Q${p2(x + r * 0.18, y - r * 0.18)} ${p2(x + r * 1.7, y)}Q${p2(x + r * 0.18, y + r * 0.18)} ${p2(x, y + r * 1.7)}Q${p2(x - r * 0.18, y + r * 0.18)} ${p2(x - r * 1.7, y)}Q${p2(x - r * 0.18, y - r * 0.18)} ${p2(x, y - r * 1.7)}Z`} fill="#fff6dc" opacity={o} />;
  const windows = Array.from({ length: 34 }, () => { const x = lerp(X0, X1, next()), y = lerp(226, 252, next()); return `M${p2(x, y)}h1.700v2.200h-1.700Z`; }).join("");
  const post = "M0 0L5 0 5 3 3.600 5C3.400 9 6.600 13 6.600 20 6.600 28 3 34 2.800 40L4.200 43 4.200 46 5 47 5 51 0 51";
  const vine = [[-66, 300, 17, 12], [-44, 288, 15, 10], [-24, 296, 13, 8], [-70, 326, 13, 16], [-62, 352, 12, 14], [288, 292, 16, 11], [308, 304, 13, 14], [266, 290, 12, 7], [312, 334, 10, 16]];
  return (
    <g>
      <defs>
        <Fade id="niS" stops={[[0, "#38346b"], [0.24, "#514a86"], [0.42, "#7c6ba3"], [0.55, "#b18fb6"], [0.62, "#dcb0bd"]]} />
        <Glow id="niM" stops={[[0, "#fff6da", 0.75], [0.35, "#f7e2d6", 0.3], [1, "#f7e2d6", 0]]} />
        <Glow id="niD" cx="0.36" cy="0.32" r="0.8" stops={[[0, "#fffdf0"], [0.6, "#fdeecb"], [1, "#ecd2b4"]]} />
        <Fade id="niB" x2={1} y2={0} stops={[[0, glow(stone, 0.5)], [0.4, stone], [1, dusk(stone, 0.5)]]} />
        <Fade id="niR" stops={[[0, "#dcd5ea"], [0.5, "#c3bad9"], [1, "#a197c0"]]} />
        <Fade id="niF" stops={[[0, "#8d83b0"], [0.35, "#a79ec4"], [1, "#b9b0d1"]]} />
        <Glow id="niL" stops={[[0, "#ffe9b8", 0.9], [0.3, "#ffdca0", 0.4], [1, "#ffdca0", 0]]} />
      </defs>
      <path d={sheet} fill="url(#niS)" />
      <path d="M-80 120C-20 60 60 70 140 20 200-16 260-10 320-30V30C250 40 210 60 150 100 80 146 0 120-80 180Z" fill="#a797cf" opacity="0.2" /><path d="M-80 140C-10 88 70 92 150 44 210 8 270 8 320-10V14C250 24 210 44 150 78 80 118 0 106-80 162Z" fill="#cdb9de" opacity="0.18" />
      <path d={Array.from({ length: 130 }, () => { const x = lerp(X0, X1, next()), y = -16 + next() ** 1.5 * 220, r = lerp(0.35, 0.95, next() ** 2); return `M${p2(x - r, y)}a${n2(r)} ${n2(r)} 0 1 0 ${n2(2 * r)} 0a${n2(r)} ${n2(r)} 0 1 0-${n2(2 * r)} 0`; }).join("")} fill="#fff8e6" opacity="0.85" />
      {[[-52, 44, 4.4], [16, 24, 3], [58, 92, 2.6], [104, 16, 3.6], [-26, 130, 2.8], [182, 40, 2.6], [288, 116, 3.6], [250, 158, 2.4], [30, 164, 2.4], [300, 24, 3]].map(([x, y, r]) => star(x, y, r))}
      <path d="M-34 18 2 40" stroke="#fff6dc" strokeWidth="0.900" opacity="0.7" strokeLinecap="round" /><path d="M-10 32.500 2 40" stroke="#fffbe8" strokeWidth="1.700" strokeLinecap="round" />
      {/* the moon */}
      <circle cx="226" cy="76" r="74" fill="url(#niM)" /><circle cx="226" cy="76" r="27" fill="url(#niD)" /><path d="M216 66a6 5 0 1 0 .1 0ZM236 80a7.500 6 0 1 0 .1 0ZM222 90a4 3.200 0 1 0 .1 0ZM238 62a3 2.500 0 1 0 .1 0Z" fill="#e6cdae" opacity="0.5" />
      <path d="M166 104c5-9 18-10 23-3 7-9 23-7 25 3 10-3 19 3 17 10H160c-6-1-3-9 6-10ZM-72 78c5-8 16-9 21-3 7-8 21-6 23 3 9-2 17 3 15 9h-62c-5-1-3-8 3-9Z" fill="#d9c5df" opacity="0.5" />
      {/* the town and the hills */}
      <path d="M-80 224C-40 204-6 214 34 208 76 200 118 214 160 206 210 196 262 212 320 202V280H-80Z" fill="#8a76a9" opacity="0.8" />
      <path d="M-80 252V236h12v-8h9v8h10v-14l6-8 6 8v14h12v-6h13v6h12V222h10v14h8l7-9 7 9h10v-10h14v10h20v-6l5-7 5 7v6h14v-16h10v16h12l8-10 8 10h12v-8h12v8h16V214l6-10 6 10v22h12v-7h11v7h12v-12h9v12h20l8-9 8 9h14V280H-80Z" fill="#665a90" opacity="0.9" /><path d={windows} fill="#ffdf9c" opacity="0.9" />
      <path d="M-80 262C-30 246 20 256 80 250 140 244 220 256 320 246V320H-80Z" fill="#564c80" />
      {/* the floor */}
      <path d={`M${X0} 336H${X1}V${Y1}H${X0}Z`} fill="url(#niF)" /><path d={boards(336, 14, 120, 200, 900)} stroke="#7d73a3" strokeWidth="0.900" opacity="0.7" fill="none" /><path d={`M${X0} 346H${X1}M${X0} 360H${X1}M${X0} 380H${X1}M${X0} 406H${X1}`} stroke="#7d73a3" strokeWidth="0.900" opacity="0.7" />
      <path d="M150 336 236 336 330 420 190 420Z" fill="#fff2d6" opacity="0.16" />
      {/* the balustrade */}
      <path d={`M${X0} 330H${X1}V340H${X0}Z`} fill="url(#niR)" stroke="#6d6195" strokeWidth="0.800" /><path d={`M${X0} 340H${X1}V345H${X0}Z`} fill="#544a7d" opacity="0.4" />
      {steps(18, -70, 310).filter((x) => Math.abs(x - 120) > 0 || true).map((x) => <g key={n2(x)} transform={`translate(${n2(x)} 279)`}><path d={turned(0, post)} fill="url(#niB)" stroke="#6d6195" strokeWidth="0.700" /><path d="M-4.200 14C-4.800 20-4.200 25-2.400 31" fill="none" stroke="#f1ecf9" strokeWidth="0.900" opacity="0.7" /></g>)}
      <path d={`M${X0} 262H${X1}V267H${X0}ZM${X0} 267H${X1}V276H${X0}ZM${X0} 276H${X1}V280H${X0}Z`} fill="url(#niR)" stroke="#6d6195" strokeWidth="0.800" /><path d={`M${X0} 263H${X1}`} stroke="#f6f2fb" strokeWidth="1.100" opacity="0.9" />
      {/* roses that climb over it, and a lantern */}
      <Bush blobs={vine} c="#66886f" n={15} size={5.6} seed={31} />
      <Roses id="rv" at={vine.map(([x, y], i) => [x + (i % 3) * 5 - 5, y - 3 + (i % 2) * 6, [7, 5.6, 6.4][i % 3], ["#e9b3c6", "#f3dbe2", "#d592b2"][i % 3], i * 63])} />
      <circle cx="37" cy="243" r="42" fill="url(#niL)" />
      <g stroke="#544a7d" strokeWidth="0.900" strokeLinejoin="round"><path d="M29 230H45L43 258H31Z" fill="#ffe9b4" /><path d="M35 256C33 250 37 247 37 242 40 247 41 252 39 256Z" fill="#fff9e4" stroke="#f0b65e" /><path d="M37 230V258M29 230 31 258M45 230 43 258" fill="none" /><path d="M27 230 32 223H42L47 230ZM29 258H45V262H29Z" fill="#7a6ea3" /><path d="M34 223a3 4 0 0 1 6 0" fill="none" strokeWidth="1.300" /></g>
      <Air id="niA" c="#efe3f3" o={0.36} />
      <Under c="#453b6b" />
    </g>
  );
}

// ---------------------------------------------------------------- the cake shop
function Cafe() {
  const wood = "#c9a184", cream = "#fdf5ec";
  const lamp = (x, y, k) => (
    <g key={x} strokeLinejoin="round">
      <path d={`M${x} ${Y0}V${y - 20}`} stroke="#a07c66" strokeWidth="1.100" /><ellipse cx={x} cy={y + 22} rx="54" ry="46" fill="url(#caL)" />
      <path d={`M${x - 3} ${y - 21}h6l1 6h-8Z`} fill="#d8b283" stroke="#a07c66" strokeWidth="0.700" />
      <path d={`M${x - 4} ${y - 15}C${x - 7} ${y - 11} ${x - 19} ${y - 7} ${x - 21} ${y + 4}H${x + 21}C${x + 19} ${y - 7} ${x + 7} ${y - 11} ${x + 4} ${y - 15}Z`} fill={k} stroke={threadOf(k)} strokeWidth="0.800" /><path d={`M${x - 6} ${y - 12}C${x - 9} ${y - 8} ${x - 15} ${y - 5} ${x - 16.5} ${y + 2.5}`} fill="none" stroke="#fff" strokeWidth="1.700" opacity="0.6" strokeLinecap="round" />
      <ellipse cx={x} cy={y + 4} rx="21" ry="3.400" fill="#fff3d6" stroke={threadOf(k)} strokeWidth="0.700" /><ellipse cx={x} cy={y + 5.5} rx="7" ry="5" fill="#fffbec" />
    </g>
  );
  const cup = (x, y, c, k = 1) => <g key={`${x}${y}`} transform={`translate(${x} ${y}) scale(${k})`} stroke="#c7a596" strokeWidth="0.700" strokeLinejoin="round"><path d="M-5.500-8H5.500C5.500-3 3.500 0 1.500 0H-1.500C-3.500 0-5.500-3-5.500-8Z" fill={c} /><path d="M5.400-6.500C9.500-7 9.500-2 4-2.400" fill="none" strokeWidth="1" /><path d="M-3.700-6.500C-3.600-4-2.800-2.200-1.900-1.400" fill="none" stroke="#fff" strokeWidth="0.900" /></g>;
  const cake = (x, y, c, top) => (
    <g key={x} strokeLinejoin="round">
      <path d={`M${x - 8} ${y - 9}V${y}q8 3 16 0V${y - 9}Z`} fill="#f7e0c4" stroke="#b98a72" strokeWidth="0.600" /><path d={`M${x - 8} ${y - 5.4}q8 3 16 0v1.900q-8 3-16 0Z`} fill={c} /><path d={`M${x - 8.4} ${y - 9.6}q8.400-4.400 16.800 0v2.200q-1.500 2.200-3 .600-1.400 3-3.200 1-1.700 2.400-3.400.300-1.800 1.900-3.500-.400-2 1.500-3.700-1.500Z`} fill={c} stroke={threadOf(c)} strokeWidth="0.500" /><circle cx={x} cy={y - 13} r="2.300" fill={top} stroke={threadOf(top)} strokeWidth="0.500" /><circle cx={x - 0.7} cy={y - 13.7} r="0.700" fill="#fff" opacity="0.8" />
    </g>
  );
  return (
    <g>
      <defs>
        <Fade id="caW" stops={[[0, "#f1ddd3"], [0.5, "#f8e9df"], [1, "#f5e3d8"]]} />
        <Fade id="caG" stops={[[0, "#d3e6ee"], [0.6, "#eef3ea"], [1, "#dbe6cb"]]} />
        <Glow id="caL" stops={[[0, "#fff1cc", 0.75], [0.5, "#fff1cc", 0.25], [1, "#fff1cc", 0]]} />
        <Fade id="caC" stops={[[0, "#e9cbb0"], [1, "#d3ab8d"]]} />
        <Fade id="caT" stops={[[0, "#fffaf2"], [0.5, "#f3e4d5"], [1, "#e4cbb8"]]} />
        <Fade id="caF" stops={[[0, "#d9beab"], [1, "#efdccb"]]} />
        <Fade id="caX" x2={1} y2={1} stops={[[0, "#ffffff", 0.5], [0.4, "#ffffff", 0.1], [0.6, "#ffffff", 0.35], [1, "#ffffff", 0.05]]} />
      </defs>
      <path d={sheet} fill="url(#caW)" />
      {/* tiles behind the counter */}
      <path d={steps(13, 0, 13).flatMap((r) => steps(25, 0, 25).map((k) => `M${n2(X0 - 8 + k * 17 + (r % 2) * 8.5)} ${n2(150 + r * 7.6)}h15.600v6.200h-15.600Z`)).join("")} fill="#fffaf5" stroke="#e8d2c5" strokeWidth="0.500" />
      {/* the window */}
      <g strokeLinejoin="round">
        <path d="M194 178V72C194 40 214 24 244 24S294 40 294 72V178Z" fill="#c9a184" stroke="#9d7760" strokeWidth="0.900" /><path d="M200 172V74C200 46 218 30 244 30S288 46 288 74V172Z" fill="url(#caG)" stroke="#9d7760" strokeWidth="0.700" />
        <path d="M200 172V128C212 118 220 122 226 128 236 112 252 114 258 126 268 116 280 118 288 130V172Z" fill="#bcd0a5" opacity="0.85" /><path d="M200 172V146C214 138 226 140 236 148 250 138 272 140 288 150V172Z" fill="#a8c293" opacity="0.8" />
        <path d="M242 30h4V172h-4ZM200 78H288v4H200ZM200 126H288v4H200Z" fill="#e0bfa3" stroke="#9d7760" strokeWidth="0.500" /><path d="M206 166 240 40 252 42 216 170Z" fill="#fff" opacity="0.3" />
        <path d="M188 172H300V179H188Z" fill="#e6c8ae" stroke="#9d7760" strokeWidth="0.700" /><path d="M189 173.500H299" stroke="#fff5ea" strokeWidth="1" />
        <path d="M262 172l-1.600-11h13l-1.600 11Z" fill="#e9a99c" stroke="#ad6a60" strokeWidth="0.600" /><Bush blobs={[[266.5, 154, 9, 8]]} c="#94b782" n={22} size={5} seed={3} />
        {/* half a curtain of lace */}
        <path d="M197 76H291V104C284 110 279 104 273 109 267 104 261 110 255 105 249 110 243 104 237 109 231 104 225 110 219 105 213 110 205 104 197 108Z" fill="#fffaf4" stroke="#dcc2b4" strokeWidth="0.600" opacity="0.9" /><path d="M206 78l-1 26M218 78v25M230 78l1 26M249 78v25M262 78v27M276 78l1 27" stroke="#e8d3c6" strokeWidth="1.200" />
      </g>
      {/* the board with today's cakes */}
      <g strokeLinejoin="round"><path d="M-70 44H-4V126H-70Z" fill={wood} stroke="#9d7760" strokeWidth="0.900" /><path d="M-65 49H-9V121H-65Z" fill="#6f6a72" /><path d="M-63 118 -20 51-12 51-50 119Z" fill="#fff" opacity="0.07" /><path d="M-56 62c4-6 8 4 12-2s6 3 9-1M-56 76h24M-56 86h28M-56 96h20M-56 106h26M-22 76h5M-21 86h4M-22 96h5M-21 106h4" stroke="#f6ebe2" strokeWidth="1.300" strokeLinecap="round" fill="none" opacity="0.9" /><path d="M-22 66c-3-2.200-4-3.700-2.700-5 1-.900 2.200-.400 2.700.700.500-1.100 1.700-1.600 2.700-.700 1.300 1.300.300 2.800-2.700 5Z" fill="#f2b3bd" /></g>
      {/* shelves */}
      {[[156, -62, 26], [196, -62, 26]].map(([y, a, b]) => <g key={y}><path d={`M${a} ${y}H${b}V${y + 5}H${a}Z`} fill="#dbb798" stroke="#9d7760" strokeWidth="0.700" /><path d={`M${a + 1} ${y + 1}H${b - 1}`} stroke="#fbe6d2" strokeWidth="0.900" /><path d={`M${a + 8} ${y + 5}v7q0-6 6-7ZM${b - 8} ${y + 5}v7q0-6-6-7Z`} fill="#c69e80" stroke="#9d7760" strokeWidth="0.500" /><path d={`M${a} ${y + 5}H${b}v3H${a}Z`} fill="#8a6452" opacity="0.16" /></g>)}
      {[["#fffaf4", -50], ["#f3c3c8", -32], ["#fffaf4", -14], ["#cbd9c0", 6]].map(([c, x]) => cup(x, 156, c, 1.05))}{[["#cbd9c0", -52], ["#fffaf4", -34]].map(([c, x]) => cup(x, 196, c, 1.05))}
      <g stroke="#b98a72" strokeWidth="0.700" strokeLinejoin="round"><path d="M-18 196v-17q0-3 3-3h8q3 0 3 3v17ZM4 196v-13q0-3 3-3h8q3 0 3 3v13Z" fill="#fff" fillOpacity="0.75" /><path d="M-17.500 195.500v-10h13v10ZM4.500 195.500v-7h13v7Z" fill="#c08c69" stroke="none" opacity="0.8" /><path d="M-17 176v-4h12v4ZM5 180v-4h12v4Z" fill="#dbb798" /></g>
      {/* the counter */}
      <path d={`M${X0} 250H${X1}V330H${X0}Z`} fill="url(#caC)" />
      {steps(8, -76, 300).map((x) => <g key={x} fill="none" strokeLinejoin="round"><path d={`M${n2(x)} 264h40v56h-40Z`} fill="#e9cdb4" stroke="#b58c72" strokeWidth="0.800" /><path d={`M${n2(x + 1)} 319V265h38`} stroke="#b58c72" strokeWidth="0.900" opacity="0.5" /><path d={`M${n2(x + 1)} 321.200h40.200V265`} stroke="#fff0e0" strokeWidth="0.900" opacity="0.8" /></g>)}
      <path d={`M${X0} 326H${X1}V334H${X0}Z`} fill="#c39a7f" stroke="#a07c66" strokeWidth="0.600" /><path d={`M${X0} 252H${X1}V258H${X0}Z`} fill="#8a6452" opacity="0.26" />
      <path d={`M${X0} 240H${X1}V252H${X0}Z`} fill="url(#caT)" stroke="#b99a88" strokeWidth="0.800" /><path d={`M${X0} 241.200H${X1}`} stroke="#ffffff" strokeWidth="1.200" />
      {/* the glass case with cakes, the stand, the machine */}
      <g strokeLinejoin="round"><path d="M194 240V196Q194 190 200 190H290Q296 190 296 196V240Z" fill="#fdf6ee" fillOpacity="0.72" stroke="#b99a88" strokeWidth="0.900" /><path d="M196 217H294" stroke="#cdb4a4" strokeWidth="1.600" />{cake(210, 215.5, "#f6c4cc", "#d64f6b")}{cake(234, 215.5, "#fffaf2", "#d64f6b")}{cake(258, 215.5, "#a9765c", "#fff3e0")}{cake(282, 215.5, "#dfe6bf", "#fffaf2")}{cake(222, 239, "#a9765c", "#d64f6b")}{cake(246, 239, "#fffaf2", "#8f9fd0")}{cake(270, 239, "#f6c4cc", "#fffaf2")}<path d="M194 240V196Q194 190 200 190H290Q296 190 296 196V240Z" fill="url(#caX)" /><path d="M192 188H298V193H192Z" fill="#dcb98a" stroke="#a97e55" strokeWidth="0.700" /></g>
      <g strokeLinejoin="round" stroke="#b99a88" strokeWidth="0.800">
        <path d="M-42 240Q-34 236-32 226H-26Q-24 236-16 240Z" fill={cream} /><path d="M-60 224Q-29 231 2 224L-2 228.500Q-29 234-56 228.500Z" fill={cream} />
        <path d="M-50 223V208Q-29 202-8 208V223Q-29 229-50 223Z" fill="#f7e0c4" /><path d="M-50.500 217Q-29 223.500-7.500 217V214Q-29 220-50.500 214Z" fill="#f2b9c2" strokeWidth="0.400" /><path d="M-51 209Q-29 201-7 209V212.500Q-10 217-13 213.600-16 219-20 215-24 219.500-28 215.600-32 219.500-36 215-40 218.500-43 214-48 217-51 212.500Z" fill="#fffaf4" /><g>{[-43, -36, -29, -22, -15].map((x, i) => <g key={x}><path d={`M${x} ${204 - (i % 2)}c-3-2-3-6 0-6s3 4 0 6Z`} fill="#d95f78" stroke="#a03352" strokeWidth="0.500" /><path d={`M${x - 1.4} ${198.4 - (i % 2)}l1.400 1.200 1.400-1.200`} stroke="#7d9c66" strokeWidth="0.900" fill="none" /></g>)}</g>
        <path d="M-57 224C-59 196-46 184-29 184S1 196-1 224" fill="#ffffff" fillOpacity="0.3" stroke="#cbb3aa" /><path d="M-50 214C-50 200-45 193-39 190" fill="none" stroke="#fff" strokeWidth="1.800" opacity="0.9" strokeLinecap="round" /><circle cx="-29" cy="181.500" r="2.600" fill="#e3c08f" />
      </g>
      {/* the floor */}
      <path d={`M${X0} 334H${X1}V${Y1}H${X0}Z`} fill="url(#caF)" /><path d={(() => { const rows = [334, 341, 351, 365, 385, 414, 452], cx = 120, cy = 270, at = (u, y) => cx + u * ((y - cy) / (Y1 - cy)); let d = ""; rows.slice(0, -1).forEach((y, r) => { for (let k = -14; k < 14; k++) if ((k + r) % 2 === 0) d += `M${p2(at(k * 46, y), y)}L${p2(at((k + 1) * 46, y), y)}L${p2(at((k + 1) * 46, rows[r + 1]), rows[r + 1])}L${p2(at(k * 46, rows[r + 1]), rows[r + 1])}Z`; }); return d; })()} fill="#c99e90" opacity="0.38" /><path d={`M${X0} 334H${X1}V340H${X0}Z`} fill="#8a6452" opacity="0.26" />
      {lamp(-34, 20, "#e6a5a0")}{lamp(60, 6, "#e6a5a0")}{lamp(168, 14, "#e6a5a0")}
      <Air id="caA" o={0.46} />
      <Under c="#7a5044" />
    </g>
  );
}

export const SCENES = { room: Room, garden: Garden, sakura: Sakura, stage: Stage, night: Night, cafe: Cafe };
/** A soft scene behind the doll (doll space, wider than the doll). */
export function Backdrop({ id }) {
  const Place = SCENES[id] ?? Room;
  return <Place />;
}
