// What can be stuck on a little note: loud, die-cut, with faces. Each is drawn round 0,0 in a square of 64 on the
// white paper it's cut from (`Cut`: its outline, thick and white, with a thin shade under it).

const R = (n) => Math.round(n * 10) / 10;
const range = (n) => Array.from({ length: n }, (_, i) => i);
const HEART = "M0 8.4C-7.6 3.4-9.6-1.4-7.7-4.6-5.7-7.7-1.6-6.9 0-3.7 1.6-6.9 5.7-7.7 7.7-4.6 9.6-1.4 7.6 3.4 0 8.4Z";
const INK = "#4a2233";
const line = (stroke = INK, strokeWidth = 1.7) => ({ fill: "none", stroke, strokeWidth, strokeLinecap: "round", strokeLinejoin: "round" });
/** The white paper round it: `d` is everything of the drawing that touches the edge. */
const Cut = ({ d, w = 6.5 }) => (
  <g strokeLinecap="round" strokeLinejoin="round" strokeWidth={w}>
    <path d={d} transform="translate(.8 2)" fill="#5a243033" stroke="#5a243033" />
    <path d={d} fill="#fff" stroke="#fff" />
  </g>
);
/** Two eyes, a mouth, two cheeks. */
const Face = ({ x = 0, y = 0, gap = 7, mouth = "smile", cheek = "#ff97a6", eyes = "open", k = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    {eyes === "happy" ? (
      <path d={`M${-gap - 2.5} 1q2.5-3.5 5 0M${gap - 2.5} 1q2.5-3.5 5 0`} {...line(INK, 1.8)} />
    ) : (
      <>
        <circle cx={-gap} r="2" fill={INK} />
        <circle cx={gap} r="2" fill={INK} />
        <circle cx={-gap + 0.7} cy="-.8" r=".7" fill="#fff" />
        <circle cx={gap + 0.7} cy="-.8" r=".7" fill="#fff" />
      </>
    )}
    <path d={{ smile: "M-2.5 3q2.5 2.6 5 0", cat: "M-3 3q1.5 2 3 0 1.5 2 3 0", oh: "M0 5.2a1.3 1.5 0 1 1 .01 0Z", grin: "M-3.5 2.5H3.5Q3 7.5 0 7.5T-3.5 2.5Z" }[mouth]} {...line(INK, 1.5)} fill={mouth === "grin" ? "#c22b48" : mouth === "oh" ? INK : "none"} />
    <path d={`M${-gap - 5} 4h2.5M${gap + 2.5} 4h2.5`} stroke={cheek} strokeWidth="3.2" strokeLinecap="round" />
  </g>
);
const Words = ({ children, y = 0, size = 15, fill = "#fff", stroke = INK, turn = 0, weight = 4 }) => (
  <text y={y} textAnchor="middle" className="shout-words" fontSize={size} fill={fill} stroke={stroke} strokeWidth={weight} strokeLinejoin="round" paintOrder="stroke" transform={turn ? `rotate(${turn})` : undefined}>
    {children}
  </text>
);

const LOAF = "M-24 6C-26-8-22-13-20-23L-10-15H4L14-23C16-14 17-11 17-6 25-4 28 4 27 12 26 20 20 22 0 22S-22 20-24 6Z";
const DUCK = "M-17-9C-17-20-9-25-1-24 8-23 12-16 11-8 17-3 25-4 27-11 30 2 27 19 9 22-9 24-21 17-20 6-20 1-17-2-15-4L-26-4C-28-9-22-11-17-9Z";
const FROG = "M-22-8C-25-18-15-26-7-19Q0-21 7-19C15-26 25-18 22-8 28 0 26 12 20 17 10 23-10 23-20 17-26 12-28 0-22-8Z";
const BUNNY = "M-13-6C-20-18-19-30-12-30-6-30-3-20-3-10H3C3-20 6-30 12-30 19-30 20-18 13-6 22 1 22 13 14 19 6 24-6 24-14 19-22 13-22 1-13-6Z";
const GHOST = "M-18 20V-6C-18-20-9-27 0-27S18-20 18-6C22-7 26-11 27-6 28 0 22 4 18 5V20C14 26 10 18 6 21 2 25-2 25-6 21-10 18-14 26-18 20Z";
const BEAR = "M-21-13A8 8 0 1 1-9-22Q0-25 9-22A8 8 0 1 1 21-13C27 0 23 14 13 19Q0 24-13 19C-23 14-27 0-21-13Z";
const SNAIL = "M-28 18C-30 12-24 11-20 11-15 11-16-4-23-8L-26-18-20-12-17-19-15-9C-9-7-9 0-9 4-10-14 4-22 15-17 28-11 29 8 19 15 24 15 28 17 29 20Z";
const CUP = "M-15-12H15L11 23a4 4 0 0 1-4 3H-7a4 4 0 0 1-4-3ZM-18-18a3 3 0 0 1 3-3H15a3 3 0 0 1 3 3v3a3 3 0 0 1-3 3H-15a3 3 0 0 1-3-3Z";
const BERRY = "M0 25C-12 20-23 5-20-7-17-16-6-15 0-13 6-15 17-16 20-7 23 5 12 20 0 25Z";
const LEAVES = "M0-14C-5-10-10-8-16-10-12-14-9-16-5-16-8-20-8-23-6-26-2-24 0-21 1-17 3-21 7-23 11-23 11-19 8-16 5-15 9-14 13-12 15-9 9-7 4-10 0-14Z";
const EGG = "M-26 4C-30-8-18-12-14-18-8-26 6-26 12-19 17-13 28-12 27 1 26 10 18 9 14 16 8 25-6 22-12 17-17 13-24 13-26 4Z";
const ONIGIRI = "M-6-22Q0-27 6-22L25 11Q28 21 18 22H-18Q-28 21-25 11Z";
const SLICE = "M-24-15Q0-28 24-15L3 26Q0 29-3 26Z";
const POP = "M-14 10V-13a14 14 0 0 1 28 0V10a5 5 0 0 1-5 5H-9a5 5 0 0 1-5-5ZM-3.5 14h7V26a3.5 3.5 0 0 1-7 0Z";
const CHERRY = "M-21 11a11 11 0 1 0 22 0 11 11 0 1 0-22 0ZM2 15a10 10 0 1 0 20 0 10 10 0 1 0-20 0ZM-9 1C-7-10 0-19 9-24 13-14 13-4 12 6L9 6C10-4 9-11 7-17 1-13-4-6-6 2Z";
const TALK = "M-20-22H20a9 9 0 0 1 9 9V3a9 9 0 0 1-9 9H-4C-7 19-14 23-21 23-17 19-16 15-17 12H-20a9 9 0 0 1-9-9V-13a9 9 0 0 1 9-9Z";
const BURST = `M${range(24).map((i) => { const a = (i / 24) * Math.PI * 2; const r = i % 2 ? 20 : 29; return `${R(Math.sin(a) * r)} ${R(-Math.cos(a) * r * 0.86)}`; }).join("L")}Z`;
const ROUND = "M27 0A27 27 0 1 1-27 0 27 27 0 1 1 27 0Z";
const STAMP = "M-28-13H28a3 3 0 0 1 3 3V10a3 3 0 0 1-3 3H-28a3 3 0 0 1-3-3V-10a3 3 0 0 1 3-3Z";
const ROSETTE = `M${range(28).map((i) => { const a = (i / 28) * Math.PI * 2; const r = i % 2 ? 16.5 : 19.5; return `${R(Math.sin(a) * r)} ${R(-8 - Math.cos(a) * r)}`; }).join("L")}Z`;
const TAILS = "M-12 4-18 28-9 24-4 30 0 8 4 30 9 24 18 28 12 4Z";
const FLOWER = range(6).map((i) => { const a = (i / 6) * Math.PI * 2; const [x, y] = [R(Math.cos(a) * 15), R(Math.sin(a) * 15)]; return `M${x + 11} ${y}a11 11 0 1 1-22 0 11 11 0 1 1 22 0Z`; }).join("");
const RAINBOW = "M-29 14V8a29 29 0 0 1 58 0v6a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4V8a12 12 0 0 0-24 0v6a4 4 0 0 1-4 4h-9a4 4 0 0 1-4-4Z";
const SPARK = "M0-16C1.8-5 5-1.8 16 0 5 1.8 1.8 5 0 16-1.8 5-5 1.8-16 0-5-1.8-1.8-5 0-16Z";
const SPARKS = [[-7, 4, 1.3], [16, -13, 0.72], [17, 17, 0.56]];
const BIG_HEART = "M0 25C-20 12-31-1-26-14-21-25-6-24 0-11 6-24 21-25 26-14 31-1 20 12 0 25Z";
const BOLT = "M5-28-19 4H-3L-9 28 19-7H3L11-28Z";

/** Paper tape with torn ends. */
const Washi = ({ ground, children, turn }) => (
  <g transform={`rotate(${turn})`}>
    <path d="M-31-9l2.5 3-2.5 3 2.5 3-2.5 3 2.5 3-2.5 3H31l-2.5-3 2.5-3-2.5-3 2.5-3-2.5-3 2.5-3Z" fill={ground} opacity=".95" />
    {children}
  </g>
);

export const NOTE_ART = {
  // ---------- pals ----------
  "cat-loaf": () => (
    <g>
      <Cut d={LOAF} />
      <path d={LOAF} fill="#ffb45e" />
      <path d="M-24 6C-22 20-14 22 0 22S26 20 27 12C22 18 10 19 0 18-14 18-20 14-24 6Z" fill="#f29a3c" />
      <path d="M-8-15v7M-3-15v9M2-15v7M20 0l5-2M21 6h6" {...line("#d97a1c", 3)} />
      <path d="M-18-18-13-13.5-19.5-12ZM12-18 7.5-14 14-12Z" fill="#ff97a6" />
      <path d={LOAF} {...line()} />
      <Face x={-3} y={0} gap={8} mouth="cat" eyes="happy" />
      <path d="M-24 1h-5M-24 5l-5 1.5M17 1h4M17 5l4 1.5" {...line(INK, 1.2)} />
    </g>
  ),
  duck: () => (
    <g>
      <Cut d={DUCK} />
      <path d={DUCK} fill="#ffd84f" />
      <path d="M-20 6C-20 17-9 24 9 22 27 19 30 2 27-11 27 8 14 16 2 16-10 16-17 12-20 6Z" fill="#f7bd2d" />
      <path d="M-15-9.5C-21-12-28-9-26-4-20-2-16-3-13-5Z" fill="#ff8f3f" />
      <path d="M-1 5C4 12 14 11 18 3" {...line("#d9901a", 1.9)} />
      <path d={DUCK} {...line()} />
      <circle cx="-7" cy="-13" r="2.1" fill={INK} />
      <circle cx="-6.3" cy="-13.8" r=".7" fill="#fff" />
      <path d="M-3-7.5h2.5" stroke="#ff97a6" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M-2-24q-1-4 3-5M1-24q1-3 4-3" {...line(INK, 1.5)} />
    </g>
  ),
  "frog-hi": () => (
    <g>
      <Cut d={`${FROG}M20 4C27 0 30-8 27-12L22-8 18-4Z`} />
      <path d="M19 6C27 2 31-7 28-11 26-14 23-10 22-8 19-11 16-9 18-5Z" fill="#8fcf5a" {...{ stroke: INK, strokeWidth: 1.7, strokeLinejoin: "round" }} />
      <path d={FROG} fill="#9bdc64" />
      <path d="M-14 20Q0 10 14 20 0 24-14 20Z" fill="#dff5b8" />
      <path d={FROG} {...line()} />
      {[-13, 13].map((x) => (
        <g key={x}>
          <circle cx={x} cy="-14" r="6" fill="#fff" stroke={INK} strokeWidth="1.5" />
          <circle cx={x + (x < 0 ? 1.5 : -1.5)} cy="-13.5" r="3" fill={INK} />
          <circle cx={x + (x < 0 ? 2.5 : -0.5)} cy="-15" r="1" fill="#fff" />
        </g>
      ))}
      <path d="M-9-1Q0 8 9-1" {...line(INK, 1.9)} />
      <path d="M-17 1h3M14 1h3" stroke="#ff97a6" strokeWidth="4" strokeLinecap="round" />
    </g>
  ),
  bunny: () => (
    <g>
      <Cut d={BUNNY} />
      <path d={BUNNY} fill="#fff4f1" />
      <path d="M-11-12C-15-19-15-26-12-26-9-26-7-19-7-12ZM11-12C15-19 15-26 12-26 9-26 7-19 7-12Z" fill="#ffb3c0" />
      <path d={BUNNY} {...line()} />
      <Face y={4} gap={8} mouth="cat" />
      <path d="M-4 20C-9 15-8 11-4 12Q0 13 0 16 0 13 4 12C8 11 9 15 4 20Q0 23-4 20Z" fill="#ef4f6c" {...{ stroke: INK, strokeWidth: 1.4 }} />
    </g>
  ),
  ghostie: () => (
    <g>
      <Cut d={GHOST} />
      <path d={GHOST} fill="#f6f1ff" />
      <path d="M18 5V20C14 26 10 18 6 21 12 10 13-4 10-22 15-19 18-14 18-6Z" fill="#ddd2f8" />
      <path d={GHOST} {...line()} />
      <ellipse cx="-6" cy="-8" rx="2.5" ry="3.8" fill={INK} />
      <ellipse cx="5" cy="-8" rx="2.5" ry="3.8" fill={INK} />
      <circle cx="-5.2" cy="-9.8" r="1" fill="#fff" />
      <circle cx="5.8" cy="-9.8" r="1" fill="#fff" />
      <path d="M-3-1h5Q1.5 5-.5 5T-3-1Z" fill="#c22b48" />
      <path d="M-13-2.5h3M9-2.5h3" stroke="#ff97a6" strokeWidth="3.6" strokeLinecap="round" />
      <Words y={15} size={8} fill={INK} stroke="none" weight={0}>boo</Words>
    </g>
  ),
  "bear-hug": () => (
    <g>
      <Cut d={BEAR} />
      <path d={BEAR} fill="#c98a5b" />
      <circle cx="-16" cy="-18" r="4" fill="#f0bd93" />
      <circle cx="16" cy="-18" r="4" fill="#f0bd93" />
      <path d={BEAR} {...line()} />
      <ellipse cy="-1" rx="8" ry="6" fill="#f6d6b8" />
      <path d="M-2.5-4h5L0-1Z" fill={INK} stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M0-1V1M-3 2q3 2.5 6 0" {...line(INK, 1.4)} />
      <circle cx="-10" cy="-8" r="2" fill={INK} />
      <circle cx="10" cy="-8" r="2" fill={INK} />
      <path d={HEART} transform="translate(0 15) scale(1.05)" fill="#ef4f6c" stroke={INK} strokeWidth="1.4" />
      <path d="M-20 11C-16 7-10 10-7 15M20 11C16 7 10 10 7 15" {...line(INK, 1.7)} />
      <path d="M-20 12C-16 8-10 11-7.5 15.5-10 20-16 18-20 12ZM20 12C16 8 10 11 7.5 15.5 10 20 16 18 20 12Z" fill="#b87747" />
    </g>
  ),
  snail: () => (
    <g>
      <Cut d={SNAIL} />
      <path d={SNAIL} fill="#ffe3a8" />
      <circle cx="10" r="17" fill="#ff8fa0" />
      <path d="M10 0a3 3 0 0 1 5 2 6.5 6.5 0 0 1-12 1 10 10 0 0 1 17-10 14 14 0 0 1 2 14" {...line("#c2304c", 2.4)} />
      <circle cx="10" r="17" {...line()} />
      <path d={SNAIL} {...line()} opacity="0" />
      <path d="M-9 4C-9 0-9-7-15-9L-17-19M-23-8-26-18M-15-9Q-20-10-23-8C-16-4-15 11-20 11-24 11-30 12-28 18L29 20C28 17 24 15 19 15" {...line()} />
      <circle cx="-17" cy="-19" r="2.2" fill={INK} />
      <circle cx="-26" cy="-18" r="2.2" fill={INK} />
      <path d="M-20-2.5q2 1.5 3.5 0" {...line(INK, 1.4)} />
      <path d="M-16 .5h.6" stroke="#ff97a6" strokeWidth="3.6" strokeLinecap="round" />
    </g>
  ),

  // ---------- snacks ----------
  boba: () => (
    <g>
      <Cut d={`${CUP}M2-21 6-31h5L8-21Z`} />
      <path d="M3-20 7-31h4.5L8-20Z" fill="#ff7d92" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M-15-12H15L11 23a4 4 0 0 1-4 3H-7a4 4 0 0 1-4-3Z" fill="#e8b98a" />
      <path d="M-14.5-8H14.5L13.8-2Q7 2 0-1T-13.8-2Z" fill="#fff1de" />
      {[[-6, 21], [1, 22], [7, 20], [-8, 15], [-1, 16], [6, 14], [2, 10]].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="2.7" fill="#4a2a24" />
      ))}
      <path d={CUP} {...line()} />
      <path d="M-18-18a3 3 0 0 1 3-3H15a3 3 0 0 1 3 3v3a3 3 0 0 1-3 3H-15a3 3 0 0 1-3-3Z" fill="#fff" stroke={INK} strokeWidth="1.7" />
      <Face y={4} gap={5.5} k={0.95} />
    </g>
  ),
  strawberry: () => (
    <g>
      <Cut d={`${BERRY}${LEAVES}`} />
      <path d={BERRY} fill="#ff5a6e" />
      <path d="M0 25C12 20 23 5 20-7 19-10 17-12 15-13 17 0 8 14-6 21-4 23-2 24 0 25Z" fill="#e13a55" />
      <path d="M-13-5v2M-6-8v2M7-8v2M14-4v2M-14 5v2M13 6v2M-7 15v2M6 16v2" stroke="#ffe08a" strokeWidth="2" strokeLinecap="round" />
      <path d={BERRY} {...line()} />
      <path d={LEAVES} fill="#7cc35a" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <Face y={3} gap={6} cheek="#ffb3bd" eyes="happy" />
    </g>
  ),
  egg: () => (
    <g>
      <Cut d={EGG} />
      <path d={EGG} fill="#fffdf6" />
      <path d="M-26 4C-22 8-16 8-11 12-4 19 8 18 13 11 17 6 24 7 27 1 26 10 18 9 14 16 8 25-6 22-12 17-17 13-24 13-26 4Z" fill="#ece3d3" />
      <path d={EGG} {...line()} />
      <circle cx="-1" cy="-2" r="12" fill="#ffc53d" stroke={INK} strokeWidth="1.6" />
      <path d="M-9-5A9 9 0 0 1-4-10.5" {...line("#fff0b3", 2.4)} />
      <Face x={-1} y={-2} gap={5} />
    </g>
  ),
  onigiri: () => (
    <g>
      <Cut d={ONIGIRI} />
      <path d={ONIGIRI} fill="#fffdf6" />
      <path d="M-25 11-21.5 5Q0 11 21.5 5L25 11Q28 21 18 22H-18Q-28 21-25 11Z" fill="#ece3d3" opacity=".6" />
      <path d="M-10 9H10V22H-10Z" fill="#2f4a3c" />
      <path d={ONIGIRI} {...line()} />
      <Face y={-4} gap={7} mouth="cat" />
      <path d="M-3-19q1.5 1.5 3 0M4-15q1.5 1 2.5 0M-9-12q1.5 1 2.5 0" {...line("#cdbfa8", 1.4)} />
    </g>
  ),
  pizza: () => (
    <g>
      <Cut d={SLICE} />
      <path d={SLICE} fill="#ffd261" />
      <path d="M-24-15Q0-28 24-15L21-8Q0-19-21-8Z" fill="#dc8f45" />
      <path d="M-15-2v6M12-1v4" {...line("#ffd261", 4.6)} />
      <circle cx="-9" cy="-4" r="4.3" fill="#e2453f" stroke="#a82833" strokeWidth="1.2" />
      <circle cx="10" cy="-5" r="4" fill="#e2453f" stroke="#a82833" strokeWidth="1.2" />
      <path d="M-24-15Q0-28 24-15L3 26Q0 29-3 26Z" {...line()} />
      <path d="M-21-8Q0-19 21-8" {...line(INK, 1.5)} />
      <Face y={5} gap={4.8} k={0.95} mouth="grin" cheek="#ff9a6a" />
    </g>
  ),
  "ice-pop": () => (
    <g transform="rotate(9)">
      <Cut d={POP} />
      <path d="M-3.5 14h7V26a3.5 3.5 0 0 1-7 0Z" fill="#f0cf9c" stroke={INK} strokeWidth="1.7" />
      <path d="M-14 10V-13a14 14 0 0 1 28 0V10a5 5 0 0 1-5 5H-9a5 5 0 0 1-5-5Z" fill="#7fd6ea" />
      <path d="M-14-6V-13a14 14 0 0 1 28 0V-6Q9-1 5-6T-4-6-14-6Z" fill="#ff8fb0" />
      <path d="M-9-10V-13A9 9 0 0 1-3-21" {...line("#ffd3e0", 2.6)} />
      <path d="M-14 10V-13a14 14 0 0 1 28 0V10a5 5 0 0 1-5 5H-9a5 5 0 0 1-5-5Z" {...line()} />
      <Face y={3} gap={5.5} eyes="happy" />
    </g>
  ),
  cherries: () => (
    <g>
      <Cut d={`${CHERRY}M9-24C16-31 26-28 28-20 20-17 13-18 9-24Z`} />
      <path d="M-9 2C-6-9 0-18 9-23.5 12-14 12-4 11.5 6" {...line("#5f9a47", 2.6)} />
      <path d="M9-24C16-31 26-28 28-20 20-17 13-18 9-24Z" fill="#7cc35a" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="-10" cy="11" r="11" fill="#ef3f58" stroke={INK} strokeWidth="1.7" />
      <circle cx="12" cy="15" r="10" fill="#e0304c" stroke={INK} strokeWidth="1.7" />
      <path d="M-17 7a8 8 0 0 1 3.5-3.5M6.5 11a7 7 0 0 1 3-3" {...line("#ffc0c8", 2.2)} />
      <Face x={-10} y={12} gap={4} k={0.9} cheek="#ff9aa8" />
      <Face x={12} y={16} gap={3.6} k={0.88} mouth="oh" cheek="#ff9aa8" />
    </g>
  ),

  // ---------- shouts ----------
  hehe: () => (
    <g>
      <Cut d={TALK} />
      <path d={TALK} fill="#7cc8ff" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M-24-12q0-5 5-5.5" {...line("#d9f0ff", 2.5)} />
      <Words y={1} size={18}>hehe</Words>
    </g>
  ),
  wow: () => (
    <g transform="rotate(-6)">
      <Cut d={BURST} />
      <path d={BURST} fill="#ffd23f" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
      <Words y={6.5} size={19} fill="#ff4f6d">wow</Words>
    </g>
  ),
  xoxo: () => (
    <g transform="rotate(7)">
      <Cut d={ROUND} />
      <path d={ROUND} fill="#ff6f87" stroke={INK} strokeWidth="1.7" />
      <circle r="22.5" fill="none" stroke="#ffd0d8" strokeWidth="1.5" strokeDasharray="2.5 3" strokeLinecap="round" />
      <Words y={0} size={15.5}>xoxo</Words>
      <path d={HEART} transform="translate(0 11.5) scale(.72)" fill="#fff" stroke={INK} strokeWidth="1.7" />
      <path d="M-8-13.5q2-2.5 4 0M4-13.5q2-2.5 4 0" {...line(INK, 1.6)} />
    </g>
  ),
  "miss-u": () => (
    <g transform="rotate(-5)">
      <Cut d={BIG_HEART} />
      <path d={BIG_HEART} fill="#b79af0" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M-20-11q2-6 7.5-6" {...line("#e6dbff", 2.8)} />
      <Words y={-1} size={13.5}>miss</Words>
      <Words y={12} size={13.5}>u</Words>
    </g>
  ),
  "ok-cutie": () => (
    <g transform="rotate(-9)">
      <Cut d={STAMP} />
      <path d={STAMP} fill="#fffdf6" stroke="#2f9e7e" strokeWidth="2.6" />
      <rect x="-27" y="-9" width="54" height="18" rx="1.5" fill="none" stroke="#2f9e7e" strokeWidth="1.1" />
      <Words y={5} size={13} fill="#2f9e7e" stroke="none" weight={0}>ok cutie</Words>
    </g>
  ),
  "first-prize": () => (
    <g>
      <Cut d={`${TAILS}${ROSETTE}`} />
      <path d={TAILS} fill="#3f8ede" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
      <path d={ROSETTE} fill="#63aef5" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
      <circle cy="-8" r="12.5" fill="#fff6d8" stroke={INK} strokeWidth="1.5" />
      <Words y={-5} size={10.5} fill="#e0384f" stroke="none" weight={0}>best</Words>
      <path d={HEART} transform="translate(0 -.5) scale(.34)" fill="#e0384f" />
    </g>
  ),

  // ---------- bits & tape ----------
  "tape-check": () => (
    <Washi ground="#ff8c9c" turn={-9}>
      <path d={range(11).map((i) => `M${-25 + i * 5}-9V9`).filter((_, i) => i % 2 === 0).join("")} stroke="#fff" strokeWidth="4.6" opacity=".42" />
      <path d="M-28-5.5H28M-28 3.5H28" stroke="#fff" strokeWidth="4.2" opacity=".42" />
    </Washi>
  ),
  "tape-dots": () => (
    <Washi ground="#6fcdb8" turn={8}>
      {range(10).map((i) => (
        <circle key={i} cx={-24 + i * 5.4} cy={i % 2 ? 4 : -4} r="2" fill="#fffbe6" />
      ))}
    </Washi>
  ),
  smiley: () => (
    <g>
      <Cut d={FLOWER} />
      <path d={FLOWER} fill="#ff8fb0" stroke={INK} strokeWidth="3.2" />
      <path d={FLOWER} fill="#ff8fb0" />
      <circle r="13" fill="#ffd84f" stroke={INK} strokeWidth="1.7" />
      <Face y={-2} gap={5} mouth="grin" cheek="#ff9a4f" />
    </g>
  ),
  rainbow: () => (
    <g transform="translate(0 4)">
      <Cut d={`${RAINBOW}M-31 16a7 7 0 0 1 14 0ZM17 16a7 7 0 0 1 14 0Z`} />
      <path d="M-26 14V8a26 26 0 0 1 52 0v6" {...line("#ff6f7f", 6.5)} strokeLinecap="butt" />
      <path d="M-20.5 14V8a20.5 20.5 0 0 1 41 0v6" {...line("#ffd04d", 6)} strokeLinecap="butt" />
      <path d="M-15 14V8a15 15 0 0 1 30 0v6" {...line("#6cc3f2", 6)} strokeLinecap="butt" />
      <path d="M-29.3 12V8a29.3 29.3 0 0 1 58.6 0v4M-12 12V8a12 12 0 0 1 24 0v4" {...line(INK, 1.6)} />
      {[-21, 21].map((x) => (
        <path key={x} transform={`translate(${x} 15)`} d="M-11 3C-14-3-7-6-5-4-3-9 5-8 5-3 10-5 13 0 10 3 6 5-7 5-11 3Z" fill="#fff" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      ))}
    </g>
  ),
  sparkles: () => (
    <g>
      {SPARKS.map(([x, y, k], i) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${k})`} strokeLinejoin="round">
          <path d={SPARK} transform={`translate(${0.8 / k} ${2 / k})`} fill="#5a243033" stroke="#5a243033" strokeWidth={6.5 / k} />
          <path d={SPARK} fill="#fff" stroke="#fff" strokeWidth={6.5 / k} />
          <path d={SPARK} fill={["#ffd23f", "#ff8fb0", "#7cc8ff"][i]} stroke={INK} strokeWidth={1.7 / k} />
        </g>
      ))}
    </g>
  ),
  "heart-eyes": () => (
    <g>
      <Cut d={BIG_HEART} />
      <path d={BIG_HEART} fill="#ff5a72" />
      <path d="M0 25C20 12 31-1 26-14 24-19 20-21 16-21 27-8 12 10-5 21Z" fill="#e63a57" />
      <path d={BIG_HEART} {...line()} />
      <path d="M-20-12q2-6 7-6" {...line("#ffc4cc", 2.8)} />
      <circle cx="-8" cy="-3" r="6" fill="#fff" stroke={INK} strokeWidth="1.4" />
      <circle cx="8" cy="-3" r="6" fill="#fff" stroke={INK} strokeWidth="1.4" />
      <circle cx="-6" cy="-4.5" r="2.8" fill={INK} />
      <circle cx="7" cy="-1" r="2.8" fill={INK} />
      <path d="M-4 7q4 5 8 0" {...line(INK, 1.8)} />
    </g>
  ),
  disco: ({ id }) => (
    <g>
      <Cut d="M22 5A22 22 0 1 1-22 5 22 22 0 1 1 22 5ZM-1.5-18V-30h3V-18Z" />
      <path d="M0-17V-30" {...line(INK, 1.7)} />
      <clipPath id={id}>
        <circle cy="5" r="22" />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <rect x="-22" y="-17" width="44" height="44" fill="#a9b8f2" />
        {range(6).map((y) => range(7).map((x) => ((x * 3 + y * 5) % 4 < 2 ? <rect key={`${x}${y}`} x={-22 + x * 6.4} y={-17 + y * 7.4} width="6.4" height="7.4" fill={["#ff9fc0", "#fff", "#8fe0ef", "#ffe07a", "#c9b2ff"][(x + y * 2) % 5]} /> : null)))}
        <path d={`${range(6).map((i) => `M-22 ${R(-17 + i * 7.4)}H22`).join("")}M0-17V27M-7-17Q-12 5-7 27M7-17Q12 5 7 27M-14-17Q-22 5-14 27M14-17Q22 5 14 27`} {...line(INK, 0.9)} opacity=".55" />
        <path d="M22-17V27H-6C12 26 20 8 13-13Z" fill="#6a5bb0" opacity=".28" />
      </g>
      <circle cy="5" r="22" {...line()} />
      <path d="M-24-18l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5Z" fill="#ffd23f" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
    </g>
  ),
  bolt: () => (
    <g>
      <Cut d={BOLT} />
      <path d={BOLT} fill="#ffd23f" />
      <path d="M-3 4-9 28 19-7H13L-1 11Z" fill="#ffa62e" />
      <path d={BOLT} {...line()} />
      <path d="M4-20-7-5" {...line("#fff6c4", 2.6)} />
    </g>
  ),
};
