import { HINGE } from "../kit.jsx";
import { HEART, Inside, Leaf, Pouch, R, SIDES, Tiles, cut, lined, many, mouth, pen } from "./fine.jsx";

/** Slanted bars along a line of points, each `len` long and `w` deep to its inner side, every `step`: [even ones, odd ones]. */
function bars(points, { w, step, len, slant, from = 0 }) {
  const legs = points.slice(1).map(([x, y], i) => {
    const [a, b] = points[i];
    const long = Math.hypot(x - a, y - b);
    return { a, b, u: (x - a) / long, v: (y - b) / long, long };
  });
  const at = (s) => {
    let left = s;
    for (const leg of legs) {
      if (left <= leg.long || leg === legs.at(-1)) return [leg.a + leg.u * left, leg.b + leg.v * left, -leg.v, leg.u];
      left -= leg.long;
    }
  };
  const total = legs.reduce((sum, leg) => sum + leg.long, 0);
  const out = ["", ""];
  for (let s = from, i = 0; s < total; s += step, i += 1) {
    const [x1, y1, nx, ny] = at(s);
    const [x2, y2, mx, my] = at(s + len);
    const [x3, y3] = at(s + len + slant);
    const [x4, y4] = at(s + slant);
    out[i % 2] += `M${R(x1 - nx)} ${R(y1 - ny)}L${R(x2 - mx)} ${R(y2 - my)} ${R(x3 + mx * w)} ${R(y3 + my * w)} ${R(x4 + nx * w)} ${R(y4 + ny * w)}Z`;
  }
  return out;
}

// ---------- airmail: striped all round, a sky with paper planes inside ----------

const AIR = cut([8.8, 45.2], "L58 89.5C64.5 95.2 71.5 98 80 98H120C128.5 98 135.5 95.2 142 89.5L", [191.2, 45.2], 0.9);
const AIR_FLAP = bars([[191.6, 45], [142, 89.6], [136, 94], [128, 97.2], [120, 98], [80, 98], [72, 97.2], [64, 94], [58, 89.6], [8.4, 45]], { w: 6.6, step: 13.6, len: 8, slant: 5.4, from: -2 });
const SIDE = { w: 7, step: 13.6, len: 8, slant: 5.4 };
const AIR_BODY = [bars([[194, 41], [194, 141]], { ...SIDE, from: 0 }), bars([[186, 146], [15, 146]], { ...SIDE, from: -0.5 }), bars([[6, 139], [6, 38]], { ...SIDE, from: -3 })].reduce(([a, b], [c, d]) => [a + c, b + d]);
const PLANE = "M0-9C1.2-9 1.7-7 1.7-5V-2.5L9 2.5V4.6L1.7 2.4 1.2 6.4 3.4 8V9.4L0 8.4-3.4 9.4V8L-1.2 6.4-1.7 2.4-9 4.6V2.5L-1.7-2.5V-5C-1.7-7-1.2-9 0-9Z";
const Sky = ({ id }) => (
  <Tiles id={id} w={56} h={42} x={2} y={-12}>
    <path d="M3 34C14 34 20 27 27 17M33 42C44 40 50 33 55 24M33 0C44-2 50-9 55-18" {...pen("var(--pb)", 0.9, 0.55)} strokeDasharray="2.4 2.8" />
    <path d={PLANE} transform="translate(30 11.5) rotate(32) scale(.72)" fill="var(--pb)" />
    <g fill="var(--le-ink)">
      <path d="M37 30.5C36 27 40 24.6 42.6 26.6 44 22.6 50 23 50.4 27 53.6 26.6 54.4 30.5 52 31.4H38.6C37.6 31.4 37 31 37 30.5Z" />
      <path d="M4 13.4C3.4 10.6 6.6 9 8.6 10.6 9.8 7.6 14 8 14.4 11 16.8 10.8 17.2 13.6 15.4 14.2H5.2C4.6 14.2 4 14 4 13.4Z" />
    </g>
  </Tiles>
);
/** A postmark, half under the stamp: two rings, a heart where the day would be, and its waves. */
const Postmark = () => (
  <g transform="translate(55 115) rotate(-9)" {...pen("var(--pb)", 1.1, 0.62)}>
    <circle r="13" />
    <circle r="8.6" strokeWidth=".8" />
    <path d="M-10.8 0h.01M0-10.8h.01M7.6-7.6h.01M-7.6-7.6h.01M10.8 0h.01M7.6 7.6h.01M0 10.8h.01M-7.6 7.6h.01" strokeWidth="1.5" />
    <path d={HEART} transform="translate(0 0) scale(.5)" fill="var(--pb)" stroke="none" />
    <path d="M14.6 8.4q4.4-3 8.8 0t8.8 0 8.8 0M13.4 12.6q4.4-3 8.8 0t8.8 0 8.8 0M11 16.8q4.4-3 8.8 0t8.8 0 8.8 0" />
  </g>
);
export const airmail = {
  act: "flap",
  hinge: HINGE,
  seal: [100, 93],
  ...lined(AIR, Sky, { margin: 4 }),
  Pocket: ({ id }) => (
    <Pouch id={id} d={mouth(84, 30)} seam={null}>
      <path d={AIR_BODY[0]} fill="var(--pa)" />
      <path d={AIR_BODY[1]} fill="var(--pb)" />
      <Postmark />
    </Pouch>
  ),
  Flap: ({ id }) => (
    <Leaf id={id} {...AIR}>
      <path d={AIR_FLAP[0]} fill="var(--pa)" />
      <path d={AIR_FLAP[1]} fill="var(--pb)" />
    </Leaf>
  ),
  spots: { you: [100, 58, 84], stamp: [31, 117], stickers: [[160, 116], [82, 130], [128, 128]] },
};

// ---------- library: a book-cloth flap with its label, the slip and the card in the pocket, marbled paper inside ----------

const SHELF = { rim: "M14 32C9.5 32 6 35.2 6 39.6V66C6 68.6 7 70.4 8.8 72L31 92.6C33.4 94.8 36 96 39.4 96H160.6C164 96 166.6 94.8 169 92.6L191.2 72C193 70.4 194 68.6 194 66V39.6C194 35.2 190.5 32 186 32", hem: "M6 10V66C6 68.6 7 70.4 8.8 72L31 92.6C33.4 94.8 36 96 39.4 96H160.6C164 96 166.6 94.8 169 92.6L191.2 72C193 70.4 194 68.6 194 66V10" };
/** Marbled paper, drawn through with a comb. */
const Marbled = ({ id }) => (
  <Tiles id={id} w={15} h={40} x={2.5} y={-6}>
    <rect width="15" height="40" fill="var(--pi)" />
    {many(13, (i) => {
      const y = i * 4 - 4, ink = ["var(--pc)", "var(--le-ink)", "var(--pa)", "var(--le-ink)", "var(--pi)", "var(--pd)", "var(--pi)", "var(--le-ink)", "var(--pc)", "var(--pa)"][i % 10];
      return <path key={i} d={`M-1 ${y + 7}C3 ${y + 6} 5.4 ${y + 1} 6.6 ${y - 7}Q7.5 ${y - 10} 8.4 ${y - 7}C9.6 ${y + 1} 12 ${y + 6} 16 ${y + 7}`} {...pen(ink, i % 3 ? 1.9 : 2.7, 0.86)} />;
    })}
    <rect width="15" height="40" fill="var(--le-veil)" />
  </Tiles>
);
export const library = {
  act: "card",
  hinge: HINGE,
  seal: [100, 94],
  ...lined(SHELF, Marbled, { margin: 4.4 }),
  Pocket: ({ id }) => (
    <Pouch id={id} d="M6 45C6 40 8.6 39.4 12 42.6L44 74C49 79 54 81 61 81H139C146 81 151 79 156 74L188 42.6C191.4 39.4 194 40 194 45V138a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8Z" seam={SIDES}>
      <path d="M6 137H194M6 140.4H194" {...pen("var(--pa)", 1.1, 0.9)} />
      <g transform="translate(160 113) rotate(2.4)">
        <rect x="-19" y="-19" width="38" height="41" rx="1" transform="translate(.7 1.6)" fill="var(--le-sh)" opacity=".2" />
        <rect x="-19" y="-19" width="38" height="41" rx="1" fill="var(--p2)" stroke="var(--pl)" strokeWidth=".8" />
        <path d="M-16-14.4H16" {...pen("var(--pa)", 2.2)} />
        <path d="M-16-7.6H16M-16-1.2H16M-16 5.2H16M-16 11.6H16M-16 18H16M-5.4-11V19.4M5.4-11V19.4" {...pen("var(--pd)", 0.7)} />
        <g {...pen("var(--pa)", 1.7, 0.78)}>
          <path d="M-14.6-4.6l6.6.5M-3.4-4.4l6.4-.4M-14.4 2l6.4-.6M7.6-4.6l6.2.6" strokeDasharray="1.7 1.5" />
          <path d="M-3.6 1.9l6.6.4M-14.6 8.6l6.6.2" strokeDasharray="1.7 1.5" stroke="var(--pb)" />
        </g>
        <path d={HEART} transform="translate(10.6 1.8) scale(.3)" fill="var(--pa)" />
      </g>
    </Pouch>
  ),
  Flap: ({ id }) => (
    <Leaf id={id} {...SHELF} fill="var(--le-cloth)" shadow={1.5}>
      <Tiles id={`${id}w`} w={2.6} h={2.6}>
        <path d="M0 .65H1.3M1.3 1.95H2.6" stroke="#fff" strokeWidth=".6" opacity=".13" />
        <path d="M.65 1.3V2.6M1.95 0V1.3" stroke="#0c2620" strokeWidth=".6" opacity=".22" />
      </Tiles>
      <path d={SHELF.hem} {...pen("#0c2620", 5, 0.18)} />
      <path d={SHELF.hem} transform="translate(100 32) scale(.93 .9) translate(-100 -32)" {...pen("var(--pc)", 1.1)} />
      <g>
        <rect x="65" y="45" width="70" height="24" rx="1.4" transform="translate(.7 1.6)" fill="#0c2620" opacity=".32" />
        <rect x="65" y="45" width="70" height="24" rx="1.4" fill="var(--p2)" stroke="var(--pl)" strokeWidth=".7" />
        <rect x="67.4" y="47.4" width="65.2" height="19.2" rx=".8" {...pen("var(--pa)", 1)} />
        <rect x="69.2" y="49.2" width="61.6" height="15.6" rx=".6" {...pen("var(--pa)", 0.5)} />
      </g>
    </Leaf>
  ),
  more: {
    card: {
      z: 2, pivot: [70, 130],
      Part: () => (
        <g>
          <rect x="32" y="48" width="120" height="86" rx="2.4" transform="translate(.8 1.6)" fill="var(--le-sh)" opacity=".24" />
          <rect x="32" y="48" width="120" height="86" rx="2.4" fill="var(--p2)" stroke="var(--pl)" strokeWidth="1.1" />
          <path d="M34 60H150" {...pen("var(--pa)", 1.3)} />
          <path d="M34 68.6H150M34 77.2H150M34 85.8H150M34 94.4H150M34 103H150" {...pen("var(--pd)", 0.9)} />
          <path d="M50 49V133" {...pen("var(--pa)", 0.9, 0.8)} />
        </g>
      ),
    },
  },
  spots: { you: [100, 62, 56], stamp: [31, 114], stickers: [[69, 125], [112, 131], [132, 112]] },
};

// ---------- gilded: two doors under a gold sun, a sunburst inside ----------

const SUN = [100, 90];
const ray = (deg, from, to) => { const a = (deg * Math.PI) / 180; return [`${R(SUN[0] + Math.cos(a) * from)} ${R(SUN[1] + Math.sin(a) * from)}`, `${R(SUN[0] + Math.cos(a) * to)} ${R(SUN[1] + Math.sin(a) * to)}`]; };
const DOOR = "M14 32H99.3V146H14a8 8 0 0 1-8-8V40a8 8 0 0 1 8-8Z";
const Plaque = () => (
  <g strokeLinejoin="round">
    <path d="M22 44H72L76.6 48.6V60.4L72 65H22L17.4 60.4V48.6Z" fill="var(--p2)" stroke="var(--pa)" strokeWidth="1.2" />
    <path d="M23.2 46.6H70.8L74 49.8V59.2L70.8 62.4H23.2L20 59.2V49.8Z" {...pen("var(--pa)", 0.5)} />
  </g>
);
/** The left door; the right one is its mirror. */
const Door = ({ id, right = false }) => (
  <g transform={right ? "translate(200 0) scale(-1 1)" : undefined}>
    <clipPath id={`${id}-o`}>
      <path d={DOOR} />
    </clipPath>
    <linearGradient id={`${id}-h`} x1={right ? 1 : 0} y1="0" x2={right ? 0 : 1} y2="1">
      <stop offset="0" stopColor="var(--p2)" />
      <stop offset="1" stopColor="var(--p)" />
    </linearGradient>
    <g clipPath={`url(#${id}-o)`}>
      <path d={DOOR} fill={`url(#${id}-h)`} />
      {many(7, (i) => {
        const a = 95 + i * 27, [p, q] = ray(a, 34, 150), [r, s] = ray(a + 12, 34, 150);
        return <path key={i} d={`M${p}L${q} ${s} ${r}Z`} fill="var(--pa)" opacity=".2" />;
      })}
      <path d={many(14, (i) => { const [p, q] = ray(95 + i * 13.5 - (i % 2 ? 1.5 : 0), 34, 150); return `M${p}L${q}`; }).join("")} {...pen("var(--pa)", 0.9)} />
      <circle cx="100" cy="90" r="34" fill="var(--pi)" stroke="var(--pa)" strokeWidth="1.6" />
      <circle cx="100" cy="90" r="29.6" {...pen("var(--pa)", 0.8)} />
      <path d={many(12, (i) => { const [p, q] = ray(97 + i * 15, 24.5, 29.6); return `M${p}L${q}`; }).join("")} {...pen("var(--pa)", 0.9)} />
      <path d="M6 114 30 146H6ZM6 66 30 32H6Z" fill="var(--pi)" />
      <path d="M4 111 30.6 147M4 69 31 31M4 105 36 148.6M4 75 37 30" {...pen("var(--pa)", 1.2)} />
      <path d="M9 137 14.6 143M9 129.6 21 143M9 48.4 21 35M9 41 14.6 35" {...pen("var(--pa)", 0.8)} />
      <path d="M97.4 30V150" {...pen("var(--pa)", 1.2)} />
      <path d="M7.4 40a6.6 6.6 0 0 1 6.6-6.6H97" {...pen("var(--le-hi)", 1.2)} />
    </g>
    <path d={DOOR} {...pen("var(--pl)", 1.5)} />
  </g>
);
export const deco = {
  act: "doors",
  hinge: [6, 90],
  seal: SUN,
  Back: ({ id }) => (
    <Inside id={id}>
      <path d={many(36, (i) => { const [p, q] = ray(i * 10, 16, 150); return `M${p}L${q}`; }).join("")} {...pen("var(--pa)", 0.7, 0.5)} />
    </Inside>
  ),
  Lining: () => (
    <g>
      <path d="M16 38H184L188 42V136L184 140H16L12 136V42Z" {...pen("var(--pa)", 1.2)} />
      <path d="M19.4 41.4H180.6L184.6 45.4V132.6L180.6 136.6H19.4L15.4 132.6V45.4Z" {...pen("var(--pa)", 0.6)} />
      {[[15, 41, 0], [185, 41, 90], [185, 137, 180], [15, 137, 270]].map(([x, y, r]) => (
        <path key={r} transform={`translate(${x} ${y}) rotate(${r})`} d="M18 0A18 18 0 0 1 0 18M13 0A13 13 0 0 1 0 13M8 0A8 8 0 0 1 0 8M3 1 17.4 4.6M2.2 2.2 12.8 12.8M1 3 4.6 17.4" {...pen("var(--pa)", 0.9)} />
      ))}
    </g>
  ),
  /** What holds the letter in there: a low fan. */
  Pocket: ({ id }) => (
    <Pouch id={id} d="M6 128C34 128 62 124 78 117C92 111 108 111 122 117C138 124 166 128 194 128V138a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8Z" seam={null}>
      <path d={many(13, (i) => { const a = Math.PI * (1.04 + (i / 12) * 0.92); return `M${R(100 + Math.cos(a) * 9)} ${R(147 + Math.sin(a) * 9)}L${R(100 + Math.cos(a) * 110)} ${R(147 + Math.sin(a) * 110)}`; }).join("")} {...pen("var(--pa)", 0.8)} />
      <path d="M91 147a9 9 0 0 1 18 0Z" fill="var(--pi)" stroke="var(--pa)" strokeWidth="1" />
      <path d="M6 131.6C34 131.6 63 127.6 79.4 120.4C93 114.6 107 114.6 120.6 120.4C137 127.6 166 131.6 194 131.6" {...pen("var(--pa)", 1.1)} />
    </Pouch>
  ),
  Flap: ({ id }) => (
    <g>
      <Door id={id} />
      <Plaque />
    </g>
  ),
  more: {
    door: {
      z: 5, pivot: [194, 90],
      Part: ({ id }) => (
        <g>
          <Door id={id} right />
          <g transform="translate(106 0)">
            <Plaque />
            <path d={HEART} transform="translate(47 53.6) scale(.62)" fill="var(--pa)" />
            <path d="M39 54.5H25M37 51.6H28.5M37 57.4H28.5M55 54.5H69M57 51.6H65.5M57 57.4H65.5" {...pen("var(--pa)", 1)} />
          </g>
        </g>
      ),
    },
  },
  /** `on`: on which part each of them lies, where that isn't the flap (the words) and the pocket (stamp and stickers). */
  spots: { you: [47, 59.6, 48], stamp: [33, 112], stickers: [[163, 112], [147, 133], [180, 84]], on: { stamp: "flap", stickers: "door" } },
};

// ---------- old map: folded like one; the red way leads to the seal ----------

const FOLDS = [[6, 93], [53, 98.4], [100, 93], [147, 98.4], [194, 93]];
const CHART = { rim: `M14 32C9.5 32 6 35.2 6 39.6V91C6 92.4 6.6 93.2 8 93.4L${FOLDS.slice(1, 4).map((p) => p.join(" ")).join("L")}L192 93.4C193.4 93.2 194 92.4 194 91V39.6C194 35.2 190.5 32 186 32`, hem: `M6 10V93L${FOLDS.slice(1, 4).map((p) => p.join(" ")).join("L")}L194 93V10` };
const Mountain = ({ x, y, k = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <path d="M-9 4C-5-1-3-7-.6-8.6 2-6 5-1 9 4Z" fill="var(--p2)" />
    <path d="M-.6-8.6C2-6 5-1 9 4H2.6C2.4 0 .6-4.6-.6-8.6Z" fill="var(--pb)" opacity=".42" />
    <path d="M-9 4C-5-1-3-7-.6-8.6 2-6 5-1 9 4M-.6-8.6C-.6-5 .8-3 1-.6M-4.4.4C-3.8 1.4-4 2.6-4.4 3.6" {...pen("var(--pb)", 0.9)} />
  </g>
);
const Tree = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M0 4.4V0" {...pen("var(--pb)", 0.9)} />
    <path d="M0-6C3.4-5 4.2 0 0 1-4.2 0-3.4-5 0-6Z" fill="var(--pd)" stroke="var(--pb)" strokeWidth=".7" />
  </g>
);
/** The land, over both halves. */
const Land = () => (
  <g>
    <path d="M6 28H66C60 40 74 46 66 56 56 66 34 60 26 70 18 80 24 92 6 98Z" fill="var(--pa)" opacity=".5" />
    <path d="M132 150C128 134 142 126 156 128 172 130 180 116 198 114V150Z" fill="var(--pa)" opacity=".55" />
    <path d="M150 28C146 44 160 50 154 62S128 74 134 88 152 104 144 116 116 130 118 150" {...pen("var(--pd)", 5.4)} />
    <path d="M150 28C146 44 160 50 154 62S128 74 134 88 152 104 144 116 116 130 118 150" {...pen("var(--p2)", 1, 0.7)} />
    <g {...pen("var(--pb)", 0.6, 0.4)}>
      <path d="M170 74C178 68 192 72 194 80M164 78C166 62 184 58 198 66M174 82C178 76 188 78 188 84S174 90 174 82Z" />
      <path d="M58 118C68 108 86 112 86 122S62 136 56 128M50 120C54 100 90 100 94 120S70 146 48 136M64 121C68 116 78 117 78 122S62 128 64 121Z" />
    </g>
    <Mountain x={24} y={78} />
    <Mountain x={36} y={82} k={0.8} />
    <Mountain x={176} y={50} k={0.9} />
    <Tree x={62} y={82} />
    <Tree x={68} y={85} />
    <Tree x={172} y={132} />
    <Tree x={180} y={128} />
    <Tree x={104} y={130} />
    <path d="M12 118C30 142 52 106 66 112S86 104 100 92 118 78 126 80 166 92 180 62" {...pen("var(--pc)", 1.9)} strokeDasharray="4.4 3.6" />
    <path d={HEART} transform="translate(181 58) scale(.55)" fill="var(--pc)" />
  </g>
);
/** Four panels, one in the light and one in the shade by turns. */
const Panels = ({ y, h }) => (
  <g>
    {[53, 147].map((x) => <rect key={x} x={x} y={y} width="47" height={h} fill="var(--le-sh)" opacity=".1" />)}
    <path d={`M53 ${y}v${h}M100 ${y}v${h}M147 ${y}v${h}`} {...pen("var(--le-sh)", 0.9, 0.34)} />
    <path d={`M54 ${y}v${h}M101 ${y}v${h}M148 ${y}v${h}`} {...pen("var(--le-hi)", 0.9, 0.7)} />
  </g>
);
/** The other side: the sea, with its grid and a few islands. */
const Ocean = ({ id }) => (
  <>
    <Tiles id={id} w={23.5} h={19} x={6} y={-2.6}>
      <path d="M0 0H23.5M0 0V19" {...pen("var(--le-ink)", 0.7, 0.45)} />
    </Tiles>
    {[[40, -8, 1], [158, 2, 0.9], [96, 62, 1.1], [30, 88, 0.8], [168, 104, 1]].map(([x, y, k]) => (
      <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
        <path d="M-15 3C-17-6-6-12 3-10 13-9 18-2 14 5 10 11 0 12-6 9-11 8-14 7-15 3Z" {...pen("var(--le-ink)", 0.8, 0.45)} />
        <path d="M-11 2C-12-4-4-8 3-6.6 10-6 13-1 10 3.4 7 7.6 0 8-4 6-8 5-10.4 5-11 2Z" fill="var(--p)" stroke="var(--pb)" strokeWidth=".9" />
        <Tree x={-2} y={-1} />
      </g>
    ))}
    <g transform="translate(100 2)" {...pen("var(--le-ink)", 0.9, 0.9)}>
      <circle r="15" />
      <circle r="11.6" strokeWidth=".6" />
      <path d="M0-20 3-3 20 0 3 3 0 20-3 3-20 0-3-3Z" fill="var(--le-ink)" fillOpacity=".9" />
      <path d="M0-20 3-3 0 0ZM20 0 3 3 0 0ZM0 20-3 3 0 0ZM-20 0-3-3 0 0Z" fill="var(--pb)" stroke="none" />
    </g>
    <Panels y={-48} h={200} />
  </>
);
export const map = {
  act: "map",
  hinge: HINGE,
  seal: [100, 92],
  ...lined(CHART, Ocean, { margin: 3 }),
  Pocket: ({ id }) => (
    <Pouch id={id} d="M6 82L53 86 100 82 147 86 194 82V138a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8Z" seam={null}>
      <Land />
      <g transform="translate(160 118)" strokeLinejoin="round">
        <circle r="10" fill="var(--p)" stroke="var(--pb)" strokeWidth=".9" />
        <path d="M0-15 2.6-2.6 15 0 2.6 2.6 0 15-2.6 2.6-15 0-2.6-2.6Z" fill="var(--p2)" stroke="var(--pb)" strokeWidth=".8" />
        <path d="M0-15 2.6-2.6 0 0ZM15 0 2.6 2.6 0 0ZM0 15-2.6 2.6 0 0ZM-15 0-2.6-2.6 0 0Z" fill="var(--pb)" />
        <path d="M0-15 2.6-2.6 0 0-2.6-2.6Z" fill="var(--pc)" />
      </g>
      <Panels y={78} h={72} />
    </Pouch>
  ),
  Flap: ({ id }) => (
    <Leaf id={id} {...CHART} fill="var(--p)" shadow={1.3}>
      <Land />
      <Panels y={28} h={74} />
      <g strokeLinejoin="round">
        <path d="M62 46 54 42.6 57.4 52 54 61.4 62 58ZM138 46 146 42.6 142.6 52 146 61.4 138 58Z" fill="var(--pa)" stroke="var(--pb)" strokeWidth=".9" />
        <path d="M60 41.6C74 39.6 126 39.6 140 41.6V62.4C126 60.4 74 60.4 60 62.4Z" transform="translate(.6 1.5)" fill="var(--le-sh)" opacity=".2" />
        <path d="M60 41.6C74 39.6 126 39.6 140 41.6V62.4C126 60.4 74 60.4 60 62.4Z" fill="var(--p2)" stroke="var(--pb)" strokeWidth="1" />
        <path d="M62.6 44C76 42.2 124 42.2 137.4 44V59.6C124 58 76 58 62.6 59.6Z" {...pen("var(--pb)", 0.5, 0.7)} />
      </g>
    </Leaf>
  ),
  spots: { you: [100, 55.4, 62], stamp: [31, 121], stickers: [[126, 124], [74, 126], [180, 112]] },
};

// ---------- manuscript: a flap like the lid of a grand piano, a tune inside and one on the pocket ----------

const LID = { rim: "M14 32C9.5 32 6 35.4 6 40V93C6 99 10 103 16 103H92C122 103 124 88 140 77.4C156 67 176 69 190.4 60C193 58.4 194 56.6 194 54V40C194 35.4 190.5 32 186 32", hem: "M6 10V93C6 99 10 103 16 103H92C122 103 124 88 140 77.4C156 67 176 69 190.4 60C193 58.4 194 56.6 194 54V10" };
const Quaver = ({ x, y, ink, flag = true, k = 1, half = false }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <ellipse rx="3.7" ry="2.7" transform="rotate(-22)" fill={half ? "none" : ink} stroke={ink} strokeWidth={half ? 1.3 : 0.4} />
    <path d="M3.3-1.2V-18" {...pen(ink, 1.25)} />
    {flag && <path d="M3.3-18C4-13.6 9-13 8.4-7 7.6-10.4 5-11.4 3.3-12Z" fill={ink} />}
  </g>
);
const Pair = ({ x, y, ink, k = 1, rise = -3 }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <ellipse rx="3.7" ry="2.7" transform="rotate(-22)" fill={ink} />
    <ellipse cx="13" cy={rise} rx="3.7" ry="2.7" transform={`rotate(-22 13 ${rise})`} fill={ink} />
    <path d={`M3.3-1.2V-17M16.3 ${rise - 1.2}V${rise - 17}`} {...pen(ink, 1.25)} />
    <path d={`M2.7-18.6 16.9 ${rise - 18.6}V${rise - 14.8}L2.7-14.8Z`} fill={ink} />
  </g>
);
const CLEF = "M1.4 13.4C-1.6 15-4.6 12.6-3.2 10.2M1.4 13.4C3.4 12.2 2.6 8.8 2 5.4L-.9-10C-1.7-14.4.7-18.6 2.4-19.4 4.4-16.4 3.8-12 .4-8.6-3-5.2-7-2.4-7 2.2-7 6.6-3.2 8.8.6 8.4 5 7.8 6.6 4 5.4 1 4.2-1.8.4-2.2-1.4.2-2.8 2.4-1.8 4.8.2 5.4";
const Tune = ({ id }) => (
  <Tiles id={id} w={92} h={43} x={12} y={-28}>
    <path d={many(5, (i) => `M0 ${13 + i * 4.6}H92`).join("")} {...pen("var(--le-ink)", 0.7, 0.5)} />
    <path d="M90 13V31.4" {...pen("var(--le-ink)", 0.9, 0.6)} />
    <path d={CLEF} transform="translate(10 21.8) scale(.86)" {...pen("var(--le-ink)", 1.6, 0.95)} />
    <Quaver x={26} y={29} ink="var(--le-ink)" k={0.86} />
    <Pair x={41} y={26.6} ink="var(--le-ink)" k={0.86} />
    <Quaver x={66} y={22} ink="var(--le-ink)" flag={false} k={0.86} />
    <path d={HEART} transform="translate(79 24.4) scale(.42)" fill="var(--pc)" />
    <path d="M82.2 23V8.4" {...pen("var(--pc)", 1.1)} />
  </Tiles>
);
export const music = {
  act: "notes",
  hinge: HINGE,
  seal: [100, 97],
  ...lined(LID, Tune, { margin: 4.4 }),
  Pocket: ({ id }) => (
    <Pouch id={id} d="M6 45C6 40 8.6 39.4 12 42C34 62 64 82 96 82C120 82 128 68 146 58C160 51 176 50 188 42C191.4 39.6 194 40.6 194 45V138a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8Z" seam={null}>
      <path d={many(5, (i) => `M6 ${115 + i * 5}H194`).join("")} {...pen("var(--pa)", 1)} />
      <path d="M187 115V135M190.4 115V135" {...pen("var(--pb)", 1)} />
      <path d="M190.6 115V135" {...pen("var(--pb)", 2.2)} strokeLinecap="butt" />
      <path d="M128 115V135" {...pen("var(--pb)", 0.9)} />
      <Quaver x={58} y={132.4} ink="var(--pb)" flag={false} />
      <Pair x={74} y={130} ink="var(--pb)" />
      <Quaver x={106} y={134.8} ink="var(--pb)" flag={false} half />
      <path d={HEART} transform="translate(119 128) scale(.44)" fill="var(--pc)" />
    </Pouch>
  ),
  Flap: ({ id }) => (
    <Leaf id={id} {...LID} over={<path d={LID.hem} transform="translate(100 32) scale(.985 .978) translate(-100 -32)" {...pen("var(--pb)", 1.7)} clipPath={`url(#${id}-c)`} />}>
      <path d={LID.hem} transform="translate(100 32) scale(.925 .885) translate(-100 -32)" {...pen("var(--pa)", 0.9)} />
      <path d={CLEF} transform="translate(33 69) scale(1.15)" {...pen("var(--pb)", 1.7)} />
      <circle cx="29.6" cy="80.6" r="1.7" fill="var(--pb)" />
    </Leaf>
  ),
  more: {
    "note-a": { z: 6, pivot: [142, 122], Part: () => <Pair x={138} y={127.6} ink="var(--pb)" rise={-2.6} /> },
    "note-b": { z: 6, pivot: [172, 118], Part: () => <Quaver x={171} y={125} ink="var(--pb)" /> },
  },
  spots: { you: [104, 62, 80], stamp: [31, 121], stickers: [[166, 92], [66, 112], [134, 108]] },
};
