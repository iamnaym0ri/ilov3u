// Something warm, something sweet: tea, two mugs, ramen, cake, mochi. The names of moving parts (`x-…`) are
// what stories.js moves.
import { ink } from "./materials.js";
import { Contact, Curl, Cut, Glint, Heart, Layer, Rod, Shine, Stroke, Wisp, disc, heartPath } from "./parts.jsx";

// ---------- a cup of tea ----------
const CUP = "M25 76C25 74.4 26 73.4 27.6 73.4H66.4C68 73.4 69 74.4 69 76C69 90 63 103 54 103H40C31 103 25 90 25 76Z";
const Tea = () => (
  <>
    <Curl x={41} y={67} h={32} c="it-curl x-steam" />
    <Curl x={53} y={66} h={26} s={-1} c="it-curl x-steam" />
    <Wisp c="x-steamheart" x={47} y={50}>
      <path d={heartPath(47, 48, 16)} fill="none" stroke="var(--it-steam)" strokeWidth="3.2" strokeLinejoin="round" />
    </Wisp>
    <Layer>
      <Contact w={30} />
      <Rod d="M67 78C79 76 80 93 63.6 94" k="china" w={3} />
      <Cut id="saucer" k="china" d="M16 103.4C16 102 17 101.4 18.4 101.4H77.6C79 101.4 80 102 80 103.4C78 108.6 69 111.4 60 111.4H36C27 111.4 18 108.6 16 103.4Z" by={[-3, -3]} />
      <Cut id="cup-tea" k="china" d={CUP} by={[-5, -2]}>
        <path d="M20 84C34 88 60 88 74 84V90C60 94 34 94 20 90Z" fill={ink("dusk", 2)} />
        <path d="M62 86.4C66 85.6 70 85 74 84V90C70 91 65 92 60 92.6Z" fill={ink("dusk", 3)} />
      </Cut>
      <path d={disc(47, 75.4, 19, 2.6)} fill={ink("tea", 2)} stroke={ink("china", 4)} strokeWidth="1.2" />
      <Shine d="M31 80.4C31.4 81.6 31.6 82 32 83" />
    </Layer>
    {/* the tag on its thread */}
    <Layer c="x-tag" at={[34, 74]}>
      <Stroke d="M34 74C32.6 82 35 88 33.4 94" k="china" w={1.3} />
      <Cut id="tag" k="paper" d="M28.4 93.6H38.4V103.4H28.4Z" line={1.4} by={null}>
        <Heart x={33.4} y={98.6} s={6} />
      </Cut>
    </Layer>
  </>
);

// ---------- two mugs ----------
const MUG = "M18 80C18 78.6 19 77.6 20.4 77.6H45.6C47 77.6 48 78.6 48 80V104C48 108.6 45.6 111.4 41 111.4H25C20.4 111.4 18 108.6 18 104Z";
const Mugs = () => (
  <>
    <Curl x={34} y={72} h={26} c="it-curl x-steam" />
    <Curl x={62} y={66} h={26} s={-1} c="it-curl x-steam" />
    <Layer>
      <Contact w={38} />
    </Layer>
    <Layer c="x-mug-a" at={[33, 111]}>
      <Rod d="M19 84C7.6 82 7.6 101.6 19 100.6" k="red" w={3} />
      <Cut id="mug-a" k="red" d={MUG} by={[-4, -1]}>
        {[[25, 88], [35, 94], [25, 101], [43.6, 86.6], [43.6, 102]].map(([x, y]) => (
          <circle key={`${x} ${y}`} cx={x} cy={y} r="2.4" fill={ink("paper", 2)} />
        ))}
      </Cut>
      <path d={disc(33, 79.6, 12.6, 1.9)} fill={ink("tea", 3)} />
    </Layer>
    <Layer c="x-mug-b" at={[64, 111]}>
      <Rod d="M78 78C90 76 90 98 78 97" k="dusk" w={3} />
      <Cut id="mug-b" k="dusk" d="M50 73C50 71.6 51 70.6 52.4 70.6H76.6C78 70.6 79 71.6 79 73V104C79 108.6 76.6 111.4 72 111.4H57C52.4 111.4 50 108.6 50 104Z" by={[-4, -1]}>
        <path d="M48 83.4H82M48 89.4H82" stroke={ink("paper", 2)} strokeWidth="2.6" />
      </Cut>
      <path d={disc(64.5, 72.6, 12.2, 1.9)} fill={ink("kraft", 2)} />
      <Shine d="M54.4 78V80" />
    </Layer>
    <Wisp c="x-heart" x={49} y={58}>
      <Heart x={49} y={56} s={12} />
    </Wisp>
  </>
);

// ---------- a bowl of ramen ----------
const Ramen = () => (
  <>
    <Curl x={34} y={62} h={28} c="it-curl x-steam" />
    <Curl x={52} y={62} h={24} s={-1} c="it-curl x-steam" />
    <Layer c="x-sticks" at={[50, 84]}>
      <Stroke d="M44 84L73 41" k="wood" w={5.2} />
      <Stroke d="M44 84L73 41" k="wood" n={2} w={2.2} />
      <Stroke d="M52 84L83 48" k="wood" w={5.2} />
      <Stroke d="M52 84L83 48" k="wood" n={2} w={2.2} />
    </Layer>
    <Layer>
      <Contact w={26} />
      {/* a sheet of nori behind */}
      <Cut id="nori" k="leaf" d="M17.6 62L28.6 59.6L32 82L20 84Z" by={[-2.4, 0]} base={3} shade={4} />
      <Cut id="broth" k="tea" d={disc(48, 81.6, 34, 6.2)} by={null}>
        <path d="M14 82C20 78 25 86 31 82C37 78 42 86 48 82C54 78 59 86 65 82C71 78 76 86 82 82V90H14Z" fill={ink("gold", 2)} />
        <Stroke d="M16 85.6C22 81.6 27 88 33 84.6C39 81 44 88 50 84.6C56 81 61 88 67 84.6" k="gold" n={3} w={1.3} />
      </Cut>
      <Cut id="egg" k="paper" d={disc(38, 78, 8, 6)} line={1.6} by={null}>
        <path d={disc(38.6, 78.4, 3.8, 3)} fill={ink("pumpkin", 2)} />
      </Cut>
    </Layer>
    <Layer c="x-naruto" at={[60, 78]}>
      <Cut id="naruto" k="paper" d={disc(60, 78, 7.4, 5.8)} line={1.6} by={null}>
        <Stroke d="M63.6 78.6C63.4 74.6 56.8 75 57 78.4C57.2 81 61.4 80.8 61 78.4" k="red" n={2} w={1.7} />
      </Cut>
    </Layer>
    <Layer>
      <Cut id="bowl" k="red" d="M13 82.6C22 87.4 36 88.6 48 88.6C60 88.6 74 87.4 83 82.6C82 96 73 104.6 61 106.6L60 111.4H36L35 106.6C23 104.6 14 96 13 82.6Z" by={[-5, -2]}>
        <path d="M10 92.6C24 98 72 98 86 92.6" fill="none" stroke={ink("paper", 2)} strokeWidth="2.6" />
      </Cut>
      <Shine d="M18.6 88.4C19 90 19.4 91 20 92.2" />
    </Layer>
  </>
);

// ---------- a slice of cake ----------
const Cake = () => (
  <>
    <Layer>
      <Contact w={33} />
      <Cut id="plate" k="dusk" d="M12 104C12 102.6 13 102 14.4 102H81.6C83 102 84 102.6 84 104C82 109 74 111.4 64 111.4H32C22 111.4 14 109 12 104Z" by={[-3, -3]} />
      <Cut id="sponge" k="gold" d="M18 78L74 66C77 65.6 78 67 78 69V102.6H18Z" by={[-5, 0]}>
        <path d="M10 88H84V94H10Z" fill={ink("paper", 2)} />
        <path d="M10 90.4H84V92H10Z" fill={ink("red", 2)} />
        <path d="M10 101H84" stroke={ink("tea", 2)} strokeWidth="3" />
      </Cut>
      <Cut id="icing" k="paper" d="M16.6 78C15.6 75.6 17 74 19.4 73.4L72 61.4C76.4 60.6 79.4 62.6 79.4 66.4V74C79.4 78 74 78 74 74.6C74 72 69 72.4 69 75.6C69 81.6 62 81.6 62 77C62 74 57 74.4 57 77.4C57 81 51 81 51 78.4C51 76 45 76.4 45 80C45 85.6 38 85.6 38 81.4C38 78.6 33 79 33 81.6C33 84.6 27 84.6 27 81.4C27 79 24.6 78.6 22.6 80.4C20 82.4 17.4 80.6 16.6 78Z" by={[-2.4, -2]} />
      <Shine d="M24 77L36 74.2" w={2} o={1} />
    </Layer>
    <Layer c="x-berry" at={[61, 64]}>
      <Cut id="berry" k="red" d="M61 66C54 63 51 56 52.6 51.4C54.4 46.8 59.4 47.6 62 49.4C65 47 70 47 71 51.6C72 56.6 68 63.4 61 66Z" by={[-3, -2]}>
        {[[57, 54], [62, 57], [66.6, 53.4], [59.6, 60.6]].map(([x, y]) => (
          <ellipse key={y} cx={x} cy={y} rx=".9" ry="1.4" fill={ink("gold", 1)} />
        ))}
      </Cut>
      <Cut id="berryleaf" k="leaf" d="M62 50C58 50.6 54.4 49.4 53 46.6C56 45.4 58.6 45.6 60.4 46.6C60 44 61 41.6 63 40C64.8 42 65 44 64.4 46.4C66.6 45 69.4 45 71.6 46.6C69.6 49.6 66 50.6 62 50Z" by={null} line={1.6} />
    </Layer>
    <Glint x={74} y={44} r={7} />
  </>
);

// ---------- three mochi ----------
const Mochi = () => (
  <>
    <Layer>
      <Contact w={34} />
      <Cut id="feet" k="wood" d="M20 107H28V111.6H20ZM68 107H76V111.6H68Z" by={null} line={1.6} base={3} />
      <Cut id="board" k="wood" d="M12 102.6H84C85.4 102.6 86 103.4 86 104.6V106C86 107.4 85.2 108 84 108H12C10.8 108 10 107.4 10 106V104.6C10 103.4 10.6 102.6 12 102.6Z" by={[0, -2.4]} />
    </Layer>
    <Layer c="x-mochi-a" at={[29, 102]}>
      <Cut id="moc-a" k="mint" d="M13 95C13 86 20 81 29 81C38 81 45 86 45 95C45 100.6 41 102.4 36 102.4H22C17 102.4 13 100.6 13 95Z" by={[-4, -2.6]} />
    </Layer>
    <Layer c="x-mochi-b" at={[67, 102]}>
      <Cut id="moc-b" k="blush" d="M51 95C51 86 58 81 67 81C76 81 83 86 83 95C83 100.6 79 102.4 74 102.4H60C55 102.4 51 100.6 51 95Z" by={[-4, -2.6]} />
    </Layer>
    <Layer c="x-mochi-c" at={[48, 84]}>
      <Cut id="moc-c" k="paper" d="M31 75.6C31 66 38 60 48 60C58 60 65 66 65 75.6C65 81.6 61 84 55.6 84H40.4C35 84 31 81.6 31 75.6Z" by={[-4, -2.6]}>
        <ellipse cx="38.6" cy="76.4" rx="3" ry="2" fill={ink("blush", 2)} />
        <ellipse cx="55.4" cy="76.4" rx="3" ry="2" fill={ink("blush", 2)} />
      </Cut>
      <Stroke d="M44.6 75.6C45.4 77 46.8 77 47.2 75.8C47.6 77 49 77 49.6 75.6" k="ink" n={2} w={1.5} />
      <g className="x-eyes">
        <circle cx="41" cy="72.4" r="1.7" fill={ink("ink", 2)} />
        <circle cx="53" cy="72.4" r="1.7" fill={ink("ink", 2)} />
      </g>
    </Layer>
  </>
);

export const tea = { how: "cord", top: [47, 72], art: Tea, outline: `${CUP}M16 103C24 101 70 101 80 103C78 109 69 111.4 60 111.4H36C27 111.4 18 109 16 103Z` };
export const mugs = { how: "cord", top: [50, 70], art: Mugs, outline: "M18 79H50V71H79V104C79 109 76 111.4 72 111.4H25C20 111.4 18 109 18 104Z" };
export const ramen = { how: "cord", top: [48, 58], art: Ramen, outline: "M13 80C30 75 66 75 83 80C82 96 73 104.6 61 106.6L60 111.4H36L35 106.6C23 104.6 14 96 13 80Z" };
export const cake = { how: "cord", top: [62, 42], art: Cake, outline: "M17 76L74 61.6C78 61 79.4 63 79.4 67V102H84C82 109 74 111.4 64 111.4H32C22 111.4 14 109 12 102H18Z" };
export const mochi = { how: "cord", top: [48, 60], art: Mochi, outline: "M13 95C13 86 20 81 31 81C30 66 38 60 48 60C58 60 66 66 65 81C76 81 83 86 83 95V102.4H86V108H10V102.4H13Z" };
