// The garden the two ponds lie in, seen from above: the lawn through the whole screen, a pond's ring of stones and its flag.
// Everything still is one path a colour, worked out once: a pond is a handful of shapes, however many stones it has.

/** The lawn: tufts, daisies, mown in soft stripes. */
export const Lawn = () => (
  <svg className="pb-lawn" aria-hidden="true">
    <defs>
      <pattern id="pb-grass" width="148" height="190" patternUnits="userSpaceOnUse">
        <path className="pb-lawn__stripe" d="M0 0h148v95H0z" />
        <path className="pb-lawn__tuft" d="M22 40c-1-6-4-10-7-12M22 40c0-7 1-12 3-15M22 40c2-5 5-8 9-9M112 66c-1-5-3-9-6-11M112 66c1-6 2-10 5-13M66 128c-1-6-4-10-7-12M66 128c0-7 1-12 3-15M66 128c2-5 5-8 9-9M128 166c-1-5-3-9-6-11M128 166c1-6 2-10 5-13M10 170c0-6 1-9 3-12M10 170c-1-4-3-7-6-8" />
        <g className="pb-lawn__daisy">
          {[[88, 24], [38, 92], [122, 118], [24, 144]].map(([x, y]) => (
            <path key={x} transform={`translate(${x} ${y})`} d="M0-1.500C-2.500-7 2.500-7 0-1.500 5-5 6.500-.500 1.500 0 6.500 3 3 6.500 .500 1.500 1 7-4 6.500-1 1.500-5 5-7 .500-1.500 0-7-2.500-4-6 0-1.500Z" />
          ))}
        </g>
        <path className="pb-lawn__heart" d="M86.500 24a1.800 1.800 0 1 0 3.600 0a1.800 1.800 0 1 0-3.600 0M36.200 92a1.800 1.800 0 1 0 3.600 0a1.800 1.800 0 1 0-3.600 0M120.200 118a1.800 1.800 0 1 0 3.600 0a1.800 1.800 0 1 0-3.600 0M22.200 144a1.800 1.800 0 1 0 3.600 0a1.800 1.800 0 1 0-3.600 0" />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#pb-grass)" />
  </svg>
);

// A pond is 400 wide (50 a square); the stones lie on its edge, a rounded box a little outside of the water.
const [OUT, ROUND] = [6, 38];
const BEND = (ROUND * Math.PI) / 2;
/** The ring round a pond of `wide` by `tall`: every stone of a colour in one path. */
function ring(wide, tall) {
  const box = [wide + 2 * OUT, tall + 2 * OUT];
  const straight = [0, 1, 2, 3].map((side) => box[side % 2] - 2 * ROUND);
  const starts = straight.map((_, side) => straight.slice(0, side).reduce((all, each) => all + each + BEND, 0));
  const around = starts[3] + straight[3] + BEND;
  /** The point `d` along the edge (clockwise from the top left), which way it goes there, and how far it's still straight. */
  const edgeAt = (d) => {
    const side = starts.findLastIndex((start) => d >= start);
    const on = d - starts[side], left = straight[side] - on;
    let [x, y, a] = left > 0 ? [ROUND + on, 0, 0] : [ROUND + straight[side] + ROUND * Math.sin(-left / ROUND), ROUND - ROUND * Math.cos(-left / ROUND), -left / ROUND];
    // (Turned with the box: what was its left edge lies on top.)
    for (let i = side; i > 0; i--) [x, y, a] = [box[(i - 1) % 2] - y, x, a + Math.PI / 2];
    return { x: x - OUT, y: y - OUT, a, left };
  };
  /** A stone: a square with round corners, laid along the edge. */
  const stone = (d, long, thick, lift = 0) => {
    const { x: cx, y: cy, a } = edgeAt(d);
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const at = (x, y) => `${(cx + x * c - y * s).toFixed(1)} ${(cy + x * s + y * c + lift).toFixed(1)}`;
    const [w, h, r] = [long / 2, thick / 2, thick * 0.42];
    return `M${at(-w + r, -h)}L${at(w - r, -h)}Q${at(w, -h)} ${at(w, -h + r)}L${at(w, h - r)}Q${at(w, h)} ${at(w - r, h)}L${at(-w + r, h)}Q${at(-w, h)} ${at(-w, h - r)}L${at(-w, -h + r)}Q${at(-w, -h)} ${at(-w + r, -h)}Z`;
  };
  const paths = ["", "", ""];
  let [shade, light, d, i] = ["", "", 0, 0];
  while (d < around - 2) {
    // (Round the corners small ones, and none lies half round it.)
    const { left } = edgeAt(d);
    let long = left > 0 ? 24 + ((i * 37) % 17) : BEND / 3;
    if (left > 0 && left < long + 16) long = left;
    long = Math.min(long, around - d);
    const thick = left > 0 ? 16 + ((i * 23) % 5) : 18;
    paths[[0, 1, 2, 0, 2, 1, 1, 0, 2][i % 9]] += stone(d + long / 2, long - 1.6, thick);
    shade += stone(d + long / 2, long - 0.4, thick + 2, 5);
    // (The light lies on the ones along the top and the left.)
    const { x, y } = edgeAt(d + long / 2);
    if (x < 20 || y < 8) light += `M${(x - 5).toFixed(1)} ${(y - 4).toFixed(1)}h${x < 20 ? 5 : 9}`;
    d += long;
    i += 1;
  }
  return { paths, shade, light };
}
const rings = new Map();
export function Stones({ wide = 400, tall = 400 }) {
  const key = `${wide} ${tall}`;
  if (!rings.has(key)) rings.set(key, ring(wide, tall));
  const { paths, shade, light } = rings.get(key);
  return (
    <svg className="pb-stones" viewBox={`0 0 ${key}`} aria-hidden="true">
      <path className="pb-stones__shade" d={shade} />
      {paths.map((d, i) => (
        <path key={i} className={`pb-stones__${"abc"[i]}`} d={d} />
      ))}
      <path className="pb-stones__light" d={light} />
      <path className="pb-stones__grass" transform={`translate(0 ${tall - 400})`} d="M-10 392c-2-10-7-15-12-18 1 8 3 14 5 19M-8 394c0-13 2-20 6-26 3 9 2 18 0 26M-6 395c3-9 9-14 15-15-1 8-5 13-9 16" />
      <path className="pb-stones__grass" transform={`translate(${wide - 400} ${tall * 0.56 - 224})`} d="M396 226c1-11 5-17 10-20 1 9-1 16-4 21M400 228c4-9 9-13 15-13-2 8-6 12-10 14" />
    </svg>
  );
}

/** Whose pond this is: their little flag, stuck between the stones. */
export const Flag = ({ owner }) => (
  <svg className="pb-flag" viewBox="0 0 48 60" aria-hidden="true">
    <path className="pb-flag__pole" d="M9 58V5" />
    <g className="pb-flag__cloth">
      <path className="pb-flag__a" d="M10 7c10-5 19 4 33-1-3 6-3 11 0 18-13 5-23-4-33 1Z" />
      <path className="pb-flag__b" d="M10 18c10-5 20 4 32-1l1 7c-13 5-23-4-33 1Z" />
      <path className="pb-flag__line" d="M10 7c10-5 19 4 33-1-3 6-3 11 0 18-13 5-23-4-33 1Z" />
      <path className="pb-flag__mark" transform="translate(17 6.500) scale(.78)" d={owner === "a" ? "M12 20C6.900 16.500 4 13.600 4 10.200 4 7.900 5.800 6 8.100 6c1.600 0 3 .9 3.900 2.300C12.900 6.900 14.300 6 15.900 6 18.200 6 20 7.900 20 10.200c0 3.400-2.900 6.300-8 9.800z" : "M12 3.800l2.400 5.100 5.600.6-4.200 3.800 1.200 5.500L12 16l-5 2.800 1.200-5.500L4 9.500l5.600-.6z"} />
    </g>
    <circle className="pb-flag__knob" cx="9" cy="4.500" r="3" />
  </svg>
);
