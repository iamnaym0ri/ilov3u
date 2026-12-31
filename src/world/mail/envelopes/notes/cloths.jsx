import { Cast, Deep, HEART, Sheet, Tones, line, n2, range } from "./draw.jsx";

// Those that are folded cloth or till paper: the lace, the picnic cloth, the napkin, the receipt.

const BOX = "M13 32H187a7 7 0 0 1 7 7V139a7 7 0 0 1-7 7H13a7 7 0 0 1-7-7V39a7 7 0 0 1 7-7Z";
/** Points along a flap's edge, evenly apart: from its left corner down to the tip and up again. */
const along = (n, [x0, y0], [cx, cy], [tx, ty]) => {
  const at = (t) => { const q = t < 0.5 ? t * 2 : 2 - t * 2, x = (1 - q) ** 2 * x0 + 2 * q * (1 - q) * cx + q * q * tx, y = (1 - q) ** 2 * y0 + 2 * q * (1 - q) * cy + q * q * ty; return [t < 0.5 ? x : 200 - x, y]; };
  const fine = range(401).map((i) => at(i / 400)), way = [0];
  for (let i = 1; i < fine.length; i++) way.push(way[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  return range(n + 1).map((k) => fine[Math.max(0, way.findIndex((w) => w >= (way[400] * k) / n - 1e-6))]);
};

// ---------- scalloped: a lace edge round the flap, a satin ribbon and its bow ----------
const EDGE = along(25, [9, 40], [58, 62], [100, 92]);
const MESH = EDGE.slice(1).map(([x, y], i) => { const [px, py] = EDGE[i], l = Math.hypot(x - px, y - py), nx = -(y - py) / l, ny = (x - px) / l; return { x: (x + px) / 2 + nx * 1.6, y: (y + py) / 2 + ny * 1.6, fx: (x + px) / 2 - nx * 5.4, fy: (y + py) / 2 - ny * 5.4 }; });
const LACE = `M13 32H187C192 32 194 35 191 40L${EDGE.slice().reverse().map(([x, y], i, all) => (i ? `A${n2(Math.hypot(x - all[i - 1][0], y - all[i - 1][1]) * 0.54)} ${n2(Math.hypot(x - all[i - 1][0], y - all[i - 1][1]) * 0.54)} 0 0 1 ${n2(x)} ${n2(y)}` : `${n2(x)} ${n2(y)}`)).join("")}C6 35 8 32 13 32Z`;
const PANEL = "M15 32H185C187 32 188 33.6 186.4 34.8C152 50 122 66 103.6 80.6C101.4 82.2 98.6 82.2 96.4 80.6C78 66 48 50 13.6 34.8C12 33.6 13 32 15 32Z";
const HALF = "M6 41C6 37 8.6 36.4 12 38.4C46 54 76 70 95 86.6C98 89 102 89 105 86.6C124 70 154 54 188 38.4C191.4 36.4 194 37 194 41V139a7 7 0 0 1-7 7H13a7 7 0 0 1-7-7Z";
const Satin = ({ id, at }) => <Tones id={id} at={at} stops={[[0, "var(--ne-m)"], [0.28, "var(--ne-l)"], [0.5, "var(--ne-m)"], [0.78, "var(--ne-l)"], [1, "var(--ne-d)"]]} />;
const ribbon = { stroke: "var(--ne-d)", strokeWidth: 0.9, strokeLinejoin: "round" };
export const scallop = {
  act: "bow",
  hinge: [100, 34],
  Back: ({ id }) => <Sheet id={id} d={BOX} fill="var(--na)" lit={0} dim={0} rim={0}><Deep id={id} d={BOX} to={82} /></Sheet>,
  Lining: ({ id }) => (
    <g transform="translate(0 68) scale(1 -1)">
      <Sheet id={id} d={LACE} fill="var(--n2)" at={[90, 100, 104, 30]} lit={0.4} dim={0.3} rim={0} edge={1}>
        <path d={PANEL} fill="var(--na)" opacity=".8" />
        {MESH.map(({ x, y }, i) => <circle key={i} cx={n2(x)} cy={n2(y)} r="1.5" fill="var(--ne-s)" opacity=".4" />)}
        <Tones id={`${id}f`} at={[0, 32, 0, 54]} stops={[[0, "var(--ne-s)", 0.34], [1, "var(--ne-s)", 0]]} />
        <path d={LACE} fill={`url(#${id}f)`} />
      </Sheet>
    </g>
  ),
  Pocket: ({ id }) => (
    <Sheet id={id} d={HALF} at={[70, 60, 116, 158]} lit={0.5} dim={0.24} rimAt={[0, 40, 30, 140]}>
      <path d="M13 66V134a5 5 0 0 0 5 5H182a5 5 0 0 0 5-5V66" {...line(0.9)} strokeDasharray="3.4 3" opacity=".7" />
      <g fill="var(--ne-s)" opacity=".2">{range(3).flatMap((r) => range(11).map((c) => { const x = 24 + c * 15.2 + (r % 2) * 7.6, y = 106 + r * 11; return x < 180 && <path key={`${r} ${c}`} d={HEART} transform={`translate(${n2(x)} ${y}) scale(.26)`} />; }))}</g>
    </Sheet>
  ),
  Flap: ({ id }) => (
    <>
      <Cast d={LACE} y={2.4} deep={0.22} />
      <Sheet id={id} d={LACE} fill="var(--n2)" at={[80, 30, 104, 100]} lit={0.7} dim={0.16} edge={1} rim={0.5}>
        {MESH.map(({ x, y, fx, fy }, i) => <g key={i}><circle cx={n2(x)} cy={n2(y)} r="1.55" fill="var(--na)" stroke="var(--nl)" strokeWidth=".6" /><circle cx={n2(fx)} cy={n2(fy)} r=".8" fill="var(--nl)" opacity=".55" /></g>)}
      </Sheet>
      <Sheet id={`${id}p`} d={PANEL} at={[84, 30, 104, 88]} lit={0.6} dim={0.24} edge={0.8} rim={0.6}>
        <path d="M22 35.4C54 50 80 63.6 100 78.2 120 63.6 146 50 178 35.4" {...line(0.8, "var(--ne-h)")} strokeDasharray="2.8 2.4" />
      </Sheet>
    </>
  ),
  closerAt: [100, 92],
  Closer: ({ id }) => (
    <>
      <Satin id={`${id}s`} at={[62, 78, 74, 108]} /><Satin id={`${id}t`} at={[138, 78, 126, 108]} />
      <path d="M97 90C88 76 70 72 61.6 77.4 55 82 56.4 99 63 103 72 107.6 89 102 97 94Z" transform="translate(.6 2.4)" fill="var(--ne-s)" opacity=".3" />
      <path d="M103 90C112 76 130 72 138.4 77.4 145 82 143.6 99 137 103 128 107.6 111 102 103 94Z" transform="translate(.8 2.4)" fill="var(--ne-s)" opacity=".3" />
      <path d="M97 90C88 76 70 72 61.6 77.4 55 82 56.4 99 63 103 72 107.6 89 102 97 94Z" fill={`url(#${id}s)`} {...ribbon} />
      <path d="M103 90C112 76 130 72 138.4 77.4 145 82 143.6 99 137 103 128 107.6 111 102 103 94Z" fill={`url(#${id}t)`} {...ribbon} />
      <path d="M95 91C86 84 74 83 66.6 88.4 72 94.6 86 96 95 92.6ZM105 91C114 84 126 83 133.4 88.4 128 94.6 114 96 105 92.6Z" fill="var(--ne-d)" opacity=".55" />
      <path d="M93 87.4C86 81 76 78 68 79.4M107 87.4C114 81 124 78 132 79.4" {...line(1.1, "#fff")} opacity=".5" />
      <path d="M94.6 85.6C97.6 84 102.4 84 105.4 85.6 107 89.6 107 94.8 105.4 98.8 102.4 100.4 97.6 100.4 94.6 98.8 93 94.8 93 89.6 94.6 85.6Z" fill="var(--ne-l)" {...ribbon} />
      <path d="M97.4 87.6C96.6 90.6 96.6 94 97.4 97M100.8 87C100.4 90.4 100.4 94 100.8 97.4" {...line(0.7, "var(--ne-d)")} opacity=".7" /><path d="M96 88.4C95.4 90.6 95.4 93 95.8 95" {...line(1, "#fff")} opacity=".5" />
    </>
  ),
  more: {
    band: {
      z: 5.6, pivot: [100, 92],
      Part: ({ id }) => (
        <>
          <path d="M5.4 86.6H194.6V99H5.4Z" transform="translate(0 2)" fill="var(--ne-s)" opacity=".24" />
          <Tones id={`${id}b`} at={[0, 86, 0, 98.6]} stops={[[0, "var(--ne-m)"], [0.4, "var(--ne-l)"], [1, "var(--ne-d)"]]} />
          <path d="M5.2 86.4H194.8V98.6H5.2Z" fill={`url(#${id}b)`} {...ribbon} />
          <path d="M6 88.8H194M6 96.4H194" {...line(0.5, "#fff")} opacity=".5" />
        </>
      ),
    },
    tails: {
      z: 5.8, pivot: [100, 94],
      Part: ({ id }) => (
        <>
          <Satin id={`${id}s`} at={[80, 96, 92, 124]} /><Satin id={`${id}t`} at={[120, 96, 108, 124]} />
          <path d="M96 95C90 104 82 114 73 122L82.4 123.6 85 131C93 121 99 109 102 97Z" transform="translate(.8 2)" fill="var(--ne-s)" opacity=".24" />
          <path d="M96 95C90 104 82 114 73 122L82.4 123.6 85 131C93 121 99 109 102 97Z" fill={`url(#${id}s)`} {...ribbon} />
          <path d="M104 95C110 104 117 112 126 118.6L117 121.4 115.6 129C107 120 101 109 98 97Z" fill={`url(#${id}t)`} {...ribbon} />
        </>
      ),
    },
  },
  spots: { you: [150, 114, 56], stamp: [32, 118], stickers: [[166, 131], [62, 120]] },
};

// ---------- picnic: a checked cloth knotted over the food; ants carry a crumb along its hem ----------
const teeth = (from, to, y, size = 6, deep = 2.6) => { const n = Math.round(Math.abs(to - from) / size), s = (to - from) / n; return range(n).map(() => `l${n2(s / 2)} ${deep}l${n2(s / 2)} ${-deep}`).join(""); };
const CLOTH = `M13 33H187C191 33 194 36 194 40V143.4${teeth(194, 6, 143)}V40C6 36 9 33 13 33Z`;
const LAP = `M6 45C6 39 10 38 15 42L88 90C95 95 105 95 112 90L185 42C190 38 194 39 194 45V143.4${teeth(194, 6, 143)}Z`;
const CORNER = "M12 33H188C195 33 196 38.6 190.6 42.6C164 62 134 84 109.6 102.6C103.6 107 96.4 107 90.4 102.6C66 84 36 62 9.4 42.6C4 38.6 5 33 12 33Z";
const Gingham = ({ id, size = 15, turn = 0 }) => (
  <>
    <pattern id={id} width={size} height={size} patternUnits="userSpaceOnUse" patternTransform={`rotate(${turn} 100 33)`}>
      <rect width={size} height={size} fill="var(--ne-m)" />
      <path d={`M0 0h${size / 2}v${size}H0z`} fill="var(--ne-l)" opacity=".56" /><path d={`M0 0h${size}v${size / 2}H0z`} fill="var(--ne-l)" opacity=".56" />
    </pattern>
    <rect x="-20" y="-20" width="240" height="190" fill={`url(#${id})`} />
  </>
);
const Ant = ({ x, crumb = false }) => (
  <g transform={`translate(${x} 0)`}>
    <path d="M-5 1l-3 4M-1 1l-1 4M3 1l2 4M7-2l3-4M8-1l4-2" {...line(1.1, "var(--ne-d)")} />
    <ellipse cx="-6" rx="4.2" ry="3" fill="var(--ne-d)" /><circle r="2.3" fill="var(--ne-d)" /><circle cx="5.5" cy="-1" r="2.9" fill="var(--ne-d)" />
    <path d="M-8-1.4A2.6 2 0 0 1-5.4-2.2" {...line(0.8, "#fff")} opacity=".5" />
    {crumb && <><path d="M-10-6-4-10.6 3-9.4 5.4-5-3-3.2Z" fill="#f3c680" stroke="#a9642a" strokeWidth=".9" strokeLinejoin="round" /><path d="M-6.6-6.6-3-8.8" {...line(1, "#fff4da")} /></>}
  </g>
);
const RED = "#d44a55";
const Bunny = ({ id }) => {
  const d = "M97 92C86 88 72 76 66 62 62 52 60 42 63 36 66 32.6 74 36 82 45 91 55 98 72 103 88Z";
  return (
    <>
      <path d={d} transform="translate(1 2.6)" fill="var(--ne-s)" opacity=".26" />
      <Sheet id={id} d={d} fill={RED} light="#ff9a9c" dusk="#6d1220" at={[64, 40, 92, 82]} lit={0.7} dim={0.6} rim={0.6} rimAt={[60, 36, 90, 84]} edge={1.1} ink="#8f1f30">
        <path d="M99 88C90 76 80 62 71 46M97 91C86 84 76 74 69 62" {...line(1.1, "#7d1526")} opacity=".6" />
        <path d="M97 84C90 72 82 60 75 50" {...line(1.8, "#ffc2c0")} opacity=".6" />
        <path d={d} fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth=".7" strokeDasharray="2.4 2.2" transform="translate(8.4 7.6) scale(.9)" />
      </Sheet>
    </>
  );
};
export const picnic = {
  act: "untie",
  hinge: [100, 35],
  Back: ({ id }) => <Sheet id={id} d={CLOTH} lit={0} dim={0} rim={0}><Gingham id={`${id}g`} /><Deep id={id} d={CLOTH} to={92} deep={0.5} /></Sheet>,
  Lining: ({ id }) => (
    <g transform="translate(0 70) scale(1 -1)">
      <Sheet id={id} d={CORNER} fill={RED} light="#ff9a9c" dusk="#6d1220" at={[90, 108, 104, 32]} lit={0.4} dim={0.55} rim={0} ink="#8f1f30">
        <path d="M20 40 92 93C97 96.6 103 96.6 108 93L180 40" {...line(0.9, "#fff")} strokeDasharray="3 2.6" opacity=".7" />
        <path d="M100 96C92 78 82 64 66 48M100 96C104 76 112 62 128 46" {...line(2.4, "#7d1526")} opacity=".2" />
      </Sheet>
    </g>
  ),
  Pocket: ({ id }) => (
    <Sheet id={id} d={LAP} at={[60, 60, 116, 158]} lit={0.24} dim={0.3} rimAt={[0, 40, 30, 140]}>
      <Gingham id={`${id}g`} />
      <path d="M8 43 34 78M190 43 164 80M52 70C50 96 54 118 50 146" {...line(3, "var(--ne-s)")} opacity=".1" />
      <path d="M0 123H200V150H0Z" fill="var(--ne-s)" opacity=".16" transform="translate(0 -1.8)" />
      <path d="M0 123H200V150H0Z" fill="var(--ne-m)" />
      <path d="M0 123H200" {...line(0.9)} /><path d="M6 126.4H194M6 140H194" {...line(0.8)} strokeDasharray="3 2.6" opacity=".55" />
    </Sheet>
  ),
  Flap: ({ id }) => (
    <>
      <Cast d={CORNER} y={2.8} deep={0.24} />
      <Sheet id={id} d={CORNER} at={[80, 30, 110, 112]} lit={0.3} dim={0.3}>
        <Gingham id={`${id}g`} turn={45} />
        <path d="M17 38.4 93 94.6C97.6 98 102.4 98 107 94.6L183 38.4" {...line(0.9)} strokeDasharray="3 2.6" opacity=".7" />
        <path d="M100 96C92 78 82 64 66 52M100 96C104 76 112 62 128 50" {...line(3, "var(--ne-s)")} opacity=".14" />
      </Sheet>
    </>
  ),
  closerAt: [100, 92],
  Closer: ({ id }) => (
    <>
      <path d="M90 86C94 81 106 81 110 86 114 91 113 99 108.4 102.4 103.4 105.4 96.6 105.4 91.6 102.4 87 99 86 91 90 86Z" transform="translate(.8 2.4)" fill="var(--ne-s)" opacity=".34" />
      <Sheet id={id} d="M90 86C94 81 106 81 110 86 114 91 113 99 108.4 102.4 103.4 105.4 96.6 105.4 91.6 102.4 87 99 86 91 90 86Z" fill={RED} light="#ff9a9c" dusk="#6d1220" at={[92, 82, 106, 104]} lit={0.8} dim={0.6} rim={0.6} rimAt={[88, 82, 104, 102]} edge={1.1} ink="#8f1f30">
        <path d="M95.4 82C92.4 88 92.4 98 95.4 104M103 82C105 90 105 97 102.6 105" {...line(1.1, "#7d1526")} opacity=".65" /><path d="M91.4 88C90.4 91.4 90.6 95 91.8 98M99 83C97.8 89 97.8 96 99 102" {...line(1.2, "#ffc2c0")} opacity=".6" />
      </Sheet>
    </>
  ),
  more: {
    "ear-l": { z: 5.8, pivot: [98, 90], Part: ({ id }) => <Bunny id={id} /> },
    "ear-r": { z: 5.8, pivot: [102, 90], Part: ({ id }) => <g transform="translate(200 0) scale(-1 1)"><Bunny id={id} /></g> },
    ants: { z: 4.5, pivot: [100, 134], Part: () => <g transform="translate(0 134.6)"><Ant x={60} /><Ant x={88} crumb /><Ant x={114} /></g> },
  },
  spots: { you: [100, 116, 72], stamp: [32, 104], stickers: [[166, 102], [150, 58]] },
};

// ---------- napkin: thin layers folded to a corner, an embossed edge, a paper band round it, and somebody's cup stood on it ----------
const soft = (from, to, size = 12, bow = 1) => { const n = Math.round(Math.abs(to - from) / size), s = (to - from) / n; return range(n).map((i) => `q${n2(s / 2)} ${i % 2 ? bow : -bow} ${n2(s)} 0`).join(""); };
const PLY = `M9 32${soft(9, 191)}Q194 32 194 36V142Q194 146 190 146${soft(190, 10)}Q6 146 6 142V36Q6 32 9 32Z`;
const OPENED = `M6 44C6 38 9.6 37.6 14 41L89 104C96 109.6 104 109.6 111 104L186 41C190.4 37.6 194 38 194 44V142Q194 146 190 146${soft(190, 10)}Q6 146 6 142Z`;
const TIP = "M10 32H190C195 32 196 36.6 192 40.4C166 64 134 92 108.6 114.4C103.4 119 96.6 119 91.4 114.4C66 92 34 64 8 40.4C4 36.6 5 32 10 32Z";
const dots = { strokeLinecap: "round", fill: "none", strokeDasharray: ".1 4" };
export const napkin = {
  act: "band",
  hinge: [100, 34],
  Back: ({ id }) => <Sheet id={id} d={PLY} fill="var(--n2)" lit={0} dim={0} rim={0}><Deep id={id} d={PLY} to={100} deep={0.42} /></Sheet>,
  Lining: ({ id }) => (
    <g transform="translate(0 68) scale(1 -1)">
      <Sheet id={id} d={TIP} fill="var(--n2)" at={[90, 116, 104, 32]} lit={0.5} dim={0.36} rim={0}>
        <path d="M18 38 92.6 103.6C97.4 107.8 102.6 107.8 107.4 103.6L182 38" stroke="var(--nl)" strokeWidth="1.7" {...dots} opacity=".9" />
        <path d="M100 116V40M60 80 78 40M140 80 122 40" {...line(1.4, "var(--ne-s)")} opacity=".12" />
      </Sheet>
    </g>
  ),
  Pocket: ({ id }) => (
    <>
      <Sheet id={id} d={OPENED} at={[70, 60, 116, 158]} lit={0.7} dim={0.22} rimAt={[0, 40, 30, 140]}>
        <path d="M6 137.6H194M6 141H194" {...line(0.6)} opacity=".6" />
        <path d="M15 62V129.4Q15 131.6 17.4 131.6H182.6Q185 131.6 185 129.4V62" stroke="var(--nl)" strokeWidth="1.7" {...dots} />
        <path d="M20 68V126.6H180V68" stroke="var(--nl)" strokeWidth="1.3" {...dots} opacity=".55" />
        <g fill="none" stroke="var(--nb)" strokeLinecap="round">
          <path d="M136.4 118.6A19 19 0 1 1 156 134.4" strokeWidth="2.8" opacity=".26" /><path d="M136 112A18.4 18.4 0 0 0 169 126" strokeWidth="1.3" opacity=".36" /><circle cx="131" cy="125.6" r="1.4" fill="var(--nb)" stroke="none" opacity=".4" />
        </g>
      </Sheet>
    </>
  ),
  Flap: ({ id }) => (
    <>
      <Cast d={TIP} y={2.4} deep={0.22} />
      <Sheet id={id} d={TIP} at={[78, 30, 108, 120]} lit={0.7} dim={0.24}>
        <path d="M18 38 92.6 103.6C97.4 107.8 102.6 107.8 107.4 103.6L182 38" stroke="var(--nl)" strokeWidth="1.8" {...dots} />
        <path d="M27 38 94 97C98 100.4 102 100.4 106 97L173 38" stroke="var(--nl)" strokeWidth="1.3" {...dots} opacity=".55" />
        <path d="M100 30V74" {...line(2.4, "var(--ne-s)")} opacity=".12" /><path d="M101.8 30V74" {...line(1.2, "var(--ne-h)")} opacity=".9" />
      </Sheet>
    </>
  ),
  closerAt: [100, 88],
  Closer: ({ id }) => (
    <>
      <path d="M5.4 77.6H194.6V99H5.4Z" transform="translate(0 2.2)" fill="var(--ne-s)" opacity=".28" />
      <Tones id={`${id}b`} at={[0, 77, 0, 99]} stops={[[0, "#f07a6e"], [0.22, "#dc5047"], [0.75, "#cc4038"], [1, "#9e2a2a"]]} />
      <path d="M5.2 77H194.8V98.6H5.2Z" fill={`url(#${id}b)`} stroke="#8f2424" strokeWidth=".9" />
      <path d="M6 80.4H194M6 95.4H194" {...line(0.9, "#fff6ea")} opacity=".85" />
      <circle cx="100.6" cy="90.4" r="20" fill="var(--ne-s)" opacity=".3" />
      <Tones id={`${id}l`} round={[92, 80, 34]} stops={[[0, "#fffefb"], [0.6, "#fff8ec"], [1, "#f1dfc8"]]} />
      <circle cx="100" cy="87.8" r="19.6" fill={`url(#${id}l)`} stroke="#8f2424" strokeWidth=".9" />
      <circle cx="100" cy="87.8" r="16.8" fill="none" stroke="#cc4038" strokeWidth=".9" />
      <path d="M90 87H108.6V91.4C108.6 96 105.4 98.4 101.8 98.4H96.8C93.2 98.4 90 96 90 91.4Z" fill="#cc4038" /><path d="M108.6 88.8C113 87.6 113.4 94.4 107.6 94.6" {...line(1.7, "#cc4038")} />
      <path d="M92.6 89.4V92" {...line(1.3, "#fff")} opacity=".7" />
      <path d={HEART} transform="translate(99.4 79.6) scale(.5)" fill="#cc4038" />
    </>
  ),
  spots: { you: [90, 126, 72], stamp: [32, 118], stickers: [[152, 113], [150, 56]] },
};

// ---------- receipt: long till paper; its end is curled, and it rolls itself up to the top ----------
const ends = (from, to, size, deep) => { const n = Math.round(Math.abs(to - from) / size), s = (to - from) / n; return range(n).map(() => `l${n2(s / 2)} ${deep}l${n2(s / 2)} ${-deep}`).join(""); };
const TILL = `M9 33H191V142${ends(191, 9, 7, 3.6)}Z`;
const SLOT = `M9 48C9 46 10 45 12 45H76C80 45 82 47.4 84 50 88 55.4 93.4 58 100 58S112 55.4 116 50C118 47.4 120 45 124 45H188C190 45 191 46 191 48V142${ends(191, 9, 7, 3.6)}Z`;
const STRIP = "M9 33H191V80H9Z";
const Bars = ({ x, y, h, k = 1 }) => <path d={[0, 3, 4.6, 8.4, 11.6, 13, 17, 19.6, 21, 25, 28.4, 30, 34, 36.4, 40, 41.6, 45, 49, 50.6, 54].map((d) => `M${n2(x + d * k)} ${y}v${h}`).join("")} stroke="var(--nk)" strokeWidth="1.25" opacity=".82" />;
const Row = ({ y, a, b }) => <><path d={`M24 ${y}H${24 + a}`} {...line(2.1, "var(--ne-m)")} /><path d={`M${176 - b} ${y}H176`} {...line(2.1, "var(--ne-m)")} /></>;
export const receipt = {
  act: "roll",
  hinge: [100, 34],
  Back: ({ id }) => <Sheet id={id} d={TILL} fill="var(--n2)" lit={0} dim={0} rim={0}><Deep id={id} d={TILL} to={62} deep={0.36} /></Sheet>,
  Lining: ({ id }) => {
    const d = `M9 34H191V56${ends(191, 9, 7, 3.6)}Z`;
    return <g transform="translate(0 68) scale(1 -1)"><Sheet id={id} d={d} fill="var(--n2)" at={[90, 60, 96, 34]} lit={0.3} dim={0.5} rim={0} /></g>;
  },
  Pocket: ({ id }) => (
    <Sheet id={id} d={SLOT} at={[70, 40, 112, 158]} lit={0.5} dim={0.22} rimAt={[0, 44, 30, 140]}>
      <Row y={94} a={44} b={16} /><Row y={102} a={62} b={12} />
      <path d="M22 110.4H178" {...line(1.1, "var(--nl)")} strokeDasharray="4 3.4" strokeLinecap="butt" />
      <path d="M24 119H50" {...line(3, "var(--nk)")} opacity=".75" />
      {[176, 163.4, 150.8].map((x) => <path key={x} d={HEART} transform={`translate(${x - 4.6} 119) scale(.58)`} fill="var(--nb)" />)}
      {[24.4, 75.6, 126.8].map((x) => <Bars key={x} x={x} y={127} h={11.6} k={0.9} />)}
    </Sheet>
  ),
  Flap: ({ id }) => (
    <>
      <Sheet id={id} d={STRIP} at={[90, 30, 102, 92]} lit={0.6} dim={0.36} edge={1.25}>
        {[-1, 1].map((side) => <path key={side} d={HEART} transform={`translate(${100 + side * 5.4} ${side < 0 ? 48 : 49.6}) rotate(${side * 9}) scale(.94)`} fill="var(--nb)" stroke="var(--n)" strokeWidth=".9" />)}
        <path d="M66 48.6H82M118 48.6H134" {...line(1.1, "var(--nl)")} strokeDasharray=".1 4" />
        <path d="M22 62.4H178" {...line(1.1, "var(--nl)")} strokeDasharray="4 3.4" strokeLinecap="butt" />
      </Sheet>
    </>
  ),
  closerAt: [100, 78],
  Closer: ({ id }) => {
    const d = "M6.4 70.4H193.6a2.6 7.8 0 0 1 0 15.6H6.4a2.6 7.8 0 0 1 0-15.6Z";
    return (
      <>
        <path d={d} transform="translate(0 4.4)" fill="var(--ne-s)" opacity=".12" /><path d={d} transform="translate(0 2.2)" fill="var(--ne-s)" opacity=".22" />
        <Tones id={`${id}r`} at={[0, 70, 0, 86]} stops={[[0, "var(--n2)"], [0.26, "var(--ne-h)"], [0.55, "var(--n)"], [1, "var(--ne-m)"]]} />
        <path d={d} fill={`url(#${id}r)`} stroke="var(--nl)" strokeWidth="1.15" />
        <path d="M22 74.6H60M138 74.6H176" {...line(1.4, "var(--ne-m)")} opacity=".5" />
        <path d="M193.6 70.4a2.6 7.8 0 0 0 0 15.6M193.9 74.2a1.4 4 0 0 0 0 8" {...line(0.8)} />
      </>
    );
  },
  spots: { you: [72, 101, 92], stamp: [34, 55], stickers: [[164, 56], [140, 100]] },
};
