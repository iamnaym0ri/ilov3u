// Somebody small to keep them company: a crocheted bunny, a cat asleep, two birds on one log, a paper crane.
import { ink } from "./materials.js";
import { Asleep, Contact, Cut, Eyes, Heart, Layer, Shine, Stroke, Wisp, disc } from "./parts.jsx";

// ---------- the bunny ----------
const EAR = "M38 58C31 50 28 34 32.6 25.6C34.4 22 39 22.4 40.6 26C44 34 45 46 45.4 55Z";
const EAR_B = "M52 55C52 45 54 33 58.6 26C61 22.6 65 23.6 66 27.4C67.6 36 64.6 49 59.6 58Z";
const HEAD = "M25 70.4C25 59.6 34 54 48.4 54C62.8 54 71.8 59.6 71.8 70.4C71.8 81 63 86.6 48.4 86.6C33.8 86.6 25 81 25 70.4Z";
const Bunny = () => (
  <>
    <Layer>
      <Contact w={24} />
    </Layer>
    <Layer c="x-ear-a" at={[40, 57]}>
      <Cut id="ear-a" k="yarn" d={EAR} by={[-2.8, 0]}>
        <path d="M37.6 54C33.8 46 32.6 36 35 29.6C36.4 27.6 38 29 38.6 31C40.6 39 41 47 41.4 54Z" fill={ink("blush", 2)} />
      </Cut>
    </Layer>
    <Layer c="x-ear-b" at={[56, 57]}>
      <Cut id="ear-b" k="yarn" d={EAR_B} by={[-2.8, 0]}>
        <path d="M54.6 54C54.6 46 57 36 60.6 30.4C62 29 63.4 30 63.4 32C63.6 40 60.4 48 57.6 54Z" fill={ink("blush", 2)} />
      </Cut>
    </Layer>
    <Layer>
      {/* sitting, both feet out */}
      <Cut id="bun" k="yarn" d="M28.4 100C28.4 87 36 80 48.4 80C60.8 80 68.4 87 68.4 100C68.4 107.6 63 111.4 55 111.4H42C33.8 111.4 28.4 107.6 28.4 100Z" by={[-4, -1.6]}>
        <path d={disc(48.4, 102, 11, 10)} fill={ink("yarn", 1)} />
      </Cut>
      <Cut id="foot-a" k="yarn" d={disc(36, 107.6, 6.6, 4)} by={[-2, -1.4]} />
      <Cut id="foot-b" k="yarn" d={disc(61, 107.6, 6.6, 4)} by={[-2, -1.4]} />
      <Cut id="bunhead" k="yarn" d={HEAD} by={[-4, -2.6]}>
        <ellipse cx="33.6" cy="75.6" rx="4" ry="2.6" fill={ink("blush", 2)} />
        <ellipse cx="63" cy="75.6" rx="4" ry="2.6" fill={ink("blush", 2)} />
      </Cut>
      <Stroke d="M44.6 76C45.6 78 47.8 78 48.3 76.2C48.8 78 51 78 52 76" k="ink" n={2} w={1.7} />
      <path d="M46.4 72.6H50.2L48.3 75Z" fill={ink("blush", 4)} stroke={ink("blush", 4)} strokeWidth="1" strokeLinejoin="round" />
      {/* a scarf somebody knitted */}
      <Cut id="scarf" k="dusk" d="M31 82.6C38 87.6 59 87.6 66 82.6C68.4 84.4 68 88 65.6 89.6C57 94.4 40 94.4 31.4 89.6C29 88 28.6 84.4 31 82.6Z" by={[-3, -2]} />
      <Cut id="scarfend" k="dusk" d="M56 90L64.6 88L67.6 101.6L58.6 103.4Z" by={[-2.4, 0]}>
        <path d="M54 99.4L70 96" stroke={ink("paper", 2)} strokeWidth="2" />
      </Cut>
    </Layer>
    <Layer c="x-eyes" at={[48, 70]}>
      <Eyes x={48.4} y={70} gap={8.6} r={2.1} />
    </Layer>
    <Wisp c="x-heart" x={74} y={50}>
      <Heart x={74} y={46} s={12} />
    </Wisp>
  </>
);

// ---------- the cat ----------
const CAT = "M9.6 100C9.6 84 24 75.6 45 75.6C70 75.6 86.4 85 86.4 98.6C86.4 107.6 80 111.4 70 111.4H22C14 111.4 9.6 107.6 9.6 100Z";
const Cat = () => (
  <>
    <Layer>
      <Contact w={38} />
    </Layer>
    <Layer c="x-body" at={[48, 111]}>
      <Cut id="cat" k="pumpkin" d={CAT} by={[-4, -2.6]}>
        <path d="M46 72L49 84L53.6 73ZM58 73L60.4 86L66 75ZM70 76L71 88L78 80Z" fill={ink("pumpkin", 3)} />
      </Cut>
    </Layer>
    <Layer c="x-tail" at={[80, 106]}>
      <Stroke d="M80 104C70 108 54 108.4 45 105" k="pumpkin" w={11.8} />
      <Stroke d="M80 104C70 108 54 108.4 45 105" k="pumpkin" n={2} w={8} />
      <Stroke d="M48.4 106C47 105.6 46 105.4 45 105" k="paper" n={2} w={8} />
      <Stroke d="M61 103.6V110.4M69 102.8V109.6" k="pumpkin" n={3} w={2.4} />
    </Layer>
    <Layer c="x-ear-a" at={[15, 88]}>
      <Cut id="catear-a" k="pumpkin" d="M9.6 92L8.6 74.6C8.6 72.6 10.6 72 12 73.4L23.6 83Z" by={null}>
        <path d="M12 86L11.6 78L18 83.6Z" fill={ink("blush", 2)} />
      </Cut>
    </Layer>
    <Layer c="x-ear-b" at={[36, 86]}>
      <Cut id="catear-b" k="pumpkin" d="M28 82L39 72.8C40.4 71.6 42.4 72.2 42.4 74.4L42 92Z" by={null}>
        <path d="M33 83.4L39.4 77.6L39.2 86Z" fill={ink("blush", 2)} />
      </Cut>
    </Layer>
    <Layer>
      <Cut id="cathead" k="pumpkin" d="M5.6 95C5.6 85.6 13.6 80.6 25.6 80.6C37.6 80.6 45.6 85.6 45.6 95C45.6 104 37.6 108.4 25.6 108.4C13.6 108.4 5.6 104 5.6 95Z" by={[-3, -2.4]}>
        <path d={disc(25.6, 104, 9.4, 7)} fill={ink("paper", 2)} />
        <path d="M22 79L25.6 87L29.4 79Z" fill={ink("pumpkin", 3)} />
      </Cut>
      <path d="M23.6 97.4H27.6L25.6 99.8Z" fill={ink("blush", 4)} />
      <Stroke d="M22 101.6C23.2 103.4 25 103.2 25.6 101.6C26.2 103.2 28 103.4 29.2 101.6" k="ink" n={2} w={1.6} />
    </Layer>
    <Layer c="x-shut">
      <Asleep x={25.6} y={94} s={1.15} />
    </Layer>
    <Layer c="x-open it-unseen">
      <circle cx="18.6" cy="94" r="2.7" fill={ink("ink", 2)} />
      <circle cx="17.7" cy="93.1" r=".9" fill="var(--it-shine)" />
      <circle cx="32.6" cy="94" r="2.7" fill={ink("ink", 2)} />
      <circle cx="31.7" cy="93.1" r=".9" fill="var(--it-shine)" />
    </Layer>
    {[[46, 66, 7, "x-z-a"], [55, 55, 9.4, "x-z-b"]].map(([x, y, s, c]) => (
      <Wisp key={c} c={c} x={x} y={y}>
        <path d={`M${x - s / 2} ${y - s / 2}H${x + s / 2}L${x - s / 2} ${y + s / 2}H${x + s / 2}`} fill="none" stroke="var(--it-quiet)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </Wisp>
    ))}
    <Wisp c="x-heart" x={30} y={66}>
      <Heart x={30} y={62} s={13} />
    </Wisp>
  </>
);

// ---------- two birds on a log ----------
/** One bird, facing right, round its feet at 0, 0. */
const Bird = ({ id, k, wing }) => (
  <>
    <Cut id={`${id}-tail`} k={k} d="M-13 -13L-27 -8.6L-25 -4L-12 -5Z" by={null} base={3} />
    <Cut id={`${id}-body`} k={k} d="M-15 -12C-15 -24 -7 -33.6 3 -33.6C11.6 -33.6 16.6 -27 16.6 -19C16.6 -8 9 -1 -1 -1C-9.6 -1 -15 -5 -15 -12Z" by={[-3, -2.4]}>
      <path d={disc(10, -6, 11, 10)} fill={ink(k, 1)} />
    </Cut>
    <path d="M15.6 -23.4L22 -20.6L15.8 -18.2Z" fill={ink("gold", 3)} stroke={ink("gold", 4)} strokeWidth="1.4" strokeLinejoin="round" />
    <circle cx="9.4" cy="-23.4" r="2.2" fill={ink("ink", 2)} />
    <circle cx="8.7" cy="-24.2" r=".8" fill="var(--it-shine)" />
    <g className={wing}>
      <Cut id={`${id}-wing`} k={k} d="M-12 -17C-6 -20.6 1.6 -18.6 3 -12.6C3 -7 -4 -4.4 -10 -6.6C-13.6 -8 -14 -14 -12 -17Z" by={null} base={3} line={1.6} />
    </g>
  </>
);
const Birds = () => (
  <>
    <Layer>
      <Contact w={34} />
    </Layer>
    <Layer c="x-bird-a" at={[34, 97]}>
      <g transform="translate(32 98.4)">
        <Bird id="bird-a" k="lilac" wing="x-wing" />
      </g>
    </Layer>
    <Layer c="x-bird-b" at={[63, 97]}>
      <g transform="translate(65.6 98.4) scale(-.92 .92)">
        <Bird id="bird-b" k="red" wing="x-wing" />
      </g>
    </Layer>
    <Layer>
      {/* one log for the two of them */}
      <Cut id="log" k="wood" d="M12 101C12 98.6 13.6 97.4 16 97.4H80C83 97.4 85 99.6 85 104.4C85 109 83 111.4 80 111.4H16C13.6 111.4 12 110.2 12 107.8Z" by={[0, -3.6]}>
        <Stroke d="M24 103.4H40M50 106.6H66" k="wood" n={3} w={1.6} />
      </Cut>
      <Cut id="logend" k="kraft" d={disc(80, 104.4, 4.6, 7)} by={null} line={1.6}>
        <Stroke d={disc(80, 104.4, 1.8, 3)} k="wood" n={3} w={1.2} />
      </Cut>
    </Layer>
    <Wisp c="x-heart" x={49} y={58}>
      <Heart x={49} y={54} s={13} />
    </Wisp>
  </>
);

// ---------- the paper crane ----------
const Crane = () => (
  <>
    <Layer>
      <Contact w={21} />
    </Layer>
    <Layer c="x-wing-b" at={[56, 84]}>
      <path d="M44 86L66 80L80 34Z" fill={ink("dusk", 3)} stroke={ink("dusk", 4)} strokeWidth="2" strokeLinejoin="round" />
    </Layer>
    <Layer>
      <g strokeLinejoin="round" stroke={ink("dusk", 4)} strokeWidth="2">
        <path d="M56 98L64 84L93 58Z" fill={ink("dusk", 2)} />
        <path d="M44 98L30 86L15 52Z" fill={ink("dusk", 2)} />
        <path d="M15 52L26 69L4.6 64.6Z" fill={ink("dusk", 1)} />
        <path d="M30 92L48 80L67 92L49 111Z" fill={ink("dusk", 2)} />
      </g>
      <path d="M49 109L48.4 82L65 92.4Z" fill={ink("dusk", 3)} />
      <Stroke d="M48.4 82L49 109" k="dusk" n={4} w={1.4} />
    </Layer>
    <Layer c="x-wing-a" at={[49, 88]}>
      <path d="M32 90L67 90L36 28Z" fill={ink("dusk", 1)} stroke={ink("dusk", 4)} strokeWidth="2" strokeLinejoin="round" />
      <path d="M51 89L65.4 89L37.6 32Z" fill={ink("dusk", 2)} />
      <Stroke d="M36.4 31L50.6 89" k="dusk" n={4} w={1.4} />
      {[[41, 80], [40.4, 66], [39, 53]].map(([x, y], i) => (
        <circle key={y} cx={x} cy={y} r={2.6 - i * 0.5} fill={ink("red", 2)} />
      ))}
    </Layer>
  </>
);

export const bunny = { how: "cord", top: [48, 53], art: Bunny, outline: `${EAR}${EAR_B}${HEAD}M28.4 100C28.4 87 36 80 48.4 80C60.8 80 68.4 87 68.4 100C68.4 107.6 63 111.4 55 111.4H42C33.8 111.4 28.4 107.6 28.4 100Z` };
export const cat = { how: "cord", top: [48, 75], art: Cat, outline: "M8.6 74L23 81H28L42 73V76C70 75.6 86.4 85 86.4 98.6C86.4 107.6 80 111.4 70 111.4H22C10 111 5.6 104 5.6 95C5.6 90 7 87 9.6 85Z" };
export const birds = { how: "cord", top: [49, 66], art: Birds, outline: "M17 86C17 74 25 65 35 65C43 65 48 71 48 79C50 71 55 67 62.4 67C72 67 79 75 79 86L85 97V111.4H12V97.4H18Z" };
export const crane = { how: "cord", top: [48, 60], art: Crane, outline: "M15 52L30 80L36 28L52 62L80 34L70 76L93 58L66 92L49 111L30 92L4.6 64.6Z" };
