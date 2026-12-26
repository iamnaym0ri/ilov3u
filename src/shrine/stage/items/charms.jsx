// Small charms and stickers: a star, a heart, cherries, a sleeping moon, a key with its lock, a bow.
import { ink } from "./materials.js";
import { Contact, Cut, FINE, Glint, Heart, Layer, Shine, Stroke, Wisp, disc, heartPath } from "./parts.jsx";

/** A rounded five-pointed star round x, y. */
const starPath = (x, y, r, inner = 0.56) => {
  const p = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const d = i % 2 ? r * inner : r;
    return [x + Math.cos(a) * d, y + Math.sin(a) * d];
  });
  const at = (a, b, t) => `${(a[0] + (b[0] - a[0]) * t).toFixed(1)} ${(a[1] + (b[1] - a[1]) * t).toFixed(1)}`;
  return `${p.map((c, i) => `${i ? "L" : "M"}${at(p[(i + 9) % 10], c, i % 2 ? 0.86 : 0.74)}Q${c[0].toFixed(1)} ${c[1].toFixed(1)} ${at(c, p[(i + 1) % 10], i % 2 ? 0.14 : 0.26)}`).join("")}Z`;
};

const STAR = starPath(48, 78, 37);
const Star = () => (
  <>
    <Layer>
      <Contact w={25} />
    </Layer>
    <Layer c="x-star" at={[48, 78]}>
      <Cut id="star" k="gold" d={STAR} by={[-4.4, -3]}>
        <ellipse cx="36" cy="86.4" rx="3.4" ry="2.2" fill={ink("pumpkin", 1)} />
        <ellipse cx="60" cy="86.4" rx="3.4" ry="2.2" fill={ink("pumpkin", 1)} />
      </Cut>
      <Stroke d="M44.6 84.6C45.8 87 50.2 87 51.4 84.6" k="ink" n={2} w={1.8} />
      <g className="x-eyes">
        <circle cx="40" cy="80" r="2" fill={ink("ink", 2)} />
        <circle cx="56" cy="80" r="2" fill={ink("ink", 2)} />
      </g>
      <Shine d="M43 61.6C44 58 45 55.6 46.4 53" />
    </Layer>
    <Glint x={79} y={50} r={9} />
  </>
);

const HEART = heartPath(48, 82, 66);
const HeartSticker = () => (
  <>
    <Layer>
      <Contact w={18} />
    </Layer>
    <Layer c="x-beat" at={[48, 84]}>
      {/* a sticker: its white edge, then the heart */}
      <path d={HEART} fill={ink("red", 4)} stroke={ink("red", 4)} strokeWidth="11" strokeLinejoin="round" />
      <path d={HEART} fill={ink("paper", 2)} stroke={ink("paper", 2)} strokeWidth="7" strokeLinejoin="round" />
      <Cut id="heart" k="red" d={HEART} by={[-5, -3.4]} line={0} />
      <Shine d="M24.6 71C24.6 65.6 27.6 62.6 32 62" w={3.4} />
      <Shine d="M25.6 77.6V77.8" w={3.4} />
    </Layer>
    <Wisp c="x-heart" x={78} y={50}>
      <Heart x={78} y={46} s={12} />
    </Wisp>
  </>
);

const Cherry = () => (
  <>
    <Layer>
      <Contact w={33} />
    </Layer>
    <Layer c="x-cherry-a" at={[50, 46]}>
      <Stroke d="M52 45C44 56 34 66 30 80" k="leaf" w={3} />
      <Cut id="cherry-a" k="red" d="M13 94C13 84 20 78 29 79.6C38 77 46.6 83.6 46.6 94C46.6 104.6 39.4 111.4 29.8 111.4C20.2 111.4 13 104.6 13 94Z" by={[-4, -3]} />
      <Shine d="M20 92C20.6 89 22 87 24.4 86" w={2.6} />
    </Layer>
    <Layer c="x-cherry-b" at={[52, 46]}>
      <Stroke d="M52 45C58 56 64 64 66 79" k="leaf" w={3} />
      <Cut id="cherry-b" k="red" d="M49.6 93C49.6 82.6 57 76.6 66 78.4C75 76 83 82.6 83 93C83 104 76 111.4 66.4 111.4C56.8 111.4 49.6 104 49.6 93Z" by={[-4, -3]} />
      <Shine d="M57 91C57.6 88 59 86 61.4 85" w={2.6} />
    </Layer>
    <Layer c="x-leaf" at={[52, 45]}>
      <Cut id="cherryleaf" k="leaf" d="M52 45C55 33 68 28.6 82 34C78 47 64.6 52 52 45Z" by={[-1.8, -2.6]} line={1.8}>
        <Stroke d="M55 44C63 41 70 38 77 35.6" k="leaf" n={3} w={1.4} />
      </Cut>
      <Cut id="twig" k="wood" d="M46.6 41.4L56 40.6L56.6 45.6L47 46.6Z" by={null} line={1.6} />
    </Layer>
  </>
);

// ---------- the moon, asleep ----------
const MOON = "M64 36C49 38 38.6 50 38.6 66C38.6 84 52 97.6 69.6 97.6C76.6 97.6 82.6 95.4 87.6 92C81 103.6 69 111.4 54 111.4C31.6 111.4 14 94.6 14 72.4C14 50.4 31 33 52.6 33C57 33 60.6 34 64 36Z";
const Moon = () => (
  <>
    <Layer>
      <Contact w={24} />
    </Layer>
    <Layer c="x-moon" at={[50, 111]}>
      <Cut id="moon" k="gold" d={MOON} by={[-3, -4]}>
        <ellipse cx="22.6" cy="80.4" rx="3.6" ry="2.4" fill={ink("pumpkin", 1)} />
      </Cut>
      <Stroke d="M27.4 84.4C28.8 86.6 32 86.6 33 84" k="ink" n={2} w={1.8} />
      {/* a nightcap */}
      <Cut id="cap" k="night" d="M22 50C27 34 44 17.6 62 19.4C74 20.8 82.6 30 84.4 41C76 35.6 68 34 59 37.4C49 41 42 47.4 37.4 57C31 57.4 25 54.6 22 50Z" by={[-3, -2]}>
        <circle cx="42" cy="37" r="1.9" fill={ink("gold", 1)} />
        <circle cx="58" cy="28" r="1.9" fill={ink("gold", 1)} />
      </Cut>
      <Cut id="capband" k="paper" d="M18.6 51.6C19 47.6 22.4 46 25.4 48C29 51.6 33.6 53.4 38.6 53C42.6 53 44 57.4 41 59.8C33 63.6 21.6 59.6 18.6 51.6Z" by={null} line={1.8} />
      <g className="x-shut">
        <Stroke d="M18.6 71.4C20 74 23.4 74.2 25 72M31.4 72.2C32.8 74.4 35.4 74.4 36.8 72.6" k="ink" n={2} w={2} />
      </g>
      <g className="x-open it-unseen">
        <circle cx="22" cy="72" r="2.4" fill={ink("ink", 2)} />
        <circle cx="33.6" cy="72.4" r="2.4" fill={ink("ink", 2)} />
      </g>
    </Layer>
    <Layer c="x-bob" at={[84, 41]}>
      <Stroke d="M84.4 41V50" k="night" w={1.8} />
      <path d={starPath(84.4, 58, 9.4)} fill={ink("gold", 2)} stroke={ink("gold", 4)} strokeWidth="1.8" strokeLinejoin="round" />
    </Layer>
  </>
);

// ---------- a key and its lock ----------
const Key = () => (
  <>
    <Layer>
      <Contact w={33} />
    </Layer>
    <Layer c="x-shackle" at={[74, 80]}>
      <Stroke d="M47 80V66C47 48 74 48 74 66V80" k="metal" w={8.6} />
      <Stroke d="M47 80V66C47 48 74 48 74 66V80" k="metal" n={2} w={4.8} />
    </Layer>
    <Layer>
      <Cut id="lock" k="lilac" d="M60 111C52 105.4 34 97 34 83.6C34 72.4 48 68 60 78C72 68 86 72.4 86 83.6C86 97 68 105.4 60 111Z" by={[-4, -3]} />
      <path d="M60 84.4C63 84.4 65 86.4 65 89C65 91 64 92.4 62.6 93.2L64 99.6H56L57.4 93.2C56 92.4 55 91 55 89C55 86.4 57 84.4 60 84.4Z" fill={ink("lilac", 4)} />
      <Shine d="M39.4 85C39.6 81.6 41.4 79.6 44.4 79" w={2.4} />
    </Layer>
    <Layer c="x-key" at={[20, 106]}>
      <g transform="rotate(10 24 80)">
        <path d="M24 66V108M23 94.6H15.6M23 103.4H14" fill="none" stroke={ink("gold", 4)} strokeWidth="8.8" strokeLinecap="round" />
        <path d={disc(24, 54, 10.4)} fill="none" stroke={ink("gold", 4)} strokeWidth="9.6" />
        <path d={disc(24, 54, 10.4)} fill="none" stroke={ink("gold", 2)} strokeWidth="5.6" />
        <path d="M24 66V108M23 94.6H15.6M23 103.4H14" fill="none" stroke={ink("gold", 2)} strokeWidth="5" strokeLinecap="round" />
        <path d="M25.6 68V107" stroke={ink("gold", 3)} strokeWidth="1.8" strokeLinecap="round" />
        <Shine d="M14.6 51C15.8 47.6 18 45.4 20.8 44.4" w={1.9} />
      </g>
    </Layer>
    <Wisp c="x-heart" x={62} y={46}>
      <Heart x={62} y={40} s={13} />
    </Wisp>
  </>
);

// ---------- the bow ----------
const Bow = () => (
  <>
    <Layer>
      <Contact w={27} />
    </Layer>
    <Layer c="x-tail-a" at={[45, 80]}>
      <Cut id="bowtail-a" k="red" d="M43 78C40 90 34 99 24 107.4L33 107L37.4 112.4C45.6 103 50 94 51 81Z" by={null} base={3} />
    </Layer>
    <Layer c="x-tail-b" at={[52, 80]}>
      <Cut id="bowtail-b" k="red" d="M53 78C56 90 62 99 72 107.4L63 107L58.6 112.4C50.4 103 46 94 45 81Z" by={[-3, 0]} />
    </Layer>
    <Layer c="x-loop-a" at={[46, 78]}>
      <Cut id="loop-a" k="red" d="M46 78C36 62 14 56 10 66C6 78 11 96 20 98C30 99.6 40 90 46 82Z" by={[-3, -3]}>
        <path d="M46 78C36 70 26 67 20 70C17 76 19 86 24 88C32 88 40 84 46 80Z" fill={ink("red", 3)} />
      </Cut>
      <Shine d="M14 71C14.8 67.4 16.8 65 20 64.6" w={2.4} />
    </Layer>
    <Layer c="x-loop-b" at={[50, 78]}>
      <Cut id="loop-b" k="red" d="M50 78C60 62 82 56 86 66C90 78 85 96 76 98C66 99.6 56 90 50 82Z" by={[-3, -3]}>
        <path d="M50 78C60 70 70 67 76 70C79 76 77 86 72 88C64 88 56 84 50 80Z" fill={ink("red", 3)} />
      </Cut>
    </Layer>
    <Layer>
      <Cut id="knot" k="red" d="M41 74C41 71 43 69.6 48 69.6C53 69.6 55 71 55 74V85.6C55 88.6 53 90 48 90C43 90 41 88.6 41 85.6Z" by={[-3, -2]}>
        <Stroke d="M45 72V79M50.6 72V77" k="red" n={3} w={FINE} />
      </Cut>
    </Layer>
  </>
);

export const star = { how: "stick", top: [48, 42], art: Star, outline: STAR };
export const heart = { how: "stick", top: [48, 56], art: HeartSticker, outline: HEART };
export const cherry = { how: "cord", top: [52, 41], art: Cherry, outline: "M13 94C13 84 20 78 29 79L50 50L66 78C76 76 83 82 83 93C83 104 76 111.4 66 111.4H30C20 111.4 13 104.6 13 94Z" };
export const moon = { how: "cord", top: [54, 20], art: Moon, outline: `${MOON}M22 50C27 34 44 17.6 62 19.4C74 20.8 82.6 30 84.4 41L59 37.4L37.4 57Z` };
export const key = { how: "cord", top: [60, 52], art: Key, outline: "M34 83.6C34 76 40 71 46 70V62C48 48 72 48 74 62V70C80 71 86 76 86 83.6C86 97 68 105.4 60 111C52 105.4 34 97 34 83.6ZM17 54C17 38 44 38 44 54C44 62 38 66 34 67L24 111H14Z" };
export const bow = { how: "tie", top: [48, 70], art: Bow, outline: "M46 74C36 60 14 56 10 66C6 78 11 96 20 98C24 98.6 30 97 34 94L24 108L38 112L48 98L58 112L72 108L62 94C66 97 72 98.6 76 98C85 96 90 78 86 66C82 56 60 60 50 74Z" };
