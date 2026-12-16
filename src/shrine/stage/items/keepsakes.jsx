// The keepsakes: a folded note sealed with a heart (its words open when it's tapped), a paper crane, a
// jar of fireflies, a crocheted bunny, a snow globe with the two of you in it.
import { fx, mat, tone } from "./materials.js";
import { Contact, Layer, Ring, TinyBow, heartPath } from "./parts.jsx";

const n1 = (v) => Math.round(v * 10) / 10;

// ---------- the note ----------

/** A few lines in somebody's handwriting: never words, only their shape. */
const Scribble = ({ d, w = 1.1 }) => <path d={d} fill="none" stroke={tone("plum", 4)} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity=".75" />;

/** A seal of red wax with a heart pressed into it. */
const Seal = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-1 -9.6C3.4 -10.6 5 -7.8 7.6 -6.4C10.6 -4.4 9.2 -1.6 10 1C10.6 4.6 7.4 5.4 6 7.8C3.8 10.6 1 9 -1.6 9.8C-5 10.2 -6 7 -8.2 5.2C-10.8 3 -9.4 .2 -9.6 -2.4C-9.4 -6 -6.4 -5.8 -4.6 -7.6C-3.4 -8.8 -2.4 -9.4 -1 -9.6Z" fill={tone("ruby", 5)} opacity=".35" transform="translate(.9 1.5)" />
    <path d="M-1 -9.6C3.4 -10.6 5 -7.8 7.6 -6.4C10.6 -4.4 9.2 -1.6 10 1C10.6 4.6 7.4 5.4 6 7.8C3.8 10.6 1 9 -1.6 9.8C-5 10.2 -6 7 -8.2 5.2C-10.8 3 -9.4 .2 -9.6 -2.4C-9.4 -6 -6.4 -5.8 -4.6 -7.6C-3.4 -8.8 -2.4 -9.4 -1 -9.6Z" fill={mat("ruby", "s")} />
    <circle cx=".1" cy=".1" r="6.5" fill={tone("ruby", 4)} opacity=".65" />
    <circle cx=".4" cy=".5" r="6.2" fill={mat("ruby", "d")} />
    <path d={heartPath(0.4, 1, 8.6)} fill={tone("ruby", 5)} opacity=".6" />
    <path d={heartPath(0.1, 0.5, 7.8)} fill={tone("ruby", 2)} />
    <path d="M-7.6 -2.6C-7 -5.4 -4.6 -6.8 -2.4 -7.8" fill="none" stroke="var(--it-shine)" strokeWidth="1.3" strokeLinecap="round" opacity=".7" />
  </g>
);

const NoteStand = () => (
  <>
    <Layer>
      <Contact x={47} w={31} />
      {/* the back of the folded sheet, standing behind the front like a little tent */}
      <path d="M20 51L72 43.6L84.4 103.4C74 106.6 66 108 60 108Z" fill={mat("paper", "v")} stroke={tone("paper", 5)} strokeWidth=".5" strokeLinejoin="round" />
      <path d="M72 43.6L84.4 103.4C82 104.2 79 105 76.4 105.6L70 52Z" fill={tone("paper", 5)} opacity=".5" />
      <Scribble d="M74.6 64C75.6 63 76.2 65 77.2 64M75.8 71C76.8 70 77.6 72 78.8 71M77 78C78 77 79 79 80 78" w={0.8} />
    </Layer>
    <Layer c="it-page">
      <path d="M14 53C13.6 52 14.4 51 15.6 50.8L70.6 43.2C71.6 43 72.4 43.6 72.4 44.6L74.6 107.4C74.6 108.8 73.8 109.6 72.6 109.8L19.8 112.2C18.4 112.2 17.6 111.6 17.4 110.4Z" fill={mat("paper", "d")} />
      <path d="M14 53C13.6 52 14.4 51 15.6 50.8L70.6 43.2C71.6 43 72.4 43.6 72.4 44.6L74.6 107.4C74.6 108.8 73.8 109.6 72.6 109.8L19.8 112.2C18.4 112.2 17.6 111.6 17.4 110.4Z" fill={fx("shadeh")} opacity=".5" />
      <path d="M14.6 51.6L71.6 43.6" stroke="var(--it-shine)" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M17.6 110.8L73.8 108.4M74.6 107L72.6 46" fill="none" stroke={tone("paper", 5)} strokeWidth=".7" strokeLinecap="round" opacity=".7" />
      {/* a crease across the middle, where it was folded again */}
      <path d="M15.6 80.6L73.4 75.4" stroke={tone("paper", 5)} strokeWidth=".7" opacity=".6" />
      <path d="M15.8 81.8L73.6 76.6" stroke="var(--it-shine)" strokeWidth="1" opacity=".9" />
      <Scribble d="M22 61.6C23 59 24.4 58.6 25 61C25.8 58.4 27.4 58.2 28 60.4C29 59.4 30.4 59 31.4 60M35 59.8C36.4 57 38 57 38.4 59.4C39.8 57.6 41 57.4 42 58.8C43.4 57.4 45 57.2 46.4 58.2M50 57.8C51.4 55 53 55.2 53.4 57.4C55 55.8 57 55.4 58.6 56.4" />
      <Scribble d="M22.6 69.4C24 67 25.4 67.2 26 69C27.4 67.4 29.4 67.2 31 68.2C32.6 67 34.6 66.6 36 67.8M40 67.2C41.6 65 43 65.2 43.6 66.8C45.4 65.4 47.6 65 49.6 66" />
      <Scribble d="M24 103C25.4 101 27 101 27.6 102.6C29.4 101.2 31.6 101 33.6 102" w={1} />
      <path d={heartPath(39, 101.4, 5)} fill={tone("ruby", 3)} opacity=".85" />
      {/* its corner, turned down by a thumb */}
      <path d="M60.6 44.6C62.6 50 67 53.4 72.8 54.4L72.4 44.8C72.3 43.6 71.6 43 70.6 43.2Z" fill={tone("paper", 4)} opacity=".5" />
      <Seal x={46} y={87} s={1.12} />
    </Layer>
  </>
);

const NoteHang = () => (
  <Layer>
    {/* pinned up, with a strip of twine tied round it */}
    <path d="M15 20C33 15.6 60 13.4 79 14.8C80.6 34 81.4 60 81 84C60 88.4 37 91 18.6 91C15.6 68 14.4 42 15 20Z" fill={fx("contact")} transform="translate(3 5)" opacity=".7" />
    <path d="M15 20C33 15.6 60 13.4 79 14.8C80.6 34 81.4 60 81 84C60 88.4 37 91 18.6 91C15.6 68 14.4 42 15 20Z" fill={mat("paper", "d")} stroke={tone("paper", 5)} strokeWidth=".6" />
    <path d="M15.4 20.6C33 16.4 60 14.2 78.6 15.6" fill="none" stroke="var(--it-shine)" strokeWidth="1.6" />
    <path d="M15 43.6C36 40.6 60 38 80.4 37.4M17 67.6C38 66 61 63.4 81 62" fill="none" stroke={tone("paper", 5)} strokeWidth=".7" opacity=".55" />
    <path d="M15 44.8C36 41.8 60 39.2 80.4 38.6M17 68.8C38 67.2 61 64.6 81 63.2" fill="none" stroke="var(--it-shine)" strokeWidth="1" />
    <Scribble d="M25 31.4C26.4 28.6 28 28.4 28.6 30.8C30 28.8 31.6 28.4 32.6 30.4C34.4 28.8 36.6 28.4 38.4 29.4M43 29.6C44.6 26.6 46.4 26.8 47 29C49 27 51.4 26.6 53.4 27.8M58 28C59.6 25.4 61.4 25.6 62 27.6C64 26 66.6 25.8 68.6 27" w={1.4} />
    <Scribble d="M26.6 78.6C28.4 76 30.2 76.2 31 78.2C33 76.6 35.6 76.2 38 77.6" w={1.4} />
    <path d="M81 84C60 88.4 37 91 18.6 91L18.2 88C37 88 60 85.4 81 81.4Z" fill={tone("paper", 5)} opacity=".3" />
    <Seal x={50} y={56} s={1.36} />
    <ellipse cx="50" cy="18.4" rx="6" ry="2.2" fill={fx("contact")} />
    <circle cx="48" cy="14.4" r="5" fill={mat("gold", "s")} stroke={tone("gold", 5)} strokeWidth=".4" />
    <circle cx="46.4" cy="12.6" r="1.4" fill="var(--it-shine)" opacity=".9" />
  </Layer>
);

// ---------- the crane ----------

/** An origami crane, around its body at 48, 84. The near wing is its own sheet: it lifts. */
const CraneBody = () => (
  <>
    {/* far wing */}
    <path d="M46 80L66 74L80 33Z" fill={tone("petal", 4)} />
    <path d="M56 77.4L66 74L80 33Z" fill={tone("petal", 5)} opacity=".45" />
    {/* tail */}
    <path d="M55 92L64 78L92 52Z" fill={tone("petal", 3)} />
    <path d="M55 92L92 52L66 89Z" fill={tone("petal", 5)} />
    {/* neck and head */}
    <path d="M43 91L30 80L14 45.6Z" fill={tone("petal", 3)} />
    <path d="M43 91L14 45.6L25 84Z" fill={tone("petal", 5)} />
    <path d="M14 45.6L24.6 63L3.6 59.6Z" fill={tone("petal", 2)} />
    <path d="M14 45.6L3.6 59.6L15.4 54.6Z" fill={tone("petal", 4)} />
    {/* body, folded to a keel */}
    <path d="M30 88L48 75L67 88L49 107Z" fill={mat("petal", "d")} />
    <path d="M49 107L48 75L67 88Z" fill={tone("petal", 4)} opacity=".8" />
    <path d="M30 88L49 107L67 88" fill="none" stroke={tone("petal", 5)} strokeWidth=".6" strokeLinejoin="round" opacity=".6" />
    <path d="M48 75L49 107" stroke={tone("petal", 1)} strokeWidth=".8" opacity=".8" />
    <path d="M14 45.6L43 91M92 52L55 92" stroke="var(--it-shine)" strokeWidth=".7" opacity=".8" />
  </>
);
const CraneWing = () => (
  <>
    <path d="M33 84L66 84L37 25Z" fill={mat("petal", "d")} />
    <path d="M51 84L66 84L37 25Z" fill={tone("petal", 4)} opacity=".6" />
    <path d="M37 25L33 84M37 25L51 84" fill="none" stroke="var(--it-shine)" strokeWidth=".8" opacity=".85" />
    <path d="M33 84L37 25L66 84" fill="none" stroke={tone("petal", 5)} strokeWidth=".5" strokeLinejoin="round" opacity=".5" />
    {/* the paper's print: gold blossoms, smaller towards the tip */}
    {[[40, 74, 3.4], [50, 76.6, 2.8], [42.6, 61.6, 2.8], [38.6, 50, 2.2], [45.6, 68, 1.6], [57.4, 78.6, 2], [39, 40, 1.6]].map(([x, y, r], i) => (
      <g key={i} transform={`translate(${x} ${y}) rotate(${i * 31})`}>
        {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy={-r * 0.56} rx={r * 0.34} ry={r * 0.5} transform={`rotate(${a})`} fill={tone("gold", i % 2 ? 2 : 3)} />)}
        <circle r={r * 0.2} fill={tone("ruby", 3)} />
      </g>
    ))}
  </>
);

const CraneStand = () => (
  <>
    <Layer>
      <Contact x={49} w={19} />
      <g transform="translate(0 5)">
        <CraneBody />
      </g>
    </Layer>
    <Layer c="it-wing">
      <g transform="translate(0 5)">
        <CraneWing />
      </g>
    </Layer>
  </>
);
const CraneHang = () => (
  <>
    <Layer>
      <path d="M48 0V72" stroke={tone("gold", 4)} strokeWidth="1" />
      <circle cx="48" cy="22" r="2.6" fill={mat("ruby", "s")} />
      <circle cx="48" cy="28" r="1.7" fill={mat("gold", "s")} />
      <CraneBody />
      <path d="M49 107V113" stroke={tone("gold", 4)} strokeWidth=".9" />
      <circle cx="49" cy="115" r="2.6" fill={mat("ruby", "s")} />
    </Layer>
    <Layer c="it-wing it-wing--hang">
      <CraneWing />
    </Layer>
  </>
);

// ---------- the fireflies ----------

const JAR = "M30 40C30 46 23 48 23 57L23 101C23 109 27 112.4 35 112.4L61 112.4C69 112.4 73 109 73 101L73 57C73 48 66 46 66 40Z";

const JarBack = () => (
  <>
    <path d={JAR} fill="var(--it-glass-body)" />
    <path d={JAR} fill={fx("dusk")} />
    {/* moss and grass from the garden, and one small flower */}
    <path d="M24.4 98C30 93.6 37 95.6 41 94C48 91.6 58 94.4 63 94.6C67 94.6 70 96 71.8 98L71.8 102C71.6 108.6 68.4 111.2 61 111.2L35 111.2C27.6 111.2 24.4 108.6 24.2 102Z" fill={mat("leaf", "v")} />
    <path d="M33 97C32 86 28.6 79 28.4 72C33 79 36 87 36.4 96.6ZM42 96C43 84 40 76 41.4 66C46 75 46.6 86 45.6 96ZM56 96C56 87 60 79 65.6 73C64.4 81 61.6 89 59.6 96.4ZM50 96C50 90 52.4 85 52 79C55 84 54.6 91 53.4 96.4Z" fill={mat("leaf", "v")} />
    <path d="M34.8 96C34.4 88 31.6 80 29 74M44 95C45 86 43.6 77 42 69M57.8 96C58.4 88 61.4 80 64.6 75" fill="none" stroke={tone("leaf", 1)} strokeWidth=".6" strokeLinecap="round" opacity=".7" />
    {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-2.6" rx="1.7" ry="2.4" transform={`translate(51.6 77.4) rotate(${a})`} fill={mat("milk", "v")} />)}
    <circle cx="51.6" cy="77.4" r="1.4" fill={mat("gold", "s")} />
  </>
);
const JarFront = () => (
  <>
    <path d={JAR} fill={fx("glass")} />
    <path d={JAR} fill="none" stroke="var(--it-glass-edge)" strokeWidth="1.1" />
    <path d="M28.6 100L28.6 59C28.6 55 30 52.6 33 50.6" fill="none" stroke="var(--it-shine)" strokeWidth="3" strokeLinecap="round" opacity=".85" />
    <path d="M67.6 62L67.6 92" stroke="var(--it-shine)" strokeWidth="1.2" strokeLinecap="round" opacity=".6" />
    <path d="M27 106C30 110.6 35 111 48 111C61 111 66 110.6 69 106" fill="none" stroke="var(--it-shine)" strokeWidth="1.5" strokeLinecap="round" opacity=".6" />
  </>
);
/** The lid: a round of gingham cloth over the mouth, tied with string. */
const JarLid = () => (
  <>
    <path d="M25 46C22.6 47 20.4 46.4 19.4 44.6C23 42 25 38 27.4 33.6C31 27.6 65 27.6 68.6 33.6C71 38 73 42 76.6 44.6C75.6 46.4 73.4 47 71 46C69.4 48 66.6 48.2 64.6 46.8C62.4 48.8 59.4 48.8 57.4 47C55 49 51.6 49 49.6 47.2C47.4 49 44 49 42 47C39.6 48.8 36.4 48.8 34.4 46.8C31.6 48.4 27.4 48.2 25 46Z" fill={mat("petal", "d")} />
    <path d="M33 30.6C30 36 28.6 41 27 46.4M41 29.4C39.4 35 38.6 41 38 47.6M49 29C49 35 49.4 41 49.6 47M57 29.4C58.4 35 59.4 41 60.4 47.6M64 31C66.4 36 68 41 69.6 46" fill="none" stroke={tone("petal", 5)} strokeWidth="2" opacity=".42" />
    <path d="M27 34.6C36 31.6 60 31.6 69 34.6M22.6 42C36 45 60 45 73.6 42" fill="none" stroke={tone("petal", 5)} strokeWidth="2" opacity=".34" />
    <path d="M28.6 35C33 29.6 44 29 52 29.4" fill="none" stroke="var(--it-shine)" strokeWidth="1.5" strokeLinecap="round" opacity=".8" />
    <path d="M27 36.4C36 40.2 60 40.2 69 36.4L69.4 39.4C60 43.2 36 43.2 26.4 39.4Z" fill={mat("wood", "h")} />
    <path d="M27.4 38C38 41.6 58 41.6 68.6 38" fill="none" stroke={tone("wood", 5)} strokeWidth=".6" strokeDasharray="1.4 1.2" />
    <TinyBow x={40} y={41} s={0.66} ramp="wood" />
  </>
);
const Firefly = ({ x, y, c }) => (
  <Layer c={`it-firefly ${c}`} style={{ transformOrigin: `${(x / 96) * 100}% ${(y / 120) * 100}%` }}>
    <circle cx={x} cy={y} r="13" fill={fx("firefly")} />
    <ellipse cx={x} cy={y - 2.2} rx="1.3" ry="1.9" fill={tone("plum", 5)} />
    <circle cx={x} cy={y + 0.8} r="2.1" fill="var(--it-flame-white)" />
    <path d={`M${x - 0.6} ${y - 1.8}C${x - 2.6} ${y - 4.8} ${x - 5} ${y - 4.6} ${x - 4.6} ${y - 3}C${x - 4.2} ${y - 1.6} ${x - 2} ${y - 1.2} ${x - 0.6} ${y - 1.8}ZM${x + 0.8} ${y - 1.8}C${x + 2} ${y - 5.2} ${x + 4.4} ${y - 5.4} ${x + 4.4} ${y - 3.6}C${x + 4.2} ${y - 2} ${x + 2.4} ${y - 1.4} ${x + 0.8} ${y - 1.8}Z`} fill="var(--it-shine)" opacity=".75" />
  </Layer>
);
const Fireflies = () => (
  <>
    <Firefly x={38} y={64} c="it-firefly--a" />
    <Firefly x={60} y={60} c="it-firefly--b" />
    <Firefly x={49} y={87} c="it-firefly--c" />
  </>
);

const FirefliesStand = () => (
  <>
    <Layer>
      <Contact x={48} w={27} />
      <JarBack />
    </Layer>
    <Fireflies />
    <Layer>
      <JarFront />
      <JarLid />
    </Layer>
  </>
);
const FirefliesHang = () => (
  <>
    <Layer>
      <path d="M48 0V8" stroke={tone("gold", 4)} strokeWidth="1.3" />
      <path d="M27 40C22 18 38 8 48 8C58 8 74 18 69 40" fill="none" stroke={tone("gold", 5)} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M26.6 39.6C21.6 18 38 7.4 48 7.4C54 7.4 62 11 66.6 19" fill="none" stroke={tone("gold", 2)} strokeWidth=".9" strokeLinecap="round" />
      <JarBack />
    </Layer>
    <Fireflies />
    <Layer>
      <JarFront />
      <JarLid />
    </Layer>
  </>
);

// ---------- the bunny ----------

/** Rows of crochet stitches over a rounded shape: small v's, lighter where the light falls. */
const Stitches = ({ rows }) => (
  <>
    {rows.map(([x1, x2, y, sag], r) => {
      const count = Math.max(2, Math.round((x2 - x1) / 4.6));
      let d = "";
      for (let i = 0; i <= count; i += 1) {
        const t = i / count;
        const x = x1 + (x2 - x1) * t;
        const yy = y + sag * 4 * t * (1 - t);
        d += `M${n1(x - 1.5)} ${n1(yy - 1.1)}L${n1(x)} ${n1(yy + 1)}L${n1(x + 1.5)} ${n1(yy - 1.1)}`;
      }
      return (
        <g key={r}>
          <path d={d} fill="none" stroke={tone("yarn", 5)} strokeWidth=".8" strokeLinecap="round" strokeLinejoin="round" opacity=".42" transform="translate(.3 .6)" />
          <path d={d} fill="none" stroke={tone("yarn", 1)} strokeWidth=".9" strokeLinecap="round" strokeLinejoin="round" opacity=".9" />
        </g>
      );
    })}
  </>
);

const BunnyEar = ({ flop = false }) => (
  <>
    <path d={flop ? "M0 4C-3 -10 -2 -22 5 -26C14 -30 24 -22 26 -11C27 -3 20 -1 16.6 -6C13 -12 9 -13 7.6 -6C7 -2 7.6 1 8 4Z" : "M-6 5C-11 -10 -10 -30 -2 -32C6.6 -33 8.6 -14 6 5Z"} fill={mat("yarn", "d")} />
    <path d={flop ? "M3 0C1.6 -9 2.6 -18 7 -20.6C12 -23 18 -18 21 -11" : "M-2.6 2C-6 -9 -5.6 -24 -1.6 -25.6C3 -26 3.6 -11 2.4 2Z"} fill={flop ? "none" : mat("petal", "v")} stroke={flop ? tone("petal", 3) : "none"} strokeWidth={flop ? 5 : 0} strokeLinecap="round" />
    <path d={flop ? "M.6 2C-1.6 -10 -.4 -20 5.4 -23.6" : "M-6.6 2C-9.8 -10 -9 -26 -3.4 -29.6"} fill="none" stroke={tone("yarn", 1)} strokeWidth="1.3" strokeDasharray=".4 2.5" strokeLinecap="round" />
  </>
);

const BunnyBody = () => (
  <>
    {/* feet, body, arms holding a heart */}
    <path d="M48 78C34 78 27 88 27 98C27 107 34 111.6 48 111.6C62 111.6 69 107 69 98C69 88 62 78 48 78Z" fill={mat("yarn", "s")} />
    <Stitches rows={[[34, 62, 87, 1.6], [31, 65, 93, 2], [30, 66, 99, 2.2], [32, 64, 105, 1.8]]} />
    <ellipse cx="35.6" cy="108.6" rx="9.4" ry="5" fill={mat("yarn", "s")} />
    <ellipse cx="61" cy="108.6" rx="9.4" ry="5" fill={mat("yarn", "s")} />
    <path d="M30 108.4C31 106.4 34 105.2 37 105.4M55.6 108.4C56.6 106.4 59.6 105.2 62.6 105.4" fill="none" stroke={tone("yarn", 1)} strokeWidth="1.3" strokeDasharray=".4 2.3" strokeLinecap="round" />
    <path d={heartPath(48.4, 97, 18)} fill={mat("ruby", "s")} />
    <path d="M42.6 92.6C42.6 90.4 44.4 89.2 46 89.8" fill="none" stroke="var(--it-shine)" strokeWidth="1.5" strokeLinecap="round" opacity=".8" />
    <ellipse cx="36.4" cy="96.4" rx="5.2" ry="4.2" transform="rotate(28 36.4 96.4)" fill={mat("yarn", "s")} />
    <ellipse cx="60.4" cy="96.4" rx="5.2" ry="4.2" transform="rotate(-28 60.4 96.4)" fill={mat("yarn", "s")} />
  </>
);
const BunnyHead = () => (
  <>
    <path d="M48 42C33 42 25.6 51 25.6 62C25.6 73 34 80.4 48 80.4C62 80.4 70.4 73 70.4 62C70.4 51 63 42 48 42Z" fill={mat("yarn", "s")} />
    <Stitches rows={[[37, 59, 47.4, -0.8], [32, 64, 53, -0.2], [29, 67, 72.6, 1.6]]} />
    <ellipse cx="32.8" cy="67.4" rx="4.4" ry="2.9" fill={tone("petal", 4)} opacity=".6" />
    <ellipse cx="62.8" cy="67.4" rx="4.4" ry="2.9" fill={tone("petal", 4)} opacity=".6" />
    <circle cx="38.4" cy="61.8" r="3" fill={tone("plum", 5)} />
    <circle cx="57.4" cy="61.8" r="3" fill={tone("plum", 5)} />
    <circle cx="37.4" cy="60.7" r="1.05" fill="var(--it-shine)" />
    <circle cx="56.4" cy="60.7" r="1.05" fill="var(--it-shine)" />
    <path d="M45.6 65.6C46.4 64.6 49.6 64.6 50.4 65.6C50 67.4 48.8 68.2 48 68.2C47.2 68.2 46 67.4 45.6 65.6Z" fill={mat("petal", "d")} stroke={tone("petal", 5)} strokeWidth=".6" />
    <path d="M48 68.4V70.2M44.6 70.6C45.6 72.6 47.6 72.2 48 70.4C48.4 72.2 50.4 72.6 51.4 70.6" fill="none" stroke={tone("plum", 5)} strokeWidth="1.1" strokeLinecap="round" />
    {/* a knitted scarf */}
    <path d="M33 77C40 82 56 82 63 77C65 79.6 65 83 63 85.4C55 89.6 41 89.6 33 85.4C31 83 31 79.6 33 77Z" fill={mat("leaf", "h")} />
    <path d="M36 79.4L35.6 86M41 81L40.8 88M46.4 81.6V88.4M52 81.4V88.4M57 80.6L57.4 87.4M61 79L61.6 85.4" stroke={tone("leaf", 1)} strokeWidth="1.3" strokeLinecap="round" opacity=".75" />
    <path d="M57 84C61 88 62.6 93 62 99L55.4 98.4C56 93 55 89 52.6 86Z" fill={mat("leaf", "d")} />
    <path d="M55.6 98.6V101M57.8 98.8V101.4M60 99V101.2M55.6 94H62" stroke={tone("leaf", 2)} strokeWidth="1" strokeLinecap="round" />
  </>
);

const BunnyStand = () => (
  <>
    <Layer>
      <Contact x={48} w={25} />
    </Layer>
    <Layer c="it-ear">
      <g transform="translate(57.4 46) rotate(13)">
        <BunnyEar flop />
      </g>
    </Layer>
    <Layer c="it-doze it-doze--sit">
      <g transform="translate(38.4 47) rotate(-9)">
        <BunnyEar />
      </g>
      <BunnyBody />
      <BunnyHead />
    </Layer>
  </>
);
const BunnyHang = () => (
  <Layer>
    <Ring y={22} bead="petal" />
    <g transform="translate(6 12) scale(.875)">
      <g transform="translate(57.4 46) rotate(13)">
        <BunnyEar flop />
      </g>
      <g transform="translate(36.4 47) rotate(-18)">
        <BunnyEar />
      </g>
      <path d="M48 12V44" stroke={tone("gold", 4)} strokeWidth="1.5" />
      <BunnyBody />
      <BunnyHead />
    </g>
  </Layer>
);

// ---------- the snow globe ----------

const Snowman = ({ x, y, s = 1, scarf = "ruby", hat = false }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <circle cx="0" cy="-5" r="7" fill={mat("ice", "s")} />
    <circle cx="0" cy="-14.6" r="5" fill={mat("ice", "s")} />
    <circle cx="-1.7" cy="-15.4" r=".75" fill={tone("plum", 5)} />
    <circle cx="1.9" cy="-15.4" r=".75" fill={tone("plum", 5)} />
    <path d="M0 -14.2L3.8 -13.2L0 -12.8Z" fill={tone("pumpkin", 3)} />
    <path d="M-4.6 -10.8C-2 -9 2 -9 4.6 -10.8L4.4 -8.4C2 -7 -2 -7 -4.4 -8.4Z" fill={tone(scarf, 3)} />
    <path d="M2.2 -8.4L4.4 -3.4L1.8 -3L.6 -7.8Z" fill={tone(scarf, 4)} />
    {hat ? (
      <>
        <path d="M-5 -18.4H5L4.6 -17H-4.6Z" fill={tone("plum", 5)} />
        <path d="M-3 -18.2V-23H3V-18.2Z" fill={mat("plum", "h")} />
      </>
    ) : (
      <>
        <path d="M-5 -16.6C-5 -22.4 5 -22.4 5 -16.6Z" fill={mat(scarf, "d")} />
        <circle cx="0" cy="-21.6" r="1.7" fill={mat("milk", "s")} />
      </>
    )}
  </g>
);

const GlobeBack = () => (
  <>
    <circle cx="48" cy="56" r="36" fill={fx("globe")} />
    <path d="M22 62L29 44L36 62ZM24 54L29 39L34 54Z" fill={tone("leaf", 4)} />
    <path d="M29 39L25.4 50M29 44L24 59" stroke={tone("ice", 1)} strokeWidth="1.6" strokeLinecap="round" opacity=".85" />
    <path d="M64 63L70 48L76 63Z" fill={tone("leaf", 3)} />
    <path d="M70 48L66.6 57" stroke={tone("ice", 1)} strokeWidth="1.5" strokeLinecap="round" opacity=".85" />
    <path d="M14.4 68C24 60 36 62 46 65.4C58 60 72 61 81.8 68C77.4 82.4 64.6 92 48 92C31.6 92 18.8 82.4 14.4 68Z" fill={mat("ice", "v")} />
    <ellipse cx="48" cy="78" rx="18" ry="3.4" fill={tone("ice", 5)} opacity=".4" />
    <Snowman x={40} y={78} s={1.18} scarf="ruby" hat />
    <Snowman x={55.6} y={78.6} s={1.06} scarf="petal" />
    <path d={heartPath(48, 46, 7)} fill={mat("ruby", "s")} />
  </>
);
const GlobeBase = () => (
  <>
    <path d="M23.4 88C30 93.6 66 93.6 72.6 88L76 98H20Z" fill={mat("wood", "h")} />
    <path d="M24 90.4C32 95 64 95 72 90.4" fill="none" stroke={tone("wood", 5)} strokeWidth="1" opacity=".5" />
    <path d="M16.6 99C16.6 96.4 20 96.4 20 96.4C32 100 64 100 76 96.4C76 96.4 79.4 96.4 79.4 99L80.6 108.4C70 113.6 26 113.6 15.4 108.4Z" fill={mat("wood", "h")} />
    <path d="M17 99.4C30 103.6 66 103.6 79 99.4" fill="none" stroke={tone("wood", 1)} strokeWidth="1.1" strokeLinecap="round" opacity=".85" />
    <path d="M15.4 107.4C28 112.4 68 112.4 80.6 107.4L80.6 108.6C70 113.8 26 113.8 15.4 108.6Z" fill={tone("wood", 5)} opacity=".6" />
    <path d="M36 102.6C42 103.8 54 103.8 60 102.6L60 108.4C54 109.6 42 109.6 36 108.4Z" fill={mat("gold", "h")} stroke={tone("gold", 5)} strokeWidth=".4" />
    <path d={heartPath(48, 106, 5)} fill={tone("gold", 5)} />
  </>
);
const GlobeGlass = () => (
  <>
    <circle cx="48" cy="56" r="36" fill={fx("glass")} opacity=".8" />
    <circle cx="48" cy="56" r="36" fill="none" stroke="var(--it-glass-edge)" strokeWidth="1.1" />
    <path d="M19.6 54C20.4 39 31 27.6 45 25.6" fill="none" stroke="var(--it-shine)" strokeWidth="3.4" strokeLinecap="round" opacity=".9" />
    <circle cx="51.6" cy="25.4" r="1.9" fill="var(--it-shine)" opacity=".9" />
    <path d="M78.6 62C77 73 69.6 82 59.6 86" fill="none" stroke="var(--it-shine)" strokeWidth="1.5" strokeLinecap="round" opacity=".6" />
  </>
);
const FLAKES_A = [[8, 6], [26, 22], [44, 4], [63, 18], [81, 8], [16, 44], [36, 56], [56, 40], [74, 52], [90, 38], [10, 78], [30, 90], [50, 74], [70, 86], [88, 72]];
const FLAKES_B = [[15, 14], [34, 34], [54, 12], [72, 30], [88, 20], [6, 58], [24, 70], [46, 62], [64, 72], [82, 60], [18, 94], [42, 88], [60, 96], [78, 90]];
/** Two sheets of flakes that fall past each other; each is drawn twice, one above the other, so it never ends. */
const Snowfall = () => (
  <span className="it-globe" aria-hidden="true">
    {[FLAKES_A, FLAKES_B].map((flakes, n) => (
      <svg key={n} className={`it-snow it-snow--${n ? "b" : "a"}`} viewBox="0 0 96 200" focusable="false">
        {[0, 100].map((down) => flakes.map(([x, y], i) => <circle key={`${down}${i}`} cx={x} cy={y + down} r={(n ? 1 : 1.6) + (i % 3) * 0.35} fill="var(--it-shine)" opacity={n ? 0.8 : 0.95} />))}
      </svg>
    ))}
  </span>
);

const GlobeStand = () => (
  <>
    <Layer>
      <Contact x={48} w={31} />
      <GlobeBack />
    </Layer>
    <Snowfall />
    <Layer>
      <GlobeGlass />
      <GlobeBase />
    </Layer>
  </>
);
const GlobeHang = () => (
  <>
    <Layer>
      <path d="M48 0V14" stroke={tone("gold", 4)} strokeWidth="1.4" />
      <GlobeBack />
    </Layer>
    <Snowfall />
    <Layer>
      <GlobeGlass />
      <path d="M40.6 21.6L41.4 14H54.6L55.4 21.6C51 23 45 23 40.6 21.6Z" fill={mat("gold", "h")} stroke={tone("gold", 5)} strokeWidth=".5" />
      <path d="M44 14V22M48 14V22.6M52 14V22" stroke={tone("gold", 5)} strokeWidth=".7" opacity=".5" />
      <TinyBow x={48} y={15} s={1} ramp="ruby" />
    </Layer>
  </>
);

export const note = { stand: NoteStand, hang: NoteHang, how: "pin", outline: "M14 51L71 43L84.4 103.4L74.6 108.8L19 112.2Z" };
export const crane = { stand: CraneStand, hang: CraneHang, outline: "M30 93L38 89L42 30L64 83L92 57L67 93L49 112L30 93L4.6 65L15 52Z" };
export const fireflies = { stand: FirefliesStand, hang: FirefliesHang, light: { x: 48, y: 76 }, outline: JAR };
export const bunny = { stand: BunnyStand, hang: BunnyHang, outline: "M36 46C28 40 26 16 34 13C42 12 44 30 46 42C58 18 74 18 78 32C80 40 72 40 64 46C72 52 73 68 64 78C70 88 72 104 66 111L30 111C24 104 26 88 32 78C23 68 24 52 36 46Z" };
export const globe = { stand: GlobeStand, hang: GlobeHang, outline: "M48 20C28 20 12 36 12 56C12 70 17 82 24 88L16 98L15.4 108.4C26 113.6 70 113.6 80.6 108.4L80 98L72 88C80 82 84 70 84 56C84 36 68 20 48 20Z" };
