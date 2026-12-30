// The capsule machine's charms (ids match server/content/luck.js CHARMS): enamel, glass, porcelain and gold like the others
// (_solo/charms.jsx), and each hangs from a little ring, so they read as charms rather than stickers. 100 × 100.
import { mix } from "../../artsy/bouquet/colour.js";
import { CHARM, Enamel, Fall, GOLD, Glint, HEART, Metal, Pearl, Round, SILVER, Stone, TAU, Under, at, n, poly, rounded } from "../../_solo/charms.jsx";
import { Painted } from "../../_solo/paint.jsx";

const put = (x, y, k, more = "") => `translate(${x} ${y}) scale(${k})${more}`;
const Ring = ({ m = GOLD, y = 9 }) => (
  <>
    <defs><Metal id="ring" m={m} /></defs>
    <circle cx="50" cy={y} r="6.200" fill="none" stroke={m.deep} strokeWidth="4.600" />
    <circle cx="50" cy={y} r="6.200" fill="none" stroke="url(#ring)" strokeWidth="2.900" />
    <path d={`M46 ${y - 4}A6.200 6.200 0 0 1 51 ${y - 6}`} stroke="#fff" strokeWidth="1.300" strokeLinecap="round" fill="none" />
  </>
);
/** The little loop on the charm itself that the ring goes through. */
const Loop = ({ y = 17, m = GOLD }) => <path d={`M45.500 ${y + 5}V${y}Q45.500 ${y - 4.500} 50 ${y - 4.500}T54.500 ${y}V${y + 5}Z`} fill={m.mid} stroke={m.deep} strokeWidth="1.300" />;
const Face = ({ x = 50, y = 58, wide = 9, c = "#4a2438", asleep = false }) => (
  <>
    {[-1, 1].map((k) => (asleep ? <path key={k} d={`M${x + k * wide - 3.400} ${y}q3.400 3.600 6.800 0`} stroke={c} strokeWidth="1.900" strokeLinecap="round" fill="none" /> : <g key={k}><ellipse cx={x + k * wide} cy={y} rx="2.900" ry="3.500" fill={c} /><circle cx={x + k * wide - 0.900} cy={y - 1.300} r="1.100" fill="#fff" /></g>))}
    <path d={`M${x - 3.600} ${y + 5}q1.800 2.600 3.600 0q1.800 2.600 3.600 0`} stroke={c} strokeWidth="1.700" strokeLinecap="round" fill="none" />
    {[-1, 1].map((k) => <ellipse key={k} cx={x + k * (wide + 6)} cy={y + 5.500} rx="4" ry="2.500" fill="#ff7d95" opacity="0.5" />)}
  </>
);
/** A ball of coloured glass. */
const Ball = ({ x, y, r, c, id }) => (
  <>
    <defs><Round id={id} cx={0.36} cy={0.3} r={0.8} stops={[[0, mix(c, "#ffffff", 0.6)], [0.35, c], [0.78, mix(c, "#5a0526", 0.5)], [1, mix(c, "#ff9db4", 0.35)]]} /></defs>
    <circle cx={x + 1.400} cy={y + 2.400} r={r} fill="#4c1f3f" opacity="0.22" />
    <circle cx={x} cy={y} r={r} fill={`url(#${id})`} stroke={mix(c, "#3d0220", 0.7)} strokeWidth="1.200" />
    <path d={`M${n(x - r * 0.7)} ${n(y + r * 0.4)}A${n(r * 0.86)} ${n(r * 0.86)} 0 0 0 ${n(x + r * 0.75)} ${n(y + r * 0.3)}`} stroke="#ffd9e2" strokeOpacity="0.5" strokeWidth={n(r * 0.14)} strokeLinecap="round" fill="none" />
    <ellipse cx={n(x - r * 0.36)} cy={n(y - r * 0.42)} rx={n(r * 0.3)} ry={n(r * 0.19)} transform={`rotate(-36 ${n(x - r * 0.36)} ${n(y - r * 0.42)})`} fill="#fff" opacity="0.95" />
  </>
);
const star = (x, y, a, b, round = 5) => rounded(Array.from({ length: 10 }, (_, i) => at((i * TAU) / 10, i % 2 ? b : a, x, y)), [round, round * 0.6]);
const Little = ({ d, c, line, id }) => (<><defs><Fall id={id} stops={[[0, mix(c, "#ffffff", 0.55)], [0.5, c], [1, mix(c, "#0c3a2a", 0.45)]]} /></defs><path d={d} fill={GOLD.deep} stroke={GOLD.deep} strokeWidth="3.600" strokeLinejoin="round" /><path d={d} fill={`url(#${id})`} stroke={GOLD.mid} strokeWidth="1.900" strokeLinejoin="round" />{line && <path d={line} stroke={mix(c, "#ffffff", 0.7)} strokeWidth="0.900" fill="none" strokeLinecap="round" />}</>);

const { bow: Bow } = CHARM;
const ART = {
  "ribbon-heart": () => (
    <>
      <Ring /><Loop y={19} />
      <g transform={put(8, 14, 0.84)}><Enamel d={HEART} id="a" c="#ff7dab" gloss="M20.500 38C20 27 26.500 21 34 21C41 21.500 45 27 46.500 33C38 31 27.500 34 22.500 46C21.200 43 20.600 41 20.500 38Z">
        {[[30, 58, 3], [64, 60, 3.4], [50, 72, 2.6], [74, 42, 2.8], [44, 50, 2.4]].map(([x, y, k]) => <path key={x} d={HEART} transform={put(x - k, y - k, k * 0.045)} fill="#fff" opacity="0.42" />)}
      </Enamel></g>
      <g transform={put(27, 12, 0.46)}><Bow c="#b28bf2" /></g>
    </>
  ),
  "star-bead": () => (
    <>
      <Ring /><Loop y={18} />
      <Enamel d={star(50, 57, 38, 19.500, 8)} id="a" c="#ffbf3a" shade="#a34a06" gloss="M48 26C44 34 42 40 38 45C32 47 25 47 19 49C27 38 38 30 48 26Z">
        <path d={Array.from({ length: 10 }, (_, i) => { const [x, y] = at((i * TAU) / 10, i % 2 ? 18 : 36, 50, 57); return `M50 57L${n(x)} ${n(y)}`; }).join("")} stroke="#fff3c4" strokeWidth="1.100" strokeOpacity="0.8" />
        {[0, 1, 2, 3, 4].map((i) => { const [x, y] = at((i * TAU) / 5, 24, 50, 57); return <circle key={i} cx={n(x)} cy={n(y)} r="1.700" fill="#fff" opacity="0.85" />; })}
      </Enamel>
      <Pearl x={50} y={57} r={8} id="p" c="#fff0f6" />
    </>
  ),
  "moon-button": () => (
    <>
      <Ring m={SILVER} /><Loop y={18} m={SILVER} />
      <Enamel d="M50 23A35 35 0 1 1 49.900 23Z" id="a" c="#b79bf0" m={SILVER} shade="#3a1f86" rim={5.4} gloss="M24 50C25 37 36 29 50 28.500C41 34 34 41 32 52C28 53 25 52.500 24 50Z">
        <circle cx="50" cy="58" r="26" fill="none" stroke="#5b3fae" strokeOpacity="0.45" strokeWidth="2.400" />
        <circle cx="50" cy="58.800" r="26" fill="none" stroke="#f1e8ff" strokeOpacity="0.8" strokeWidth="1.100" />
        <circle cx="50" cy="58" r="22.500" fill="#fff" opacity="0.1" />
      </Enamel>
      <defs><Fall id="shell" stops={[[0, "#ffffff"], [0.3, "#fff0d6"], [0.6, "#e5f3ff"], [1, "#e9c9ff"]]} /></defs>
      <path d="M60 41C51 42 44 49.500 44 58.500C44 68 51.500 75 61 75C64.500 75 67.500 74 70 72.500C66 79 58.500 81 51 79C41.500 76.500 35 68 36 57.500C37 47.500 47 39.500 60 41Z" transform="translate(-1.500 -1)" fill="url(#shell)" stroke="#5b3fae" strokeWidth="1" />
      {[[60, 53], [60, 65]].map(([x, y]) => <g key={y}><circle cx={x} cy={y} r="3.400" fill="#33186f" /><path d={`M${x - 3} ${y + 1.600}A3.400 3.400 0 0 0 ${x + 3} ${y + 1.600}`} stroke="#fff" strokeOpacity="0.7" strokeWidth="1" fill="none" /></g>)}
      <path d="M60 53V65M61.500 53.500V65" stroke="#e23556" strokeWidth="1.900" strokeLinecap="round" />
    </>
  ),
  strawberry: () => (
    <>
      <Ring /><Loop y={18} />
      <Enamel d="M50 94C33 88 18.500 68 19 47C19.500 34 34 29.500 50 32C66 29.500 80.500 34 81 47C81.500 68 67 88 50 94Z" id="a" c="#f23c58" shade="#7a0726" gloss="M25 52C24.500 42 31 37.500 41 38C35 43 31.500 50 32 60C28 60.500 25.200 57 25 52Z">
        {[[34, 52], [47, 47], [61, 50], [73, 54], [28, 64], [41, 62], [55, 63], [68, 66], [37, 75], [50, 77], [61, 78], [48, 88]].map(([x, y]) => <g key={`${x}${y}`}><ellipse cx={x + 0.500} cy={y + 0.900} rx="2" ry="2.900" fill="#7a0726" opacity="0.6" /><ellipse cx={x} cy={y} rx="1.500" ry="2.300" fill="#ffdf83" /><circle cx={x - 0.400} cy={y - 0.900} r="0.500" fill="#fff" /></g>)}
      </Enamel>
      <Little id="l" c="#57b862" d="M50 31C44 41 35 44 25 40C28 32 35 27 44 27.500L50 24L56 27.500C65 27 72 32 75 40C65 44 56 41 50 31Z" line="M47 30C41 35 35 38 29 38M53 30C59 35 65 38 71 38" />
      <Little id="k" c="#6fcf74" d="M50 28C54.500 34 55 41 50 48C45 41 45.500 34 50 28Z" line="M50 31V44" />
    </>
  ),
  cloud: () => (
    <>
      <Ring m={SILVER} /><Loop y={26} m={SILVER} />
      <path d="M50 15v8" stroke={SILVER.mid} strokeWidth="2" />
      <Enamel d="M27 80C14 81 7 71 11 61.500C13.500 55 20 52 26 53.500C25 39 36 30 49 31.500C59 32.500 66 39 68 47.500C79 45 90 52 91 62C92 72 85 80 74 80Z" id="a" c="#dcebff" m={SILVER} shade="#5f7fd0" gloss="M30 53C30 41 38 35.500 49 36C41 40 37 46 37 55C33 56.500 30.500 55.500 30 53Z">
        <path d="M8 74C22 66 34 76 50 74C66 72 78 68 94 74V90H8Z" fill="#9db9ff" opacity="0.4" />
        <path d="M58 47C64 45 69 48 71 53M20 62C22 58 26 57 30 58" stroke="#fff" strokeWidth="2.600" strokeLinecap="round" fill="none" opacity="0.9" />
      </Enamel>
      <Face x={50} y={62} wide={11} asleep c="#3f4d8a" />
      {[[32, "#7fa8ff"], [50, "#ff9ec0"], [68, "#7fa8ff"]].map(([x, c], i) => <g key={x}><path d={`M${x} 82v${i === 1 ? 7 : 4}`} stroke={SILVER.low} strokeWidth="1.200" /><path d={`M${x} ${i === 1 ? 86 : 83.500}c3 4 3.600 5.600 3.600 7.200a3.600 3.600 0 0 1-7.200 0c0-1.600 .6-3.200 3.600-7.200Z`} fill={c} stroke={SILVER.deep} strokeWidth="0.800" /><circle cx={x - 1.200} cy={i === 1 ? 92 : 89.500} r="0.900" fill="#fff" /></g>)}
    </>
  ),
  mushroom: () => (
    <>
      <Ring /><Loop y={18} />
      <defs><Fall id="stem" x1={0} y1={0} x2={1} y2={0.2} stops={[[0, "#fff8ea"], [0.4, "#fff1d6"], [0.8, "#e6c49a"], [1, "#f5ddb8"]]} /></defs>
      <Under d="M39 58L35 87C41 95 59 95 65 87L61 58Z" />
      <path d="M39 58L35 87C41 95 59 95 65 87L61 58Z" fill="url(#stem)" stroke={GOLD.deep} strokeWidth="1.600" strokeLinejoin="round" />
      <path d="M41 66C46 70 54 70 59 66" stroke="#a8764a" strokeWidth="5" strokeOpacity="0.3" fill="none" />
      <path d="M36.500 80C44 85 56 85 63.500 80" stroke="#c99e6d" strokeWidth="1" strokeOpacity="0.7" fill="none" />
      <Enamel d="M13 58C12 37 29 22 50 22C71 22 88 37 87 58C76 66.500 24 66.500 13 58Z" id="a" c="#b974e6" shade="#4a0f86" gloss="M20 50C21 38 31 30 44 28.500C36 34 31 41 30 51C25.500 53 21 53 20 50Z" />
      <path d="M16 59C30 65 70 65 84 59" stroke={GOLD.pale} strokeWidth="1.200" strokeOpacity="0.8" fill="none" />
      {[[36, 43, 5.600], [57, 34, 4.600], [68, 50, 5], [48, 54, 3.400], [26, 54, 2.800], [76, 39.500, 2.600]].map(([x, y, r], i) => <Pearl key={x} x={x} y={y} r={r} id={`p${i}`} />)}
    </>
  ),
  cherries: () => (
    <>
      <Ring />
      <path d="M50 16C46 34 36 48 28 60M50 16C54 34 62 48 70 58" stroke={GOLD.deep} strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M50 16C46 34 36 48 28 60M50 16C54 34 62 48 70 58" stroke={GOLD.pale} strokeWidth="2" fill="none" strokeLinecap="round" />
      <Little id="l" c="#4fb768" d="M51 20C60 12 74 13 84 23C73 33 59 32 51 20Z" line="M54 20.500C62 21 72 22 80 23M62 21L66 16.500M70 22L74 17.500M63 21.500L66 27M71 22.500L74 27" />
      <Ball x={28} y={74} r={18} c="#ee2f55" id="b1" />
      <Ball x={71} y={73} r={18} c="#f04668" id="b2" />
      {[[28, 57.500], [71, 56.500]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="5" ry="2.200" fill={GOLD.mid} stroke={GOLD.deep} strokeWidth="1" />)}
    </>
  ),
  lilac: () => {
    const spots = [[50, 28], [40, 34], [60, 34], [33, 44], [47, 43], [62, 45], [29, 55], [42, 55], [56, 55], [70, 55], [36, 66], [50, 66], [63, 66], [44, 77], [56, 77], [50, 87]];
    return (
      <>
        <Ring /><Loop y={18} />
        <Little id="l" c="#4fae66" d="M46 33C31 33 16 41 11 56C27 59 42 51 46 33Z" line="M43 36C33 42 23 49 15 54" />
        <Little id="k" c="#5fbd72" d="M54 33C69 33 84 41 89 56C73 59 58 51 54 33Z" line="M57 36C67 42 77 49 85 54" />
        <defs>{["#a06be6", "#bd8df5", "#8a5ad8"].map((c, i) => <Round key={c} id={`f${i}`} cx={0.4} cy={0.35} r={0.75} stops={[[0, mix(c, "#ffffff", 0.55)], [0.55, c], [1, mix(c, "#33107a", 0.45)]]} />)}</defs>
        {spots.map(([x, y], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${(i * 37) % 90})`}>
            <path d="M0 0C-5 -4 -5 -10 0 -10.500C5 -10 5 -4 0 0C4 -5 10 -5 10.500 0C10 5 4 5 0 0C5 4 5 10 0 10.500C-5 10 -5 4 0 0C-4 5 -10 5 -10.500 0C-10 -5 -4 -5 0 0Z" transform="translate(.8 1.400)" fill="#2d0b66" opacity="0.3" />
            <path d="M0 0C-5 -4 -5 -10 0 -10.500C5 -10 5 -4 0 0C4 -5 10 -5 10.500 0C10 5 4 5 0 0C5 4 5 10 0 10.500C-5 10 -5 4 0 0C-4 5 -10 5 -10.500 0C-10 -5 -4 -5 0 0Z" fill={`url(#f${i % 3})`} stroke="#4b2399" strokeWidth="0.800" strokeLinejoin="round" />
            <path d="M0 -2V-8M2 0H8M0 2V8M-2 0H-8" stroke="#efe0ff" strokeWidth="0.700" strokeOpacity="0.7" />
            <circle r="2" fill={GOLD.pale} stroke={GOLD.deep} strokeWidth="0.700" />
          </g>
        ))}
      </>
    );
  },
  candy: () => (
    <>
      <Ring /><path d="M50 15v13" stroke={GOLD.low} strokeWidth="2" /><Loop y={31} />
      <defs><Fall id="w" x1={0} y1={0} x2={0.4} y2={1} stops={[[0, "#f1e2ff"], [0.4, "#c79bf7"], [1, "#7d49cc"]]} /><Round id="c" stops={[[0, "#fff", 0.75], [0.35, "#fff", 0.1], [0.75, "#7a0b45", 0.12], [1, "#7a0b45", 0.42]]} /><clipPath id="cc"><circle cx="50" cy="58" r="24" /></clipPath></defs>
      {[1, -1].map((k) => (
        <g key={k} transform={k < 0 ? "matrix(-1 0 0 1 100 0)" : undefined}>
          <path d="M30 57C21 50 14 42 5 38C7 45 7 49 3 53C7 57 7 61 3 65C7 69 7 73 5 79C14 74 21 67 30 60Z" fill="url(#w)" stroke="#5b2f9f" strokeWidth="1.400" strokeLinejoin="round" />
          <path d="M28 58C20 53 13 48 8 45M28 58.500H6M28 59.500C20 64 13 69 8 73" stroke="#5b2f9f" strokeWidth="0.900" strokeOpacity="0.55" fill="none" />
          <path d="M27 56C20 50 14 45 9 42" stroke="#fff" strokeWidth="1.500" strokeOpacity="0.8" fill="none" strokeLinecap="round" />
          <path d="M29 52C27 56 27 61 29 65" stroke={GOLD.mid} strokeWidth="3" strokeLinecap="round" fill="none" />
        </g>
      ))}
      <circle cx="51.500" cy="61" r="24.500" fill="#4c1f3f" opacity="0.2" />
      <g clipPath="url(#cc)">
        <circle cx="50" cy="58" r="24" fill="#ff7aa8" />
        {Array.from({ length: 6 }, (_, i) => <path key={i} d="M50 58C46 48 50 38 62 30L74 36C62 40 56 48 50 58Z" transform={`rotate(${i * 60} 50 58)`} fill="#fff6f2" />)}
      </g>
      <circle cx="50" cy="58" r="24" fill="url(#c)" stroke="#8a1246" strokeWidth="1.400" />
      <ellipse cx="41" cy="46" rx="7.500" ry="4.400" transform="rotate(-34 41 46)" fill="#fff" opacity="0.92" />
    </>
  ),
  bunny: () => (
    <>
      <Ring /><Loop y={26} /><path d="M50 15v8" stroke={GOLD.low} strokeWidth="2" />
      <Enamel d="M35 46C27 34 23 17 31 14C39 12 44 28 45 41C48 40.300 52 40.300 55 41C56 28 61 12 69 14C77 17 73 34 65 46C76 50 82 58 81 69C79.500 84 66 91 50 91C34 91 20.500 84 19 69C18 58 24 50 35 46Z" id="a" c="#fff3f3" shade="#c58aa6" gloss="M25 66C25 56 32 50 43 48C37 54 34 60 34 69C29.500 71 25.500 70 25 66Z">
        <path d="M34 20C31 27 34 37 38 43C41 38 39 22 34 20ZM66 20C69 27 66 37 62 43C59 38 61 22 66 20Z" fill="#ff9dbb" stroke={GOLD.mid} strokeWidth="0.900" />
        <path d="M20 80C34 72 66 72 80 80V95H20Z" fill="#f4b8cf" opacity="0.3" />
      </Enamel>
      <Face y={68} wide={13} />
    </>
  ),
  bear: () => (
    <>
      <Ring /><Loop y={20} />
      <Enamel d="M29 35C20 38 12 30 16 22C20 14 32 14 36 23C45 20 55 20 64 23C68 14 80 14 84 22C88 30 80 38 71 35C81 42 86 52 85 63C83.500 81 68 91 50 91C32 91 16.500 81 15 63C14 52 19 42 29 35Z" id="a" c="#d79a63" shade="#5e2b0c" gloss="M22 58C22 45 31 36 45 33C37 40 33 48 33 59C27.500 61.500 22.500 61 22 58Z">
        <circle cx="25" cy="26" r="5" fill="#ffd0c4" stroke={GOLD.mid} strokeWidth="1" /><circle cx="75" cy="26" r="5" fill="#ffd0c4" stroke={GOLD.mid} strokeWidth="1" />
        <ellipse cx="50" cy="72" rx="17" ry="13" fill="#fff0dd" stroke={GOLD.mid} strokeWidth="1" />
      </Enamel>
      {[34, 66].map((x) => <g key={x}><ellipse cx={x} cy="55" rx="3.600" ry="4.300" fill="#3d1a0a" /><circle cx={x - 1.100} cy="53.300" r="1.300" fill="#fff" /><ellipse cx={x < 50 ? 27 : 73} cy="65" rx="4.600" ry="3" fill="#ff7d86" opacity="0.5" /></g>)}
      <path d="M44 65.500C46 63 54 63 56 65.500C56 69 52.500 71 50 71.500C47.500 71 44 69 44 65.500Z" fill="#3d1a0a" /><ellipse cx="48" cy="65.800" rx="1.900" ry="1" fill="#fff" opacity="0.85" />
      <path d="M50 71.500V74.500C49 77.500 45 78 43.500 76M50 74.500C51 77.500 55 78 56.500 76" stroke="#3d1a0a" strokeWidth="1.600" strokeLinecap="round" fill="none" />
    </>
  ),
  "key-heart": () => (
    <>
      <Ring /><Loop y={18} />
      <defs><Metal id="g" /><Metal id="h" x1={0} y1={0} x2={1} y2={0} /></defs>
      <path d="M46 56H54V96H46ZM54 76H68V83H63V80H60V83H54ZM54 87H66V95H61V92H54Z" transform="translate(1.500 2.500)" fill="#4c1f3f" opacity="0.2" />
      <path d="M54 75H68V83H63.500V80H60V83H54ZM54 86H66V95H61.500V91.500H54Z" fill="url(#g)" stroke={GOLD.deep} strokeWidth="1.400" strokeLinejoin="round" />
      <path d="M46 54H54V95Q50 98 46 95Z" fill="url(#h)" stroke={GOLD.deep} strokeWidth="1.400" />
      {[61, 66].map((y) => <path key={y} d={`M43.500 ${y}H56.500`} stroke={GOLD.deep} strokeWidth="4.200" strokeLinecap="round" />)}
      {[61, 66].map((y) => <path key={y} d={`M43.500 ${y}H56.500`} stroke={GOLD.pale} strokeWidth="2.200" strokeLinecap="round" />)}
      <g transform={put(21, 12, 0.58)}>
        <Under d={HEART} />
        <path d={HEART} fill={GOLD.deep} stroke={GOLD.deep} strokeWidth="15" strokeLinejoin="round" />
        <path d={HEART} fill="none" stroke="url(#g)" strokeWidth="11.500" strokeLinejoin="round" />
        <path d={HEART} fill="none" stroke={GOLD.lit} strokeWidth="1.800" strokeDasharray="60 20 30 400" transform="translate(-2.400 -3)" />
        <Enamel d={HEART} id="a" c="#ff4f7d" rim={2} gloss="M20.500 38C20 27 26.500 21 34 21C41 21.500 45 27 46.500 33C38 31 27.500 34 22.500 46C21.200 43 20.600 41 20.500 38Z" />
      </g>
      <Glint x={33} y={26} r={6} />
    </>
  ),
  "music-note": () => (
    <>
      <Ring /><Loop y={18} />
      <Enamel d="M38 32L78 22Q82 21 82 25V70C82 79 74 85 65.500 84C57 83 54 75 59 69C62.500 65 68.500 63.500 73.500 65V42L46.500 49V80C46.500 89 38.500 95 30 94C21.500 93 18.500 85 23.500 79C27 75 33 73.500 38 75Z" id="a" c="#9a6cf0" shade="#2b0f7a" gloss="M42 35L76 26.500V30C63 33 52 36 43 40Z">
        <path d="M38 46L82 35M38 42L82 31" stroke="#e6d6ff" strokeWidth="1.100" strokeOpacity="0.75" />
        <ellipse cx="28" cy="80" rx="5" ry="2.600" transform="rotate(-24 28 80)" fill="#fff" opacity="0.7" /><ellipse cx="63.500" cy="70.500" rx="5" ry="2.600" transform="rotate(-24 63.500 70.500)" fill="#fff" opacity="0.7" />
      </Enamel>
      <Stone x={33} y={85} r={3} c="#ff6d9d" id="s1" /><Stone x={69} y={75} r={3} c="#ff6d9d" id="s2" />
    </>
  ),
  shell: () => {
    const rim = Array.from({ length: 9 }, (_, i) => at((i - 4) * 0.29, 60, 50, 88));
    const d = `M43 88L${n(rim[0][0])} ${n(rim[0][1])}${rim.slice(1).map(([x, y], i) => { const [a, b] = at((i - 3.5) * 0.29, 70, 50, 88); return `Q${n(a)} ${n(b)} ${n(x)} ${n(y)}`; }).join("")}L57 88Q50 91 43 88Z`;
    return (
      <>
        <Ring /><Loop y={25} />
        <g transform={put(9, 13, 0.82)}>
        <Enamel d={d} id="a" c="#ffb3c9" shade="#a03a72" gloss="M12 56C17 44 27 35 40 31C32 40 29 49 30 60C24 63 14 62 12 56Z">
          {rim.map(([x, y], i) => <g key={i}><path d={`M${50 + (i - 4) * 0.900} 88Q${n((x + 50) / 2 + (i - 4) * 2)} ${n((y + 88) / 2)} ${n(x)} ${n(y)}`} stroke="#b04a7f" strokeOpacity="0.55" strokeWidth="1.700" fill="none" /><path d={`M${51.200 + (i - 4) * 0.900} 88Q${n((x + 50) / 2 + (i - 4) * 2 + 1.500)} ${n((y + 88) / 2)} ${n(x + 1.700)} ${n(y + 0.500)}`} stroke="#fff" strokeOpacity="0.75" strokeWidth="1.300" fill="none" /></g>)}
          {[24, 37, 48].map((r) => <path key={r} d={`M${n(at(-1.14, r, 50, 88)[0])} ${n(at(-1.14, r, 50, 88)[1])}A${r} ${r} 0 0 1 ${n(at(1.14, r, 50, 88)[0])} ${n(at(1.14, r, 50, 88)[1])}`} stroke={r === 37 ? "#fff3d6" : "#e87aa6"} strokeWidth={r === 37 ? 4 : 2.600} strokeOpacity="0.35" fill="none" />)}
        </Enamel>
        <path d="M36 88C38 82 62 82 64 88C62 95 38 95 36 88Z" fill="#ffd9e4" stroke={GOLD.deep} strokeWidth="1.400" />
        <Pearl x={50} y={84} r={8.500} id="p" />
        </g>
      </>
    );
  },
  teacup: () => (
    <>
      <Ring />
      <path d="M18 41C22 26 36 17 50 15C62 17 74 26 78 41" stroke={GOLD.deep} strokeWidth="2.600" fill="none" /><path d="M18 41C22 26 36 17 50 15C62 17 74 26 78 41" stroke={GOLD.pale} strokeWidth="1.500" strokeDasharray="2 1.200" fill="none" />
      <defs>
        <Fall id="cup" x1={0} y1={0} x2={1} y2={0.35} stops={[[0, "#ffffff"], [0.45, "#f3fbf8"], [0.8, "#b9ddd4"], [1, "#e4f5f0"]]} /><Metal id="g" x1={0} y1={0} x2={1} y2={0} />
        <Fall id="tea" x1={0} y1={0} x2={1} y2={0.6} stops={[[0, "#8f4a1c"], [0.5, "#c97a35"], [1, "#e6a45a"]]} />
      </defs>
      <ellipse cx="49" cy="90" rx="38" ry="8" fill="#4c1f3f" opacity="0.18" />
      <ellipse cx="48" cy="86" rx="37" ry="8" fill="url(#cup)" stroke="#5f8f86" strokeWidth="1.300" /><ellipse cx="48" cy="85.200" rx="34.500" ry="6.500" fill="none" stroke="url(#g)" strokeWidth="1.600" /><ellipse cx="48" cy="86" rx="20" ry="3.800" fill="#5f8f86" opacity="0.35" />
      <path d="M74 45C88 40 95 50 88 60C84 66 76 69 69 69" stroke="#5f8f86" strokeWidth="7" fill="none" strokeLinecap="round" /><path d="M74 45C88 40 95 50 88 60C84 66 76 69 69 69" stroke="#eefaf6" strokeWidth="4.600" fill="none" strokeLinecap="round" /><path d="M75 44C86 40.500 92 48 87.500 57" stroke="url(#g)" strokeWidth="1.300" fill="none" />
      <path d="M17 40H79C79 62 70 81 58 84H38C26 81 17 62 17 40Z" fill="url(#cup)" stroke="#5f8f86" strokeWidth="1.500" strokeLinejoin="round" />
      <path d="M24 48C26 62 31 73 38 79" stroke="#fff" strokeWidth="3.600" strokeLinecap="round" fill="none" />
      <ellipse cx="48" cy="40" rx="31" ry="7" fill="#f7fffc" stroke="#5f8f86" strokeWidth="1.300" /><ellipse cx="48" cy="41" rx="27.500" ry="5.200" fill="url(#tea)" stroke="#6b3514" strokeWidth="0.800" /><ellipse cx="38" cy="39.600" rx="9" ry="1.500" fill="#fff" opacity="0.5" /><ellipse cx="48" cy="40" rx="30" ry="6.300" fill="none" stroke="url(#g)" strokeWidth="1.700" />
      <path d="M36 66C40 70 46 71 50 70M62 62C60 67 55 70 50 70" stroke="#4f9f6a" strokeWidth="1.400" fill="none" /><path d="M34 63C37 61 41 63 41 67C37 68.500 34 66.500 34 63ZM65 60C66 64 63 67.500 59 67C59 63 61.500 60.500 65 60Z" fill="#6cc084" stroke="#3a7f52" strokeWidth="0.600" />
      {[[50, 62, 7]].map(([x, y, r]) => <g key={x}>{[0, 1, 2, 3, 4].map((i) => { const [a, b] = at((i * TAU) / 5, r * 0.62, x, y); return <circle key={i} cx={n(a)} cy={n(b)} r={n(r * 0.58)} fill={i % 2 ? "#ff8fb0" : "#f9709a"} stroke="#b32a5c" strokeWidth="0.600" />; })}<circle cx={x} cy={y} r="3.400" fill="#ffb3c9" stroke="#b32a5c" strokeWidth="0.600" /><path d={`M${x - 1.800} ${y + 0.500}a2 2 0 1 1 2.600 1.200`} stroke="#b32a5c" strokeWidth="0.700" fill="none" /></g>)}
    </>
  ),
  "crystal-heart": () => {
    const out = [[50, 30], [38, 19], [23, 21], [12, 36], [17, 56], [33, 77], [50, 94], [67, 77], [83, 56], [88, 36], [77, 21], [62, 19]], mid = [50, 52], inn = out.map(([x, y]) => [mid[0] + (x - mid[0]) * 0.55, mid[1] + (y - mid[1]) * 0.55]);
    const d = rounded(out, 3), L = [0.2, 0.75, 0.95, 0.8, 0.45, 0.05, -0.4, -0.3, -0.1, 0.35, 0.6, 0.5], c = "#7fb4f7";
    return (
      <>
        <Ring m={SILVER} /><path d="M50 15V28" stroke={SILVER.low} strokeWidth="2.200" />
        <defs><clipPath id="c"><path d={d} /></clipPath><Fall id="l" stops={[[0, "#fff", 0.55], [0.4, "#fff", 0], [0.8, "#2b2f9c", 0.16], [1, "#ffc4ef", 0.5]]} /></defs>
        <Under d={d} c="#24336b" />
        <path d={d} fill="#2f4a96" stroke="#2f4a96" strokeWidth="2.600" strokeLinejoin="round" />
        <g clipPath="url(#c)">
          {out.map((p, i) => { const j = (i + 1) % 12, l = L[i]; return <path key={i} d={poly([p, out[j], inn[j], inn[i]])} fill={l > 0 ? mix(c, "#ffffff", l * 0.9) : mix(c, "#2a3aa0", -l * 1.500)} />; })}
          {inn.map((p, i) => <path key={i} d={poly([p, inn[(i + 1) % 12], mid])} fill={[mix(c, "#ffffff", 0.85), mix(c, "#ffffff", 0.5), mix(c, "#ffd6f5", 0.6), mix(c, "#3a4fc0", 0.25)][(i * 5) % 4]} />)}
          <path d={out.map((p, i) => `M${n(p[0])} ${n(p[1])}L${n(inn[i][0])} ${n(inn[i][1])}L${mid[0]} ${mid[1]}`).join("") + poly(inn)} stroke="#fff" strokeOpacity="0.8" strokeWidth="0.800" fill="none" />
          <path d={d} fill="url(#l)" />
        </g>
        <Glint x={30} y={33} r={9} /><Glint x={66} y={66} r={5} o={0.9} />
      </>
    );
  },
  wing: () => {
    // Feathers in three rows, the long ones behind.
    const row = (count, long, wide, from, to, x, y, c, id) => Array.from({ length: count }, (_, i) => {
      const a = from + ((to - from) * i) / (count - 1), l = long * (1 - 0.34 * (i / (count - 1)));
      return <g key={`${id}${i}`} transform={`translate(${n(x + i * 1.500)} ${n(y + i * 3.200)}) rotate(${n(a)})`}><path d={`M0 0C${wide} ${-l * 0.3} ${wide} ${-l * 0.8} 0 ${-l}C${-wide} ${-l * 0.75} ${-wide * 0.8} ${-l * 0.3} 0 0Z`} transform="translate(1 1.600)" fill="#6a4a2a" opacity="0.25" /><path d={`M0 0C${wide} ${-l * 0.3} ${wide} ${-l * 0.8} 0 ${-l}C${-wide} ${-l * 0.75} ${-wide * 0.8} ${-l * 0.3} 0 0Z`} fill={`url(#${id})`} stroke={GOLD.low} strokeWidth="1.300" /><path d={`M0 ${-l * 0.1}V${-l * 0.88}`} stroke={c} strokeWidth="0.900" /><path d={`M${-wide * 0.35} ${-l * 0.35}C${-wide * 0.6} ${-l * 0.6} ${-wide * 0.4} ${-l * 0.8} ${-wide * 0.1} ${-l * 0.9}`} stroke="#fff" strokeWidth="1.300" strokeOpacity="0.9" fill="none" strokeLinecap="round" /></g>;
    });
    return (
      <>
        <Ring /><path d="M46 14C39 19 34 28 32 40" stroke={GOLD.low} strokeWidth="2.200" fill="none" /><g transform={put(10, 20, 0.8)}>
        <defs><Fall id="f1" x1={0} y1={0} x2={1} y2={1} stops={[[0, "#ffffff"], [0.6, "#eaf0ff"], [1, "#a9b9ea"]]} /><Fall id="f2" x1={0} y1={0} x2={1} y2={1} stops={[[0, "#ffffff"], [0.6, "#fff1f6"], [1, "#eeb3cc"]]} /><Fall id="f3" x1={0} y1={0} x2={1} y2={1} stops={[[0, "#fffdf5"], [0.6, "#ffeec2"], [1, "#e0ab4a"]]} /><Metal id="g" /></defs>
        {row(7, 70, 13, 48, 128, 22, 40, "#8fa3e0", "f1")}
        {row(6, 48, 11.500, 44, 128, 21, 41, "#e08bb0", "f2")}
        {row(5, 29, 10, 38, 126, 20, 42, "#c78a24", "f3")}
        <path d="M22 28C13 31 11 45 18 57C22 64 28 70 34 72C30 62 27 52 30 42C32 34 29 27 22 28Z" fill="url(#g)" stroke={GOLD.deep} strokeWidth="1.500" strokeLinejoin="round" />
        <Stone x={22.500} y={40} r={4} c="#ff6d9d" id="s" />
        </g>
      </>
    );
  },
  crescent: () => (
    <>
      <Ring /><Loop y={18} />
      <Enamel d="M60 20C36 17 15 35 15 58C15 80 33 95 54 93.500C67 92.500 78 85 83 74C67 79 50 68 49 50C48.500 38 52 28 60 20Z" id="a" c="#ffc845" shade="#a85208" gloss="M22 56C22 42 31 31 44 26C38 34 35.500 43 36 53C29.500 54 23.500 57 22 56Z">
        <path d="M30 88C24 80 21 70 22 60M40 92C31 85 27 74 28 62M52 93C42 88 35 78 34 66" stroke="#fff3c4" strokeWidth="0.900" strokeOpacity="0.6" fill="none" />
      </Enamel>
      <path d="M27.500 60q3.600 3.800 7.200 0" stroke="#6b3208" strokeWidth="2" strokeLinecap="round" fill="none" /><path d="M41 72.500q3 2.600 6.200 .4" stroke="#6b3208" strokeWidth="1.900" strokeLinecap="round" fill="none" /><ellipse cx="33" cy="70" rx="5" ry="3" fill="#ff6d7d" opacity="0.5" />
      <path d="M60 22C68 24 73 30 74 38" stroke={GOLD.deep} strokeWidth="1.900" fill="none" /><path d="M60 22C68 24 73 30 74 38" stroke={GOLD.pale} strokeWidth="1.100" strokeDasharray="1.700 1.100" fill="none" />
      <g><path d={star(74, 50, 13, 6.400, 3)} transform="translate(1.200 2)" fill="#4c1f3f" opacity="0.22" /><path d={star(74, 50, 13, 6.400, 3)} fill={GOLD.pale} stroke={GOLD.deep} strokeWidth="1.400" strokeLinejoin="round" /><path d={Array.from({ length: 10 }, (_, i) => { const [x, y] = at((i * TAU) / 10, i % 2 ? 5.500 : 11, 74, 50); return `M74 50L${n(x)} ${n(y)}`; }).join("")} stroke={GOLD.low} strokeWidth="0.700" strokeOpacity="0.7" /><Stone x={74} y={50} r={2.800} c="#5aa9f2" id="s" /></g>
    </>
  ),
};

export const CHARM_IDS = Object.keys(ART);
/** For looking at them one by one, and for the capsule that has one inside. */
export const Hanging = ({ id }) => (ART[id] ?? ART["star-bead"])();
export function CharmArt({ id, size = 48, className = "", now = false }) {
  return <Painted id={`hangs:${id}`} box={[0, 0, 100, 100]} width={size} className={`charm-art ${className}`} now={now}><Hanging id={id} /></Painted>;
}

/** An uncollected charm: its ring, and paper cut out where partner A will hang it. */
export function CharmShadow({ size = 48 }) {
  return (
    <svg className="charm-art charm-art--shadow" viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
      <circle cx="50" cy="9" r="6.200" fill="none" stroke="#c4aed2" strokeWidth="3.400" />
      <circle cx="50" cy="57" r="33" fill="#e9ddf2" />
      <path d="M17 57A33 33 0 0 1 83 57A34 34 0 0 0 17 57Z" fill="#c9b5da" />
      <circle cx="50" cy="57" r="33" fill="none" stroke="#bfa6d2" strokeWidth="2" strokeDasharray="5 5" />
      <text x="50" y="70" textAnchor="middle" fontSize="36" fontWeight="700" fill="#a78cbd" fontFamily="var(--font-hand), sans-serif">?</text>
    </svg>
  );
}
