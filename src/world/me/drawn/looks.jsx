// "light or dark": this very page in small, as it looks by day and by night. Drawn from what the page is made of (settings.css): the wall,
// the shelf with the two on it, three drawers. Not a photograph of it, so it says what it means at the size of a stamp.
import { BRASS, HEART, Lin, RUBY } from "./workshop.jsx";

export const LOOK = [0, 0, 92, 136];
const DAY = { wall: ["#fff4ec", "#fde7e2"], ink: "#5a2331", soft: "#d9a9a4", top: "#fbe7cd", edge: ["#eccba3", "#d6aa7b"], line: "#a8744f", chest: ["#f8ead9", "#f0d8bd"], slot: "#dcbd9b", front: ["#fffdfa", "#fdf3e8"], rim: "#dcbfa1", bar: "#fff3ef", sky: "#e4dcfb", rose: "#ffdfe4" };
const NIGHT = { wall: ["#3a2029", "#2a171e"], ink: "#ffe9e2", soft: "#8d606a", top: "#9a6d56", edge: ["#7b5341", "#5b3a2f"], line: "#1f0d0c", chest: ["#3b2421", "#2c1918"], slot: "#170a0c", front: ["#4d3232", "#3f2728"], rim: "#6b4a45", bar: "#26121a", sky: "#8f7cc0", rose: "#c46b80" };

export function LittlePage({ dark = false }) {
  const c = dark ? NIGHT : DAY;
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <Lin id="wall" stops={[[0, c.wall[0]], [1, c.wall[1]]]} />
      <Lin id="edge" stops={[[0, c.edge[0]], [1, c.edge[1]]]} />
      <Lin id="chest" stops={[[0, c.chest[0]], [1, c.chest[1]]]} />
      <Lin id="front" stops={[[0, c.front[0]], [1, c.front[1]]]} />
      <rect width="92" height="136" fill="url(#wall)" />
      {dark ? <path d="M78 9a7 7 0 1 0 5.500 11A6 6 0 0 1 78 9Z" fill="#ffe7a6" /> : <><circle cx="79" cy="15" r="6" fill="#ffd66e" /><path d="M79 5.500v-1.500M79 26v-1.500M69.500 15h-1.500M90 15h-1.500M72.300 8.300l-1-1M86.700 22.700l-1-1M85.700 8.300l1-1M71.300 22.700l1-1" stroke="#f0b04a" strokeWidth="1.500" /></>}
      <path d="M9 14H36" stroke={c.ink} strokeWidth="4.600" />
      <path d="M9 22.500H28" stroke={c.soft} strokeWidth="2.400" />
      {[[30, c.sky, "#3a2433"], [62, c.rose, "#6d4437"]].map(([x, fill, hair]) => (
        <g key={x}>
          <path d={`M${x - 11} 42a11.500 11.500 0 0 0 22 0M${x} 52v4M${x - 5} 57h10`} fill="none" stroke={BRASS.line} strokeWidth="3" />
          <path d={`M${x - 11} 42a11.500 11.500 0 0 0 22 0M${x} 52v4M${x - 5} 57h10`} fill="none" stroke={BRASS.mid} strokeWidth="1.700" />
          <circle cx={x} cy="39.500" r="10" fill={fill} stroke="#fff" strokeOpacity={dark ? 0.5 : 1} strokeWidth="1.400" />
          <path d={`M${x - 6} 47.500c-1-10 1-14.500 6-14.500s7 4.500 6 14.500Z`} fill={hair} />
          <circle cx={x} cy="40.500" r="4.100" fill="#f3cbb0" />
        </g>
      ))}
      <path d="M41.500 43C43 47.500 49 47.500 50.500 43M46 52V68" fill="none" stroke={RUBY.mid} strokeWidth="1.300" />
      <g transform="translate(46 49.500) scale(.38)"><path d={HEART} fill={RUBY.mid} /></g>
      <rect y="58" width="92" height="3" fill={c.top} />
      <rect y="61" width="92" height="6" fill="url(#edge)" />
      <path d="M0 58H92M0 61H92M0 67H92" stroke={c.line} strokeWidth=".8" />
      <rect y="67" width="92" height="69" fill="url(#chest)" />
      <path d="M0 67.500H92V71H0Z" fill="#4a171f" opacity=".12" />
      <path d="M46 67V74" stroke={RUBY.mid} strokeWidth="1.300" />
      <rect x="34" y="72" width="24" height="7" rx="2" fill={BRASS.mid} stroke={BRASS.line} strokeWidth=".8" />
      <rect x="37" y="73.500" width="18" height="4" rx="1" fill="#fffaf0" />
      <rect x="5" y="79" width="82" height="45" rx="5" fill={c.slot} />
      {[81, 95.300, 109.600].map((y, i) => (
        <g key={y}>
          <rect x="7" y={y} width="78" height="12.600" rx="3.400" fill="url(#front)" stroke={c.rim} strokeWidth=".7" />
          <circle cx="14.500" cy={y + 6.300} r="2.700" fill={[RUBY.mid, BRASS.mid, "#b49be2"][i]} />
          <path d={`M21 ${y + 6.300}H${[50, 58, 44][i]}`} stroke={c.ink} strokeOpacity=".85" strokeWidth="2.200" />
          <circle cx="78.500" cy={y + 6.300} r="1.700" fill={BRASS.dark} />
        </g>
      ))}
      <rect y="127" width="92" height="9" fill={c.bar} />
      {[14, 30, 46, 62, 78].map((x) => <circle key={x} cx={x} cy="131.500" r="1.700" fill={x === 78 ? RUBY.mid : c.soft} />)}
    </g>
  );
}
