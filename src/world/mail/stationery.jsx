import { useId } from "react";
import { LETTER_FONTS, NOTE_FONTS, PAPERS, fontOf, noteFontOf } from "../../../shared/letters.js";
import "./stationery.css";
import "./papers/papers.css";
import { drawnOnce } from "./papers/drawn.js";

// Everything notes & letters is made of, drawn flat and crisp: the papers' prints on their envelopes, the wax seals,
// the "open when" tags, a little note as it lies in a list, and the two bundles that grow with every ten.
// The colours of each paper are CSS variables on `.stationery[data-paper]` (stationery.css), so an
// envelope, the letter in it and the writing sheet always match, in light and dark.

export const PAPER_KEYS = PAPERS.map((paper) => paper.key);
/** A letter's stationery: its own paper once it can be read, else the wrap it waits in. */
export const stockOf = (letter) => (letter.locked && letter.body == null ? "wrap" : PAPER_KEYS.includes(letter.paper) ? letter.paper : "cream");

// ---------- papers: each one's print, as an SVG pattern in the envelope's own units ----------

const PETALS = [
  [22, 44, 20, "petal"], [178, 38, -30, "flower"], [18, 92, -15, "flower"], [48, 122, 40, "sprig"], [92, 132, 80, "petal"], [136, 124, -12, "flower"], [182, 98, 10, "sprig"], [152, 82, 60, "petal"], [44, 78, -40, "sprig"], [100, 16, 15, "flower"], [60, 26, 70, "petal"], [140, 22, -20, "sprig"],
];

const thin = (stroke, strokeWidth = 1.3) => ({ fill: "none", stroke, strokeWidth, strokeLinecap: "round", strokeLinejoin: "round" });
const many = (n, draw) => Array.from({ length: n }, (_, i) => draw(i));
/** round 3: what each stationery's envelope wears, quieter than its sheet. */
const NEW_PRINTS = {
  laid: ({ w, h }) => <path d={many(Math.ceil(h / 5), (i) => `M0 ${i * 5 + 2}H${w}`).join("")} stroke="var(--pa)" strokeWidth="1" opacity=".7" />,
  monogram: ({ w, h }) => <path d={`M6 0V${h - 6}H${w - 6}V0M10 0V${h - 10}H${w - 10}V0`} {...thin("var(--pb)", 1)} />,
  thread: ({ w, h }) => <path d={`M8 0V${h - 8}H${w - 8}V0`} fill="none" stroke="var(--pa)" strokeWidth="1.8" strokeDasharray="7 5" strokeLinecap="round" />,
  fern: ({ w, h }) => (
    <g transform={`translate(${w - 20} ${h - 6}) rotate(-24)`}>
      <path d="M0 0V-62" {...thin("var(--pb)", 1.4)} />
      {many(8, (i) => {
        const s = 15 - i * 1.4;
        return <path key={i} d={`M0 ${-8 - i * 7}q${s * 0.6} ${-s * 0.5} ${s} ${-s * 0.15}q${-s * 0.5} ${s * 0.5} ${-s} ${s * 0.15}q${-s * 0.6} ${-s * 0.6} ${-s} ${-s * 0.2}q${s * 0.5} ${s * 0.5} ${s} ${s * 0.2}Z`} fill={i % 2 ? "var(--pb)" : "var(--pa)"} />;
      })}
    </g>
  ),
  meadow: ({ w, h }) =>
    many(17, (i) => {
      const x = 5 + i * (w / 16.4);
      const tall = 14 + ((i * 37) % 17) + Math.abs(i - 8) * 1.6;
      const lean = ((i * 53) % 9) - 4;
      return (
        <g key={i}>
          <path d={`M${x} ${h}Q${x} ${h - tall * 0.6} ${x + lean} ${h - tall}`} {...thin("var(--pa)", 1.4)} />
          {i % 3 !== 1 && <circle cx={x + lean} cy={h - tall} r="3.4" fill={["var(--pb)", "var(--pc)", "var(--pd)"][(i >> 1) % 3]} />}
        </g>
      );
    }),
  starry: ({ w, h }) => (
    <>
      <path d={`M0 ${h}V${h - 16}Q${w * 0.2} ${h - 34} ${w * 0.5} ${h - 17}T${w} ${h - 24}V${h}Z`} fill="var(--pd)" />
      {[[14, 26, 1.5], [30, 62, 1], [48, 84, 1.3], [64, 104, 1], [128, 98, 1.4], [150, 78, 1], [172, 52, 1.6], [176, 84, 1], [100, 88, 1]].map(([x, y, r]) => (
        <circle key={x} cx={(x / 188) * w} cy={(y / 114) * h} r={r} fill="var(--pc)" />
      ))}
    </>
  ),
  library: ({ w, h }) => <path d={`M0 ${h - 18}H${w}M0 ${h - 14}H${w}`} {...thin("var(--pa)", 1.3)} />,
  sea: ({ w, h }) =>
    [26, 15].map((up, k) => (
      <path key={up} d={`M${-8 - k * 9} ${h - up}${many(13, () => "a9 6.5 0 0 0 18 0").join("")}V${h}H-20Z`} fill={k ? "var(--pb)" : "var(--pa)"} opacity={k ? 0.75 : 0.8} />
    )),
  snow: ({ w, h }) => (
    <>
      <path d={`M0 ${h}V${h - 12}Q${w * 0.3} ${h - 26} ${w * 0.6} ${h - 11}T${w} ${h - 15}V${h}Z`} fill="var(--p2)" stroke="var(--pa)" strokeWidth="1.2" />
      {[[16, 1], [31, 0.7], [w - 15, 1.1], [w - 32, 0.75]].map(([x, k]) => (
        <path key={x} transform={`translate(${x} ${h - 12}) scale(${k})`} d="M0-32 7-20H4L10-10H5L12 0H-12L-5-10H-10L-4-20H-7Z" fill={k > 0.9 ? "var(--pb)" : "var(--pd)"} />
      ))}
      {[[22, 30], [44, 66], [70, 92], [116, 96], [146, 70], [168, 34], [92, 104]].map(([x, y]) => (
        <circle key={x} cx={(x / 188) * w} cy={(y / 114) * h * 0.8} r="1.8" fill="var(--pa)" />
      ))}
    </>
  ),
  deco: ({ w, h }) =>
    [0, 1].map((side) => (
      <g key={side} transform={side ? `translate(${w} ${h}) scale(-1 -1)` : `translate(0 ${h}) scale(1 -1)`} {...thin("var(--pa)", 1.3)}>
        <path d="M34 0A34 34 0 0 1 0 34M26 0A26 26 0 0 1 0 26M18 0A18 18 0 0 1 0 18M9.7 2.6 32.8 8.8M7 7 24 24M2.6 9.7 8.8 32.8" />
      </g>
    )),
  map: ({ w, h }) => (
    <>
      <path d={`M10 ${h - 12}C40 ${h - 40} 60 ${h - 8} 96 ${h - 26}S${w - 40} ${h - 10} ${w - 14} ${h - 44}`} fill="none" stroke="var(--pb)" strokeWidth="1.6" strokeDasharray=".5 5" strokeLinecap="round" />
      {[1, 1.7, 2.5].map((s) => (
        <path key={s} transform={`translate(28 ${h - 58}) scale(${s})`} {...thin("var(--pa)", 1.3 / s)} d="M-9 1C-10-5-4-8 2-7 8-6 11-2 9 3 7 7 0 8-4 6-7 5-9 4-9 1Z" />
      ))}
      <path transform={`translate(${w - 14} ${h - 48}) scale(.62)`} d={HEART} fill="var(--pc)" />
    </>
  ),
  music: ({ w, h }) => (
    <>
      <path d={many(5, (i) => `M0 ${h - 32 + i * 5}H${w}`).join("")} stroke="var(--pa)" strokeWidth="1" />
      {[[26, 12], [44, 9.5], [150, 14], [168, 7]].map(([x, y]) => (
        <g key={x} transform={`translate(${(x / 188) * w} ${h - 32 + y})`}>
          <ellipse rx="3.4" ry="2.5" transform="rotate(-20)" fill="var(--pb)" />
          <path d="M3-1V-16" stroke="var(--pb)" strokeWidth="1.3" />
        </g>
      ))}
    </>
  ),
};

/** The print of `paper` over a box of `w` × `h` (clip it yourself). */
export function PaperPrint({ paper, w = 200, h = 150, id }) {
  if (paper === "lined")
    return (
      <g className="print">
        <path d={Array.from({ length: Math.ceil(h / 13) }, (_, i) => `M0 ${8 + i * 13}H${w}`).join("")} stroke="var(--pa)" strokeWidth="1.2" />
        <path d={`M22 0V${h}`} stroke="var(--pb)" strokeWidth="1.4" />
      </g>
    );
  if (paper === "grid")
    return (
      <path
        className="print"
        d={Array.from({ length: Math.ceil(w / 11) }, (_, i) => `M${i * 11 + 5} 0V${h}`).join("") + Array.from({ length: Math.ceil(h / 11) }, (_, i) => `M0 ${i * 11 + 5}H${w}`).join("")}
        stroke="var(--pa)"
        strokeWidth="1"
      />
    );
  if (paper === "dotted")
    return (
      <>
        <pattern id={`${id}-dots`} width="14" height="14" patternUnits="userSpaceOnUse">
          <circle cx="3.5" cy="3.5" r="1.7" fill="var(--pa)" />
          <circle cx="10.5" cy="10.5" r="1.7" fill="var(--pa)" />
        </pattern>
        <rect className="print" width={w} height={h} fill={`url(#${id}-dots)`} />
      </>
    );
  if (paper === "gingham")
    return (
      <>
        <pattern id={`${id}-check`} width="12" height="12" patternUnits="userSpaceOnUse">
          <path d="M0 0h6v12H0z" fill="var(--pa)" opacity=".42" />
          <path d="M0 0h12v6H0z" fill="var(--pa)" opacity=".42" />
        </pattern>
        <path className="print" fillRule="evenodd" d={`M0 0H${w}V${h}H0ZM16 16V${h - 16}H${w - 16}V16Z`} fill={`url(#${id}-check)`} />
        <rect x="16" y="16" width={w - 32} height={h - 32} fill="none" stroke="var(--pa)" strokeWidth="1.2" />
      </>
    );
  if (paper === "airmail") {
    // Slanted red and blue bars all around: one dash of each, then paper.
    return (
      <>
        <pattern id={`${id}-air`} width="30" height="30" patternUnits="userSpaceOnUse" patternTransform="skewX(-32)">
          <path d="M0 0h9v30H0z" fill="var(--pa)" />
          <path d="M15 0h9v30h-9z" fill="var(--pb)" />
        </pattern>
        <path className="print" fillRule="evenodd" d={`M0 0H${w}V${h}H0ZM9 9V${h - 9}H${w - 9}V9Z`} fill={`url(#${id}-air)`} />
      </>
    );
  }
  if (paper === "petals")
    return (
      <g className="print">
        {PETALS.map(([x, y, r, kind], i) => (
          <g key={i} transform={`translate(${(x / 200) * w} ${(y / 150) * h}) rotate(${r}) scale(1.15)`}>
            {kind === "petal" && <path d="M0 8C-6 3-6-5 0-9 6-5 6 3 0 8Z" fill="var(--pa)" />}
            {kind === "sprig" && <path d="M0 10C-1 3 0-4 5-10M1 2C-5 1-8-3-8-7-3-7 1-4 1 2ZM2-2C6-1 10-3 11-7 6-8 2-6 2-2Z" fill="var(--pb)" stroke="var(--pb)" strokeWidth="1" strokeLinecap="round" />}
            {kind === "flower" && (
              <>
                {[0, 72, 144, 216, 288].map((a) => (
                  <ellipse key={a} cx="0" cy="-5" rx="2.8" ry="4" transform={`rotate(${a})`} fill="var(--pc)" />
                ))}
                <circle r="2" fill="var(--pb)" />
              </>
            )}
          </g>
        ))}
      </g>
    );
  if (paper === "deckle")
    return (
      <g className="print" stroke="var(--pa)" strokeWidth="1.3" strokeLinecap="round">
        {[[30, 22, 7, 2], [84, 12, 5, -3], [140, 28, 8, 1], [176, 60, 4, 5], [22, 78, 5, -4], [60, 112, 8, 2], [118, 98, 5, 4], [158, 124, 7, -2], [96, 60, 4, 3]].map(([x, y, a, b], i) => (
          <path key={i} d={`M${(x / 200) * w} ${(y / 150) * h}l${a} ${b}`} />
        ))}
      </g>
    );
  if (NEW_PRINTS[paper]) return <g className="print">{NEW_PRINTS[paper]({ w, h, id })}</g>;
  if (paper === "night")
    return (
      <g className="print" fill="var(--pa)">
        {[[34, 22, 1.6], [70, 44, 1], [120, 20, 1.2], [164, 40, 1.8], [40, 92, 1.1], [150, 100, 1.3], [96, 120, 1.7], [182, 84, 1]].map(([x, y, r], i) => (
          <circle key={i} cx={(x / 200) * w} cy={(y / 150) * h} r={r} />
        ))}
      </g>
    );
  return null;
}

// ---------- wax seals ----------

/** Real wax: a blob that ran a little further here than there, never a cog wheel. */
const WAX = (() => {
  const points = [];
  for (let i = 0; i < 72; i += 1) {
    const a = (i / 72) * Math.PI * 2;
    const r = 20.4 + 0.55 * Math.sin(3 * a + 0.6) + 0.75 * Math.sin(5 * a + 2.1) + 0.5 * Math.sin(8 * a + 1);
    points.push(`${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`);
  }
  return `M${points.join("L")}Z`;
})();
const HEART = "M0 8.4C-7.6 3.4-9.6-1.4-7.7-4.6-5.7-7.7-1.6-6.9 0-3.7 1.6-6.9 5.7-7.7 7.7-4.6 9.6-1.4 7.6 3.4 0 8.4Z";
const STAR = "M0-9 2.5-3.2 8.7-2.7 4 1.4 5.4 7.5 0 4.2-5.4 7.5-4 1.4-8.7-2.7-2.5-3.2Z";

/** round 3: seals with a shape and a wax of their own. The first seven stay the round ruby (or gold) drop they are. */
const lobes = (n, r, deep, turn = 0) => {
  const points = [];
  for (let i = 0; i < 96; i += 1) {
    const a = (i / 96) * Math.PI * 2;
    const at = r - deep + deep * Math.abs(Math.cos((n * (a + turn)) / 2)) ** 0.7 + 0.3 * Math.sin(3 * a + 1);
    points.push(`${(at * Math.cos(a)).toFixed(2)} ${(at * Math.sin(a)).toFixed(2)}`);
  }
  return `M${points.join("L")}Z`;
};
const OVAL = "M0-21.5C10.5-21.7 17.6-12.3 17.9-.6 18.2 11.4 10.8 21 .3 21.4-10.2 21.7-17.5 12-17.9.4-18.3-11.7-10.7-21.3 0-21.5Z";
const HEART_WAX = "M0 20.5C-6 17-22 7.5-21.5-6.5-21.2-15.5-12-20-4.8-15.3-2.5-13.8-1.3-12.2 0-10.2 1.5-12.5 3-14.2 5.3-15.5 12.5-19.5 21.3-15 21.5-6 21.8 8 6 17 0 20.5Z";
const HEXA = "M-2.5-21.2Q0-22.3 2.5-21.2L16.3-13.3Q18.6-12 18.7-9.3V9Q18.7 11.7 16.5 13.2L2.7 21Q0 22.3-2.7 21L-16.4 13.1Q-18.7 11.7-18.7 9V-9.1Q-18.7-11.9-16.3-13.3Z";
const SEAL_LOOK = {
  duo: { wax: "wine" },
  whole: { wax: "rose", cut: HEART_WAX },
  knot: { wax: "navy", cut: OVAL, turn: 90 },
  birds: { wax: "sky", cut: OVAL, turn: 90 },
  key: { wax: "forest" },
  clover: { wax: "moss", cut: lobes(4, 21.5, 4.5) },
  bee: { wax: "honey", cut: HEXA },
  shell: { wax: "coral", cut: lobes(12, 21, 2.2) },
  quill: { wax: "ink" },
  snowflake: { wax: "ice", cut: lobes(6, 21.5, 3.4) },
  sun: { wax: "lilac", cut: lobes(16, 21.2, 1.9) },
};
const press = { fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 1.9 };
/** Their pressed drawings, 20 units wide. */
const NEW_MOTIF = {
  duo: ({ pair }) => (
    <g className="wax__pair" textAnchor="middle">
      <text x="-3.8" y="4">{pair[0]}</text>
      <text x="4.6" y="9.5">{pair[1]}</text>
    </g>
  ),
  whole: () => <path d={HEART} transform="translate(0 -.5) scale(1.25)" {...press} strokeWidth="1.5" />,
  knot: () => (
    <g {...press} strokeWidth="2.1">
      <path d="M-13.5-3C-13.5-8-6.5-8.5-3.5-3.5L3.5 4C6.5 8.5 13.5 8 13.5 3" />
      <path d="M-13.5 3C-13.5 8-6.5 8.5-3.5 4L-1.3 1.7M1.3-1.2 3.5-3.5C6.5-8.5 13.5-8 13.5-3" />
      <path d="M-13.5-3V3M13.5-3V3" />
    </g>
  ),
  birds: () => (
    <g>
      <path d="M-1-1.5C-2.5-6.5-7.5-7.5-10-4.5L-13-3.7-10.5-2C-10.5 3-5 5.5-1.5 2.5Z" />
      <path d="M1-1.5C2.5-6.5 7.5-7.5 10-4.5L13-3.7 10.5-2C10.5 3 5 5.5 1.5 2.5Z" />
      <path d="M-13 7.5Q0 10.5 13 7.5" {...press} strokeWidth="1.7" />
      <path d={HEART} transform="translate(0 -9.5) scale(.42)" />
      <path d="M-8.3-3.8v.1M8.3-3.8v.1" stroke="var(--wax-in)" strokeWidth="1.8" strokeLinecap="round" />
    </g>
  ),
  key: () => (
    <g transform="rotate(38)">
      <path d="M0-2.5V11M0 6h4.5M0 10h3.5" {...press} strokeWidth="2.3" />
      <path fillRule="evenodd" d="M0-2C-6.2-6-7.4-9.7-5.8-12.2-4.3-14.5-1.2-13.8 0-11.4 1.2-13.8 4.3-14.5 5.8-12.2 7.4-9.7 6.2-6 0-2ZM0-5.5C2.9-7.6 3.8-9.3 3-10.5 2.2-11.6.6-11 0-9.5-.6-11-2.2-11.6-3-10.5-3.8-9.3-2.9-7.6 0-5.5Z" />
    </g>
  ),
  clover: () => (
    <g transform="translate(0 -1)">
      {[45, 135, 225, 315].map((r) => (
        <path key={r} transform={`rotate(${r}) translate(0 -5.2) scale(.62)`} d={HEART} />
      ))}
      <path d="M.5 1.5C1 6 3 9.5 6 11.5" {...press} strokeWidth="1.8" />
    </g>
  ),
  bee: () => (
    <g transform="rotate(-12)">
      <path d="M-2-4C-5-11-12-10-11-5.5-10-2-5-1.5-2-2.5ZM2-4C5-11 12-10 11-5.5 10-2 5-1.5 2-2.5Z" opacity=".78" />
      <path d="M0-5C5-5 6.5-1 6 3 5.5 8 2.5 11 0 12.5-2.5 11-5.5 8-6 3-6.5-1-5-5 0-5Z" />
      <path d="M-5.8 1.5q5.8 2.5 11.6 0M-5 6q5 2.3 10 0" stroke="var(--wax-in)" strokeWidth="2" fill="none" />
      <circle cy="-6.8" r="3" />
      <path d="M-1.2-9.3q-1-2.5-3.2-2.7M1.2-9.3q1-2.5 3.2-2.7" {...press} strokeWidth="1.3" />
    </g>
  ),
  shell: () => (
    <g transform="translate(0 -1)">
      <path d="M0 10.5C-3 10.5-4.5 9.5-4.3 7.8-9 5-12.5 0-11.3-3.5-10.7-5.5-8.7-5.8-7.7-5-7.7-7.6-5.5-9-3.5-8-2.8-10.5 2.8-10.5 3.5-8 5.5-9 7.7-7.6 7.7-5 8.7-5.8 10.7-5.5 11.3-3.5 12.5 0 9 5 4.3 7.8 4.5 9.5 3 10.5 0 10.5Z" />
      <path d="M0 6V-6M-3 6-5.5-3.5M3 6 5.5-3.5M-5 5-8.7-.5M5 5 8.7-.5" stroke="var(--wax-in)" strokeWidth="1.4" strokeLinecap="round" />
    </g>
  ),
  quill: () => (
    <g transform="rotate(8)">
      <path d="M8.5-12.5C1.5-12.5-5.5-7-6 2.5L-3.2 4C4 2.5 8.5-4 8.5-12.5Z" />
      <path d="M6-9.5C1-6-3.5 0-6.5 10.5" stroke="var(--wax-in)" strokeWidth="1.3" fill="none" strokeLinecap="round" />
      <path d="M-4.5 3.5-6.5 10.5" {...press} strokeWidth="1.9" />
      <path d="M-8.5 11.5Q0 8.5 8 11" {...press} strokeWidth="1.5" />
    </g>
  ),
  snowflake: () => (
    <g {...press} strokeWidth="1.7">
      {[0, 60, 120].map((r) => (
        <path key={r} transform={`rotate(${r})`} d="M0-12V12M-3.6-9.5 0-6.2 3.6-9.5M-3.6 9.5 0 6.2 3.6 9.5" />
      ))}
    </g>
  ),
  sun: () => (
    <g>
      <path d="M1.2-6.8A6.9 6.9 0 0 1 1.2 6.8 9.2 9.2 0 0 0 1.2-6.8Z" />
      <path fillRule="evenodd" d="M-1-6.9A6.9 6.9 0 1 0-1 6.9 10 10 0 0 0-1-6.9Z" />
      <path d="M-4.5-9.5-5.7-12M-8.7-6.5-11-8.2M-10.5-2-13.2-2.5M-10.5 2.5-13 3.3M-8.7 6.7-10.8 8.5M-4.5 9.5-5.5 12" {...press} strokeWidth="1.7" />
      <path d="M9.5-7.5v.1M12.5-1v.1M9.5 7v.1" {...press} strokeWidth="2.4" />
    </g>
  ),
};

/** What's pressed into the wax. `initial`: the writer's own letter; `pair`: both of theirs. */
function Motif({ seal, initial, pair }) {
  const New = NEW_MOTIF[seal];
  if (New) return <New pair={[(pair?.[0] || initial || "a").toLowerCase(), (pair?.[1] || "b").toLowerCase()]} />;
  if (seal === "star") return <path d={STAR} strokeLinejoin="round" stroke="currentColor" strokeWidth="1.4" />;
  if (seal === "moon") return <path d="M3.6-8.6A9 9 0 1 0 8.4 4 7.2 7.2 0 0 1 3.6-8.6Z" strokeLinejoin="round" stroke="currentColor" strokeWidth="1" />;
  if (seal === "flower")
    return (
      <>
        {[0, 72, 144, 216, 288].map((a) => (
          <ellipse key={a} cy="-5.2" rx="3.3" ry="4.3" transform={`rotate(${a})`} />
        ))}
        <circle r="2.3" fill="var(--wax-deep)" />
      </>
    );
  if (seal === "bow")
    return (
      <>
        <path d="M0-1C-3-6-9-7-9.5-3.5-10 0-5 2 0 .8 5 2 10 0 9.5-3.5 9-7 3-6 0-1Z" />
        <path d="M-1 .5-5 8.5M1 .5 5 8.5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        <circle r="2.3" fill="var(--wax-deep)" />
      </>
    );
  if (seal === "initial")
    return (
      <text y="6.3" textAnchor="middle" className="wax__initial">
        {initial || "x"}
      </text>
    );
  return <path d={HEART} />;
}

/** The seal's drawing alone, centred on 0,0 and 20 units in radius, for another SVG. */
export function WaxMark({ seal = "heart", initial = "", pair = null, date = null }) {
  const look = date ? null : SEAL_LOOK[seal];
  if (look) {
    const cut = look.cut ?? WAX;
    const turn = look.turn ? `rotate(${look.turn})` : undefined;
    return (
      <g className="wax" data-wax={look.wax}>
        <g transform="translate(0 1.7)">
          <path d={cut} transform={turn} fill="var(--wax-deep)" />
        </g>
        <path d={cut} transform={turn} fill="var(--wax)" />
        <g transform="scale(.76)">
          <path d={cut} transform={turn} fill="var(--wax-in)" />
          <path d={cut} transform={turn} fill="none" stroke="var(--wax-deep)" strokeWidth="1.5" opacity=".42" />
        </g>
        <path className="wax__shine" d={seal === "whole" ? "M-17.5-9.5A8 8 0 0 1-11.5-14.5" : look.cut === OVAL ? "M-17.5-6.5A19 14 0 0 1-9-13" : seal === "clover" ? "M-14-11.5A5.5 5.5 0 0 1-9.5-14.5" : "M-15.4-8.5A17.6 17.6 0 0 1-8.2-15.4"} fill="none" stroke="var(--wax-light)" strokeWidth="2.2" strokeLinecap="round" />
        <g fill="currentColor" className="wax__motif">
          <Motif seal={seal} initial={initial} pair={pair} />
        </g>
      </g>
    );
  }
  return (
    <g className="wax" data-wax={seal === "gold" || date ? "gold" : "ruby"}>
      <path d={WAX} fill="var(--wax-deep)" transform="translate(0 1.6)" />
      <path d={WAX} fill="var(--wax)" />
      <circle r="14.2" fill="var(--wax-in)" />
      <path d="M-13.2 5.2A14.2 14.2 0 0 1 5.2-13.2" fill="none" stroke="var(--wax-deep)" strokeWidth="1.3" strokeLinecap="round" opacity=".55" />
      <path className="wax__shine" d="M-15.6-8.6A18 18 0 0 1-8-15.8" fill="none" stroke="var(--wax-light)" strokeWidth="2.2" strokeLinecap="round" />
      {date ? (
        <g className="wax__date">
          <text y="-3.2" textAnchor="middle" className="wax__month">{date[0]}</text>
          <text y="8" textAnchor="middle" className="wax__day">{date[1]}</text>
        </g>
      ) : (
        <g fill="currentColor" className="wax__motif">
          <Motif seal={seal} initial={initial} />
        </g>
      )}
    </g>
  );
}

/** A seal on its own. */
export const WaxSeal = drawnOnce(function WaxSeal({ seal = "heart", initial = "", pair = null, date = null, size = 44, className = "", style }) {
  return (
    <svg className={`wax-seal ${className}`.trim()} viewBox="-23 -23 46 47" width={size} height={size} style={style} aria-hidden="true" focusable="false">
      <WaxMark seal={seal} initial={initial} pair={pair} date={date} />
    </svg>
  );
});

// ---------- "open when…": what each one is for ----------

const line = { fill: "none", stroke: "var(--tag-ink)", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round" };
const TOPIC = {
  sad: (
    <>
      <path d="M7 13.5a3.6 3.6 0 0 1 .3-7.2 4.8 4.8 0 0 1 9.2 1.2 3.1 3.1 0 0 1 .2 6Z" fill="var(--tag-blue)" />
      <path d="M7 13.5a3.6 3.6 0 0 1 .3-7.2 4.8 4.8 0 0 1 9.2 1.2 3.1 3.1 0 0 1 .2 6Z" {...line} />
      <path d="M9 17v1.6M13 16.5v3M16.5 17v1.6" {...line} />
    </>
  ),
  miss: (
    <>
      <circle cx="9" cy="12.5" r="5" fill="var(--tag-lilac)" />
      <circle cx="15.5" cy="12.5" r="5" fill="var(--tag-rose)" />
      <path d="M12.2 8.7a5 5 0 1 0 0 7.6M12.2 8.7a5 5 0 1 1 0 7.6" {...line} />
    </>
  ),
  stressed: (
    <>
      <path d="M12 20c0-4 .5-8 6.5-14C19 14 16 18 12 18M12 20C12 16 10.5 12.5 5.5 10 5 15.5 8 18 12 18" fill="var(--tag-green)" />
      <path d="M12 20c0-4 .5-8 6.5-14C19 14 16 18 12 18M12 20C12 16 10.5 12.5 5.5 10 5 15.5 8 18 12 18" {...line} />
    </>
  ),
  anxious: (
    <>
      <path d="M12.5 4 18.5 13H12.5ZM5.5 15.5h13.5l-2 4H8Z" fill="var(--tag-blue)" />
      <path d="M12.5 3.5V13M12.5 4 18.5 13H12.5M10 7 6.5 13H10M4.8 15.5h14.7l-2.2 4H7.2Z" {...line} />
    </>
  ),
  grumpy: (
    <>
      <circle cx="12" cy="12" r="7.5" fill="var(--tag-gold)" />
      <circle cx="12" cy="12" r="7.5" {...line} />
      <path d="M8 9.5l2.5 1.2M16 9.5l-2.5 1.2M9.5 16q2.5-2 5 0" {...line} />
    </>
  ),
  sick: (
    <>
      <path d="M4.5 12h15c0 4.5-3 7.5-7.5 7.5S4.5 16.5 4.5 12Z" fill="var(--tag-gold)" />
      <path d="M3.5 12h17M4.5 12c0 4.5 3 7.5 7.5 7.5s7.5-3 7.5-7.5M9 8.5c-1.2-1.3 1.2-2.2 0-4M14 8.5c-1.2-1.3 1.2-2.2 0-4" {...line} />
    </>
  ),
  happy: (
    <>
      <circle cx="12" cy="12" r="4.3" fill="var(--tag-gold)" />
      <circle cx="12" cy="12" r="4.3" {...line} />
      <path d="M12 3.5v1.6M12 18.9v1.6M3.5 12h1.6M18.9 12h1.6M6 6l1.1 1.1M16.9 16.9 18 18M6 18l1.1-1.1M16.9 7.1 18 6" {...line} />
    </>
  ),
  sleep: (
    <>
      <path d="M15.5 18.5A8 8 0 0 1 10.5 4.5a8 8 0 1 0 9 11 8 8 0 0 1-4 3Z" fill="var(--tag-lilac)" />
      <path d="M19.5 14.5A8 8 0 0 1 10 4.5a8 8 0 1 0 9.5 10Z" {...line} fill="var(--tag-lilac)" />
      <path d="M16 5h3.2L16 9h3.2" {...line} strokeWidth="1.5" />
    </>
  ),
  laugh: (
    <>
      <path d="M5.5 11h13c0 4.5-2.8 7.5-6.5 7.5S5.5 15.5 5.5 11Z" fill="var(--tag-rose)" />
      <path d="M5.5 11h13c0 4.5-2.8 7.5-6.5 7.5S5.5 15.5 5.5 11ZM6.5 7.5q1.5-2.5 3-.5M14.5 7q1.5-2 3 .5" {...line} />
    </>
  ),
  proud: (
    <>
      <path d="M9 13.5 7 20.5l5-2.5 5 2.5-2-7" fill="var(--tag-rose)" />
      <path d="M9 13.5 7 20.5l5-2.5 5 2.5-2-7" {...line} />
      <circle cx="12" cy="9" r="5.5" fill="var(--tag-gold)" />
      <circle cx="12" cy="9" r="5.5" {...line} />
      <path d="M12 6.8v4.4M9.8 9h4.4" {...line} strokeWidth="1.5" />
    </>
  ),
  any: (
    <>
      <circle cx="8.5" cy="9.5" r="4.5" fill="var(--tag-gold)" />
      <circle cx="8.5" cy="9.5" r="4.5" {...line} />
      <path d="M12 12.5l7 6.5M16 16.2l2-2.2M18.8 18.8l1.7-1.9" {...line} />
    </>
  ),
};

/** The little drawing of an open-when topic (shared/letters.js OPEN_WHEN), or a key for the writer's own words. */
export const TopicIcon = drawnOnce(function TopicIcon({ topic, size = 24, className = "" }) {
  return (
    <svg className={`topic-icon ${className}`.trim()} viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      {TOPIC[topic] ?? TOPIC.any}
    </svg>
  );
});
/** The same drawing inside another SVG, centred on 0,0. */
export const TopicMark = ({ topic, scale = 1 }) => <g transform={`scale(${scale}) translate(-12 -12)`}>{TOPIC[topic] ?? TOPIC.any}</g>;

// ---------- a little note, as it lies in a list ----------

const NOTE_PAPER = { butter: "butter", cream: "cream", paper: "white", kraft: "kraft" };
/**
 * A little note: still folded and held by a red heart while it's unread; open, with its lines and a turned
 * corner, once it has been. `line`: how heavy its outline is (thinner when it's drawn large). `kind` puts a gift bow on a surprise and a star on an update.
 */
export function NoteArt({ colour = "butter", kind = "note", folded = false, size = 44, line = 1.7, className = "", waiting = false }) {
  return (
    <svg className={`note-art ${className}`.trim()} viewBox="0 0 48 48" width={size} height={size} data-note={NOTE_PAPER[colour] ?? "butter"} data-folded={folded || undefined} aria-hidden="true" focusable="false">
      {folded ? (
        <>
          <path d="M6 14.5h36V38a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3Z" fill="var(--n)" />
          <path className="note-art__flap" d="M6 14.5 9 8h30l3 6.5-1.5 12.3a2 2 0 0 1-2 1.7H9.5a2 2 0 0 1-2-1.7Z" fill="var(--n2)" />
          <path d="M6 14.5 9 8h30l3 6.5V38a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3ZM6 14.5 7.5 26.8a2 2 0 0 0 2 1.7h29a2 2 0 0 0 2-1.7L42 14.5" fill="none" stroke="var(--nl)" strokeWidth={line} strokeLinejoin="round" strokeLinecap="round" />
          {kind === "surprise" ? (
            <g transform="translate(24 28.5)">
              <path d="M0-.5C-2.5-5.5-9-6-9-2.8S-3 1.5 0 .5C3 1.5 9 .4 9-2.8S2.5-5.5 0-.5Z" fill="var(--mat-ruby)" />
              <path d="M-.5.5-3.5 7M.5.5 3.5 7" stroke="var(--mat-ruby)" strokeWidth="2.2" strokeLinecap="round" />
              <circle r="2" fill="var(--mat-ruby-line)" />
            </g>
          ) : (
            <path transform="translate(24 28.5) scale(.86)" d={HEART} fill="var(--mat-ruby)" />
          )}
        </>
      ) : (
        <>
          <path d="M8 7h32a2 2 0 0 1 2 2v23l-9 9H8a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z" fill="var(--n)" />
          <path d="M42 32h-7a2 2 0 0 0-2 2v7Z" fill="var(--n2)" />
          <path d="M8 7h32a2 2 0 0 1 2 2v23l-9 9H8a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2ZM42 32h-7a2 2 0 0 0-2 2v7" fill="none" stroke="var(--nl)" strokeWidth={line} strokeLinejoin="round" />
          {waiting ? (
            <>
              <circle cx="23" cy="23" r="8.5" fill="var(--n2)" stroke="var(--ni)" strokeWidth="1.8" />
              <path className="note-art__hand" d="M23 18v5l3.5 2" fill="none" stroke="var(--ni)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </>
          ) : kind === "update" ? (
            <path transform="translate(23 23) scale(1.05)" d={STAR} fill="var(--mat-gold)" stroke="var(--ni)" strokeWidth="1.5" strokeLinejoin="round" />
          ) : (
            <path d="M13 16h20M13 22.5h22M13 29h12" stroke="var(--ni)" strokeWidth="2" strokeLinecap="round" opacity=".55" />
          )}
        </>
      )}
    </svg>
  );
}

// ---------- how many you two have written ----------

const EDGES = ["cream", "lined", "dotted", "deckle", "petals", "grid", "airmail"];
const NOTE_EDGES = ["cream", "white", "kraft", "butter", "white", "cream", "kraft"];
/** One layer for the first, then one more with every ten, seven at most. */
export const layersOf = (count) => (count > 0 ? Math.min(7, 1 + Math.floor(count / 10) + (count > 1 ? 1 : 0)) : 0);

const LETTER_CARD = "M11.5 0h41a3.5 3.5 0 0 1 3.5 3.5v23a3.5 3.5 0 0 1-3.5 3.5h-41A3.5 3.5 0 0 1 8 26.5v-23A3.5 3.5 0 0 1 11.5 0Z";
const NOTE_CARD = "M10 0h44a2 2 0 0 1 2 2v19l-9 9H10a2 2 0 0 1-2-2V2a2 2 0 0 1 2-2Z";
const LITTLE_HEART = "M0 6.6C-5.8 2.7-7.4-1-5.9-3.4-4.4-5.8-1.3-5.2 0-2.8 1.3-5.2 4.4-5.8 5.9-3.4 7.4-1 5.8 2.7 0 6.6Z";

/**
 * The letters the two of you have kept, tied with the red thread, or the little notes in their pile: a
 * layer thicker with every ten. Before the first: one envelope under a heart, or one note with a heart on it.
 * The pile always lies in the middle of its box, so the name beside it stands on the same line.
 */
export function Bundle({ kind = "letters", count = 0 }) {
  const under = Math.max(0, layersOf(count) - 1);
  const letters = kind === "letters";
  const step = 3;
  const top = 25 - (30 + under * step) / 2;
  const names = letters ? EDGES : NOTE_EDGES;
  const stock = letters ? "stationery" : "note-art";
  const paper = (name) => (letters ? { "data-paper": name } : { "data-note": name });
  const fill = letters ? "var(--p)" : "var(--n)";
  const line = letters ? "var(--pl)" : "var(--nl)";
  return (
    <svg className={`bundle bundle--${kind}`} viewBox="6 0 52 50" width="52" height="50" aria-hidden="true" focusable="false">
      {Array.from({ length: under }, (_, i) => under - i).map((i) => (
        <g key={i} className={stock} {...paper(names[i % names.length])} transform={`translate(${i % 2 ? 1 : -1} ${top + i * step})`}>
          <rect x="9" y="0" width="46" height="30" rx="3" fill={fill} stroke={line} strokeWidth="1.4" />
        </g>
      ))}
      <g className={`bundle__top ${stock}`} {...paper(letters ? names[0] : "butter")} transform={`translate(0 ${top})`}>
        <path d={letters ? LETTER_CARD : NOTE_CARD} fill={fill} stroke={line} strokeWidth="1.5" strokeLinejoin="round" />
        {letters ? (
          <path d="M9 1.5 30 16.5a3.5 3.5 0 0 0 4 0L55 1.5" fill="none" stroke="var(--pl)" strokeWidth="1.5" strokeLinejoin="round" />
        ) : (
          <path d="M56 21h-7a2 2 0 0 0-2 2v7Z" fill="var(--n2)" stroke="var(--nl)" strokeWidth="1.5" strokeLinejoin="round" />
        )}
        {count === 0 && <path d={LITTLE_HEART} transform={letters ? "translate(32 16.5)" : "translate(30 15) scale(1.1)"} fill="var(--mat-ruby)" />}
        {count > 0 && letters && (
          <>
            <path className="bundle__thread" d="M8 21.5H56M43.5 0V30" stroke="var(--mat-ruby)" strokeWidth="1.7" />
            <g className="bundle__bow" transform="translate(43.5 21.5)">
              <path d="M0 0C-3-5.5-9-5-8.5-1.5S-2 2 0 0C2 2 8 2 8.5-1.5S3-5.5 0 0Z" fill="var(--mat-ruby)" />
              <path d="M0 0-4 7M0 0 4.5 6.5" stroke="var(--mat-ruby)" strokeWidth="1.6" strokeLinecap="round" />
              <circle r="1.7" fill="var(--mat-ruby-line)" />
            </g>
          </>
        )}
        {count > 0 && !letters && <path d="M15 8.5h20M15 15h26M15 21.5h14" stroke="var(--ni)" strokeWidth="1.9" strokeLinecap="round" opacity=".5" />}
      </g>
    </svg>
  );
}

/** A unique prefix for ids inside one drawing. */
export const useArtId = () => useId().replace(/[^a-zA-Z0-9_-]/g, "");
/** A hand as a font stack: the iPhone's own face, the one that stands in elsewhere, then ours. */
const stackOf = ({ family, near }) => [family === "ui-rounded" ? family : `"${family}"`, near && `"${near}"`, "var(--font-hand)"].filter(Boolean).join(", ");
export const handOf = (font) => stackOf(LETTER_FONTS.find((f) => f.key === fontOf(font)));
export const noteHandOf = (font) => stackOf(NOTE_FONTS.find((f) => f.key === noteFontOf(font)));
