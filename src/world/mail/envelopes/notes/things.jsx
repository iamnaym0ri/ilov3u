import { Cast, Deep, GOLD, HEART, Sheet, Tones, Wire, line, n2, range, seeded } from "./draw.jsx";

// Those that are a thing one knows: the ticket, the locket, …

// ---------- ticket: card with a red stub; the stub tears off along the holes ----------
const HOLES = 23;
/** The perforation from the left to the right (or back): small round bites, a real one's torn half. */
const holes = (dir, deep) => { const step = (188 - 12) / HOLES; return range(HOLES).map(() => `h${n2(dir * (step - 3.4) / 2)}a1.7 1.7 0 0 ${deep} ${dir * 3.4} 0h${n2(dir * (step - 3.4) / 2)}`).join(""); };
const CARD = `M12 62${holes(1, 0)}a6 6 0 0 0 6 6V138a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8V68a6 6 0 0 0 6-6Z`;
const STUB = `M14 32H186a8 8 0 0 1 8 8V56a6 6 0 0 0-6 6${holes(-1, 0)}a6 6 0 0 0-6-6V40a8 8 0 0 1 8-8Z`;
const Star = ({ x, y, s = 1, fill, turn = 0, ...rest }) => <path d="M0-9.4 2.9-3.3 9.4-2.7 4.5 1.7 6 8.2 0 4.8-6 8.2-4.5 1.7-9.4-2.7-2.9-3.3Z" transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`} fill={fill} strokeLinejoin="round" {...rest} />;
/** Fine engraved waves, as on every ticket worth keeping. */
const waves = (y0, y1, gap) => range(Math.floor((y1 - y0) / gap)).map((r) => `M20 ${n2(y0 + r * gap)}${range(16).map((i) => `q5 ${i % 2 ? 3.4 : -3.4} 10 0`).join("")}`).join("");
export const ticket = {
  act: "tear",
  hinge: [188, 61],
  Back: ({ id }) => (
    <Sheet id={id} d={CARD} fill="var(--na)" lit={0} dim={0} rim={0}><Deep id={id} d={CARD} y={60} to={90} deep={0.4} /></Sheet>
  ),
  // what the tear leaves behind: the soft white fibres of the card
  Lining: () => <path d={`M12 63.4${range(44).map((i) => `l2 ${[-2.6, 1.6, -1.8, 2.6, -2.2, 1.2, -3, 2.4][i % 8]}l2 ${[1.4, -2.2, 2.4, -1.4, 1.8, -2, 2.6, -1.8][i % 8]}`).join("")}V70H12Z`} fill="var(--n2)" stroke="var(--nl)" strokeWidth=".4" strokeLinejoin="round" />,
  Pocket: ({ id }) => (
    <Sheet id={id} d={CARD} fill="var(--ne-l)" at={[60, 58, 116, 156]} lit={0.55} dim={0.26} rimAt={[0, 62, 30, 140]}>
      <clipPath id={`${id}w`}><path d="M25 75H175a5 5 0 0 0 5 5V128a5 5 0 0 0-5 5H25a5 5 0 0 0-5-5V80a5 5 0 0 0 5-5Z" /></clipPath>
      <g clipPath={`url(#${id}w)`}><path d={waves(74, 138, 4.4)} {...line(0.55, "var(--ne-s)")} opacity=".34" /></g>
      <path d="M22 72H178a5 5 0 0 0 5 5V131a5 5 0 0 0-5 5H22a5 5 0 0 0-5-5V77a5 5 0 0 0 5-5Z" {...line(1.1, "var(--ne-s)")} opacity=".62" />
      <path d="M25 75H175a5 5 0 0 0 5 5V128a5 5 0 0 0-5 5H25a5 5 0 0 0-5-5V80a5 5 0 0 0 5-5Z" {...line(0.5, "var(--ne-s)")} opacity=".5" />
      <ellipse cx="100" cy="104.4" rx="37" ry="24" fill="var(--ne-m)" stroke="var(--ne-s)" strokeOpacity=".62" strokeWidth=".9" />
      <ellipse cx="100" cy="104.4" rx="34.4" ry="21.4" {...line(0.7, "var(--ne-s)")} strokeDasharray=".1 2.5" opacity=".7" />
      {[1, -1].map((side) => (
        <g key={side} transform={`translate(${100 - side * 9.6} ${side > 0 ? 102 : 105.4}) rotate(${side * -11})`}>
          <path d={HEART} transform="translate(.5 1.7) scale(1.86)" fill="var(--ne-s)" opacity=".34" />
          <path d={HEART} transform="scale(1.86)" fill="var(--nb)" stroke="var(--n2)" strokeWidth=".7" strokeLinejoin="round" />
          <path d="M-10-4.4C-10-8-7.4-9.8-4.6-9" {...line(1.5, "#fff")} opacity=".6" />
        </g>
      ))}
      <Star x={41} y={104.6} s={0.8} fill="var(--ne-s)" opacity=".62" turn={-6} />
      <Star x={159} y={104.6} s={0.8} fill="var(--ne-s)" opacity=".62" turn={6} />
    </Sheet>
  ),
  Flap: ({ id }) => (
    <>
      <Cast d={STUB} y={1.6} deep={0.18} />
      <Sheet id={id} d={STUB} fill="var(--nb)" at={[90, 28, 97, 66]} lit={0.24} dim={0.36} rim={0.5} light="#fff" dusk="#7c0f1e" ink="#a32a26" rimAt={[0, 30, 0, 60]}>
        <path d="M20 38.4H180M20 55.4H180" {...line(0.6, "#fff3d0")} opacity=".6" />
        <g fill="#fff3d0">
          {range(13).map((i) => Math.abs(i - 6) > 0.5 && <circle key={i} cx={28 + i * 12} cy="47" r="1.9" opacity={Math.abs(i - 6) % 2 ? 0.95 : 0.55} />)}
        </g>
        <Star x={100} y={47.4} s={1.02} fill="#ffcf5c" stroke="#fff3d0" strokeWidth=".8" />
      </Sheet>
    </>
  ),
  room: [21, 66, 158, 78],
  spots: { you: [100, 134, 120], stamp: [38, 100], stickers: [[162, 100], [160, 47]] },
};

// ---------- heart: a locket; its lid swings aside, the note lies in it ----------
const LOVE = "M100 54C92 39 78 31.4 63.6 31.4C42 31.4 32 48 32 65.6C32 93 62 116 95 143.6C98.4 146.4 101.6 146.4 105 143.6C138 116 168 93 168 65.6C168 48 158 31.4 136.4 31.4C122 31.4 108 39 100 54Z";
/** The same, a step further in. */
const inner = (s) => `translate(100 ${n2(84 + (1 - s) * 4)}) scale(${s}) translate(-100 -84)`;
/** The fine rays engraved under the enamel, from its middle outwards. */
const RAYS = range(80).map((i) => { const a = (i * Math.PI) / 40; return `M${n2(100 + Math.sin(a) * 9)} ${n2(80 - Math.cos(a) * 9)}L${n2(100 + Math.sin(a) * 92)} ${n2(80 - Math.cos(a) * 92)}`; }).join("");
const Rim = ({ id, d = LOVE }) => (
  <>
    <Tones id={`${id}g`} at={[50, 30, 130, 146]} stops={[[0, GOLD.light], [0.3, GOLD.mid], [0.52, GOLD.light], [0.72, GOLD.mid], [1, GOLD.deep]]} />
    <path d={d} fill={`url(#${id}g)`} stroke={GOLD.line} strokeWidth="1" strokeLinejoin="round" />
  </>
);
export const heart = {
  act: "locket",
  hinge: [32, 84],
  Back: ({ id }) => (
    <>
      <path d="M98 39C95 21 104 4 119 .6 134-2.6 140 9 128 15.4 115 22 105 25 102 39" {...line(1.7, "var(--mat-ruby)")} />
      <circle cx="100" cy="44" r="7.4" {...line(4, GOLD.line)} />
      <circle cx="100" cy="44" r="7.4" {...line(2.6, GOLD.mid)} />
      <path d="M94.4 40.4A7 7 0 0 1 99 37" {...line(1, GOLD.light)} />
      <Rim id={id} />
      <Tones id={`${id}i`} at={[70, 36, 120, 140]} stops={[[0, "#5f0a20"], [0.45, "#96182f"], [1, "#c23a50"]]} />
      <path d={LOVE} transform={inner(0.88)} fill={`url(#${id}i)`} stroke={GOLD.line} strokeWidth="1" />
      <path d={LOVE} transform={inner(0.94)} {...line(0.9, GOLD.light)} opacity=".85" />
    </>
  ),
  Lining: ({ id }) => (
    <g transform="translate(64 0) scale(-1 1)">
      <Rim id={id} />
      <path d={LOVE} transform={inner(0.94)} {...line(0.9, GOLD.light)} opacity=".85" />
      <g transform={inner(0.87)}>
        <Sheet id={`${id}s`} d={LOVE} fill="#a81f38" light="#f0667c" dusk="#4f0719" lit={0.5} dim={0.5} rim={0} edge={1} ink={GOLD.line}>
          <path d={LOVE} transform={inner(0.8)} {...line(2.2, "#ffd9c8")} opacity=".5" strokeDasharray=".1 6" />
        </Sheet>
      </g>
    </g>
  ),
  Pocket: () => (
    <g stroke={GOLD.line} strokeWidth=".8">
      <rect x="28.6" y="60" width="6.4" height="9" rx="2.4" fill={GOLD.mid} />
      <rect x="28.6" y="70" width="6.4" height="9" rx="2.4" fill={GOLD.mid} />
      <path d="M30.4 62.4V67M30.4 72.4V77" stroke={GOLD.light} strokeLinecap="round" />
    </g>
  ),
  Flap: ({ id }) => (
    <>
      <Rim id={id} />
      <path d={LOVE} transform={inner(0.945)} {...line(0.9, GOLD.light)} opacity=".9" />
      <path d={LOVE} transform={inner(0.9)} {...line(0.7, GOLD.deep)} opacity=".8" />
      <g transform={inner(0.86)}>
        <Tones id={`${id}e`} round={[70, 58, 108]} stops={[[0, "var(--n2)"], [0.24, "var(--n)"], [0.56, "var(--ne-m)"], [1, "var(--ne-l)"]]} />
        <clipPath id={`${id}c`}><path d={LOVE} /></clipPath>
        <path d={LOVE} fill={`url(#${id}e)`} />
        <g clipPath={`url(#${id}c)`}>
          <path d={RAYS} {...line(0.55, "var(--ne-s)")} opacity=".26" />
          <path d={RAYS} {...line(0.45, "var(--ne-h)")} opacity=".34" transform="rotate(2.2 100 80)" />
        </g>
        <path d={LOVE} {...line(1.1, GOLD.line)} />
        <path d={LOVE} transform={inner(0.82)} {...line(1.7, GOLD.deep)} />
        <path d={LOVE} transform={inner(0.82)} {...line(1, GOLD.light)} />
        <path d={HEART} transform="translate(100 80) scale(.98)" fill={GOLD.mid} stroke={GOLD.line} strokeWidth=".9" strokeLinejoin="round" />
        <path d="M-4.4-2.4C-4.4-4-3.4-4.8-2.2-4.6" transform="translate(100 80)" {...line(1, GOLD.light)} />
        <path d="M44.6 80C40 59 48 43.6 65 41.6M73 41.6h3.4" {...line(4.4, "#fff")} opacity=".8" />
        <path d="M157 76C152 91 138 104 122 117" {...line(2.6, "#fff")} opacity=".3" />
      </g>
    </>
  ),
  closerAt: [167, 68],
  Closer: ({ id }) => (
    <g transform="translate(168 68)">
      <Tones id={`${id}g`} round={[-1.4, -1.8, 7]} stops={[[0, GOLD.light], [0.5, GOLD.mid], [1, GOLD.deep]]} />
      <circle r="5.6" cy="1.2" fill="var(--ne-s)" opacity=".3" />
      <circle r="5.2" fill={`url(#${id}g)`} stroke={GOLD.line} strokeWidth=".9" />
      <path d="M0 2.6C-2.4 1-2.9-.4-2.3-1.4-1.7-2.3-.5-2.1 0-1.1.5-2.1 1.7-2.3 2.3-1.4 2.9-.4 2.4 1 0 2.6Z" fill="var(--mat-ruby)" />
    </g>
  ),
  room: [42, 42, 116, 98],
  base: [82, 118],
  spots: { you: [100, 97, 64], stamp: [100, 118], stickers: [[130, 64], [70, 64]] },
};

// ---------- bubble: somebody is typing; the three dots hop, then it opens ----------
const SAY = "M42 32H158C180 32 194 46 194 66V100C194 121 180 134 158 134H66C60 143 48 149 31 148 38.4 143.8 41.8 139 41 134 20 133.4 6 120 6 100V66C6 46 20 32 42 32Z";
const SAID = "M6 62C6 57 8 56 12 59 36 76 62 89 89 95 96.6 96.6 103.4 96.6 111 95 138 89 164 76 188 59 192 56 194 57 194 62V100C194 121 180 134 158 134H66C60 143 48 149 31 148 38.4 143.8 41.8 139 41 134 20 133.4 6 120 6 100Z";
const LID = "M42 32H158C176 32 188.6 41 192.6 54 193.6 57.4 192.4 59.8 189.4 61.8 164 80 138 92 112 98.4 104 100.2 96 100.2 88 98.4 62 92 36 80 10.6 61.8 7.6 59.8 6.4 57.4 7.4 54 11.4 41 24 32 42 32Z";
const Dot = ({ id, x }) => (
  <g transform={`translate(${x} 70)`}>
    <Tones id={id} round={[-2.4, -3, 11]} stops={[[0, "#fff"], [0.6, "#fff"], [1, "#c9e0fa"]]} />
    <circle cx=".7" cy="2.2" r="7" fill="var(--ne-s)" opacity=".3" />
    <circle r="6.8" fill={`url(#${id})`} stroke="var(--nl)" strokeWidth=".8" />
  </g>
);
export const bubble = {
  act: "talk",
  hinge: [100, 34],
  Back: ({ id }) => <Sheet id={id} d={SAY} fill="var(--ne-l)" lit={0} dim={0} rim={0}><Deep id={id} d={SAY} deep={0.5} /></Sheet>,
  Lining: ({ id }) => (
    <g transform="translate(0 68) scale(1 -1)">
      <Sheet id={id} d={LID} fill="var(--n2)" at={[90, 104, 104, 30]} lit={0.4} dim={0.3} rim={0}>
        <clipPath id={`${id}in`}><path d="M42 36H158C173 36 184 43 188 53.6 188.6 55.8 188 57.4 186 58.8 162 75.4 137 87.6 111 93.8 103.6 95.6 96.4 95.6 89 93.8 63 87.6 38 75.4 14 58.8 12 57.4 11.4 55.8 12 53.6 16 43 27 36 42 36Z" /></clipPath>
        <g clipPath={`url(#${id}in)`}>
          <rect y="30" width="200" height="72" fill="var(--ne-l)" />
          <g fill="#fff" opacity=".62">{range(6).flatMap((r) => range(12).map((c) => <path key={`${r} ${c}`} d="M-3.4-2.6H3.4a1.8 1.8 0 0 1 1.8 1.8V1a1.8 1.8 0 0 1-1.8 1.8H-1L-3.6 5V2.8a1.8 1.8 0 0 1-1.6-1.8V-.8A1.8 1.8 0 0 1-3.4-2.6Z" transform={`translate(${10 + c * 18 + (r % 2) * 9} ${38 + r * 12}) scale(.74 -.74)`} />))}</g>
        </g>
        <Tones id={`${id}f`} at={[0, 32, 0, 56]} stops={[[0, "var(--ne-s)", 0.4], [1, "var(--ne-s)", 0]]} />
        <path d={LID} fill={`url(#${id}f)`} />
      </Sheet>
    </g>
  ),
  Pocket: ({ id }) => (
    <Sheet id={id} d={SAID} at={[70, 60, 116, 146]} lit={0.5} dim={0.26} rimAt={[0, 60, 0, 130]}>
      <path d="M183 92C182.6 109 172 121 154 123" {...line(4.4, "var(--na)")} />
      <path d="M43 142.6C49 140.6 54 137.6 57.4 133" {...line(2.2, "var(--ne-h)")} opacity=".7" />
    </Sheet>
  ),
  Flap: ({ id }) => (
    <>
      <Cast d={LID} y={2.4} deep={0.2} />
      <Sheet id={id} d={LID} at={[78, 30, 106, 108]} lit={0.6} dim={0.2} />
      <path d="M16.6 55C18.6 47 26 41 37 39.4M45 38.8h6" {...line(4, "#fff")} opacity=".8" />
    </>
  ),
  closerAt: [100, 70],
  Closer: ({ id }) => <Dot id={id} x={100} />,
  more: {
    "dot-a": { z: 6, pivot: [77, 70], Part: ({ id }) => <Dot id={id} x={77} /> },
    "dot-c": { z: 6, pivot: [123, 70], Part: ({ id }) => <Dot id={id} x={123} /> },
  },
  room: [21, 42, 158, 86],
  spots: { you: [104, 118, 96], stamp: [34, 106], stickers: [[166, 102], [144, 50]] },
};

// ---------- cloud: two banks of it drift apart; behind them the sky, and the sun comes up ----------
const PUFF_L = "M32 143A22 22 0 0 1 12.6 106A23 23 0 0 1 26 64A29 29 0 0 1 72 37A25 25 0 0 1 112 51A21 21 0 0 1 118 88A20 20 0 0 1 106 124L98 143Z";
const PUFF_R = "M96 143A13.6 13.6 0 0 1 90 120.6A21 21 0 0 1 90.4 85A21 21 0 0 1 107 52A29 29 0 0 1 152 44A24 24 0 0 1 180 74A20 20 0 0 1 188 108A20.4 20.4 0 0 1 170 143Z";
const SKY = "M32 141A20 20 0 0 1 14 107A22 22 0 0 1 28 66A28 28 0 0 1 72 39A25 25 0 0 1 107 50A28 28 0 0 1 150 46A23 23 0 0 1 178 75A19 19 0 0 1 186 108A19 19 0 0 1 170 141Z";
const BANK = "M21 146A14.6 14.6 0 0 1 12 121A17 17 0 0 1 39 111A21 21 0 0 1 74 108A25 25 0 0 1 119 107A21 21 0 0 1 155 110A17 17 0 0 1 187 120A14.6 14.6 0 0 1 180 146C166 148.6 152 144 140 146S112 148.6 100 146 74 144 62 146 34 148.6 21 146Z";
export const cloud = {
  act: "drift",
  hinge: [6, 100],
  Back: ({ id }) => (
    <>
      <Tones id={`${id}y`} at={[60, 30, 110, 146]} stops={[[0, "var(--ne-l)"], [0.6, "var(--ne-m)"], [1, "#fde6c8"]]} />
      <g transform="translate(6 5) scale(.94)">
        <path d={SKY} fill={`url(#${id}y)`} stroke="var(--nl)" strokeWidth="1.25" strokeLinejoin="round" />
        <path d={SKY} fill="var(--ne-s)" opacity=".14" />
      </g>
    </>
  ),
  Lining: ({ id }) => (
    <>
      <Tones id={`${id}g`} round={[142, 48, 76]} stops={[[0, "#ffe9a0", 0.9], [0.5, "#ffe9a0", 0.36], [1, "#ffe9a0", 0]]} />
      <clipPath id={`${id}c`}><path d={SKY} transform="translate(6 5) scale(.94)" /></clipPath>
      <g clipPath={`url(#${id}c)`}><circle cx="142" cy="48" r="76" fill={`url(#${id}g)`} /></g>
    </>
  ),
  Pocket: ({ id }) => (
    <>
      <path d={BANK} transform="translate(0 -3)" fill="var(--ne-s)" opacity=".16" />
      <Sheet id={id} d={BANK} at={[80, 98, 96, 152]} lit={0.8} dim={0.34} rimAt={[0, 100, 0, 140]}>
        <path d="M0 150V139Q18 146 34 140T68 141 104 139 138 142 170 138 200 140V150Z" fill="var(--na)" />
      </Sheet>
    </>
  ),
  Flap: ({ id }) => (
    <Sheet id={id} d={PUFF_L} at={[48, 36, 84, 146]} lit={0.7} dim={0.24} rimAt={[10, 40, 60, 130]}>
      <path d="M28 86A17 17 0 0 1 52 72M62 60A18 18 0 0 1 86 54M52 112A18 18 0 0 1 80 102" {...line(1.1)} opacity=".5" />
      <path d="M31 90A15 15 0 0 1 53 77M64 65A16 16 0 0 1 86 58.6" {...line(4, "var(--na)")} opacity=".7" />
    </Sheet>
  ),
  more: {
    right: {
      z: 5.2, pivot: [194, 100],
      Part: ({ id }) => (
        <>
          <Cast d={PUFF_R} x={-1.6} y={0.8} deep={0.13} />
          <Sheet id={id} d={PUFF_R} at={[118, 40, 156, 148]} lit={0.7} dim={0.3} rimAt={[96, 40, 140, 130]}>
            <path d="M116 74A19 19 0 0 1 144 62M150 88A15 15 0 0 1 172 86M108 108A17 17 0 0 1 134 98" {...line(1.1)} opacity=".5" />
            <path d="M118.6 79A17 17 0 0 1 144 67M152 92.6A14 14 0 0 1 171 90.4" {...line(4, "var(--na)")} opacity=".7" />
          </Sheet>
        </>
      ),
    },
    sun: {
      z: 0.5, pivot: [160, 40],
      Part: ({ id }) => (
        <g transform="translate(160 40)">
          <path d={range(12).map((i) => { const a = (i * Math.PI) / 6, r = i % 2 ? 30 : 33; return `M${n2(Math.sin(a) * 24.6)} ${n2(-Math.cos(a) * 24.6)}L${n2(Math.sin(a) * r)} ${n2(-Math.cos(a) * r)}`; }).join("")} {...line(3.2, "#f0a82e")} />
          <Tones id={`${id}s`} round={[-6, -7, 30]} stops={[[0, "#fff1a8"], [0.5, "#ffd35c"], [1, "#f0a02c"]]} />
          <circle r="19.6" fill={`url(#${id}s)`} stroke="#d98e1c" strokeWidth="1.2" />
          <path d="M-13-4A13.6 13.6 0 0 1-4-13" {...line(2.4, "#fff")} opacity=".75" />
        </g>
      ),
    },
  },
  room: [36, 48, 128, 90],
  spots: { you: [100, 102, 96], stamp: [40, 122], stickers: [[160, 122], [60, 68]] },
};

// ---------- torn & taped: wrapped in a hurry; two strips of tape peel off and roll up ----------
const rough = (from, to, y0, y1, k, bite = 1.9) => { const n = Math.round(Math.abs(to - from) / 6); return range(n).map((i) => `L${n2(from + ((to - from) * (i + 1)) / n)} ${n2(y0 + ((y1 - y0) * (i + 1)) / n + Math.sin(i * 2.1 + k) * bite + Math.sin(i * 5.3 + k) * bite * 0.7)}`).join(""); };
const WRAP = `M9 36${rough(9, 191, 35, 34, 2, 0.9)}C193.6 34 194.4 36 194 39L193 139C193 143 190 145.6 186 145.4${rough(186, 14, 145, 145, 4, 0.6)}C10 145.6 7.2 143 7 139L6 40C6 37.6 7 36 9 36Z`;
const RIP = `M9 36${rough(9, 191, 35, 34, 2, 0.9)}C193.6 34 194.4 36 194 39L193.6 70${rough(193.6, 6.4, 71, 88, 5)}L6 40C6 37.6 7 36 9 36Z`;
const RIPPED = `M6.4 68${rough(6.4, 193.6, 72, 58, 8, 1.4)}L193 139C193 143 190 145.6 186 145.4${rough(186, 14, 145, 145, 4, 0.6)}C10 145.6 7.2 143 7 139Z`;
const Creases = () => <><path d="M24 128 52 110 47 98M52 110 66 114M170 96 146 110 150 126M146 110 132 106M104 132 112 120" {...line(0.8, "var(--ne-s)")} opacity=".32" /><path d="M25 129.4 53 111.4M171 97.4 147 111.4 151 127" {...line(0.9, "var(--ne-h)")} opacity=".6" /></>;
/** Tape with slanting stripes, hanging down from (0, 0). */
const Striped = ({ id, w, h, tone, dark }) => {
  const teeth = (dir) => range(6).map(() => `l${n2((dir * w) / 12)} ${-1.9 * dir}l${n2((dir * w) / 12)} ${1.9 * dir}`).join(""), d = `M${-w / 2} 0${teeth(1)}V${h}${teeth(-1)}Z`;
  return (
    <>
      <path d={d} transform="translate(.8 1.6)" fill="var(--ne-s)" opacity=".24" />
      <clipPath id={`${id}t`}><path d={d} /></clipPath>
      <Tones id={`${id}s`} at={[-w / 2, 0, w / 2, 0]} stops={[[0, "#fff", 0.45], [0.35, "#fff", 0.05], [0.7, dark, 0], [1, dark, 0.26]]} />
      <path d={d} fill={tone} opacity=".94" />
      <g clipPath={`url(#${id}t)`}>
        <path d={range(10).map((i) => `M${-w} ${-12 + i * 8.4}L${w} ${2 + i * 8.4}`).join("")} {...line(2.7, "#fff")} opacity=".5" />
        <rect x={-w / 2} y="-3" width={w} height={h + 6} fill={`url(#${id}s)`} />
      </g>
      <path d={d} {...line(0.6, dark)} opacity=".6" />
    </>
  );
};
const Rolled = ({ id, w, tone, dark }) => {
  const d = `M${-w / 2 - 0.6}-5.6H${w / 2 + 0.6}a2 5.6 0 0 1 0 11.2H${-w / 2 - 0.6}a2 5.6 0 0 1 0-11.2Z`;
  return (
    <>
      <Tones id={`${id}c`} at={[0, -6, 0, 6]} stops={[[0, "#fff", 0.8], [0.35, "#fff", 0.2], [0.6, dark, 0.05], [1, dark, 0.5]]} />
      <path d={d} transform="translate(.6 3)" fill="var(--ne-s)" opacity=".26" />
      <path d={d} fill={tone} /><path d={d} fill={`url(#${id}c)`} stroke={dark} strokeWidth=".7" strokeOpacity=".8" />
      <path d={`M${w / 2 + 0.6}-5.6a2 5.6 0 0 0 0 11.2M${w / 2 + 0.8}-2.6a1 2.6 0 0 0 0 5.2`} {...line(0.6, dark)} opacity=".8" />
    </>
  );
};
export const torn = {
  act: "unstick",
  hinge: [100, 36],
  Back: ({ id }) => <Sheet id={id} d={WRAP} fill="var(--na)" lit={0} dim={0} rim={0}><Deep id={id} d={WRAP} y={36} to={92} /></Sheet>,
  Lining: ({ id }) => (
    <g transform="translate(0 72) scale(1 -1)">
      <Sheet id={id} d={RIP} fill="var(--n2)" at={[90, 96, 104, 34]} lit={0.3} dim={0.42} rim={0}>
        <path d="M30 60 62 48 90 58M62 48 70 38M130 64 150 46 178 56" {...line(0.8, "var(--ne-s)")} opacity=".3" />
      </Sheet>
    </g>
  ),
  Pocket: ({ id }) => (
    <Sheet id={id} d={RIPPED} at={[70, 60, 116, 158]} lit={0.42} dim={0.26} rimAt={[0, 60, 30, 140]}><Creases /></Sheet>
  ),
  Flap: ({ id }) => (
    <>
      <Cast d={RIP} y={2.6} deep={0.24} />
      <Sheet id={id} d={RIP} fill="var(--n2)" at={[80, 30, 104, 92]} lit={0.6} dim={0.1}>
        <path d={`M0 30H200V63${rough(200, 0, 65.4, 82, 9, 1.5)}Z`} fill="var(--n)" />
        <Tones id={`${id}s`} at={[70, 34, 100, 84]} stops={[[0, "var(--ne-h)", 0.4], [0.5, "var(--ne-s)", 0], [1, "var(--ne-s)", 0.2]]} />
        <path d={`M0 30H200V63${rough(200, 0, 65.4, 82, 9, 1.5)}Z`} fill={`url(#${id}s)`} />
        <path d="M30 44 56 56 84 50M118 42 130 54 168 50" {...line(0.8, "var(--ne-s)")} opacity=".3" />
        <path d="M31 45.4 57 57.4 85 51.4M119 43.6 131 55.4 169 51.4" {...line(0.9, "var(--ne-h)")} opacity=".55" />
      </Sheet>
    </>
  ),
  closerAt: [62, 58],
  Closer: ({ id }) => <g transform="translate(62 58)"><Striped id={id} w={25} h={50} tone="#8fcdbd" dark="#2f7d6b" /></g>,
  more: {
    curl: { z: 6.3, pivot: [62, 108], Part: ({ id }) => <g transform="translate(62 108)"><Rolled id={id} w={25} tone="#bfe5db" dark="#2f7d6b" /></g> },
    "tape-b": { z: 6, pivot: [142, 50], Part: ({ id }) => <g transform="translate(142 50)"><Striped id={id} w={22} h={42} tone="#ffd970" dark="#b57a14" /></g> },
    "curl-b": { z: 6.3, pivot: [142, 92], Part: ({ id }) => <g transform="translate(142 92)"><Rolled id={id} w={22} tone="#ffeab0" dark="#b57a14" /></g> },
  },
  spots: { you: [104, 130, 100], stamp: [30, 120], stickers: [[170, 118], [106, 60]] },
};

// ---------- notebook: a blue cover on a wire, a band round it; the cover turns over at the top ----------
const COVER = "M13 35H187a7 7 0 0 1 7 7V139a7 7 0 0 1-7 7H13a7 7 0 0 1-7-7V42a7 7 0 0 1 7-7Z";
const LEAF = "M15 37H185a5 5 0 0 1 5 5V135a5 5 0 0 1-5 5H15a5 5 0 0 1-5-5V42a5 5 0 0 1 5-5Z";
const RINGS = range(15).map((i) => 16 + i * 12);
const HOLED = RINGS.map((x) => `M${x - 2.4} 43.6h4.8v4.4h-4.8Z`).join("");
export const spiral = {
  act: "leaf",
  hinge: [100, 36],
  Back: ({ id }) => (
    <>
      <Sheet id={id} d={COVER} fill="var(--ne-l)" lit={0} dim={0.4} rim={0} />
      {[2.4, 1.2, 0].map((y) => <path key={y} d={LEAF} transform={`translate(0 ${y})`} fill="var(--n)" stroke="var(--nl)" strokeWidth=".7" />)}
      <path d={range(8).map((i) => `M11 ${62 + i * 10}H189`).join("")} {...line(0.7, "var(--na)")} />
      <path d="M30 40V139" {...line(0.8, "var(--nb)")} opacity=".8" />
      <Tones id={`${id}t`} at={[0, 36, 0, 62]} stops={[[0, "var(--ne-s)", 0.34], [1, "var(--ne-s)", 0]]} />
      <path d={LEAF} fill={`url(#${id}t)`} />
      <path d={HOLED} fill="var(--ne-s)" opacity=".6" />
    </>
  ),
  Lining: ({ id }) => (
    <g transform="translate(0 72) scale(1 -1)">
      <Sheet id={id} d={COVER} fill="var(--n2)" at={[90, 146, 104, 36]} lit={0.3} dim={0.36} rim={0}>
        <path d="M22 54H178V134H22Z" {...line(0.8, "var(--na)")} /><path d="M126 134V92H178" {...line(0.9)} opacity=".5" /><path d="M126 92H178V134H126Z" fill="var(--na)" opacity=".5" />
        <path d={HOLED} fill="var(--ne-s)" opacity=".55" />
      </Sheet>
    </g>
  ),
  Pocket: ({ id }) => <><Tones id={`${id}p`} at={[0, 139, 0, 146]} stops={[[0, "var(--n)"], [1, "var(--na)"]]} /><path d="M10 137.6C10 139 12 140 15 140H185C188 140 190 139 190 137.6V139.4a5 5 0 0 1-5 3.2H15a5 5 0 0 1-5-3.2Z" fill={`url(#${id}p)`} stroke="var(--nl)" strokeWidth=".6" /></>,
  Flap: ({ id }) => (
    <>
      <Sheet id={id} d={COVER} fill="var(--ne-l)" at={[66, 32, 118, 154]} lit={0.42} dim={0.36} rimAt={[0, 34, 40, 140]} ink="var(--ne-m)">
        <path d="M0 30H200V54H0Z" fill="var(--ne-m)" opacity=".28" />
        <path d="M0 54H200" {...line(0.7, "var(--ne-m)")} opacity=".6" />
        <path d="M194 122 170 146H200V120ZM6 122 30 146H0V120Z" fill="var(--ne-m)" opacity=".42" />
        <path d={HOLED} fill="var(--ne-m)" />
      </Sheet>
      <path d="M60 71H128a5 5 0 0 1 5 5V113a5 5 0 0 1-5 5H60a5 5 0 0 1-5-5V76a5 5 0 0 1 5-5Z" transform="translate(.7 1.8)" fill="var(--ne-s)" opacity=".34" />
      <Sheet id={`${id}l`} d="M60 71H128a5 5 0 0 1 5 5V113a5 5 0 0 1-5 5H60a5 5 0 0 1-5-5V76a5 5 0 0 1 5-5Z" fill="#fffdf7" light="#fff" at={[80, 70, 104, 120]} lit={0.5} dim={0.16} edge={0.9} ink="var(--ne-m)">
        <path d="M59.6 75.6H128.4V113.4H59.6Z" {...line(0.7, "#ff8b98")} opacity=".8" />
        <path d="M70 106.6H118" {...line(0.7, "#93a3cc")} />
      </Sheet>
      <path d={HEART} transform="translate(94 91) scale(1.12)" fill="var(--mat-ruby)" />
    </>
  ),
  closerAt: [166, 90],
  Closer: ({ id }) => (
    <>
      <path d="M163 34.6H171V146.6H163Z" transform="translate(1.6 0)" fill="var(--ne-s)" opacity=".34" />
      <Tones id={`${id}b`} at={[162, 0, 171, 0]} stops={[[0, "#ffb0b8"], [0.4, "#f0697b"], [1, "#c23a50"]]} />
      <path d="M162 34.2C164 33.4 169 33.4 171 34.2V146.4C169 147.2 164 147.2 162 146.4Z" fill={`url(#${id}b)`} stroke="#9c2740" strokeWidth=".8" />
      <path d="M164.6 36V145M166.6 36V145M168.6 36V145" {...line(0.4, "#fff")} opacity=".4" />
    </>
  ),
  more: {
    rings: {
      z: 6.5, pivot: [100, 36],
      Part: () => RINGS.map((x) => (
        <g key={x} fill="none" strokeLinecap="round">
          <path d={`M${x - 1.4} 46C${x - 4.4} 38 ${x - 4} 26.6 ${x} 26.6S${x + 3.4} 34 ${x + 1.6} 38`} stroke="var(--ne-m)" strokeWidth="2.9" />
          <path d={`M${x - 1.4} 46C${x - 4.4} 38 ${x - 4} 26.6 ${x} 26.6S${x + 3.4} 34 ${x + 1.6} 38`} stroke="#c9d3ee" strokeWidth="1.8" />
          <path d={`M${x - 2.8} 38C${x - 3.4} 33 ${x - 2.4} 27.6 ${x - 0.2} 27.4`} stroke="#fff" strokeWidth=".8" />
        </g>
      )),
    },
  },
  room: [24, 50, 152, 86],
  spots: { you: [94, 104, 60], stamp: [32, 124], stickers: [[146, 128], [40, 66]] },
};

// ---------- toast: a slice with butter running down its front; the pat melts, the butter lifts ----------
const SLICE = "M52 28H148C171 28 185 42 183 60 182 70.6 174 75 172 83V133a13 13 0 0 1-13 13H41a13 13 0 0 1-13-13V83C26 75 18 70.6 17 60 15 42 29 28 52 28Z";
const CRUMB = "M55 36.6H145C163 36.6 175.6 46 174.4 59.6 173.6 68 165.6 73 163.6 81V130a7.6 7.6 0 0 1-7.6 7.6H44a7.6 7.6 0 0 1-7.6-7.6V81C34.4 73 26.4 68 25.6 59.6 24.4 46 37 36.6 55 36.6Z";
const CUT = "M17 60C15.8 48.8 20.7 39.2 30 33.5 41 50 66 60 100 60S159 50 170 33.5C179.3 39.2 184.2 48.8 183 60 182 70.6 174 75 172 83V133a13 13 0 0 1-13 13H41a13 13 0 0 1-13-13V83C26 75 18 70.6 17 60Z";
const BUTTER = "M50 29.6H150C168 29.6 179.6 40 179.6 54 179.6 62 175 66.6 169.4 66.4 163 66 163.6 58.6 158 58.6 152 58.6 154 70 152.6 80 151.4 88.6 141.6 88.6 140.6 80 139.6 72 139 66.6 133 66.6 126 66.6 128.6 76 120 80.6 111 85 100 82 94 74.6 90 69.6 84.6 69.6 82 75 79 82 82.6 93 80.6 99.6 78.4 106 69.6 105.6 68 98.6 66 90 69.6 74 61.6 70 54 66.4 53.6 76.6 47 78.6 39 81 36.4 73.6 32.6 67.4 29.6 62.6 20.4 64 20.4 53 20.4 40 32 29.6 50 29.6Z";
const PORES = (() => { const next = seeded(37); return range(46).map(() => [n2(34 + next() * 132), n2(44 + next() * 92), n2(0.7 + next() * 1.6), n2(next() * 180)]); })();
export const toast = {
  act: "melt",
  hinge: [100, 31],
  Back: ({ id }) => <Sheet id={id} d={SLICE} fill="var(--na)" lit={0} dim={0} rim={0}><Deep id={id} d={SLICE} y={28} to={70} deep={0.55} /></Sheet>,
  Lining: ({ id }) => (
    <g transform="translate(0 62) scale(1 -1)">
      <Sheet id={id} d={BUTTER} fill="var(--ne-m)" at={[90, 90, 104, 30]} lit={0.5} dim={0.3} rim={0} ink="var(--ne-l)" light="#fffbe0" dusk="#d98a14">
        <g fill="var(--na)" opacity=".5">{[[60, 44], [92, 52], [118, 42], [140, 56], [76, 60], [160, 46], [40, 54], [106, 66]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="2.2" ry="1.4" />)}</g>
      </Sheet>
    </g>
  ),
  Pocket: ({ id }) => (
    <Sheet id={id} d={CUT} fill="var(--na)" at={[60, 30, 120, 156]} lit={0.24} dim={0.5} rim={0.5}>
      <clipPath id={`${id}k`}><path d={CRUMB} /></clipPath>
      <Tones id={`${id}g`} round={[92, 86, 86]} stops={[[0, "var(--n)"], [0.6, "var(--n)"], [1, "var(--n2)"]]} />
      <path d={CRUMB} fill={`url(#${id}g)`} />
      <g clipPath={`url(#${id}k)`}>
        {PORES.map(([x, y, r, a], i) => <ellipse key={i} cx={x} cy={y} rx={r * 1.5} ry={r} transform={`rotate(${a} ${x} ${y})`} fill={i % 4 ? "var(--ne-s)" : "var(--ne-h)"} opacity={i % 4 ? 0.2 : 0.7} />)}
        <path d={CRUMB} {...line(5, "var(--ne-s)")} opacity=".16" />
      </g>
      <path d={CRUMB} {...line(0.8, "var(--ne-s)")} opacity=".5" />
    </Sheet>
  ),
  Flap: ({ id }) => (
    <>
      <Cast d={BUTTER} y={2.2} deep={0.26} />
      <Sheet id={id} d={BUTTER} fill="var(--ne-m)" at={[84, 26, 104, 104]} lit={0.7} dim={0.36} rim={0.9} ink="var(--ne-l)" light="#fffde8" dusk="#e08c10" />
      <path d="M29 51C29 42 37 37 50 36.4M57 36.2h5M73.6 97C72.6 91 73.6 84 72.6 78M145.6 78C145.4 73 145.8 69 146.6 66" {...line(3, "#fff")} opacity=".85" />
    </>
  ),
  closerAt: [108, 70],
  Closer: ({ id }) => (
    <g transform="translate(108 57) rotate(-7)">
      <Tones id={`${id}t`} at={[-14, -12, 14, 2]} stops={[[0, "#fffbd8"], [1, "#ffe98a"]]} />
      <Tones id={`${id}s`} at={[0, 0, 0, 14]} stops={[[0, "#ffd84c"], [1, "#f3b428"]]} />
      <path d="M-17 13C-12 18.6 14 19 21 11 24 7.6 20 5 14 6H-12C-18 6.6-20 10-17 13Z" fill="#e08c10" opacity=".34" />
      <path d="M-17-3 11-3 11 11.6C11 12.6 10.4 13 9.4 13H-15.4C-16.4 13-17 12.6-17 11.6Z" fill={`url(#${id}s)`} />
      <path d="M11-3 20-11V3.6L11 12.6Z" fill="#e59c1c" />
      <path d="M-17-3-7.4-11.4C-7-11.8-6.4-12-5.8-12H19C20-12 20.4-11.4 19.8-10.8L11-3Z" fill={`url(#${id}t)`} />
      <path d="M-17-3-7.4-11.4C-7-11.8-6.4-12-5.8-12H19C20-12 20.4-11.4 20-10.6V2.8C20 3.6 19.8 4 19.2 4.6L11.4 12.2C10.8 12.8 10.4 13 9.4 13H-15.4C-16.4 13-17 12.6-17 11.6ZM-17-3H11L20-11M11-3V12.6" {...line(1, "var(--ne-l)")} />
      <path d="M-13.6 1.4V7" {...line(2, "#fff")} opacity=".7" />
    </g>
  ),
  room: [38, 40, 124, 100],
  base: [30, 170],
  spots: { you: [112, 108, 84], stamp: [50, 120], stickers: [[150, 124], [100, 126]] },
};
