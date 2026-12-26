// What grew: a daisy, a rose, three tulips, a little plant; a shell with a pearl, a pumpkin, a snowflake; and
// two things that hold a light, a jar of fireflies and a lantern.
import { Flame } from "./candles.jsx";
import { fx, ink } from "./materials.js";
import { Contact, Cut, FINE, Glint, Layer, Rod, Shine, Stroke, disc } from "./parts.jsx";

/** The outline of the same petals, as one path. */
const petalPath = (n, x, y, r, rx, ry) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i * 2 * Math.PI) / n;
    const at = (d) => `${(x + Math.sin(a) * d).toFixed(1)} ${(y - Math.cos(a) * d).toFixed(1)}`;
    return `M${at(r - ry)}A${rx} ${ry} ${(i * 360) / n} 1 1 ${at(r + ry)}A${rx} ${ry} ${(i * 360) / n} 1 1 ${at(r - ry)}Z`;
  }).join("");
const petals = (n, x, y, r, rx, ry) => Array.from({ length: n }, (_, i) => ({ i, p: { cx: x, cy: y - r, rx, ry, transform: `rotate(${(i * 360) / n} ${x} ${y})` } }));
/** A flower's line is one line round all its petals: drawn wide underneath, then the petals on it. */
const Bloom = ({ n = 9, x, y, r = 10, rx = 4.6, ry = 7.6, k = "paper", heart = 5.6 }) => (
  <>
    {petals(n, x, y, r, rx, ry).map(({ i, p }) => (
      <ellipse key={i} {...p} fill={ink(k, 4)} stroke={ink(k, 4)} strokeWidth="3.6" />
    ))}
    {petals(n, x, y, r, rx, ry).map(({ i, p }) => (
      <ellipse key={i} {...p} fill={ink(k, i > 2 && i < 5 ? 3 : 2)} stroke={ink(k, 4)} strokeWidth=".7" />
    ))}
    <Cut id={`bloom${x}-${y}`} k="gold" d={disc(x, y, heart)} by={[-1.8, -1.6]} line={1.6} />
  </>
);

// ---------- a daisy in a bud vase ----------
const VASE = "M41.6 70H54.4C55.8 70 56.6 70.8 56.4 72.2C55.6 77 58 80 62 84.4C65 88 66.4 92 66.4 96.4C66.4 106 59.4 111.4 48 111.4C36.6 111.4 29.6 106 29.6 96.4C29.6 92 31 88 34 84.4C38 80 40.4 77 39.6 72.2C39.4 70.8 40.2 70 41.6 70Z";
const Flower = () => (
  <>
    <Layer>
      <Contact w={20} />
    </Layer>
    <Layer c="x-stem" at={[48, 72]}>
      <Stroke d="M48 76C48.6 62 44.6 52 47 38" k="leaf" w={5.4} />
      <Stroke d="M48 76C48.6 62 44.6 52 47 38" k="leaf" n={2} w={2.2} />
      <Cut id="daisyleaf" k="leaf" d="M47.6 62C52 54 60 52 66 54.4C63.4 61.6 56 65.4 47.6 62Z" by={[-1.6, -2.4]} line={1.7}>
        <Stroke d="M50 61C55 59 59 57.6 62 56.4" k="leaf" n={3} w={1.2} />
      </Cut>
      <Bloom x={47} y={29} />
    </Layer>
    <Layer>
      <Cut id="vase" k="dusk" d={VASE} by={[-4.4, -2]}>
        <path d="M26 95.4C34 98.6 62 98.6 70 95.4V100C62 103 34 103 26 100Z" fill={ink("paper", 2)} />
      </Cut>
      <Shine d="M36.4 90C37 88.4 38 87 39 86" />
    </Layer>
    <Layer c="it-wisp x-petal" at={[57, 33]}>
      <ellipse cx="57" cy="33" rx="4" ry="6.6" transform="rotate(58 57 33)" fill={ink("paper", 2)} stroke={ink("paper", 4)} strokeWidth={FINE} />
    </Layer>
  </>
);

// ---------- one rose ----------
const TUBE = "M36 74H60L57.6 107C57.4 110 56 111.4 53.4 111.4H42.6C40 111.4 38.6 110 38.4 107Z";
const Rose = () => (
  <>
    <Layer>
      <Contact w={16} />
      <path d={TUBE} fill="var(--it-glass-body)" />
      <path d="M37 86H59L57.6 107C57.4 109.6 56 111 53.4 111H42.6C40 111 38.6 109.6 38.4 107Z" fill={ink("ice", 3)} opacity=".62" />
    </Layer>
    <Layer c="x-stem" at={[48, 104]}>
      <Stroke d="M47 106C50 90 46.4 72 48 48" k="leaf" w={5.4} />
      <Stroke d="M47 106C50 90 46.4 72 48 48" k="leaf" n={2} w={2.2} />
      <Cut id="roseleaf-a" k="leaf" d="M48 66C42 58 34 57.6 28 60.4C31 67 39.6 70 48 66Z" by={[-1.6, -2.4]} line={1.7}>
        <Stroke d="M46 65C41 63 36 62 31.6 61.4" k="leaf" n={3} w={1.2} />
      </Cut>
      <Cut id="roseleaf-b" k="leaf" d="M48 58C53 49.6 61 48 67 50.4C65 58 56.6 62 48 58Z" by={[-1.6, -2.4]} line={1.7} />
      <Cut id="sepal" k="leaf" d="M36 42C40 50 44 51.6 48 51.6C52 51.6 56 50 60 42L48 44Z" by={null} line={1.7} />
      <Cut id="rosebud" k="red" d="M28.6 26C28.6 14 37 6.6 48 6.6C59 6.6 67.4 14 67.4 26C67.4 38 59 46.4 48 46.4C37 46.4 28.6 38 28.6 26Z" by={[-3.6, -2.8]}>
        <path d="M36 14C42 9.6 54 9.6 60 14C60 21 54 25 48 25C42 25 36 21 36 14Z" fill={ink("red", 3)} />
        <path d="M40.6 13.6C44 11 52 11 55.4 13.6C55.4 18 51.6 20.4 48 20.4C44.4 20.4 40.6 18 40.6 13.6Z" fill={ink("red", 1)} opacity=".5" />
      </Cut>
      <Stroke d="M36 14C36 21.4 42 25.4 48 25.4C54 25.4 60 21.4 60 14M44 15.6C46 17.6 50 17.6 51.6 15.4M29.6 25C33 34 42 37.6 50 34.6M66.6 24C64.6 31 59 38 48.6 45.4" k="red" n={4} w={1.6} />
    </Layer>
    <Layer>
      <path d={TUBE} fill={fx("glass")} />
      <path d={TUBE} fill="none" stroke="var(--it-glass-edge)" strokeWidth="2" strokeLinejoin="round" />
      <Shine d="M41 80L42 98" w={2.4} />
    </Layer>
  </>
);

// ---------- three tulips ----------
const Tulip = ({ id, k, x, y, turn, stem }) => (
  <>
    <Stroke d={stem} k="leaf" w={5} />
    <Stroke d={stem} k="leaf" n={2} w={2} />
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <Cut id={id} k={k} d="M-9.6 -9C-9.6 -14 -8.6 -17 -7.4 -19.4C-4.6 -17.6 -2.6 -15.6 -1 -13C0 -16.4 .4 -18.4 1 -20.4C2 -18.4 3 -16 3.4 -13C4.8 -15.6 6.6 -17.6 9 -19.4C10 -16.4 10.2 -13 10 -9C9.6 -2.4 5.4 1 0 1C-5.4 1 -9.4 -2.4 -9.6 -9Z" by={[-2.6, -1.4]}>
        <Stroke d="M-1 -13C-3 -9 -3 -4 -1.4 1M3.4 -13C4.8 -9 4.6 -4 3 1" k={k} n={4} w={1.2} o={0.6} />
      </Cut>
    </g>
  </>
);
const Tulips = () => (
  <>
    <Layer>
      <Contact w={23} />
    </Layer>
    <Layer c="x-tulip-a" at={[42, 76]}>
      <Tulip id="tulip-a" k="gold" x={27} y={41} turn={-14} stem="M44 82C42 66 33 58 28 41" />
    </Layer>
    <Layer c="x-tulip-c" at={[54, 76]}>
      <Tulip id="tulip-c" k="lilac" x={69} y={43} turn={15} stem="M52 82C54 68 62 60 68 43" />
    </Layer>
    <Layer c="x-tulip-b" at={[48, 76]}>
      <Tulip id="tulip-b" k="red" x={48} y={30} turn={1} stem="M48 82C49 64 47 48 48 30" />
    </Layer>
    <Layer>
      <Cut id="leafy" k="leaf" d="M46 80C36 76 27 68 24.6 58C35 60 43 67 46 80Z" by={[-1.6, -2]} line={1.7} />
      <Cut id="leafy-b" k="leaf" d="M50 80C52 68 60 61 71 59C70 69 61 77 50 80Z" by={[-1.6, -2]} line={1.7} />
      <Rod d="M66 84C77 83 77 100 64 100" k="china" w={3} />
      <Cut id="jug" k="china" d="M29 76.6C34 78 40 77 44 77H67.4C69 77 69.6 78 69 79.6C67 85 70 90 70 97C70 106 63 111.4 50 111.4C37 111.4 30 106 30 97C30 90 33.4 86 31.6 81.6C31 79.6 29.6 78.4 29 76.6Z" by={[-4.4, -2]}>
        <path d="M26 92H74V98H26Z" fill={ink("dusk", 2)} />
        <path d="M26 101.4H74" stroke={ink("dusk", 2)} strokeWidth="1.8" />
      </Cut>
    </Layer>
  </>
);

// ---------- a little plant ----------
const Leaf = ({ id, d, vein }) => (
  <Cut id={id} k="leaf" d={d} by={[-2, -2.4]} line={1.8}>
    <Stroke d={vein} k="leaf" n={3} w={1.4} />
  </Cut>
);
const Plant = () => (
  <>
    <Layer>
      <Contact w={23} />
    </Layer>
    <Layer c="x-leaf-a" at={[46, 82]}>
      <Leaf id="pl-a" d="M46 82C30 80 17 69 14.6 53C31 52 44 63 46 82Z" vein="M44 78C38 68 30 61 20 56.6" />
    </Layer>
    <Layer c="x-leaf-b" at={[50, 82]}>
      <Leaf id="pl-b" d="M50 82C52 64 65 53 81.6 54C79 70 66 81 50 82Z" vein="M52.6 78C59 68.6 66 62 76 57.8" />
    </Layer>
    <Layer c="x-leaf-c" at={[48, 82]}>
      <Leaf id="pl-c" d="M48 82C36 70 35 48 47 33C60 47 60 69 48 82Z" vein="M48 78V40" />
    </Layer>
    {/* the new one, still small */}
    <Layer c="x-sprout" at={[55, 81]}>
      <Leaf id="pl-d" d="M55 82C54 72 60 63 69.6 60.6C71 71 65 79.6 55 82Z" vein="M57 78.6C60.6 73 64 68 68 64" />
    </Layer>
    <Layer>
      <Cut id="pot" k="clay" d="M29 86H67L63 107.4C62.4 110.4 61 111.4 58.6 111.4H37.4C35 111.4 33.6 110.4 33 107.4Z" by={[-4, -1]} />
      <Cut id="potrim" k="clay" d="M27 77.6H69C70.6 77.6 71.4 78.4 71.4 80V85.6C71.4 87.2 70.6 88 69 88H27C25.4 88 24.6 87.2 24.6 85.6V80C24.6 78.4 25.4 77.6 27 77.6Z" by={[-3, -2.6]} />
      {/* it's happy here */}
      <circle cx="42" cy="97.6" r="1.8" fill={ink("ink", 2)} />
      <circle cx="53" cy="97.6" r="1.8" fill={ink("ink", 2)} />
      <Stroke d="M45.4 100.4C46.4 102 48.6 102 49.6 100.4" k="ink" n={2} w={1.7} />
    </Layer>
  </>
);

// ---------- a shell with a pearl ----------
const VALVE = "M48 96C40 96 34 97 29 96C17 92.6 11 82 13.6 72C16 71 18 71.6 19.6 73C19.4 66 22 60.6 26.6 57C29 57 30.4 58.4 31.2 60.4C33 54.6 37 51.4 42 50.6C43.8 51.6 44.6 53.4 44.6 55.4C46 53.4 50 53.4 51.4 55.4C51.4 53.4 52.2 51.6 54 50.6C59 51.4 63 54.6 64.8 60.4C65.6 58.4 67 57 69.4 57C74 60.6 76.6 66 76.4 73C78 71.6 80 71 82.4 72C85 82 79 92.6 67 96C62 97 56 96 48 96Z";
const Shell = () => (
  <>
    <Layer>
      <Contact w={32} />
    </Layer>
    <Layer c="x-valve" at={[48, 98]}>
      <Cut id="valve" k="clay" d={VALVE} by={[-4, -2]} base={1} shade={2}>
        <Stroke d="M44 95L27 68M46 95L37.6 60M48 95V60M50 95L58.4 60M52 95L69 68" k="clay" n={2} w={2} />
      </Cut>
    </Layer>
    <Layer c="x-pearl" at={[48, 98]}>
      <Cut id="pearl" k="china" d={disc(48, 90, 8)} by={[-2.6, -2.6]} line={1.8} />
      <circle cx="45.4" cy="87" r="2" fill="var(--it-shine)" />
    </Layer>
    <Layer>
      <Cut id="bowlshell" k="clay" d="M10.6 97C10.6 95.4 11.8 94.6 13.4 95C35 100.4 61 100.4 82.6 95C84.2 94.6 85.4 95.4 85.4 97C84.6 106 72 111.4 48 111.4C24 111.4 11.4 106 10.6 97Z" by={[-3, -3]} base={1} shade={2} />
    </Layer>
    <Glint x={57} y={81} r={9} />
  </>
);

// ---------- the pumpkin ----------
const PUMPKIN = "M48 72C56 68.6 64 70.4 68 73.6C78 73.6 85 81 85 91.6C85 103 77 111.4 66 111.4H30C19 111.4 11 103 11 91.6C11 81 18 73.6 28 73.6C32 70.4 40 68.6 48 72Z";
const Pumpkin = () => (
  <>
    <Layer>
      <Contact w={34} />
      <Cut id="stalk" k="leaf" d="M44 73C45 66 43 62 38.6 59.4C40.6 56 45 55.4 48.6 57.4C52.6 60.4 53 66 52.6 73Z" by={[-2.4, 0]} base={3} shade={4} />
      <Cut id="pumpkin" k="pumpkin" d={PUMPKIN} by={[-4.6, -2.6]}>
        <Stroke d="M31 74C25 84 25 101 31 111M48 72V111M65 74C71 84 71 101 65 111" k="pumpkin" n={3} w={2.6} />
      </Cut>
      <Shine d="M19 86C20 82.4 22 80 24.6 78.6" />
    </Layer>
    <Layer c="x-tendril" at={[52, 68]}>
      <Stroke d="M51 68C57 60 65 63 63 68.4C61.4 72 56.6 69 59 65.4C62 61 70 62 72 67" k="leaf" n={3} w={2} />
    </Layer>
    <Layer c="x-face it-unseen">
      <path d="M29 89L35 80.6L41 89ZM55 89L61 80.6L67 89Z" fill={ink("gold", 1)} stroke={ink("pumpkin", 4)} strokeWidth={FINE} strokeLinejoin="round" />
      <path d="M30 94C36 98 42 99.4 48 99.4C54 99.4 60 98 66 94C62 104.6 56 107.6 48 107.6C40 107.6 34 104.6 30 94Z" fill={ink("gold", 1)} stroke={ink("pumpkin", 4)} strokeWidth={FINE} strokeLinejoin="round" />
    </Layer>
  </>
);

// ---------- the snowflake ----------
const ARM = "M48 71V36M48 47L40.6 40M48 47L55.4 40M48 57.6L38.6 49M48 57.6L57.4 49";
const ARMS = [0, 60, 120, 180, 240, 300];
const Snowflake = () => (
  <>
    <Layer>
      <Contact w={14} />
      <Cut id="flakefoot" k="wood" d="M35 104H61C63 104 64 105 64.4 106.6L65 109.4C65.4 110.8 64.6 111.4 63.4 111.4H32.6C31.4 111.4 30.6 110.8 31 109.4L31.6 106.6C32 105 33 104 35 104Z" by={[-2, -2.4]} />
    </Layer>
    <Layer c="x-turn" at={[48, 71]}>
      {ARMS.map((a) => (
        <path key={a} d={ARM} transform={`rotate(${a} 48 71)`} fill="none" stroke={ink("ice", 4)} strokeWidth="7.4" strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {ARMS.map((a) => (
        <path key={a} d={ARM} transform={`rotate(${a} 48 71)`} fill="none" stroke={ink("ice", 2)} strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" />
      ))}
      <path d="M48 64L54 67.4V74.6L48 78L42 74.6V67.4Z" fill={ink("ice", 1)} stroke={ink("ice", 4)} strokeWidth="1.8" strokeLinejoin="round" />
    </Layer>
    <Glint x={66} y={46} r={8} />
  </>
);

// ---------- a jar of fireflies ----------
const JAR = "M31 47C31 53 24 54 24 63V102C24 108.6 27.4 111.4 34 111.4H62C68.6 111.4 72 108.6 72 102V63C72 54 65 53 65 47Z";
const Fly = ({ x, y, c }) => (
  <Layer c={`it-fly ${c}`} at={[x, y]}>
    <circle cx={x} cy={y} r="13" fill={fx("firefly")} />
    <circle cx={x} cy={y} r="2.7" fill="var(--it-flame-white)" />
  </Layer>
);
const Fireflies = () => (
  <>
    <Layer>
      <Contact w={25} />
      <clipPath id="cut-jar">
        <path d={JAR} />
      </clipPath>
      <path d={JAR} fill={ink("night", 2)} opacity=".88" />
      <g clipPath="url(#cut-jar)">
        <path d="M20 99C30 93 38 97 48 95C58 93 66 95 76 99V114H20Z" fill={ink("leaf", 3)} />
        <path d="M31 99C31 90 28 84 26.6 78C33 82 36.6 90 36.4 98ZM61 98C61 88 64 82 69.4 77C70 86 67.4 93 65.4 99ZM52 97C52 91 53.6 87 56.6 83.6C57.6 89 57 93 56 97Z" fill={ink("leaf", 2)} />
      </g>
    </Layer>
    <Fly x={39} y={74} c="x-fly-a" />
    <Fly x={57} y={66} c="x-fly-b" />
    <Layer>
      <path d={JAR} fill={fx("glass")} />
      <path d={JAR} fill="none" stroke={ink("night", 4)} strokeWidth="2" strokeLinejoin="round" />
      <Shine d="M30 66V88" w={2.8} />
      <Shine d="M30 94V94.2" w={2.8} />
      {/* a round of cloth, tied on */}
      <Cut id="lid" k="red" d="M27 47C25 49 22.6 49.4 20.6 47.6C24.4 43.4 25.6 39 28 35.6C32 31 64 31 68 35.6C70.4 39 71.6 43.4 75.4 47.6C73.4 49.4 71 49 69 47C66.6 50.4 62.4 50.4 60 47.6C57.4 50.6 52.6 50.6 50 47.6C47.4 50.6 42.6 50.6 40 47.6C37.6 50.4 29.4 50.4 27 47Z" by={[-3, 0]}>
        {[[34, 36.4], [47, 35.4], [60, 36.4], [30, 45.4], [44, 46], [55, 46], [66.6, 45.4]].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="1.5" fill={ink("paper", 2)} />
        ))}
      </Cut>
      <Stroke d="M27.4 40.4C40 43 56 43 68.6 40.4" k="paper" n={2} w={2.2} />
    </Layer>
  </>
);

// ---------- a lantern ----------
const Lantern = () => (
  <>
    <Layer c="x-bail" at={[48, 46]}>
      <Stroke d="M30 48C28 22 68 22 66 48" k="metal" w={3} />
      <Cut id="grip" k="wood" d="M41 26H55V31.6H41Z" by={null} line={1.6} />
    </Layer>
    <Layer>
      <Contact w={24} />
      <Cut id="lampcap" k="mint" d="M40 43C40 40 42 38.6 44.6 38.6H51.4C54 38.6 56 40 56 43L66 50.6C67.4 51.8 67 54 65 54H31C29 54 28.6 51.8 30 50.6Z" by={[-3, -2]} base={3} shade={4} />
      <path d="M32 54H64L68 96H28Z" fill="var(--it-glass-body)" />
      <path d="M32 54H64L68 96H28Z" fill={ink("gold", 1)} opacity=".55" />
      <Cut id="lampfoot" k="mint" d="M29 94.6H67C68.6 94.6 69.4 95.4 69.8 97L72.4 108.6C72.8 110.4 72 111.4 70 111.4H26C24 111.4 23.2 110.4 23.6 108.6L26.2 97C26.6 95.4 27.4 94.6 29 94.6Z" by={[-3, -3]} base={3} shade={4} />
      <circle cx="48" cy="103" r="3.4" fill={ink("gold", 2)} stroke={ink("mint", 4)} strokeWidth="1.6" />
      <path d="M44.6 94.6C44.6 91.6 46 90.4 48 90.4C50 90.4 51.4 91.6 51.4 94.6Z" fill={ink("metal", 3)} stroke={ink("mint", 4)} strokeWidth="1.6" />
    </Layer>
    <Flame x={48} y={89} s={0.9} c="x-wick" />
    <Layer>
      <path d="M32 54H64L68 96H28Z" fill={fx("glass")} />
      <Stroke d="M32 54L28 95M64 54L68 95" k="mint" n={4} w={2.6} />
      <Stroke d="M29.6 76H66.4" k="mint" n={4} w={1.6} />
      <Shine d="M36 60L34.4 72" w={2.4} />
    </Layer>
  </>
);

export const flower = { how: "tape", tape: 40, top: [47, 10], art: Flower, outline: `${petalPath(9, 47, 29, 10, 5.4, 8.4)}${VASE}` };
export const rose = { how: "tape", tape: 40, top: [48, 4], art: Rose, outline: "M28.6 26C28.6 14 37 6.6 48 6.6C59 6.6 67.4 14 67.4 26C67.4 36 60 44 51 46V60L60 74L57.6 107C57.4 110 56 111.4 53.4 111.4H42.6C40 111.4 38.6 110 38.4 107L36 74L46 62V46C36 44 28.6 36 28.6 26Z" };
export const tulips = { how: "tape", tape: 47, top: [48, 8], art: Tulips, outline: "M16 36C16 26 22 20 32 24L38 12H58L62 26C74 22 80 30 78 42L66 60L69 77C67 85 70 90 70 97C70 106 63 111.4 50 111.4C37 111.4 30 106 30 97C30 90 33.4 86 29 77L34 58Z" };
export const plant = { how: "cord", top: [47, 33], art: Plant, outline: "M14.6 53C26 52 34 57 38 62C36 50 40 41 47 33C55 42 58 51 57 60C63 55 71 53 81.6 54C79 66 72 75 63 78H71.4V88H66L63 107L58.6 111.4H37.4L33 107L30 88H24.6V78H34C24 74 16 64 14.6 53Z" };
export const shell = { how: "cord", top: [48, 53], art: Shell, outline: `${VALVE}M10.6 95C35 100 61 100 85.4 95C84.6 106 72 111.4 48 111.4C24 111.4 11.4 106 10.6 95Z` };
export const pumpkin = { how: "cord", top: [46, 57], art: Pumpkin, outline: PUMPKIN };
export const snowflake = { how: "cord", top: [48, 34], art: Snowflake, outline: disc(48, 71, 34) };
export const fireflies = { how: "cord", top: [48, 33], art: Fireflies, outline: `${JAR}M24 47C26 36 30 32 48 32C66 32 70 36 72 47Z` };
export const lantern = { how: "cord", top: [48, 27], art: Lantern, outline: "M40 40H56L67 53L72.4 110H23.6L29 53Z" };
