// Things that remember something: a note (its words open when it's tapped), a mixtape, a little gramophone, a
// photo of a good day, two train tickets, a book, a paper boat, a snow globe with a light on in the house.
import { fx, ink } from "./materials.js";
import { Contact, Cut, FINE, Heart, Layer, Rod, Shine, Stroke, Wisp, disc, heartPath } from "./parts.jsx";

/** A few lines in somebody's handwriting: never words, only their shape. */
const Scribble = ({ d, k = "paper", n = 4, w = 1.7 }) => <Stroke d={d} k={k} n={n} w={w} o={0.8} />;
/** A seal of red wax with a heart pressed into it. */
const Seal = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <Cut id="seal" k="red" d="M-1 -9.6C3.4 -10.6 5 -7.8 7.6 -6.4C10.6 -4.4 9.2 -1.6 10 1C10.6 4.6 7.4 5.4 6 7.8C3.8 10.6 1 9 -1.6 9.8C-5 10.2 -6 7 -8.2 5.2C-10.8 3 -9.4 .2 -9.6 -2.4C-9.4 -6 -6.4 -5.8 -4.6 -7.6C-3.4 -8.8 -2.4 -9.4 -1 -9.6Z" by={[-2, -2]} line={1.7} />
    <path d={heartPath(0, 0.4, 9)} fill={ink("red", 1)} />
  </g>
);

// ---------- the note ----------
const Note = () => (
  <>
    <Layer>
      <Contact x={47} w={37} />
      <Cut id="env-back" k="paper" d="M13 63H81C82.4 63 83 63.8 83 65V109C83 110.6 82.4 111.4 81 111.4H13C11.6 111.4 11 110.6 11 109V65C11 63.8 11.6 63 13 63Z" by={null} base={3} />
    </Layer>
    <Layer c="x-letter">
      <Cut id="letter" k="paper" d="M18 48H76V100H18Z" by={null} line={1.6}>
        <Scribble d="M24 56C26 53 28 59 30 56C32 53 34 59 37 56M42 56C44 53 46 59 49 56C51 54 53 58 56 56" />
        <Heart x={67} y={57} s={9} />
      </Cut>
    </Layer>
    <Layer>
      <Cut id="env" k="paper" d="M11 65L44 88C46 89.4 48 89.4 50 88L83 65V109C83 110.6 82.4 111.4 81 111.4H13C11.6 111.4 11 110.6 11 109Z" by={[0, -2.6]} />
      <Stroke d="M13 110L39 85.6M81 110L55 85.6" k="paper" n={4} />
    </Layer>
    <Layer c="x-flap" at={[47, 64]}>
      <Cut id="flap" k="paper" d="M12 63.6H82C80 68 56 88.6 50 91.4C48 92.4 46 92.4 44 91.4C38 88.6 14 68 12 63.6Z" by={[0, -2.6]} />
    </Layer>
    <Layer c="x-seal" at={[47, 90]}>
      <Seal x={47} y={90} s={1.04} />
    </Layer>
  </>
);

// ---------- the mixtape ----------
const TAPE = "M12 62C12 59.6 13.4 58 16 58H80C82.6 58 84 59.6 84 62V105C84 107.6 82.6 109 80 109H76L73 111.4H23L20 109H16C13.4 109 12 107.6 12 105Z";
const Reel = ({ x }) => (
  <Layer c="x-reel" at={[x, 84]}>
    <circle cx={x} cy="84" r="6.4" fill={ink("paper", 2)} stroke={ink("ink", 4)} strokeWidth={FINE} />
    <path d={`M${x} 78.6V81M${x} 87V89.4M${x - 4.7} 81.3L${x - 2.6} 82.5M${x + 2.6} 85.5L${x + 4.7} 86.7M${x - 4.7} 86.7L${x - 2.6} 85.5M${x + 2.6} 82.5L${x + 4.7} 81.3`} stroke={ink("ink", 3)} strokeWidth="1.8" strokeLinecap="round" />
  </Layer>
);
const Mixtape = () => (
  <>
    <Layer>
      <Contact w={37} />
      <Cut id="tape" k="lilac" d={TAPE} by={[-3, -3]}>
        <path d="M30 100H66L70 113H26Z" fill={ink("lilac", 3)} />
      </Cut>
      <Cut id="label" k="paper" d="M18.4 64H77.6V96H18.4Z" line={FINE} by={null}>
        <path d="M18 91H78V97H18Z" fill={ink("red", 2)} />
        <Scribble d="M24 71C26 67.6 28 73.4 31 70.4C34 67.6 36 73 39 70.4M44 70.6C46 68 49 73 52 70.6C54 68.6 57 72.6 60 70.6" />
        <Heart x={69} y={71} s={8} />
      </Cut>
      <Cut id="window" k="ink" d="M27 76.6H69C71 76.6 72.4 78 72.4 80V88C72.4 90 71 91.4 69 91.4H27C25 91.4 23.6 90 23.6 88V80C23.6 78 25 76.6 27 76.6Z" by={null} line={FINE}>
        <path d={disc(35, 84, 10.4)} fill={ink("tea", 3)} />
      </Cut>
      <circle cx="35" cy="105" r="1.6" fill={ink("lilac", 4)} />
      <circle cx="61" cy="105" r="1.6" fill={ink("lilac", 4)} />
    </Layer>
    <Reel x={35} />
    <Reel x={61} />
  </>
);

// ---------- the little gramophone ----------
const HORN = "M44 82C44 74 46 69 45 62C43.4 52 33 50 25 43.4C22 41 22.6 37.4 26 36.4C38 32.6 56 24 65 18.6C68.4 16.6 71.4 18.6 71 22.4C70 36 62 52 58 60C55 66.6 55 74 55 82Z";
const Record = () => (
  <>
    <Layer>
      <Contact w={31} />
      <Rod d="M76 97H84V91" k="gold" w={2.4} />
      <Cut id="lp" k="ink" d={disc(46, 88, 28, 4.6)} by={[0, -1.6]}>
        <path d={disc(46, 87.4, 9, 1.8)} fill={ink("red", 2)} />
      </Cut>
    </Layer>
    <Layer c="x-gleam">
      <path d="M22 87.4C24 85.6 28 84.6 32 84.2" fill="none" stroke={ink("ink", 1)} strokeWidth="1.8" strokeLinecap="round" />
    </Layer>
    <Layer>
      <Cut id="box" k="wood" d="M19 91.6H74C75.6 91.6 76.4 92.4 76.4 94V107H77.6C79 107 80 107.8 80 109.2C80 110.8 79 111.4 77.6 111.4H15.4C14 111.4 13 110.8 13 109.2C13 107.8 14 107 15.4 107H16.6V94C16.6 92.4 17.4 91.6 19 91.6Z" by={[-3, -2.4]}>
        <path d="M10 107H84" stroke={ink("wood", 4)} strokeWidth={FINE} />
      </Cut>
      <Heart x={46.5} y={99.6} s={8.4} />
    </Layer>
    <Layer c="x-horn" at={[50, 84]}>
      <Cut id="horn" k="gold" d={HORN} by={[-3.6, -0.6]}>
        <Stroke d="M39 34C45 46 49.6 58 49.4 74M55 25C54 40 52 54 51.6 66" k="gold" n={3} w={1.7} />
      </Cut>
      <Cut id="bell" k="gold" d="M24.6 42.8C20 39.6 36 28.4 47 22.6C58 17 69.6 13.6 71 19C72 24 60 32 48.6 37.6C38 42.8 28.4 45.4 24.6 42.8Z" by={null} base={4}>
        <path d="M22 45C32 45 62 30 74 18L70 14C60 24 36 38 24 40Z" fill={ink("gold", 3)} />
      </Cut>
    </Layer>
    {[[30, 24, "x-note-a"], [48, 12, "x-note-b"], [70, 8, "x-note-c"]].map(([x, y, c]) => (
      <Wisp key={c} c={c} x={x} y={y}>
        <path d={`M${x + 3.4} ${y + 3}V${y - 9}C${x + 5} ${y - 6} ${x + 8} ${y - 6} ${x + 8} ${y - 2}`} fill="none" stroke={ink("red", 2)} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <ellipse cx={x + 0.6} cy={y + 3.4} rx="3.6" ry="2.9" fill={ink("red", 2)} transform={`rotate(-18 ${x} ${y + 3})`} />
      </Wisp>
    ))}
  </>
);

// ---------- a photo of a good day ----------
const SNAP = "M20 40H76C77 40 77.6 40.6 77.6 41.6V109.8C77.6 110.8 77 111.4 76 111.4H20C19 111.4 18.4 110.8 18.4 109.8V41.6C18.4 40.6 19 40 20 40Z";
const Snapshot = () => (
  <>
    <Layer>
      <Contact w={30} />
      <Cut id="snap" k="paper" d={SNAP} by={[-2.4, -2.4]} />
      <Cut id="snapsky" k="dusk" d="M25 46.6H71V94H25Z" line={0} by={null}>
        <path d="M20 66H76V84H20Z" fill={ink("blush", 2)} />
        <path d="M20 74H76V84H20Z" fill={ink("gold", 2)} />
      </Cut>
    </Layer>
    {/* the evening goes on inside it */}
    <span className="it-window" style={{ left: "26%", top: "38.8%", width: "48%", height: "39.6%" }}>
      <svg className="x-sun" viewBox="0 0 46 47.4" aria-hidden="true" focusable="false">
        <circle cx="23" cy="27" r="8.4" fill={ink("red", 2)} />
      </svg>
      <svg viewBox="0 0 46 47.4" aria-hidden="true" focusable="false">
        <path d="M0 35C8 33 15 37 23 35C31 33 38 37 46 35V48H0Z" fill={ink("dusk", 3)} />
        <path d="M15 39.6H31M19 43.4H27" stroke={ink("gold", 1)} strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      <svg className="x-gulls" viewBox="0 0 46 47.4" aria-hidden="true" focusable="false">
        <path d="M8 11C9.6 9 11 9 12 11C13 9 14.4 9 16 11M18 16C19.2 14.4 20.4 14.4 21.2 16C22 14.4 23.2 14.4 24.4 16" fill="none" stroke={ink("ink", 2)} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
    <Layer>
      <Stroke d="M25 46.6H71V94H25Z" k="dusk" n={4} />
      <Scribble d="M31 103C33 100 35 105.6 38 102.6C41 100 43 105 46 102.6C49 100.6 51 104.6 54 102.6" />
      <Heart x={64} y={103} s={7} />
      <Shine d="M30 52L37 52" w={2} o={0.8} />
    </Layer>
  </>
);

// ---------- two train tickets ----------
const STUB = "M12 71H74C75.4 71 76 71.8 76 73V79.6C72.6 80.4 72.6 86 76 86.8V94C76 95.4 75.4 96 74 96H12C10.6 96 10 95.4 10 94V86.8C13.4 86 13.4 80.4 10 79.6V73C10 71.8 10.6 71 12 71Z";
const Ticket = ({ id, k, seat }) => (
  <Cut id={id} k={k} d={STUB} by={[0, -2.4]}>
    <path d="M58 68V99" stroke={ink(k, 4)} strokeWidth={FINE} strokeDasharray="1 4" strokeLinecap="round" />
    {seat ? <Heart x={67} y={83.6} s={9} /> : <path d="M63.6 80H70.4M63.6 84H70.4M63.6 88H68" stroke={ink(k, 4)} strokeWidth="1.6" strokeLinecap="round" />}
  </Cut>
);
const SEAT_A = "translate(5 11) rotate(-7 48 88)";
const SEAT_B = "translate(1 -1) rotate(-32 48 88)";
const Tickets = () => (
  <>
    <Layer>
      <Contact w={33} />
    </Layer>
    <Layer c="x-ticket-b" at={[48, 111]}>
      <g transform={SEAT_B}>
        <Ticket id="tick-b" k="dusk" />
      </g>
    </Layer>
    <Layer c="x-ticket-a" at={[48, 111]}>
      <g transform={SEAT_A}>
        <Ticket id="tick-a" k="gold" seat />
        {/* the little train on it */}
        <path d="M17 88V80C17 77.6 18.4 76.6 20.6 76.6H45C50 76.6 53 81 53.4 85.6C53.6 87.4 53 88 51.6 88Z" fill={ink("red", 2)} stroke={ink("gold", 4)} strokeWidth={FINE} strokeLinejoin="round" />
        <path d="M21 80H27V84H21ZM30 80H36V84H30ZM39 80H45.4C47 81 47.8 82.4 48.2 84H39Z" fill={ink("paper", 2)} />
        <circle cx="24" cy="89.4" r="2" fill={ink("ink", 2)} />
        <circle cx="45" cy="89.4" r="2" fill={ink("ink", 2)} />
      </g>
    </Layer>
    <Wisp c="x-heart" x={76} y={62}>
      <Heart x={76} y={58} s={12} />
    </Wisp>
  </>
);

// ---------- a book with a ribbon ----------
const Book = () => (
  <>
    <Layer>
      <Contact w={33} />
      <Cut id="pages" k="paper" d="M20 45.4H77V107H20Z" by={null} line={1.6}>
        <path d="M72.4 40V111M75 40V111" stroke={ink("paper", 3)} strokeWidth="1.2" />
      </Cut>
      <Cut id="cover-b" k="dusk" d="M22 103H78C79.6 103 80.4 104.4 80.4 107.2C80.4 110 79.6 111.4 78 111.4H22C17.6 111.4 15 109.6 15 107.2C15 104.8 17.6 103 22 103Z" by={null} base={3} />
    </Layer>
    <Layer c="x-ribbon" at={[64, 104]}>
      <Cut id="mark" k="red" d="M60.6 103H67.4V118.6L64 115.4L60.6 118.6Z" by={null} line={1.6} />
    </Layer>
    <Layer c="x-cover" at={[16, 76]}>
      <Cut id="cover" k="dusk" d="M22 42.6H72C73.6 42.6 74.4 43.4 74.4 45V102C74.4 103.6 73.6 104.4 72 104.4H22C18 104.4 15 106 15 107.4V49C15 45 18 42.6 22 42.6Z" by={[-3, -2.4]}>
        <path d="M14 40H22V108H14Z" fill={ink("dusk", 3)} />
      </Cut>
      <Cut id="plate-b" k="paper" d="M32 55H64V79H32Z" by={null} line={FINE}>
        <Scribble d="M38 72.6H58" />
        <Heart x={48} y={63} s={9} />
      </Cut>
      <Stroke d="M33 90H63" k="dusk" n={1} w={2} />
    </Layer>
  </>
);

// ---------- the paper boat ----------
const Boat = () => (
  <>
    <Layer>
      <Contact w={35} />
    </Layer>
    <Layer c="x-boat" at={[48, 108]}>
      <Stroke d="M50 62V30" k="wood" w={2.6} />
      <g className="x-flag">
        <Cut id="flag" k="red" d="M51 30.6L69 36.6L51 43.4Z" by={null} line={1.6} />
      </g>
      <Cut id="sail" k="paper" d="M50 50L72 88H28Z" by={null}>
        <path d="M50 46V90H76Z" fill={ink("paper", 3)} />
      </Cut>
      <Cut id="hull" k="paper" d="M8 82.6L32 88.6L50 82L68 88.6L90 82.6L74 107.4C73.4 108.4 72.8 108.8 71.6 108.8H28C26.8 108.8 26 108.4 25.4 107.4Z" by={null}>
        <path d="M50 82L68 88.6L90 82L76 112H58Z" fill={ink("paper", 3)} />
        <Scribble d="M22 95.4H36M26 100.6H40" w={1.5} />
      </Cut>
      <Stroke d="M32 88.6L44 108M68 88.6L58 108" k="paper" n={4} />
    </Layer>
    <Layer c="x-wave">
      <path d="M6 106C11 102 16 102 21 106C26 110 31 110 36 106C41 102 46 102 51 106C56 110 61 110 66 106C71 102 76 102 81 106C84.6 109 88 109.6 91 108.4V111.4H6Z" fill={ink("dusk", 2)} stroke={ink("dusk", 4)} strokeWidth="2" strokeLinejoin="round" />
    </Layer>
  </>
);

// ---------- the snow globe ----------
const BALL = disc(48, 66, 32);
const flakes = (n, seed) =>
  Array.from({ length: n }, (_, i) => {
    const x = (i * 37 + seed * 13) % 62;
    const y = (i * 53 + seed * 29) % 64;
    return [x + 1, y, 1.3 + ((i * 7 + seed) % 3) * 0.45];
  });
const SNOW = [flakes(11, 1), flakes(9, 5)];
const Snow = ({ c, list }) => (
  <svg className={`it-snow ${c}`} viewBox="0 0 64 128" aria-hidden="true" focusable="false">
    {list.flatMap(([x, y, r], i) => [0, 64].map((down) => <circle key={`${i} ${down}`} cx={x} cy={y + down} r={r} fill="var(--it-shine)" />))}
  </svg>
);
const Globe = () => (
  <>
    <Layer>
      <Contact w={30} />
      <Cut id="ball" k="night" d={BALL} by={null}>
        <path d="M10 30H90V100H10Z" fill={fx("sky")} />
        <circle cx="63" cy="50" r="5" fill={ink("gold", 1)} />
        <path d="M10 82C22 74 32 78 44 80C58 82 68 74 86 80V102H10Z" fill={ink("ice", 2)} />
        <path d="M10 90C30 84 60 88 86 86V102H10Z" fill={ink("ice", 3)} />
        {/* a house with the light on, and a tree on each side */}
        <path d="M23.6 82L30 62L36.4 82Z" fill={ink("leaf", 3)} stroke={ink("leaf", 4)} strokeWidth={FINE} strokeLinejoin="round" />
        <path d="M61.6 84L67.4 67L73.2 84Z" fill={ink("leaf", 3)} stroke={ink("leaf", 4)} strokeWidth={FINE} strokeLinejoin="round" />
        <path d="M38.4 84V70H57.6V84Z" fill={ink("red", 2)} stroke={ink("red", 4)} strokeWidth={FINE} strokeLinejoin="round" />
        <path d="M35 71.4L48 59.6L61 71.4Z" fill={ink("paper", 2)} stroke={ink("red", 4)} strokeWidth={FINE} strokeLinejoin="round" />
        <path d="M44.6 74.4H51.4V81H44.6Z" fill={ink("gold", 2)} stroke={ink("red", 4)} strokeWidth={FINE} strokeLinejoin="round" />
        <path d="M48 74.4V81M44.6 77.6H51.4" stroke={ink("red", 4)} strokeWidth="1" />
      </Cut>
    </Layer>
    <span className="it-globe">
      <Snow c="x-snow-a" list={SNOW[0]} />
      <Snow c="x-snow-b" list={SNOW[1]} />
    </span>
    <Layer>
      <path d={BALL} fill={fx("glass")} />
      <path d={BALL} fill="none" stroke={ink("night", 4)} strokeWidth="2" />
      <Shine d="M23.4 57C26 50.4 30.4 45.4 36 42.6" w={3.4} />
      <Shine d="M41.4 40.6L41.6 40.5" w={3.4} />
      <Cut id="base" k="wood" d="M25 93H71C73 93 74 94 74.4 95.6L78 108.4C78.4 110.4 77.6 111.4 75.6 111.4H20.4C18.4 111.4 17.6 110.4 18 108.4L21.6 95.6C22 94 23 93 25 93Z" by={[-3, -3]} />
      <Heart x={48} y={102.6} s={8.4} />
    </Layer>
  </>
);

export const note = { how: "tape", top: [47, 48], art: Note, outline: "M18 48H76V63H83V111.4H11V63H18Z" };
export const mixtape = { how: "cord", top: [48, 57], art: Mixtape, outline: TAPE };
export const record = { how: "cord", top: [56, 18], art: Record, outline: "M25 43.4C22 38 50 22 65 18.6C71 17 71 22 70 28C68 42 58 58 56 70L56 84L74 86L76.4 107L80 111.4H13L16.6 107L18 86L44 84C45 74 46 66 45 62C43.4 52 33 50 25 43.4Z" };
export const snapshot = { how: "tape", top: [48, 40], art: Snapshot, outline: SNAP };
export const ticket = { how: "tape", top: [56, 50], art: Tickets, outline: [[STUB, SEAT_B], [STUB, SEAT_A]] };
export const book = { how: "cord", top: [46, 42], art: Book, outline: "M22 42.6H74.4V45.4H77V103L80.4 107L78 111.4H22C17.6 111.4 15 109.6 15 107V49C15 45 18 42.6 22 42.6Z" };
export const boat = { how: "cord", top: [50, 30], art: Boat, outline: "M50 48L68 82L90 82.6L78 108H22L8 82.6L32 82Z" };
export const globe = { how: "cord", top: [48, 34], art: Globe, outline: `${BALL}M25 93H71L78 110L75 111.4H20L18 110Z` };
