// What stands about in the flower shop, drawn like the flowers (painted once, _solo/paint.jsx): the zinc bucket in two halves, so the
// stems go in between, the wooden tub, the shelf with its things, a glass vase. `wood`: its tone (lighter by day than at night).
import { inkOf, light, mix, shade } from "./colour.js";
import { say, seeded } from "./petals.jsx";

export const WOOD = { light: "#d8a670", dark: "#8d6549" };
/** The line round something wooden: its own brown, never red. */
const barkOf = (wood) => mix(wood, "#4a2a18", 0.62);

// ---------------------------------------------------------------- the zinc bucket (96 wide, its mouth at y 10)
const ZINC = "#b9c6d6", zink = "#71829b";
const zinc = (id) => (
  <linearGradient id={id} x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stopColor="#93a4ba" /><stop offset="0.1" stopColor="#c5d1de" /><stop offset="0.24" stopColor="#f5f9fc" /><stop offset="0.4" stopColor="#d3dde8" /><stop offset="0.68" stopColor="#adbccd" /><stop offset="0.9" stopColor="#8a9cb4" /><stop offset="1" stopColor="#a5b4c7" />
  </linearGradient>
);
export const BUCKET_BOX = [0, 0, 96, 66];
export const BucketBack = () => (
  <g>
    <defs><linearGradient id="zin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7687a0" /><stop offset="1" stopColor="#4f5f78" /></linearGradient></defs>
    <ellipse cx="48" cy="10" rx="40" ry="7.600" fill="url(#zin)" stroke={zink} strokeWidth="1" />
    <path d="M9 9C12 4.500 28 2.800 48 2.800S84 4.500 87 9" fill="none" stroke="#e3ebf3" strokeWidth="1.900" strokeLinecap="round" />
    <path d="M9 9C12 4.500 28 2.800 48 2.800S84 4.500 87 9" transform="translate(0 -1.200)" fill="none" stroke={zink} strokeWidth="0.6" strokeLinecap="round" />
  </g>
);
export function BucketFront() {
  const next = seeded(8), wall = "M8 10C10 15.500 27 18 48 18S86 15.500 88 10L79.500 58C78 61.500 64 63 48 63S18 61.500 16.500 58Z";
  const bead = (y, w, bow) => `M${48 - w} ${y}Q48 ${y + bow} ${48 + w} ${y}`;
  // (the crystals one sees in zinc)
  const flakes = Array.from({ length: 26 }, () => { const x = 16 + next() * 64, y = 20 + next() * 38, r = 2 + next() * 4.5, a = next() * 6; return [next(), `M${[0, 1, 2, 3].map((i) => `${say(x + Math.cos(a + i * 1.6) * r * (0.6 + next() * 0.6))} ${say(y + Math.sin(a + i * 1.6) * r * (0.6 + next() * 0.6))}`).join("L")}Z`]; });
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <defs>{zinc("zi")}<clipPath id="zc"><path d={wall} /></clipPath><linearGradient id="zd" x1="0" y1="0" x2="0" y2="1"><stop offset="0.55" stopColor="#5d6f8b" stopOpacity="0" /><stop offset="1" stopColor="#5d6f8b" stopOpacity="0.42" /></linearGradient></defs>
      <ellipse cx="49" cy="62.500" rx="34" ry="3" fill="#7a4f31" opacity="0.2" />
      <path d={wall} fill="url(#zi)" />
      <g clipPath="url(#zc)">
        {flakes.map(([q, d], i) => <path key={i} d={d} fill={q > 0.5 ? "#fff" : "#6f829c"} opacity={q > 0.5 ? 0.17 : 0.1} />)}
        {[[27, 37.500, 7.500], [50, 33.500, 6.500]].map(([y, w, bow]) => <g key={y} fill="none"><path d={bead(y + 1.500, w, bow)} stroke="#5f718c" strokeOpacity="0.42" strokeWidth="1.300" /><path d={bead(y, w, bow)} stroke="#c9d5e1" strokeWidth="1.900" /><path d={bead(y - 0.500, w - 5, bow)} stroke="#fff" strokeOpacity="0.85" strokeWidth="0.7" /></g>)}
        <path d="M8 13C12 18.500 28 21 48 21S84 18.500 88 13V8H8Z" fill="#4f617d" opacity="0.28" />
        <path d={wall} fill="url(#zd)" />
      </g>
      <path d={wall} fill="none" stroke={zink} strokeWidth="0.950" />
      {/* the rolled rim, and an ear with its ring at each side */}
      <path d="M8 9.500C10 15 27 17.500 48 17.500S86 15 88 9.500" fill="none" stroke={zink} strokeWidth="4.200" /><path d="M8 9.500C10 15 27 17.500 48 17.500S86 15 88 9.500" fill="none" stroke={ZINC} strokeWidth="2.800" /><path d="M10 10.300C14 14.500 29 16.500 46 16.600" fill="none" stroke="#fff" strokeOpacity="0.95" strokeWidth="1" />
      {[[11.500, 1], [84.500, -1]].map(([x, s]) => <g key={x}><path d={`M${x - 3.200} 15.500q${3.200} -2.600 6.400 0v5.500q-3.200 2.800-6.400 0Z`} fill={s > 0 ? "#d9e3ec" : "#a3b2c5"} stroke={zink} strokeWidth="0.7" /><circle cx={x} cy="18.200" r="1.050" fill={zink} /><path d={`M${x} 20.500a3.400 3.400 0 1 0 0.1 0`} fill="none" stroke={zink} strokeWidth="1.700" /><path d={`M${x} 20.500a3.400 3.400 0 1 0 0.1 0`} fill="none" stroke="#dce5ee" strokeWidth="0.8" /></g>)}
    </g>
  );
}

// ---------------------------------------------------------------- wood
/** Lines of grain in a board from x0 to x1 at y (as high as `h`), each a little different. */
const grain = (next, x0, x1, y, h, n) => Array.from({ length: n }, () => { const a = x0 + next() * (x1 - x0) * 0.8, l = Math.min(16 + next() * 50, (x1 - a) * 0.9), v = y + next() * h, b = (next() - 0.5) * 1.6; return `M${say(a)} ${say(v)}q${say(l * 0.5)} ${say(b)} ${say(l)} ${say(b * 0.3)}`; }).join("");

/** The tub the paper stands in, over its lower end, in bouquet units. */
export const TUB_BOX = [78, 352, 144, 50];
export function TubArt({ wood = WOOD.light }) {
  const next = seeded(14), ink = barkOf(wood), n = 8, top = (i) => 91 + (118 * i) / n, low = (i) => 99 + (102 * i) / n;
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <linearGradient id="tbs" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#3b1f16" stopOpacity="0.3" /><stop offset="0.2" stopColor="#fff" stopOpacity="0.2" /><stop offset="0.5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#3b1f16" stopOpacity="0.36" /></linearGradient>
        <linearGradient id="tbh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#93663a" /><stop offset="0.22" stopColor="#f7dca0" /><stop offset="0.5" stopColor="#c79a56" /><stop offset="1" stopColor="#80552f" /></linearGradient>
      </defs>
      <ellipse cx="151" cy="399.500" rx="56" ry="2.600" fill="#3b1f16" opacity="0.24" />
      {Array.from({ length: n }, (_, i) => { const tone = mix(wood, i % 3 === 1 ? light(wood, 0.3) : shade(wood, 0.3), 0.16 + next() * 0.4); return <g key={i}><path d={`M${top(i)} 366L${low(i)} 399.500H${low(i + 1)}L${top(i + 1)} 366Z`} fill={tone} stroke={ink} strokeOpacity="0.7" strokeWidth="0.55" /><path d={Array.from({ length: 4 }, () => { const x = top(i) + 2.500 + next() * (118 / n - 5), y = 371 + next() * 14; return `M${say(x)} ${say(y)}q${say((next() - 0.5) * 2)} 6 ${say((150 - x) * 0.05)} ${say(8 + next() * 8)}`; }).join("")} fill="none" stroke={mix(wood, "#6b3f22", 0.55)} strokeOpacity="0.42" strokeWidth="0.45" /></g>; })}
      <path d="M91 366L99 399.500H201L209 366Z" fill="url(#tbs)" />
      <path d="M95.200 383.500Q150 389.500 204.800 383.500L203.400 389.600Q150 395.600 96.600 389.600Z" fill="url(#tbh)" stroke={inkOf("#b8894a")} strokeWidth="0.6" /><path d="M97 384.900Q150 390.700 203 384.900" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="0.7" />
      {[108, 192].map((x) => <circle key={x} cx={x} cy="388.200" r="1.150" fill="#f3d69a" stroke={inkOf("#b8894a")} strokeWidth="0.45" />)}
      <path d="M90 370.500H210L209 374H91Z" fill="#3b1f16" opacity="0.22" />
      <rect x="85" y="360.500" width="130" height="10" rx="3" fill={wood} stroke={ink} strokeWidth="0.700" />
      <path d={grain(next, 88, 211, 363, 5.500, 12)} fill="none" stroke={mix(wood, "#6b3f22", 0.55)} strokeOpacity="0.45" strokeWidth="0.45" /><path d="M88 362.200H211" stroke={light(wood, 0.7)} strokeWidth="1.100" />
      <path d="M92.200 371L99 399.500M207.800 371L201 399.500" stroke={ink} strokeWidth="0.750" />
    </g>
  );
}

// ---------------------------------------------------------------- glass
/** A small round vase, its foot at (x, y), half full. */
export function Glass({ x, y, k = 1 }) {
  const body = "M-9.500-39C-9-32-17-28-17-15.500C-17-5-10.500 0 0 0S17-5 17-15.500C17-28 9-32 9.500-39Z", line = "#7796ab";
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`} strokeLinejoin="round" strokeLinecap="round">
      <defs><linearGradient id="gla" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#bcdbe8" stopOpacity="0.7" /><stop offset="0.3" stopColor="#f6fcff" stopOpacity="0.55" /><stop offset="0.7" stopColor="#d9edf5" stopOpacity="0.45" /><stop offset="1" stopColor="#9cc3d6" stopOpacity="0.75" /></linearGradient><linearGradient id="wat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a9d8ea" stopOpacity="0.62" /><stop offset="1" stopColor="#74b3cf" stopOpacity="0.72" /></linearGradient></defs>
      <ellipse cx="1.500" cy="0.200" rx="14" ry="1.800" fill="#5c7687" opacity="0.26" />
      <path d={body} fill="url(#gla)" />
      <path d="M-16.700-18C-17.300-6-11-0.900 0-0.900S17.300-6 16.700-18Q0-13.500-16.700-18Z" fill="url(#wat)" /><ellipse cy="-18" rx="16.700" ry="2.700" fill="#d8f0f8" opacity="0.9" stroke="#8fbdd0" strokeWidth="0.45" />
      <path d="M-8-2.300Q0 0 8-2.300" fill="none" stroke="#fff" strokeOpacity="0.75" strokeWidth="1.100" />
      <path d={body} fill="none" stroke={line} strokeWidth="0.950" /><ellipse cy="-39" rx="9.500" ry="2" fill="#eef8fc" fillOpacity="0.7" stroke={line} strokeWidth="0.850" />
      <path d="M-13.500-10C-14.600-18-12.500-24-8.500-28" fill="none" stroke="#fff" strokeOpacity="0.95" strokeWidth="1.900" /><path d="M13.300-9C14-13 13.500-17.500 12-21" fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="0.9" /><path d="M-7.500-36.500C-7.500-33.500-8.500-31.500-10-29.800" fill="none" stroke="#fff" strokeOpacity="0.8" strokeWidth="0.9" />
      <circle cx="4" cy="-10" r="0.9" fill="none" stroke="#fff" strokeOpacity="0.8" strokeWidth="0.4" /><circle cx="6.500" cy="-13.500" r="0.6" fill="#fff" opacity="0.7" />
    </g>
  );
}

// ---------------------------------------------------------------- the shelf on the wall
export const SHELF_BOX = [-6, 24, 392, 116];
export function ShelfArt({ empty = true, wood = WOOD.light }) {
  const next = seeded(21), ink = barkOf(wood), iron = "#6d5a63", red = "#dd3f60", pink = "#f0b0c1", rose = inkOf(pink);
  const can = "M322 61.500C320 71 318 81 317.600 88Q336 93.500 354.400 88C354 81 352 71 350 61.500Z";
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <linearGradient id="shr" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={shade(red, 0.7)} /><stop offset="0.28" stopColor={light(red, 0.42)} /><stop offset="0.5" stopColor={red} /><stop offset="1" stopColor={shade(red, 0.75)} /></linearGradient>
        <linearGradient id="shc" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={shade(pink, 0.4)} /><stop offset="0.24" stopColor={light(pink, 0.65)} /><stop offset="0.5" stopColor={pink} /><stop offset="1" stopColor={shade(pink, 0.62)} /></linearGradient>
        <linearGradient id="shw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={light(wood, 0.22)} /><stop offset="0.45" stopColor={wood} /><stop offset="1" stopColor={shade(wood, 0.5)} /></linearGradient>
      </defs>
      <path d="M12 104H372L366 110H20Z" fill="#40584c" opacity="0.13" />
      {/* two iron brackets, each ending in a curl */}
      {[52, 328].map((x, i) => { const s = i ? -1 : 1, d = `M${x} 101V121C${x} 128 ${x + s * 8} 129 ${x + s * 9} 123C${x + s * 9.500} 119 ${x + s * 4.500} 118.500 ${x + s * 4.800} 122M${x} 114C${x + s * 9} 113 ${x + s * 15} 108 ${x + s * 17} 102`; return <g key={x} fill="none"><path d={d} transform="translate(1.500 2)" stroke="#40584c" strokeOpacity="0.16" strokeWidth="3" /><path d={d} stroke={inkOf(iron)} strokeWidth="3.400" /><path d={d} stroke={iron} strokeWidth="2.200" /><path d={d} transform="translate(-0.500 -0.300)" stroke="#c7b3bb" strokeOpacity="0.8" strokeWidth="0.6" /></g>; })}
      {/* a spool of satin ribbon */}
      <g>
        <ellipse cx="39" cy="91" rx="19" ry="1.800" fill={ink} opacity="0.3" />
        <path d="M24.500 64H49.500V86H24.500Z" fill="url(#shr)" stroke={inkOf(red)} strokeWidth="0.8" />
        <path d="M24.500 67.500Q37 70.500 49.500 67.500M24.500 71.500Q37 74.500 49.500 71.500M24.500 75.500Q37 78.500 49.500 75.500M24.500 79.500Q37 82.500 49.500 79.500M24.500 83Q37 86 49.500 83" fill="none" stroke={inkOf(red)} strokeOpacity="0.42" strokeWidth="0.6" /><path d="M30 68.800V85M32.500 69V85.500" stroke="#fff" strokeOpacity="0.32" strokeWidth="1" />
        {[[58.500, 5.500], [85, 5.800]].map(([y, h]) => <g key={y}><rect x="19.500" y={y} width="35" height={h} rx="2.200" fill="url(#shw)" stroke={ink} strokeWidth="0.850" /><path d={`M22 ${y + 1.300}H52`} stroke={light(wood, 0.7)} strokeWidth="0.8" /><path d={grain(next, 22, 52, y + 2.500, 2, 4)} fill="none" stroke={mix(wood, "#6b3f22", 0.6)} strokeOpacity="0.45" strokeWidth="0.4" /></g>)}
        <path d="M49.500 79C57 80 59.500 86 59 94C58.500 104 63 111 58.500 121C57.500 124 60.500 127 58 131L62.500 129.500L64 133C67 128 63 124 64.500 120C68.500 110 63.500 103 64 93C64.500 82 59 75.500 49.500 74.500Z" fill="url(#shr)" stroke={inkOf(red)} strokeWidth="0.8" /><path d="M56 81.500C59.500 86 60 92 60.500 97C61 106 65 112 61.500 121" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="0.9" />
      </g>
      {/* an enamel watering can */}
      <g>
        <ellipse cx="337" cy="91" rx="22" ry="1.900" fill={ink} opacity="0.3" />
        {["M352 66C364 63.500 368.500 74 364 81C361.500 85 357 86 353.500 85.500", "M323 62C323 46 349 46 349 62"].map((d) => <g key={d} fill="none"><path d={d} stroke={rose} strokeWidth="3.900" /><path d={d} stroke={pink} strokeWidth="2.600" /><path d={d} transform="translate(-0.500 -0.500)" stroke="#fff" strokeOpacity="0.7" strokeWidth="0.7" /></g>)}
        <path d="M320.500 83C311 76 304 65 299.500 55.500L303.500 53.500C309 62 314.500 69 321.500 73Z" fill="url(#shc)" stroke={rose} strokeWidth="0.850" />
        <path d="M294.500 58.500L305.500 50.500L308 53L298 62Z" fill={light(pink, 0.2)} stroke={rose} strokeWidth="0.850" /><path d="M297.500 58.200l.01 0M300 56.300l.01 0M302.500 54.400l.01 0M299 60l.01 0M301.500 58l.01 0M304 56l.01 0" stroke={rose} strokeWidth="0.950" />
        <path d={can} fill="url(#shc)" stroke={rose} strokeWidth="0.950" /><path d="M319 80Q336 85.500 353 80" fill="none" stroke={rose} strokeOpacity="0.35" strokeWidth="0.7" /><path d="M319 81.200Q336 86.700 353 81.200" fill="none" stroke="#fff" strokeOpacity="0.6" strokeWidth="0.7" />
        <ellipse cx="336" cy="61.500" rx="14" ry="2.900" fill={shade(pink, 0.85)} stroke={rose} strokeWidth="0.850" /><path d="M322.500 61.800C326 64.300 332 64.700 337 64.600" fill="none" stroke="#fff" strokeOpacity="0.85" strokeWidth="0.9" />
        <path d="M324.500 67C323.500 72.500 322.500 78 322.300 83" fill="none" stroke="#fff" strokeOpacity="0.75" strokeWidth="2.200" />
        {/* (a daisy painted on it) */}
        <g transform="translate(339 73.500)">{[0, 60, 120, 180, 240, 300].map((a) => <ellipse key={a} cy="-3" rx="1.500" ry="2.500" transform={`rotate(${a})`} fill="#fffaf8" stroke={rose} strokeWidth="0.35" />)}<circle r="1.500" fill="#f6c84d" stroke="#b07a1e" strokeWidth="0.35" /></g>
      </g>
      {empty && <Glass x={176} y={91.500} />}
      <path d="M8 91H372L376 94.500V100.500Q376 102.500 374 102.500H6Q4 102.500 4 100.500V94.500Z" fill="url(#shw)" stroke={ink} strokeWidth="0.950" />
      <path d="M8.500 91.700H371.500L375 94.500H5Z" fill={light(wood, 0.42)} /><path d="M5 94.800H375" stroke={light(wood, 0.75)} strokeWidth="0.7" />
      <path d={grain(next, 10, 368, 96.200, 5, 30)} fill="none" stroke={mix(wood, "#6b3f22", 0.6)} strokeOpacity="0.42" strokeWidth="0.5" />
      <path d="M130 99.500c2-1.800 7-1.800 9 0c-2 1.500-7 1.500-9 0Zm2.600 0c1-.7 2.800-.7 3.800 0" fill="none" stroke={mix(wood, "#6b3f22", 0.6)} strokeOpacity="0.55" strokeWidth="0.45" />
    </g>
  );
}
/** The vase in front of a bouquet on the shelf (its foot at the bottom of the box). */
export const VASE_BOX = [-20, -44, 40, 46];
