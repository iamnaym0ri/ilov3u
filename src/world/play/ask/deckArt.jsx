// What's drawn on each deck, in a 96 x 96 box: a rosette (most likely to), a twin ice lolly for two (this or that), a signpost (would
// you rather), a balloon dog (just for fun), two birds with one thread (the two of us), a whale (deep), two cherries on one stem (a little
// closer), and a hand of cards (the mix). Plain art for ../games/_solo/paint.jsx: painted once into a picture. One light, from above left.
import { BRASS, HEART, LILAC, Lin, RUBY, Rad, Thread, WOOD, n1, seeded } from "../../me/drawn/workshop.jsx";
import { TONES } from "./sets.js";

export const BOX = [0, 0, 96, 96];
const SHADE = "#4a171f";

/** A prize rosette: pleated gold, a red heart in its middle, one tail for each of the two. */
export function Rosette() {
  const [x, y, out, inn] = [48, 39, 28.500, 15], many = 22;
  const at = (r, a) => `${n1(x + Math.cos(a) * r)} ${n1(y + Math.sin(a) * r)}`;
  const step = (Math.PI * 2) / many;
  const tail = (c, flip) => (
    <g transform={flip ? "translate(96 0) scale(-1 1)" : undefined}>
      <path d="M44.500 57 27.500 86.500l9.800-2.600 3.900 9.300L55 64Z" fill={c.mid} stroke={c.line} strokeWidth="1.150" strokeLinejoin="round" />
      <path d="M47 60 33.800 83.700l3.500-.2 2 4.600L51.500 63Z" fill={c.lit} opacity=".55" />
      <path d="M44.500 57 36.500 71l12.500 6L55 64Z" fill={c.line} opacity=".3" />
    </g>
  );
  return (
    <g>
      <Rad id="disc" cx=".36" cy=".3" r=".85" stops={[[0, "#fffdf6"], [0.6, "#fbefd6"], [1, "#e9cf9c"]]} />
      <Rad id="puff" own cx={x - 8} cy={y - 10} r="44" stops={[[0, "#fff3c4", 0.6], [0.45, "#fff3c4", 0], [1, "#8a4d1c", 0.34]]} />
      <g transform="translate(2.500 3)" opacity=".14"><path d="M44 57 27 88l11-3 4 9L48 78l8 16 4-9 10 3L54 57Z" fill={SHADE} /><circle cx={x} cy={y} r={out} fill={SHADE} /></g>
      {tail(LILAC, true)}
      {tail(RUBY, false)}
      {/* the pleats: each folded once, its one side to the light */}
      {Array.from({ length: many }, (_, i) => {
        const a = i * step, m = a + step / 2, b = a + step, lit = Math.cos(m + 2.3) > 0;
        return (
          <g key={i} stroke={BRASS.line} strokeWidth=".55" strokeLinejoin="round">
            <path d={`M${at(inn - 3, a)}L${at(out - 1.300, a)}Q${at(out + 1.700, a + step * 0.3)} ${at(out + 0.7, m)}L${at(inn - 3, m)}Z`} fill={lit ? BRASS.lit : BRASS.mid} />
            <path d={`M${at(inn - 3, m)}L${at(out + 0.7, m)}Q${at(out + 1.700, b - step * 0.3)} ${at(out - 1.300, b)}L${at(inn - 3, b)}Z`} fill={lit ? "#dd9f35" : BRASS.dark} />
          </g>
        );
      })}
      <circle cx={x} cy={y} r={out + 1} fill="url(#puff)" />
      <circle cx={x + 0.9} cy={y + 1.400} r={inn + 1.200} fill={BRASS.line} opacity=".35" />
      <circle cx={x} cy={y} r={inn} fill="url(#disc)" stroke={BRASS.line} strokeWidth="1.100" />
      <circle cx={x} cy={y} r={inn - 2.300} fill="none" stroke="#c98a2e" strokeWidth=".8" strokeDasharray="2.200 1.700" strokeLinecap="round" />
      <g transform={`translate(${x} ${y + 0.4}) scale(.86)`}>
        <path d={HEART} fill={RUBY.mid} stroke={RUBY.line} strokeWidth="1.200" strokeLinejoin="round" />
        <path d="M-8-4.500A3.400 3.400 0 0 1-4.800-7.400" fill="none" stroke={RUBY.glint} strokeWidth="1.600" strokeLinecap="round" />
      </g>
    </g>
  );
}

/** One ice lolly with two sticks: a half each, strawberry and blueberry. */
export function Lolly() {
  const half = (c, id) => (
    <g>
      <Lin id={id} x1="0" x2="1" y2="0" stops={[[0, c.lit], [0.3, c.mid], [0.78, c.mid], [1, c.deep]]} />
      {/* its stick */}
      <path d="M31.500 60h8.500v25.500a4.250 4.250 0 0 1-8.500 0Z" fill={WOOD.lit} stroke={WOOD.line} strokeWidth="1.050" />
      <path d="M31.700 61h8.100v5.500q-4 2.200-8.100 0Z" fill={WOOD.deep} opacity=".5" />
      <path d="M33.800 69v15" stroke={WOOD.glint} strokeWidth="1.500" strokeLinecap="round" />
      <path d="M22.500 24C22.500 13.500 29 8.500 36.500 8.500S48 12 48 20V63.500H27Q22.500 63.500 22.500 59Z" fill={`url(#${id})`} stroke={c.line} strokeWidth="1.250" strokeLinejoin="round" />
      {/* the grooves, pressed in by its mould */}
      <path d="M31 21.500q0-4.200 2.700-4.200t2.700 4.200V52q0 2.700-2.700 2.700T31 52ZM40 21.500q0-4.200 2.300-4.200t2.300 4.200V52q0 2.700-2.300 2.700T40 52Z" fill={c.deep} opacity=".42" />
      <path d="M31.500 22q.2-3.700 2.200-3.800M40.500 22q.1-3.700 1.800-3.800" fill="none" stroke={c.line} strokeWidth=".7" opacity=".6" />
      <path d="M36 51.500q-.4 2.300-2.300 2.300M44.100 51.500q-.3 2.300-1.800 2.300" fill="none" stroke={c.glint} strokeWidth=".9" opacity=".8" />
      <path d="M26 46V25.500C26 18.500 28.500 14.500 32 12.800" fill="none" stroke={c.glint} strokeWidth="2.500" strokeLinecap="round" opacity=".9" />
      <path d="M26 52.500v1.500" stroke={c.glint} strokeWidth="2.500" strokeLinecap="round" opacity=".9" />
    </g>
  );
  const BERRY = { line: "#2c4f7f", deep: "#3f6fa6", mid: "#79b0de", lit: "#b5dbf5", glint: "#f4fbff" };
  const STRAW = { line: "#8f1c36", deep: "#b9314f", mid: "#ee7387", lit: "#fbb0b8", glint: "#fff4f3" };
  return (
    <g transform="rotate(9 48 48)">
      <path d="M25 25C25 15 32 11 39 11h21c9 0 15 6 15 15v40H64v20a4.500 4.500 0 0 1-9 0V66H43v20a4.500 4.500 0 0 1-9 0V66h-9Z" fill={SHADE} opacity=".13" transform="translate(2 2.500)" />
      {half(STRAW, "straw")}
      <g transform="translate(96 0) scale(-1 1)">{half(BERRY, "berry")}</g>
      {/* where it breaks in two */}
      <path d="M48 11.500V63" stroke="#4a2a55" strokeWidth="1.700" opacity=".65" />
      <path d="M49.100 13V62" stroke="#fff" strokeWidth=".7" opacity=".5" />
      {/* a drop that's on its way */}
      <path d="M65 63.300c0 3.700 1.700 4.200 1.700 6.400a2.300 2.300 0 0 1-4.600 0c0-2.200 1-2.700 1-6.400Z" fill="#79b0de" stroke="#2c4f7f" strokeWidth="1" strokeLinejoin="round" />
      <path d="M63.700 68.200v1.300" stroke="#f4fbff" strokeWidth="1" strokeLinecap="round" />
    </g>
  );
}

/** A signpost in the grass: one way to the sun, one to the moon. */
export function Signpost() {
  const board = (d, c, id) => (
    <g>
      <Lin id={id} stops={[[0, c[0]], [0.55, c[1]], [1, c[2]]]} />
      <path d={d} fill={SHADE} opacity=".2" transform="translate(1.300 2.200)" />
      <path d={d} fill={`url(#${id})`} stroke={c[3]} strokeWidth="1.250" strokeLinejoin="round" />
    </g>
  );
  return (
    <g>
      <Lin id="post" x1="0" x2="1" y2="0" stops={[[0, WOOD.mid], [0.3, WOOD.lit], [0.65, WOOD.dark], [1, WOOD.deep]]} />
      <ellipse cx="51" cy="87" rx="27" ry="4.500" fill={SHADE} opacity=".14" />
      <path d="M43.800 15.500h8.400V87h-8.400Z" fill="url(#post)" stroke={WOOD.line} strokeWidth="1.150" />
      <path d="M46.500 66v15M49.500 64.500v9M49 76v6" stroke={WOOD.line} strokeWidth=".7" strokeLinecap="round" opacity=".6" />
      <g transform="translate(48 9.500) scale(.72)"><path d={HEART} fill={RUBY.mid} stroke={RUBY.line} strokeWidth="1.500" strokeLinejoin="round" /><path d="M-8-4.500A3.400 3.400 0 0 1-4.800-7.400" fill="none" stroke={RUBY.glint} strokeWidth="1.800" strokeLinecap="round" /></g>
      {board("M8 30.500 18.500 20.500H72Q74 20.500 74 22.500V38.500Q74 40.500 72 40.500H18.500Z", ["#fff6df", "#f8e3b8", "#e9c88c", "#8a5a2c"], "sunny")}
      <path d="M20 23h51M21 37.800h48" stroke="#b9854a" strokeWidth=".7" opacity=".55" strokeLinecap="round" />
      <path d="M22 27.500q9-1.200 15 .2M58 33.500q6 1 11-.2" fill="none" stroke="#b9854a" strokeWidth=".7" opacity=".7" strokeLinecap="round" />
      {/* the sun on it */}
      <g stroke="#a8600f" strokeWidth="1" strokeLinejoin="round" strokeLinecap="round">
        <circle cx="47.500" cy="30.500" r="4.400" fill="#f6b93f" />
        <path d="M47.500 23.700v-1.200M47.500 38.500v-1.200M54.300 30.500h1.300M39.400 30.500h1.300M52.400 25.600l.9-.9M41.700 36.300l.9-.9M52.400 35.400l.9.9M41.700 24.700l.9.900" stroke="#d98a1c" strokeWidth="1.500" />
      </g>
      {board("M88 55.500 77.500 45.500H24Q22 45.500 22 47.500V63.500Q22 65.500 24 65.500H77.500Z", ["#9fd0ae", "#74b28b", "#568f6e", "#2b5f45"], "mossy")}
      <path d="M25 48h51" stroke="#e2f5e4" strokeWidth=".9" opacity=".8" strokeLinecap="round" />
      <path d="M26 59.500q7 1.400 13 .1M62 52q7-1.200 12 .3" fill="none" stroke="#2b5f45" strokeWidth=".7" opacity=".55" strokeLinecap="round" />
      <path d="M50.500 50.200a6 6 0 1 0 4.400 9.300 5 5 0 0 1-4.400-9.300Z" fill="#fff6df" stroke="#2b5f45" strokeWidth="1" strokeLinejoin="round" />
      <path d="m60.500 51.500.7 1.700 1.800.2-1.300 1.200.3 1.800-1.500-.9-1.600.9.400-1.800-1.300-1.200 1.800-.2Z" fill="#fff6df" />
      {[[41.500, 24.500], [70.500, 24.500], [25.500, 61.500], [73.500, 61.500]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1" fill={WOOD.line} />)}
      {/* grass round its foot, and two daisies */}
      <path d="M30 88q1-7-3-11 6 2 7 8 0-8 4-12 0 7 1 12 2-7 6-10-1 6 0 11 3-8 7-11-2 7 0 12 3-6 7-8-3 5-2 10 4-5 8-6-4 4-4 8Q48 91.500 30 88Z" fill="#74b28b" stroke="#2b5f45" strokeWidth="1" strokeLinejoin="round" />
      {[[33, 80.500, 1], [61.500, 81.500, 0.85]].map(([x, y, k]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
          {[0, 72, 144, 216, 288].map((r) => <ellipse key={r} cx="0" cy="-3.100" rx="1.900" ry="2.700" transform={`rotate(${r})`} fill="#fffdf9" stroke="#a88f9a" strokeWidth=".55" />)}
          <circle r="1.800" fill="#f6b93f" stroke="#a8600f" strokeWidth=".55" />
        </g>
      ))}
    </g>
  );
}

/** A dog made of one long balloon. */
export function BalloonDog() {
  const C = { line: "#9c3f1c", deep: "#d5683a", mid: "#f28e61", lit: "#ffc4a3", glint: "#fff5ee" };
  const part = ([x, y, rx, ry, turn = 0], i) => (
    <g key={i} transform={`translate(${x} ${y}) rotate(${turn})`}>
      <ellipse rx={rx} ry={ry} fill="url(#skin)" stroke={C.line} strokeWidth="1.200" />
      {rx > ry
        ? <path d={`M${n1(-rx * 0.62)} ${n1(-ry * 0.42)}Q${n1(-rx * 0.1)} ${n1(-ry * 0.82)} ${n1(rx * 0.34)} ${n1(-ry * 0.62)}`} fill="none" stroke={C.glint} strokeWidth="1.900" strokeLinecap="round" opacity=".95" />
        : <path d={`M${n1(-rx * 0.48)} ${n1(ry * 0.16)}Q${n1(-rx * 0.74)} ${n1(-ry * 0.3)} ${n1(-rx * 0.24)} ${n1(-ry * 0.66)}`} fill="none" stroke={C.glint} strokeWidth="1.800" strokeLinecap="round" opacity=".95" />}
      <path d={rx > ry ? `M${n1(-rx * 0.4)} ${n1(ry * 0.72)}Q${n1(rx * 0.3)} ${n1(ry * 0.98)} ${n1(rx * 0.82)} ${n1(ry * 0.26)}` : `M${n1(rx * 0.7)} ${n1(-ry * 0.2)}Q${n1(rx * 0.92)} ${n1(ry * 0.5)} ${n1(rx * 0.1)} ${n1(ry * 0.9)}`} fill="none" stroke={C.lit} strokeWidth="1" strokeLinecap="round" opacity=".6" />
    </g>
  );
  const knot = (x, y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.300" fill={C.deep} stroke={C.line} strokeWidth=".9" />;
  return (
    <g>
      <Rad id="skin" cx=".36" cy=".28" r=".85" stops={[[0, C.lit], [0.42, C.mid], [1, C.deep]]} />
      <ellipse cx="53" cy="87" rx="31" ry="4.300" fill={SHADE} opacity=".15" />
      {/* the far legs and ear first */}
      {[[50.500, 70, 6.300, 15.500, -5], [81, 69.500, 6.200, 15.500, -6]].map(part)}
      {part([43, 21, 5.600, 12, 20], "ear")}
      {part([85.500, 35.500, 5.200, 13.500, 20], "tail")}
      <path d="M90 22.500c.5-2.400 2.800-3.600 3.800-2.400s-.6 3.300-2.800 3.700Z" fill={C.mid} stroke={C.line} strokeWidth=".9" />
      {part([63, 52.500, 17, 8.200, -2], "body")}
      {[[41, 71, 6.800, 16, 3], [73, 70.500, 6.700, 15.700, 2]].map(part)}
      {part([40.500, 45.500, 6.600, 11.200, -14], "neck")}
      {knot(79.500, 50)}{knot(44.500, 55)}
      {part([32.500, 20.500, 5.800, 12.600, -12], "ear2")}
      {part([21, 35.500, 14.500, 8, 5], "nose")}
      {knot(36, 33.500)}
      <path d="M6.800 33.200c-3-.9-4.800.3-4.400 1.700s2.700 1.900 5 .600Z" fill={C.mid} stroke={C.line} strokeWidth=".9" strokeLinejoin="round" />
      {/* a ribbon round its neck */}
      <path d="M33.800 50.500q7 4.200 13.500-.5l.8 3.700q-7.500 4.900-14.500.5Z" fill="#5f9ccb" stroke="#2b5f8e" strokeWidth=".95" strokeLinejoin="round" />
      <path d="M41 54.800c-5-1-7.500 1.700-6.800 4.100s4.800 1.500 6.800-1.200c1.300 3 4.700 4.200 6 2.200s-1-5.300-6-5.100Z" fill="#8fc1e4" stroke="#2b5f8e" strokeWidth=".95" strokeLinejoin="round" />
      <circle cx="41" cy="56.500" r="1.700" fill="#5f9ccb" stroke="#2b5f8e" strokeWidth=".85" />
    </g>
  );
}

/** Two birds on one twig, one thread between their beaks. */
export function Birds() {
  const V = { line: "#543b86", deep: "#7d62b4", mid: "#a98fda", lit: "#d9cbf6", belly: "#f4eefe" };
  const R = { line: "#841b36", deep: "#b9304f", mid: "#df5870", lit: "#f8a5b0", belly: "#ffeceb" };
  const bird = (c, id) => (
    <g strokeLinejoin="round" strokeLinecap="round">
      <Rad id={id} own cx="22" cy="40" r="34" stops={[[0, c.lit], [0.45, c.mid], [1, c.deep]]} />
      <path d="M13 60 2.500 72.500l4.800.2-.8 4.200L22 68Z" fill={c.deep} stroke={c.line} strokeWidth="1.150" />
      <path d="M6.800 73 17 62.500M9 75.500l9-9" stroke={c.line} strokeWidth=".7" opacity=".6" />
      <path d="M37.800 42.300 44.500 45l-6.600 3.200Z" fill="#f4b04a" stroke="#9a5a17" strokeWidth="1" />
      <path d="M10.500 60.500C8 47 15.500 41.500 18 38c2.500-7 9-9.800 14.500-7.300 5 2.200 7.300 7.600 5.900 13.300 2.200 9.500-1 19.500-9.900 23.500-8.500 3.500-16.300.5-18-7Z" fill={`url(#${id})`} stroke={c.line} strokeWidth="1.300" />
      <path d="M37 47.500c2 8-1 16.300-8.500 19.700-4.500 1.900-9 1.800-12.300.2 7.300-1.400 9.300-5.200 11-10 1.400-4.200 4.300-8.600 9.800-9.900Z" fill={c.belly} opacity=".92" />
      {/* the wing, three feathers */}
      <path d="M13.300 51c5.500-4.300 13-2.800 14.700 1.500-1.300 7.200-9 11.300-18.500 11.700 1.800-.9 2.500-1.900 2.800-3-1 .3-2.400.3-3.300 0 2-1.300 2.900-3 2.900-4.700-.7.3-1.500.4-2.300.2 1.800-1.300 2.400-3.200 3.700-5.700Z" fill={c.deep} stroke={c.line} strokeWidth="1.050" />
      <path d="M15.500 52.800c3.600-2.200 7.500-1.900 9.600-.2" fill="none" stroke={c.lit} strokeWidth="1.300" />
      <path d="M21 36.500c1.500-3 4.200-4.500 7-4.300" fill="none" stroke={c.belly} strokeWidth="1.800" opacity=".9" />
      <path d="M29.800 40.800q1.800-2.100 3.700 0" fill="none" stroke={c.line} strokeWidth="1.700" />
      <ellipse cx="32.300" cy="45.300" rx="2.400" ry="1.500" fill="#f4849a" opacity=".55" />
      <path d="M23.500 69v6M28.500 68.300v6.500" stroke="#9a5a17" strokeWidth="1.600" />
    </g>
  );
  const leaf = (x, y, turn, k = 1) => (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${k})`}>
      <path d="M0 0C2-6 9-8 14-6 13 0 7 4 0 0Z" fill="#7fb78f" stroke="#2f6a4b" strokeWidth="1" strokeLinejoin="round" />
      <path d="M1 0Q7-2 12-5.300" fill="none" stroke="#2f6a4b" strokeWidth=".7" opacity=".8" />
    </g>
  );
  return (
    <g>
      <path d="M2 77.500q24-5 46-2.500t46 1.500" fill="none" stroke={SHADE} strokeWidth="5" strokeLinecap="round" opacity=".12" transform="translate(1.500 3.500)" />
      <path d="M2.500 76.500Q26 71.500 48 74t45.500.5" fill="none" stroke="#6d452e" strokeWidth="5.400" strokeLinecap="round" />
      <path d="M2.500 76.500Q26 71.500 48 74t45.500.5" fill="none" stroke="#a8754c" strokeWidth="3.300" strokeLinecap="round" />
      <path d="M6 75Q27 70.700 47 73t30 1" fill="none" stroke="#dcb083" strokeWidth=".9" strokeLinecap="round" strokeDasharray="9 4 15 5" />
      {leaf(8, 78, 52, 0.95)}{leaf(50, 76, 34, 0.9)}{leaf(88, 73, -62, 0.8)}{leaf(82, 77.500, 62, 0.8)}
      {bird(V, "lilac")}
      <g transform="translate(96 0) scale(-1 1)">{bird(R, "red")}</g>
      <Thread d="M43.500 45.500C45 51 46.500 52.500 48 52.500S51 51 52.500 45.500" w={1.150} turns={2.400} />
      <g transform="translate(48 58.500) scale(.56)"><path d={HEART} fill={RUBY.mid} stroke={RUBY.line} strokeWidth="1.800" strokeLinejoin="round" /><path d="M-8-4.500A3.400 3.400 0 0 1-4.800-7.400" fill="none" stroke={RUBY.glint} strokeWidth="2" strokeLinecap="round" /></g>
    </g>
  );
}

/** A whale, and what it breathes out. */
export function Whale() {
  const W = { line: "#1d2c56", deep: "#2e4278", mid: "#4c67a6", lit: "#89a4d8", belly: "#eef3ff" };
  const body = "M7 55C6.500 41 19 30.500 37 30.500C55 30.500 62 42 70.500 47.500C76 51 79 47 78.300 40.500C72 40.500 66.500 36.500 66 29.500C72.500 28.500 78 31 80.300 35.300C82 30.500 87 27 93.500 28C93.500 35 89.500 39.700 84 41C86 53 80.500 64 67 69.500C50 76 9.500 76.500 7 55Z";
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <Lin id="back" own x1="30" y1="28" x2="46" y2="74" stops={[[0, W.lit], [0.35, W.mid], [1, W.deep]]} />
      <path d={body} fill={SHADE} opacity=".13" transform="translate(2 3)" />
      {/* the breath: two curls of water and a heart on them */}
      <path d="M36.500 29.500C36.500 24 34 21 29.500 20.500M38.500 29.500C38.500 24 41 21 45.500 20.500" fill="none" stroke="#4f86b8" strokeWidth="4.200" />
      <path d="M36.500 29.500C36.500 24 34 21 29.500 20.500M38.500 29.500C38.500 24 41 21 45.500 20.500" fill="none" stroke="#bfe0f6" strokeWidth="2.200" />
      <circle cx="26.500" cy="25" r="1.700" fill="#bfe0f6" stroke="#4f86b8" strokeWidth=".9" /><circle cx="49" cy="25.500" r="1.400" fill="#bfe0f6" stroke="#4f86b8" strokeWidth=".9" />
      <g transform="translate(37.500 11.500) scale(.68)"><path d={HEART} fill={RUBY.mid} stroke={RUBY.line} strokeWidth="1.600" /><path d="M-8-4.500A3.400 3.400 0 0 1-4.800-7.400" fill="none" stroke={RUBY.glint} strokeWidth="1.900" /></g>
      <path d={body} fill="url(#back)" stroke={W.line} strokeWidth="1.400" />
      {/* the belly and its furrows */}
      <path d="M7.300 56.500C19 62 33 61.500 43 58.500 52 56 60 58.500 66 69.500 50 76 11 76.500 7.300 56.500Z" fill={W.belly} stroke={W.line} strokeWidth="1" />
      <path d="M12 62.500C22 66.500 34 66.300 45 63.500M17 67.500C27 70.500 39 69.800 50 67M26 71.500C34 73 44 72.500 54 70.300" fill="none" stroke="#9fb2dd" strokeWidth="1.300" />
      <path d="M15 44C19.500 37.500 27 34.300 36 34.200" fill="none" stroke="#e6eefc" strokeWidth="2.600" opacity=".85" />
      <path d="M41.500 34.700q2.200.4 4 1.200" fill="none" stroke="#e6eefc" strokeWidth="2.400" opacity=".85" />
      <path d="M70.500 31.800q4.500 1 6.600 3.800M89.800 30.800q-4 1.700-5.600 5" fill="none" stroke={W.lit} strokeWidth="1.400" />
      <circle cx="21" cy="51.500" r="2.500" fill={W.line} /><circle cx="20.200" cy="50.600" r=".85" fill="#fff" />
      <path d="M17 47.200q2.300-2.200 5.300-1.700" fill="none" stroke={W.line} strokeWidth="1.050" opacity=".7" />
      <ellipse cx="27" cy="56" rx="3" ry="1.700" fill="#f2899c" opacity=".6" />
      <path d="M40 58.800C42 66 48 71 54.500 71.500 55 65.500 51.500 59.500 46.500 57.300Z" fill={W.mid} stroke={W.line} strokeWidth="1.200" />
      <path d="M43.500 61c1.800 3.700 4.300 6.300 7.300 7.700" fill="none" stroke={W.lit} strokeWidth="1.200" />
      {[[52, 42.500], [57.500, 46.500], [48.500, 47.500], [62.500, 53]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1" fill="#dbe6fb" opacity=".75" />)}
      {/* the sea it lies in */}
      <path d="M3 77q5.500-4.500 11 0t11 0 11 0 11 0 11 0 11 0 11 0 11 0" fill="none" stroke="#4f86b8" strokeWidth="2.200" />
      <path d="M13 84q5-4 10 0t10 0 10 0 10 0 10 0 10 0 10 0" fill="none" stroke="#8dbce0" strokeWidth="2" />
    </g>
  );
}

/** Two cherries on one stem, as near as can be. */
export function Cherries() {
  const cherry = (x, y, r, id, c) => (
    <g>
      <Rad id={id} cx=".34" cy=".28" r=".9" stops={[[0, c[0]], [0.4, c[1]], [1, c[2]]]} />
      <path d={`M${x} ${y - r * 0.82}C${x + r * 0.5} ${y - r * 1.17} ${x + r * 1.08} ${y - r * 0.7} ${x + r} ${y + r * 0.08}C${x + r * 0.92} ${y + r * 0.78} ${x + r * 0.45} ${y + r} ${x} ${y + r * 0.96}C${x - r * 0.45} ${y + r} ${x - r * 0.92} ${y + r * 0.78} ${x - r} ${y + r * 0.08}C${x - r * 1.08} ${y - r * 0.7} ${x - r * 0.5} ${y - r * 1.17} ${x} ${y - r * 0.82}Z`} fill={`url(#${id})`} stroke="#6b1230" strokeWidth="1.400" />
      <path d={`M${x - r * 0.3} ${y - r * 0.76}Q${x} ${y - r * 0.55} ${x + r * 0.32} ${y - r * 0.76}`} fill="none" stroke="#6b1230" strokeWidth="1.100" strokeLinecap="round" opacity=".7" />
      <path d={`M${x - r * 0.66} ${y + r * 0.1}Q${x - r * 0.74} ${y - r * 0.42} ${x - r * 0.3} ${y - r * 0.56}`} fill="none" stroke="#fff2f2" strokeWidth="2.700" strokeLinecap="round" />
      <path d={`M${x - r * 0.58} ${y + r * 0.42}l.3.400`} stroke="#fff2f2" strokeWidth="2.300" strokeLinecap="round" opacity=".9" />
      <path d={`M${x + r * 0.78} ${y + r * 0.2}Q${x + r * 0.66} ${y + r * 0.7} ${x + r * 0.16} ${y + r * 0.82}`} fill="none" stroke="#ff9fb2" strokeWidth="1.200" strokeLinecap="round" opacity=".65" />
    </g>
  );
  const stem = (d) => (
    <g fill="none" strokeLinecap="round"><path d={d} stroke="#35512f" strokeWidth="3.600" /><path d={d} stroke="#7fa35c" strokeWidth="1.900" /><path d={d} stroke="#cfe3a6" strokeWidth=".7" transform="translate(-.5 -.3)" /></g>
  );
  return (
    <g>
      <ellipse cx="47" cy="85.500" rx="31" ry="4.300" fill={SHADE} opacity=".15" />
      {stem("M66 58C67.500 41 62 26 52 14.500")}
      {cherry(65.500, 67, 17.500, "dark", ["#ef6c86", "#c2294b", "#7c1634"])}
      {cherry(33.500, 64, 18.500, "light", ["#ff9aa9", "#e0435f", "#a11f3d"])}
      {stem("M33.500 53C33.500 36 41 22 52 14.500")}
      <path d="M47.500 13.500q4.500-4 9 .3l-2 3.700q-3.500-1.900-6-.5Z" fill="#8a6a3c" stroke="#4d3a1c" strokeWidth="1" strokeLinejoin="round" />
      {/* the leaf */}
      <path d="M54 15C60 5 74 2.500 86 9.500 82 21.500 66 26 54 15Z" fill="#76b184" stroke="#2b5f45" strokeWidth="1.250" strokeLinejoin="round" />
      <path d="M54 15C62 6.500 74 4.500 86 9.500 76 9.500 64 11 54 15Z" fill="#b2dbb4" opacity=".8" />
      <path d="M55 15.200Q70 13.500 84 9.900M63 14.200l3-4.600M70.500 13.200l3.500-4.300M65 14l4.500 4.500M73 12.700l4.300 3.500" fill="none" stroke="#2b5f45" strokeWidth=".85" strokeLinecap="round" opacity=".8" />
    </g>
  );
}

/** Two instant photos (know my taste): an armchair, a small house by the sea, and the heart that belongs on one of them. */
export function Snaps() {
  const ink = "#2b4a52";
  const photo = (id, turn, x, y, picture) => (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <rect x="-22" y="-26" width="44" height="52" rx="3.200" fill={SHADE} opacity=".17" transform="translate(1.600 2.300)" />
      <Lin id={`paper-${id}`} x1="0" y1="0" x2=".5" y2="1" stops={[[0, "#fffefa"], [0.7, "#fbf3e6"], [1, "#eddcc8"]]} />
      <rect x="-22" y="-26" width="44" height="52" rx="3.200" fill={`url(#paper-${id})`} stroke={ink} strokeWidth="1.200" />
      {picture}
      <rect x="-18" y="-22" width="36" height="35" rx="1.600" fill="none" stroke={ink} strokeWidth="1" />
      <path d="M-17-20.700H12" stroke="#fff" strokeWidth="1.100" strokeLinecap="round" opacity=".55" />
      <path d="M-19.700-22.500V21" stroke="#fff" strokeWidth="1.200" strokeLinecap="round" opacity=".9" />
    </g>
  );
  const sea = (
    <g strokeLinejoin="round">
      <Lin id="sky" x1="0" x2="0" y2="1" stops={[[0, "#8fd0dc"], [1, "#fbe6cf"]]} />
      <rect x="-18" y="-22" width="36" height="35" rx="1.600" fill="url(#sky)" />
      <circle cx="9.500" cy="-13" r="4.300" fill="#ffd877" stroke="#d9962e" strokeWidth=".8" />
      <path d="M-18 3.500Q-9 .5 0 3T18 2V11.500Q18 13 16.400 13H-16.400Q-18 13-18 11.500Z" fill="#4f9fb4" />
      <path d="M-14 7.500q3-1.600 6 0t6 0M3 10q3-1.600 6 0t5 0" fill="none" stroke="#c8ecf0" strokeWidth="1" strokeLinecap="round" />
      <path d="M-18 5.500Q-10-2.500 1 4.500L-4 7.500H-18Z" fill="#83b776" stroke="#3b7154" strokeWidth=".8" />
      <path d="M-13.500 2V-6.500L-8-11.500-2.500-6.500V3Z" fill="#fff6ea" stroke={ink} strokeWidth=".9" />
      <path d="M-15.200-5.500-8-12.300-.8-5.500" fill="none" stroke="#c2374f" strokeWidth="2.200" strokeLinecap="round" />
      <path d="M-9.800 2.300V-3.200h3.600V2.800Z" fill="#a688d6" stroke={ink} strokeWidth=".7" />
    </g>
  );
  const chair = (
    <g strokeLinejoin="round">
      <Lin id="wall" x1="0" x2="0" y2="1" stops={[[0, "#fbd9d3"], [1, "#f6c3bd"]]} />
      <Rad id="seat" cx=".36" cy=".2" r=".95" stops={[[0, "#8ed2cd"], [0.5, "#45a09f"], [1, "#256f72"]]} />
      <rect x="-18" y="-22" width="36" height="35" rx="1.600" fill="url(#wall)" />
      <path d="M-18 6H18V11.500Q18 13 16.400 13H-16.400Q-18 13-18 11.500Z" fill="#d9a06b" />
      <path d="M-18 6H18" stroke="#9a6233" strokeWidth=".9" />
      <ellipse cx="0" cy="10" rx="13" ry="2" fill={SHADE} opacity=".22" />
      <path d="M-7.500 7v3.300M7.500 7v3.300" stroke="#7a4a22" strokeWidth="2" strokeLinecap="round" />
      <path d="M-9.500 1V-8.500Q-9.500-15 0-15T9.500-8.500V1Z" fill="url(#seat)" stroke="#184c50" strokeWidth="1" />
      <path d="M-12.500-2.500Q-12.500-5.500-10-5.500T-7.500-2.500V1.500H7.500V-2.500Q7.500-5.500 10-5.500T12.500-2.500V7Q12.500 8.300 11 8.300H-11Q-12.500 8.300-12.500 7Z" fill="url(#seat)" stroke="#184c50" strokeWidth="1" />
      <path d="M-7.500 1.500H7.500" stroke="#184c50" strokeWidth=".9" />
      <path d="M-6.500-9.500Q-5.500-12.700-1.500-13.200M-11-3.300q.3-1 1.200-1.100" fill="none" stroke="#d5f3ef" strokeWidth="1.200" strokeLinecap="round" />
      <g transform="translate(.5 -3.500) rotate(-10) scale(.34)"><path d={HEART} fill="#ffd0d6" stroke="#a63a52" strokeWidth="2.200" /></g>
    </g>
  );
  return (
    <g>
      <ellipse cx="48" cy="86" rx="33" ry="4" fill={SHADE} opacity=".13" />
      {photo("back", -13, 32, 42, sea)}
      {photo("front", 9, 61, 54, chair)}
      <g transform="translate(73 21) rotate(10) scale(.56) translate(-24 -26)" strokeLinejoin="round" strokeWidth="2.400">
        <path d="M24 11.500C30.500 19 17.500 27.500 24 40.500C23.200 40.500 4.500 29.200 4.500 15.800A10.200 10.200 0 0 1 24 11.500Z" fill="#a688d6" stroke="#5f4494" />
        <path d="M24 11.500C30.500 19 17.500 27.500 24 40.500C24.800 40.500 43.500 29.200 43.500 15.800A10.200 10.200 0 0 0 24 11.500Z" fill="#dc4260" stroke="#97203f" />
        <path d="M9.600 15.600A5.400 5.400 0 0 1 13.400 10.600M29.800 11.400A5.600 5.600 0 0 1 35.400 10.300" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="2.800" strokeLinecap="round" />
      </g>
    </g>
  );
}

/** A hand of cards, one of each colour, the red heart on top. */
export function Hand() {
  const card = (turn, set) => (
    <g key={set} transform={`rotate(${turn} 48 83)`}>
      <rect x="34.500" y="21" width="28.500" height="45" rx="5" fill={SHADE} opacity=".16" transform="translate(1.300 1.600)" />
      <rect x="33.700" y="20" width="28.500" height="45" rx="5" fill="#fffaf1" stroke={TONES[set].deep} strokeWidth="1.100" />
      <rect x="36.400" y="22.700" width="23.100" height="39.600" rx="3.200" fill={TONES[set].back} />
      <rect x="38.300" y="24.600" width="19.300" height="35.800" rx="2" fill="none" stroke={TONES[set].lit} strokeWidth=".8" />
      <g transform="translate(48 32.500) scale(.34)"><path d={HEART} fill={TONES[set].lit} /></g>
    </g>
  );
  return (
    <g>
      <ellipse cx="49" cy="85" rx="27" ry="3.800" fill={SHADE} opacity=".14" />
      {card(-41, "tt")}{card(41, "us")}{card(-21, "ml")}{card(21, "wr")}
      <g transform="rotate(1.500 48 83)">
        <rect x="31.500" y="17.500" width="33.500" height="52" rx="5.500" fill={SHADE} opacity=".2" transform="translate(1.500 2.200)" />
        <rect x="31.200" y="16" width="33.500" height="52" rx="5.500" fill="#fffdf8" stroke="#8f1d38" strokeWidth="1.200" />
        <rect x="34.400" y="19.200" width="27.100" height="45.600" rx="3.400" fill="none" stroke="#e58a97" strokeWidth=".9" />
        <g transform="translate(48 43) scale(1)"><path d={HEART} fill={RUBY.mid} stroke={RUBY.line} strokeWidth="1.250" strokeLinejoin="round" /><path d="M-8-4.500A3.400 3.400 0 0 1-4.800-7.400" fill="none" stroke={RUBY.glint} strokeWidth="1.700" strokeLinecap="round" /></g>
      </g>
    </g>
  );
}

/** The daily question: the card folded shut, its heart in two halves on the join. */
export function Folded() {
  const ink = "#8a5a4a";
  return (
    <g>
      <Lin id="left" x1="0" x2="1" y2=".3" stops={[[0, "#fffdf8"], [0.75, "#fbeedd"], [1, "#ecd0b4"]]} />
      <Lin id="right" x1="0" x2="1" y2=".3" stops={[[0, "#f0d7bd"], [0.3, "#fdf2e4"], [1, "#f1dcc5"]]} />
      <path d="M13 31.500 49 29l36.500 3.500-1.500 46L48 81.500 12 77Z" fill={SHADE} opacity=".13" transform="translate(1.800 3.500)" />
      <path d="M14 27.500 82 27l.8 47.500-69.600.5Z" fill="#f6d5d6" stroke={ink} strokeWidth="1.100" strokeLinejoin="round" />
      <path d="M13 27 47.400 30.500V79L13 75Z" fill="url(#left)" stroke={ink} strokeWidth="1.150" strokeLinejoin="round" />
      <path d="M83 27 48.600 30.500V79L83 75Z" fill="url(#right)" stroke={ink} strokeWidth="1.150" strokeLinejoin="round" />
      <path d="M17 31.300 43.500 34M17 31.300V71.500" fill="none" stroke="#fff" strokeWidth="1.300" strokeLinecap="round" opacity=".9" />
      <g fill="none" strokeLinecap="round" strokeWidth="1.500" opacity=".6"><path d="M18.500 41.500 30 42.700M18.500 48.500 27 49.300M18.500 62.500 31 63.900" stroke="#a688d6" /><path d="M77.500 41.500 66 42.700M77.500 48.500 69 49.300M77.500 62.500 65 63.900" stroke="#dc4260" /></g>
      <g transform="translate(48 54) scale(.74) translate(-24 -26)" strokeLinejoin="round" strokeWidth="1.900">
        <path d="M24 11.500C30.500 19 17.500 27.500 24 40.500C23.200 40.500 4.500 29.200 4.500 15.800A10.200 10.200 0 0 1 24 11.500Z" fill="#a688d6" stroke="#5f4494" />
        <path d="M24 11.500C30.500 19 17.500 27.500 24 40.500C24.800 40.500 43.500 29.200 43.500 15.800A10.200 10.200 0 0 0 24 11.500Z" fill="#dc4260" stroke="#97203f" />
        <path d="M9.600 15.600A5.400 5.400 0 0 1 13.400 10.600M29.800 11.400A5.600 5.600 0 0 1 35.400 10.300" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="2.400" strokeLinecap="round" />
      </g>
    </g>
  );
}

const ART = { mix: Hand, ml: Rosette, tt: Lolly, wr: Signpost, fn: BalloonDog, us: Birds, dp: Whale, cl: Cherries, pc: Snaps, day: Folded };
/** The drawing of one deck. */
export const DeckArt = ({ set }) => {
  const Art = ART[set] ?? Hand;
  return <Art />;
};

// ---------------------------------------------------------------- the back of a card
/** 120 wide, as tall as it's wanted: the deck's colour inside a cream edge, a net of fine lines with a heart in every mesh, and its drawing on a disc. */
export const BACK = [0, 0, 120, 156];
export function BackArt({ set, dark = false, tall = BACK[3] }) {
  const mid = Math.round(tall * 0.468);
  const t = TONES[set] ?? TONES.mix, any = seeded(set.charCodeAt(0) * 7 + set.charCodeAt(1));
  const paper = dark ? "#eadccb" : "#fffaf1";
  return (
    <g>
      <Lin id="tone" x2="1" stops={[[0, t.lit, 0.55], [0.4, t.back, 0], [1, t.deep, 0.5]]} />
      <pattern id="net" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="translate(2 1.500)">
        <path d="M0 6.500 6.500 0 13 6.500 6.500 13Z" fill="none" stroke={t.lit} strokeWidth=".7" opacity=".75" />
        <path d="M6.500 9.100C4.300 7.600 3.300 6.500 3.300 5.200A1.700 1.700 0 0 1 6.500 4.400 1.700 1.700 0 0 1 9.700 5.200C9.700 6.500 8.700 7.600 6.500 9.100Z" fill={t.lit} opacity=".62" />
      </pattern>
      <Rad id="plate" cx=".38" cy=".3" r=".85" stops={[[0, "#fffefb"], [0.6, paper], [1, t.soft]]} />
      <rect x=".4" y=".4" width="119.200" height={tall - 0.8} rx={tall > 160 ? 7.8 : 11} fill={paper} stroke={t.deep} strokeOpacity=".45" strokeWidth=".8" />
      <rect x="6" y="6" width="108" height={tall - 12} rx="5.500" fill={t.back} />
      <rect x="6" y="6" width="108" height={tall - 12} rx="5.500" fill="url(#net)" />
      <rect x="6" y="6" width="108" height={tall - 12} rx="5.500" fill="url(#tone)" />
      <rect x="9" y="9" width="102" height={tall - 18} rx="3.800" fill="none" stroke={paper} strokeWidth="1" opacity=".85" />
      {/* worn a little at the edges, as cards are that are played with */}
      <path d={Array.from({ length: 26 }, () => `M${n1(6 + any() * 108)} ${any() > 0.5 ? 6.300 : tall - 6.300}h${n1(0.8 + any() * 2.200)}`).join("")} stroke={paper} strokeWidth=".7" opacity=".7" />
      <circle cx="61" cy={mid + 1.500} r="38" fill={t.deep} opacity=".5" />
      <circle cx="60" cy={mid} r="38" fill="url(#plate)" stroke={t.deep} strokeWidth="1" />
      <circle cx="60" cy={mid} r="34.800" fill="none" stroke={t.back} strokeWidth=".9" strokeDasharray=".1 3.300" strokeLinecap="round" />
      <g transform={`translate(60 ${mid}) scale(.605) translate(-48 -48)`}><DeckArt set={set} /></g>
    </g>
  );
}
