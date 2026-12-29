// The line drawn under the name on the shrine (round 6): the red thread every shrine has had, or one of fifteen others
// (shared/shrine.js NAME_LINES). All are 200 x 22 points and stand in the thread's place, so nothing on the page moves.
// Each draws itself in as the shrine opens (nameLine.css): `nl-line` along its own length, `nl-bit` one after another
// (`at`: 0 first, 1 last), and then it rests.
import { Swash } from "./art.jsx";
import "./nameLine.css";

const n = (v) => Math.round(v * 10) / 10;
const Line = ({ d, at = 0, ...rest }) => <path className="nl-line" d={d} pathLength="1" style={at ? { "--nl-at": at } : undefined} {...rest} />;
/** Something small that pops up where it is: at x, y, turned, so large. */
const Bit = ({ x = 0, y = 0, turn = 0, size = 1, at = 0, children }) => (
  <g transform={`translate(${n(x)} ${n(y)})${turn ? ` rotate(${n(turn)})` : ""}${size === 1 ? "" : ` scale(${size})`}`}>
    <g className="nl-bit" style={{ "--nl-at": n(at * 10) / 10 }}>
      {children}
    </g>
  </g>
);
const row = (many, draw) => Array.from({ length: many }, (_, i) => draw(i, many === 1 ? 0 : i / (many - 1)));
const HEART = "M0 4.6C-3.4 2.2-5 .3-5-1.7-5-3.3-3.8-4.4-2.4-4.4-1.4-4.4-.5-3.8 0-2.9.5-3.8 1.4-4.4 2.4-4.4 3.8-4.4 5-3.3 5-1.7 5 .3 3.4 2.2 0 4.6Z";
const STAR = "M0-5C.5-2.2 1-1.7 1.7-1.5L4.8-1.5C2.7.2 2.3.8 2.5 1.7L2.9 4.2C.8 2.7.2 2.6 0 2.6S-.8 2.7-2.9 4.2L-2.5 1.7C-2.3.8-2.7.2-4.8-1.5L-1.7-1.5C-1-1.7-.5-2.2 0-5Z";
const LEAF = "M0 0C1.6-4.6 6-6 10.2-4.2 8.6-.2 4 1.7 0 0Z";

/** A line through the air with one loop in it, for the plane: points along it, evenly. */
const TRAIL = (() => {
  const spot = (t) => {
    if (t < 0.4) return [6 + 74 * (t / 0.4), 17 - 5 * Math.sin((t / 0.4) * Math.PI * 0.9)];
    if (t < 0.72) { const a = ((t - 0.4) / 0.32) * Math.PI * 2; return [80 + 9.5 * Math.sin(a) + (t - 0.4) * 34, 15.5 - 7 + 7 * Math.cos(a)]; }
    return [90.9 + 78 * ((t - 0.72) / 0.28), 15.5 - 8 * ((t - 0.72) / 0.28) ** 1.5];
  };
  const fine = row(400, (_, t) => spot(t));
  const far = [0];
  fine.slice(1).forEach(([x, y], i) => far.push(far[i] + Math.hypot(x - fine[i][0], y - fine[i][1])));
  const on = (want) => fine[Math.max(0, far.findIndex((f) => f >= want))];
  const many = 23, step = far.at(-1) / many;
  return row(many, (i) => { const [a, b, c] = [0, 0.3, 0.6].map((k) => on((i + k) * step)); return `M${n(a[0])} ${n(a[1])}Q${n(b[0])} ${n(b[1])} ${n(c[0])} ${n(c[1])}`; });
})();

const string = (t) => 6 + 188 * t; // (across, from edge to edge)
const sag = (t, deep, top = 4) => top + deep * 4 * t * (1 - t);

const LINES = {
  ribbon: () => (
    <>
      <Line className="nl-line nl-ribbon" d="M96 11C80 4 66 17 48 12 32 7.6 20 9 8 14" />
      <Line className="nl-line nl-ribbon" d="M104 11C120 4 134 17 152 12 168 7.6 180 9 192 14" />
      <Line className="nl-line nl-ribbon nl-ribbon--light" d="M90 7.6C76 5 66 14.4 48 10.4" at={0.2} />
      <Line className="nl-line nl-ribbon nl-ribbon--light" d="M110 7.6C124 5 134 14.4 152 10.4" at={0.2} />
      <Bit x={100} y={11} at={0.7}>
        <path className="nl-ribbon__dark" d="M-1.5 1-9.5 11l4.8-.7L-2.5 14 2 2ZM1.5 1 9.5 11l-4.8-.7L2.5 14-2 2Z" />
        <path className="nl-thread" d="M-1 0C-6-8-14-10.5-17-7.5s-1 11.5 3 12.5 9-1.5 13-5ZM1 0C6-8 14-10.5 17-7.5s1 11.5-3 12.5-9-1.5-13-5Z" />
        <path className="nl-ribbon__dark" d="M-4-.8C-7-4.6-11.5-5.8-13.2-4.5s-.4 5.2 1.9 5.6S-6.5.8-4-.8ZM4-.8C7-4.6 11.5-5.8 13.2-4.5s.4 5.2-1.9 5.6S6.5.8 4-.8Z" />
        <path className="nl-thread" d="M-2.6-3.6h5.2c1.2 0 1.7.8 1.6 2L3.9 1.9c-.1 1.1-.8 1.7-1.9 1.7H-2c-1.1 0-1.8-.6-1.9-1.7L-4.2-1.6c-.1-1.2.4-2 1.6-2Z" />
        <path className="nl-ribbon__shine" d="M-14.4-5.7c1.7-.9 4.4-.1 6.8 1.7M8.2-5.5c1.7-1 3.6-1.3 5.2-.9" />
      </Bit>
    </>
  ),
  vine: () => (
    <>
      <Line className="nl-line nl-green" d="M5 15C27 3 47 20 71 12s38-9 60-1 40 6 64-5" />
      {[[22, 9.5, -48, 0.1], [34, 10.5, 38, 0.2], [57, 14.6, -40, 0.3], [82, 9.2, 42, 0.45], [97, 6.5, -52, 0.5], [121, 8, 48, 0.65], [140, 13.2, -36, 0.7], [158, 14.4, 44, 0.8], [172, 12.6, -46, 0.9]].map(([x, y, turn, at], i) => (
        <Bit key={x} x={x} y={y} turn={turn} size={i % 3 === 1 ? 0.8 : 0.95} at={at}><path className={i % 2 ? "nl-leaf nl-leaf--deep" : "nl-leaf"} d={LEAF} /></Bit>
      ))}
      {[[46, 15.5, 160, 0.35], [70, 12, -16, 0.4], [109, 6, 172, 0.6], [147, 14.3, -8, 0.75], [195, 6, 60, 1]].map(([x, y, turn, at]) => (
        <Bit key={x} x={x} y={y} turn={turn} at={at}>
          <path className="nl-stem" d="M0 0V-3" />
          <path className="nl-thread" d="M0-9C2.7-7.2 3.1-4.4 0-2.4-3.1-4.4-2.7-7.2 0-9Z" />
          <path className="nl-leaf" d="M-2.3-4.3C-1.4-3.6-.7-3.5 0-3.6.7-3.5 1.4-3.6 2.3-4.3 2-2.4 1-1.6 0-1.6S-2-2.4-2.3-4.3Z" />
        </Bit>
      ))}
    </>
  ),
  stars: () => row(11, (i, t) => {
    const size = [0.62, 0.9, 0.7, 1.05, 0.8, 1.5][i < 6 ? i : 10 - i];
    return <Bit key={i} x={16 + 168 * t} y={13 - 4 * Math.sin(t * Math.PI) + (i % 2 ? 2.5 : 0)} turn={i % 2 ? 12 : -9} size={size} at={Math.abs(t - 0.5) * 2}><path className={i === 5 ? "nl-thread" : i % 2 ? "nl-gold" : "nl-gold nl-soft"} d={STAR} /></Bit>;
  }),
  waves: () => (
    <>
      <Bit x={100} y={12.5} at={0.9}>
        <path className="nl-cream" d="M0-1.5V-13L8-3Z" />
        <path className="nl-thread" d="M-1-2V-10L-6.5-3Z" />
        <path className="nl-boat" d="M-10.5-1.2h21L7.2 4H-7.2Z" />
      </Bit>
      <Line className="nl-line nl-blue" d="M6 13.5c6-6 11-6 16.4 0s11 6 16.4 0 11-6 16.4 0 11 6 16.4 0 11-6 16.4 0 11 6 16.4 0 11-6 16.4 0 11 6 16.4 0 11-6 16.4 0 11 6 16.4 0 11-6 16.4 0" />
      <Line className="nl-line nl-blue nl-soft" d="M36 20c4.5-4 8.2-4 12.4 0s8.2 4 12.4 0 8.2-4 12.4 0 8.2 4 12.4 0 8.2-4 12.4 0 8.2 4 12.4 0 8.2-4 12.4 0 8.2 4 12.4 0 8.2-4 12.4 0 8.2 4 12.4 0" at={0.3} />
    </>
  ),
  heartbeat: () => <Line className="nl-line nl-own" d="M6 13H52l4.5-5 4.5 5h6.5l5-12.5 7 20.5 5.5-13L88.5 13H97C98.5 13 104 18 108 20.5 116 15 120.5 10 118 5.5 115.5 1.6 110.5 2.6 108 7 105.5 2.6 100.5 1.6 98 5.5 95.5 10 100 15 108 20.5 112 18 117.5 13 119 13h9.5l4-9 6.5 14 4.5-9 2.5 4H194" />,
  lace: () => (
    <>
      <Line className="nl-line nl-own" d="M10 4H190" />
      <Line className="nl-line nl-own nl-fine" d="M10 7H190" at={0.1} />
      {row(9, (i, t) => (
        <Bit key={i} x={20 + 160 * t} y={7} at={Math.abs(t - 0.5) * 1.6 + 0.1}>
          <path className="nl-lace" d="M-10 0C-10 7-5.5 11 0 11S10 7 10 0M-6.2 0C-6.2 4.3-3.5 6.9 0 6.9S6.2 4.3 6.2 0M-3-0C-3 2-1.7 3.3 0 3.3S3 2 3 0" />
          {[[-7.6, 7.6], [0, 13.2], [7.6, 7.6], [-4, 9], [4, 9]].slice(0, 3).map(([x, y]) => <circle key={x} className="nl-thread" cx={x} cy={y - (x ? 0.4 : 0)} r="1.2" />)}
        </Bit>
      ))}
    </>
  ),
  pearls: () => (
    <>
      <Line className="nl-line nl-own nl-fine" d="M6 4C50 19 150 19 194 4" />
      {row(23, (i, t) => {
        const r = 2.5 + 1.7 * Math.sin(t * Math.PI);
        return i === 11 ? null : (
          <Bit key={i} x={string(t)} y={sag(t, 11.2)} size={n(r * 10) / 100} at={Math.abs(t - 0.5) * 2}>
            <circle className="nl-pearl" r="10" />
            <path className="nl-pearl__shade" d="M8.6-4.5C9.4 3 4.6 8.6-3.8 8.6-1.4 10-.6 10 0 10 5.5 10 10 5.5 10 0 10-1.7 9.5-3.2 8.6-4.5Z" />
            <circle className="nl-pearl__shine" cx="-3.5" cy="-3.8" r="2.4" />
          </Bit>
        );
      })}
      <Bit x={100} y={17} size={1.15} at={1}><path className="nl-thread" d={HEART} /></Bit>
    </>
  ),
  plane: () => (
    <>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => <path key={k} className="nl-bit nl-dash" style={{ "--nl-at": n(k) / 10 }} d={TRAIL.filter((_, i) => Math.min(7, Math.floor(i / 3)) === k).join("")} />)}
      <Bit x={182} y={5.5} turn={-14} at={0.9}>
        <path className="nl-plane__deep" d="M13-4.5 0 1.8 4.6 6.8Z" />
        <path className="nl-plane__dark" d="M13-4.5-2.5 1.2-.6 6.6 1 2.4Z" />
        <path className="nl-cream nl-plane" d="M13-4.5-10.5-1.8-2.6 1.4Z" />
      </Bit>
    </>
  ),
  cat: () => (
    <>
      <Line className="nl-line nl-cat" d="M15 3.5C6.5 2.2 4.5 14.5 15.5 16.5 40 20 128 15.5 158 16.5" />
      <Bit x={174} y={12} at={0.8}>
        <path className="nl-cat__head" d="M-17 6.3C-16 1-14.5-4-13.2-6.8-13-9.5-12.6-12-11.8-14.3L-5.5-9.7C-2-10.8 2-10.8 5.5-9.7L11.8-14.3C12.6-12 13-9.5 13.2-6.8 15.6-2 15 6.3 9.5 6.3Z" />
        <path className="nl-thread" d="M-10.4-10.9-7.3-8.6-11-6.5ZM10.4-10.9 7.3-8.6 11-6.5Z" />
        <path className="nl-cat__face" d="M-7.6-2.4c1 1.5 3 1.5 4 0M3.6-2.4c1 1.5 3 1.5 4 0M-1.9 1.6C-1.3 2.7-.4 2.7 0 1.8.4 2.7 1.3 2.7 1.9 1.6" />
        <path className="nl-thread" d="M-1.2.2h2.4L0 1.6Z" />
      </Bit>
    </>
  ),
  moons: () => row(7, (i, t) => {
    const lit = ["M0-6A6 6 0 0 1 0 6 8.5 8.5 0 0 0 0-6Z", "M0-6A6 6 0 0 1 0 6Z", "M0-6A6 6 0 0 1 0 6 9 9 0 0 1 0-6Z"][Math.min(i, 6 - i)];
    return (
      <Bit key={i} x={25 + 150 * t} y={11} size={[0.9, 1, 1.1, 1.45][Math.min(i, 6 - i)]} turn={i > 3 ? 158 : -22} at={t}>
        <circle className="nl-moon" r="6" />
        {i === 3 ? <><circle className="nl-gold" r="6" /><path className="nl-moon__marks" d="M-2.6-2.3a1.3 1.3 0 1 0 .1 0ZM1.9.3a1.7 1.7 0 1 0 .1 0ZM-1.6 2.5a.9.9 0 1 0 .1 0Z" /></> : <path className="nl-gold" d={lit} />}
      </Bit>
    );
  }),
  stave: () => (
    <>
      {[0, 1, 2, 3, 4].map((i) => <Line key={i} className="nl-line nl-stave" d={`M8 ${n(5 + i * 3.6)}C50 ${n(0.5 + i * 3.6)} 74 ${n(9 + i * 3.6)} 104 ${n(5 + i * 3.6)}S164 ${n(1 + i * 3.6)} 192 ${n(4.5 + i * 3.6)}`} at={i * 0.05} />)}
      <Bit x={34} y={12.5} at={0.3}><path className="nl-ink" d="M-3.8 1.6C-4.5-.4-2.4-2.5.2-2.5c1 0 1.8.3 2.2.8V-13h1.5V.2C3.9 2.3 1.7 3.9-.6 3.9-2.2 3.9-3.4 3-3.8 1.6Z" /></Bit>
      <Bit x={70} y={14.5} at={0.5}><path className="nl-ink" d="M-3.8 1.6C-4.5-.4-2.4-2.5.2-2.5c1 0 1.8.3 2.2.8V-12.5L17-15V-1.8C17 .3 14.8 1.9 12.5 1.9c-1.6 0-2.8-.9-3.2-2.3C8.6-2.4 10.7-4.5 13.3-4.5c1 0 1.8.3 2.2.8V-10.5L3.9-8.5V.2C3.9 2.3 1.7 3.9-.6 3.9-2.2 3.9-3.4 3-3.8 1.6Z" /></Bit>
      <Bit x={121} y={9.5} at={0.7}><path className="nl-thread" d="M0 5.5C-3.7 2.9-5.4.8-5.4-1.4-5.4-3.1-4.1-4.3-2.6-4.3-1.5-4.3-.5-3.7 0-2.7.5-3.7 1.5-4.3 2.6-4.3c.5 0 1 .1 1.4.4V-14h1.5V-1.4C5.5.8 3.7 2.9 0 5.5Z" /></Bit>
      <Bit x={157} y={14.5} at={0.9}><path className="nl-ink" d="M-3.8 1.6C-4.5-.4-2.4-2.5.2-2.5c1 0 1.8.3 2.2.8V-14H3.9C4.3-10.5 8.6-9.8 7.6-5.2 7-7.5 5.3-8.2 3.9-8.6V.2C3.9 2.3 1.7 3.9-.6 3.9-2.2 3.9-3.4 3-3.8 1.6Z" /></Bit>
    </>
  ),
  stitches: () => (
    <>
      {row(14, (i) => { const x = 8 + i * 11.5; return i === 6 || i === 7 ? null : <Bit key={i} x={x + 3.7} y={13 + 1.5 * Math.sin(i * 0.8)} turn={6 * Math.cos(i * 0.8)} at={i / 16}><path className="nl-stitch" d="M-3.7 0H3.7" /></Bit>; })}
      {/* (A heart in cross stitch.) */}
      {[[-2, -2], [2, -2], [-3, -1], [-1, -1], [1, -1], [3, -1], [-2, 0], [0, 0], [2, 0], [-1, 1], [1, 1], [0, 2]].map(([x, y], i) => <path key={i} className="nl-bit nl-cross" style={{ "--nl-at": 0.4 + (y + 2) / 20 }} d={`M${n(86.5 + x * 3.1 - 1.2)} ${n(11 + y * 3.1 - 1.2)}l2.4 2.4m0-2.4-2.4 2.4`} />)}
      <Line className="nl-line nl-own nl-fine" d="M166 13C172 19 178 17 176.5 12S168 7 173 5.5" at={0.7} />
      <Bit x={171} y={6} turn={-9} at={0.9}>
        <path className="nl-needle" d="M0-1.3C0-2.3 1.8-2.5 4-2.2L25 .1 4 1.5C1.6 1.7 0 .4 0-1.3Z" />
        <path className="nl-needle__eye" d="M2.2-.7 6-.3" />
      </Bit>
    </>
  ),
  brush: () => (
    <g transform="translate(0 2.6) scale(1 .76)">
    <g className="nl-brush">
      <path className="nl-thread" d="M5 13.5C3.5 10.8 7 9.4 12 9.6 9 8 14 6.6 20 6.9 58 4.7 98 6.6 138 5 158 4.3 178 3.4 193 5.2 189 6.3 184 6.3 180 6.8 187 6.8 194 7.3 196 8.9 191 10.2 180 10.2 172 10.7 177 10.9 182 11.2 184 12.2 172 14 150 13.8 134 14.2 96 15 62 14.2 28 17 21 17.6 13 18 11 16.7 13 15.9 16 15.5 18 15 12 15.3 6.5 15.3 5 13.5Z" />
      <path className="nl-brush__light" d="M24 9.2C62 7.3 102 8.9 142 7.5M46 11.7C80 10.2 118 11 156 9.4M30 14C44 13 56 12.9 66 12.9" />
    </g>
    </g>
  ),
  garland: () => (
    <>
      <Line className="nl-line nl-own nl-fine" d="M4 3C50 14 150 14 196 3" />
      {row(11, (i, t) => {
        const x = 16 + 168 * t, u = (x - 4) / 192;
        return <Bit key={i} x={x} y={sag(u, 8.25, 3)} turn={13 * (0.5 - u) * 2} at={t}><path className={["nl-thread", "nl-gold", "nl-blue nl-full", "nl-cream nl-edge", "nl-green nl-full"][i % 5]} d="M-6.2-.4C-2-.1 2-.1 6.2-.4 6.7-.4 6.9.1 6.6.6L.8 10.4C.4 11-.4 11-.8 10.4L-6.6.6C-6.9.1-6.7-.4-6.2-.4Z" /></Bit>;
      })}
    </>
  ),
  constellation: () => {
    const at = [[10, 14], [36, 6], [62, 13], [88, 5], [112, 15], [138, 8], [164, 15], [190, 5]];
    return (
      <>
        <Line className="nl-line nl-sky" d={`M${at.map(([x, y]) => `${x} ${y}`).join("L")}`} />
        {at.map(([x, y], i) => <Bit key={x} x={x} y={y} turn={i % 2 ? 0 : 14} size={[0.7, 1, 0.6, 1.35, 1.35, 0.7, 1, 0.75][i]} at={i / 7}><path className={i === 3 || i === 4 ? "nl-thread" : "nl-gold"} d="M0-6C.6-1.8 1.8-.6 6 0 1.8.6.6 1.8 0 6-.6 1.8-1.8.6-6 0-1.8-.6-.6-1.8 0-6Z" /></Bit>)}
        {[[24, 17], [74, 18], [100, 1.5], [126, 3], [151, 19], [178, 17]].map(([x, y], i) => <circle key={x} className="nl-gold nl-soft" cx={x} cy={y} r={i % 2 ? 0.9 : 1.2} />)}
      </>
    );
  },
};
/** What can be drawn (a test holds this against the list in shared/shrine.js). */
export const DRAWN = Object.freeze(Object.keys(LINES));

/** The line under the name, or nothing. `sample`: in the editor's picker, where it's only a picture. */
export function NameLine({ line = "thread", sample = false }) {
  if (line === "none") return null;
  const Art = LINES[line];
  if (!Art) return <Swash className={sample ? "nl-swash" : "shrine-name__swash"} />;
  return (
    <svg className={sample ? "nl" : "nl nl-under"} data-line={line} viewBox="0 0 200 22" aria-hidden="true" focusable="false">
      <Art />
    </svg>
  );
}
