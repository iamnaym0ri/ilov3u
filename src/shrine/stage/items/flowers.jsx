// The flowers: a cosmos in a little glass bottle, a rose under a glass dome, three tulips in an enamel
// jug. By the frame they are fresh-cut: the stem taped to the mount with a strip of washi.
import { fx, mat, tone } from "./materials.js";
import { Contact, Layer, TinyBow, heartPath } from "./parts.jsx";

// ---------- the cosmos ----------

const COSMOS_PETAL = "M0 -2C-2.8 -5.4 -7 -12 -6.9 -18C-6.8 -21.4 -4.6 -22.6 -3.2 -20.8C-2.6 -23 -.8 -23.6 0 -21.8C.8 -23.6 2.6 -23 3.2 -20.8C4.6 -22.6 6.8 -21.4 6.9 -18C7 -12 2.8 -5.4 0 -2Z";

/** An open cosmos, drawn around its heart: eight petals laid over each other, pale at the tip. */
export function CosmosHead() {
  return (
    <>
      <circle r="15" fill={tone("petal", 5)} opacity=".4" />
      {[1, 3, 5, 7, 0, 2, 4, 6].map((i, order) => {
        const a = i * 45 + 8;
        // petals on the far side from the light are a tone deeper, and so are the four underneath
        const away = Math.max(0, Math.cos(((a - 135) * Math.PI) / 180)) * 0.5 + (order < 4 ? 0.26 : 0);
        return (
          <g key={i} transform={`rotate(${a})`}>
            {order > 3 && <path d={COSMOS_PETAL} fill={tone("petal", 5)} opacity=".32" transform="translate(.5 .9) scale(1.05 1.01)" />}
            <path d={COSMOS_PETAL} fill={mat("petal", "v")} />
            <path d={COSMOS_PETAL} fill={tone("petal", 4)} opacity={away} />
            <path d="M0 -2C-1.8 -4.4 -3.8 -7.6 -5 -11C-2.4 -9.6 -1.4 -12.4 0 -13C1.4 -12.4 2.4 -9.6 5 -11C3.8 -7.6 1.8 -4.4 0 -2Z" fill={tone("petal", 5)} opacity=".5" />
            <path d="M-1.2 -8C-2.6 -11.6 -3.4 -15 -3.4 -18.6M1.2 -8C2.6 -11.6 3.4 -15 3.4 -18.6M0 -8V-19.4" fill="none" stroke={tone("petal", 5)} strokeWidth=".5" strokeOpacity=".4" strokeLinecap="round" />
            <path d="M-5.9 -16C-5.9 -19.6 -4.4 -20.8 -3.4 -19.4" fill="none" stroke="var(--it-shine)" strokeWidth=".7" strokeLinecap="round" opacity={Math.max(0, 0.6 - away * 1.2)} />
          </g>
        );
      })}
      <circle r="5.6" fill={tone("plum", 5)} opacity=".35" cx=".8" cy="1.1" />
      <circle r="4.9" fill={mat("gold", "s")} />
      {Array.from({ length: 17 }, (_, i) => {
        const a = (i / 17) * Math.PI * 2;
        const k = i % 2 ? 4.5 : 3;
        return <circle key={i} cx={(Math.cos(a) * k).toFixed(2)} cy={(Math.sin(a) * k).toFixed(2)} r={i % 2 ? 0.72 : 0.6} fill={tone("gold", i % 4 === 1 ? 4 : 1)} />;
      })}
    </>
  );
}

const BOTTLE = "M42 67L42 73C42 78 31.6 81 31.6 93C31.6 104.4 34 111.8 40.4 112.4L57.6 112.4C64 111.8 66.4 104.4 66.4 93C66.4 81 56 78 56 73L56 67Z";

const Bottle = () => (
  <>
    <path d={BOTTLE} fill="var(--it-glass-body)" />
    <path d="M33.4 85.6C32.2 88 31.6 90.4 31.6 93C31.6 104.4 34 111.8 40.4 112.4L57.6 112.4C64 111.8 66.4 104.4 66.4 93C66.4 90.4 65.8 88 64.6 85.6Z" fill={mat("ice", "v")} opacity=".62" />
    <ellipse cx="49" cy="85.6" rx="15.6" ry="2.9" fill={tone("ice", 1)} opacity=".85" />
    <ellipse cx="50" cy="86" rx="12.4" ry="1.9" fill={tone("ice", 4)} opacity=".4" />
  </>
);
const BottleFront = () => (
  <>
    <path d={BOTTLE} fill={fx("glass")} />
    <path d="M35.4 106C37 110.4 40 111.4 49 111.4C58 111.4 61 110.4 62.6 106C61 112.2 58.4 113 49 113C39.6 113 37 112.2 35.4 106Z" fill="var(--it-shine)" opacity=".75" />
    <path d={BOTTLE} fill="none" stroke="var(--it-glass-edge)" strokeWidth=".9" />
    <path d="M36.2 101C34.4 95 35.4 88.6 39.6 84.6" fill="none" stroke="var(--it-shine)" strokeWidth="2.5" strokeLinecap="round" opacity=".92" />
    <path d="M62.8 90C63.6 94 63.2 99 62 103" fill="none" stroke="var(--it-shine)" strokeWidth="1.1" strokeLinecap="round" opacity=".7" />
    <ellipse cx="49" cy="67" rx="7.4" ry="2" fill="var(--it-glass-body)" stroke="var(--it-glass-edge)" strokeWidth="1.2" />
    <path d="M42 66.4C43.6 65 46 64.9 49 64.9" fill="none" stroke="var(--it-shine)" strokeWidth="1.1" strokeLinecap="round" />
    {/* twine round the neck, a paper tag with a heart */}
    <path d="M41.8 72.4C45 74.4 53 74.4 56.2 72.4L56.4 75.6C53 77.6 45 77.6 41.6 75.6Z" fill={mat("wood", "h")} />
    <path d="M42 74C46 75.8 52 75.8 56 74" fill="none" stroke={tone("wood", 5)} strokeWidth=".5" strokeDasharray="1.2 1.2" />
    <path d="M55 75.6C57 78 57.4 80 57.6 82" fill="none" stroke={tone("wood", 4)} strokeWidth=".8" />
    <g transform="rotate(12 58 86)">
      <path d="M54 84L58 81L62 84L62 94.4L54 94.4Z" fill={mat("paper", "d")} stroke={tone("paper", 5)} strokeWidth=".5" strokeLinejoin="round" />
      <path d={heartPath(58, 89.4, 5)} fill={mat("ruby", "d")} />
    </g>
  </>
);

/** The stem and its two feathery leaves, from the head down to `y2`. */
const CosmosStem = ({ bud = true }) => (
  <>
    <path d="M49.6 104C49.4 88 50 74 48.4 56C47.6 48 46 42 45 36" fill="none" stroke={tone("leaf", 5)} strokeWidth="2.6" strokeLinecap="round" />
    <path d="M49 104C48.8 88 49.4 74 47.8 56C47 48 45.4 42 44.4 36" fill="none" stroke={tone("leaf", 3)} strokeWidth="1.5" strokeLinecap="round" />
    <path d="M48.4 62C41 60 37 55.4 35.6 50.6C41.4 51.6 46 55 48.4 62Z" fill={mat("leaf", "d")} />
    <path d="M48 61C44.4 57.4 40.6 54 36.6 51.4" fill="none" stroke={tone("leaf", 5)} strokeWidth=".5" />
    {bud && (
      <>
        <path d="M49 66C53 60 60 58 64.4 51" fill="none" stroke={tone("leaf", 4)} strokeWidth="1.6" strokeLinecap="round" />
        <path d="M61.4 47C61 42 64 38.4 67.4 38.6C70.2 40.6 70.6 45 68 49Z" fill={mat("petal", "d")} stroke={tone("petal", 5)} strokeWidth=".4" />
        <path d="M60.8 47.6C60.4 50.6 62 53 64.4 53C67 53 69 51 69 48.4C66.6 49.6 65.8 47 64.8 45.6C64 47.4 62.6 48.4 60.8 47.6Z" fill={mat("leaf", "d")} />
      </>
    )}
  </>
);

const FlowerStand = () => (
  <>
    <Layer>
      <Contact x={49} w={19} />
      <Bottle />
      {/* a petal that came down earlier */}
      <path d="M71 110.6C74 107.4 81 107 84.6 109.4C82 112 75 113 71 110.6Z" fill={mat("petal", "d")} stroke={tone("petal", 5)} strokeWidth=".4" strokeOpacity=".6" />
      <path d="M72.6 110.4C76 109.4 79.6 109 83 109.4" fill="none" stroke={tone("petal", 5)} strokeWidth=".5" strokeOpacity=".5" />
    </Layer>
    <Layer c="it-nod">
      <CosmosStem />
      <g transform="translate(44 31) rotate(-10) scale(1 .95)">
        <CosmosHead />
      </g>
    </Layer>
    <Layer>
      <BottleFront />
    </Layer>
    <Layer c="it-petalfall">
      <path d="M57 46C62 43.4 67 46 67.6 50.6C62.8 52 58.2 50.4 57 46Z" fill={mat("petal", "d")} stroke={tone("petal", 5)} strokeWidth=".4" strokeOpacity=".6" />
    </Layer>
  </>
);

// ---------- the rose ----------

/** A rose seen from a little above its side, drawn around its middle, about 32 wide. */
export const RoseHead = () => (
  <>
    <path d="M-5 13C-8 15 -11 15 -13.6 13.6C-10.4 12 -8 11 -5.6 11.6ZM5 13C8 15.4 11 15.4 14 13.6C10.6 12 8 11 5.6 11.6ZM-2 14C-1.4 17 -.6 19 .6 20.6C1.6 18.6 2 16.6 2 14Z" fill={mat("leaf", "d")} />
    {/* the far petals */}
    <path d="M-13 -3C-15.4 -11 -8.4 -16.4 -.6 -15.4C7.6 -17 15 -11 13 -3C11 6 -11 6 -13 -3Z" fill={tone("ruby", 4)} />
    <path d="M-12 -5C-13 -11.4 -7 -15 -1 -14.2C-5 -12 -8 -8 -8 -2Z" fill={mat("ruby", "d")} />
    <path d="M12 -5C13 -11.4 8 -15.2 1 -14.6C6 -12 8.4 -8 8 -2Z" fill={tone("ruby", 3)} />
    {/* the heart, rolled up */}
    <path d="M-8 -3C-9 -10.6 -4 -13.8 .4 -13.6C5.4 -13.6 8.8 -10 8 -3C7.4 3.4 -7.4 3.4 -8 -3Z" fill={mat("ruby", "s")} />
    <path d="M-7.4 -7C-5 -12.4 5.4 -12.6 7.4 -7.4C5 -4 -4.4 -3.4 -7.4 -7Z" fill={tone("ruby", 5)} />
    <path d="M-5 -7.6C-3.4 -11.4 4 -11.4 5.2 -8C4 -5.2 -2.6 -5 -5 -7.6Z" fill={tone("ruby", 4)} />
    <path d="M-2.8 -7.6C-1.6 -10 3 -9.8 3.2 -7.8C2.6 -6 -1.4 -6 -1.2 -7.6C-.8 -8.6 1.2 -8.4 1.2 -7.6" fill="none" stroke={tone("ruby", 2)} strokeWidth=".9" strokeLinecap="round" />
    <path d="M-7.4 -7C-4.6 -3.4 5 -4 7.4 -7.4" fill="none" stroke={tone("ruby", 1)} strokeWidth=".9" strokeLinecap="round" opacity=".9" />
    {/* the two side petals */}
    <path d="M-12.4 -5.6C-17 1 -15.4 11.4 -4 14C-.4 10 -1.8 3 -6 -1.4C-8 -3.6 -10.4 -6.4 -12.4 -5.6Z" fill={mat("ruby", "d")} />
    <path d="M12.4 -5.6C17 1 15.4 11.4 4 14C.4 10 1.8 3 6 -1.4C8 -3.6 10.4 -6.4 12.4 -5.6Z" fill={tone("ruby", 4)} />
    <path d="M12.4 -5.6C15 -1.6 15.4 4 12.6 8.4C13 4 11 -1 7 -2.6C8.6 -4.2 10.6 -6.2 12.4 -5.6Z" fill={tone("ruby", 3)} />
    <path d="M-12.4 -5.6C-15.6 -1 -15.8 5 -12.6 9.4" fill="none" stroke={tone("ruby", 1)} strokeWidth="1" strokeLinecap="round" />
    {/* the front petal with its curled lip */}
    <path d="M-9.4 0C-10.4 7.4 -6.2 14.6 .2 15C6.6 14.8 10.8 7.6 9.8 -.4C5 -3.6 -5 -3.2 -9.4 0Z" fill={mat("ruby", "s")} />
    <path d="M-9.4 0C-5 -3.2 5 -3.6 9.8 -.4C6.4 2.6 -4.8 3.4 -9.4 0Z" fill={tone("ruby", 2)} />
    <path d="M-8.8 .1C-4.6 -2.6 4.6 -3 9 -.5" fill="none" stroke={tone("ruby", 1)} strokeWidth="1" strokeLinecap="round" />
    <path d="M-6.6 4.4C-6.4 8.6 -4.2 11.8 -1.4 13" fill="none" stroke={tone("ruby", 1)} strokeWidth="1.1" strokeLinecap="round" opacity=".55" />
  </>
);

/** Two rose leaves on a short stalk, the middle leaf's vein in a lighter green. */
const RoseLeaves = ({ flip = false }) => (
  <g transform={flip ? "scale(-1 1)" : undefined}>
    <path d="M0 0C4 -2 7 -3 9 -4" fill="none" stroke={tone("leaf", 4)} strokeWidth="1.2" />
    <path d="M7 -3C8 -9 14 -12 21 -10.6C20 -4.6 14 -.6 7 -3Z" fill={mat("leaf", "d")} stroke={tone("leaf", 5)} strokeWidth=".4" />
    <path d="M8 -3.4C12 -6 16 -8.4 20 -10" fill="none" stroke={tone("leaf", 1)} strokeWidth=".7" opacity=".8" />
    <path d="M4 -1.8C4 3 8 6 13 5.4C13 1 9 -2 4 -1.8Z" fill={tone("leaf", 4)} />
    <path d="M5 -1C8 1 10 3 12.4 5" fill="none" stroke={tone("leaf", 2)} strokeWidth=".5" opacity=".7" />
  </g>
);

const FallenPetal = ({ x, y, r = 0, s = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
    <path d="M-6 .6C-4 -3 3 -3.4 6.4 -.6C4 2.4 -3 3.2 -6 .6Z" fill={tone("ruby", 4)} />
    <path d="M-6 .6C-4 -3 3 -3.4 6.4 -.6C2 -1.4 -2.4 -1 -6 .6Z" fill={tone("ruby", 2)} />
  </g>
);

const DOME = "M23.6 102L23.6 44C23.6 24.6 34 13.4 48 13.4C62 13.4 72.4 24.6 72.4 44L72.4 102C66 106.8 30 106.8 23.6 102Z";

const RoseStand = () => (
  <>
    <Layer>
      <Contact x={48} w={29} />
      {/* the turned wooden foot */}
      <path d="M19 104.4C19 108 18.4 109 20.4 110.6C28 114.6 68 114.6 75.6 110.6C77.6 109 77 108 77 104.4Z" fill={mat("wood", "h")} />
      <path d="M19.4 108.2C28 112.4 68 112.4 76.6 108.2" fill="none" stroke={tone("wood", 5)} strokeWidth=".8" opacity=".6" />
      <path d="M20.4 110.4C28 114.4 68 114.4 75.6 110.4C68 112.6 28 112.6 20.4 110.4Z" fill={tone("wood", 5)} opacity=".6" />
      <ellipse cx="48" cy="103.6" rx="29" ry="6.4" fill={mat("wood", "d")} />
      <path d="M19.6 103C23 98.6 35 97.4 48 97.4C61 97.4 73 98.6 76.4 103" fill="none" stroke={tone("wood", 1)} strokeWidth="1.1" opacity=".9" />
      <ellipse cx="48" cy="103.2" rx="23.4" ry="4.9" fill={tone("wood", 4)} opacity=".5" />
      <path d={DOME} fill="var(--it-glass-body)" />
      <ellipse cx="50" cy="103.6" rx="11" ry="2.4" fill={fx("contact")} />
      <FallenPetal x={35} y={103} r={-8} />
      <FallenPetal x={61.6} y={104.6} r={14} s={0.86} />
    </Layer>
    <Layer c="it-nod it-nod--small">
      <path d="M49.6 103.4C48.4 88 50.4 72 48 52" fill="none" stroke={tone("leaf", 5)} strokeWidth="3" strokeLinecap="round" />
      <path d="M49 103.4C47.8 88 49.8 72 47.4 52" fill="none" stroke={tone("leaf", 3)} strokeWidth="1.7" strokeLinecap="round" />
      <path d="M49.6 92L52.8 90L50.2 89.4ZM48.4 66L45 64L48.2 63Z" fill={tone("leaf", 4)} />
      <g transform="translate(49.6 80)">
        <RoseLeaves />
      </g>
      <g transform="translate(48.6 74) scale(.86)">
        <RoseLeaves flip />
      </g>
      <g transform="translate(47.6 39.4) rotate(-5) scale(1.12)">
        <RoseHead />
        <ellipse cx="-3.6" cy="7.6" rx="1.7" ry="2.1" fill="var(--it-shine)" opacity=".5" />
        <ellipse cx="-4.1" cy="6.9" rx=".7" ry=".8" fill="var(--it-shine)" />
        <path d="M-5 8.6C-4.4 9.9 -2.8 9.9 -2.2 8.6" fill="none" stroke={tone("ruby", 5)} strokeWidth=".5" />
      </g>
    </Layer>
    <Layer c="it-petalfall it-petalfall--dome">
      <FallenPetal x={58} y={50} r={24} s={0.9} />
    </Layer>
    <Layer>
      <path d={DOME} fill={fx("glass")} />
      <path d={DOME} fill="none" stroke="var(--it-glass-edge)" strokeWidth="1" />
      <path d="M29.6 92L29.6 46C29.6 34 34 25.6 41.6 21.4" fill="none" stroke="var(--it-shine)" strokeWidth="3" strokeLinecap="round" opacity=".82" />
      <path d="M67.4 52L67.4 90" stroke="var(--it-shine)" strokeWidth="1.3" strokeLinecap="round" opacity=".6" />
      <path d="M58 19.6C62.4 22.4 65.4 27 66.6 32.6" fill="none" stroke="var(--it-shine)" strokeWidth="1.6" strokeLinecap="round" opacity=".75" />
      <path d="M23.6 101C30 106 66 106 72.4 101" fill="none" stroke="var(--it-shine)" strokeWidth="1.5" opacity=".7" />
      <path d="M45.4 13.4L46.2 10.4H49.8L50.6 13.4Z" fill={tone("gold", 4)} />
      <circle cx="48" cy="7.6" r="3.8" fill={mat("gold", "s")} />
    </Layer>
  </>
);

// ---------- the tulips ----------

/** A tulip, its foot at 0, 11. `ramp`: its colour. */
export const TulipHead = ({ ramp = "petal" }) => (
  <>
    <path d="M-5.4 -9C-3.6 -13 3.6 -13 5.4 -9L5 2L-5 2Z" fill={tone(ramp, 4)} />
    <path d="M-9.8 -9.6C-13 0 -9.4 10.4 0 11C1.6 4 -1.4 -4.6 -9.8 -9.6Z" fill={mat(ramp, "d")} stroke={tone(ramp, 5)} strokeWidth=".4" strokeOpacity=".6" />
    <path d="M9.8 -9.6C13 0 9.4 10.4 0 11C-1.6 4 1.4 -4.6 9.8 -9.6Z" fill={tone(ramp, 4)} stroke={tone(ramp, 5)} strokeWidth=".4" strokeOpacity=".6" />
    <path d="M9.8 -9.6C12 -3 11 4 6 8.4C8.4 2.4 8.2 -4 5 -6.6Z" fill={tone(ramp, 3)} opacity=".85" />
    <path d="M0 -8C-6.4 -2.4 -7.4 6 0 11C7.4 6 6.4 -2.4 0 -8Z" fill={mat(ramp, "h")} />
    <path d="M0 -6.6C-1 -1 -1 5 0 10M-2.6 -3C-3.8 1 -3.6 5 -2 8.4M2.6 -3C3.8 1 3.6 5 2 8.4" fill="none" stroke={tone(ramp, 5)} strokeWidth=".5" strokeOpacity=".45" strokeLinecap="round" />
    <path d="M-8.8 -5.6C-9.8 0 -8.6 5 -5.4 8" fill="none" stroke="var(--it-shine)" strokeWidth="1.2" strokeLinecap="round" opacity=".6" />
  </>
);

const Stem = ({ d }) => (
  <>
    <path d={d} fill="none" stroke={tone("leaf", 4)} strokeWidth="3" strokeLinecap="round" />
    <path d={d} fill="none" stroke={tone("leaf", 2)} strokeWidth="1" strokeLinecap="round" transform="translate(-.6 0)" />
  </>
);
const LongLeaf = ({ d, vein }) => (
  <>
    <path d={d} fill={mat("leaf", "d")} stroke={tone("leaf", 5)} strokeWidth=".4" />
    <path d={vein} fill="none" stroke={tone("leaf", 1)} strokeWidth=".7" strokeLinecap="round" opacity=".75" />
  </>
);

const JUG = "M34 75C33 82 28.6 88 28.6 97C28.6 106 34 112 48 112C62 112 67.4 106 67.4 97C67.4 88 63 82 62 75Z";

const TulipsStand = () => (
  <>
    <Layer>
      <Contact x={48} w={23} />
      <path d="M64 81C78 77.6 80 98 65.6 101" fill="none" stroke={tone("china", 5)} strokeWidth="4.8" strokeLinecap="round" />
      <path d="M64 80.4C77 77.4 79 97.4 65.6 100.2" fill="none" stroke={tone("china", 2)} strokeWidth="3.2" strokeLinecap="round" />
      <path d="M68 80.4C73.6 80.6 75 87 73.4 92" fill="none" stroke="var(--it-shine)" strokeWidth="1" strokeLinecap="round" />
      <path d="M30.4 73.4C33 70.8 38 70.4 48 70.4C58 70.4 62 71.4 62.4 75C60 78 54 78.8 47 78.6C38 78.4 33 77.4 30.4 73.4Z" fill={tone("china", 4)} />
    </Layer>
    <Layer c="it-nod it-nod--back">
      <LongLeaf d="M42 78C34 70 24 62 12.6 61C18 68 26 76 38 82Z" vein="M40 79C32 72.6 24 67 15.4 62.6" />
      <Stem d="M44 80C42 66 37 54 31.4 44" />
      <g transform="translate(28.6 33) rotate(-20)">
        <TulipHead ramp="butter" />
      </g>
    </Layer>
    <Layer c="it-nod">
      <Stem d="M48 80C48.6 62 48.6 48 48.4 34" />
      <g transform="translate(48.4 22) rotate(2) scale(1.1)">
        <TulipHead ramp="petal" />
      </g>
      <LongLeaf d="M50 80C50 66 55 54 64 45.6C65.6 58 61 70 54 80Z" vein="M52 78C53.6 67 57.6 56.6 63 48.6" />
    </Layer>
    <Layer c="it-nod it-nod--late">
      <Stem d="M52 80C55 68 61 58 67 50" />
      <g transform="translate(70.6 39.4) rotate(21) scale(.96)">
        <TulipHead ramp="ruby" />
      </g>
    </Layer>
    <Layer>
      <path d="M34 75C33 82 28.6 88 28.6 97C28.6 106 34 112 48 112C62 112 67.4 106 67.4 97C67.4 88 63 82 62 75C58 78.6 38 78.6 34 75Z" fill={mat("china", "h")} />
      <path d={JUG} fill={fx("shade")} opacity=".5" />
      <path d="M30.4 73.4C33 77.6 39 78.8 48 78.8C56 78.8 61.4 78 62.4 75" fill="none" stroke={tone("petal", 4)} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M31.6 108.2C35 111.8 40 112.6 48 112.6C56 112.6 61 111.8 64.4 108.2" fill="none" stroke={tone("petal", 4)} strokeWidth="1.5" strokeLinecap="round" />
      <path d="M34 101C31.8 95.6 33.6 89.4 36.8 84" fill="none" stroke="var(--it-shine)" strokeWidth="2.8" strokeLinecap="round" opacity=".95" />
      {/* painted on it by hand: a heart between two sprigs */}
      <path d={heartPath(48.6, 95.4, 10)} fill={mat("ruby", "d")} />
      <path d="M41.6 95C39 94 37.4 95 36.8 97C39 97.8 41 97 41.6 95ZM55.6 95C58.2 94 59.8 95 60.4 97C58.2 97.8 56.2 97 55.6 95Z" fill={tone("leaf", 3)} />
      <path d="M62.8 104C64.4 100 64.6 95 63.4 90" fill="none" stroke="var(--it-shine)" strokeWidth="1" strokeLinecap="round" opacity=".6" />
    </Layer>
  </>
);

// ---------- by the frame: cut, and taped to the mount ----------

/** A strip of washi with torn ends, over a stem. */
const Washi = ({ y = 92, ramp = "butter", r = -7 }) => (
  <g transform={`rotate(${r} 48 ${y})`}>
    <path d={`M30 ${y - 5.4}L31.6 ${y - 3.4}L30 ${y - 1.6}L31.6 ${y + 0.6}L30 ${y + 2.6}L31.4 ${y + 5.4}L65.4 ${y + 5.4}L66.6 ${y + 3}L65 ${y + 1}L66.6 ${y - 1.2}L65 ${y - 3.2}L66.2 ${y - 5.4}Z`} fill={mat(ramp, "d")} opacity=".9" />
    <path d={`M35 ${y - 5.4}V${y + 5.4}M41 ${y - 5.4}V${y + 5.4}M47 ${y - 5.4}V${y + 5.4}M53 ${y - 5.4}V${y + 5.4}M59 ${y - 5.4}V${y + 5.4}`} stroke="var(--it-shine)" strokeWidth="1.6" opacity=".5" />
    <path d={`M31 ${y + 5.2}H65.6`} stroke={tone(ramp, 5)} strokeWidth=".5" opacity=".5" />
  </g>
);

const FlowerHang = () => (
  <>
    <Layer c="it-nod">
      <path d="M50 113C49 98 50.4 84 48.4 66" fill="none" stroke={tone("leaf", 5)} strokeWidth="3.2" strokeLinecap="round" />
      <path d="M49.4 113C48.4 98 49.8 84 47.8 66" fill="none" stroke={tone("leaf", 3)} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M49 82C40 80 35 74 33.6 68C40.6 69.4 46 73.4 49 82ZM49.6 78C56 76 61 71 62.4 65C56 66 51 70.6 49.6 78Z" fill={mat("leaf", "d")} />
      <g transform="translate(47 39) rotate(-6) scale(1.36)">
        <CosmosHead />
      </g>
    </Layer>
    <Layer>
      <Washi y={96} />
    </Layer>
  </>
);

const RoseHang = () => (
  <>
    <Layer c="it-nod">
      <path d="M50 115C48.6 98 50 80 48 60" fill="none" stroke={tone("leaf", 5)} strokeWidth="3.4" strokeLinecap="round" />
      <path d="M49.4 115C48 98 49.4 80 47.4 60" fill="none" stroke={tone("leaf", 3)} strokeWidth="1.9" strokeLinecap="round" />
      <g transform="translate(49.4 84) scale(1.1)">
        <RoseLeaves />
      </g>
      <g transform="translate(48.4 76)">
        <RoseLeaves flip />
      </g>
      <g transform="translate(47 36) rotate(-6) scale(1.62)">
        <RoseHead />
        <ellipse cx="-3.6" cy="7.6" rx="1.7" ry="2.1" fill="var(--it-shine)" opacity=".5" />
        <ellipse cx="-4.1" cy="6.9" rx=".7" ry=".8" fill="var(--it-shine)" />
      </g>
    </Layer>
    <Layer>
      <Washi y={100} ramp="petal" r={6} />
    </Layer>
  </>
);

const TulipsHang = () => (
  <>
    <Layer c="it-nod it-nod--back">
      <Stem d="M47 112C45 92 40 74 31 56" />
      <g transform="translate(27.6 44) rotate(-24) scale(1.16)">
        <TulipHead ramp="butter" />
      </g>
    </Layer>
    <Layer c="it-nod it-nod--late">
      <Stem d="M50 112C53 92 60 76 68 60" />
      <g transform="translate(71.6 48) rotate(24) scale(1.12)">
        <TulipHead ramp="ruby" />
      </g>
    </Layer>
    <Layer c="it-nod">
      <Stem d="M48.4 114C48.6 90 48.6 66 48.4 42" />
      <g transform="translate(48.4 28) scale(1.3)">
        <TulipHead ramp="petal" />
      </g>
      <LongLeaf d="M47 104C40 92 33 84 22 79C25 90 34 100 45 106Z" vein="M45.6 103C39 94 32 86.6 25 81.6" />
      <LongLeaf d="M50 104C52 92 58 82 69 75C69 88 62 98 52 106Z" vein="M51.6 103C55 93 60.6 84 67 78" />
    </Layer>
    <Layer>
      <path d="M41.4 93C45 95.6 52 95.6 55.4 93L55.8 98C52 100.6 45 100.6 41 98Z" fill={mat("lavender", "h")} />
      <TinyBow x={48.4} y={96.4} s={1.15} ramp="lavender" />
      {/* the pin that holds it to the mount goes through the knot */}
      <circle cx="48.4" cy="96.8" r="3" fill={mat("gold", "s")} stroke={tone("gold", 5)} strokeWidth=".4" />
    </Layer>
  </>
);

export const flower = { stand: FlowerStand, hang: FlowerHang, how: "tape", outline: `${BOTTLE}M44 8C32 8 21 18 21 31C21 44 32 53 44 53C56 53 67 44 67 31C67 18 56 8 44 8Z` };
export const rose = { stand: RoseStand, hang: RoseHang, how: "tape", outline: `${DOME}M19 104C19 110 20 114 48 114C76 114 77 110 77 104Z` };
export const tulips = { stand: TulipsStand, hang: TulipsHang, how: "tape", outline: `${JUG}M39 12C37 26 40 33 48 34C57 33 60 26 58 12ZM18 24C16 36 22 43 32 43C38 38 38 28 34 22ZM62 30C60 40 64 48 72 50C80 48 84 38 80 28Z` };
