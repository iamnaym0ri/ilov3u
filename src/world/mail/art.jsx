import { useId } from "react";

// The notes & letters section's drawn things (2l), in one line style (CUTE-AND-CLEAN.md): glyphs are
// chrome (1.8px round strokes in currentColor); illustrations are things in their materials, coloured
// only by class from the palette (src/styles/palette.css: mat-cream, mat-ruby, mat-butter, mat-kraft,
// mat-glass, mat-satin, mat-gold, mat-paper), so they follow the dark preview with no colour of their
// own. The styles are in letters.css.

// ---------- glyphs (16 and 24) ----------

const GLYPHS = {
  pencil: <path d="M14.5 5.5l4 4M4.5 19.5l1-4.5L15.8 4.7a1.6 1.6 0 0 1 2.3 0l1.2 1.2a1.6 1.6 0 0 1 0 2.3L9 18.5z" />,
  lock: (
    <>
      <rect x="5.5" y="10.5" width="13" height="9.5" rx="2.5" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6" />
      <path d="M15 15l4.5 4.5" />
    </>
  ),
  chevron: <path d="M9.5 6l6 6-6 6" />,
  back: <path d="M14.5 6l-6 6 6 6" />,
  close: <path d="M7 7l10 10M17 7L7 17" />,
  plus: <path d="M12 6v12M6 12h12" />,
  check: <path d="M6 12.5l4 4 8-9" />,
  photo: (
    <>
      <rect x="4" y="5.5" width="16" height="13" rx="2.5" />
      <path d="M4.5 16l4.5-4.5 3.5 3.5 2.5-2.5 4.5 4.5" />
      <circle cx="15.5" cy="9.5" r="1.3" />
    </>
  ),
  song: (
    <>
      <path d="M9.5 17V6.5l9-2V15" />
      <circle cx="7.5" cy="17" r="2.2" />
      <circle cx="16.5" cy="15" r="2.2" />
    </>
  ),
  voice: (
    <>
      <rect x="9" y="4" width="6" height="11" rx="3" />
      <path d="M6 11.5a6 6 0 0 0 12 0M12 17.5V20" />
    </>
  ),
  flower: (
    <>
      <circle cx="12" cy="9" r="2" />
      <path d="M12 7a2.6 2.6 0 1 1 2.6 1.6M14.6 8.6a2.6 2.6 0 1 1-1.3 3M13.3 11.6a2.6 2.6 0 1 1-2.6 0M10.7 11.6a2.6 2.6 0 1 1-1.3-3M9.4 8.6A2.6 2.6 0 1 1 12 7M12 11v9" />
    </>
  ),
  shuffle: <path d="M4 7h3.5c4.5 0 5.5 10 10 10H20M4 17h3.5c1.6 0 2.7-1.3 3.6-3M14 9.7c.9-1.6 2-2.7 3.5-2.7H20M17.5 4.5L20 7l-2.5 2.5M17.5 14.5L20 17l-2.5 2.5" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="7.5" />
      <path d="M12 8v4.3l2.8 1.7" />
    </>
  ),
  board: (
    <>
      <rect x="4" y="5" width="16" height="14" rx="2.5" />
      <path d="M8.5 9.5h4M8.5 13h7" />
    </>
  ),
  box: (
    <>
      <path d="M4 9.5L12 4.5l8 5V18a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18z" />
      <path d="M4.5 10l7.5 5 7.5-5" />
    </>
  ),
  trash: <path d="M5.5 7.5h13M9.5 7.5V5.5h5v2M7.5 7.5l.8 11a1.5 1.5 0 0 0 1.5 1.4h4.4a1.5 1.5 0 0 0 1.5-1.4l.8-11" />,
  seal: (
    <>
      <circle cx="12" cy="12" r="6.5" />
      <path d="M12 15.2c-2.7-1.8-3.5-3.5-2.7-4.6.7-.9 2-.7 2.7.3.7-1 2-1.2 2.7-.3.8 1.1 0 2.8-2.7 4.6z" />
    </>
  ),
  broken: (
    <>
      <path d="M11 5.6a6.5 6.5 0 0 0 0 12.8l1.3-3.2-1.6-2.4 1.8-2.8-1.5-4.4z" />
      <path d="M14 5.9a6.5 6.5 0 0 1 0 12.2" />
    </>
  ),
};

/** A chrome glyph: one ink (currentColor), 1.8px round strokes at 24px. */
export function Glyph({ name, size = 20, className = "", label }) {
  return (
    <svg className={`mail-glyph ${className}`.trim()} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : "true"}>
      {GLYPHS[name] ?? GLYPHS.check}
    </svg>
  );
}

// ---------- wax seals ----------

/** A wavy wax outline around (cx, cy). */
export function sealPath(cx, cy, r, bumps = 14, wobble = 1.3) {
  const points = [];
  for (let i = 0; i <= 64; i += 1) {
    const a = (i / 64) * Math.PI * 2;
    const rr = r + wobble * Math.sin(a * bumps);
    points.push(`${(cx + rr * Math.cos(a)).toFixed(2)} ${(cy + rr * Math.sin(a)).toFixed(2)}`);
  }
  return `M${points.join("L")}Z`;
}
const WAX = sealPath(0, 0, 16);

const MOTIFS = {
  heart: <path d="M0 6.4c-6.4-4.1-8.2-8.2-6.3-10.7 1.6-2.1 4.6-1.7 6.3.8 1.7-2.5 4.7-2.9 6.3-.8 1.9 2.5.1 6.6-6.3 10.7Z" />,
  gold: <path d="M0 6.4c-6.4-4.1-8.2-8.2-6.3-10.7 1.6-2.1 4.6-1.7 6.3.8 1.7-2.5 4.7-2.9 6.3-.8 1.9 2.5.1 6.6-6.3 10.7Z" />,
  star: <path d="M0-8l2.3 4.9 5.3.6-3.9 3.6 1.1 5.3L0 3.7l-4.8 2.7 1.1-5.3-3.9-3.6 5.3-.6z" />,
  moon: <path d="M2.6-7.6A8 8 0 1 0 7.4 4.2 6.4 6.4 0 0 1 2.6-7.6Z" />,
  flower: (
    <>
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="0" cy="-4.4" rx="2.6" ry="3.6" transform={`rotate(${a})`} />
      ))}
      <circle r="2.1" className="wax__dot" />
    </>
  ),
  bow: <path d="M0 0c-2.4-2.6-6.6-4.6-7.4-2.2-.7 2.1 1.6 4.4 7.4 2.2zm0 0c2.4-2.6 6.6-4.6 7.4-2.2.7 2.1-1.6 4.4-7.4 2.2zm0 0l-3.6 6.6M0 0l3.6 6.6" />,
};

/**
 * A wax seal as an SVG group at (x, y): ruby wax with a pressed motif (gold foil for "gold"), or the
 * writer's initial. `broken`: the two halves pulled apart after opening.
 */
export function WaxSealGroup({ seal = "heart", initial = "", x = 0, y = 0, scale = 1, broken = false, className = "" }) {
  const motif =
    seal === "initial" ? (
      <text className="wax__initial" textAnchor="middle" y="4.6">
        {(initial || "♡").slice(0, 1).toLowerCase()}
      </text>
    ) : (
      MOTIFS[seal] ?? MOTIFS.heart
    );
  const body = (
    <>
      <path className="wax__body" d={WAX} />
      <circle className="wax__ring" r="11" />
      <g className="wax__motif">{motif}</g>
    </>
  );
  return (
    <g className={`wax ${className}`.trim()} data-seal={seal} data-broken={broken || undefined} transform={`translate(${x} ${y}) scale(${scale})`}>
      {broken ? (
        <>
          <g className="wax__half wax__half--left" clipPath="url(#mail-wax-left)">{body}</g>
          <g className="wax__half wax__half--right" clipPath="url(#mail-wax-right)">{body}</g>
          <path className="wax__crack" d="M-1 -17l2 6-2.4 4.6 2 5.4-1.8 5 1.2 13" />
        </>
      ) : (
        body
      )}
    </g>
  );
}

/** The clip paths a broken seal uses (once per page: MailSection draws it). */
export function WaxDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="mail-wax-left">
          <path d="M-20 -20H1l-2 6 2.4 4.6-2 5.4 1.8 5-1.2 19H-20Z" />
        </clipPath>
        <clipPath id="mail-wax-right">
          <path d="M20 -20H1l-2 6 2.4 4.6-2 5.4 1.8 5-1.2 19H20Z" />
        </clipPath>
      </defs>
    </svg>
  );
}

/** A wax seal on its own (a picker swatch, the receipt's broken seal). */
export function WaxSeal({ seal = "heart", initial = "", size = 40, broken = false, className = "" }) {
  return (
    <svg className={`wax-seal ${className}`.trim()} width={size} height={size} viewBox="-20 -20 40 40" aria-hidden="true">
      <WaxSealGroup seal={seal} initial={initial} broken={broken} />
    </svg>
  );
}

// ---------- the envelope ----------

/**
 * A cream envelope (CUTE-AND-CLEAN.md: letter cards are cream paper with a flap line and a ruby
 * seal at its point). `open`: the flap folded up behind a letter peeking out. `locked`: a gold date
 * seal (`unlockAt`) instead of the wax. Drawn at 200 × 150.
 */
export function EnvelopeDrawing({ seal = "heart", initial = "", open = false, locked = false, month = "", day = "", className = "" }) {
  return (
    <svg className={`envelope-drawing ${className}`.trim()} viewBox="0 0 200 150" aria-hidden="true" data-open={open || undefined}>
      {open ? (
        <>
          <rect className="env__inside" x="4" y="40" width="192" height="104" rx="10" />
          <path className="env__flap-up" d="M6 41 L100 3 L194 41 Z" />
          <g className="env__letter">
            <rect className="env__sheet" x="26" y="16" width="148" height="96" rx="3" />
            <path className="env__lines" d="M40 34h88M40 46h112M40 58h104M40 70h70" />
          </g>
          <path className="env__body" d="M4 44 L100 92 L196 44 V134 Q196 144 186 144 H14 Q4 144 4 134 Z" />
          <path className="env__fold" d="M8 140 L84 86 M192 140 L116 86" />
        </>
      ) : (
        <>
          <rect className="env__body" x="4" y="40" width="192" height="104" rx="10" />
          <path className="env__fold" d="M8 140 L86 92 M192 140 L114 92" />
          <path className="env__flap" d="M5 46 Q5 40 11 40 H189 Q195 40 195 46 L106 99 Q100 103 94 99 Z" />
          {locked ? (
            <g className="env__date" transform="translate(100 98)">
              <path className="env__date-seal" d={WAX} />
              <text className="env__month" textAnchor="middle" y="-2.5">
                {month}
              </text>
              <text className="env__day" textAnchor="middle" y="8">
                {day}
              </text>
            </g>
          ) : seal ? (
            <WaxSealGroup seal={seal} initial={initial} x={100} y={98} />
          ) : null}
        </>
      )}
    </svg>
  );
}

// ---------- the jar ----------

// Where the butter notes sit inside the jar (folded paper, each a little tilted).
const NOTE_SPOTS = [
  [26, 74, -14],
  [44, 76, 10],
  [34, 64, 6],
  [52, 64, -10],
  [28, 54, -4],
  [46, 52, 14],
  [38, 44, -8],
];

/**
 * The glass jar (CUTE-AND-CLEAN.md): a glass body, a satin gingham lid, butter notes inside, one per
 * note up to seven. `shaking` jiggles the notes (letters.css), `popping` lifts the top one out.
 */
export function JarDrawing({ count = 0, shaking = false, popping = false, className = "" }) {
  const id = useId().replace(/:/g, "");
  const notes = NOTE_SPOTS.slice(0, Math.max(0, Math.min(NOTE_SPOTS.length, count)));
  return (
    <svg className={`jar-drawing ${className}`.trim()} viewBox="0 0 80 100" aria-hidden="true" data-shaking={shaking || undefined} data-popping={popping || undefined}>
      <defs>
        <pattern id={`${id}-gingham`} width="6" height="6" patternUnits="userSpaceOnUse">
          <rect className="jar__cloth" width="6" height="6" />
          <rect className="jar__check" width="3" height="6" />
          <rect className="jar__check" width="6" height="3" />
        </pattern>
        <clipPath id={`${id}-inside`}>
          <path d="M18 30 Q12 34 12 44 V84 Q12 94 22 94 H58 Q68 94 68 84 V44 Q68 34 62 30 Z" />
        </clipPath>
      </defs>
      <path className="jar__glass" d="M18 30 Q12 34 12 44 V84 Q12 94 22 94 H58 Q68 94 68 84 V44 Q68 34 62 30 Z" />
      <g clipPath={`url(#${id}-inside)`} className="jar__notes">
        {notes.map(([x, y, r], i) => (
          <g key={i} className="jar__note" style={{ "--i": i }} transform={`translate(${x} ${y}) rotate(${r})`}>
            <rect className="jar__paper" x="-8" y="-5.5" width="16" height="11" rx="1.6" />
            <path className="jar__crease" d="M-8 -1.5h16" />
          </g>
        ))}
      </g>
      <path className="jar__shine" d="M19 46 V78 M23 44 V52" />
      <rect className="jar__rim" x="16" y="24" width="48" height="8" rx="3" />
      <path className="jar__lid" d="M10 22 Q10 12 40 12 Q70 12 70 22 Q70 26 64 27 H16 Q10 26 10 22 Z" fill={`url(#${id}-gingham)`} />
      <path className="jar__lid-edge" d="M10 22 Q10 12 40 12 Q70 12 70 22 Q70 26 64 27 H16 Q10 26 10 22 Z" />
      <path className="jar__tie" d="M14 26 Q40 32 66 26" />
      {popping && (
        <g className="jar__popped" transform="translate(40 20)">
          <rect className="jar__paper" x="-9" y="-6" width="18" height="12" rx="1.6" />
          <path className="jar__crease" d="M-9 -1.5h18" />
        </g>
      )}
    </svg>
  );
}

// ---------- small things ----------

/** A pressed flower (satin petals, a gold centre, a kraft stem). */
export function PressedFlower({ kind = "daisy", size = 48, className = "" }) {
  const petals =
    kind === "lavender"
      ? [0, 1, 2, 3, 4, 5].map((i) => <ellipse key={i} className="flower__petal" cx={i % 2 ? 3 : -3} cy={-14 + i * 4.2} rx="2.6" ry="3.4" />)
      : kind === "rose"
        ? [
            <circle key="o" className="flower__petal" r="8" cy="-10" />,
            <path key="s" className="flower__fold" d="M-4 -12a4.5 4.5 0 1 0 8 1M-2 -8.5a2.5 2.5 0 1 1 3.6-2.5" />,
          ]
        : [0, 1, 2, 3, 4, 5, 6, 7]
            .filter((i) => kind === "daisy" || i % 2 === 0 || i === 7)
            .slice(0, kind === "daisy" ? 8 : 5)
            .map((i, n, all) => <ellipse key={i} className="flower__petal" cx="0" cy={kind === "daisy" ? -6.5 : -4.6} rx={kind === "daisy" ? 2.4 : 3.2} ry={kind === "daisy" ? 5.4 : 3.6} transform={`translate(0 -10) rotate(${(360 / all.length) * n})`} />);
  return (
    <svg className={`pressed-flower ${className}`.trim()} width={size} height={size * 1.4} viewBox="-20 -28 40 56" aria-hidden="true" data-kind={kind}>
      <path className="flower__stem" d="M0 -6 C1 6 -2 16 1 26 M0 8 C5 5 8 6 10 3 M0 14 C-5 11 -8 12 -10 9" />
      <g>{petals}</g>
      {kind !== "lavender" && kind !== "rose" && <circle className="flower__centre" cy="-10" r={kind === "daisy" ? 2.8 : 2} />}
    </svg>
  );
}

const STAMP_MOTIF = {
  snowflake: <path className="stamp__line" d="M0-9V9M-7.8-4.5 7.8 4.5M-7.8 4.5 7.8-4.5M-2-7l2 2 2-2M-2 7l2-2 2 2" />,
  heart: <path className="stamp__ruby" d="M0 7c-7-4.5-9-9-6.9-11.7 1.8-2.3 5-1.8 6.9.9 1.9-2.7 5.1-3.2 6.9-.9C9-2 7 2.5 0 7Z" />,
  tulip: <path className="stamp__satin" d="M0 2C-6 2-7-4-6-9l3 3 3-4 3 4 3-3c1 5 0 11-6 11ZM0 2v8" />,
  raindrop: <path className="stamp__glass" d="M0-9C4-3 6 0 6 3a6 6 0 0 1-12 0c0-3 2-6 6-12Z" />,
  daisy: (
    <>
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <ellipse key={a} className="stamp__paper" cx="0" cy="-5" rx="2.4" ry="4" transform={`rotate(${a})`} />
      ))}
      <circle className="stamp__gold" r="2.6" />
    </>
  ),
  sun: <circle className="stamp__gold" r="5.5" />,
  shell: <path className="stamp__satin" d="M-8 4C-8-4-4-8 0-8s8 4 8 12ZM0-8V4M-4-6.5-2 4M4-6.5 2 4" />,
  peach: <path className="stamp__satin" d="M0-4c-5-2-8 1-8 5a8 8 0 0 0 16 0c0-4-3-7-8-5Zm0 0c1-3 3-4 5-4" />,
  leaf: <path className="stamp__kraft" d="M-7 7C-7-3 0-8 8-8 8 1 3 7-7 7ZM-7 7 3-3" />,
  acorn: <path className="stamp__kraft" d="M-6-2h12c0 7-3 10-6 10s-6-3-6-10Zm-1-1c0-4 3-6 7-6s7 2 7 6Z" />,
  moon: <path className="stamp__gold" d="M2-8A8 8 0 1 0 7 5 6.4 6.4 0 0 1 2-8Z" />,
  star: <path className="stamp__gold" d="M0-8l2.3 4.9 5.3.6-3.9 3.6 1.1 5.3L0 3.7l-4.8 2.7 1.1-5.3-3.9-3.6 5.3-.6z" />,
};

/** A postage stamp for an envelope in the letterbox: perforated paper, the month's little drawing. */
export function Stamp({ kind = "heart", size = 34, className = "" }) {
  return (
    <svg className={`stamp ${className}`.trim()} width={size} height={size * 1.2} viewBox="-17 -21 34 42" aria-hidden="true" data-stamp={kind}>
      <rect className="stamp__paper-edge" x="-16" y="-20" width="32" height="40" rx="1.5" />
      <rect className="stamp__frame" x="-12.5" y="-16.5" width="25" height="33" rx="1" />
      <g transform="translate(0 -1)">{STAMP_MOTIF[kind] ?? STAMP_MOTIF.heart}</g>
    </svg>
  );
}

/** Washi tape: a satin strip with paper polka dots and torn ends. */
export function Washi({ className = "", tilt = -6 }) {
  return <span className={`washi ${className}`.trim()} style={{ "--tilt": `${tilt}deg` }} aria-hidden="true" />;
}

/** A push pin: a ruby head with a soft highlight. */
export function Pin({ className = "" }) {
  return (
    <svg className={`push-pin ${className}`.trim()} width="18" height="22" viewBox="-9 -9 18 22" aria-hidden="true">
      <path className="pin__needle" d="M0 5V12" />
      <circle className="pin__head" r="6.5" />
      <circle className="pin__shine" cx="-2.2" cy="-2.2" r="1.8" />
    </svg>
  );
}

// ---------- empty states ----------

/** An empty state's drawn object, 72 to 84px, in its material. */
export function EmptyArt({ kind = "letter" }) {
  if (kind === "jar") return <JarDrawing count={0} className="empty-art empty-art--jar" />;
  if (kind === "sticky")
    return (
      <span className="empty-art empty-art--sticky" aria-hidden="true">
        <Washi tilt={-8} />
      </span>
    );
  if (kind === "ticket")
    return (
      <span className="empty-art empty-art--ticket" aria-hidden="true">
        <span className="empty-art__stub" />
      </span>
    );
  if (kind === "box")
    return (
      <svg className="empty-art empty-art--box" viewBox="0 0 200 170" aria-hidden="true">
        <g transform="translate(16 6) rotate(-8 100 75) scale(0.82)">
          <EnvelopeDrawing seal="heart" />
        </g>
        <g transform="translate(20 34) rotate(5 100 75) scale(0.82)">
          <EnvelopeDrawing seal="star" />
        </g>
      </svg>
    );
  if (kind === "search")
    return (
      <svg className="empty-art empty-art--search" viewBox="0 0 200 150" aria-hidden="true">
        <EnvelopeDrawing seal="moon" open />
      </svg>
    );
  return <EnvelopeDrawing seal="heart" className="empty-art empty-art--letter" />;
}

/** One illustration, one warm line, one action (CUTE-AND-CLEAN.md: empty states). */
export function EmptyState({ kind = "letter", line, action, onAction, className = "" }) {
  return (
    <div className={`mail-empty-state ${className}`.trim()} role="status">
      <span className="mail-empty-state__circle">
        <EmptyArt kind={kind} />
      </span>
      <p className="mail-empty-state__line">{line}</p>
      {action && (
        <button type="button" className="mail-pill mail-pill--primary" onClick={onAction}>
          {action}
        </button>
      )}
    </div>
  );
}
