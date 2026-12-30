// The wishing lanterns' evening: paper lanterns lit from inside, a dusk of hills and a village, the meadow in front. Art for paint.jsx.
import { mix } from "../../artsy/bouquet/colour.js";
import { Fall, GOLD, Glint, Metal, Round, dice, n } from "../../_solo/charms.jsx";

export const PAPER = {
  peach: { core: "#fffbe6", lit: "#ffe0a8", paper: "#ffb877", low: "#ea8743", line: "#8a4216", print: "#e0603c" },
  rose: { core: "#fff8ec", lit: "#ffd3c8", paper: "#f994a4", low: "#dd5f7b", line: "#82264a", print: "#c93a5e" },
  lilac: { core: "#fffaf2", lit: "#eedcff", paper: "#c0a0f2", low: "#8f6cd6", line: "#4b3384", print: "#7448c4" },
  sky: { core: "#fffdf0", lit: "#d6ebff", paper: "#93bff0", low: "#5c8dd2", line: "#294d86", print: "#3a69b8" },
  golden: { core: "#fffef0", lit: "#fff0a8", paper: "#ffcd4a", low: "#e39a1d", line: "#7d4806", print: "#fffbe6" },
};
// The paper's outline, and the height of each bamboo ring with how wide the lantern is there.
const BODY = "M18 14.500C10.500 17.500 7.500 24 7.500 32V43C7.500 51 10.500 57.500 18 60.500H40C47.500 57.500 50.500 51 50.500 43V32C50.500 24 47.500 17.500 40 14.500Z";
const RINGS = [[20, 17.800], [26.500, 20.600], [33, 21.500], [40, 21.500], [47, 20.900], [53.500, 18]];
function Blossom({ x, y, s, c, turn = 0 }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>
      {[0, 72, 144, 216, 288].map((a) => <path key={a} d="M0 -.6C-3.400 -2.400 -3.800 -6.200 -1.500 -7.600L0 -6.400L1.500 -7.600C3.800 -6.200 3.400 -2.400 0 -.6Z" fill={c} transform={`rotate(${a})`} />)}
      <circle r="1.500" fill="#fff6cf" />{[36, 108, 180, 252, 324].map((a) => <circle key={a} cy="-3" r=".5" fill="#fff6cf" transform={`rotate(${a})`} />)}
    </g>
  );
}
/** One lantern, 58 by 84. */
export function LanternArt({ tint }) {
  const c = PAPER[tint] ?? PAPER.peach, gold = tint === "golden";
  return (
    <>
      <defs>
        <Round id="p" cx={0.47} cy={0.62} r={0.66} stops={[[0, c.core], [0.26, c.lit], [0.62, c.paper], [0.9, c.low], [1, mix(c.low, c.line, 0.35)]]} />
        <linearGradient id="w" x1="0" x2="1" y1="0" y2="0">{[[0, "#3d1a10"], [0.25, "#a5643a"], [0.45, "#c98d5c"], [0.8, "#6a3719"], [1, "#3d1a10"]].map(([o, k]) => <stop key={o} offset={o} stopColor={k} />)}</linearGradient>
        <Metal id="g" />
        <Round id="f" cx={0.5} cy={0.6} r={0.55} stops={[[0, "#ffffff", 0.95], [0.4, "#fff8d2", 0.5], [1, "#fff2b0", 0]]} />
        <clipPath id="b"><path d={BODY} /></clipPath>
      </defs>
      <path d="M29 1.500V7M22 10C23 5.500 26 3.500 29 3.500S35 5.500 36 10" stroke={gold ? GOLD.deep : "#4a2412"} strokeWidth="1.300" fill="none" strokeLinecap="round" />
      <circle cx="29" cy="2" r="1.500" fill="none" stroke={gold ? GOLD.low : "#4a2412"} strokeWidth="1" />
      <path d={BODY} fill="url(#p)" />
      <g clipPath="url(#b)">
        {/* what's printed on it, faint where the light shines through */}
        {gold ? (
          <>
            <path d="M29 27l3.200 6.500 7.200 1-5.200 5.100 1.200 7.100-6.400-3.400-6.400 3.400 1.200-7.100-5.200-5.100 7.200-1Z" fill={c.print} stroke={GOLD.low} strokeWidth="1" strokeLinejoin="round" />
            {[[13, 28, 1.500], [45, 29, 1.500], [14, 49, 1.300], [44, 48, 1.300], [29, 55, 1.200]].map(([x, y, r]) => <Glint key={y * x} x={x} y={y} r={r * 2.200} />)}
          </>
        ) : (
          <g opacity="0.8">
            <path d="M6 50C14 47 18 43 21 36M20 40C24 40 27 38 29 35M47 22C43 23 40 25 38 29" stroke={mix(c.print, c.line, 0.35)} strokeWidth="1" fill="none" strokeLinecap="round" />
            <Blossom x={20} y={34} s={0.95} c={c.print} /><Blossom x={30.500} y={34} s={0.62} c={mix(c.print, "#ffffff", 0.25)} turn={20} /><Blossom x={12} y={47} s={0.72} c={mix(c.print, "#ffffff", 0.2)} turn={40} /><Blossom x={38} y={29} s={0.7} c={c.print} turn={12} />
            {[[41, 44], [35, 50], [25, 52]].map(([x, y], i) => <path key={x} d="M0 0C1.800 -1.200 3 -.6 3.400 1.200C2 2 .6 1.600 0 0Z" fill={c.print} transform={`translate(${x} ${y}) rotate(${i * 50})`} />)}
          </g>
        )}
        {/* each ring draws the paper in a little: light above it, shade below */}
        {RINGS.map(([y, w]) => <g key={y}><path d={`M${n(29 - w)} ${y}Q29 ${y + 5.500} ${n(29 + w)} ${y}`} stroke={c.line} strokeWidth=".9" strokeOpacity=".5" fill="none" /><path d={`M${n(29 - w)} ${y + 1.200}Q29 ${y + 6.700} ${n(29 + w)} ${y + 1.200}`} stroke="#fff" strokeWidth="1" strokeOpacity=".55" fill="none" /><path d={`M${n(29 - w)} ${y - 1.600}Q29 ${y + 3.900} ${n(29 + w)} ${y - 1.600}`} stroke={c.low} strokeWidth="1.800" strokeOpacity=".2" fill="none" /></g>)}
        <ellipse cx="28.500" cy="46" rx="15" ry="15" fill="url(#f)" />
        <path d="M12 24C13 19 17 16.500 21 15.500C17 20 14.500 27 14 37C12.500 37.500 11 36.500 11 34C11 30 11.200 27 12 24Z" fill="#fff" opacity=".6" />
      </g>
      <path d={BODY} fill="none" stroke={c.line} strokeWidth="1.300" strokeLinejoin="round" />
      {[[8.500, 15.500], [59, 66]].map(([a, b], i) => <g key={a}><path d={i ? `M17 ${a}H41L39 ${b}H19Z` : `M19 ${a}H39L41 ${b}H17Z`} fill={gold ? "url(#g)" : "url(#w)"} stroke={gold ? GOLD.deep : "#33140a"} strokeWidth="1.100" strokeLinejoin="round" /><path d={i ? `M18.600 ${a + 1.700}H39.400` : `M18.400 ${b - 1.700}H39.600`} stroke={gold ? GOLD.lit : GOLD.mid} strokeWidth="1" /></g>)}
      {/* the tassel */}
      <path d="M29 66V69.500" stroke="#c8284a" strokeWidth="1.400" /><circle cx="29" cy="70" r="2" fill={gold ? "#e8315a" : GOLD.mid} stroke={gold ? "#7d1230" : GOLD.deep} strokeWidth=".8" />
      <path d="M26.500 72.500H31.500L33 83C31.500 82.300 30.500 83.600 29 82.600C27.500 83.600 26.500 82.300 25 83Z" fill="#e23c5b" stroke="#7d1230" strokeWidth=".9" strokeLinejoin="round" />
      <path d="M27.700 74.500L27 81.500M29 74.500V81M30.300 74.500L31 81.500" stroke="#7d1230" strokeWidth=".5" strokeOpacity=".6" /><path d="M26.400 73.900H31.600" stroke="#ffd873" strokeWidth="1.100" />
    </>
  );
}

// ---------- the evening ----------
const DAY = { sky: [[0, "#8f9fe6"], [0.26, "#b7aeee"], [0.46, "#e6b9dc"], [0.6, "#ffc9b8"], [0.72, "#ffe0b0"]], moon: "#fffbe9", halo: "#fff3d0", cloud: ["#fff3ee", "#f4c4d6", "#cfa6d8"], far: ["#c5a6dc", "#e3b6d2"], mid: ["#9a85cd", "#c4a0d4"], near: ["#6f68b4", "#8f82c4"], pine: "#57529c", house: ["#6a5aa6", "#4e4388"], roof: "#403672", lit: "#ffe08a", mist: "#ffe6cf", water: ["#ffe3bd", "#c3a5dc"] };
const NIGHT = { sky: [[0, "#10153a"], [0.28, "#232957"], [0.48, "#3f3a72"], [0.62, "#6d5285"], [0.74, "#93657f"]], moon: "#fff3c8", halo: "#ffe9b0", cloud: ["#6d649c", "#4d4780", "#34315f"], far: ["#474579", "#6a5a88"], mid: ["#33356a", "#4c4678"], near: ["#20234f", "#2f2f60"], pine: "#171a40", house: ["#2b2b5c", "#1d1f48"], roof: "#141636", lit: "#ffd873", mist: "#c08d95", water: ["#8d6a8a", "#343467"] };
function Cloud({ x, y, s, c, o = 1, flip }) {
  const d = "M0 40C10 28 24 30 30 24C34 10 52 6 64 14C72 2 98 0 106 16C120 10 134 18 136 28C150 24 166 32 174 40C140 45 34 45 0 40Z";
  return <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`} opacity={o}><path d={d} fill="url(#c)" /><path d="M31 25C36 12 52 8 63 16M66 14C75 4 97 3 104 18M108 18C120 13 132 19 134 28" stroke={c[0]} strokeWidth="2" strokeOpacity=".9" fill="none" strokeLinecap="round" /><path d="M20 36C50 30 80 38 104 33S148 36 160 38" stroke={c[2]} strokeWidth="2.600" strokeOpacity=".3" fill="none" strokeLinecap="round" /></g>;
}
const Pine = ({ x, y, h, c }) => { const w = h * 0.23; return <path d={`M${n(x)} ${n(y - h)}L${n(x + w * 0.6)} ${n(y - h * 0.62)}L${n(x + w * 0.35)} ${n(y - h * 0.64)}L${n(x + w * 0.85)} ${n(y - h * 0.32)}L${n(x + w * 0.5)} ${n(y - h * 0.35)}L${n(x + w)} ${n(y)}H${n(x - w)}L${n(x - w * 0.5)} ${n(y - h * 0.35)}L${n(x - w * 0.85)} ${n(y - h * 0.32)}L${n(x - w * 0.35)} ${n(y - h * 0.64)}L${n(x - w * 0.6)} ${n(y - h * 0.62)}Z`} fill={c} />; };
function House({ x, y, w, h, c, flip }) {
  return (
    <g transform={`translate(${x} ${y})${flip ? " scale(-1 1)" : ""}`}>
      <rect x={-w / 2} y={-h} width={w} height={h} fill="url(#h)" />
      <path d={`M${-w / 2 - 4} ${-h + 1}L${-w * 0.28} ${-h - w * 0.42}H${w * 0.28}L${w / 2 + 4} ${-h + 1}Q0 ${-h - 2} ${-w / 2 - 4} ${-h + 1}Z`} fill={c.roof} />
      <path d={`M${-w * 0.28} ${-h - w * 0.42}H${w * 0.28}`} stroke={c.lit} strokeOpacity=".35" strokeWidth="1" />
      {[[-0.32, 0.28], [0.06, 0.28]].map(([k, s]) => <g key={k}><rect x={n(w * k)} y={n(-h * 0.76)} width={n(w * s)} height={n(h * 0.42)} fill={c.lit} /><path d={`M${n(w * (k + s / 2))} ${n(-h * 0.76)}V${n(-h * 0.34)}M${n(w * k)} ${n(-h * 0.55)}H${n(w * (k + s))}`} stroke={c.roof} strokeWidth=".7" /></g>)}
    </g>
  );
}
/** The whole sky with its hills, 414 by 896. The stars twinkle above it, so they aren't in it. */
export function EveningArt({ dark }) {
  const c = dark ? NIGHT : DAY, r = dice(dark ? 77 : 41);
  return (
    <>
      <defs>
        <Fall id="s" x1={0.5} x2={0.5} stops={c.sky} />
        <Round id="halo" cx={0.5} cy={0.5} r={0.5} stops={[[0, c.halo, 0.75], [0.35, c.halo, 0.28], [1, c.halo, 0]]} />
        <Round id="far-glow" cx={0.5} cy={0.5} r={0.5} stops={[[0, "#ffcf7d", 0.7], [1, "#ffcf7d", 0]]} />
        <Round id="moon" cx={0.4} cy={0.35} r={0.8} stops={[[0, "#ffffff"], [0.6, c.moon], [1, mix(c.moon, "#e2a96a", 0.45)]]} />
        <Fall id="c" x1={0.4} x2={0.5} stops={[[0, c.cloud[0]], [0.55, c.cloud[1]], [1, c.cloud[2], 0.15]]} />
        {["far", "mid", "near", "water"].map((k) => <Fall key={k} id={k} x1={0.5} x2={0.5} stops={[[0, c[k][0]], [1, c[k][1]]]} />)}
        <Fall id="h" x1={0} x2={1} y2={0} stops={[[0, c.house[0]], [1, c.house[1]]]} />
        <Fall id="mist" x1={0.5} x2={0.5} stops={[[0, c.mist, 0], [0.6, c.mist, dark ? 0.32 : 0.7], [1, c.mist, 0]]} />
      </defs>
      <rect width="414" height="896" fill="url(#s)" />
      <circle cx="334" cy="262" r="92" fill="url(#halo)" />
      <circle cx="334" cy="262" r="29" fill="url(#moon)" />
      <g fill={mix(c.moon, "#d89a5c", 0.4)} opacity=".5"><circle cx="326" cy="254" r="5" /><circle cx="343" cy="270" r="6.500" /><circle cx="342" cy="250" r="3" /><circle cx="325" cy="272" r="3.500" /></g>
      <Cloud x={-46} y={236} s={0.95} c={c.cloud} o={dark ? 0.6 : 0.92} /><Cloud x={440} y={276} s={0.8} c={c.cloud} o={dark ? 0.62 : 0.95} flip /><Cloud x={92} y={398} s={0.6} c={c.cloud} o={dark ? 0.4 : 0.7} /><Cloud x={-60} y={462} s={0.74} c={c.cloud} o={dark ? 0.34 : 0.6} /><Cloud x={292} y={452} s={0.8} c={c.cloud} o={dark ? 0.34 : 0.6} />
      {/* three rows of hills, mist between them */}
      <g transform="translate(0 -82)">
      <path d="M-4 604C24 590 44 556 72 540C84 533 94 542 106 550C126 562 140 556 158 540C180 520 200 498 222 512C240 524 252 546 276 550C300 552 316 528 340 516C366 504 392 526 418 548V740H-4Z" fill="url(#far)" />
      <path d="M72 540C84 533 94 542 106 550C126 562 140 556 158 540C150 566 120 572 112 600C104 580 86 566 72 540ZM222 512C240 524 252 546 276 550C300 552 316 528 340 516C330 546 300 560 288 592C262 572 236 552 222 512ZM340 516C366 504 392 526 418 548V600C392 590 360 560 340 516Z" fill={mix(c.far[0], c.mid[0], 0.6)} opacity=".32" />
      <rect x="-4" y="560" width="422" height="76" fill="url(#mist)" />
      <path d="M-4 626C40 594 88 596 132 612C176 628 204 626 244 604C292 580 346 588 418 622V760H-4Z" fill="url(#mid)" />
      {Array.from({ length: 34 }, (_, i) => { const x = i * 12.600 + r() * 8 - 4; return <Pine key={i} x={x} y={630 + Math.sin(x / 60) * 9 + r() * 5} h={16 + r() * 13} c={mix(c.mid[0], c.pine, 0.35 + r() * 0.2)} />; })}
      <rect x="-4" y="606" width="422" height="60" fill="url(#mist)" opacity=".8" />
      <path d="M-4 672C60 646 120 646 178 658C246 672 320 664 418 640V990H-4Z" fill="url(#near)" />
      {/* a lake catches the sky; the village stands beside it */}
      <path d="M196 700C240 690 330 688 418 694V728C340 734 236 728 196 716C186 712 186 704 196 700Z" fill="url(#water)" opacity=".85" />
      {[[262, 702, 46], [318, 700, 60], [286, 712, 70], [372, 712, 40], [330, 722, 34]].map(([x, y, w]) => <path key={x} d={`M${x - w / 2} ${y}H${x + w / 2}`} stroke={c.moon} strokeOpacity={dark ? 0.45 : 0.75} strokeWidth="1.500" strokeLinecap="round" />)}
      {[[18, 664, 34], [32, 668, 26], [168, 672, 30], [182, 676, 22], [388, 662, 40], [404, 664, 30], [372, 668, 24]].map(([x, y, h]) => <Pine key={x} x={x} y={y + 6} h={h * 1.250} c={c.pine} />)}
      <House x={66} y={678} w={26} h={16} c={c} /><House x={124} y={676} w={24} h={14} c={c} flip /><House x={148} y={690} w={27} h={16} c={c} /><House x={94} y={692} w={34} h={20} c={c} />
      {[[52, 690], [116, 698], [172, 698]].map(([x, y]) => <g key={x}><circle cx={x} cy={y - 10} r="7" fill={c.lit} opacity=".22" /><path d={`M${x} ${y}V${y - 9}`} stroke={c.roof} strokeWidth="1.200" /><circle cx={x} cy={y - 10} r="2.200" fill={c.lit} /></g>)}
      <path d="M94 692C100 716 80 740 96 770S70 840 60 896" stroke={mix(c.near[1], c.mist, 0.5)} strokeOpacity=".35" strokeWidth="8" fill="none" strokeLinecap="round" />
      </g>
      {/* far off, others have let theirs go */}
      {Array.from({ length: 13 }, (_, i) => { const x = 60 + r() * 300, y = 330 + r() * 170, s = 0.9 + r() * 1.500; return <g key={i} transform={`translate(${n(x)} ${n(y)}) scale(${n(s)})`}><circle r="7" fill="url(#far-glow)" /><path d="M-1.500 -2H1.500L1.900 1.500L1 2.500H-1L-1.900 1.500Z" fill={i % 3 ? "#ffd58a" : "#ffb39a"} /></g>; })}
    </>
  );
}

// ---------- the meadow ----------
const FIELD = [["#a9cf9b", "#6fa577", "#3f7350", "#d7ecb8"], ["#2f5548", "#1e3d35", "#0f231f", "#5b8a72"]];
export const MEADOW = [0, -30, 414, 260];
/** The meadow, 414 wide, its edge at 0 to 24, going on below. */
export function MeadowArt({ dark }) {
  const [top, low, line, lit] = FIELD[dark ? 1 : 0], r = dice(19);
  const edge = (x) => 24 - 24 * Math.sin((Math.min(414, Math.max(0, x)) / 414) * Math.PI) ** 0.9;
  const blade = (x, y, h, k, c, w = 1.500) => <path key={`${n(x)}:${n(y)}`} d={`M${n(x - w)} ${n(y)}Q${n(x + k * 0.2)} ${n(y - h * 0.6)} ${n(x + k)} ${n(y - h)}Q${n(x + k * 0.4 + w)} ${n(y - h * 0.5)} ${n(x + w)} ${n(y)}Z`} fill={c} />;
  const flower = (x, y, s, kind) => (
    <g key={`f${x}`} transform={`translate(${x} ${y}) scale(${s})`} opacity={dark ? 0.75 : 1}>
      <path d="M0 0C1 5 -1 10 0 16M0 11C3 9 5 9 6.500 6M0 13C-3 12 -5 11 -6 8" stroke={line} strokeWidth="1.300" fill="none" strokeLinecap="round" />
      {kind === "daisy" ? <>{Array.from({ length: 11 }, (_, i) => <path key={i} d="M0 -1C-1.700 -3 -1.500 -6.500 0 -7.500C1.500 -6.500 1.700 -3 0 -1Z" fill="#fffdf6" stroke="#b7a5c4" strokeWidth=".35" transform={`scale(1 .82) rotate(${i * 32.700})`} />)}<ellipse rx="2.300" ry="2" fill="#f6b93b" stroke="#a8670f" strokeWidth=".5" /></> :
        kind === "poppy" ? <><path d="M-6 -3C-6 -8 -1.500 -9 0 -6.500C1.500 -9 6 -8 6 -3C6 1 2 2.500 0 2.500S-6 1 -6 -3Z" fill="#ee5470" stroke="#8d1734" strokeWidth=".6" /><path d="M-6 -3C-3 -5 -1 -3 0 -.5C1 -3 3 -5 6 -3" stroke="#8d1734" strokeWidth=".5" fill="none" /><circle cy="-1" r="1.400" fill="#40122a" /></> :
          <>{[-9, -5.500, -2, 1.500].map((dy, i) => <g key={dy}><circle cx={-1.700 + i * 0.05} cy={dy} r={1.500 + i * 0.250} fill="#a987ea" stroke="#5a3f9e" strokeWidth=".4" /><circle cx={1.700} cy={dy + 1.300} r={1.500 + i * 0.250} fill="#c4a8f6" stroke="#5a3f9e" strokeWidth=".4" /></g>)}</>}
    </g>
  );
  return (
    <>
      <defs><Fall id="m" x1={0.5} x2={0.5} stops={[[0, mix(top, lit, 0.5)], [0.16, top], [1, low]]} /></defs>
      {Array.from({ length: 96 }, (_, i) => { const x = i * 4.350 + r() * 3; return blade(x, edge(x) + 5, 9 + r() * 13, r() * 8 - 4, mix(low, line, 0.15 + r() * 0.35), 1.300); })}
      <path d={`M0 232V${n(edge(0))}${Array.from({ length: 24 }, (_, i) => `L${n((i + 1) * 17.250)} ${n(edge((i + 1) * 17.250))}`).join("")}V232Z`} fill="url(#m)" />
      {Array.from({ length: 84 }, (_, i) => { const x = i * 5 + r() * 4; return blade(x, edge(x) + 9 + r() * 4, 8 + r() * 9, r() * 8 - 4, mix(top, lit, r() * 0.7), 1.200); })}
      {Array.from({ length: 58 }, (_, i) => { const x = r() * 414, y = 46 + r() * 180; return <g key={`t${i}`} opacity=".7">{[-3, 0, 3].map((k) => blade(x + k, y, 6 + r() * 6, k * 1.200 + r() * 2 - 1, k ? mix(top, line, 0.35) : mix(top, lit, 0.6), 0.900))}</g>; })}
      {flower(24, 118, 1.150, "daisy")}{flower(42, 134, 0.9, "daisy")}{flower(156, 128, 1, "lupin")}{flower(136, 146, 0.850, "daisy")}{flower(266, 134, 1.050, "poppy")}{flower(284, 150, 0.8, "lupin")}{flower(376, 122, 1.050, "poppy")}{flower(396, 138, 0.950, "daisy")}{flower(190, 40, 0.7, "poppy")}{flower(232, 34, 0.7, "lupin")}{flower(208, 48, 0.6, "daisy")}
    </>
  );
}
/** Two posts and the thread the lanterns are hung on, 270 by 116. */
export function PostsArt() {
  return (
    <>
      <defs><linearGradient id="w" x1="0" x2="1" y1="0" y2="0">{[[0, "#6e3f1f"], [0.3, "#d39b67"], [0.55, "#b57846"], [1, "#5d3216"]].map(([o, k]) => <stop key={o} offset={o} stopColor={k} />)}</linearGradient><Metal id="g" /></defs>
      {[16.500, 253.500].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="113" rx="11" ry="3" fill="#1d3a2c" opacity=".35" />
          <path d={`M${x - 4.800} 14H${x + 4.800}L${x + 5.600} 112Q${x} 115 ${x - 5.600} 112Z`} fill="url(#w)" stroke="#4a2511" strokeWidth="1.300" strokeLinejoin="round" />
          <path d={`M${x - 1.500} 34C${x - 0.5} 50 ${x - 2.500} 66 ${x - 1} 92M${x + 2} 24C${x + 1} 40 ${x + 3} 52 ${x + 1.800} 70`} stroke="#5d3216" strokeWidth=".8" strokeOpacity=".7" fill="none" strokeLinecap="round" />
          <path d={`M${x - 6.500} 19H${x + 6.500}V26H${x - 6.500}Z`} fill="#e23c5b" stroke="#7d1230" strokeWidth="1" /><path d={`M${x - 6} 21.500H${x + 6}M${x - 6} 23.700H${x + 6}`} stroke="#ff9dad" strokeWidth=".7" />
          <circle cx={x} cy="9.500" r="7" fill="url(#g)" stroke={GOLD.deep} strokeWidth="1.200" /><circle cx={x - 2.200} cy="7" r="1.900" fill="#fff" opacity=".9" />
          {[[-7, 6, -3], [-4, 9, -1], [6, 8, 3], [8, 5, 4]].map(([dx, h, k]) => <path key={dx} d={`M${x + dx - 1} 114Q${x + dx} ${114 - h * 0.6} ${x + dx + k} ${114 - h}Q${x + dx + 1} ${114 - h * 0.5} ${x + dx + 1} 114Z`} fill="#4f8a5b" />)}
        </g>
      ))}
      <path d="M22 24C82 46 188 46 248 24" stroke="#5e0f24" strokeWidth="2.600" strokeOpacity=".3" fill="none" transform="translate(0 1.600)" /><path d="M22 24C82 46 188 46 248 24" stroke="#d62c4e" strokeWidth="2.200" fill="none" /><path d="M22 23.600C82 45.600 188 45.600 248 23.600" stroke="#ffb0bd" strokeWidth=".8" strokeDasharray="2 2.200" fill="none" />
    </>
  );
}
/** What a golden one sometimes carries: a coin with a capsule struck on it. */
export function CoinArt() {
  return (
    <>
      <defs><Metal id="g" /><Metal id="gi" x1={0.9} y1={1} x2={0.1} y2={0} /></defs>
      <ellipse cx="38" cy="70" rx="27" ry="3" fill="#3a1206" opacity=".16" />
      <circle cx="37" cy="39" r="32" fill={GOLD.deep} />{Array.from({ length: 40 }, (_, i) => <path key={i} d={`M${n(37 + Math.sin(i / 40 * 6.283) * 32)} ${n(37 - Math.cos(i / 40 * 6.283) * 32)}v3`} stroke={GOLD.mid} strokeWidth="1" />)}
      <circle cx="37" cy="35" r="32" fill="url(#g)" stroke={GOLD.deep} strokeWidth="1.500" />
      <circle cx="37" cy="35" r="26" fill="url(#gi)" stroke={GOLD.low} strokeWidth="1.300" /><circle cx="37" cy="35.800" r="26" fill="none" stroke={GOLD.lit} strokeWidth=".9" />
      {Array.from({ length: 24 }, (_, i) => <circle key={i} cx={n(37 + Math.sin(i / 24 * 6.283) * 22.500)} cy={n(35 - Math.cos(i / 24 * 6.283) * 22.500)} r="1" fill={GOLD.low} />)}
      <circle cx="37.600" cy="36.400" r="15" fill={GOLD.deep} opacity=".55" /><path d="M22 35a15 15 0 0 1 30 0Z" fill={GOLD.lit} stroke={GOLD.deep} strokeWidth="1.300" strokeLinejoin="round" /><path d="M22 35h30a15 15 0 0 1-30 0Z" fill="#e8315a" stroke={GOLD.deep} strokeWidth="1.300" strokeLinejoin="round" />
      <path d="M26.500 40A11 11 0 0 0 36 46.500" stroke="#ffb0bd" strokeWidth="1.800" strokeLinecap="round" fill="none" /><path d="M26 31A11.500 11.500 0 0 1 34 23.500" stroke="#fff" strokeWidth="2.200" strokeLinecap="round" fill="none" />
      <path d="M12 26C15 18 21 12 29 9.500" stroke="#fff" strokeWidth="2.600" strokeOpacity=".9" strokeLinecap="round" fill="none" /><Glint x={59} y={17} r={6} />
    </>
  );
}
