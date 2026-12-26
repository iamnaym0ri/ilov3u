import { useId } from "react";
import { fontFamily } from "../../../shared/letters.js";
import "./stationery.css";

// Everything notes & letters is made of, drawn flat and crisp: the eight papers' prints, the seven wax seals,
// the "open when" tags, a little note as it lies in a list, and the two bundles that grow with every ten.
// The colours of each paper are CSS variables on `.stationery[data-paper]` (stationery.css), so an
// envelope, the letter in it and the writing sheet always match, in light and dark.

export const PAPER_KEYS = ["cream", "lined", "grid", "deckle", "gingham", "airmail", "petals", "dotted"];
/** A letter's stationery: its own paper once it can be read, else the wrap it waits in. */
export const stockOf = (letter) => (letter.author === "mascot" ? "night" : letter.locked ? "wrap" : PAPER_KEYS.includes(letter.paper) ? letter.paper : "cream");

// ---------- papers: each one's print, as an SVG pattern in the envelope's own units ----------

const PETALS = [
  [22, 44, 20, "petal"], [178, 38, -30, "flower"], [18, 92, -15, "flower"], [48, 122, 40, "sprig"], [92, 132, 80, "petal"], [136, 124, -12, "flower"], [182, 98, 10, "sprig"], [152, 82, 60, "petal"], [44, 78, -40, "sprig"], [100, 16, 15, "flower"], [60, 26, 70, "petal"], [140, 22, -20, "sprig"],
];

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

/** What's pressed into the wax. `initial`: the writer's own letter. */
function Motif({ seal, initial }) {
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
export function WaxMark({ seal = "heart", initial = "", date = null }) {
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
export function WaxSeal({ seal = "heart", initial = "", date = null, size = 44, className = "", style }) {
  return (
    <svg className={`wax-seal ${className}`.trim()} viewBox="-23 -23 46 47" width={size} height={size} style={style} aria-hidden="true" focusable="false">
      <WaxMark seal={seal} initial={initial} date={date} />
    </svg>
  );
}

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
export function TopicIcon({ topic, size = 24, className = "" }) {
  return (
    <svg className={`topic-icon ${className}`.trim()} viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      {TOPIC[topic] ?? TOPIC.any}
    </svg>
  );
}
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

/**
 * The letters the two of you have kept, tied with the red thread, or the little notes in their pile: a
 * layer thicker with every ten. Empty, only the thread (or the tray's outline) waits.
 */
export function Bundle({ kind = "letters", count = 0 }) {
  const layers = layersOf(count);
  const letters = kind === "letters";
  const step = 3.6;
  const top = 40 - Math.max(0, layers - 1) * step;
  const names = letters ? EDGES : NOTE_EDGES;
  return (
    <svg className={`bundle bundle--${kind}`} viewBox="0 0 64 56" width="64" height="56" aria-hidden="true" focusable="false">
      {layers === 0 ? (
        <path d="M11 22h42v26H11z" fill="none" stroke="var(--border-strong)" strokeWidth="1.5" strokeDasharray="3 4" strokeLinejoin="round" opacity=".6" />
      ) : (
        <>
          {Array.from({ length: layers - 1 }, (_, i) => layers - 1 - i).map((i) => (
            <g key={i} className={letters ? "stationery" : "note-art"} data-paper={letters ? names[i % names.length] : undefined} data-note={letters ? undefined : names[i % names.length]} transform={`translate(${(i % 2 ? 1 : -1) * (i > 0 ? 1 : 0)} ${top + i * step - 18})`}>
              <rect x="9" y="0" width="46" height="30" rx="3" fill={letters ? "var(--p)" : "var(--n)"} stroke={letters ? "var(--pl)" : "var(--nl)"} strokeWidth="1.4" />
            </g>
          ))}
          <g key="top" className={`bundle__top ${letters ? "stationery" : "note-art"}`} data-paper={letters ? names[0] : undefined} data-note={letters ? undefined : "butter"} transform={`translate(0 ${top - 18})`}>
            {letters ? (
              <>
                <rect x="8" y="0" width="48" height="30" rx="3.5" fill="var(--p)" stroke="var(--pl)" strokeWidth="1.5" />
                <path d="M9 1.5 30 16.5a3.5 3.5 0 0 0 4 0L55 1.5" fill="none" stroke="var(--pl)" strokeWidth="1.5" strokeLinejoin="round" />
                <path className="bundle__thread" d="M8 21.5H56M43.5 0V30" stroke="var(--mat-ruby)" strokeWidth="1.7" />
                <g className="bundle__bow" transform="translate(43.5 21.5)">
                  <path d="M0 0C-3-5.5-9-5-8.5-1.5S-2 2 0 0C2 2 8 2 8.5-1.5S3-5.5 0 0Z" fill="var(--mat-ruby)" />
                  <path d="M0 0-4 7M0 0 4.5 6.5" stroke="var(--mat-ruby)" strokeWidth="1.6" strokeLinecap="round" />
                  <circle r="1.7" fill="var(--mat-ruby-line)" />
                </g>
              </>
            ) : (
              <>
                <path d="M10 0h44a2 2 0 0 1 2 2v19l-9 9H10a2 2 0 0 1-2-2V2a2 2 0 0 1 2-2Z" fill="var(--n)" stroke="var(--nl)" strokeWidth="1.5" strokeLinejoin="round" />
                <path d="M56 21h-7a2 2 0 0 0-2 2v7Z" fill="var(--n2)" stroke="var(--nl)" strokeWidth="1.5" strokeLinejoin="round" />
                <path d="M15 8.5h20M15 15h26M15 21.5h14" stroke="var(--ni)" strokeWidth="1.9" strokeLinecap="round" opacity=".5" />
              </>
            )}
          </g>
        </>
      )}
    </svg>
  );
}

/** A unique prefix for ids inside one drawing. */
export const useArtId = () => useId().replace(/[^a-zA-Z0-9_-]/g, "");
export const handOf = (font) => `"${fontFamily(font)}", var(--font-hand)`;
