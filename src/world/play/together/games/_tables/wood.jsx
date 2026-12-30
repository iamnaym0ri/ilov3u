// The joinery all games for two share: planed wood with its grain and knots, the shelf the two of them sit on, the heart on their
// thread, the little table each game shows itself on, the painted sign. Art for _solo/paint.jsx: plain functions of their props.
import { mix } from "../../../games/artsy/bouquet/colour.js";
import { Fall, GOLD, HEART, Round, dice, n } from "../../../games/_solo/charms.jsx";

/** Beech by day, walnut by night: its lit edge, face, shade, end and the line round it. */
export const WOOD = {
  day: { top: "#fdebd0", lit: "#f4d6ab", mid: "#e3b985", low: "#c99762", deep: "#9c6a3d", line: "#6e4423" },
  night: { top: "#9a7253", lit: "#815c43", mid: "#684833", low: "#4f3525", deep: "#38241a", line: "#1d100a" },
};
export const wood = (dark) => (dark ? WOOD.night : WOOD.day);

/**
 * Grain: long lines that run along the board and give way round its knots (`knots`: [x, y, size]). `loop`: it goes on without a seam
 * when the board is laid beside itself.
 */
export function Grain({ x = 0, y = 0, w, h, seed = 7, gap = 3.4, c = WOOD.day, knots = [], loop = false, strong = 1 }) {
  const r = dice(seed), lines = [], wave = (Math.PI * 2) / w, step = Math.max(8, w / 40);
  const phases = [r() * 6, r() * 6, r() * 6];
  for (let at = y + gap * 0.5; at < y + h; at += gap * (0.55 + r() * 0.9)) {
    const own = r() * 0.8, points = [];
    for (let i = 0; i <= Math.round(w / step); i++) {
      const px = (i * w) / Math.round(w / step);
      let py = at + Math.sin(px * wave * (loop ? 1 : 0.8) + phases[0]) * gap * 0.55 + Math.sin(px * wave * 3 + phases[1] + own) * gap * 0.26 + Math.sin(px * wave * 5 + phases[2] + own * 2) * gap * 0.12;
      for (const [kx, ky, k] of knots) py += (at < ky ? -1 : 1) * k * 1.25 * Math.exp(-(((px + x - kx) / (k * 3.4)) ** 2)) * Math.exp(-Math.abs(at - ky) / (k * 1.7));
      points.push([n(x + px), n(py)]);
    }
    const lit = r() < 0.3, dash = r() < 0.55 && !loop ? `${n(w * (0.2 + r() * 0.4))} ${n(6 + r() * 26)} ${n(w * (0.1 + r() * 0.3))} ${n(4 + r() * 40)}` : undefined;
    const curve = points.reduce((d, [px, py], i) => (i ? `${d}${i === points.length - 1 ? `L${px} ${py}` : `Q${px} ${py} ${n((px + points[i + 1][0]) / 2)} ${n((py + points[i + 1][1]) / 2)}`}` : `M${px} ${py}`), "");
    lines.push(<path key={at} d={curve} fill="none" stroke={lit ? c.top : c.deep} strokeOpacity={n((lit ? 0.5 : 0.2 + r() * 0.22) * strong)} strokeWidth={n(0.45 + r() * 0.75)} strokeDasharray={dash} strokeDashoffset={dash ? n(r() * 60) : undefined} />);
  }
  return (
    <>
      {lines}
      {knots.map(([kx, ky, k]) => <g key={kx} fill="none" stroke={c.deep}><ellipse cx={kx} cy={ky} rx={n(k * 1.5)} ry={n(k * 0.72)} fill={c.low} fillOpacity=".55" strokeOpacity={0.5 * strong} strokeWidth=".8" /><ellipse cx={kx + k * 0.1} cy={ky} rx={n(k * 0.85)} ry={n(k * 0.38)} fill={c.deep} fillOpacity={0.5 * strong} stroke="none" /><path d={`M${n(kx - k * 1.05)} ${n(ky - k * 0.1)}Q${n(kx - k * 0.3)} ${n(ky - k * 0.6)} ${n(kx + k * 0.7)} ${n(ky - k * 0.28)}`} strokeOpacity={0.4 * strong} strokeWidth=".6" /></g>)}
    </>
  );
}

/** The shelf the two of them sit on, 480 by 30; it's laid side by side, its middle in the middle of the screen. Seen a little from above. */
export function ShelfArt({ dark }) {
  const c = wood(dark);
  return (
    <>
      <defs>
        <Fall id="t" x1={0.5} x2={0.5} stops={[[0, c.lit], [1, c.top]]} />
        <Fall id="f" x1={0.5} x2={0.5} stops={[[0, c.lit], [0.16, mix(c.lit, c.mid, 0.6)], [0.7, c.mid], [1, c.low]]} />
        <clipPath id="c"><rect x="0" y="7" width="480" height="20" /></clipPath>
      </defs>
      <rect x="-2" y="0" width="484" height="8" fill="url(#t)" /><Grain w={480} y={1} h={6} gap={2.200} seed={5} c={c} loop strong={0.55} />
      <rect x="-2" y="7" width="484" height="20" fill="url(#f)" />
      <g clipPath="url(#c)"><Grain w={480} y={7} h={20} gap={2.900} seed={41} c={c} loop knots={[[118, 17, 3.400], [396, 20, 2.600]]} strong={0.9} /></g>
      <rect x="-2" y="6.300" width="484" height="1.500" fill={dark ? "#b98d6b" : "#fffaf0"} opacity={dark ? 0.55 : 0.95} /><rect x="-2" y="7.800" width="484" height="1.800" fill={c.lit} opacity=".5" />
      <rect x="-2" y="25" width="484" height="4" fill={c.deep} /><rect x="-2" y="25" width="484" height=".9" fill={c.line} opacity=".35" /><rect x="-2" y="27.200" width="484" height="1" fill={c.mid} opacity=".45" />
      <rect x="-2" y="0" width="484" height="1.100" fill={c.line} opacity={dark ? 0.9 : 0.75} /><rect x="-2" y="28.700" width="484" height="1.300" fill={c.line} />
    </>
  );
}

/** The heart that lies with whoever's turn it is: a glass bead, 24 by 24, with the thread's hole behind it. */
export function BeadArt() {
  return (
    <g transform="translate(1.400 1) scale(.212)">
      <defs><Round id="r" cx={0.36} cy={0.26} r={0.86} stops={[[0, "#ff9fb0"], [0.32, "#f0506c"], [0.68, "#d02149"], [1, "#8f0f35"]]} /></defs>
      <path d={HEART} transform="translate(3 7)" fill="#5c2413" opacity=".32" />
      <path d={HEART} fill="url(#r)" stroke="#74102c" strokeWidth="7" strokeLinejoin="round" />
      <path d="M22 38C21 28 27 22.500 35 23C41 23.500 45 28 46 33C37 31 28 35 25 46C22.500 44 22 41 22 38Z" fill="#fff" opacity=".95" /><ellipse cx="68" cy="28" rx="8" ry="4" transform="rotate(28 68 28)" fill="#fff" opacity=".6" />
      <path d="M58 76C70 66 79 55 81 43" stroke="#ffb3c0" strokeOpacity=".75" strokeWidth="4.500" strokeLinecap="round" fill="none" />
    </g>
  );
}

const box = (i, r, w = 382, h = 290) => `M${n(i + r)} ${i}H${n(w - i - r)}A${r} ${r} 0 0 1 ${w - i} ${n(i + r)}V${n(h - i - r)}A${r} ${r} 0 0 1 ${n(w - i - r)} ${n(h - i)}H${n(i + r)}A${r} ${r} 0 0 1 ${i} ${n(h - i - r)}V${n(i + r)}A${r} ${r} 0 0 1 ${n(i + r)} ${i}Z`;
export const TABLE = { box: [-6, -4, 394, 344], seams: { versus: "#d9607a", fun: "#e08a3c", team: "#5e90cf", made: "#8b6fd0" } };
/** The little table, its top 382 by 290 with the linen from 14.500 to 14.500: bent wood round a cloth, four turned legs (two are seen). */
export function TableArt({ dark, kind }) {
  const c = wood(dark), seam = TABLE.seams[kind] ?? TABLE.seams.versus, r = dice(77), stitch = dark ? mix(seam, "#ffffff", 0.16) : seam;
  // The frame was bent from one strip: its grain goes round with it.
  const rings = Array.from({ length: 9 }, (_, i) => { const d = 1.600 + i * 1.450 + r() * 0.5; return <path key={i} d={box(n(d), n(30 - d))} fill="none" stroke={r() < 0.35 ? c.top : c.deep} strokeOpacity={n(0.16 + r() * 0.26)} strokeWidth={n(0.5 + r() * 0.7)} strokeDasharray={`${n(90 + r() * 240)} ${n(4 + r() * 22)} ${n(40 + r() * 160)} ${n(8 + r() * 30)}`} strokeDashoffset={n(r() * 500)} />; });
  const Leg = ({ x }) => (
    <g transform={`translate(${x} 0)`}>
      <ellipse cx="13" cy="331" rx="25" ry="5" fill={dark ? "#0a0406" : "#5c2f1c"} opacity=".2" /><ellipse cx="12" cy="330.500" rx="16" ry="3.200" fill={dark ? "#0a0406" : "#5c2f1c"} opacity=".24" />
      <path d="M0 284H22L21 304C21 310 18.500 313 18 318L17 330H5L4 318C3.500 313 1 310 1 304Z" fill="url(#leg)" stroke={c.line} strokeWidth="1.500" strokeLinejoin="round" />
      <path d="M6 303L7.500 318M10.500 302V321M15 304L14 318" stroke={c.deep} strokeOpacity=".4" strokeWidth=".7" fill="none" strokeLinecap="round" /><path d="M4.500 303C5 310 6.500 314 7 322" stroke={c.top} strokeOpacity=".8" strokeWidth="1.500" fill="none" strokeLinecap="round" />
      <path d="M4.300 322C8 324 14 324 17.700 322L17 330.500C13 332.500 9 332.500 5 330.500Z" fill="url(#brass)" stroke={GOLD.deep} strokeWidth="1" strokeLinejoin="round" />
      <path d="M0 284H22V303C15 306 7 306 .5 303Z" fill={c.line} opacity=".34" />
    </g>
  );
  return (
    <>
      <defs>
        <Fall id="f" x1={0.15} x2={0.85} stops={[[0, c.top], [0.25, c.lit], [0.65, c.mid], [1, c.low]]} />
        <Fall id="e" x1={0} x2={1} y2={0} stops={[[0, c.low], [0.12, c.mid], [0.4, mix(c.mid, c.lit, 0.4)], [0.8, c.low], [1, c.deep]]} />
        <Fall id="leg" x1={0} x2={1} y2={0} stops={[[0, c.low], [0.22, c.lit], [0.5, c.mid], [0.82, c.low], [1, c.deep]]} />
        <Fall id="brass" x1={0} x2={1} y2={0} stops={[[0, GOLD.low], [0.28, GOLD.lit], [0.55, GOLD.mid], [1, GOLD.deep]]} />
        <Fall id="l" x1={0.1} x2={0.9} stops={dark ? [[0, "#463640"], [1, "#3a2a34"]] : [[0, "#fffefb"], [0.6, "#fffbf4"], [1, "#f8efe3"]]} />
        <pattern id="w" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 .5H3M.5 1.500V3" stroke={dark ? "#ffffff" : "#b08c66"} strokeOpacity={dark ? 0.035 : 0.11} strokeWidth=".7" /></pattern>
        <clipPath id="in"><path d={box(14.500, 19)} /></clipPath><clipPath id="fr"><path d={`${box(0, 30)}${box(14.500, 19)}`} clipRule="evenodd" /></clipPath>
      </defs>
      <Leg x={32} /><Leg x={328} />
      {/* its edge, a finger thick, and the top over it */}
      <path d={box(0, 30)} transform="translate(0 10)" fill="url(#e)" stroke={c.line} strokeWidth="1.700" />
      <path d="M6 281C10 292 18 298.200 30 298.200H352C364 298.200 372 292 376 281" fill="none" stroke={c.deep} strokeOpacity=".45" strokeWidth=".9" /><path d="M60 295.500H214M236 296.500H338M88 293.200H160" stroke={c.deep} strokeOpacity=".3" strokeWidth=".7" strokeLinecap="round" />
      <path d={box(0, 30)} fill="url(#f)" />
      <g clipPath="url(#fr)">{rings}</g>
      <path d={box(2.400, 27.600)} fill="none" stroke="#fff" strokeOpacity={dark ? 0.22 : 0.85} strokeWidth="1.700" strokeDasharray="430 1400" strokeDashoffset="-1190" strokeLinecap="round" /><path d={box(1.700, 28.300)} fill="none" stroke={c.top} strokeOpacity=".7" strokeWidth="1.200" />
      <path d={box(0, 30)} fill="none" stroke={c.line} strokeWidth="1.700" />
      <path d={box(12.600, 20.900)} fill="none" stroke={c.top} strokeOpacity=".8" strokeWidth="1.300" transform="translate(.7 .9)" />
      {/* the linen, let into the frame; the frame's shade falls on it from above left */}
      <path d={box(14.500, 19)} fill="url(#l)" /><g clipPath="url(#in)">
        <path d={box(14.500, 19)} fill="url(#w)" />
        {[[9, 0.05], [6, 0.07], [3, 0.12]].map(([k, o]) => <path key={k} d={box(14.500, 19)} fill="none" stroke={dark ? "#12060c" : "#7a4526"} strokeOpacity={dark ? o * 2.400 : o} strokeWidth={k} transform="translate(1.300 1.800)" />)}
        <path d={box(21.500, 14)} fill="none" stroke={dark ? "#000" : "#9a7448"} strokeOpacity=".22" strokeWidth="2.200" strokeDasharray="6.600 4.200" strokeLinecap="round" transform="translate(.5 1)" />
        <path d={box(21.500, 14)} fill="none" stroke={mix(stitch, dark ? "#46303a" : "#ffffff", 0.2)} strokeWidth="2" strokeDasharray="6.600 4.200" strokeLinecap="round" /><path d={box(21.200, 14.300)} fill="none" stroke="#fff" strokeOpacity={dark ? 0.25 : 0.55} strokeWidth=".6" strokeDasharray="4 6.800" strokeDashoffset="-1.300" />
      </g>
      <path d={box(14.500, 19)} fill="none" stroke={c.line} strokeOpacity=".8" strokeWidth="1.200" />
    </>
  );
}

/** A sign to write on, 120 by 60: a cream-painted board in a wooden rim. It's cut in nine (border-image), its corners keep their size. */
export function SignArt({ dark }) {
  const c = wood(dark);
  const edge = "M13 2H107A11 11 0 0 1 118 13V45A11 11 0 0 1 107 56H13A11 11 0 0 1 2 45V13A11 11 0 0 1 13 2Z", face = "M14.500 8H105.500A6.500 6.500 0 0 1 112 14.500V43.500A6.500 6.500 0 0 1 105.500 50H14.500A6.500 6.500 0 0 1 8 43.500V14.500A6.500 6.500 0 0 1 14.500 8Z";
  return (
    <>
      <defs><Fall id="w" x1={0.3} x2={0.7} stops={[[0, c.top], [0.35, c.lit], [1, c.low]]} /><Fall id="p" x1={0.4} x2={0.6} stops={dark ? [[0, "#533c47"], [1, "#432f39"]] : [[0, "#fffefa"], [1, "#fff5e6"]]} /></defs>
      <path d={edge} transform="translate(0 3.200)" fill={c.deep} stroke={c.line} strokeWidth="1.400" /><path d={edge} fill="url(#w)" stroke={c.line} strokeWidth="1.400" />
      <path d="M16 4.700H104M5 16V42M115 16V42M16 53H104" stroke={c.deep} strokeOpacity=".34" strokeWidth=".7" /><path d="M4.200 40V13.500A9.300 9.300 0 0 1 13.500 4H104" fill="none" stroke="#fff" strokeOpacity={dark ? 0.24 : 0.85} strokeWidth="1.300" strokeLinecap="round" />
      <path d={face} fill="url(#p)" stroke={c.line} strokeWidth="1.100" /><path d="M9.600 46V14.700A5 5 0 0 1 14.700 9.600H109" strokeLinecap="round" fill="none" stroke={dark ? "#1b0c12" : "#8a5a35"} strokeOpacity={dark ? 0.5 : 0.22} strokeWidth="2" />
      {[[12.500, 12.500], [107.500, 12.500], [12.500, 45.500], [107.500, 45.500]].map(([x, y]) => <g key={`${x}${y}`}><circle cx={x} cy={y} r="1.700" fill={GOLD.mid} stroke={GOLD.deep} strokeWidth=".6" /><circle cx={x - 0.500} cy={y - 0.500} r=".55" fill="#fff" /></g>)}
    </>
  );
}

/**
 * A counter that runs across the screen, 480 by 150 (its front edge at 112 to 132), laid side by side like the shelf: planed boards
 * seen from above, closer at the front, then the rounded edge and its shade on what's below.
 */
export function CounterArt({ dark }) {
  const c = wood(dark);
  return (
    <>
      <defs>
        <Fall id="t" x1={0.5} x2={0.5} stops={[[0, mix(c.mid, c.lit, 0.35)], [0.4, c.lit], [1, mix(c.lit, c.top, 0.7)]]} /><Fall id="e" x1={0.5} x2={0.5} stops={[[0, c.top], [0.14, c.lit], [0.55, c.mid], [1, c.low]]} />
        <Fall id="s" x1={0.5} x2={0.5} stops={[[0, dark ? "#080205" : "#6b3a1c", dark ? 0.5 : 0.34], [0.4, dark ? "#080205" : "#6b3a1c", 0.12], [1, "#6b3a1c", 0]]} /><clipPath id="c"><rect width="480" height="112" /></clipPath><clipPath id="n"><rect y="112" width="480" height="20" /></clipPath>
      </defs>
      <rect x="-2" width="484" height="113" fill="url(#t)" />
      <g clipPath="url(#c)">
        <Grain w={480} y={2} h={32} gap={3.600} seed={61} c={c} loop strong={0.42} /><Grain w={480} y={36} h={38} gap={5.200} seed={23} c={c} loop knots={[[92, 56, 5]]} strong={0.5} /><Grain w={480} y={76} h={36} gap={6} seed={97} c={c} loop knots={[[350, 95, 6]]} strong={0.55} />
        {[34.500, 75].map((y) => <g key={y}><rect x="-2" y={y} width="484" height="1.200" fill={c.deep} opacity=".5" /><rect x="-2" y={y + 1.200} width="484" height="1" fill={c.top} opacity=".8" /></g>)}
      </g>
      <rect x="-2" y="112" width="484" height="20" fill="url(#e)" /><g clipPath="url(#n)"><Grain w={480} y={114} h={18} gap={3.200} seed={11} c={c} loop knots={[[216, 124, 3]]} strong={0.8} /></g>
      <rect x="-2" y="111" width="484" height="1.800" fill={dark ? "#c49a76" : "#fffaf0"} opacity={dark ? 0.6 : 0.95} /><rect x="-2" y="128.500" width="484" height="3.500" fill={c.deep} /><rect x="-2" y="131" width="484" height="1.600" fill={c.line} /><rect x="-2" y="132.600" width="484" height="17" fill="url(#s)" />
      <rect x="-2" y="0" width="484" height="1.300" fill={c.line} opacity=".55" />
    </>
  );
}

/** A clothes peg of wood, 16 by 34, with its spring. */
export function PegArt({ dark }) {
  const c = wood(dark);
  return (
    <>
      <defs><Fall id="g" x1={0} x2={1} y2={0} stops={[[0, c.top], [0.5, c.lit], [1, c.low]]} /></defs>
      <path d="M2.500 3Q2.500 1.200 4.500 1.200H7.700V32.500H5.200Q3.600 32.500 3.500 30L3 18Z" fill="url(#g)" stroke={c.line} strokeWidth="1.100" strokeLinejoin="round" /><path d="M13.500 3Q13.500 1.200 11.500 1.200H8.300V32.500H10.800Q12.400 32.500 12.500 30L13 18Z" fill={c.mid} stroke={c.line} strokeWidth="1.100" strokeLinejoin="round" />
      <path d="M4.500 4Q5 9 4.800 14M6.300 3V13M10 3V13M11.800 20Q11.300 26 11.300 30M5.300 21V30" stroke={c.deep} strokeOpacity=".55" strokeWidth=".6" fill="none" /><path d="M1.800 15.500H14.200M1.800 17.800H14.200M1.800 20.100H14.200" stroke="#3b4256" strokeWidth="2" strokeLinecap="round" /><path d="M2 15.200H14M2 17.500H14M2 19.800H14" stroke="#d6deef" strokeWidth=".9" strokeLinecap="round" />
    </>
  );
}
