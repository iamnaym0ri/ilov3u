// The shrine's drawn things (lists/69-75, refs v7): one line style (1.6 pt round strokes), each in
// the material of the real thing it is (brand/theme CUTE-AND-CLEAN.md, "Object colours"): satin bows,
// cream candles with a gold flame, a glass vase, a paper cup, ruby hearts and pin heads, gold foil.
// Never an emoji as an icon. All decorative: aria-hidden, the words around them say what they are.

const svg = (className, viewBox, children, extra = {}) => (
  <svg className={className} viewBox={viewBox} aria-hidden="true" focusable="false" {...extra}>
    {children}
  </svg>
);

/** The tiny satin bow on the portrait's mat. */
export const SatinBow = ({ className = "" }) =>
  svg(`art art-bow ${className}`, "0 0 44 30", (
    <>
      <path className="art-satin" d="M21 12C15 3 5 1 4.4 8.6 3.9 15.4 13 16 20.4 14.2ZM23 12c6-9 16-11 16.6-3.4.5 6.8-8.6 7.4-16 5.6Z" />
      <path className="art-satin" d="M20.2 15 15 27.5l4.2-1.4 2.2-9.8M23.8 15l5.2 12.5-4.2-1.4-2.2-9.8" />
      <ellipse className="art-satin-knot" cx="22" cy="13.4" rx="3.2" ry="3.4" />
    </>
  ));

/** The swash under the name, ending in a tiny ruby heart. */
export const Swash = ({ className = "" }) =>
  svg(`art art-swash ${className}`, "0 0 200 22", (
    <>
      <path className="art-swash__line" d="M4 13c26-7 58-9 92-6s58 6 80 1" pathLength="1" />
      <path className="art-ruby" d="M186 6.6c1.4-2.6 5.6-2.4 5.8 1 .2 2.8-3.2 5.4-5.8 7.4-2.6-2-6-4.6-5.8-7.4.2-3.4 4.4-3.6 5.8-1Z" />
    </>
  ));

/** The edit pencil (the designer's only). */
export const Pencil = ({ className = "" }) =>
  svg(`art art-pencil ${className}`, "0 0 24 24", <path className="art-ink" d="M14.6 5.4 18.6 9.4M4.8 19.2l1.1-4.6L15.6 4.9a1.8 1.8 0 0 1 2.5 0l1 1a1.8 1.8 0 0 1 0 2.5l-9.7 9.7Z" />);

export const Plus = ({ className = "" }) => svg(`art art-plus ${className}`, "0 0 24 24", <path className="art-ink" d="M12 6v12M6 12h12" />);

/** A candle on the ledge: cream wax, a wick, and when lit a gold flame with its glow. */
export function Candle({ lit = false, candle = "cream", tall = true, className = "" }) {
  // Room above the wax for the flame and its glow (the drawing is 44 high).
  const h = tall ? 22 : 15;
  const top = 42 - h;
  return svg(
    `art art-candle ${className}`,
    "0 0 22 44",
    <>
      {lit && <ellipse className="art-candle__glow" cx="11" cy={top - 7} rx="9" ry="10" />}
      {lit && <path className="art-candle__flame" d={`M11 ${top - 13}c3 4 4.4 6.2 4.4 8.2a4.4 4.4 0 0 1-8.8 0c0-2 1.4-4.2 4.4-8.2Z`} />}
      {lit && <path className="art-candle__core" d={`M11 ${top - 7.6}c1.1 1.6 1.6 2.4 1.6 3.2a1.6 1.6 0 0 1-3.2 0c0-.8.5-1.6 1.6-3.2Z`} />}
      <path className="art-ink-thin" d={`M11 ${top}v-3`} />
      <rect className="art-wax" data-candle={candle} x="4.6" y={top} width="12.8" height={h} rx="2.4" />
      <path className="art-wax-drip" d={`M7.6 ${top}v3.4a1.2 1.2 0 0 0 2.4 0V${top}`} />
    </>,
    { "data-lit": lit || undefined },
  );
}

/** The flame on the "light a candle" pill. */
export const Flame = ({ className = "" }) =>
  svg(`art art-flame ${className}`, "0 0 16 20", (
    <>
      <path className="art-candle__flame" d="M8 1.5c4 5 5.6 7.8 5.6 10.3a5.6 5.6 0 0 1-11.2 0C2.4 9.3 4 6.5 8 1.5Z" />
      <path className="art-candle__core" d="M8 9.4c1.4 1.9 2 2.9 2 3.9a2 2 0 0 1-4 0c0-1 .6-2 2-3.9Z" />
    </>
  ));

/** The offerings, each a real little thing. */
export function Offering({ offering = "flower", className = "" }) {
  const body = {
    // A flower in a glass vase.
    flower: (
      <>
        <path className="art-stem" d="M22 26c0-7 .4-11-1-16" />
        <path className="art-leaf" d="M21.6 19c-3-1.4-5.6-.8-6.6 1 2.6 1 5 .6 6.6-1Z" />
        <circle className="art-petal" cx="21" cy="6.4" r="3" />
        <circle className="art-petal" cx="16.8" cy="9.4" r="3" />
        <circle className="art-petal" cx="25.2" cy="9.4" r="3" />
        <circle className="art-petal" cx="18.4" cy="13.6" r="3" />
        <circle className="art-petal" cx="23.6" cy="13.6" r="3" />
        <circle className="art-gold" cx="21" cy="10.6" r="2" />
        <path className="art-glass" d="M17.6 25h8.8l-.8 15.2a2.2 2.2 0 0 1-2.2 2H20.6a2.2 2.2 0 0 1-2.2-2Z" />
      </>
    ),
    // A paper cup of tea on its saucer, steaming.
    tea: (
      <>
        <path className="art-steam" d="M17 18c-1.6-2.2 1.6-3.4 0-5.6M22 18c-1.6-2.2 1.6-3.4 0-5.6" />
        <path className="art-cup" d="M10 25h18v4a8 8 0 0 1-8 8h-2a8 8 0 0 1-8-8Z" />
        <path className="art-ink" d="M28 27.4h2a3 3 0 0 1 0 6h-2.4" />
        <path className="art-cup" d="M6 39.6h26a1.6 1.6 0 0 1 0 0c-1.2 2-3.6 2.8-6 2.8H12c-2.4 0-4.8-.8-6-2.8Z" />
      </>
    ),
    // A slice of strawberry cake.
    cake: (
      <>
        <path className="art-cake" d="M8 30l26-10v14H8Z" />
        <path className="art-cream" d="M8 30l26-10v4.4L8 34Z" />
        <circle className="art-ruby" cx="27.6" cy="18.6" r="2.6" />
        <path className="art-ink-thin" d="M8 42h26" />
      </>
    ),
    // A little gold-foil star.
    star: <path className="art-gold" d="m20 14 2.6 6.4 6.9.5-5.3 4.4 1.7 6.7L20 28.4 14.1 32l1.7-6.7-5.3-4.4 6.9-.5Z" />,
    // A folded note, with a tiny ruby heart.
    note: (
      <>
        <path className="art-paper" d="M9 22h24v18H9Z" />
        <path className="art-paper-fold" d="m9 22 12 9 12-9" />
        <path className="art-ruby" d="M21 33.6c.8-1.4 3-1.3 3.1.5.1 1.5-1.7 2.9-3.1 4-1.4-1.1-3.2-2.5-3.1-4 .1-1.8 2.3-1.9 3.1-.5Z" />
      </>
    ),
    // A round sweet in its paper.
    mochi: (
      <>
        <ellipse className="art-cream" cx="21" cy="33" rx="10" ry="7.6" />
        <path className="art-ink-thin" d="M15.6 32.4a1 1 0 0 0 2 0M24.4 32.4a1 1 0 0 0 2 0M19.6 35.2c.8.6 1.8.6 2.6 0" />
        <ellipse className="art-blush" cx="14.4" cy="35.4" rx="1.6" ry="1" />
        <ellipse className="art-blush" cx="27.6" cy="35.4" rx="1.6" ry="1" />
      </>
    ),
    // request 445 B2: more to give. A rose in a bud vase.
    rose: (
      <>
        <path className="art-stem" d="M21 27c0-6-.4-9 .4-13" />
        <path className="art-leaf" d="M21 22c2.6-2 5.4-2 6.6-.4-2.4 1.6-4.6 1.8-6.6.4Z" />
        <path className="art-ruby" d="M21 4.6c4.4 0 6.4 2.8 6.4 5.6 0 3.4-2.8 5.6-6.4 5.6s-6.4-2.2-6.4-5.6c0-2.8 2-5.6 6.4-5.6Z" />
        <path className="art-ink-thin" d="M17.6 9.4c1.6-1.8 5.2-1.8 6.4.4-1 1.8-3.6 2.4-5.2 1.2M21 6.4c-1.4 1-1.6 2.6-.6 3.6" />
        <path className="art-glass" d="M18.2 27h5.6l.6 13.2a2 2 0 0 1-2 2h-2.8a2 2 0 0 1-2-2Z" />
      </>
    ),
    // Three tulips, tied with a ribbon.
    tulips: (
      <>
        <path className="art-stem" d="M21 42V20M21 42l-6-18M21 42l6-18" />
        <path className="art-petal" d="M17.4 12.4c0 4 1.6 6.6 3.6 6.6s3.6-2.6 3.6-6.6l-1.8 1.8L21 11l-1.8 3.2Z" />
        <path className="art-petal" d="M10.6 17.4c.4 3.8 2.2 6 4.2 5.8s3.2-3 2.6-6.6l-1.6 2-2-3-1.4 3.2Z" />
        <path className="art-gold" d="M31.4 17.4c-.4 3.8-2.2 6-4.2 5.8s-3.2-3-2.6-6.6l1.6 2 2-3 1.4 3.2Z" />
        <path className="art-ruby" d="M17.6 34.6h6.8l-1 2.4h-4.8Z" />
      </>
    ),
    // A puffy heart sticker with its white edge.
    heart: (
      <>
        <path className="art-paper" d="M21 40C11 32.6 6.6 27.6 6.6 22c0-4.2 3.2-7.4 7-7.4 3 0 5.6 1.6 7.4 4.2 1.8-2.6 4.4-4.2 7.4-4.2 3.8 0 7 3.2 7 7.4 0 5.6-4.4 10.6-14.4 18Z" />
        <path className="art-ruby" d="M21 36.4c-7.6-5.8-11-9.8-11-14 0-2.6 2-4.6 4.2-4.6 2.6 0 4.6 1.8 6.8 4.6 2.2-2.8 4.2-4.6 6.8-4.6 2.2 0 4.2 2 4.2 4.6 0 4.2-3.4 8.2-11 14Z" />
        <path className="art-shine" d="M13.4 22.6c.2-1.6 1.2-2.6 2.6-2.8" />
      </>
    ),
    // A cherry charm on its little gold ring.
    cherry: (
      <>
        <circle className="art-gold-ring" cx="21" cy="7" r="3" />
        <path className="art-stem" d="M21 10c0 6-3 11-6.6 17M21 10c1 6 4 11 7.4 15.6" />
        <path className="art-leaf" d="M21 12.4c3-2.2 6.4-2 7.6 0-2.6 1.8-5.4 2-7.6 0Z" />
        <circle className="art-ruby" cx="14.4" cy="31" r="5.4" />
        <circle className="art-ruby" cx="28" cy="29.6" r="5.4" />
        <path className="art-shine" d="M12 29.4c.4-1.2 1.2-1.8 2.2-2M25.6 28c.4-1.2 1.2-1.8 2.2-2" />
      </>
    ),
    // A crescent moon charm, with a tiny star.
    moon: (
      <>
        <circle className="art-gold-ring" cx="21" cy="7" r="3" />
        <path className="art-ink-thin" d="M21 10v4" />
        <path className="art-gold" d="M25.6 15.4a12 12 0 1 0 6.2 20.4 10 10 0 0 1-6.2-20.4Z" />
        <path className="art-gold" d="m30.6 20 .9 2.2 2.3.2-1.8 1.5.6 2.3-2-1.3-2 1.3.6-2.3-1.8-1.5 2.3-.2Z" />
      </>
    ),
    // A scallop shell.
    shell: (
      <>
        <path className="art-cream" d="M21 16c-8 0-13 6.4-13 13.6 0 3 2 5.4 5 6.4l2.4 2.4h11.2L29 36c3-1 5-3.4 5-6.4C34 22.4 29 16 21 16Z" />
        <path className="art-ink-thin" d="M21 17v20M21 17l-6.4 19M21 17l6.4 19M21 17 10 32M21 17l11 15" />
        <path className="art-petal" d="M17.6 38.4h6.8v2.4h-6.8Z" />
      </>
    ),
    // A little gold key, with a heart bow.
    key: (
      <>
        <path className="art-gold" d="M21 22c-5.4-4.2-8.6-7-8.6-10.2 0-2.4 1.8-4.2 4-4.2 1.8 0 3.4 1 4.6 2.6 1.2-1.6 2.8-2.6 4.6-2.6 2.2 0 4 1.8 4 4.2 0 3.2-3.2 6-8.6 10.2Z" />
        <path className="art-gold-ink" d="M21 21v20M21 34.6h5M21 39.4h4" />
      </>
    ),
    // A satin bow.
    bow: (
      <>
        <path className="art-satin" d="M21 24c-6-6.4-13-8.4-14-4.6-.8 3.4 1 8.4 4 9.4 3 1 6.6-1.4 10-4.8Zm0 0c6-6.4 13-8.4 14-4.6.8 3.4-1 8.4-4 9.4-3 1-6.6-1.4-10-4.8Z" />
        <path className="art-satin" d="m19.4 26-4.4 13 3.6-1.6 1.8 3.4L21 27Zm3.2 0 4.4 13-3.6-1.6-1.8 3.4L21 27Z" />
        <circle className="art-satin-knot" cx="21" cy="24.6" r="2.8" />
      </>
    ),
    snowflake: <path className="art-ink" d="M21 18v22M11.5 23.5l19 11M11.5 34.5l19-11M17.6 19.6 21 22.4l3.4-2.8M17.6 38.4 21 35.6l3.4 2.8" />,
    pumpkin: (
      <>
        <path className="art-pumpkin" d="M21 24c-8 0-11 4.6-11 9s3.6 8.6 11 8.6S32 37.4 32 33s-3-9-11-9Z" />
        <path className="art-ink-thin" d="M21 24c-3 4-3 13 0 17.6M21 24c3 4 3 13 0 17.6M21 24c0-3 1-4.6 3-5.6" />
      </>
    ),
  }[offering] ?? null;
  return svg(`art art-offering ${className}`, "0 0 42 44", body, { "data-offering": offering });
}

/** The little equaliser bars: moving while the song plays, resting when it's paused. */
export function EqBars({ playing = false, className = "" }) {
  return (
    <span className={`art-eq ${className}`} data-playing={playing || undefined} aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}

/** A vinyl record with a satin label: the song card's picture when there's no cover. */
export const Vinyl = ({ className = "" }) =>
  svg(`art art-vinyl ${className}`, "0 0 48 48", (
    <>
      <circle className="art-vinyl__disc" cx="24" cy="24" r="21" />
      <circle className="art-vinyl__groove" cx="24" cy="24" r="15" />
      <circle className="art-vinyl__label" cx="24" cy="24" r="7.4" />
      <circle className="art-vinyl__hole" cx="24" cy="24" r="1.4" />
    </>
  ));

/** A ruby push pin's head, seen from the side. */
export const PinHead = ({ className = "" }) =>
  svg(`art art-pinhead ${className}`, "0 0 16 22", (
    <>
      <path className="art-ink-thin" d="M8 12v9" />
      <circle className="art-ruby" cx="8" cy="7" r="5.6" />
      <circle className="art-shine" cx="6.2" cy="5.2" r="1.4" />
    </>
  ));

/** The tick on a cheer-up line or a wish. */
export const Tick = ({ className = "" }) => svg(`art art-tick ${className}`, "0 0 16 16", <path className="art-ink" d="m3.4 8.4 3 3 6.2-6.6" />);

/** The heart on a thank-you or an accepted offering. */
export const RubyHeart = ({ className = "", filled = true }) =>
  svg(`art art-heart ${className}`, "0 0 20 18", <path className={filled ? "art-ruby" : "art-ink"} d="M10 4.2C11.6 1.4 16.6 1.6 17 5.4c.3 3.4-3.6 6.4-7 9.2-3.4-2.8-7.3-5.8-7-9.2.4-3.8 5.4-4 7-1.2Z" />);

/** The star on a gold foil sticker ("amazing at"). */
export const Star = ({ className = "" }) =>
  svg(`art art-star ${className}`, "0 0 20 20", <path className="art-gold-ink" d="M10 2.4l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L2.8 7.7l5-.7Z" />);

/** The rotate arrow on the reasons strip. */
export const Rotate = ({ className = "" }) => svg(`art art-rotate ${className}`, "0 0 16 16", <path className="art-ink" d="M12.6 6.2A5 5 0 1 0 13 9.6M12.8 2.6v3.8H9" />);

/** The plus badge's little gold sparkle. */
export const PlusSparkle = ({ className = "" }) =>
  svg(`art art-plus-sparkle ${className}`, "0 0 16 16", <path className="art-gold" d="M8 1.6c.5 3.2 1.6 4.4 4.8 5-3.2.6-4.3 1.8-4.8 5-.5-3.2-1.6-4.4-4.8-5 3.2-.6 4.3-1.8 4.8-5Z" />);
