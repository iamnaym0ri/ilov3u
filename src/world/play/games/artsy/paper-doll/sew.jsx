// The sewing kit: cloth that hangs in folds, prints that follow them, ruffles, lace with holes, bows, buttons, seams. Everything in
// clothes and accessories is put together from it, so it all comes from one hand and one light (from above left).
// Plain functions of their props without hooks (_solo/paint.jsx paints them); `id` names the gradients and clips of one piece.
// Kept light: a shape is written once and used again, all folds share one path for each tone, a scallop of lace is a stamp.
import { beside, between, blend, calm, chance, clamp, drape, dusk, ease, evenly, glow, headings, isDark, isPale, lerp, lengthOf, n2, nick, p2, pen, put, road, steps, strip, threadOf, through, trace } from "./cloth.js";

// How each cloth takes the light. dark: folds; light: what faces the light; sheen: a sharp shine; reach: how far a fold's shadow goes;
// edge: how strong its lines are; weave: what one sees of its threads (a tiny pattern).
const twill = (c) => ({ size: 1.5, turn: -28, art: <g><path d="M0 .4H1.500" stroke={glow(c, 0.7)} strokeWidth="0.3" opacity="0.55" /><path d="M0 1.100H1.500" stroke={dusk(c, 0.8)} strokeWidth="0.26" opacity="0.34" /></g> });
const herring = (c) => ({ size: 3.4, turn: 0, art: <g fill="none" strokeWidth="0.34"><path d="M0 1.200 1.700 0 3.400 1.200M0 2.900 1.700 1.700 3.400 2.900" stroke={dusk(c, 0.75)} opacity="0.3" /><path d="M0 2.050 1.700.850 3.400 2.050M0 3.750 1.700 2.550 3.400 3.750M0 .350 1.700-.850 3.400.350" stroke={glow(c, 0.7)} opacity="0.32" /></g> });
const loops = (c) => ({ size: 2.1, turn: 0, art: <g fill="none" strokeLinecap="round"><path d="M.200 .300 1.050 1.250 1.900 .300M.200 2.400 1.050 3.350" stroke={dusk(c, 0.8)} strokeWidth="0.34" opacity="0.42" /><path d="M.200 1.250 1.050 2.200 1.900 1.250" stroke={glow(c, 0.8)} strokeWidth="0.4" opacity="0.5" /></g> });
const net = (c) => ({ size: 1.9, turn: 45, art: <path d="M0 0H1.900M0 0V1.900" stroke={isDark(c) ? glow(c, 0.35) : isPale(c) ? dusk(c, 0.6) : dusk(c, 0.5)} strokeWidth="0.2" fill="none" opacity="0.5" /> });
const scales = (c) => ({ size: 2.6, turn: 0, art: <g><path d="M0 0A1.300 1.300 0 0 0 2.600 0M-1.300 1.300A1.300 1.300 0 0 0 1.300 1.300 1.300 1.300 0 0 0 3.900 1.300" fill={dusk(c, 0.45)} fillOpacity="0.3" stroke={dusk(c, 0.9)} strokeOpacity="0.5" strokeWidth="0.22" /><path d="M.500 .500 1.200 .950M1.900 1.800 2.400 2.250" stroke="#fff" strokeWidth="0.42" strokeLinecap="round" opacity="0.8" /></g> });
const grain = (c) => ({ size: 5, turn: 12, art: <path d="M.500 1C1.500 .600 2 1.400 3 1M3 3.500C3.800 3 4.200 3.800 4.800 3.400M.800 3.900C1.400 3.500 1.700 4.200 2.200 3.900" stroke={dusk(c, 0.8)} strokeWidth="0.2" fill="none" opacity="0.35" /> });
const CLOTHS = {
  cotton: { dark: 0.62, light: 0.5, sheen: 0, reach: 0.62, edge: 0.62 },
  poplin: { dark: 0.55, light: 0.6, sheen: 0, reach: 0.5, edge: 0.55 },
  satin: { dark: 0.86, light: 0.7, sheen: 1, reach: 0.72, edge: 0.5 },
  velvet: { dark: 0.85, light: 0.25, sheen: 0, reach: 0.8, edge: 0.7, nap: 0.55 },
  denim: { dark: 0.6, light: 0.45, sheen: 0, reach: 0.45, edge: 0.75, weave: twill },
  wool: { dark: 0.6, light: 0.3, sheen: 0, reach: 0.7, edge: 0.7, weave: herring },
  felt: { dark: 0.6, light: 0.3, sheen: 0, reach: 0.7, edge: 0.7 },
  knit: { dark: 0.55, light: 0.34, sheen: 0, reach: 0.6, edge: 0.8, weave: loops },
  jersey: { dark: 0.5, light: 0.4, sheen: 0, reach: 0.55, edge: 0.6 },
  chiffon: { dark: 0.42, light: 0.55, sheen: 0, reach: 0.55, edge: 0.4 },
  tulle: { dark: 0.4, light: 0.5, sheen: 0, reach: 0.6, edge: 0.34, weave: net },
  sequin: { dark: 0.7, light: 0.7, sheen: 0.5, reach: 0.6, edge: 0.4, weave: scales },
  leather: { dark: 0.8, light: 0.35, sheen: 0.9, reach: 0.6, edge: 0.7, weave: grain },
};
export const clothOf = (kind) => CLOTHS[kind] ?? CLOTHS.cotton;
/** An id that is the same for the same piece in the same colours, and another one for others. */
export const own = (name, ...colours) => `${name}${colours.map((c) => (c ? c.slice(1) : "")).join("")}`;
/** The threads of a cloth as a pattern, for `fill="url(#…)"`. */
export const Weave = ({ id, cloth, c }) => { const w = clothOf(cloth).weave?.(c); return w ? <pattern id={id} width={w.size} height={w.size} patternUnits="userSpaceOnUse" patternTransform={w.turn ? `rotate(${w.turn})` : undefined}>{w.art}</pattern> : null; };

// ---------------------------------------------------------------- hanging cloth, drawn
/** Four corners that go with the light and with the way the cloth runs: for gradients across it and down it. */
const across = (d) => { const [ax, ay] = d.left(0.6), [bx, by] = d.right(0.6); return { gradientUnits: "userSpaceOnUse", x1: n2(ax), y1: n2(ay), x2: n2(bx), y2: n2(by) }; };
const downward = (d) => { const [ax, ay] = d.flat(0.5, 0), [bx, by] = d.flat(0.5, 1); return { gradientUnits: "userSpaceOnUse", x1: n2(ax), y1: n2(ay), x2: n2(bx), y2: n2(by) }; };
/** A print on a `drape`: fold after fold, each only where one sees it. */
export const Printed = ({ id, d, print }) => (
  <g>
    <defs>{print.defs?.(id)}{d.count > 1 && d.parts.map(({ i }) => <clipPath key={i} id={`${id}c${i}`}><path d={d.visible(i)} /></clipPath>)}</defs>
    {d.parts.map(({ i }) => <g key={i} clipPath={d.count > 1 ? `url(#${id}c${i})` : undefined}>{print({ d, i, id })}</g>)}
  </g>
);
/**
 * A `drape` with its light. print: from `Print`. shape: another outline than the drape's own (a neckline cut into it). under: how deep
 * in shadow it lies (a back, a petticoat). stitch: a stitched line so far above the hem (0…1), or several. gather: so many little creases
 * from the upper edge, gatherEnd: from the hem. top: how dark it is under what lies on it. sheer: one sees through it (0…1). knit: ribs
 * and cables on it, see `Knit`. border({ d, i }): something on fold i (use d.seen for its lines); inner(d): something on all of it, cut at its edges.
 */
export function Hang({ id, d, c, cloth = "cotton", print, shape, stitch, stitchTone, gather = 0, gatherEnd = 0, seed = 1, under = 0, line = 1, form = 1, top = 0.4, shine = 1, border, hem = true, sheer = 0, inner: within, children }) {
  const k = clothOf(cloth), base = under ? dusk(c, under) : c, thread = threadOf(c), dark = isDark(c), pale = isPale(c);
  const shade = dusk(base, 0.62), core = dusk(base, 1), lit = glow(base, dark ? 0.42 : 0.75), soft = print ? 0.7 : 1;
  const next = chance(seed * 9.1 + 4), strong = (pale ? 0.72 : dark ? 1.15 : 1) * k.dark;
  const start = (one) => clamp(one.v0, 0, 0.94), folds = d.parts, inner = folds.filter(({ i }) => i > 0), lefts = folds.filter(({ i }) => i < d.count - 1);
  const area = (a, b, fine) => (d.curvy ? between(steps(8).map(a), steps(8).map(b)) : strip(a, b, fine));
  // the shadow beside a fold: a line where it starts, wide at the hem; never onto the fold that lies on top
  const fan = ({ i, a }, reach) => {
    const v0 = start(a), edge = (t) => d.at(i - 1, 1, lerp(v0, 1, t));
    return area(edge, (t) => { const v = lerp(v0, 1, t), p = d.at(i, reach * lerp(0.12, 1, t ** 0.8), v), e = edge(t), { w } = d.frame(v), far = (p[0] - e[0]) * w[0] + (p[1] - e[1]) * w[1]; return far > 0.05 ? p : [e[0] + w[0] * 0.05, e[1] + w[1] * 0.05]; });
  };
  // the light on it: swells and tapers
  const lens = ({ i, b }, mid, half, from, to) => {
    const a = clamp(start(b) * 0.7 + from, 0, 0.9), w = (v) => half * Math.sin(Math.PI * clamp(0.02 + ((v - a) / (1 - a)) * 0.78)) ** 0.8;
    return area((t) => d.at(i, mid - w(lerp(a, to, t)), lerp(a, to, t)), (t) => d.at(i, mid + w(lerp(a, to, t)), lerp(a, to, t)));
  };
  const creases = (many, v0, way) => steps(many, 0.03, 0.97).map((u) => { const long = clamp(lerp(3.5, 10, next()) / d.tall, 0, 0.45) * way, w = clamp(u + (next() - 0.5) * 0.04); return nick(d.spot(w, v0), d.spot(w, v0 + long), 0.6); }).join("");
  const all = (list, draw) => list.map(draw).join(""), use = (more) => <use href={`#${id}o`} {...more} />;
  const cutTo = shape ?? ((print || within) && d.count === 1 ? d.whole() : null);
  const inside = (
    <g>
      {print && <Printed id={id} d={d} print={print} />}
      {k.weave && use({ fill: `url(#${id}w)` })}
      {within?.(d)}
      {border && folds.map(({ i }) => <g key={i}>{border({ d, i })}</g>)}
      {inner.length > 0 && <g fill={shade}><path d={all(inner, (f) => fan(f, k.reach))} opacity={n2(strong * 0.36)} /><path d={all(inner, (f) => fan(f, k.reach * 0.55))} opacity={n2(strong * 0.42)} /></g>}
      {inner.length > 0 && <path d={all(inner, (f) => fan(f, 0.14))} fill={core} opacity={n2(0.6 * strong)} />}
      {d.count > 1 && <g fill={lit}><path d={all(folds, (f) => lens(f, 0.69, 0.2, 0.02, 1))} opacity={n2(k.light * 0.42 * shine * soft)} /><path d={all(folds, (f) => lens(f, 0.72, 0.09, 0.08, 0.97))} opacity={n2(k.light * 0.46 * shine * soft)} /></g>}
      {d.count > 1 && k.sheen > 0 && <path d={all(folds, (f) => lens(f, 0.68, 0.075, start(f.b) * 0.3 + 0.03, 0.94))} fill={glow(base, dark ? 0.8 : 1)} opacity={n2(k.sheen * 0.72 * shine)} />}
      {lefts.length > 0 && <path d={all(lefts, ({ i, b }) => area((t) => d.at(i, k.nap ? 0.86 : 0.9, lerp(start(b), 1, t)), (t) => d.at(i, 1, lerp(start(b), 1, t))))} fill={k.nap ? glow(base, 0.6) : shade} opacity={n2(k.nap ? k.nap * 0.5 : 0.3 * strong)} />}
      {stitch && <path d={[stitch].flat().map((up) => all(folds, ({ i }) => through(d.seen(i, 1 - up, 4)))).join("")} fill="none" stroke={stitchTone ?? (dark ? glow(c, 0.4) : thread)} strokeOpacity={stitchTone ? 0.95 : 0.6} strokeWidth="0.38" strokeDasharray="1.3 0.9" />}
      {lefts.length > 0 && <path d={all(lefts, ({ i, b }) => area((t) => { const v = lerp(start(b), 1, t), [x, y] = d.at(i, 1, v), { w } = d.frame(v), h = k.edge * 0.58 * lerp(0.1, 1, t); return [x - w[0] * h, y - w[1] * h]; }, (t) => { const v = lerp(start(b), 1, t), [x, y] = d.at(i, 1, v), { w } = d.frame(v), h = k.edge * 0.58 * lerp(0.1, 1, t); return [x + w[0] * h, y + w[1] * h]; }, true))} fill={thread} opacity={n2(Math.min(1, 0.55 + k.edge * 0.5))} />}
    </g>
  );
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <linearGradient id={`${id}f`} {...across(d)}>
          <stop offset="0" stopColor={shade} stopOpacity={n2(0.42 * form)} /><stop offset="0.13" stopColor={shade} stopOpacity="0" />
          <stop offset="0.24" stopColor={lit} stopOpacity={n2(0.34 * form * k.light * 2 * soft)} /><stop offset="0.45" stopColor={lit} stopOpacity="0" />
          <stop offset="0.62" stopColor={shade} stopOpacity="0" /><stop offset="1" stopColor={core} stopOpacity={n2(0.52 * form)} />
        </linearGradient>
        <linearGradient id={`${id}t`} {...downward(d)}>
          <stop offset="0" stopColor={core} stopOpacity={top} /><stop offset={n2(clamp(9 / d.tall, 0.03, 0.3))} stopColor={core} stopOpacity="0" />
          <stop offset="0.7" stopColor={core} stopOpacity="0" /><stop offset="1" stopColor={shade} stopOpacity={n2(0.24 * form)} />
        </linearGradient>
        <path id={`${id}o`} d={shape ?? d.whole()} />
        {k.weave && <Weave id={`${id}w`} cloth={cloth} c={base} />}
        {cutTo && <clipPath id={`${id}s`}><path d={cutTo} /></clipPath>}
      </defs>
      {line > 0 && use(sheer ? { fill: "none", stroke: thread, strokeWidth: n2(0.9 * line), opacity: 0.7 } : { fill: thread, stroke: thread, strokeWidth: n2(1.7 * line) })}
      {use(sheer ? { fill: base, opacity: n2(1 - sheer) } : { fill: base })}
      {cutTo ? <g clipPath={`url(#${id}s)`}>{inside}</g> : inside}
      {use({ fill: `url(#${id}t)` })}
      {use({ fill: `url(#${id}f)` })}
      {(gather > 0 || gatherEnd > 0) && <path d={(gather > 0 ? creases(gather, 0, 1) : "") + (gatherEnd > 0 ? creases(gatherEnd, 1, -1) : "")} fill={thread} opacity="0.6" />}
      {children?.(d)}
    </g>
  );
}
/**
 * Knitting on a `drape`. ribs: so many raised lines from v0 to v1 (a cuff, a hem, a collar); cables: [[u, wide], …] plaits that run down.
 */
export function Knit({ d, c, ribs = 0, v0 = 0, v1 = 1, cables = [], turn = 9, u0 = 0.02, u1 = 0.98 }) {
  const deep = dusk(c, 0.85), lit = glow(c, isDark(c) ? 0.4 : 0.85), flat = (u, v) => d.flat(u, v);
  const line = (u) => through(steps(3, v0, v1).map((v) => flat(u, v)));
  const plait = ([u, wide]) => { // a rope: one slanted strand after the other, each coming out from under the last
    const many = Math.max(2, Math.round(((v1 - v0) * d.tall) / (turn * 0.62))), h = (v1 - v0) / many, w = wide / 2;
    return steps(many - 1, 0, many - 1).reverse().map((j) => { const a = v0 + h * j, q = (x, y) => flat(u + x * w, a + y * h); return road([["M", q(-0.95, 0.05)], ["C", q(-0.5, -0.35), q(0.75, 0.2), q(0.95, 1)], ["C", q(0.9, 1.5), q(0.45, 1.65), q(0.1, 1.3)], ["C", q(-0.35, 0.85), q(-1.15, 0.75), q(-0.95, 0.05)], ["Z"]]); }).join("");
  };
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {ribs > 0 && <g fill="none"><path d={steps(ribs, u0, u1).map(line).join("")} stroke={deep} strokeWidth="0.55" opacity="0.6" /><path d={steps(ribs - 1, u0 + (u1 - u0) / ribs / 2, u1 - (u1 - u0) / ribs / 2).map(line).join("")} stroke={lit} strokeWidth="0.75" opacity="0.6" /></g>}
      {cables.length > 0 && <g><path d={cables.map(([u, w]) => between(steps(5, v0, v1).map((v) => flat(u - w * 0.8, v)), steps(5, v0, v1).map((v) => flat(u + w * 0.8, v)))).join("")} fill={deep} opacity="0.34" /><path d={cables.map(plait).join("")} fill={blend(c, lit, 0.35)} stroke={deep} strokeWidth="0.4" /></g>}
    </g>
  );
}

const trim0 = (v, k) => String(Math.round(v * k) / k).replace(/^(-?)0\./, "$1.");
/** Where a stamp goes: a transform, written short. */
const stamp = (m, x, y) => `matrix(${m.map((v) => trim0(v, 1000)).join(" ")} ${trim0(x, 10)} ${trim0(y, 10)})`;

// ---------------------------------------------------------------- prints: woven or printed, they go where the cloth goes
// Cloth goes on inside a fold where nobody sees it: every fold starts `hidden` further on in the print.
const lengthAt = (d, i) => lengthOf(d.row(i, 1, 0, 1, 6));
function starts(d, hidden) { let at = 0; return d.parts.map(({ i }) => { const from = at, long = lengthAt(d, i); at += long + hidden; return { from, long }; }); }
/** Stripes down (and across) the cloth: [[at, wide, colour, strength], …] repeated every `every` units. */
function weave({ d, i }, { every, down = [], across = [], hidden }) {
  const { from, long } = (d.woven ??= starts(d, hidden))[i], out = [], lines = Math.max(1, Math.round(d.tall / every)), high = 1 / lines;
  down.forEach(([at, wide, colour, strength], n) => {
    let path = "";
    for (let j = Math.floor((from - every) / every); j * every < from + long; j++) {
      const s0 = (j * every + at - from) / long, s1 = s0 + wide / long;
      if (s1 > 0 && s0 < 1) path += strip((t) => d.at(i, clamp(s0), t), (t) => d.at(i, clamp(s1), t));
    }
    if (path) out.push(<path key={`d${n}`} d={path} fill={colour} opacity={strength} />);
  });
  across.forEach(([at, wide, colour, strength], n) => {
    let path = "";
    for (let j = 0; j < lines; j++) { const v0 = (j + at / every) * high; const v1 = Math.min(1, v0 + (wide / every) * high); path += strip((t) => d.at(i, t, v0), (t) => d.at(i, t, v1)); }
    out.push(<path key={`a${n}`} d={path} fill={colour} opacity={strength} />);
  });
  return out;
}
/** Small things strewn over the cloth (`kinds`: stamps, `pick(n)` which one), each turned and narrowed the way the cloth runs under it. */
function strewn({ d, i, id }, { every, high = every, hidden, seed = 3, pick, size = 1, loose = 0.3 }) {
  const { from, long } = (d.strewn ??= starts(d, hidden))[i], out = [], rows = Math.max(1, Math.round(d.tall / high));
  for (let row = 0; row < rows; row++)
    for (let j = Math.floor(from / every) - 1; j * every < from + long + every; j++) {
      const next = chance(seed + (j + 40) * 13.7 + row * 57.3), odd = row % 2 ? 0.5 : 0;
      const s = ((j + odd + 0.5 + (next() - 0.5) * loose) * every - from) / long, v = (row + 0.5 + (next() - 0.5) * loose) / rows;
      if (s < -0.2 || s > 1.2) continue;
      const [x, y] = d.at(i, clamp(s), v), [ax, ay] = d.at(i, clamp(s - 0.04), v), [bx, by] = d.at(i, clamp(s + 0.04), v);
      const along = clamp(Math.hypot(bx - ax, by - ay) / (0.08 * long), 0.35, 1.05), way = Math.atan2(by - ay, bx - ax), scale = size * lerp(0.86, 1.1, next()), turn = (next() - 0.5) * 1.05, u = scale * along;
      const cw = Math.cos(way), sw = Math.sin(way), ct = Math.cos(turn), st = Math.sin(turn), m = [cw * u * ct - sw * scale * st, sw * u * ct + cw * scale * st, -cw * u * st - sw * scale * ct, -sw * u * st + cw * scale * ct];
      out.push(<use key={`${row}-${j}`} href={`#${id}k${pick(Math.abs(j * 3 + row * 5))}`} transform={stamp(m, x + (s < 0 || s > 1 ? (s < 0 ? s : s - 1) * long * along : 0), y)} />);
    }
  return out;
}
const petal = [[0, 0], [-1.9, -0.6], [-2.2, -3], [-0.9, -3.9], [-0.4, -3.4], [0.4, -3.4], [0.9, -3.9], [2.2, -3], [1.9, -0.6], [0, 0]];
/** A small printed blossom with a leaf or two. */
const Blossom = ({ c, heart = "#f2b64a", leaf = "#8fb07c", leaves = true }) => {
  const one = (r) => { const p = put(petal, 0, 0, r); return road([["M", p[0]], ["C", p[1], p[2], p[3]], ["C", p[4], p[5], p[6]], ["C", p[7], p[8], p[9]], ["Z"]]); };
  return (
    <g>
      {leaves && <path d="M1 1C3 3.600 5.600 4 7 2.800 5.800.900 3.200.200 1 1ZM-1.500 1.200C-2 3.600-1.200 5.600.400 6 1 4.200.400 2.200-1.500 1.200Z" fill={leaf} opacity="0.85" />}
      <path d={[72, 216, 288].map(one).join("")} fill={c} /><path d={[0, 144].map(one).join("")} fill={glow(c, 0.28)} />
      <path d={[0, 72, 144, 216, 288].map((r) => `M0 0L${p2(...put([[0, -2.3]], 0, 0, r)[0])}`).join("")} stroke={dusk(c, 0.6)} strokeWidth="0.3" opacity="0.6" /><circle r="0.85" fill={heart} />
    </g>
  );
};
const Bud = ({ c, leaf = "#8fb07c" }) => <g><path d="M0 0C-1.500-.800-1.300-2.800 0-3.400 1.300-2.800 1.500-.800 0 0Z" fill={c} /><path d="M0 .200C-1.600 0-2 1.200-1.600 2.200M0 0Q.400 1.800-.200 3.400" stroke={leaf} strokeWidth="0.55" fill="none" strokeLinecap="round" /></g>;
const HEART = "M0 2.400C-2.600.600-3.200-1-2.300-2.100-1.500-3-.300-2.600 0-1.500.300-2.600 1.500-3 2.300-2.100 3.200-1 2.600.600 0 2.400Z";
export const STAR = "M0-3 .860-1.050 2.950-.850 1.350.500 1.850 2.550 0 1.450-1.850 2.550-1.350.500-2.950-.850-.860-1.050Z";
/** kind: gingham, plaid, stripes, pin, polka, floral, hearts, stars, cloud. For `Hang`'s `print`. */
export function Print(kind, { c, a, size = 1, hidden = 3.2, seed = 3 }) {
  const dark = isDark(c), leaf = dark ? "#7fa58a" : "#8fb07c";
  if (kind === "gingham") { const e = 7.2 * size; return (at) => weave(at, { every: e, hidden, down: [[0, e / 2, a, 0.42]], across: [[0, e / 2, a, 0.42]] }); }
  if (kind === "plaid") { const e = 15 * size, lines = [[0, 5 * size, a, 0.5], [8 * size, 0.8, glow(c, 0.7), 0.75], [11 * size, 1.6 * size, dusk(c, 0.7), 0.4], [2.2 * size, 0.6, glow(a, 0.5), 0.7]]; return (at) => weave(at, { every: e, hidden, down: lines, across: lines }); }
  if (kind === "stripes") { const e = 7 * size; return (at) => weave(at, { every: e, hidden, across: [[2, 2.5 * size, a, 0.95]] }); }
  if (kind === "pin") { const e = 4.4 * size; return (at) => weave(at, { every: e, hidden, down: [[0, 1.1, a, 0.6]] }); }
  const { kinds, ...how } = {
    polka: { every: 7, pick: () => 0, kinds: [<circle r="1.350" fill={a} />] },
    floral: { every: 14, high: 11, size: 0.98, pick: (n) => n % 4, kinds: [<Blossom c={a} leaf={leaf} />, <Blossom c={blend(a, dark ? "#fff1d9" : "#fffafd", 0.45)} leaf={leaf} />, <g transform="rotate(40)"><Blossom c={a} leaf={leaf} leaves={false} /></g>, <Bud c={a} leaf={leaf} />] },
    hearts: { every: 10, pick: (n) => n % 2, kinds: [<path d={HEART} fill={a} opacity="0.6" transform="scale(.6)" />, <path d={HEART} fill={a} opacity="0.95" transform="scale(.8)" />] },
    stars: { every: 11, high: 10, loose: 0.6, pick: (n) => n % 3, kinds: [<path d={STAR} fill={a} />, <path d="M0-2.200Q.250-.250 2.200 0 .250.250 0 2.200-.250.250-2.200 0-.250-.250 0-2.200Z" fill={a} opacity="0.85" />, <circle r="0.600" fill={a} opacity="0.9" />] },
    cloud: { every: 15, high: 11, loose: 0.35, pick: (n) => (n % 3 ? 0 : 1), kinds: [<path d="M-4.200 1.800C-5.600 1.600-5.500-.400-4-.500-3.900-2.200-1.600-2.700-.900-1.400.100-3 2.700-2.300 2.500-.500 4.300-.500 4.300 1.700 2.800 1.800Z" fill={a} opacity="0.92" />, <path d={STAR} fill={a} opacity="0.75" transform="scale(.55)" />] },
  }[kind];
  const print = (at) => strewn(at, { hidden, seed, ...how, every: how.every * size, high: (how.high ?? how.every) * size, size: (how.size ?? 1) * Math.min(1, size + 0.1) });
  print.defs = (id) => kinds.map((art, i) => <g key={i} id={`${id}k${i}`}>{art}</g>);
  return print;
}

// ---------------------------------------------------------------- ruffles and lace
/** The scallops along a line: { edge: their outline, eyes: where their holes are }. open: only the scallops, no upper line (it's covered). */
function scallops(along, depth, pitch, open = false) {
  const long = lengthOf(along), many = Math.max(1, Math.round(long / pitch)), pts = evenly(along, many * 2), ways = headings(pts), up = Math.sign(depth), h = Math.abs(depth);
  const at = (i, y) => [pts[i][0] - ways[i][1] * y * up, pts[i][1] + ways[i][0] * y * up], one = long / many, r2 = (v) => { const s = String(Math.round(v * 100) / 100); return s.replace(/^(-?)0\./, "$1."); }, two = (a, b) => `${r2(a)}${r2(b)[0] === "-" ? "" : " "}${r2(b)}`;
  let [x, y] = at(many * 2, h * 0.42), d = open ? `M${p2(...pts[0])}L${p2(...pts.at(-1))}L${p2(x, y)}` : `${through(evenly(along, Math.max(2, Math.round(many / 2))))}L${p2(x, y)}`, eyes = "";
  for (let j = many - 1; j >= 0; j--) {
    const e = at(j * 2, h * 0.42), turn = Math.round((Math.atan2(ways[j * 2 + 1][1], ways[j * 2 + 1][0]) * 180) / Math.PI);
    d += `a${two(one / 2, h * 0.58)} ${turn} 0 ${up > 0 ? 1 : 0} ${two(e[0] - x, e[1] - y)}`; [x, y] = e;
    eyes += `M${p2(...at(j * 2 + 1, h * 0.5))}h0`;
  }
  return { edge: `${d}z`, eyes, wide: n2(Math.min(one * 0.38, h * 0.36)) };
}
const Edging = ({ parts, c, line = 1 }) => <g strokeLinejoin="round" strokeLinecap="round"><path d={parts.map((p) => p.edge).join("")} fill={c} stroke={threadOf(c)} strokeWidth={n2(0.36 * line)} /><path d={parts.map((p) => p.eyes).join("")} stroke={isDark(c) ? glow(c, 0.3) : dusk(c, 1)} strokeWidth={parts[0]?.wide} opacity="0.85" /></g>;
/**
 * A lace edge along a line (points, left to right), hanging `depth` down (or up when negative). One sees through its holes.
 * pitch: how wide one scallop is. From a depth of 3.2 on it's fine lace: a shell with five holes, a little edge and threads.
 */
export function Lace({ along, depth = 4, pitch = 4.6, c = "#fffafd", plain = false, line = 1, fine = Math.abs(depth) >= 3.2 && !plain }) {
  const thread = threadOf(c);
  if (!fine) return <Edging parts={[scallops(along, depth, pitch)]} c={c} line={line} />;
  const many = Math.max(2, Math.round(lengthOf(along) / pitch)), pts = evenly(along, many * 2), ways = headings(pts), w = lengthOf(along) / many, id = `L${c.slice(1)}${Math.round(Math.abs(depth) * 10)}${depth < 0 ? "u" : "d"}${Math.round(w * 20)}`;
  const at = (x, y) => [x * w, y * depth], hole = (x, y, r) => `M${p2(x * w - r, y * depth)}a${n2(r)} ${n2(r)} 0 1 0 ${n2(2 * r)} 0a${n2(r)} ${n2(r)} 0 1 0 ${n2(-2 * r)} 0z`, u = Math.min(w, Math.abs(depth));
  const rim = steps(5, 0, 1).map((q) => at(0.5 * Math.cos(Math.PI * q), 0.46 + 0.5 * Math.sin(Math.PI * q) ** 0.8)), bows = rim.slice(1).map((p, i) => `A${n2(u * 0.17)} ${n2(u * 0.17)} 0 0 ${depth > 0 ? 1 : 0} ${p2(...p)}`).join("");
  const holes = hole(0, 0.4, u * 0.12) + hole(-0.23, 0.52, u * 0.075) + hole(0.23, 0.52, u * 0.075) + hole(0, 0.72, u * 0.08) + hole(-0.38, 0.27, u * 0.06) + hole(0.38, 0.27, u * 0.06);
  return (
    <g strokeLinejoin="round">
      <defs>
        <g id={id}>
          <path d={`M${p2(...at(-0.53, 0))}L${p2(...at(0.53, 0))}L${p2(...at(0.52, 0.46))}L${p2(...rim[0])}${bows}L${p2(...at(-0.53, 0.46))}z${holes}`} fill={c} fillRule="evenodd" />
          <path d={`M${p2(...rim[0])}${bows}${holes}M${p2(...at(-0.36, 0.5))}Q${p2(...at(-0.2, 0.9))} ${p2(...at(0, 0.88))} ${p2(...at(0.2, 0.9))} ${p2(...at(0.36, 0.5))}M${p2(...at(-0.5, 0.15))}H${n2(0.5 * w)}`} fill="none" stroke={thread} strokeWidth={n2(0.32 * line)} />
        </g>
      </defs>
      {steps(many - 1, 0, many - 1).map((j) => { const [x, y] = pts[j * 2 + 1], [a, b] = ways[j * 2 + 1]; return <use key={j} href={`#${id}`} transform={`translate(${p2(x, y)})rotate(${n2((Math.atan2(b, a) * 180) / Math.PI)})`} />; })}
      <path d={through(evenly(along, Math.max(3, Math.round(many / 2))))} fill="none" stroke={thread} strokeWidth={n2(0.36 * line)} />
    </g>
  );
}
/**
 * A gathered strip sewn on along a line (points, left to right): flutes that stand out and hollows between them where one sees its inside.
 * depth: a number, or a function of 0…1; n: how many flutes; trim: a lace edge on it; fan: how far it spreads at its ends; level: how much
 * it hangs down instead of standing off its line (1: straight off, 0.5: more down). Three different flutes are drawn; each place gets one
 * of them, stretched and slanted its own way.
 */
export function Ruffle({ id, along, depth = 7, n, c, seed = 1, line = 1, trim, stitch = true, fan = 0, level = 1, cloth = "cotton", inside, shade = 0.5, sheer = 0 }) {
  const next = chance(seed * 5.1 + 2), long = lengthOf(along), many = n ?? Math.max(3, Math.round(long / 5.2)), pitch = long / many;
  const pts = evenly(along, many * 2), ways = headings(pts).map(([x, y]) => { const f = y * level, l = Math.hypot(x, f) || 1; return [x / l, f / l]; }), deepAt = typeof depth === "function" ? depth : () => depth;
  const thread = threadOf(c), k = clothOf(cloth), dark = isDark(c), back = inside ?? dusk(c, 0.55);
  const place = (t) => { const f = clamp(t) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), r = f - i; return { x: lerp(pts[i][0], pts[i + 1][0], r), y: lerp(pts[i][1], pts[i + 1][1], r), wx: lerp(ways[i][0], ways[i + 1][0], r), wy: lerp(ways[i][1], ways[i + 1][1], r), out: (clamp(t) - 0.5) * 2 * fan }; };
  const spot = (t, h, push = 0) => { const { x, y, wx, wy, out } = place(t); return [x - wy * h + wx * (push + out * h), y + wx * h + wy * (push + out * h)]; };
  // the three flutes, hanging straight down from 0
  const D = steps(4, 0.1, 0.9).map(deepAt).reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a)), half = pitch / 2, up = Math.sign(D), open = Math.max(1, lengthOf(steps(many).map((t) => spot(t, deepAt(t)))) / long);
  const stamps = [[0.02, 1, 1], [-0.12, 0.82, 0.95], [0.13, 1.16, 1.04]].map(([lean, dip, wide], i) => {
    const l = lean * pitch, h = half * wide * open, rise = up * Math.min(pitch * 0.2, Math.abs(D) * 0.24) * dip, cup = (y, q) => ["C", [-h * q + l, y + rise * 0.86], [h * q + l, y + rise * 0.86], [h * (q + 0.36) + l, y - rise * 0.5]];
    const body = road([["M", [-0.72 * half, 0]], ["C", [-0.76 * half + l * 0.3, D * 0.4], [-h * 0.92 + l * 0.8, D * 0.72], [-h + l, D - rise * 0.5]], cup(D, 0.62), ["C", [h * 0.92 + l * 0.8, D * 0.72], [0.76 * half + l * 0.3, D * 0.4], [0.72 * half, 0]], ["Z"]]);
    const rim = steps(4).map((q) => [lerp(-h, h, q) + l, D + rise * (Math.sin(Math.PI * q) - 0.5)]);
    return (
      <g key={i} id={`${id}${i}`}>
        {trim && <Edging parts={[scallops(rim, trim.depth * up, trim.pitch ?? 3.4, true)]} c={trim.c} />}
        <path d={body} fill={`url(#${id}r)`} fillOpacity={sheer ? n2(1 - sheer * 0.8) : undefined} stroke={thread} strokeWidth={n2(0.62 * line)} />
        {stitch && Math.abs(D) >= 9 && <path d={road([["M", [-h * 0.96 + l, D * 0.88 - rise * 0.5]], cup(D * 0.88, 0.6)])} fill="none" stroke={dark ? glow(c, 0.45) : thread} strokeOpacity="0.45" strokeWidth="0.32" />}
        {k.sheen > 0 && <path d={pen([[-h * 0.2, D * 0.3], [-h * 0.36 + l * 0.5, D * 0.6], [-h * 0.44 + l, D * 0.9]], pitch * 0.14, 0, 0.6, 0.6)} fill="#fff" opacity="0.6" />}
        <path d={nick([-0.14 * half, 0], [-0.14 * half + l * 0.5, D * 0.7], 0.6 * line) + nick([0.2 * half, 0], [0.2 * half + l * 0.5, D * 0.46], 0.55 * line)} fill={thread} opacity="0.7" />
      </g>
    );
  });
  const cuts = steps(many).map((t, i) => (i === 0 || i === many ? t : t + ((next() - 0.5) * 0.4) / many));
  const flutes = cuts.slice(0, -1).map((t0, i) => { const w = cuts[i + 1] - t0, m = t0 + w / 2; return { m, w, D: deepAt(m) * lerp(0.93, 1.07, next()), sx: w * many * lerp(0.94, 1.08, next()), kind: (i + Math.floor(next() * 2)) % 3 }; });
  const hollow = flutes.flatMap((f, j) => [spot(f.m - f.w * 0.48, f.D * 0.86), spot(f.m + f.w * 0.48, f.D * 0.86), ...(j < many - 1 ? [spot(f.m + f.w / 2, f.D * 0.8)] : [])]);
  const few = Math.max(3, Math.round(many / 3)), topLine = steps(few).map((t) => spot(t, 0)), lower = (q) => steps(few).map((t) => spot(t, deepAt(t) * q));
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <linearGradient id={`${id}r`} x1="0" y1="0.2" x2="1" y2="0.32">
          <stop offset="0" stopColor={blend(c, dusk(c, 0.5), 0.35)} /><stop offset="0.24" stopColor={glow(c, dark ? 0.3 : 0.45)} /><stop offset="0.5" stopColor={c} /><stop offset="1" stopColor={dusk(c, shade)} />
        </linearGradient>
        <linearGradient id={`${id}h`} x1="0" y1="0" x2="0" y2="1"><stop offset="0.2" stopColor={dusk(c, 1)} /><stop offset="1" stopColor={back} /></linearGradient>
        {stamps}
      </defs>
      <path d={`${through(topLine)}${road([["M", hollow.at(-1)], ...[...hollow].reverse().slice(1).map((p) => ["L", p]), ["Z"]], false).replace("M", "L")}`} fill={`url(#${id}h)`} stroke={thread} strokeWidth={n2(1.1 * line)} opacity={sheer ? n2(1 - sheer) : undefined} />
      {flutes.map((f, i) => { const { x, y, wx, wy, out } = place(f.m), sy = f.D / D; return <use key={i} href={`#${id}${f.kind}`} transform={stamp([wx * f.sx, wy * f.sx, (-wy + wx * out) * sy, (wx + wy * out) * sy], x, y)} />; })}
      <g fill={dusk(c, 0.85)}><path d={between(topLine, lower(0.34))} opacity="0.14" /><path d={between(topLine, lower(0.17))} opacity="0.22" /></g>
    </g>
  );
}

// ---------------------------------------------------------------- roses
/** One rose, seen a little from above, about 20 wide: petals in four rings with a lip that catches the light, and a rolled heart. */
export function RoseArt({ id, c, seed = 1, small = false }) {
  const next = chance(seed * 17 + 5), at = (a, r) => [Math.sin(a) * r, -Math.cos(a) * r], ink = dusk(c, 1), out = [];
  const rings = small ? [[5, 10, 0.86, 0.2, 1.7], [4, 7.200, 1, 0.8, 1.6], [3, 4.6, 1.25, 1.3, 1.4]] : [[5, 10, 0.86, 0.2, 1.3], [5, 8.1, 0.84, 0.85, 1.2], [4, 6.1, 1, 0.35, 1.1], [3, 4.3, 1.25, 1.3, 0.9]];
  rings.forEach(([n, r, half, turn, lip], k) => {
    for (let i = 0; i < n; i++) {
      const a = turn + (6.283 * i) / n + (next() - 0.5) * 0.2, R = r * (0.95 + next() * 0.1), tip = (next() - 0.5) * 0.5, lit = Math.cos(a + 0.7);
      const rim = steps(5, -1, 1).map((t) => at(a + t * half, R * (1 - 0.17 * Math.abs(t) ** 3 + 0.05 * Math.exp(-(((t - tip) / 0.2) ** 2))))), low = steps(4, 1, -1).map((t) => at(a + t * half, R * (1 - 0.17 * Math.abs(t) ** 3) - lip * (1 - t * t)));
      out.push(<g key={`${k}${i}`}><path d={`${through(rim)}Q${p2(...at(a + half * 0.9, r * 0.35))} 0 0 ${p2(...at(a - half * 0.9, r * 0.35))} ${p2(...rim[0])}z`} fill={`url(#${id}${k})`} stroke={ink} strokeWidth={small ? 0.7 : 0.42} /><path d={`${through(rim)}${through(low, false)}z`} fill={lit > 0 ? glow(c, 0.62) : glow(c, 0.22)} opacity="0.9" /></g>);
    }
  });
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <defs>{rings.map(([, r], k) => <radialGradient key={k} id={`${id}${k}`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r={r}><stop offset="0.35" stopColor={dusk(c, 0.75)} /><stop offset="0.75" stopColor={dusk(c, 0.22)} /><stop offset="1" stopColor={c} /></radialGradient>)}</defs>
      {out}
      {[2.9, 2, 1.1].map((r, i) => { const a = i * 2.3, [x, y] = at(a, 0.35); return <circle key={r} cx={n2(x)} cy={n2(y)} r={r} fill={[dusk(c, 0.3), glow(c, 0.1), dusk(c, 0.55)][i]} stroke={ink} strokeWidth="0.38" />; })}
      <path d="M-2.300-.600C-1.600-2.300.800-2.600 1.900-1.300M1.300.900C.300 1.700-1.100 1.400-1.500.300" fill="none" stroke={glow(c, 0.65)} strokeWidth="0.5" />
    </g>
  );
}
/** Roses: at = [[x, y, r, c, turn], …]. A colour is drawn once (twice, two different ones, where there are many large ones), the rest are stamps. */
export function Roses({ id = "ro", at }) {
  const big = Math.max(...at.map(([, , r = 6]) => r)) > 6.5, twice = big && at.length > 4, need = new Map(), spots = at.map(([x, y, r = 6, c, turn = 0], i) => { const key = `${id}${c.slice(1)}${twice ? i % 2 : ""}`; need.set(key, [c, twice ? i % 2 : 0]); return [key, x, y, r, turn]; });
  return <g><defs>{[...need].map(([key, [c, n]]) => <g key={key} id={key}><RoseArt id={`${key}g`} c={c} seed={n + 1} small={!big} /></g>)}</defs>{spots.map(([key, x, y, r, turn], i) => <use key={i} href={`#${key}`} transform={`translate(${p2(x, y)})rotate(${Math.round(turn)})scale(${n2(r / 10)})`} />)}</g>;
}
/** Rose leaves: at = [[x, y, long, turn, c], …]. */
export const Leaves = ({ at }) => <g>{at.map(([x, y, long = 6, turn = 0, c = "#7fa56c"], i) => { const p = put([[0, 0], [long * 0.3, -long * 0.36], [long * 0.8, -long * 0.28], [long, 0], [long * 0.7, long * 0.3], [long * 0.25, long * 0.3]], x, y, turn); return <g key={i}><path d={road([["M", p[0]], ["C", p[1], p[2], p[3]], ["C", p[4], p[5], p[0]], ["Z"]])} fill={c} stroke={dusk(c, 0.8)} strokeWidth="0.4" /><path d={road([["M", p[0]], ["L", put([[long * 0.85, 0]], x, y, turn)[0]]])} stroke={dusk(c, 0.6)} strokeWidth="0.32" /></g>; })}</g>;

// ---------------------------------------------------------------- lines on cloth
/** Topstitching along a path or points. */
export const Stitch = ({ d, c, w = 0.45, o = 0.9, dash = "1.4 0.95" }) => <path d={typeof d === "string" ? d : through(d)} fill="none" stroke={c} strokeWidth={w} strokeOpacity={o} strokeDasharray={dash} strokeLinecap="round" />;
/** A crease: a pen line in the cloth's own thread, with a little light on its lit side. */
export const Crease = ({ d, c, w = 0.8, o = 0.75, from = 0, to = 0, most = 0.4, light = 0.5 }) => {
  const pts = typeof d === "string" ? trace(d) : d;
  return (
    <g>
      <path d={pen(beside(pts, w * 0.9), w * 1.7, from, to, most)} fill={glow(c, isDark(c) ? 0.5 : 0.8)} opacity={light} />
      <path d={pen(pts, w, from, to, most)} fill={threadOf(c)} opacity={o} />
    </g>
  );
};
/** A soft shadow between two lines (points that run the same way), dark at the first one. */
export const Shadow = ({ a: from, b: to, c, o = 0.4, n = 3, t = 0.7 }) => { const a = calm(from), b = evenly(to, a.length - 1); return steps(n - 1, 1, n).map((k) => <path key={k} d={between(a, a.map((p, i) => [lerp(p[0], b[i][0], k / n), lerp(p[1], b[i][1], k / n)]))} fill={dusk(c, t)} opacity={n2((o / n) * 1.5)} />); };

// ---------------------------------------------------------------- buttons, buckles, bows
export function Button({ x, y, r = 1.7, c, kind = "holes", thread }) {
  const line = threadOf(c), lit = glow(c, isDark(c) ? 0.55 : 0.8);
  return (
    <g>
      <ellipse cx={n2(x + r * 0.22)} cy={n2(y + r * 0.42)} rx={n2(r * 1.05)} ry={n2(r)} fill={line} opacity="0.35" />
      <circle cx={x} cy={y} r={r} fill={c} stroke={line} strokeWidth={n2(r * 0.24)} />
      <path d={`M${p2(x - r * 0.72, y + r * 0.2)}A${n2(r * 0.75)} ${n2(r * 0.75)} 0 0 1 ${p2(x + r * 0.35, y - r * 0.66)}`} fill="none" stroke={lit} strokeWidth={n2(r * 0.26)} strokeLinecap="round" />
      <path d={`M${p2(x + r * 0.72, y - r * 0.1)}A${n2(r * 0.75)} ${n2(r * 0.75)} 0 0 1 ${p2(x - r * 0.2, y + r * 0.72)}`} fill="none" stroke={dusk(c, 0.7)} strokeWidth={n2(r * 0.22)} strokeLinecap="round" opacity="0.7" />
      {kind === "holes" && <path d={[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => `M${p2(x + a * r * 0.26 - r * 0.1, y + b * r * 0.26)}h${n2(r * 0.2)}`).join("")} stroke={line} strokeWidth={n2(r * 0.24)} strokeLinecap="round" />}
      {kind === "holes" && <path d={`M${p2(x - r * 0.26, y - r * 0.26)}L${p2(x + r * 0.26, y + r * 0.26)}M${p2(x + r * 0.26, y - r * 0.26)}L${p2(x - r * 0.26, y + r * 0.26)}`} stroke={thread ?? glow(c, 0.6)} strokeWidth={n2(r * 0.13)} />}
      {kind === "pearl" && <circle cx={n2(x - r * 0.3)} cy={n2(y - r * 0.32)} r={n2(r * 0.3)} fill="#fff" />}
    </g>
  );
}
export const Buttons = ({ at, ...rest }) => at.map(([x, y], i) => <Button key={i} x={x} y={y} {...rest} />);

/**
 * A tied bow of ribbon, its knot at 0, about 40 wide: two loops one looks into, a knot with creases, two tails.
 * tails: how long (0: none). droop: how far the loops hang. cloth: satin, velvet or cotton.
 */
export function Bow({ id, x = 0, y = 0, s = 1, turn = 0, c, tails = 1, droop = 0, cloth = "satin", line = 1, edge, small }) {
  const k = clothOf(cloth), thread = threadOf(c), dark = isDark(c), w = (v) => n2((v * line) / (small ?? s) ** 0.6);
  const tiny = (small ?? s) < 0.44, lit = glow(c, dark ? 0.4 : 0.62), shade = dusk(c, 0.55), deepest = dusk(c, 1), shine = k.sheen ? 0.75 : 0.35;
  const loop = (flip, key) => (
    <g key={key} transform={`${flip ? "scale(-1 1) " : ""}rotate(${n2(-droop + (flip ? 3 : 0))})`}>
      {/* the half that goes back behind, seen from inside */}
      <path d="M-1-.600C-5.500-3.200-12-8.800-16.500-10.600-19.800-11.800-21.600-9.800-21.300-5.600-21 .200-19.800 4.600-17 6.600-13.500 8.400-6.500 3.600-1 1.400Z" fill={dusk(c, 0.78)} stroke={thread} strokeWidth={w(0.95)} strokeLinejoin="round" />
      {!tiny && <path d="M-20.400-7.600C-20 .400-18.600 4.200-16.400 5.600-14.500 1.200-15-5.800-18-10.600-19.500-10.700-20.500-9.700-20.400-7.600Z" fill={deepest} opacity="0.5" />}
      {/* the half in front */}
      <path d="M-.800-1.200C-4.600-6.400-11.500-11.700-16.700-11.400-18.700-11.200-19.600-9.900-18.600-7.700-16.600-3.200-16.600 1.200-17.800 5.400-18 7.200-16.500 7.900-14.300 7.300-9 6-4.500 3.800-.800 1.600Z" fill={`url(#${id}${flip ? "b" : "a"})`} stroke={thread} strokeWidth={w(0.8)} strokeLinejoin="round" />
      {edge && <path d="M-15.900-10.300C-15.400-6-14.700 1-15.800 6.500" fill="none" stroke={edge} strokeWidth="0.700" opacity="0.900" />}
      <path d="M-1.500-.300C-5-4.200-9.500-7.800-14.500-9.500-13.800-8.200-13.400-7-13.300-5.700-9.500-4.600-5-2-1.500-.300Z" fill={flip ? shade : "#fff"} opacity={flip ? 0.3 : n2(shine * 0.75)} />
      <path d="M-1.500.900C-6 1.700-11 2.900-15.400 4.800-15.500 5.600-15.700 6.200-15.900 6.600-10.500 6-5.500 3.500-1.500.900Z" fill={shade} opacity="0.55" />
      <path d={[["M-1.500-.500C-5-2.800-8.500-4.200-12-4.800", 1], ["M-1.500.200C-5.500-.300-9-.300-13.200.500", 0.9], ["M-1.500.800C-5 1.600-8 2.500-10.500 4", 0.8]].slice(0, tiny ? 2 : 3).map(([d, v]) => pen(trace(d), w(0.75) * v, 1, 0, 0.12)).join("")} fill={thread} opacity="0.8" />
    </g>
  );
  const tail = (flip) => (
    <g transform={flip ? "scale(-1 1)" : undefined}>
      <path d="M-.600.600C-2.200 4.600-5.800 8.500-7.400 13-8 15-9.200 17.600-10.700 19.600L-7 19 -4.200 21.700C-3.600 17.500-1.800 14-.600 10.600.600 7.200 1.500 3.500 1.800.800Z" transform={`scale(1 ${tails})`} fill={`url(#${id}${flip ? "d" : "c"})`} stroke={thread} strokeWidth={w(0.8)} strokeLinejoin="round" />
      {!tiny && <path d={`${pen(trace("M0 1.500C-1.500 6-4.500 10-6 15.500"), w(0.7), 1, 0, 0.2)}${pen(trace("M1 1.500C.400 5.500-1 9-2.600 12"), w(0.6), 1, 0, 0.2)}`} transform={`scale(1 ${tails})`} fill={thread} opacity="0.6" />}
      <path d="M-1.200 3C-3 7.500-6 11-7 15.600L-5.600 16C-4.300 11.500-1.800 8-.400 3.200Z" transform={`scale(1 ${tails})`} fill={flip ? shade : "#fff"} opacity={flip ? 0.25 : n2(shine * 0.6)} />
      {edge && <path d="M-9.600 17.900-6.900 17.500-4.500 19.700" transform={`scale(1 ${tails})`} fill="none" stroke={edge} strokeWidth="0.700" />}
    </g>
  );
  return (
    <g transform={`translate(${p2(x, y)}) rotate(${turn}) scale(${s})`}>
      <defs>
        {[["a", 0, lit, c, shade], ["b", 0.1, c, c, dusk(c, 0.7)]].map(([n, , a, b, e]) => (
          <linearGradient key={n} id={`${id}${n}`} x1="0.2" y1="0" x2="0.55" y2="1">
            <stop offset="0" stopColor={a} /><stop offset="0.45" stopColor={b} /><stop offset="1" stopColor={e} />
          </linearGradient>
        ))}
        {[["c", c, shade], ["d", dusk(c, 0.18), dusk(c, 0.75)]].map(([n, a, b]) => (
          <linearGradient key={n} id={`${id}${n}`} x1="0.6" y1="0" x2="0.2" y2="1">
            <stop offset="0" stopColor={b} /><stop offset="0.35" stopColor={a} /><stop offset="0.75" stopColor={a} /><stop offset="1" stopColor={b} />
          </linearGradient>
        ))}
        <radialGradient id={`${id}k`} cx="0.35" cy="0.25" r="0.9">
          <stop offset="0" stopColor={glow(c, dark ? 0.5 : 0.75)} /><stop offset="0.45" stopColor={c} /><stop offset="1" stopColor={dusk(c, 0.8)} />
        </radialGradient>
      </defs>
      {tails > 0 && tail(true)}
      {tails > 0 && tail(false)}
      {loop(true, "r")}
      {loop(false, "l")}
      <path d="M-3.100-2.500C-1.500-3.900 1.700-3.900 3.200-2.500 4-1 3.900 1.700 3 3 1.500 4.200-1.600 4.200-3 3-3.900 1.600-3.900-1-3.100-2.500Z" fill={`url(#${id}k)`} stroke={thread} strokeWidth={w(0.8)} />
      {!tiny && <path d={`${pen(trace("M-1.500-3C-2.200-1-2 1.500-1.200 3.300"), w(0.6), 0.6, 0, 0.3)}${pen(trace("M1.200-3.200C1.900-1 1.700 1 1 2.600"), w(0.6), 0.6, 0, 0.3)}`} fill={thread} opacity="0.7" />}
    </g>
  );
}

/** Several bows of the same ribbon: at = [[x, y, s, turn], …]. Drawn once, the others are stamps of it. */
export const Bows = ({ id, at, ...ribbon }) => <g><defs><g id={`${id}one`}><Bow id={id} {...ribbon} s={1} small={at[0][2]} /></g></defs>{at.map(([x, y, s = 1, turn = 0], i) => <use key={i} href={`#${id}one`} transform={`translate(${p2(x, y)})rotate(${turn})scale(${s})`} />)}</g>;
/** An embroidered vine along a line (points): a wavy stem with leaves and small blossoms, in thread. The leaves are one path, the blossoms are stamps. */
export function Vine({ along, c, leaf = c, size = 1, every = 7, seed = 1, wave = 1.2, bloom = true, o = 1 }) {
  const next = chance(seed * 3 + 1), many = Math.max(2, Math.round(lengthOf(along) / (every * size))), pts = evenly(along, many * 6), n = pts.length - 1;
  const stem = beside(pts, (t) => Math.sin(t * many * Math.PI) * wave * size), ways = headings(stem), leaves = [], flowers = [];
  for (let i = 1; i < many * 2; i++) {
    const k = Math.min(n, i * 3), [x, y] = stem[k], turn = Math.round((Math.atan2(ways[k][1], ways[k][0]) * 180) / Math.PI), way = i % 4 < 2 ? 1 : -1;
    if (i % 2) leaves.push([x, y, turn + Math.round((next() - 0.5) * 24)]);
    else flowers.push([x - ways[k][1] * way * 0.8 * size, y + ways[k][0] * way * 0.8 * size, next() * 72, lerp(0.8, 1.15, next()) * size]);
  }
  const id = `V${c.slice(1)}`, blade = ([x, y, q], up) => { const [a, b, d, e] = put([[0, 0], [1.2 * size, up * 1.5 * size], [2.9 * size, up * 2.3 * size], [2 * size, up * 0.7 * size]], x, y, q); return road([["M", a], ["Q", b, d], ["Q", e, a], ["Z"]], size < 0.9); }, n1 = (v) => Math.round(v * 10) / 10;
  return (
    <g opacity={o}>
      <defs>{bloom && <g id={id}><path d={[0, 72, 144, 216, 288].map((q) => { const p = put([[0, 0], [-1.5, -0.9], [-0.9, -2.2], [0, -1.9], [0.9, -2.2], [1.5, -0.9]], 0, 0, q); return road([["M", p[0]], ["C", p[1], p[2], p[3]], ["C", p[4], p[5], p[0]], ["Z"]]); }).join("")} fill={c} stroke={dusk(c, 0.5)} strokeWidth="0.22" /><circle r="0.62" fill={glow(c, 0.7)} /></g>}</defs>
      <path d={through(stem.filter((_, i) => i % 3 === 0 || i === n))} fill="none" stroke={leaf} strokeWidth={n2(0.5 * size)} strokeLinecap="round" />
      <path d={leaves.map((one) => blade(one, 1) + blade(one, -1)).join("")} fill={leaf} />
      {bloom && flowers.map(([x, y, q, s], i) => <use key={i} href={`#${id}`} transform={`translate(${n1(x)} ${n1(y)})rotate(${Math.round(q)})scale(${n1(s)})`} />)}
    </g>
  );
}
/** A cut stone in a setting. shape: round, drop or star. */
export function Gem({ x, y, r = 2, c, gold = "#e8c27f", shape = "round" }) {
  const rim = threadOf(gold), out = { round: `M${p2(x - r, y)}A${n2(r)} ${n2(r)} 0 1 1 ${p2(x + r, y)}A${n2(r)} ${n2(r)} 0 1 1 ${p2(x - r, y)}Z`, drop: `M${p2(x, y - r * 1.5)}C${p2(x + r * 0.5, y - r * 0.6)} ${p2(x + r, y - r * 0.1)} ${p2(x + r, y + r * 0.35)}A${n2(r)} ${n2(r)} 0 0 1 ${p2(x - r, y + r * 0.35)}C${p2(x - r, y - r * 0.1)} ${p2(x - r * 0.5, y - r * 0.6)} ${p2(x, y - r * 1.5)}Z`, star: through(put(trace(STAR, 2), x, y, 0, r / 2.4), true) + "Z" }[shape];
  return (
    <g strokeLinejoin="round">
      <path d={out} transform="translate(.250 .500)" fill={rim} stroke={rim} strokeWidth={n2(r * 0.5)} opacity="0.3" />
      <path d={out} fill={gold} stroke={rim} strokeWidth={n2(r * 0.55 + 0.35)} /><path d={out} fill={c} stroke={gold} strokeWidth={n2(r * 0.5)} />
      <path d={`M${p2(x - r * 0.62, y + r * 0.05)}L${p2(x - r * 0.1, y - r * 0.55)}L${p2(x + r * 0.25, y - r * 0.05)}L${p2(x - r * 0.15, y + r * 0.4)}Z`} fill="#fff" opacity="0.72" /><path d={`M${p2(x + r * 0.65, y)}A${n2(r * 0.68)} ${n2(r * 0.68)} 0 0 1 ${p2(x - r * 0.2, y + r * 0.64)}L${p2(x + r * 0.1, y + r * 0.2)}Z`} fill={dusk(c, 0.7)} opacity="0.55" />
    </g>
  );
}
/** Little lights on cloth: sequins and dewdrops, [[x, y, r], …]. */
export const Sparkles = ({ at, c = "#fff", o = 0.95 }) => <path d={at.map(([x, y, r = 1.2]) => `M${p2(x, y - r * 1.7)}Q${p2(x + r * 0.16, y - r * 0.16)} ${p2(x + r * 1.5, y)}Q${p2(x + r * 0.16, y + r * 0.16)} ${p2(x, y + r * 1.7)}Q${p2(x - r * 0.16, y + r * 0.16)} ${p2(x - r * 1.5, y)}Q${p2(x - r * 0.16, y - r * 0.16)} ${p2(x, y - r * 1.7)}Z`).join("")} fill={c} opacity={o} />;

export { beside, between, blend, calm, chance, clamp, drape, dusk, ease, evenly, glow, headings, isDark, isPale, lengthOf, lerp, n2, nick, p2, pen, put, road, steps, strip, threadOf, through, trace };
