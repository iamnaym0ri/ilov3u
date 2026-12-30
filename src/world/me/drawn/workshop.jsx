// What the settings' finely drawn things are made of (drawn/*.jsx): brass, wood, paper, wax, cloth, glass. Plain functions, no hooks
// (play/games/_solo/paint.jsx paints them once into a picture). One light, from above left; shadows shift in hue, never to grey.
export const n1 = (v) => Math.round(v * 100) / 100;
/** The same "chance" every time, on every phone. */
export const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

export const Lin = ({ id, x1 = 0, y1 = 0, x2 = 0, y2 = 1, own = false, stops }) => (
  <linearGradient id={id} x1={x1} y1={y1} x2={x2} y2={y2} gradientUnits={own ? "userSpaceOnUse" : "objectBoundingBox"}>
    {stops.map(([at, colour, opacity], i) => (
      <stop key={i} offset={at} stopColor={colour} stopOpacity={opacity} />
    ))}
  </linearGradient>
);
export const Rad = ({ id, cx = 0.5, cy = 0.5, r = 0.5, fx, fy, own = false, move, stops }) => (
  <radialGradient id={id} cx={cx} cy={cy} r={r} fx={fx} fy={fy} gradientTransform={move} gradientUnits={own ? "userSpaceOnUse" : "objectBoundingBox"}>
    {stops.map(([at, colour, opacity], i) => (
      <stop key={i} offset={at} stopColor={colour} stopOpacity={opacity} />
    ))}
  </radialGradient>
);

export const BRASS = { line: "#8a4d1c", deep: "#a9642a", dark: "#cc8a3c", mid: "#eab257", lit: "#fbd888", glint: "#fff6d8" };
export const WOOD = { line: "#7f5236", deep: "#a8754c", dark: "#c99868", mid: "#e4bd90", lit: "#f6dcb8", glint: "#fff3df" };
export const RUBY = { line: "#7c1532", deep: "#97203f", dark: "#b82a4a", mid: "#dc4260", lit: "#f3798c", glint: "#ffd3d6" };
export const LILAC = { line: "#574089", deep: "#7159a6", dark: "#8f76c6", mid: "#b49be2", lit: "#d9cbf6", glint: "#f7f2ff" };
export const PAPER = { line: "#8c6656", deep: "#d3b9a4", dark: "#e9d6c4", mid: "#fbf1e6", lit: "#fffaf3", glint: "#ffffff" };

/** A round thing of metal, across: a dark edge, the light on its left, its body, its shade, and what the room throws back. */
export const tube = (c) => [[0, c.dark], [0.1, c.mid], [0.27, c.glint], [0.42, c.lit], [0.62, c.mid], [0.84, c.deep], [0.94, c.dark], [1, c.mid]];
/** Where something stands: a soft dark place under it, to the right of the light. */
export const Stands = ({ id = "stands", x, y, rx, ry = 4.5, dark = 0.34 }) => (
  <g>
    <Rad id={id} stops={[[0, "#4a171f", dark], [0.55, "#4a171f", dark * 0.55], [1, "#4a171f", 0]]} />
    <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={`url(#${id})`} />
  </g>
);
export const HEART = "M0 9.200C-7.400 4.100-11 .4-11-4.300A5.800 5.800 0 0 1 0-7 5.800 5.800 0 0 1 11-4.300C11 .4 7.400 4.100 0 9.200Z";
/** The red thread, twisted: its colour, its shade, its light, and the turns of its yarn. */
export const Thread = ({ d, w = 2, turns = 3.2 }) => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} stroke={RUBY.line} strokeWidth={w + 0.9} />
    <path d={d} stroke={RUBY.mid} strokeWidth={w} />
    <path d={d} stroke={RUBY.lit} strokeWidth={w * 0.45} strokeDasharray={`${turns * 0.55} ${turns * 0.45}`} transform={`translate(${-w * 0.12} ${-w * 0.12})`} />
  </g>
);
/** A bow of the same thread or of ribbon, its knot at 0 0. */
export const Bow = ({ c = RUBY, s = 1, tails = true, id = "bow" }) => (
  <g transform={`scale(${s})`} strokeLinejoin="round" strokeLinecap="round">
    <Lin id={`${id}-l`} x1="1" y1="0" x2="0" y2="0.6" stops={[[0, c.deep], [0.35, c.mid], [0.75, c.lit], [1, c.mid]]} />
    <Lin id={`${id}-r`} x1="0" y1="0" x2="1" y2="0.7" stops={[[0, c.deep], [0.35, c.mid], [0.7, c.mid], [1, c.dark]]} />
    <Lin id={`${id}-t`} stops={[[0, c.deep], [0.3, c.mid], [1, c.dark]]} />
    {tails && (
      <g>
        <path d="M-1.500 2C-3 8-8 11.500-10.500 18l4.300-1.500 2.400 3.600C-3.500 13.500.2 9 .8 2.500Z" fill={`url(#${id}-t)`} stroke={c.line} strokeWidth=".8" />
        <path d="M1.500 2C3 8 6.500 10.500 9.500 16.500l-4.200-.5-1.500 4.200C2.500 13.500-.6 9-.8 2.500Z" fill={`url(#${id}-t)`} stroke={c.line} strokeWidth=".8" />
      </g>
    )}
    <path d="M0 0C-4-6.500-12-10-15.500-6.800-18.500-3.800-15.500 4.800-11 5.500-7 6-3 3 0 0Z" fill={`url(#${id}-l)`} stroke={c.line} strokeWidth=".9" />
    <path d="M0 0C4-6.500 12-9.500 15.500-6.200 18.300-3.200 15 5.200 10.700 5.700 6.800 6 3 3 0 0Z" fill={`url(#${id}-r)`} stroke={c.line} strokeWidth=".9" />
    <path d="M-2.500-.8C-6-2.500-10-3.500-13-3M-2.500.8C-5.500 1.500-8.500 2.500-10.500 2.500M2.500-.8C6-2.500 9.500-3.300 12.500-2.800M2.500.8c3 .9 5.500 1.700 7.500 1.800" fill="none" stroke={c.line} strokeOpacity=".45" strokeWidth=".6" />
    <path d="M-14-5.500c2.500-1.800 6.500-.3 9.500 1.900" fill="none" stroke={c.glint} strokeOpacity=".75" strokeWidth=".9" />
    <path d="M-2.800-2.500C-1-3.600 1-3.600 2.800-2.500 3.700-1 3.600 1.500 2.700 2.800 1 3.800-1 3.800-2.700 2.800-3.600 1.500-3.700-1-2.800-2.500Z" fill={c.mid} stroke={c.line} strokeWidth=".9" />
    <path d="M-1.600-1.600C-.6-2.200.4-2.200 1.200-1.900" fill="none" stroke={c.glint} strokeOpacity=".8" strokeWidth=".8" />
  </g>
);
/** A brass hook screwed to the wall; what hangs on it starts at 0 0. */
export const Hook = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`} strokeLinecap="round" strokeLinejoin="round">
    <ellipse cx="2" cy="-6.500" rx="6.200" ry="6.600" fill="#4a171f" opacity=".14" />
    <Rad id="hook-p" cx=".36" cy=".3" r=".8" stops={[[0, BRASS.glint], [0.35, BRASS.lit], [0.75, BRASS.mid], [1, BRASS.deep]]} />
    <circle cx="0" cy="-8.500" r="5.600" fill="url(#hook-p)" stroke={BRASS.line} strokeWidth=".9" />
    <path d="M-2.200-10.200 1.900-6.700" stroke={BRASS.line} strokeWidth=".9" />
    <path d="M0-4.500V-1.500C0 2.500 5.500 2.500 5.500-1.600" fill="none" stroke={BRASS.line} strokeWidth="3.600" />
    <path d="M0-4.500V-1.500C0 2.500 5.500 2.500 5.500-1.600" fill="none" stroke={BRASS.mid} strokeWidth="2" />
    <path d="M-.4-4.300V-1.300C-.4.3.7 1 1.900 1.100" fill="none" stroke={BRASS.glint} strokeWidth=".7" />
  </g>
);
