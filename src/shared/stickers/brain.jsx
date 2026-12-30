// The quiet games' stickers: charm bracelet, embroidery hoop, red thread, sealed letter, paint chips, herbal tea. Art for paint.jsx, 100 by 100.
import { mix } from "../../world/play/games/artsy/bouquet/colour.js";
import { CHARM, Fall, GOLD, HEART, Metal, Round, dice, n } from "../../world/play/games/_solo/charms.jsx";
import { WoolArt } from "../../world/play/games/brain/red-thread/wool.jsx";
import { At, Heart, Leaf } from "./bits.jsx";
import { In, Own } from "./cut.jsx";

/** A chain with three charms on it. */
function Bracelet() {
  const links = Array.from({ length: 25 }, (_, i) => { const a = Math.PI * (0.02 + (0.96 * i) / 24); return [50 - Math.cos(a) * 43, 16 + Math.sin(a) * 36, Math.atan2(Math.cos(a) * 36, Math.sin(a) * 43) * 57.3]; });
  return (
    <>
      <defs><Metal id="m" /></defs>
      {links.map(([x, y, a], i) => <ellipse key={i} cx={n(x)} cy={n(y)} rx={i % 2 ? 3.900 : 3.500} ry={i % 2 ? 1.300 : 2.500} transform={`rotate(${n(a)} ${n(x)} ${n(y)})`} fill={i % 2 ? "url(#m)" : "none"} stroke={i % 2 ? GOLD.deep : GOLD.low} strokeWidth={i % 2 ? 0.8 : 1.9} />)}
      <circle cx="8" cy="13" r="4.200" fill="none" stroke={GOLD.deep} strokeWidth="3.200" /><circle cx="8" cy="13" r="4.200" fill="none" stroke={GOLD.mid} strokeWidth="1.900" /><circle cx="92" cy="13" r="4.200" fill="none" stroke={GOLD.deep} strokeWidth="3.200" /><circle cx="92" cy="13" r="4.200" fill="none" stroke={GOLD.mid} strokeWidth="1.900" />
      {[[19, 44], [50, 55], [81, 44]].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="3" fill="none" stroke={GOLD.deep} strokeWidth="2.600" /><circle cx={x} cy={y} r="3" fill="none" stroke={GOLD.pale} strokeWidth="1.300" /></g>)}
      <At x={2} y={44} s={0.350} turn={4}><Own id="a"><CHARM.moon /></Own></At><At x={64} y={45} s={0.350} turn={-3}><Own id="c"><CHARM.blossom c="#5aa6ee" /></Own></At><At x={29} y={54} s={0.430}><Own id="b"><CHARM.heart /></Own></At>
    </>
  );
}

/** A heart in cross-stitch, in its hoop. */
function Hoop() {
  const rows = [".XX..XX.", "XXXXXXXX", "XXXXXXXX", "XXXXXXXX", ".XXXXXX.", "..XXXX..", "...XX..."], r = dice(9), k = 5;
  const wood = "#7a4a24";
  return (
    <>
      <defs><Fall id="w" stops={[[0, "#f6d6a6"], [0.45, "#d9a266"], [1, "#9c673a"]]} /><Round id="l" cx={0.38} cy={0.32} r={0.8} stops={[[0, "#ffffff"], [0.65, "#fff8ee"], [1, "#ecd9c6"]]} /><Metal id="g" /><clipPath id="c"><circle cx="50" cy="56" r="33.500" /></clipPath></defs>
      <path d="M44 4.500H56V17H44Z" fill="url(#g)" stroke={GOLD.deep} strokeWidth="1.200" /><path d="M50 4V17" stroke={GOLD.deep} strokeWidth="1" /><path d="M36 9H44M56 9H60" stroke={GOLD.deep} strokeWidth="4" /><path d="M36 9H60" stroke={GOLD.mid} strokeWidth="2" /><ellipse cx="34.500" cy="9" rx="3.200" ry="4.700" fill="url(#g)" stroke={GOLD.deep} strokeWidth="1.100" />
      <circle cx="50" cy="56" r="38" fill="none" stroke={wood} strokeWidth="9.600" /><circle cx="50" cy="56" r="38" fill="none" stroke="url(#w)" strokeWidth="7" /><circle cx="50" cy="56" r="37" fill="none" stroke={wood} strokeWidth=".9" strokeOpacity=".7" /><path d="M16 42C22 28 34 20 47 19" stroke="#fff3d8" strokeWidth="1.700" fill="none" strokeLinecap="round" />
      <circle cx="50" cy="56" r="33.500" fill="url(#l)" stroke={wood} strokeWidth="1.300" />
      <g clipPath="url(#c)"><path d={Array.from({ length: 15 }, (_, i) => `M${15 + i * k} 20V92M12 ${21 + i * k}H88`).join("")} stroke="#d9c3b0" strokeWidth=".6" strokeOpacity=".7" /><path d="M17 50A33.500 33.500 0 0 1 77 36" stroke="#7a4a24" strokeOpacity=".25" strokeWidth="4.500" fill="none" /></g>
      {rows.map((row, y) => [...row].map((c, x) => {
        if (c !== "X") return null;
        const a = 30 + x * k, b = 39 + y * k, lit = x + y < 6, tone = mix(lit ? "#ff7d98" : "#e23c5e", "#a3153c", r() * 0.35);
        return <g key={`${x}${y}`}><path d={`M${a + 0.8} ${b + 4.200}L${a + 4.200} ${b + 0.8}`} stroke={mix(tone, "#5a0526", 0.45)} strokeWidth="2.100" strokeLinecap="round" /><path d={`M${a + 0.8} ${b + 0.8}L${a + 4.200} ${b + 4.200}`} stroke={mix(tone, "#5a0526", 0.4)} strokeWidth="2.500" strokeLinecap="round" /><path d={`M${a + 0.9} ${b + 0.8}L${a + 4.200} ${b + 4.100}`} stroke={tone} strokeWidth="1.700" strokeLinecap="round" /></g>;
      }))}
      {/* the needle, still on its thread */}
      <path d="M50 73.500C52 82 62 82 66 76S73 66 78 70" stroke="#d62c4e" strokeWidth="1.500" fill="none" strokeLinecap="round" /><path d="M60 84L83 64" stroke="#4f5d8c" strokeWidth="3.300" strokeLinecap="round" /><path d="M60.500 83.500L83 64" stroke="#eef3ff" strokeWidth="1.700" strokeLinecap="round" /><path d="M79.500 67L81.500 65.300" stroke="#4f5d8c" strokeWidth=".9" strokeLinecap="round" />
    </>
  );
}

/** A ball of red wool, and the end that has run off lies in a heart. */
function Thread() {
  const run = "M34 86C46 95 62 94 70 84C75 77 74 70 71 66C58 57 46 46 49 31C52 17 68 17 73 31C76 17 92 15 96 28C100 43 86 57 73 66";
  return (
    <>
      <path d={run} fill="none" stroke="#7d0f2e" strokeWidth="6.200" strokeLinecap="round" strokeLinejoin="round" /><path d={run} fill="none" stroke="#e6395a" strokeWidth="4.300" strokeLinecap="round" strokeLinejoin="round" /><path d={run} fill="none" stroke="#a81a3e" strokeWidth="4.300" strokeDasharray=".9 2.600" strokeOpacity=".7" /><path d={run} fill="none" stroke="#ffb0bc" strokeWidth="1.400" strokeDasharray="1.700 1.800" strokeDashoffset="-1.200" transform="translate(-.4 -.6)" />
      <path d="M69 69.500L67 73.500M75.500 68.500L79 71.500" stroke="#7d0f2e" strokeWidth="3" strokeLinecap="round" /><circle cx="72.500" cy="66.500" r="3.400" fill="#e6395a" stroke="#7d0f2e" strokeWidth="1.100" /><circle cx="71.500" cy="65.400" r="1" fill="#ffd3da" />
      <defs><Round id="lit" cx={0.33} cy={0.26} r={0.85} stops={[[0, "#fff", 0.6], [0.35, "#fff", 0.12], [0.6, "#5a0526", 0], [1, "#5a0526", 0.55]]} /></defs>
      <At x={-3} y={34} s={1.680}><Own id="w"><WoolArt colour="#ee3f5c" ink="#8f1330" ply="#ff9aa8" /></Own></At><circle cx="30.600" cy="67.600" r="29.400" fill="url(#lit)" />
    </>
  );
}

function Letter() {
  const line = "#8d6a80", wax = "M50 44C56 42.500 62 46 63.500 51.500C67 56 65 63 60.500 66.500C57 71 49.500 71.500 45 68.500C39.500 67.500 35.500 61 37 55.500C37 49.500 43.500 44.500 50 44Z";
  return (
    <g transform="rotate(-5 50 50)">
      <defs><Fall id="p" stops={[[0, "#ffffff"], [0.6, "#fff6ee"], [1, "#f0d9d2"]]} /><Fall id="f" x1={0.5} x2={0.5} stops={[[0, "#fffdfa"], [0.7, "#ffeee8"], [1, "#f3d5d0"]]} /><Round id="w" stops={[[0, "#c9a8f5"], [0.45, "#8f63d6"], [1, "#502b92"]]} /></defs>
      {/* the letter looks out a little */}
      <path d="M16 30L18 9H82L84 30Z" fill="#fffef9" stroke={line} strokeWidth="1.200" strokeLinejoin="round" /><path d="M26 15H60M26 20.500H70" stroke="#c9a5b8" strokeWidth="1.700" strokeLinecap="round" /><Heart x={73} y={15} s={6} id="h" />
      <path d="M6 24C6 21 8 19.500 10.500 19.500H89.500C92 19.500 94 21 94 24V80C94 83.500 92 85.500 89 85.500H11C8 85.500 6 83.500 6 80Z" fill="url(#p)" stroke={line} strokeWidth="1.500" /><path d="M7.500 83.500L42 52M92.500 83.500L58 52" stroke={line} strokeWidth="1.100" strokeOpacity=".7" strokeLinecap="round" /><path d="M9.500 83.700L42 54" stroke="#fff" strokeWidth="1.400" />
      <path d="M8 24L48 61C49 62 51 62 52 61L92 24" fill="#a77a8e" opacity=".3" /><path d="M7 21.500C8 20 9.200 19.500 10.500 19.500H89.500C90.800 19.500 92 20 93 21.500L53 56.500C51 58 49 58 47 56.500Z" fill="url(#f)" stroke={line} strokeWidth="1.400" strokeLinejoin="round" /><path d="M12.500 21.500H86" stroke="#fff" strokeWidth="1.600" strokeLinecap="round" />
      <path d={wax} fill="#33155e" opacity=".3" transform="translate(1.200 2.400)" /><path d={wax} fill="url(#w)" stroke="#3b1b70" strokeWidth="1.300" /><circle cx="50.500" cy="57.300" r="9.300" fill="none" stroke="#3b1b70" strokeWidth="1.200" strokeOpacity=".55" /><circle cx="50.200" cy="56.800" r="9.300" fill="none" stroke="#dcc6fb" strokeWidth=".9" strokeOpacity=".7" />
      <g transform="translate(44.700 51.700) scale(.115)"><path d={HEART} fill="#6f45b6" stroke="#3b1b70" strokeWidth="8" /><path d="M22 41C20 30 26 22.500 35 22" stroke="#e8d9ff" strokeWidth="8" fill="none" strokeLinecap="round" /></g><path d="M41 53C41.500 49.500 45 47 48.500 46.700" stroke="#fff" strokeWidth="1.900" strokeOpacity=".9" fill="none" strokeLinecap="round" />
    </g>
  );
}

/** A fan of paint chips, lilac after lilac. */
function Swatch() {
  const Strip = ({ turn, from, to, id, y }) => (
    <g transform={`rotate(${turn} 50 88)`}>
      <path d="M33.500 9H66.500C69 9 70.500 10.500 70.500 13V92C70.500 94.500 69 96 66.500 96H33.500C31 96 29.500 94.500 29.500 92V13C29.500 10.500 31 9 33.500 9Z" fill="#fffcf8" stroke="#7d6592" strokeWidth="1.400" transform="translate(5 0) scale(.9 1)" />
      <defs><linearGradient id={id} x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".45" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#3b1b70" stopOpacity=".14" /></linearGradient></defs>
      {[0, 1, 2, 3, 4].map((i) => <g key={i}><rect x="35.500" y={13.500 + i * 14} width="29" height="12" rx="1.800" fill={mix(from, to, i / 4)} stroke={mix(mix(from, to, i / 4), "#3b1b70", 0.35)} strokeWidth=".7" /><rect x="35.500" y={13.500 + i * 14} width="29" height="12" rx="1.800" fill={`url(#${id})`} /></g>)}{y}
    </g>
  );
  return (
    <>
      <defs><Metal id="m" /></defs>
      <Strip turn={-24} from="#f6e3fb" to="#c98be0" id="a" /><path d="M36 14L62 14L58 88H48Z" fill="#4e3591" opacity=".14" transform="rotate(-8 50 88)" />
      <Strip turn={0} from="#ebe0ff" to="#9a78e6" id="b" /><path d="M36 14L62 14L58 88H48Z" fill="#4e3591" opacity=".14" transform="rotate(16 50 88)" /><Strip turn={24} from="#dfe0ff" to="#7f7fe0" id="c" />
      <circle cx="50" cy="88" r="3.600" fill="url(#m)" stroke={GOLD.deep} strokeWidth="1" /><circle cx="49" cy="86.900" r="1.100" fill="#fff" />
    </>
  );
}

function Tea() {
  const line = "#4a7a5a", cup = "M15 45H75C76 64 69 84 57 87H33C21 84 14 64 15 45Z";
  return (
    <>
      <defs><Round id="c" cx={0.3} cy={0.2} r={0.95} stops={[[0, "#ffffff"], [0.45, "#eaf7e6"], [0.8, "#bfe0bd"], [1, "#86b98f"]]} /><Round id="t" cx={0.4} cy={0.3} r={0.8} stops={[[0, "#e9d07a"], [0.6, "#c9a03c"], [1, "#94701f"]]} /><Metal id="g" /><clipPath id="k"><path d={cup} /></clipPath></defs>
      <path d="M34 33C28 26 40 21 34 12M50 31C44 24 56 19 50 8" stroke="#a892d6" strokeWidth="5" strokeLinecap="round" fill="none" /><path d="M34 33C28 26 40 21 34 12M50 31C44 24 56 19 50 8" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" />
      <ellipse cx="46" cy="89" rx="41" ry="7.500" fill="#a5cfa7" stroke={line} strokeWidth="1.300" /><ellipse cx="46" cy="86.500" rx="41" ry="7.500" fill="url(#c)" stroke={line} strokeWidth="1.300" /><ellipse cx="46" cy="86.500" rx="37.500" ry="6.200" fill="none" stroke="url(#g)" strokeWidth="1.300" /><ellipse cx="46" cy="87" rx="18" ry="3.500" fill="#2f6446" opacity=".3" />
      <path d="M73 51C91 44 94 71 68 73" stroke={line} strokeWidth="8.500" fill="none" strokeLinecap="round" /><path d="M73 51C91 44 94 71 68 73" stroke="#d5ecd2" strokeWidth="5.700" fill="none" strokeLinecap="round" /><path d="M75 49.500C86 47 89 58 83 65.500" stroke="#fff" strokeWidth="1.600" fill="none" strokeLinecap="round" />
      <path d={cup} fill="url(#c)" /><g clipPath="url(#k)"><path d="M66 45C68 62 62 80 50 88H78V45Z" fill="#5b9a72" opacity=".2" /><path d="M24 53C24.500 64 28 74 34 80" stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none" /></g>
      <Leaf x={45} y={76} turn={-26} s={0.680} id="l1" /><Leaf x={47} y={76} turn={30} s={0.680} id="l2" /><Leaf x={46} y={77} turn={2} s={0.780} id="l3" /><In><circle cx="46" cy="78" r="1.700" fill="#b79cf2" stroke="#4e3591" strokeWidth=".7" /></In>
      <path d={cup} fill="none" stroke={line} strokeWidth="1.600" strokeLinejoin="round" /><ellipse cx="45" cy="45" rx="30" ry="7.800" fill="#fbfff8" stroke={line} strokeWidth="1.500" /><ellipse cx="45" cy="45.500" rx="26.500" ry="6" fill="url(#t)" stroke="#7a5a18" strokeWidth=".9" /><ellipse cx="45" cy="45" rx="28.500" ry="7" fill="none" stroke="url(#g)" strokeWidth="1.300" /><path d="M27 44.500C32 41.700 40 40.700 46 40.800" stroke="#fff3c4" strokeWidth="1.500" strokeLinecap="round" fill="none" />
      <g transform="translate(55 48) scale(1 .5)"><Leaf x={0} y={0} turn={-80} s={0.560} id="l4" /><Leaf x={0} y={0} turn={28} s={0.460} id="l5" /></g>
      {/* its little label, over the rim */}
      <path d="M22 47C18 50 13 52 12 60" stroke="#fff" strokeWidth="2.200" fill="none" /><path d="M22 47C18 50 13 52 12 60" stroke="#8a7a9c" strokeWidth="1.100" fill="none" /><g transform="rotate(8 12 66)"><path d="M5 63L12 59L19 63V76H5Z" fill="#cdb6ff" stroke="#4e3591" strokeWidth="1.200" strokeLinejoin="round" /><Heart x={12} y={69.500} s={7.500} id="h" c="#fff3fb" line="#7657c4" /></g>
    </>
  );
}
export default { charm: Bracelet, "stitch-heart": Hoop, "red-thread": Thread, "letter-seal": Letter, swatch: Swatch, "herbal-tea": Tea };
