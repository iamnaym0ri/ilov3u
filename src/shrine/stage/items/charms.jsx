// The little things and the charms: a folded paper star, a puffy heart sticker, enamel cherries, a
// sleeping moon, a shell with its pearl, a key on a cushion, a satin bow, a glass snowflake, a pumpkin.
// On the ledge a charm hangs from its own small brass stand; by the frame it hangs from a cord.
import { fx, mat, tone } from "./materials.js";
import { Contact, Glint, Layer, Ring, TinyBow, heartPath } from "./parts.jsx";

const n1 = (v) => Math.round(v * 10) / 10;

// ---------- the stand a charm hangs from ----------

/** A brass crook on a round foot; its hook's tip is at 42, 27. */
const Crook = ({ ramp = "gold" }) => (
  <>
    <Contact x={58} w={19} />
    <path d="M38 107.6C40 112.6 78 112.6 80 107.6Z" fill={mat(ramp, "h")} />
    <ellipse cx="59" cy="107.2" rx="21" ry="4.6" fill={mat(ramp, "d")} />
    <path d="M40 106.6C44 103.8 52 103 59 103" fill="none" stroke={tone(ramp, 1)} strokeWidth="1" strokeLinecap="round" />
    <path d="M69 106C71.6 88 71.6 66 71 42C70.4 18 44 10 41.4 24.6C41 27.6 43 29.4 45 28" fill="none" stroke={tone(ramp, 5)} strokeWidth="3.4" strokeLinecap="round" />
    <path d="M68.6 106C71.2 88 71.2 66 70.6 42C70 18 44.4 10.6 41.4 24.4C41 27.2 43 29 45 27.6" fill="none" stroke={tone(ramp, 3)} strokeWidth="2.3" strokeLinecap="round" />
    <path d="M68.6 92C70.2 76 70.4 58 69.8 42C69 22 48 13.6 42.2 22" fill="none" stroke={tone(ramp, 1)} strokeWidth=".9" strokeLinecap="round" />
    <ellipse cx="69" cy="105.4" rx="3.8" ry="1.7" fill={mat(ramp, "s")} />
  </>
);

// ---------- the paper star ----------

/** A colour between two neighbouring tones: `at` runs from 1 (lightest) to 5. */
const between = (ramp, at) => {
  const low = Math.max(1, Math.min(4, Math.floor(at)));
  const part = Math.round(Math.max(0, Math.min(1, at - low)) * 100);
  return `color-mix(in oklch, ${tone(ramp, low + 1)} ${part}%, ${tone(ramp, low)})`;
};

/** A lucky star folded from a strip of paper: five plump points, and the strip's last tuck in front. */
const PaperStar = ({ x, y, r, ramp = "gold", turn = 0, detail = true }) => {
  const at = (a, k) => [x + Math.cos(a) * k, y + Math.sin(a) * k];
  const p = (q) => `${n1(q[0])} ${n1(q[1])}`;
  // how far each half turns away from the light, which comes from above and to the left
  const shade = (b, extra) => 2.5 - 1.25 * Math.cos(b + Math.PI * 0.7) + extra;
  const points = [0, 1, 2, 3, 4].map((i) => -Math.PI / 2 + (i * 2 * Math.PI) / 5 + turn);
  const inner = r * 0.55;
  return (
    <>
      {points.map((a) => {
        const sides = [
          [a - Math.PI / 5, a - 0.36, shade(a - 0.6, -0.45)],
          [a + Math.PI / 5, a + 0.36, shade(a + 0.6, 0.45)],
        ];
        return sides.map(([valley, bulge, at5], k) => {
          const c = between(ramp, at5);
          return <path key={`${a}${k}`} d={`M${x} ${y}L${p(at(valley, inner))}Q${p(at(bulge, r * 0.78))} ${p(at(a, r))}Z`} fill={c} stroke={c} strokeWidth={r * 0.1} strokeLinejoin="round" />;
        });
      })}
      {detail && (
        <>
          {/* plump in the middle, where the strip is folded over itself */}
          <ellipse cx={x - r * 0.08} cy={y - r * 0.08} rx={r * 0.4} ry={r * 0.36} fill={tone(ramp, 1)} opacity=".42" />
          <path d={`M${p(at(points[0] - 0.3, r * 0.6))}L${p(at(points[0] - 0.04, r * 0.9))}M${p(at(points[4] - 0.3, r * 0.6))}L${p(at(points[4] - 0.1, r * 0.88))}`} stroke="var(--it-shine)" strokeWidth={r * 0.06} strokeLinecap="round" opacity=".85" />
        </>
      )}
      {points.map((a, i) => <circle key={i} cx={n1(at(a, r * 0.28)[0])} cy={n1(at(a, r * 0.28)[1])} r={n1(r * 0.05)} fill="var(--it-shine)" opacity=".9" />)}
    </>
  );
};

const StarStand = () => (
  <>
    <Layer>
      <Contact x={47} w={22} />
      <Contact x={80} w={8} />
      <Contact x={17} w={8} />
      <PaperStar x={80} y={103.6} r={10} ramp="satin" turn={0.18} detail={false} />
      <PaperStar x={16.6} y={104.6} r={9} ramp="lavender" turn={-0.24} detail={false} />
    </Layer>
    <Layer c="it-rock">
      <PaperStar x={47.6} y={84} r={32} />
    </Layer>
    <Glint x={62} y={60} r={9} />
  </>
);

const StarHang = () => (
  <>
    <Layer>
      <Ring y={26} bead="lavender" />
      <PaperStar x={48} y={60} r={34} turn={0.05} />
      <path d="M48 84V98" stroke={tone("gold", 4)} strokeWidth="1" />
      <PaperStar x={48} y={105} r={9} ramp="satin" turn={0.1} detail={false} />
    </Layer>
    <Glint x={62} y={42} r={9} />
  </>
);

// ---------- the heart sticker ----------

const HEART = "M48 106C30 92 15 79.6 15 65C15 53.8 23.6 47 32.6 47C39.6 47 45 50.8 48 56.6C51 50.8 56.4 47 63.4 47C72.4 47 81 53.8 81 65C81 79.6 66 92 48 106Z";

const HeartSticker = () => (
  <>
    {/* the die-cut paper edge, and its thickness */}
    <path d={HEART} fill={tone("paper", 5)} stroke={tone("paper", 5)} strokeWidth="9" strokeLinejoin="round" transform="translate(.9 1.2)" opacity=".55" />
    <path d={HEART} fill={tone("paper", 1)} stroke={tone("paper", 1)} strokeWidth="9" strokeLinejoin="round" />
    <path d={HEART} fill={mat("ruby", "s")} />
    {/* puffed up: a deep side, a rim of reflected light, a window of gloss */}
    <path d="M78.4 64C78.6 78 64 90 48 102.6C43 98.8 38 95 33.6 91C45 97.6 70 84 74 58.6C76.6 60 78.2 61.8 78.4 64Z" fill={tone("ruby", 5)} opacity=".42" />
    <path d="M76 70C72 81 61 90.6 49.4 99.4" fill="none" stroke={tone("ruby", 1)} strokeWidth="1.8" strokeLinecap="round" opacity=".5" />
    <path d="M19.6 64.6C19.6 56.6 25.8 51.4 32.4 51.4C36.8 51.4 40.4 53.4 42.8 56.6C35 55.6 25.4 59.6 22.8 72C20.8 69.6 19.6 67 19.6 64.6Z" fill="var(--it-shine)" opacity=".62" />
    <ellipse cx="58.4" cy="54" rx="5.4" ry="2.4" transform="rotate(-18 58.4 54)" fill="var(--it-shine)" opacity=".6" />
    <path d={HEART} fill="none" stroke={tone("ruby", 5)} strokeWidth=".7" opacity=".4" />
  </>
);
/** The right edge has come away: the sticker's paper back, folded over, and its shadow. */
const Peel = () => (
  <>
    <path d="M71.6 43.8C61.6 52.6 66 71.4 85.6 73.8C80 64 76 54 71.6 43.8Z" fill={tone("ruby", 5)} opacity=".5" transform="translate(-2.4 2.8)" />
    <path d="M71.6 43.8C63 52.4 67 70.4 85.6 73.8C81.8 63.4 77.4 53 71.6 43.8Z" fill={mat("paper", "h")} />
    <path d="M71.6 43.8C63 52.4 67 70.4 85.6 73.8" fill="none" stroke={tone("paper", 5)} strokeWidth=".6" opacity=".8" />
    <path d="M71.4 46.4C76.4 54.4 80.6 63.4 84 72" fill="none" stroke="var(--it-shine)" strokeWidth="1.8" strokeLinecap="round" />
  </>
);
/** What is left of the sticker once that edge has folded away. */
const PEELED = "M0 0H71.6C77.4 53 81.8 63.4 85.6 73.8L96 120H0Z";
const HeartGloss = () => (
  <>
    <path d="M23 66C23 60 27 55.6 32.4 55" fill="none" stroke="var(--it-shine)" strokeWidth="3.4" strokeLinecap="round" />
    <circle cx="38.6" cy="55.8" r="1.6" fill="var(--it-shine)" />
  </>
);

const HeartStand = () => (
  <>
    <Layer>
      <clipPath id="it-heart-peeled">
        <path d={PEELED} />
      </clipPath>
      {/* it leans on the wall, so its shadow falls on the wall too */}
      <path d={HEART} fill={fx("contact")} transform="translate(7 5) rotate(5 48 106)" opacity=".7" />
      <Contact x={49} w={17} />
      <g transform="rotate(-5 48 106) translate(0 1)">
        <g clipPath="url(#it-heart-peeled)">
          <HeartSticker />
        </g>
        <Peel />
      </g>
    </Layer>
    <Layer c="it-shimmer">
      <g transform="rotate(-5 48 106) translate(0 1)">
        <HeartGloss />
      </g>
    </Layer>
  </>
);

const HeartHang = () => (
  <>
    <Layer>
      <clipPath id="it-heart-peeled">
        <path d={PEELED} />
      </clipPath>
      <g transform="translate(0 -16) rotate(9 48 76)">
        <path d={HEART} fill={fx("contact")} transform="translate(3 5)" opacity=".7" />
        <g clipPath="url(#it-heart-peeled)">
          <HeartSticker />
        </g>
        <Peel />
      </g>
    </Layer>
    <Layer c="it-shimmer">
      <g transform="translate(0 -16) rotate(9 48 76)">
        <HeartGloss />
      </g>
    </Layer>
  </>
);

// ---------- the cherries ----------

const Cherry = ({ x, y, r = 12 }) => (
  <g transform={`translate(${x} ${y}) scale(${r / 12})`}>
    <path d="M0 -9.4C3 -12.4 12.4 -11.4 12.4 -.6C12.4 7.4 7 12 0 12C-7 12 -12.4 7.4 -12.4 -.6C-12.4 -11.4 -3 -12.4 0 -9.4Z" fill={mat("ruby", "s")} />
    <path d="M10.4 2C9 8 4.6 10.6 0 10.8C-3 10.8 -6 9.8 -8 7.6C-2 9 6 6.6 10.4 2Z" fill={tone("ruby", 2)} opacity=".6" />
    <path d="M-8.4 -1.6C-8.4 -5.4 -6 -7.8 -3.2 -7.8C-4 -5.6 -6.4 -4 -6.8 .4C-7.6 .2 -8.4 -.4 -8.4 -1.6Z" fill="var(--it-shine)" opacity=".92" />
    <circle cx="-6" cy="3.2" r="1" fill="var(--it-shine)" opacity=".8" />
    {/* the gold cap where the stalk goes in */}
    <ellipse cx="0" cy="-9.2" rx="3.4" ry="1.5" fill={mat("gold", "d")} stroke={tone("gold", 5)} strokeWidth=".4" />
  </g>
);

const Cherries = () => (
  <>
    <path d="M0 0C-1.6 12 -6 22 -14 31M0 0C3 12 8.6 22 13.6 35" fill="none" stroke={tone("leaf", 5)} strokeWidth="2.6" strokeLinecap="round" />
    <path d="M-.4 0C-2 12 -6.4 22 -14.4 31M-.4 0C2.6 12 8 22 13 35" fill="none" stroke={tone("leaf", 2)} strokeWidth="1.1" strokeLinecap="round" />
    <path d="M1 2C6 -6 17 -8 25 -2.4C20 6 8.4 8.6 1 2Z" fill={mat("leaf", "d")} stroke={tone("gold", 3)} strokeWidth="1" />
    <path d="M2.4 2C9 -.4 16 -1.6 23 -1.8M10 .2L12 4M15 -1L18 2.6" fill="none" stroke={tone("leaf", 1)} strokeWidth=".7" strokeLinecap="round" />
    <Cherry x={-15} y={41.4} r={12.6} />
    <Cherry x={13.6} y={45.6} r={12.6} />
  </>
);

const CherryStand = () => (
  <>
    <Layer>
      <Crook />
    </Layer>
    <Layer c="it-dangle">
      <circle cx="42.6" cy="32" r="3.2" fill="none" stroke={tone("gold", 5)} strokeWidth="1.9" />
      <circle cx="42.6" cy="31.8" r="3.2" fill="none" stroke={tone("gold", 2)} strokeWidth=".9" />
      <g transform="translate(42.6 35.4)">
        <Cherries />
      </g>
    </Layer>
  </>
);

const CherryHang = () => (
  <Layer>
    <Ring y={28} bead="leaf" />
    <g transform="translate(48 28) scale(1.18)">
      <Cherries />
    </g>
  </Layer>
);

// ---------- the moon ----------

const CRESCENT = "M56 33C39.4 31 26 43.6 26 59.6C26 76 39.6 88.6 55.4 87.4C65 86.6 72.6 81 76.4 73C70 77 60.6 77 54 71.4C43 62 44 43 56 33Z";

const Moon = () => (
  <>
    <path d={CRESCENT} fill={mat("gold", "d")} />
    <path d="M76.4 73C70 77 60.6 77 54 71.4C43 62 44 43 56 33C47 42.6 45 60 54.6 70C61 76.6 70 77 76.4 73Z" fill={tone("gold", 5)} opacity=".4" />
    <path d="M31 73C36 82 45.6 87 55.4 86C64 85 70.6 80.4 74.6 75" fill="none" stroke={tone("gold", 4)} strokeWidth="2.2" strokeLinecap="round" opacity=".7" />
    <path d="M29.6 60C29.6 47.6 38 38 48.6 35.4" fill="none" stroke="var(--it-shine)" strokeWidth="2.2" strokeLinecap="round" opacity=".9" />
    {/* asleep */}
    <path d="M33.4 58.6C34.4 61.6 38.6 61.8 40.2 59.2" fill="none" stroke={tone("gold", 5)} strokeWidth="1.6" strokeLinecap="round" />
    <path d="M40.6 71C42.6 72.6 45.4 72.4 46.8 70.8" fill="none" stroke={tone("gold", 5)} strokeWidth="1.4" strokeLinecap="round" />
    <ellipse cx="36" cy="66.8" rx="3.8" ry="2.5" fill={tone("petal", 4)} opacity=".75" />
    {[[34, 50, 1.1], [39.4, 45, 0.8], [52, 80, 1.1], [60, 81.6, 0.8]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={tone("gold", 4)} opacity=".6" />)}
  </>
);
/** A tiny star with rounded points, for the moon's tip. */
const StarDrop = ({ x, y, r = 8, ramp = "gold" }) => {
  let d = "";
  for (let i = 0; i < 10; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const k = i % 2 ? r * 0.5 : r;
    d += `${i ? "L" : "M"}${n1(x + Math.cos(a) * k)} ${n1(y + Math.sin(a) * k)}`;
  }
  return (
    <>
      <path d={`${d}Z`} fill={mat(ramp, "s")} stroke={tone(ramp, 3)} strokeWidth={r * 0.22} strokeLinejoin="round" />
      <path d={`M${n1(x - r * 0.44)} ${n1(y - r * 0.1)}L${n1(x - r * 0.08)} ${n1(y - r * 0.5)}`} stroke="var(--it-shine)" strokeWidth={r * 0.16} strokeLinecap="round" opacity=".9" />
    </>
  );
};

const MoonStand = () => (
  <>
    <Layer>
      <Contact x={50} w={20} />
      {/* a brass hoop on a foot */}
      <path d="M29 107.8C31 112.8 67 112.8 69 107.8Z" fill={mat("gold", "h")} />
      <ellipse cx="49" cy="107.4" rx="20" ry="4.4" fill={mat("gold", "d")} />
      <path d="M31 106.8C35 104.2 43 103.4 49 103.4" fill="none" stroke={tone("gold", 1)} strokeWidth="1" strokeLinecap="round" />
      <path d="M46.6 107L47 98H51L51.4 107Z" fill={mat("gold", "h")} />
      <ellipse cx="49" cy="56" rx="39" ry="43" fill="none" stroke={tone("gold", 5)} strokeWidth="3.4" />
      <ellipse cx="48.7" cy="55.7" rx="39" ry="43" fill="none" stroke={tone("gold", 3)} strokeWidth="2.3" />
      <path d="M10.6 50C12 30 27 13.6 47 12.6" fill="none" stroke={tone("gold", 1)} strokeWidth="1.1" strokeLinecap="round" />
      <path d="M87 64C85 80 74 94 58 97.6" fill="none" stroke={tone("gold", 1)} strokeWidth=".8" strokeLinecap="round" opacity=".7" />
    </Layer>
    <Layer c="it-dangle it-dangle--top">
      <path d="M49 13.6L56.4 35" stroke={tone("gold", 4)} strokeWidth="1" />
      <circle cx="49" cy="14.4" r="2.2" fill={mat("gold", "s")} />
      <g transform="translate(1 2)">
        <Moon />
      </g>
      <path d="M57.4 35.6L61.6 51" stroke={tone("gold", 4)} strokeWidth=".9" />
      <StarDrop x={62.6} y={58} r={7.6} />
    </Layer>
    <Glint x={34} y={44} r={7} />
  </>
);

const MoonHang = () => (
  <>
    <Layer>
      <Ring y={26} bead="lavender" />
      <path d="M48 26L55.6 34" stroke={tone("gold", 4)} strokeWidth="1.1" />
      <g transform="translate(-9.4 -5) scale(1.16)">
        <Moon />
      </g>
      <path d="M56 34L62 52" stroke={tone("gold", 4)} strokeWidth="1" />
      <StarDrop x={63} y={61} r={9} />
    </Layer>
    <Glint x={32} y={46} r={8} />
  </>
);

// ---------- the shell ----------

const fan = (cx, cy, R, from, to, ribs, squash = 1) => {
  const at = (a, k) => `${n1(cx + Math.cos(a) * k)} ${n1(cy + Math.sin(a) * k * squash)}`;
  const step = (to - from) / ribs;
  const wedge = (i) => {
    const a = from + i * step;
    return `M${n1(cx)} ${n1(cy)}L${at(a, R)}Q${at(a + step / 2, R * 1.11)} ${at(a + step, R)}Z`;
  };
  let edge = `M${n1(cx)} ${n1(cy)}L${at(from, R)}`;
  for (let i = 0; i < ribs; i += 1) edge += `Q${at(from + (i + 0.5) * step, R * 1.11)} ${at(from + (i + 1) * step, R)}`;
  return { wedge, edge: `${edge}Z`, at, step };
};

/** Half a scallop: ribs fanning out from the hinge at cx, cy, each with its light and its groove. */
const Fan = ({ cx, cy, R, from, to, ribs = 9, squash = 1 }) => {
  const f = fan(cx, cy, R, from, to, ribs, squash);
  return (
    <>
      <path d={f.edge} fill={mat("shell", "s")} />
      {Array.from({ length: ribs }, (_, i) => {
        const a = from + (i + 0.5) * f.step;
        const away = Math.max(0, Math.cos(a + Math.PI * 0.28));
        return (
          <g key={i}>
            <path d={f.wedge(i)} fill={tone("shell", 4)} opacity={n1(0.12 + away * 0.42)} />
            <path d={`M${f.at(a - f.step * 0.14, R * 0.2)}L${f.at(a - f.step * 0.16, R * 0.98)}`} stroke={tone("shell", 1)} strokeWidth={R * 0.045} strokeLinecap="round" opacity={n1(0.95 - away * 0.5)} />
            {i < ribs - 1 && <path d={`M${f.at(from + (i + 1) * f.step, R * 0.16)}L${f.at(from + (i + 1) * f.step, R * 0.97)}`} stroke={tone("shell", 5)} strokeWidth=".8" strokeLinecap="round" opacity=".55" />}
          </g>
        );
      })}
      {[0.5, 0.72, 0.88].map((k, j) => {
        let d = `M${f.at(from, R * k)}`;
        for (let i = 0; i < ribs; i += 1) d += `Q${f.at(from + (i + 0.5) * f.step, R * k * 1.09)} ${f.at(from + (i + 1) * f.step, R * k)}`;
        return <path key={k} d={d} fill="none" stroke={tone(j === 1 ? "petal" : "shell", j === 1 ? 4 : 2)} strokeWidth={j === 1 ? 2.2 : 1.2} opacity={j === 1 ? 0.34 : 0.6} />;
      })}
      <path d={f.edge} fill="none" stroke={tone("shell", 5)} strokeWidth=".7" strokeLinejoin="round" opacity=".7" />
    </>
  );
};

const ShellStand = () => (
  <>
    <Layer>
      <Contact x={48} w={31} />
      <Fan cx={48} cy={96} R={47} from={-Math.PI * 0.955} to={-Math.PI * 0.045} ribs={9} squash={0.98} />
      <ellipse cx="48" cy="97" rx="30" ry="9" fill={tone("shell", 5)} opacity=".55" />
      {/* the lower half: a shallow bowl, its scalloped lip towards us */}
      <path d="M13 95C15 91 30 89.4 48 89.4C66 89.4 81 91 83 95C82 106 68 112.6 48 112.6C28 112.6 14 106 13 95Z" fill={mat("shell", "h")} />
      <ellipse cx="48" cy="95.4" rx="33" ry="6" fill={tone("shell", 4)} />
      <ellipse cx="48" cy="96.2" rx="29" ry="4.4" fill={mat("petal", "v")} />
      <path d="M13 95Q17.6 102 23 99.4Q28.6 105.4 35 102Q41.6 107.4 48 103Q54.4 107.4 61 102Q67.4 105.4 73 99.4Q78.4 102 83 95C82 106 68 112.6 48 112.6C28 112.6 14 106 13 95Z" fill={mat("shell", "v")} stroke={tone("shell", 5)} strokeWidth=".6" strokeLinejoin="round" />
      <path d="M23 99.4C25.6 104.6 31 109 37 111.4M35 102C37 106 40 109.6 43.4 112M48 103V112.4M61 102C59 106 56 109.6 52.6 112M73 99.4C70.4 104.6 65 109 59 111.4" fill="none" stroke={tone("shell", 5)} strokeWidth=".8" strokeLinecap="round" opacity=".5" />
      <path d="M18 100C21 105 26 108.6 31 110.4M29 102.6C31 106.4 35 109.8 39 111.4" fill="none" stroke={tone("shell", 1)} strokeWidth="1.4" strokeLinecap="round" opacity=".9" />
      <ellipse cx="49.4" cy="97.6" rx="10" ry="2.4" fill={fx("contact")} />
      <circle cx="48" cy="88.4" r="9.6" fill={fx("pearl")} />
      <circle cx="44.6" cy="84.6" r="2.4" fill="var(--it-shine)" />
    </Layer>
    <Layer c="it-shimmer">
      <path d="M40.6 91.6C42.6 95.4 47.6 97 52.4 95" fill="none" stroke={tone("petal", 1)} strokeWidth="1.6" strokeLinecap="round" />
    </Layer>
    <Glint x={51} y={82} r={8} />
  </>
);

const ShellHang = () => (
  <>
    <Layer>
      <Ring y={28} bead="ice" />
      <Fan cx={48} cy={31} R={50} from={Math.PI * 0.17} to={Math.PI * 0.83} ribs={7} />
      <path d="M40 28.6C42 25.6 54 25.6 56 28.6L58.6 36C54 38.6 42 38.6 37.4 36Z" fill={mat("shell", "h")} stroke={tone("shell", 5)} strokeWidth=".6" />
      <path d="M48 85.6V91" stroke={tone("gold", 4)} strokeWidth="1.1" />
      <circle cx="48" cy="97.6" r="7" fill={fx("pearl")} />
      <circle cx="45.6" cy="94.8" r="1.8" fill="var(--it-shine)" />
    </Layer>
    <Glint x={36} y={54} r={8} />
  </>
);

// ---------- the key ----------

/** The key, upright around its middle: a heart to hold it by, at 0, -26; its teeth at 0, 26. */
const KeyArt = () => (
  <>
    <path d="M-2.4 -14H2.4V30C2.4 32.4 -2.4 32.4 -2.4 30Z" fill={mat("gold", "h")} stroke={tone("gold", 5)} strokeWidth=".5" />
    <path d="M2 15.6H10.6V20.4H7.6V22.6H11.6V28.4H2Z" fill={mat("gold", "d")} stroke={tone("gold", 5)} strokeWidth=".6" strokeLinejoin="round" />
    <path d="M3 17H10" stroke={tone("gold", 1)} strokeWidth="1" />
    <path d="M-4.4 -13.6H4.4V-10.4H-4.4ZM-3.8 -7.6H3.8V-5.2H-3.8Z" fill={mat("gold", "v")} stroke={tone("gold", 5)} strokeWidth=".5" />
    <path d={heartPath(0, -25.4, 28)} fill={mat("gold", "d")} stroke={tone("gold", 5)} strokeWidth=".7" />
    <path d={heartPath(0, -25.8, 15)} fill={tone("gold", 5)} />
    <path d={heartPath(0.3, -25.2, 14)} fill={mat("ruby", "s")} />
    <path d="M-4.4 -27.6C-4.4 -29.6 -3 -30.8 -1.6 -30.2" fill="none" stroke="var(--it-shine)" strokeWidth="1.2" strokeLinecap="round" />
    <path d="M-11.6 -26.6C-12 -31.4 -8.6 -34 -5.4 -33.4" fill="none" stroke="var(--it-shine)" strokeWidth="1.5" strokeLinecap="round" opacity=".9" />
    <path d="M-1.1 -9V28" stroke="var(--it-shine)" strokeWidth=".9" strokeLinecap="round" opacity=".85" />
  </>
);

const Tassel = ({ x, y, r = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`}>
    <path d="M-2.4 2.6L-3.8 11.6C-1.6 12.6 1.6 12.6 3.8 11.6L2.4 2.6Z" fill={mat("gold", "h")} />
    <path d="M-1.6 4L-2 12M0 4V12.2M1.6 4L2 12" stroke={tone("gold", 5)} strokeWidth=".45" opacity=".7" />
    <circle r="2.7" cy=".6" fill={mat("gold", "s")} />
  </g>
);

const KeyStand = () => (
  <>
    <Layer>
      <Contact x={48} w={36} />
      {/* a velvet cushion with gold piping */}
      <path d="M12.6 89C9 83 14 80.4 20 82.4C38 78 60 78 77 82.4C83 80.4 88 83 84.4 89C88.4 96 88.4 101 84.6 106C88 112 82 113.6 77 111.4C60 114.4 37 114.4 20 111.4C14.4 113.6 9 112 12.4 106C8.6 101 8.6 96 12.6 89Z" fill={mat("plum", "d")} />
      <path d="M20 83.4C38 79.4 60 79.4 77 83.4C80 88 72 92.6 48 92.6C26 92.6 17 88 20 83.4Z" fill={tone("plum", 1)} opacity=".4" />
      <path d="M14 106.4C30 110.8 67 110.8 83 106.4C86 110.8 81.6 112.4 77 110.8C60 113.8 37 113.8 20 110.8C15.4 112.4 11 110.8 14 106.4Z" fill={tone("plum", 5)} opacity=".7" />
      <path d="M12.4 97.6C28 102.4 69 102.4 84.8 97.6" fill="none" stroke={tone("gold", 5)} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M12.4 97C28 101.8 69 101.8 84.8 97" fill="none" stroke={tone("gold", 2)} strokeWidth="1.6" strokeDasharray="2.2 1" strokeLinecap="round" />
      <path d="M30 96C36 92 60 91 68 94" fill="none" stroke={tone("plum", 5)} strokeWidth="2.4" strokeLinecap="round" opacity=".35" />
      <Tassel x={12.4} y={97.6} r={16} />
      <Tassel x={85} y={97.6} r={-16} />
      {/* it lies across the cushion, leaning a little towards us */}
      <path d="M22 92C32 88 66 86 76 91C68 95.6 32 96.4 22 92Z" fill={fx("contact")} />
      <g transform="translate(48.4 74) rotate(57) scale(1.22)">
        <KeyArt />
        <g transform="translate(0 -9) rotate(-57)">
          <TinyBow x={0} y={0} s={0.86} ramp="satin" />
        </g>
      </g>
    </Layer>
    <Glint x={62} y={78} r={8} />
  </>
);

const KeyHang = () => (
  <>
    <Layer>
      <path d="M46.6 0C40 10 38 16 43.6 23M49.4 0C56 10 58 16 52.4 23" fill="none" stroke={tone("satin", 4)} strokeWidth="3.6" strokeLinecap="round" />
      <path d="M46.2 0C39.6 10 37.6 16 43.2 23M49 0C55.6 10 57.6 16 52 23" fill="none" stroke={tone("satin", 2)} strokeWidth="1.8" strokeLinecap="round" />
      <g transform="translate(48 73) scale(1.24)">
        <KeyArt />
      </g>
      <TinyBow x={48} y={22} s={1.1} ramp="satin" />
    </Layer>
    <Glint x={46.4} y={72} r={8} />
  </>
);

// ---------- the bow ----------

/** A big satin bow around its knot (0, 0): two loops you can see into, and the folds that make them. */
const BowLoops = () => (
  <>
    {[1, -1].map((side) => (
      <g key={side} transform={`scale(${side} 1)`}>
        {/* inside of the loop, then the band that wraps over it */}
        <path d="M-5 -2C-16 -17 -34 -23 -40 -13C-45 -3 -40 11 -32 14C-22 17 -11 10 -4 4Z" fill={mat("satin", side === 1 ? "d" : "v")} />
        <path d="M-9 -.4C-18 -8.6 -30 -13.6 -35.4 -9.4C-38.6 -4.4 -36 6 -30.6 8.6C-23 10.6 -14.6 6 -9 2.6Z" fill={tone("satin", 5)} opacity=".62" />
        <path d="M-9 -.4C-18 -8.6 -30 -13.6 -35.4 -9.4C-29 -9.6 -22 -5.6 -16 .6C-21 4.6 -26 7.6 -30.6 8.6C-23 10.6 -14.6 6 -9 2.6Z" fill={tone("satin", 4)} opacity=".9" />
        <path d="M-7 -2.6C-13 -8 -20 -13 -29 -16.6M-6.4 3.6C-13 8 -19 11.6 -27.4 13" fill="none" stroke={tone("satin", 5)} strokeWidth=".9" strokeLinecap="round" opacity=".5" />
        <path d={side === 1 ? "M-12 -10.6C-18 -15.6 -27 -19.4 -33.6 -18" : "M-13 -11.4C-17 -14.6 -22 -17.2 -27 -18.2"} fill="none" stroke="var(--it-shine)" strokeWidth="1.8" strokeLinecap="round" opacity=".85" />
        <path d="M-40.6 -6C-41.6 1 -38.6 8.6 -34 11.4" fill="none" stroke="var(--it-shine)" strokeWidth="1.2" strokeLinecap="round" opacity={side === 1 ? 0.7 : 0.25} />
      </g>
    ))}
  </>
);
const BowKnot = () => (
  <>
    <path d="M-6.4 -5.4C-2.6 -8 2.6 -8 6.4 -5.4C8 -1.6 8 3.6 6.4 7C2.6 9.4 -2.6 9.4 -6.4 7C-8 3.6 -8 -1.6 -6.4 -5.4Z" fill={mat("satin", "s")} stroke={tone("satin", 5)} strokeWidth=".5" strokeOpacity=".6" />
    <path d="M-2.6 -5.6C-3.6 -1 -3.4 4 -2.4 7.4M2.4 -5.4C3 -1 3 4 2.2 7.2" fill="none" stroke={tone("satin", 5)} strokeWidth=".7" strokeLinecap="round" opacity=".5" />
    <path d="M-5 -3.6C-3.6 -5.4 -1 -6.2 1.4 -6" fill="none" stroke="var(--it-shine)" strokeWidth="1.4" strokeLinecap="round" />
  </>
);
const BowTail = ({ side = 1 }) => (
  <g transform={`scale(${side} 1)`}>
    <path d="M-1 4C-5 14 -13 24 -18.6 41L-11.4 36.4L-6.6 44C-3.6 30 2.4 17 5 6Z" fill={mat("satin", side === 1 ? "d" : "v")} />
    <path d="M-1 4C-5 14 -13 24 -18.6 41L-15.6 39C-10 26 -2 15 1.6 5Z" fill="var(--it-shine)" opacity=".5" />
    <path d="M5 6C2.4 17 -3.6 30 -6.6 44L-8.6 40.8C-4 27 1 16 3 6Z" fill={tone("satin", 5)} opacity=".4" />
  </g>
);

const BowStand = () => (
  <>
    <Layer>
      <Contact x={48} w={36} />
    </Layer>
    {/* its tails hang down over the front of the ledge */}
    <Layer c="it-tail">
      <g transform="translate(48 92)">
        <BowTail />
      </g>
    </Layer>
    <Layer c="it-tail it-tail--late">
      <g transform="translate(48 92)">
        <BowTail side={-1} />
      </g>
    </Layer>
    <Layer>
      <g transform="translate(48 91)">
        <BowLoops />
        <BowKnot />
      </g>
    </Layer>
  </>
);

const BowHang = () => (
  <>
    <Layer c="it-tail it-tail--hang">
      <g transform="translate(48 46) scale(1 1.25)">
        <BowTail />
      </g>
    </Layer>
    <Layer c="it-tail it-tail--hang it-tail--late">
      <g transform="translate(48 46) scale(1 1.25)">
        <BowTail side={-1} />
      </g>
    </Layer>
    <Layer>
      <g transform="translate(48 42)">
        <BowLoops />
        <BowKnot />
      </g>
    </Layer>
  </>
);

// ---------- the snowflake ----------

const ARM = "M0 0V-30M0 -22L-6.4 -28.4M0 -22L6.4 -28.4M0 -13.6L-8 -21.6M0 -13.6L8 -21.6";
const SIX = [0, 60, 120, 180, 240, 300];
const Flake = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {SIX.map((a) => (
      <path key={`a${a}`} d={ARM} transform={`rotate(${a})`} fill="none" stroke={tone("ice", 5)} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" opacity=".85" />
    ))}
    {SIX.map((a, i) => (
      <path key={`b${a}`} d={ARM} transform={`translate(-.4 -.5) rotate(${a})`} fill="none" stroke={tone("ice", i > 1 && i < 4 ? 3 : 2)} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
    ))}
    {SIX.map((a) => (
      <path key={`c${a}`} d={ARM} transform={`translate(-.9 -1) rotate(${a})`} fill="none" stroke="var(--it-shine)" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" opacity=".95" />
    ))}
    {SIX.map((a) => (
      <circle key={`d${a}`} cx="0" cy="-30.6" r="2.5" transform={`rotate(${a})`} fill={mat("ice", "s")} stroke={tone("ice", 5)} strokeWidth=".4" />
    ))}
    <path d="M0 -8.4L7.3 -4.2V4.2L0 8.4L-7.3 4.2V-4.2Z" fill={mat("ice", "d")} stroke={tone("ice", 5)} strokeWidth=".7" strokeLinejoin="round" />
    <path d="M0 -8.4V0L7.3 -4.2M0 0L-7.3 -4.2M0 0V8.4" fill="none" stroke="var(--it-shine)" strokeWidth=".7" opacity=".9" />
  </g>
);

const SnowflakeStand = () => (
  <>
    <Layer>
      <Contact x={48} w={27} />
      {/* it stands in a little heap of snow */}
      <path d="M17 109C18 102 26 99.6 33 100C37 95.6 50 94 58 97.6C66 96.4 76 101 79 108.6C76 113.4 22 113.8 17 109Z" fill={mat("ice", "v")} />
    </Layer>
    <Layer c="it-rock">
      <Flake x={48} y={62} s={1.22} />
    </Layer>
    <Layer>
      <path d="M17 109C19 104.6 25 103.4 31 104.4C36 100.6 46 100.4 52 103.4C60 100.6 74 103 79 108.6C76 113.6 22 114 17 109Z" fill={mat("ice", "d")} />
      <path d="M20.4 106.6C23 104.8 27 104.4 30.6 105.2M37 103.4C42 101.6 47.6 102.2 51.4 104.4" fill="none" stroke="var(--it-shine)" strokeWidth="1.6" strokeLinecap="round" />
    </Layer>
    <Glint x={66} y={40} r={8} />
  </>
);

const SnowflakeHang = () => (
  <>
    <Layer>
      <Ring y={26} bead="ice" />
      <Flake x={48} y={67} s={1.2} />
    </Layer>
    <Glint x={66} y={46} r={8} />
  </>
);

// ---------- the pumpkin ----------

const PumpkinBody = () => (
  <>
    <ellipse cx="22" cy="0" rx="13" ry="16" fill={tone("pumpkin", 4)} />
    <ellipse cx="-22" cy="0" rx="13" ry="16" fill={mat("pumpkin", "s")} />
    <ellipse cx="14" cy="0" rx="14" ry="19" fill={mat("pumpkin", "s")} />
    <ellipse cx="14" cy="0" rx="14" ry="19" fill={tone("pumpkin", 5)} opacity=".2" />
    <ellipse cx="-14" cy="0" rx="14" ry="19" fill={mat("pumpkin", "s")} />
    <ellipse cx="0" cy=".4" rx="12.6" ry="20.4" fill={mat("pumpkin", "s")} />
    <path d="M-11.6 -8C-13.6 0 -12.6 10 -8.4 16M11.6 -8C13.6 0 12.6 10 8.4 16M-25 -8C-28 0 -27 8 -23 13M25 -8C28 0 27 8 23 13" fill="none" stroke={tone("pumpkin", 5)} strokeWidth="1.1" strokeLinecap="round" opacity=".55" />
    <path d="M-6 -13C-8 -6 -8 3 -5.6 9M-20 -11C-23 -5 -23 2 -21 7" fill="none" stroke="var(--it-shine)" strokeWidth="2" strokeLinecap="round" opacity=".6" />
    <ellipse cx="0" cy="-17" rx="9" ry="3" fill={tone("pumpkin", 5)} opacity=".6" />
    <path d="M-5 -16.6C-3.4 -21 -3.4 -26 -7 -30L.6 -31.6C2.4 -27 3 -21 5.4 -16.6C2 -18.4 -2 -18.4 -5 -16.6Z" fill={mat("leaf", "h")} stroke={tone("leaf", 5)} strokeWidth=".5" />
    <path d="M-1.4 -18C-.6 -22 -1 -27 -3 -30.6" fill="none" stroke={tone("leaf", 1)} strokeWidth=".8" opacity=".7" />
    <path d="M4.6 -20C10 -28 20 -28.6 26 -23C22 -21 22 -17.6 18 -16.6C14 -15 8 -15.6 4.6 -20Z" fill={mat("leaf", "d")} stroke={tone("leaf", 5)} strokeWidth=".4" />
    <path d="M6 -20C12 -22.6 18 -23.6 24 -23" fill="none" stroke={tone("leaf", 1)} strokeWidth=".7" strokeLinecap="round" />
    <path d="M-5 -20C-12 -21 -14 -26 -10.6 -28C-7.6 -29.4 -6.6 -25.4 -9.6 -24.6C-14 -23.4 -19 -25 -20.4 -30" fill="none" stroke={tone("leaf", 3)} strokeWidth="1.3" strokeLinecap="round" />
  </>
);
const Ladybird = ({ x, y, r = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`}>
    <circle cx="0" cy="-3.4" r="1.9" fill={tone("plum", 5)} />
    <ellipse cx="0" cy="0" rx="3.2" ry="3.7" fill={mat("ruby", "s")} />
    <path d="M0 -3.6V3.6" stroke={tone("plum", 5)} strokeWidth=".6" />
    {[[-1.5, -0.8], [1.5, -0.8], [-1.2, 1.7], [1.2, 1.7]].map(([dx, dy], i) => <circle key={i} cx={dx} cy={dy} r=".65" fill={tone("plum", 5)} />)}
  </g>
);

const PumpkinStand = () => (
  <>
    <Layer>
      <Contact x={48} w={29} />
      <g transform="translate(48 89.4) scale(1.12)">
        <PumpkinBody />
      </g>
    </Layer>
    <Layer c="it-stroll">
      <Ladybird x={35} y={82} r={24} />
    </Layer>
  </>
);
const PumpkinHang = () => (
  <>
    <Layer>
      <Ring y={28} bead="pumpkin" />
      <path d="M48 28V40" stroke={tone("gold", 4)} strokeWidth="1.4" />
      <g transform="translate(49.4 74) scale(1.14)">
        <PumpkinBody />
      </g>
    </Layer>
    <Layer c="it-stroll">
      <Ladybird x={36} y={68} r={24} />
    </Layer>
  </>
);

export const star = { stand: StarStand, hang: StarHang, outline: "M47.6 52L58 72L78 75L63 89L67 111L47.6 100L28 111L32 89L17 75L37 72Z" };
export const heart = { stand: HeartStand, hang: HeartHang, how: "stick", outline: "M50 111C30 98 10 84 10 66C10 50 22 43 32 43C40 43 46 47 48 52C52 46 58 42 64 42C74 42 85 50 85 62C86 80 70 94 50 111Z" };
export const cherry = { stand: CherryStand, hang: CherryHang, outline: "M38 107.2C42 102 76 102 80 107.6C78 112.6 40 112.6 38 107.6ZM15 78C15 70 20 64 28 64C36 64 40 70 40 77C40 85 35 89 28 89C20 89 15 85 15 78ZM43 82C43 74 48 69 56 69C64 69 69 74 69 81C69 89 64 94 56 94C48 94 43 89 43 82Z" };
export const moon = { stand: MoonStand, hang: MoonHang, outline: "M29 107.4C33 102 65 102 69 107.8C67 112.8 31 112.8 29 107.8ZM57 35C40 33 27 45.6 27 61.6C27 78 40.6 90.6 56.4 89.4C66 88.6 73.6 83 77.4 75C71 79 61.6 79 55 73.4C44 64 45 45 57 35Z" };
export const shell = { stand: ShellStand, hang: ShellHang, outline: "M13 95C0 78 14 50 48 46C82 50 96 78 83 95C82 106 68 112.6 48 112.6C28 112.6 14 106 13 95Z" };
export const key = { stand: KeyStand, hang: KeyHang, how: "tie", outline: "M12.6 89C9 83 14 80.4 20 82.4C38 78 60 78 77 82.4C83 80.4 88 83 84.4 89C88.4 96 88.4 101 84.6 106C88 112 82 113.6 77 111.4C60 114.4 37 114.4 20 111.4C14.4 113.6 9 112 12.4 106C8.6 101 8.6 96 12.6 89Z" };
export const bow = { stand: BowStand, hang: BowHang, how: "pin", outline: "M43 89C32 74 14 68 8 78C3 88 8 102 16 105C26 108 37 101 44 95L52 95C59 101 70 108 80 105C88 102 93 88 88 78C82 68 64 74 53 89Z" };
export const snowflake = { stand: SnowflakeStand, hang: SnowflakeHang, outline: "M17 109C18 102 26 99.6 33 100C37 95.6 50 94 58 97.6C66 96.4 76 101 79 108.6C76 113.4 22 113.8 17 109Z" };
export const pumpkin = { stand: PumpkinStand, hang: PumpkinHang, outline: "M48 68C30 64 9 74 10 90C11 104 24 112 48 112C72 112 85 104 86 90C87 74 66 64 48 68Z" };
