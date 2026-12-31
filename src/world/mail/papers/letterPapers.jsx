import { drawnOnce } from "./drawn.js";
// A letter's stationery, drawn: every sheet from its own few lines, so it is as sharp on a chip in the tray as it is
// open in the hands. All of them are 382 wide (SHEET) and as tall as their words; what stands at the top stays at
// the top and what stands at the foot stays at the foot. Colours: papers.css and stationery.css (`.stationery`).

export const SHEET = 382;

// ---------- small helpers ----------
const R = (n) => Math.round(n * 10) / 10;
/** The same "random" number every time. */
const rnd = (i, k = 1) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const range = (n) => Array.from({ length: n }, (_, i) => i);
const HEART = "M0 8.4C-7.6 3.4-9.6-1.4-7.7-4.6-5.7-7.7-1.6-6.9 0-3.7 1.6-6.9 5.7-7.7 7.7-4.6 9.6-1.4 7.6 3.4 0 8.4Z";
const line = (stroke, width = 1.4) => ({ fill: "none", stroke, strokeWidth: width, strokeLinecap: "round", strokeLinejoin: "round" });

/** A sheet torn by hand all the way round. */
function tornEdge(w, h, inset = 3) {
  const off = (i) => Math.sin(i * 2.3) * 1.7 + Math.sin(i * 4.9) * 1.1;
  const points = [];
  const step = 13;
  const nx = Math.round(w / step);
  const ny = Math.round(h / step);
  for (let i = 0; i <= nx; i += 1) points.push([(i / nx) * w, inset + off(i)]);
  for (let i = 1; i <= ny; i += 1) points.push([w - inset + off(i + 40), (i / ny) * h]);
  for (let i = 1; i <= nx; i += 1) points.push([w - (i / nx) * w, h - inset + off(i + 90)]);
  for (let i = 1; i < ny; i += 1) points.push([inset + off(i + 130), h - (i / ny) * h]);
  return `M${points.map(([x, y]) => `${R(Math.min(w, Math.max(0, x)))} ${R(Math.min(h, Math.max(0, y)))}`).join("L")}Z`;
}

// ---------- the papers there were (their print, for the sheet since round 3) ----------

const cream = ({ w, h }) => <rect x="8" y="8" width={w - 16} height={h - 16} rx="5" fill="none" stroke="var(--pa)" strokeWidth="1.2" />;
const lined = ({ h }) => <path d={`M34 0V${h}`} stroke="var(--pb)" strokeWidth="1.5" />;
const grid = ({ w, h }) => <path d={range(Math.ceil(w / 22)).map((i) => `M${i * 22 + 9} 0V${h}`).join("") + range(Math.ceil(h / 22)).map((i) => `M0 ${i * 22 + 11}H${w}`).join("")} stroke="var(--pa)" strokeWidth="1" opacity=".62" />;
const dotted = ({ w, h, id }) => (
  <>
    <pattern id={`${id}-dots`} width="20" height="20" patternUnits="userSpaceOnUse">
      <circle cx="5" cy="5" r="1.7" fill="var(--pa)" />
      <circle cx="15" cy="15" r="1.7" fill="var(--pa)" />
    </pattern>
    <rect width={w} height={h} fill={`url(#${id}-dots)`} opacity=".6" />
  </>
);
const gingham = ({ w, h, id }) => (
  <>
    <pattern id={`${id}-check`} width="16" height="16" patternUnits="userSpaceOnUse">
      <path d="M0 0h8v16H0z" fill="var(--pa)" opacity=".4" />
      <path d="M0 0h16v8H0z" fill="var(--pa)" opacity=".4" />
    </pattern>
    <path fillRule="evenodd" d={`M0 0H${w}V${h}H0ZM16 16V${h - 16}H${w - 16}V16Z`} fill={`url(#${id}-check)`} />
    <rect x="16" y="16" width={w - 32} height={h - 32} rx="2" fill="none" stroke="var(--pa)" strokeWidth="1.5" />
  </>
);
const airmail = ({ w, h, id }) => (
  <>
    <pattern id={`${id}-air`} width="46" height="46" patternUnits="userSpaceOnUse" patternTransform="skewX(-32)">
      <path d="M0 0h14v46H0z" fill="var(--pa)" />
      <path d="M23 0h14v46H23z" fill="var(--pb)" />
    </pattern>
    <path fillRule="evenodd" d={`M0 0H${w}V${h}H0ZM10 10V${h - 10}H${w - 10}V10Z`} fill={`url(#${id}-air)`} />
  </>
);
const Bloom = ({ x, y, k = 1, petal = "var(--pc)", heart = "var(--pa)", turn = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${k})`}>
    {[0, 72, 144, 216, 288].map((r) => (
      <ellipse key={r} cy="-6" rx="3.6" ry="4.8" transform={`rotate(${r})`} fill={petal} />
    ))}
    <circle r="2.5" fill={heart} />
  </g>
);
const petals = ({ w, h }) => (
  <>
    <g transform={`translate(${w - 92} 0) scale(.84)`}>
      <path d="M112 12C92 18 78 32 72 54M94 21c-4-8-12-10-20-8 4 8 12 11 20 8ZM82 34c4-1 13 1 16 9-8 2-14-1-16-9ZM75 48c-6-7-14-7-21-3 5 7 13 9 21 3Z" fill="var(--pb)" stroke="var(--pb)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fillOpacity=".9" />
      <path d="M112 12C92 18 78 32 72 54" {...line("var(--pb)", 2.2)} />
      <Bloom x={70} y={62} k={1.5} />
      <Bloom x={99} y={52} k={1.1} />
      <path d="M44 26c-6-3-8-9-5-15 7 2 9 9 5 15ZM101 84c5-5 11-5 16-1-4 6-11 6-16 1Z" fill="var(--pa)" />
    </g>
    <g transform={`translate(${w * 0.38} ${h - 42})`}>
      <path d="M18 24c-7-2-10-8-8-14 8 1 11 7 8 14ZM92 30c-2-7 2-12 9-13 1 7-3 12-9 13Z" fill="var(--pa)" />
      <path d="M46 34c4-8 11-11 19-9-3 8-11 12-19 9ZM46 34c-3-6-9-8-15-6 3 6 9 9 15 6Z" fill="var(--pb)" />
    </g>
  </>
);

// ---------- round 3 ----------

/** Laid paper: the mould's fine lines, its chain lines, and a maker's mark you see against the light. */
const laid = ({ w, h, id }) => (
  <>
    <pattern id={`${id}-laid`} width="50" height="4.6" patternUnits="userSpaceOnUse">
      <path d="M0 .6H50" stroke="var(--pa)" strokeWidth="1" opacity=".62" />
    </pattern>
    <rect width={w} height={h} fill={`url(#${id}-laid)`} />
    <path d={range(8).map((i) => `M${16 + i * 50} 0V${h}`).join("")} stroke="var(--pb)" strokeWidth="1" opacity=".34" />
    <g transform={`translate(${w * 0.42} ${h - 58}) scale(.8)`} opacity=".5" {...line("var(--pb)", 1.6)}>
      <circle r="35" />
      <circle r="30" strokeWidth=".9" />
      <path d={HEART} transform="translate(0 4) scale(1.5)" />
      <path d="M-14-15q4-7 9-3 1.5 1.2 1.5 3M14-15q-4-7-9-3-1.5 1.2-1.5 3M0-14v-8" />
      <path d="M-18 14q9 7 18 7t18-7" strokeWidth="1.1" />
    </g>
    <path d={`M12 12H${w - 12}V${h - 12}H12Z`} fill="none" stroke="var(--pb)" strokeWidth="1" opacity=".55" />
  </>
);

/** A thin double rule with folded corners, and the two of them, interlaced, at its head. */
function notched(x, y, w, h, c) {
  return `M${x + c} ${y}H${x + w - c}a${c} ${c} 0 0 0 ${c} ${c}V${y + h - c}a${c} ${c} 0 0 0 ${-c} ${c}H${x + c}a${c} ${c} 0 0 0 ${-c} ${-c}V${y + c}a${c} ${c} 0 0 0 ${c} ${-c}Z`;
}
const Laurel = ({ side = 1 }) => (
  <g transform={`scale(${side} 1)`}>
    <path d="M4 31C22 28 33 14 32-6" {...line("var(--pb)", 1.3)} />
    {[[13, 28, 24], [22, 22.5, 4], [28.5, 14, -18], [32, 4, -36]].map(([x, y, r], i) => (
      <g key={i} transform={`translate(${x} ${y}) rotate(${r})`} fill="var(--pb)">
        <path d="M0 0C4-1 8-5 8-10 3-10 0-6 0 0Z" />
        <path d="M0 0C-5 .5-9-2-11-6-6-8-2-5 0 0Z" opacity=".8" />
      </g>
    ))}
  </g>
);
const monogram = ({ w, h, pair }) => (
  <>
    <path d={notched(10, 10, w - 20, h - 20, 13)} fill="none" stroke="var(--pa)" strokeWidth="1.5" />
    <path d={notched(15, 15, w - 30, h - 30, 13)} fill="none" stroke="var(--pb)" strokeWidth=".9" />
    <g transform={`translate(${w / 2} 58)`}>
      <Laurel />
      <Laurel side={-1} />
      <g className="sheet-monogram" textAnchor="middle">
        <text x="-7" y="11" fill="var(--pb)">{(pair?.[0] || "a").toUpperCase()}</text>
        <text x="8" y="17" fill="var(--pa)">{(pair?.[1] || "b").toUpperCase()}</text>
      </g>
      <path d={HEART} transform="translate(0 32) scale(.4)" fill="var(--pa)" />
    </g>
  </>
);

/** One red thread sewn down the margin; at the top it lets go, draws a heart and ends in its needle. */
const thread = ({ w, h }) => (
  <>
    <path d={`M24 ${h - 16}V74`} fill="none" stroke="var(--pa)" strokeWidth="2.2" strokeDasharray="13 8" strokeLinecap="round" />
    <path d={`M24 ${h - 16}V74`} fill="none" stroke="var(--pc)" strokeWidth="1" strokeDasharray="1.5 19.5" strokeDashoffset="-17" strokeLinecap="round" opacity=".7" />
    <path d={`M24 66C24 44 40 32 66 32H${w - 128}C${w - 104} 32 ${w - 98} 44 ${w - 86} 50C${w - 70} 58 ${w - 62} 44 ${w - 70} 36C${w - 76} 30 ${w - 84} 34 ${w - 85} 42C${w - 86} 32 ${w - 96} 28 ${w - 101} 35C${w - 107} 45 ${w - 94} 56 ${w - 84} 64C${w - 74} 56 ${w - 62} 30 ${w - 44} 26`} {...line("var(--pa)", 2)} />
    <g transform={`translate(${w - 44} 26) rotate(-16)`}>
      <path d="M-3-2.6 27-.7a.8.8 0 0 1 0 1.6L-3 2.6a2.6 2.6 0 0 1 0-5.2Z" fill="var(--p)" stroke="var(--pm)" strokeWidth="1.2" />
      <path d="M-2 0h5" stroke="var(--pa)" strokeWidth="1.6" strokeLinecap="round" />
    </g>
  </>
);

/** A fern from a walk, pressed and taped into the margin like in a botanist's book. */
function Frond({ tall = 250, n = 15 }) {
  const at = (t) => [R(16 * Math.sin(t * 1.9)), R(-tall * t)];
  return (
    <g>
      <path d={`M0 0${range(12).map((i) => `L${at((i + 1) / 12).join(" ")}`).join("")}`} {...line("var(--pb)", 1.8)} />
      {range(n).map((i) => {
        const t = 0.13 + (i / n) * 0.86;
        const [x, y] = at(t);
        const size = (1 - Math.abs(t - 0.36) * 1.3) * 27 + 3;
        const lean = 24 + t * 34;
        const leaf = `M0 0C${R(size * 0.25)} ${R(-size * 0.24)} ${R(size * 0.7)} ${R(-size * 0.22)} ${R(size)} 0 ${R(size * 0.7)} ${R(size * 0.17)} ${R(size * 0.25)} ${R(size * 0.2)} 0 0Z`;
        return (
          <g key={i} transform={`translate(${x} ${y})`} fill={i % 3 === 1 ? "var(--pb)" : "var(--pa)"}>
            <path d={leaf} transform={`rotate(${-lean})`} />
            <path d={leaf} transform={`scale(-1 1) rotate(${-lean - 4})`} />
          </g>
        );
      })}
    </g>
  );
}
const fern = ({ w, h }) => {
  const foot = Math.min(h - 34, 392);
  return (
    <>
      <rect x="10" y="10" width={w - 20} height={h - 20} fill="none" stroke="var(--pd)" strokeWidth="1.2" />
      <g transform={`translate(42 ${foot}) rotate(2)`}>
        <Frond />
      </g>
      <g transform={`translate(42 ${foot - 14}) rotate(-7)`}>
        <rect x="-19" y="-7" width="38" height="13" fill="var(--pc)" opacity=".92" />
        <path d="M-19-7v13M19-7v13" stroke="var(--pl)" strokeWidth="1" strokeDasharray="1.5 1.5" opacity=".6" />
      </g>
      <path d={`M${w - 94} ${h - 28}h62M${w - 80} ${h - 22}h48`} stroke="var(--pd)" strokeWidth="1.4" strokeLinecap="round" />
    </>
  );
};

/** A meadow in June, at the foot of the page. */
function meadow({ w, h }) {
  const stems = range(34).map((i) => {
    const x = 6 + (i / 33) * (w - 12) + (rnd(i) - 0.5) * 9;
    const edge = Math.abs(x / w - 0.5) * 2;
    return { i, x: R(x), tall: R(24 + edge * 44 + rnd(i, 2) * 22), bend: R((rnd(i, 3) - 0.5) * 18), kind: ["grass", "poppy", "grass", "corn", "grass", "wheat", "daisy"][i % 7] };
  });
  return (
    <>
      <path d={`M0 ${h}V${h - 15}Q${w * 0.25} ${h - 26} ${w * 0.5} ${h - 13}T${w} ${h - 18}V${h}Z`} fill="var(--pa)" opacity=".32" />
      {stems.map(({ i, x, tall, bend, kind }) => {
        const top = [x + bend, h - tall];
        const stem = `M${x} ${h}Q${R(x - bend * 0.3)} ${R(h - tall * 0.55)} ${R(top[0])} ${R(top[1])}`;
        return (
          <g key={i}>
            <path d={stem} {...line("var(--pa)", kind === "grass" ? 2 : 1.5)} />
            {kind === "grass" && <path d={`M${x} ${h}Q${R(x + bend * 0.8)} ${R(h - tall * 0.4)} ${R(x - bend * 0.8)} ${R(h - tall * 0.7)}`} {...line("var(--pa)", 1.5)} />}
            {kind === "poppy" && (
              <g transform={`translate(${R(top[0])} ${R(top[1])}) rotate(${bend * 2})`}>
                <path d="M-9-2C-10-9-4-11 0-8 4-11 10-9 9-2 7 4-7 4-9-2Z" fill="var(--pb)" />
                <path d="M-6.5-3C-4 0 4 0 6.5-3" {...line("var(--pk)", 1)} opacity=".35" />
              </g>
            )}
            {kind === "corn" && (
              <g transform={`translate(${R(top[0])} ${R(top[1])})`} fill="var(--pc)">
                {[-56, -28, 0, 28, 56].map((r) => (
                  <path key={r} d="M0 1C-2.5-3-3-8-1.8-10L0-8.5 1.8-10C3-8 2.5-3 0 1Z" transform={`rotate(${r})`} />
                ))}
                <path d="M-2.5 0h5L1.5 5h-3Z" fill="var(--pa)" />
              </g>
            )}
            {kind === "daisy" && <Bloom x={R(top[0])} y={R(top[1])} k={0.86} petal="var(--p)" heart="var(--pd)" turn={i * 9} />}
            {kind === "wheat" && (
              <g transform={`translate(${R(top[0])} ${R(top[1])}) rotate(${bend * 1.6})`} fill="var(--pd)">
                {[0, 5, 10].map((y) => (
                  <path key={y} d={`M0 ${y}C-4 ${y - 1}-5 ${y - 5}-4 ${y - 7} 0 ${y - 5} 0 ${y}ZM0 ${y}C4 ${y - 1} 5 ${y - 5} 4 ${y - 7} 0 ${y - 5} 0 ${y}Z`} />
                ))}
                <path d="M0-5C-2-7-1.5-10 0-12 1.5-10 2-7 0-5Z" />
              </g>
            )}
          </g>
        );
      })}
      <g transform={`translate(${w - 44} 27) scale(.86)`}>
        <path d="M0 0C-3-9-14-11-14-3-14 3-5 3 0 0ZM0 0C3-9 13-11 13-4 13 2 5 3 0 0Z" fill="var(--pd)" />
        <path d="M0 0C-3 1-8 6-5 9-2 10 0 5 0 0ZM0 0C3 1 8 5 5 9 2 10 0 5 0 0Z" fill="var(--pb)" opacity=".85" />
        <path d="M0-4V6M0-4q-2-4-5-5M0-4q2-4 5-5" {...line("var(--pk)", 1.3)} />
      </g>
      <path d={`M${w - 62} 32q-12 9-27 1-13-6-25 1`} fill="none" stroke="var(--pl)" strokeWidth="1.3" strokeDasharray=".5 5" strokeLinecap="round" />
    </>
  );
}

/** The night, with a gold margin: the moon, a few stars that belong together, and one lit window under the hills. */
const starry = ({ w, h }) => (
  <>
    <path d={`M0 ${h}V${h - 46}Q70 ${h - 84} 146 ${h - 52}T290 ${h - 58} ${w} ${h - 74}V${h}Z`} fill="var(--pd)" />
    <path d={`M0 ${h}V${h - 26}Q90 ${h - 52} 190 ${h - 28}T${w} ${h - 38}V${h}Z`} fill="var(--pb)" />
    <g transform={`translate(${w - 92} ${h - 36})`}>
      <path d="M-11 6V-6L0-15 11-6V6Z" fill="var(--pb)" stroke="var(--pd)" strokeWidth="1" />
      <path d="M-4-4h8v7h-8Z" fill="var(--pa)" />
      <path d="M0-4v7M-4-.5h8" stroke="var(--pb)" strokeWidth="1" />
    </g>
    <path transform={`translate(${w - 58} 56)`} d="M4-21A21 21 0 1 0 19 10 17 17 0 0 1 4-21Z" fill="var(--pa)" />
    {range(Math.min(60, Math.round(h / 17))).map((i) => {
      const x = 22 + rnd(i, 5) * (w - 44);
      const y = 24 + (i / Math.min(60, Math.round(h / 17))) * (h - 120) + rnd(i, 6) * 14;
      const edge = x < 34 || x > w - 34 || y < 34;
      return x > w - 96 && y < 90 ? null : <circle key={i} cx={R(x)} cy={R(y)} r={R(edge ? 1.7 : 0.9 + rnd(i, 7) * 0.5)} fill="var(--pc)" opacity={edge ? 0.95 : 0.3} />;
    })}
    <g>
      <path d="M30 34 62 26 88 40 121 30" fill="none" stroke="var(--pa)" strokeWidth=".9" opacity=".55" />
      {[[30, 34, 1], [62, 26, 1.3], [88, 40, 1], [121, 30, 1.5]].map(([x, y, k]) => (
        <path key={x} transform={`translate(${x} ${y}) scale(${k})`} d="M0-5C.7-1.5 1.5-.7 5 0 1.5.7.7 1.5 0 5-.7 1.5-1.5.7-5 0-1.5-.7-.7-1.5 0-5Z" fill="var(--pa)" />
      ))}
    </g>
    <rect x="11" y="11" width={w - 22} height={h - 22} rx="3" fill="none" stroke="var(--pa)" strokeWidth="1.3" opacity=".85" />
  </>
);

/** From the library: its books, its red rule, and the stamp of the day it's due. */
const library = ({ w, h }) => (
  <>
    <g transform="translate(26 20)">
      <path d="M2 27h42v9H2a4.5 4.5 0 0 1 0-9Z" fill="var(--pb)" />
      <path d="M3 29.5h39M3 33.5h39" stroke="var(--p2)" strokeWidth="1.2" />
      <path d="M8 17h40a4.5 4.5 0 0 1 0 9H8Z" fill="var(--pa)" />
      <path d="M10 19.5h36M10 23.5h36" stroke="var(--p2)" strokeWidth="1.2" />
      <path d="M6 7.5h34v9H6a4.5 4.5 0 0 1 0-9Z" fill="var(--pc)" />
      <path d="M7 10h31M7 14h31" stroke="var(--p2)" strokeWidth="1.2" />
      <path d="M31 16.5v13l-3-3-3 3v-13Z" fill="var(--pa)" />
    </g>
    <text x={w - 26} y="37" textAnchor="end" className="sheet-print sheet-print--caps" fill="var(--pb)">from our library</text>
    <text x={w - 26} y="54" textAnchor="end" className="sheet-print" fill="var(--pm)">to be kept as long as you like</text>
    <path d={`M0 66H${w}M0 70H${w}`} stroke="var(--pa)" strokeWidth="1.3" />
    <path d={`M12 0V${h}`} stroke="var(--pa)" strokeWidth="1.3" opacity=".55" />
    <circle cx={w / 2} cy={h - 20} r="7.5" fill="var(--pl)" opacity=".42" />
    <circle cx={w / 2} cy={h - 20.8} r="7" fill="var(--ground, #fff8f3)" />
    <g transform={`translate(${w - 66} ${h - 46}) rotate(-13)`} opacity=".72">
      <rect x="-37" y="-16" width="74" height="32" rx="4" fill="none" stroke="var(--pa)" strokeWidth="1.7" />
      <text y="-2.5" textAnchor="middle" className="sheet-print sheet-print--caps" fill="var(--pa)">due back</text>
      <text y="11" textAnchor="middle" className="sheet-print sheet-print--stamp" fill="var(--pa)">never</text>
    </g>
  </>
);

/** The sea at the foot of the page, and two paper boats on one thread. */
const waves = (w, y, r, shift) => {
  const n = Math.ceil(w / (r * 2)) + 2;
  return `M${-r * 2 + shift} ${y}${range(n).map(() => `a${r} ${r * 0.72} 0 0 0 ${r * 2} 0`).join("")}`;
};
const Boat = ({ flag }) => (
  <>
    <path d="M-17 0H17L10 10H-10Z" fill="var(--p2)" stroke="var(--pd)" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M0-20 12 0H-12Z" fill="var(--p2)" stroke="var(--pd)" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M0-20V0" stroke="var(--pd)" strokeWidth="1" />
    <path d="M0-20 0-27 7-24.5 0-22Z" fill={flag} />
  </>
);
const sea = ({ w, h, id }) => (
  <>
    <clipPath id={`${id}-sea`}>
      <rect width={w} height={h} />
    </clipPath>
    <g clipPath={`url(#${id}-sea)`}>
      <path d={`${waves(w, h - 44, 15, 0)}V${h}H-30Z`} fill="var(--pa)" opacity=".55" />
      <g transform={`translate(96 ${h - 50}) rotate(-5)`}>
        <Boat flag="var(--pc)" />
      </g>
      <g transform={`translate(${w - 102} ${h - 52}) rotate(4) scale(.86)`}>
        <Boat flag="var(--pb)" />
      </g>
      <path d={`M112 ${h - 47}C${w * 0.4} ${h - 30} ${w * 0.56} ${h - 33} ${w - 116} ${h - 48}`} {...line("var(--pc)", 1.3)} />
      <path d={`${waves(w, h - 28, 15, 12)}V${h}H-30Z`} fill="var(--pb)" opacity=".5" />
      <path d={waves(w, h - 28, 15, 12)} {...line("var(--pb)", 1.5)} />
      <path d={`${waves(w, h - 13, 15, 0)}V${h}H-30Z`} fill="var(--pb)" opacity=".75" />
      <path d={waves(w, h - 44, 15, 0)} {...line("var(--pb)", 1.3)} />
    </g>
    <g {...line("var(--pb)", 1.5)} opacity=".85">
      <path d={`M${w - 78} 24q5-6 9 0 4-6 9 0`} />
      <path d={`M${w - 46} 36q4-5 7 0 3-5 7 0`} />
      <path d={`M${w - 104} 35q3-4 6 0 3-4 6 0`} />
    </g>
  </>
);

/** The first snow: firs, a small red house, and a line of footprints for two. */
const Fir = ({ x, y, k = 1, tone = "var(--pb)" }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <path d="M-2 0h4v-7h-4Z" fill="var(--pm)" />
    <path d="M0-46 9-30H5L13-17H7L17-4H-17L-7-17H-13L-5-30H-9Z" fill={tone} />
    <path d="M0-46 5-37Q0-33-5-37ZM-9.5-22.5-13-17H-7ZM12.5-10 17-4H8Z" fill="var(--p2)" />
  </g>
);
const snow = ({ w, h }) => (
  <>
    <path d={`M0 ${h}V${h - 40}Q${w * 0.22} ${h - 64} ${w * 0.5} ${h - 36}T${w} ${h - 46}V${h}Z`} fill="var(--pa)" opacity=".7" />
    <Fir x={34} y={h - 42} k={1.12} />
    <Fir x={62} y={h - 38} k={0.78} tone="var(--pd)" />
    <Fir x={w - 30} y={h - 38} k={1.25} />
    <Fir x={w - 62} y={h - 34} k={0.86} tone="var(--pd)" />
    <g transform={`translate(${w - 104} ${h - 31})`}>
      <path d="M-15 2V-13L0-25 15-13V2Z" fill="var(--pc)" />
      <path d="M-19-11 0-27 19-11 15-9 0-21-15-9Z" fill="var(--p2)" stroke="var(--pa)" strokeWidth="1" />
      <path d="M-4 2V-8h8V2ZM8-9h4v5H8Z" fill="var(--p2)" />
      <path d="M8-23v-8h4v11" fill="var(--pc)" />
      <path d="M10-35q-4-4 0-8t0-8" {...line("var(--pl)", 1.5)} opacity=".7" />
    </g>
    <path d={`M0 ${h}V${h - 20}Q${w * 0.3} ${h - 40} ${w * 0.6} ${h - 20}T${w} ${h - 24}V${h}Z`} fill="var(--p2)" />
    <path d={`M0 ${h - 20}Q${w * 0.3} ${h - 40} ${w * 0.6} ${h - 20}T${w} ${h - 24}`} {...line("var(--pa)", 1.5)} />
    {range(9).map((i) => (
      <g key={i} fill="var(--pl)" opacity=".75" transform={`translate(${R(112 + i * 17)} ${R(h - 14 + Math.sin(i * 0.8) * 3)})`}>
        <ellipse rx="2.4" ry="1.3" cy={i % 2 ? -3 : 0} />
        <ellipse rx="2" ry="1.1" cx="6" cy={i % 2 ? 4 : 7} />
      </g>
    ))}
    {range(18).map((i) => {
      const side = i % 2 ? w - 8 - rnd(i) * 22 : 8 + rnd(i) * 18;
      return <circle key={i} cx={R(i < 6 ? 30 + rnd(i, 4) * (w - 60) : side)} cy={R(i < 6 ? 8 + rnd(i, 3) * 18 : 30 + ((i - 6) / 12) * (h - 130))} r={R(1.7 + rnd(i, 2) * 1.5)} fill="var(--pa)" />;
    })}
  </>
);

/** A gilded programme from the thirties: fans in the corners, a line that steps. */
const Fan = () => (
  <g {...line("var(--pa)", 1.5)}>
    {[46, 36, 26].map((r) => (
      <path key={r} d={`M${r} 0A${r} ${r} 0 0 1 0 ${r}`} />
    ))}
    {[15, 30, 45, 60, 75].map((a) => (
      <path key={a} d={`M${R(14 * Math.cos((a * Math.PI) / 180))} ${R(14 * Math.sin((a * Math.PI) / 180))}L${R(46 * Math.cos((a * Math.PI) / 180))} ${R(46 * Math.sin((a * Math.PI) / 180))}`} />
    ))}
    <path d="M0 0H15A15 15 0 0 1 0 15Z" fill="var(--pc)" stroke="none" />
    <circle cx="5.5" cy="5.5" r="2" fill="var(--pa)" stroke="none" />
  </g>
);
const deco = ({ w, h }) => (
  <>
    <path d={`M60 12H${w - 60}M12 60V${h - 60}M${w - 12} 60V${h - 60}M60 ${h - 12}H${w - 60}`} stroke="var(--pa)" strokeWidth="2.2" />
    <path d={`M66 17H${w - 66}M17 66V${h - 66}M${w - 17} 66V${h - 66}M66 ${h - 17}H${w - 66}`} stroke="var(--pb)" strokeWidth=".9" />
    <g transform="translate(12 12)"><Fan /></g>
    <g transform={`translate(${w - 12} 12) scale(-1 1)`}><Fan /></g>
    <g transform={`translate(12 ${h - 12}) scale(1 -1)`}><Fan /></g>
    <g transform={`translate(${w - 12} ${h - 12}) scale(-1 -1)`}><Fan /></g>
    <g transform={`translate(${w / 2} 14.5)`}>
      <path d="M0-7 7 0 0 7-7 0Z" fill="var(--pc)" />
      <path d="M-26 0h14M12 0h14" stroke="var(--pc)" strokeWidth="2" strokeLinecap="round" />
    </g>
    <path transform={`translate(${w / 2} ${h - 14.5})`} d="M0-7 7 0 0 7-7 0Z" fill="var(--pc)" />
  </>
);

/** An old map: hills in thin rings, a river, and a dotted way from one heart to the other. */
const map = ({ w, h }) => {
  const ticks = (len) => range(Math.floor(len / 24));
  return (
    <>
      <g {...line("var(--pa)", 1.3)} opacity=".8">
        {[[72, h * 0.3], [w - 84, h * 0.66]].map(([x, y], k) => (
          <g key={k} transform={`translate(${x} ${R(y)})`}>
            {[1, 1.55, 2.15, 2.9].map((s) => (
              <path key={s} transform={`scale(${s})`} strokeWidth={1.3 / s} d="M-18 2C-20-9-8-15 3-13 15-12 22-4 18 5 14 14 1 15-7 12-14 10-17 8-18 2Z" />
            ))}
          </g>
        ))}
      </g>
      <path d={`M${w * 0.62} 14C${w * 0.5} ${h * 0.16} ${w * 0.78} ${h * 0.26} ${w * 0.6} ${h * 0.42}S${w * 0.24} ${h * 0.6} ${w * 0.4} ${h * 0.78} ${w * 0.3} ${h * 0.92} ${w * 0.32} ${h - 14}`} {...line("var(--pd)", 5)} opacity=".5" />
      <path d={`M44 ${h - 52}C96 ${h - 104} 70 ${h - 190} 176 ${R(h * 0.5)}S${w - 96} 116 ${w - 38} 50`} fill="none" stroke="var(--pb)" strokeWidth="1.8" strokeDasharray=".5 7" strokeLinecap="round" opacity=".75" />
      <path transform={`translate(44 ${h - 44}) scale(.95)`} d={HEART} fill="var(--pc)" />
      <path transform={`translate(${w - 36} 36) scale(.95)`} d={HEART} fill="var(--pc)" />
      <g transform={`translate(${w - 46} ${h - 48})`}>
        <circle r="19" {...line("var(--pb)", 1.2)} />
        <path d="M0-25 4.5-4.5 25 0 4.5 4.5 0 25-4.5 4.5-25 0-4.5-4.5Z" fill="var(--p2)" stroke="var(--pb)" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M0-25V0L4.5-4.5ZM25 0H0L4.5 4.5ZM0 25V0L-4.5 4.5ZM-25 0H0L-4.5-4.5Z" fill="var(--pb)" />
      </g>
      <path fillRule="evenodd" d={`M0 0H${w}V${h}H0ZM9 9V${h - 9}H${w - 9}V9Z`} fill="var(--pa)" />
      <path d={ticks(w).map((i) => `M${i * 24 + 6} 4.5h12M${i * 24 + 6} ${R(h - 4.5)}h12`).join("") + ticks(h).map((i) => `M4.5 ${i * 24 + 6}v12M${w - 4.5} ${i * 24 + 6}v12`).join("")} stroke="var(--pb)" strokeWidth="3.4" opacity=".62" />
      <rect x="9" y="9" width={w - 18} height={h - 18} fill="none" stroke="var(--pb)" strokeWidth="1" />
    </>
  );
};

/** Music paper: the first bar of your song above, the last below. */
const Stave = ({ w }) => <path d={range(5).map((i) => `M20 ${i * 7}H${w - 20}`).join("")} stroke="var(--pa)" strokeWidth="1.1" />;
const Note = ({ x, y, up = true, tone = "var(--pb)", flag = false, open = false }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse rx="4.7" ry="3.5" transform="rotate(-20)" fill={open ? "var(--p2)" : tone} stroke={tone} strokeWidth="1.5" />
    <path d={up ? "M4.2-1V-25" : "M-4.2 1V25"} stroke={tone} strokeWidth="1.5" strokeLinecap="round" />
    {flag && <path d={up ? "M4.2-25q8 5 5 14" : "M-4.2 25q8-5 5-14"} {...line(tone, 1.7)} />}
  </g>
);
const music = ({ w, h }) => (
  <>
    <g transform="translate(0 28)">
      <Stave w={w} />
      <path d="M36 40C30 42 27 36 32 34M34 38C39 38 40 34 39 28L34-4C33-12 41-14 41-7 41 2 27 6 27 17 27 25 42 27 43 18 44 10 33 9 33 16 33 19 35 20 37 20" {...line("var(--pb)", 1.9)} />
      <Note x={76} y={21} />
      <Note x={108} y={14} flag />
      <path d="M151.2 6.5V-14M176.2 3V-17M151.2-14 176.2-17" stroke="var(--pb)" strokeWidth="1.5" />
      <path d="M151.2-14 176.2-17v4L151.2-10Z" fill="var(--pb)" />
      <ellipse cx="147" cy="7.5" rx="4.7" ry="3.5" transform="rotate(-20 147 7.5)" fill="var(--pb)" />
      <ellipse cx="172" cy="4" rx="4.7" ry="3.5" transform="rotate(-20 172 4)" fill="var(--pb)" />
      <path d={`M204 0V28`} stroke="var(--pa)" strokeWidth="1.3" />
      <Note x={232} y={10.5} up={false} />
      <path transform="translate(262 18) scale(.6)" d={HEART} fill="var(--pc)" />
      <path d="M266.7 16V-6" stroke="var(--pc)" strokeWidth="1.5" strokeLinecap="round" />
      <Note x={294} y={14} open />
      <path d={`M${w - 25} 0V28M${w - 20} 0V28`} stroke="var(--pa)" strokeWidth="1.3" />
    </g>
    <g transform={`translate(0 ${h - 56})`}>
      <Stave w={w} />
      <Note x={w - 96} y={14} open />
      <path d={`M${w - 108} 24q12 8 30 1`} {...line("var(--pb)", 1.3)} />
      <Note x={w - 66} y={14} open />
      <path d={`M${w - 30} 0V28`} stroke="var(--pb)" strokeWidth="1.3" />
      <path d={`M${w - 22} 0V28`} stroke="var(--pb)" strokeWidth="3.6" />
    </g>
  </>
);

const PRINT = { cream, lined, grid, dotted, gingham, airmail, petals, laid, monogram, thread, fern, meadow, starry, library, sea, snow, deco, map, music };

/** Where the words may lie on each: top, right, bottom, left. */
const PADS = {
  cream: [26, 28, 26, 28], lined: [26, 24, 24, 46], grid: [26, 28, 24, 28], dotted: [26, 28, 24, 28], deckle: [28, 28, 26, 28], gingham: [34, 32, 32, 32], airmail: [30, 30, 28, 30], petals: [26, 28, 34, 28],
  laid: [30, 32, 30, 32], monogram: [104, 34, 34, 34], thread: [76, 28, 26, 46], fern: [30, 28, 38, 84], meadow: [30, 32, 98, 32], starry: [64, 32, 92, 32], library: [84, 28, 66, 30], sea: [34, 32, 90, 32],
  snow: [34, 34, 98, 34], deco: [66, 36, 62, 36], map: [34, 34, 78, 34], music: [82, 30, 74, 30],
};
export const padOf = (paper) => PADS[paper] ?? PADS.cream;

/**
 * The sheet itself, for a box of `h` units (it is always SHEET wide): paper, print, edge. Draw it in an SVG of that
 * size. `pair`: the two first letters, for the monogram.
 */
export const LetterGround = drawnOnce(function LetterGround({ paper, h, id, pair }) {
  const w = SHEET;
  const Print = PRINT[paper];
  const torn = paper === "deckle" ? tornEdge(w, h) : null;
  return (
    <>
      <clipPath id={`${id}-sheet`}>
        {torn ? <path d={torn} /> : <rect width={w} height={h} rx="7" />}
      </clipPath>
      <g clipPath={`url(#${id}-sheet)`}>
        <rect width={w} height={h} fill="var(--p2)" />
        {Print && <Print w={w} h={h} id={id} pair={pair} />}
      </g>
      {torn ? <path d={torn} {...line("var(--pl)", 1.6)} /> : <rect x=".8" y=".8" width={w - 1.6} height={h - 1.6} rx="6.4" fill="none" stroke="var(--pl)" strokeWidth="1.6" />}
    </>
  );
});
