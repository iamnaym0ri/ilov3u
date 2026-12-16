// The treats: tea in a porcelain cup, a slice of strawberry cake that somebody has already tasted, and
// two mochi asleep on a leaf. By the frame they are phone charms: the same thing, small, on a cord.
import { fx, mat, tone } from "./materials.js";
import { Contact, Layer, Ring, heartPath } from "./parts.jsx";

// ---------- tea ----------

const CUP = "M23.4 77C23.4 97 33 107 48 107C63 107 72.6 97 72.6 77Z";

/** A painted rose the size of a lentil, for porcelain. */
const PaintedRose = ({ x, y, s = 1, ramp = "rosewax" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-3 1.4C-6 .4 -7.6 1.8 -8 3.4C-5.6 4 -3.6 3.2 -3 1.4ZM3 1.2C5.8 -.2 7.6 .8 8.2 2.4C6 3.4 3.8 3 3 1.2Z" fill={tone("leaf", 3)} />
    <circle r="3.6" fill={mat(ramp, "s")} />
    <path d="M-1.8 -.4C-1.2 -2.4 1.8 -2 1.8 0C1.6 1.6 -.6 1.6 -.6 .2" fill="none" stroke={tone(ramp, 5)} strokeWidth=".7" strokeLinecap="round" />
  </g>
);

const Cup = () => (
  <>
    <path d="M70 82C84.6 78.4 86 97.4 66.6 99.4" fill="none" stroke={tone("china", 5)} strokeWidth="5" strokeLinecap="round" />
    <path d="M70 81.4C83.4 78.4 84.8 96.4 66.6 98.4" fill="none" stroke={tone("china", 2)} strokeWidth="3.4" strokeLinecap="round" />
    <path d="M74 81.2C79.4 81.6 80.8 86 79.2 90" fill="none" stroke="var(--it-shine)" strokeWidth="1.1" strokeLinecap="round" />
    <path d={CUP} fill={mat("china", "h")} />
    <path d={CUP} fill={fx("shade")} opacity=".55" />
    <ellipse cx="48" cy="77" rx="24.6" ry="6.6" fill={tone("china", 1)} />
    <ellipse cx="48" cy="77.6" rx="21.8" ry="5.2" fill={tone("china", 4)} />
    <ellipse cx="48" cy="78.5" rx="20.6" ry="4.5" fill={mat("tea", "d")} />
    <path d="M29.4 78.4C32 75.6 39 74.6 46 74.4C40 76 34 77.4 31.6 80Z" fill={tone("tea", 1)} opacity=".9" />
    <ellipse cx="58" cy="80.2" rx="6.4" ry="1.3" fill={tone("tea", 1)} opacity=".6" />
    <ellipse cx="48" cy="77" rx="24.2" ry="6.3" fill="none" stroke={tone("gold", 3)} strokeWidth="1.1" />
    <path d="M28.4 84.6C29.6 92 33 98.4 38.4 102" fill="none" stroke="var(--it-shine)" strokeWidth="2.8" strokeLinecap="round" opacity=".95" />
    <PaintedRose x={51.6} y={92.6} s={1.1} />
    <circle cx="63" cy="88.6" r="1" fill={tone("rosewax", 4)} />
    <circle cx="40.4" cy="89.6" r="1" fill={tone("rosewax", 4)} />
  </>
);

const TeaStand = () => (
  <>
    <Layer>
      <Contact x={48} w={31} />
      {/* the saucer: its foot, its dish, a gold line */}
      <path d="M34 110.6C38 113.6 58 113.6 62 110.6L61 108H35Z" fill={tone("china", 5)} />
      <path d="M11 105.6C15 111.4 30 112.8 48 112.8C66 112.8 81 111.4 85 105.6Z" fill={mat("china", "h")} />
      <ellipse cx="48" cy="105.2" rx="37" ry="6.6" fill={mat("china", "d")} />
      <ellipse cx="48" cy="105.2" rx="36" ry="6.1" fill="none" stroke={tone("gold", 3)} strokeWidth=".9" />
      <ellipse cx="49" cy="106.2" rx="25" ry="3.9" fill={tone("china", 5)} opacity=".4" />
      <path d="M15 104C20 100.6 30 99.6 38 99.4" fill="none" stroke="var(--it-shine)" strokeWidth="1.5" strokeLinecap="round" />
      <Cup />
      {/* the tea bag's thread, and its paper tag */}
      <path d="M33.8 81.2C31 85 30.2 89 29.8 93" fill="none" stroke={tone("paper", 4)} strokeWidth=".9" />
      <g transform="rotate(-8 29 98)">
        <path d="M24.6 94.4L29.4 91.8L34.2 94.4L34.2 104.4L24.6 104.4Z" fill={mat("paper", "d")} stroke={tone("paper", 5)} strokeWidth=".5" strokeLinejoin="round" />
        <path d={heartPath(29.4, 99.4, 6)} fill={mat("ruby", "d")} />
      </g>
      {/* a sugar heart on the saucer */}
      <path d={heartPath(72.6, 105.4, 8)} fill={tone("petal", 4)} transform="translate(0 14) scale(1 .867)" />
      <path d={heartPath(72.6, 104, 8)} fill={mat("petal", "d")} transform="translate(0 14) scale(1 .867)" />
    </Layer>
    <Layer c="it-steam">
      <path d="M40 72C33 63 46 55 39.6 45C36.6 39 40.6 34 43.4 30C41.4 36 41.6 40 44.4 45C50 55 38 63 43.6 72Z" fill={fx("steam")} />
    </Layer>
    <Layer c="it-steam it-steam--late">
      <path d="M53 72C48 64 59.4 58 54.6 49C51.8 43.4 55.6 38.6 58.4 35C56.8 40.4 57 44 59.2 49C63.6 58 52.4 64 56.4 72Z" fill={fx("steam")} />
    </Layer>
  </>
);

// ---------- cake ----------

/** A strawberry, its tip at 0, 10. */
const Strawberry = ({ seeds = true }) => (
  <>
    <path d="M0 10.6C-6 8.4 -10 1 -8.6 -4.4C-7.4 -8.4 -2.4 -8 0 -6.6C2.4 -8 7.4 -8.4 8.6 -4.4C10 1 6 8.4 0 10.6Z" fill={mat("ruby", "s")} />
    {seeds && [[-5, -2], [-1.6, -2.6], [2.4, -2.2], [5.8, -1.6], [-3.6, 1.8], [0.4, 1.8], [4.2, 2.2], [-1.6, 5.6], [2, 5.8]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx=".55" ry=".95" fill={tone("butter", 2)} />)}
    <path d="M-6.4 -4.2C-7 -1 -5.8 2.4 -3.8 5" fill="none" stroke="var(--it-shine)" strokeWidth="1.7" strokeLinecap="round" opacity=".75" />
    <path d="M0 -6C-3 -4.4 -6 -4.6 -8 -6.4C-5.6 -7.2 -4.4 -8.6 -2.4 -8.4C-2.4 -10 -1 -11.4 .4 -11.8C.4 -10.4 1.4 -9 2.6 -8.4C4.6 -8.8 6.2 -7.6 8.2 -6.6C6 -4.6 3 -4.4 0 -6Z" fill={mat("leaf", "d")} stroke={tone("leaf", 5)} strokeWidth=".35" />
  </>
);

const CakeBody = () => (
  <>
    {/* the far side, where the cream runs down */}
    <path d="M18 75L73 60C78 60.6 81 63 81.6 66.6L81.6 97L20 101Z" fill={mat("milk", "h")} />
    {/* the cut face: sponge, cream with fruit in it, sponge */}
    <path d="M18.4 77.4L81.6 69.4L81.6 99C62 103.4 40 104.6 20.4 103C22 99 18.6 96.6 20.8 92.6C17.6 90 20.8 86 18.8 83.6C20.6 81.6 19.4 79.6 18.4 77.4Z" fill={mat("sponge", "v")} />
    <path d="M18.4 77.4L81.6 69.4L81.6 99C62 103.4 40 104.6 20.4 103C22 99 18.6 96.6 20.8 92.6C17.6 90 20.8 86 18.8 83.6C20.6 81.6 19.4 79.6 18.4 77.4Z" fill={fx("shadeh")} opacity=".5" />
    {[[27, 81], [36, 79.6], [47, 79.4], [58, 76.6], [69, 76.8], [76, 74.6], [26, 99], [33, 97], [43, 100], [52, 97.4], [61, 99], [70, 96], [77, 97.4], [38, 101.4], [65, 93.6]].map(([x, y], i) => (
      <ellipse key={i} cx={x} cy={y} rx={i % 3 ? 1 : 1.5} ry=".75" fill={tone("sponge", i % 2 ? 5 : 1)} opacity={i % 2 ? 0.45 : 0.8} />
    ))}
    <path d="M19.4 86.4C22 84.6 30 85 40 83.4C56 81 70 79.4 81.6 77.8L81.6 89.2C70 91.8 56 93.6 42 94.4C32 95 24 95.6 20.4 93.6C20.8 91 18.4 89 19.4 86.4Z" fill={mat("milk", "v")} />
    {[[32, 89.6, -6], [49.4, 87.6, -8], [67, 84.8, -8]].map(([x, y, r], i) => (
      <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
        <path d="M-6.4 3.8C-7 -1.4 -3 -4.8 0 -4.8C3 -4.8 7 -1.4 6.4 3.8C2.4 5 -2.4 5 -6.4 3.8Z" fill={mat("ruby", "d")} />
        <path d="M-3.4 3C-3.8 -.4 -1.6 -2.4 0 -2.4C1.6 -2.4 3.8 -.4 3.4 3C1.4 3.6 -1.4 3.6 -3.4 3Z" fill={tone("petal", 2)} />
        <path d="M0 -1.8V2.8M-1.6 -.4L-2.2 2.6M1.6 -.4L2.2 2.6" stroke={tone("ruby", 2)} strokeWidth=".5" strokeLinecap="round" />
      </g>
    ))}
    {/* the top: cream, thick at the edge, two drips */}
    <path d="M18.4 78C17 73.6 20 72 24 71L67 57.4C73 56 80.6 59.6 82 64.6C82.6 68 82.2 71.4 81.4 73.4C79.6 75.8 77 75.4 76 72.8C74.8 71.6 72.6 72.2 71.4 73.6L70.6 79C69.6 82 66.4 81.6 66 78.6L65.4 75C60 74.6 56.6 76 54 77.6C51 79 49.6 77.4 46 77.6C43 78 42.4 83.4 39.6 83.2C36.8 83 37.6 79.6 35.6 78.8C31 78.6 29.6 80.4 26.4 80.6C22.6 80.8 19.6 80.4 18.4 78Z" fill={mat("milk", "d")} />
    <path d="M24 72.6L66 59.4C71.6 58 77.4 60.6 79.6 64.4" fill="none" stroke="var(--it-shine)" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M19.4 79C23 81 28.4 79.8 33.4 78.4M42 80.4C43.4 77.8 46 77 49.6 77.4M68 80C69.6 80 70 76 71 73.8" fill="none" stroke={tone("milk", 5)} strokeWidth=".7" strokeLinecap="round" opacity=".7" />
  </>
);

const CakeTop = () => (
  <>
    <path d="M45 66.6C42.6 62.4 47 60 49.6 60.6C51.4 57.4 60 56 63 58.6C67 57.6 70 61 68 64C64 68.6 49.6 70.6 45 66.6Z" fill={mat("milk", "s")} />
    <path d="M47 64.4C51 67 61 66 66.6 62.4" fill="none" stroke={tone("milk", 5)} strokeWidth=".7" strokeLinecap="round" opacity=".6" />
    <g transform="translate(57 51.4) rotate(6) scale(1.18)">
      <Strawberry />
    </g>
  </>
);

const BITE = "M0 60H15C21 66 25.6 73.4 25.4 77.6C29.4 79 30.4 84.4 27 87C30 90.4 28.6 95.6 24.6 96.6C26 100 24 103.6 21 106H0Z";

const BittenCake = () => (
  <>
    <mask id="it-cake-bite">
      <rect width="96" height="120" fill="white" />
      <path d={BITE} fill="black" />
    </mask>
    <g mask="url(#it-cake-bite)">
      <CakeBody />
    </g>
    {/* what the bite shows: crumb, and the edge of the cream */}
    <path d="M25.4 77.6C29.4 79 30.4 84.4 27 87C30 90.4 28.6 95.6 24.6 96.6C26 100 24 103.6 21 104C26 104 31 103.4 33 102C35 96 34 82 31.6 76.4Z" fill={tone("sponge", 4)} opacity=".55" />
    <path d="M26.6 85.6C28.6 86.4 28.4 87 27.2 87.4C29.2 89.6 29.2 92 28.2 94.2L32.6 93.8L32.4 85Z" fill={tone("milk", 3)} />
  </>
);

const CakeStand = () => (
  <>
    <Layer>
      <Contact x={49} w={32} />
      <path d="M9.6 104.6C14 111.4 30 113 49 113C68 113 84 111.4 88.4 104.6Z" fill={mat("china", "h")} />
      <ellipse cx="49" cy="104" rx="39.6" ry="6.8" fill={mat("china", "d")} />
      <ellipse cx="49" cy="104" rx="38.4" ry="6.2" fill="none" stroke={tone("petal", 4)} strokeWidth="1.1" strokeDasharray="1 2.6" strokeLinecap="round" />
      <ellipse cx="51" cy="104.4" rx="33" ry="4.4" fill={tone("china", 5)} opacity=".34" />
      <BittenCake />
      {[[15, 103.4, 1.5], [19.6, 105.4, 1.1], [11.8, 105, 0.9], [23, 106.8, 1.3]].map(([x, y, r], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={r} fill={tone("sponge", 4)} />
          <circle cx={x - 0.3} cy={y - 0.4} r={r * 0.6} fill={tone("sponge", 2)} />
        </g>
      ))}
      <CakeTop />
    </Layer>
    <Layer c="it-shimmer">
      <path d="M50 49C49.6 52.6 51 56.4 53.2 59" fill="none" stroke="var(--it-shine)" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="51.4" cy="46" r="1.2" fill="var(--it-shine)" />
    </Layer>
  </>
);

// ---------- mochi ----------

const MOCHI = "M41 72C27 72 19.4 81 19.4 92.6C19.4 103 26 107.6 41 107.6C56 107.6 62.6 103 62.6 92.6C62.6 81 55 72 41 72Z";

/** The sleepy face, around 0, 0. */
const SleepyFace = ({ s = 1 }) => (
  <g transform={`scale(${s})`}>
    <ellipse cx="-11" cy="3.4" rx="3.6" ry="2.2" fill={tone("petal", 4)} opacity=".62" />
    <ellipse cx="11" cy="3.4" rx="3.6" ry="2.2" fill={tone("petal", 4)} opacity=".62" />
    <path d="M-9.4 -1.6C-8.6 .6 -5.2 .6 -4.4 -1.6M4.4 -1.6C5.2 .6 8.6 .6 9.4 -1.6" fill="none" stroke={tone("plum", 5)} strokeWidth="1.5" strokeLinecap="round" />
    <path d="M-2.2 1.8C-1.8 3.6 -.2 3.6 0 1.9C.2 3.6 1.8 3.6 2.2 1.8" fill="none" stroke={tone("plum", 5)} strokeWidth="1.2" strokeLinecap="round" />
  </g>
);

const MochiBall = () => (
  <>
    <path d={MOCHI} fill={mat("milk", "s")} />
    <path d="M22 97C25 104.6 31 107 41 107C51 107 57.4 104.6 60.2 97C56 102 50 103.4 41 103.4C32 103.4 26 102 22 97Z" fill={tone("petal", 3)} opacity=".4" />
    <path d="M25.6 88C26.4 81.6 31 77 37 75.8" fill="none" stroke="var(--it-shine)" strokeWidth="3.2" strokeLinecap="round" opacity=".95" />
    {[[50, 80], [54, 85], [47, 77.6], [30, 99], [52, 98], [36, 101.4], [46, 101]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r=".75" fill="var(--it-shine)" opacity=".9" />)}
  </>
);

const Leaf = () => (
  <>
    <path d="M6 107C14 99 30 98 48 99.4C66 98.4 84 100 91 107.6C82 113 66 113.4 48 112.4C30 113.6 14 113 6 107Z" fill={mat("leaf", "d")} stroke={tone("leaf", 5)} strokeWidth=".5" />
    <path d="M7.6 107C30 104 66 104 89.4 107.6" fill="none" stroke={tone("leaf", 1)} strokeWidth=".9" strokeLinecap="round" opacity=".8" />
    <path d="M22 105.4L16 102M34 104.6L29 100.6M62 104.6L67 100.8M74 105.6L80 102.4M24 106.6L19 110.4M70 106.8L76 110.6" stroke={tone("leaf", 1)} strokeWidth=".6" strokeLinecap="round" opacity=".55" />
  </>
);

const MochiStand = () => (
  <>
    <Layer>
      <Contact x={48} w={36} />
      <Leaf />
      <ellipse cx="63" cy="106.4" rx="19" ry="3.4" fill={fx("contact")} />
      {/* the one behind, with a strawberry inside: cut open */}
      <path d="M67.4 76C56.8 76 51 83 51 92.4C51 101.6 56.4 105.8 67.6 105.8C78.8 105.8 84.2 101.6 84.2 92.4C84.2 83 78.2 76 67.4 76Z" fill={mat("petal", "s")} />
      <path d="M60 83C61.8 80.6 64.6 79.4 67.4 79.2" fill="none" stroke="var(--it-shine)" strokeWidth="2.4" strokeLinecap="round" opacity=".85" />
      <path d="M74 87.6C79.6 88.6 81.4 95.4 79 100.4C76.6 103.4 71.6 103.2 70 100C67.6 95.4 69.4 88 74 87.6Z" fill={tone("plum", 3)} />
      <path d="M74.6 90C77.8 91.4 78.8 95.6 77.4 99C75.8 100.8 73.2 100.6 72.4 98.6C71 95.4 72 90.8 74.6 90Z" fill={mat("ruby", "d")} />
      <path d="M75 92.2C76.6 93.4 77 95.8 76.2 97.8" fill="none" stroke={tone("petal", 1)} strokeWidth="1.1" strokeLinecap="round" />
      <ellipse cx="42" cy="108" rx="23" ry="3.4" fill={fx("contact")} />
    </Layer>
    <Layer c="it-doze">
      <MochiBall />
      <g transform="translate(40.4 91)">
        <SleepyFace />
      </g>
    </Layer>
  </>
);

// ---------- by the frame: charms on a cord ----------

const TeaHang = () => (
  <Layer>
    <Ring y={34} bead="rosewax" />
    <path d="M48 34.4C40 40 32 48 28.6 57M48 34.4C56 40 64 48 67.4 57" fill="none" stroke={tone("gold", 4)} strokeWidth="1.3" />
    <g transform="translate(0 -17.6)">
      <Cup />
      <path d="M39 106C42 110 54 110 57 106Z" fill={tone("china", 4)} />
    </g>
  </Layer>
);

const CakeHang = () => (
  <Layer>
    <Ring y={32} bead="petal" />
    <path d="M48 32V40" stroke={tone("gold", 4)} strokeWidth="1.4" />
    <g transform="translate(-6.6 -9) rotate(-4 50 80)">
      <BittenCake />
      <CakeTop />
    </g>
  </Layer>
);

const MochiHang = () => (
  <Layer>
    <Ring y={36} bead="leaf" />
    <path d="M48 36V56" stroke={tone("gold", 4)} strokeWidth="1.4" />
    <g transform="translate(-4.6 -40) scale(1.28) translate(0 0)">
      <MochiBall />
      <g transform="translate(40.4 91)">
        <SleepyFace />
      </g>
      <path d="M41 73.6C36 69.6 30.4 69.4 27.6 72C31 75.4 36.6 76 41 73.6ZM41 73.6C46 69.6 51.6 69.4 54.4 72C51 75.4 45.4 76 41 73.6Z" fill={mat("leaf", "d")} stroke={tone("leaf", 5)} strokeWidth=".4" />
    </g>
  </Layer>
);

export const tea = { stand: TeaStand, hang: TeaHang, outline: `${CUP}M11 105.6C15 111.4 30 112.8 48 112.8C66 112.8 81 111.4 85 105.6C74 98 22 98 11 105.6Z` };
export const cake = { stand: CakeStand, hang: CakeHang, outline: "M25 72L67 57.4C73 56 80.6 59.6 82 64.6L81.6 99C62 104 40 105 24 104C30 96 30 80 25 72Z" };
export const mochi = { stand: MochiStand, hang: MochiHang, outline: `${MOCHI}M67.4 76C56.8 76 51 83 51 92.4C51 101.6 56.4 105.8 67.6 105.8C78.8 105.8 84.2 101.6 84.2 92.4C84.2 83 78.2 76 67.4 76Z` };
