// The pieces every drawn thing is put together from. A thing is a small stack of drawings on one sheet of 96
// by 120 (the ledge's surface is at y 112): one still drawing, and a sheet of its own for each part that
// moves, so the phone draws the shapes once and then only moves finished sheets (transform and opacity).
import { ink } from "./materials.js";

export const SHEET = { width: 96, height: 120, floor: 112 };
/** The family's one line: its weight round a shape, and inside one. */
export const LINE = 2;
export const FINE = 1.4;

/** One sheet of a thing. `c` names it (stories.js moves it by that name); `at`: the point it turns round. */
export const Layer = ({ c = "", at = null, style, children, ...rest }) => (
  <svg className={`it-layer ${c}`.trim()} viewBox="0 0 96 120" aria-hidden="true" focusable="false" style={at ? { transformOrigin: `${(at[0] / 96) * 100}% ${(at[1] / 120) * 100}%`, ...style } : style} {...rest}>
    {children}
  </svg>
);

/**
 * One cut shape: its flat colour, a crisp shaded edge on the lower right, what's drawn on it (`children`, kept
 * inside), its line. `id` is the shape's own name (the same shape twice is the same name). `by`: how far the
 * light falls across it.
 */
export const Cut = ({ id, d, k, by = [-3.4, -2.4], line = LINE, base = 2, shade = 3, children }) => (
  <>
    <clipPath id={`cut-${id}`}>
      <path d={d} />
    </clipPath>
    <path d={d} fill={by ? ink(k, shade) : ink(k, base)} />
    {(by || children) && (
      <g clipPath={`url(#cut-${id})`}>
        {by && <path d={d} fill={ink(k, base)} transform={`translate(${by[0]} ${by[1]})`} />}
        {children}
      </g>
    )}
    <path d={d} fill="none" stroke={ink(k, 4)} strokeWidth={line} strokeLinejoin="round" strokeLinecap="round" />
  </>
);

/** A stroke inside a drawing: a fold, a vein, a handle. */
export const Stroke = ({ d, k, n = 4, w = FINE, o = 1 }) => <path d={d} fill="none" stroke={ink(k, n)} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity={o === 1 ? undefined : o} />;
/** The one small highlight. */
export const Shine = ({ d, w = 2.2, o = 0.9 }) => <path d={d} fill="none" stroke="var(--it-shine)" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity={o} />;
/** A thick line with a line round it: a handle, a stem. */
export const Rod = ({ d, k, w = 3 }) => (
  <>
    <Stroke d={d} k={k} w={w + LINE * 1.7} />
    <Stroke d={d} k={k} n={2} w={w} />
  </>
);

/** The shadow a thing throws where it stands: one flat pool, a little to the right. Only on the ledge. */
export const Contact = ({ x = 48, w = 24 }) => <ellipse className="it-contact" cx={x + 2.5} cy="111.6" rx={w} ry={1.6 + w * 0.07} fill="var(--it-shadow)" />;

/** A small heart centred on x, y, `s` wide. */
export const heartPath = (x, y, s) => {
  const k = s / 20;
  const p = (dx, dy) => `${Math.round((x + dx * k) * 100) / 100} ${Math.round((y + dy * k) * 100) / 100}`;
  return `M${p(0, 9)}C${p(-5, 5)} ${p(-10, 1)} ${p(-10, -4)}C${p(-10, -8.4)} ${p(-3, -10.4)} ${p(0, -4.6)}C${p(3, -10.4)} ${p(10, -8.4)} ${p(10, -4)}C${p(10, 1)} ${p(5, 5)} ${p(0, 9)}Z`;
};
export const Heart = ({ x, y, s, k = "red", n = 2 }) => <path d={heartPath(x, y, s)} fill={ink(k, n)} />;

/** A circle as a path, so it can be cut. */
export const disc = (x, y, r, ry = r) => `M${x - r} ${y}A${r} ${ry} 0 1 1 ${x + r} ${y}A${r} ${ry} 0 1 1 ${x - r} ${y}Z`;

/** A curl of steam: a ribbon that thins out at both ends. */
export const Curl = ({ x, y, h = 26, s = 1, c }) => (
  <Layer c={c} at={[x, y]}>
    <path d={`M${x} ${y}C${x - 7 * s} ${y - h * 0.24} ${x + 6 * s} ${y - h * 0.44} ${x} ${y - h * 0.68}C${x - 3.4 * s} ${y - h * 0.82} ${x - 1 * s} ${y - h * 0.94} ${x + 2 * s} ${y - h}`} fill="none" stroke="var(--it-steam)" strokeWidth="3" strokeLinecap="round" />
  </Layer>
);

/** Something that shows only for a moment: a heart, a spark, a note, a "z". Rests unseen (items.css). */
export const Wisp = ({ c = "", x, y, children }) => (
  <Layer c={`it-wisp ${c}`} at={[x, y]}>
    {children}
  </Layer>
);
/** A four-pointed glint round x, y. */
export const glint = (x, y, r = 7) => `M${x} ${y - r}C${x + r * 0.12} ${y - r * 0.3} ${x + r * 0.3} ${y - r * 0.12} ${x + r} ${y}C${x + r * 0.3} ${y + r * 0.12} ${x + r * 0.12} ${y + r * 0.3} ${x} ${y + r}C${x - r * 0.12} ${y + r * 0.3} ${x - r * 0.3} ${y + r * 0.12} ${x - r} ${y}C${x - r * 0.3} ${y - r * 0.12} ${x - r * 0.12} ${y - r * 0.3} ${x} ${y - r}Z`;
export const Glint = ({ x, y, r = 7, c = "x-glint" }) => (
  <Wisp c={c} x={x} y={y}>
    <path d={glint(x, y, r)} fill="var(--it-spark)" />
  </Wisp>
);

/** Two eyes shut in a smile, and a mouth, for whoever is asleep: centred on x, y. */
export const Asleep = ({ x, y, s = 1, k = "ink" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-8.6 0C-7.2 2.2 -4.6 2.2 -3.2 0M3.2 0C4.6 2.2 7.2 2.2 8.6 0" fill="none" stroke={ink(k, 2)} strokeWidth="1.7" strokeLinecap="round" />
  </g>
);
/** Two round eyes. */
export const Eyes = ({ x, y, gap = 6, r = 1.7, k = "ink" }) => (
  <>
    <circle cx={x - gap} cy={y} r={r} fill={ink(k, 2)} />
    <circle cx={x + gap} cy={y} r={r} fill={ink(k, 2)} />
  </>
);
