// Colour by number, the painter's hand: how each kind of thing is painted once its field has its colour. A field stays the shape and
// the paint it always was (pictures.js); what's here lies inside it: folds, grain, glaze, crumbs. SVG text, for paint.jsx.
// `k` is one field: { p: a pen, d: its outline, c: its paint, x, y, w, h, cx, cy: where it lies, n: its number, r: its own chance }.
import { blob, crescent, deep, f, many, mix, pale, rand, taper, through } from "../../_fine/lines.js";
import { fill, line, oval } from "../../_fine/ink.js";

const TAU = Math.PI * 2;
const box = (x, y, w, h) => `M${f(x)} ${f(y)}H${f(x + w)}V${f(y + h)}H${f(x)}Z`;
const poly = (points) => `M${points.map(([x, y]) => `${f(x)} ${f(y)}`).join("L")}Z`;
export const spot = (x, y, r, c, o = 1) => oval(x, y, r, r, c, o);

/** Where an outline lies: its corners, from the numbers in it (M L H V C A Z, all of them absolute). */
export function reach(d) {
  let x = 0, y = 0, left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  const see = () => { left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y); };
  for (const [, letter, rest] of d.matchAll(/([MLHVCAZ])([^MLHVCAZ]*)/g)) {
    const n = (rest.match(/-?\d*\.?\d+/g) ?? []).map(Number), step = { M: 2, L: 2, H: 1, V: 1, C: 6, A: 7 }[letter];
    for (let i = 0; step && i + step <= n.length; i += step) {
      if (letter === "H") x = n[i];
      else if (letter === "V") y = n[i];
      else [x, y] = [n[i + step - 2], n[i + step - 1]];
      see();
    }
  }
  return { x: left, y: top, w: right - left, h: bottom - top, cx: (left + right) / 2, cy: (top + bottom) / 2 };
}

// ---------------------------------------------------------------- the ground of everything
/** One paint, lit from above left. */
export const base = (k, hi = 0.24, lo = 0.2) => fill(k.d, k.p.lin([k.x, k.y, k.x + k.w * 0.7, k.y + k.h], pale(k.c, hi), [0.45, k.c], deep(k.c, lo)));
/** The marks of a flat brush: wide, soft, each a little lighter or darker than its neighbour. */
export const strokes = (k, n = 26, { a = -0.35, long = 90, w = 13, o = 0.13 } = {}) => many(n, k.n + 31, (i, r) => {
  const x = k.x + r() * k.w, y = k.y + r() * k.h, at = a + (r() - 0.5) * 0.5, l = long * (0.5 + r() * 0.7), [dx, dy] = [Math.cos(at) * l * 0.5, Math.sin(at) * l * 0.5];
  return line(`M${f(x - dx)} ${f(y - dy)}Q${f(x + (r() - 0.5) * l * 0.2)} ${f(y + (r() - 0.5) * l * 0.2)} ${f(x + dx)} ${f(y + dy)}`, r() < 0.5 ? pale(k.c, 0.5) : deep(k.c, 0.3), f(w * (0.5 + r() * 0.7)), f(o * (0.4 + r() * 0.8)));
}).join("");
/** The rim of a thing, inside its outline: light where the light comes from, its own shade across from it. */
export const rim = (k, { hi = 0.8, lo = 0.5, w = 3, light = pale(k.c, 0.85), dark = deep(k.c, 0.5) } = {}) => `
  <path d="${k.d}" fill="none" stroke="${dark}" stroke-width="${w * 2.2}" stroke-opacity="${f(lo * 0.36)}" transform="translate(${f(-w * 0.42)} ${f(-w * 0.55)})"/><path d="${k.d}" fill="none" stroke="${dark}" stroke-width="${w}" stroke-opacity="${f(lo * 0.5)}" transform="translate(${f(-w * 0.2)} ${f(-w * 0.28)})"/>
  <path d="${k.d}" fill="none" stroke="${light}" stroke-width="${f(w * 0.8)}" stroke-opacity="${hi}" transform="translate(${f(w * 0.26)} ${f(w * 0.34)})"/>`;
export const gloss = (x, y, rx, ry, a = -35, o = 0.85) => `<ellipse rx="${f(rx)}" ry="${f(ry)}" transform="translate(${f(x)} ${f(y)}) rotate(${a})" fill="#fff" fill-opacity="${o}"/>`;
export const glint = (x, y, r = 5, o = 0.95) => `<path d="M${f(x)} ${f(y - r)}Q${f(x + r * 0.1)} ${f(y - r * 0.1)} ${f(x + r)} ${f(y)}Q${f(x + r * 0.1)} ${f(y + r * 0.1)} ${f(x)} ${f(y + r)}Q${f(x - r * 0.1)} ${f(y + r * 0.1)} ${f(x - r)} ${f(y)}Q${f(x - r * 0.1)} ${f(y - r * 0.1)} ${f(x)} ${f(y - r)}Z" fill="#fff" fill-opacity="${o}"/>`;

// ---------------------------------------------------------------- walls, floors, cloth
const sprigs = (k, step) => {
  const d = deep(k.c, 0.34), cols = Math.ceil(k.w / step);
  const one = k.p.stamp(`${line("M0 9C.6 5-.6 1 0-3M0 6C-2.600 5.500-4 3.600-4.200 1.400M0 4C2.600 3.400 3.900 1.800 4-.4", d, 0.55)}${[0, 1, 2, 3, 4].map((a) => oval(0, -2.1, 1.05, 1.7, mix(k.c, "#e2719f", 0.5), 0.9, `transform="translate(0 -5) rotate(${a * 72})"`)).join("")}${spot(0, -5, 0.8, "#fff1b8")}${oval(-4.4, 0.6, 0.9, 1.6, d, 0.8)}${oval(4.2, -1.2, 0.9, 1.6, d, 0.8)}`);
  return many(cols * Math.ceil(k.h / 44), 5, (i, r) => one(k.x + (i % cols) * step + step * 0.72, k.y + Math.floor(i / cols) * 44 + ((i % cols) % 2) * 22 + 10, { r: (r() - 0.5) * 16, o: 0.62 })).join("");
};
/** Papered wall: soft stripes with a small sprig between them, brighter where the lamp is. `sprig`: what's printed on it. */
export const paper = ({ step = 30, light = [90, 60, 300], sprig = true, tone = "#fffaf2" } = {}) => (k) => `
  ${fill(k.d, k.p.lin([k.x, k.y, k.x + k.w * 0.6, k.y + k.h], pale(k.c, 0.2), [0.5, k.c], deep(k.c, 0.1)))}
  ${many(Math.ceil(k.w / step), 3, (i, r) => fill(box(k.x + i * step, k.y, step * 0.42, k.h), tone, f(0.24 + r() * 0.1))).join("")}
  ${line(many(Math.ceil(k.w / step), 4, (i) => `M${f(k.x + i * step - 2)} ${f(k.y)}V${f(k.y + k.h)}M${f(k.x + i * step + step * 0.42 + 2)} ${f(k.y)}V${f(k.y + k.h)}`).join(""), deep(k.c, 0.24), 0.5, 0.34)}
  ${sprig ? sprigs(k, step) : ""}
  ${strokes(k, 26, { o: 0.09, w: 22, long: 130 })}
  ${k.p.soft(light[0], light[1], light[2], light[2], "#fffdf4", 0.42)}`;
/** Boards going away from you (or lying side by side): grain, knots, a seam between them. `rows`: how many. */
export const boards = ({ rows = 4, fan = 0, gloss: shine = 0.35, seams = true, at = null } = {}) => (k) => {
  const ys = at ?? Array.from({ length: rows + 1 }, (_, i) => k.y + k.h * (i / rows) ** (1 + fan)), dark = deep(k.c, 0.5);
  return `${base(k, 0.18, 0.2)}
  ${ys.slice(0, -1).map((y, i) => {
    const h = ys[i + 1] - y, r = rand(k.n * 7 + i + 2), c = mix(pale(k.c, 0.12), deep(k.c, 0.16), r());
    const grain = many(Math.max(3, Math.round(h / 4)), k.n + i * 5, (j, q) => { const v = y + (h * (j + 0.3 + q() * 0.5)) / Math.max(3, Math.round(h / 4)), a = k.x + q() * k.w * 0.4, b = a + k.w * (0.25 + q() * 0.6), s = (q() - 0.5) * 3; return `M${f(a)} ${f(v)}C${f(a + (b - a) * 0.3)} ${f(v + s)} ${f(a + (b - a) * 0.7)} ${f(v - s)} ${f(b)} ${f(v + s * 0.4)}`; }).join("");
    const kx = k.x + k.w * (0.12 + r() * 0.76), ky = y + h * (0.35 + r() * 0.3), ks = Math.min(1.5, h / 22);
    return `${fill(box(k.x, y, k.w, h), c, 0.6)}${line(grain, dark, 0.55, 0.34)}
      ${h > 15 ? `<g transform="translate(${f(kx)} ${f(ky)}) scale(${f(ks)} ${f(ks * 0.6)})">${oval(0, 0, 4, 3.4, dark, 0.4)}${[6.4, 9.4, 13].map((q, j) => `<ellipse rx="${q}" ry="${f(q * 0.72)}" fill="none" stroke="${dark}" stroke-width=".7" stroke-opacity="${f(0.4 - j * 0.09)}"/>`).join("")}</g>` : ""}
      ${seams && i ? `${line(`M${f(k.x)} ${f(y)}H${f(k.x + k.w)}`, deep(k.c, 0.62), 1, 0.75)}${line(`M${f(k.x)} ${f(y + 1.2)}H${f(k.x + k.w)}`, pale(k.c, 0.6), 0.8, 0.6)}` : ""}`;
  }).join("")}
  ${strokes(k, 14, { a: 0, long: 160, w: 9, o: 0.1 })}${shine ? k.p.soft(k.x + k.w * 0.3, k.y + k.h * 0.16, k.w * 0.5, k.h * 0.4, "#fff6e4", shine) : ""}`;
};
/** Something woven or sewn: a fold or two, a hem with its stitches, and what's printed on it. */
export const cloth = ({ print = "dots", folds = 3, hem = true } = {}) => (k) => {
  const w = pale(k.c, 0.78), dark = deep(k.c, 0.42);
  const printed = {
    dots: () => many(Math.round((k.w * k.h) / 62) + 4, k.n + 2, (i, r) => { const col = i % 7, row = Math.floor(i / 7); return spot(k.x + (col + (row % 2) * 0.5) * (k.w / 6.5) + r(), k.y + row * (k.w / 7.5) + 4 + r(), Math.max(1, k.w / 34), w, 0.85); }).join(""),
    stripes: () => many(6, k.n, (i) => fill(poly([[k.x + (i * k.w) / 6, k.y], [k.x + ((i + 0.45) * k.w) / 6, k.y], [k.cx + (i + 0.45 - 3) * k.w * 0.07, k.y + k.h], [k.cx + (i - 3) * k.w * 0.07, k.y + k.h]]), w, 0.62)).join(""),
    hearts: () => many(12, k.n, (i) => { const col = i % 4, row = Math.floor(i / 4); return little(k.x + (col + 0.5 + (row % 2) * 0.5) * (k.w / 4.4), k.y + 8 + row * 12, 5.4, w, 0.85); }).join(""),
    none: () => "",
  }[print]();
  return `${fill(k.d, k.p.lin([k.x, 0, k.x + k.w, 0], pale(k.c, 0.3), [0.34, k.c], [0.6, deep(k.c, 0.12)], [0.76, k.c], deep(k.c, 0.24)))}${printed}
  ${many(folds, k.n + 5, (i, r) => { const x = k.x + k.w * (0.26 + (i / Math.max(1, folds)) * 0.62) + r() * 3, b = k.cx + (x - k.cx) * 0.25; return `${fill(taper([[x, k.y], [x + (b - x) * 0.5 + 1, k.y + k.h * 0.45], [b, k.y + k.h * 0.92]], k.w * 0.09, 0.5), dark, 0.2)}${line(`M${f(x - k.w * 0.05)} ${f(k.y)}Q${f(x + (b - x) * 0.5 - k.w * 0.04)} ${f(k.y + k.h * 0.45)} ${f(b)} ${f(k.y + k.h * 0.85)}`, "#fff", 0.9, 0.4)}`; }).join("")}
  ${fill(box(k.x, k.y - 4, k.w, 9), dark, 0.16)}
  ${hem ? `<path d="${k.d}" fill="none" stroke="${dark}" stroke-width="5.400" stroke-opacity=".16"/><path d="${k.d}" fill="none" stroke="${w}" stroke-width=".8" stroke-dasharray="2.200 1.700" stroke-opacity=".95" transform="translate(${f(k.cx * 0.13)} ${f(k.cy * 0.13)}) scale(.87)"/>` : ""}
  ${rim(k, { hi: 0.55, lo: 0.5, w: 1.6 })}`;
};
/** Velvet or silk hanging in folds; `at`: how each fold runs, from the top to the bottom. */
export const drape = (folds, { sheen = 0.5, w = 15 } = {}) => (k) => `
  ${fill(k.d, k.p.lin([k.x, 0, k.x + k.w, 0], k.c, deep(k.c, 0.1)))}
  ${folds.map((points, i) => { const s = w * (0.8 + (i % 3) * 0.16); return `${fill(taper(points, s, s * 0.55), deep(k.c, 0.5), 0.42)}${fill(taper(points.map(([x, y]) => [x - s * 0.2, y]), s * 0.45, s * 0.2), deep(k.c, 0.62), 0.4)}${fill(taper(points.map(([x, y]) => [x + s * 0.92, y]), s * 0.8, s * 0.36), pale(k.c, 0.5), f(sheen * 0.7))}${fill(taper(points.map(([x, y]) => [x + s * 1.02, y]), s * 0.24, s * 0.1), pale(k.c, 0.85), sheen)}`; }).join("")}
  ${strokes(k, 18, { a: 1.45, long: 70, w: 5, o: 0.12 })}`;

// ---------------------------------------------------------------- small things
/** A little heart as one path, `s` wide. */
export const little = (x, y, s, c, o = 1, turn = 0) => fill("M0 .42C-.18 .24-.5 .06-.5-.14C-.5-.32-.37-.42-.24-.42C-.12-.42-.04-.36 0-.26C.04-.36 .12-.42 .24-.42C.37-.42 .5-.32 .5-.14C.5 .06 .18 .24 0 .42Z", c, o, `transform="translate(${f(x)} ${f(y)}) rotate(${turn}) scale(${f(s)})"`);
/** Metal foil cut to points, folded along every ray: one side of each in the light. `arms`, `R`, `r0`: as the field was cut. */
export const foil = (arms, inner = 0.4, { at = -90, glow = true } = {}) => (k) => {
  const R = Math.max(k.w, k.h) / 2 + 1, tip = (i) => { const a = ((at + (180 / arms) * i) * Math.PI) / 180, q = i % 2 ? R * inner : R; return [k.cx + Math.cos(a) * q, k.cy + (arms === 5 ? R * 0.05 : 0) + Math.sin(a) * q, a]; };
  const mid = [k.cx, k.cy + (arms === 5 ? R * 0.05 : 0)];
  return `${base(k, 0.3, 0.2)}${Array.from({ length: arms * 2 }, (_, i) => { const a = tip(i), b = tip(i + 1), side = Math.cos((a[2] + b[2]) / 2 + (i === arms * 2 - 1 ? Math.PI : 0) + (i % 2 ? 0.55 : -0.55) + Math.PI * 0.75); return fill(poly([mid, a, b]), side > 0 ? pale(k.c, 0.75) : deep(k.c, 0.42), f(0.2 + Math.abs(side) * 0.6)); }).join("")}
  ${line(Array.from({ length: arms }, (_, i) => `M${f(mid[0])} ${f(mid[1])}L${f(tip(i * 2)[0])} ${f(tip(i * 2)[1])}`).join(""), "#fff", 0.6, 0.7)}${glow ? `${k.p.soft(mid[0] - R * 0.1, mid[1] - R * 0.12, R * 0.42, R * 0.42, "#fff", 0.85)}` : ""}`;
};
/** A heart (or drop) of enamel or sugar: domed, shiny, light from above left, some of it coming back below. */
export const glazed = ({ shade = 0.42, shine = 1, speck = false } = {}) => (k) => {
  const s = Math.max(k.w, k.h);
  return `${fill(k.d, k.p.rad([k.cx - s * 0.12, k.cy - s * 0.18, s * 0.78], pale(k.c, 0.55), [0.4, k.c], deep(k.c, shade)))}
  ${speck ? many(Math.round(s / 2.4), k.n, (i, r) => spot(k.x + r() * k.w, k.y + r() * k.h, 0.5 + r() * 0.6, r() < 0.6 ? "#fff" : deep(k.c, 0.4), f(0.4 + r() * 0.4))).join("") : ""}
  ${rim(k, { w: Math.max(1, s * 0.07), hi: 0.6, lo: 0.55 })}
  ${k.p.soft(k.cx + s * 0.16, k.cy + s * 0.2, s * 0.24, s * 0.16, pale(k.c, 0.7), 0.6)}
  ${gloss(k.cx - s * 0.24, k.cy - s * 0.2, s * 0.13, s * 0.075, -42, 0.9 * shine)}${gloss(k.cx - s * 0.33, k.cy - s * 0.04, s * 0.032, s * 0.032, 0, 0.75 * shine)}${gloss(k.cx + s * 0.2, k.cy - s * 0.27, s * 0.07, s * 0.034, 32, 0.6 * shine)}`;
};
/** Mist or steam in the shape of the field. */
export const vapour = (k) => { const s = Math.max(k.w, k.h); return `${fill(k.d, k.p.rad([k.cx - s * 0.1, k.cy - s * 0.14, s * 0.7], pale(k.c, 0.86), [0.55, pale(k.c, 0.3)], k.c))}${rim(k, { w: s * 0.07, hi: 0.9, lo: 0.3 })}${line(`M${f(k.cx - s * 0.22)} ${f(k.cy + s * 0.06)}C${f(k.cx - s * 0.1)} ${f(k.cy - s * 0.16)} ${f(k.cx + s * 0.16)} ${f(k.cy - s * 0.12)} ${f(k.cx + s * 0.12)} ${f(k.cy + s * 0.05)}S${f(k.cx - s * 0.08)} ${f(k.cy + s * 0.12)} ${f(k.cx - s * 0.03)} ${f(k.cy)}`, "#fff", s * 0.045, 0.75)}${gloss(k.cx - s * 0.23, k.cy - s * 0.2, s * 0.1, s * 0.055, -40, 0.95)}`; };
/** Baked: golden in the middle, browner at the edge, pricked, with sugar on it. */
export const baked = ({ holes = [], sugar = 26 } = {}) => (k) => `
  ${fill(k.d, k.p.rad([k.cx - k.w * 0.08, k.cy - k.h * 0.1, Math.max(k.w, k.h) * 0.62], "#f9dfa6", [0.5, k.c], [0.82, mix(k.c, "#c47d34", 0.45)], mix(k.c, "#a65f22", 0.7)))}
  ${many(34, k.n + 4, (i, r) => oval(k.x + r() * k.w, k.y + r() * k.h, 0.8 + r() * 1.8, 0.6 + r() * 1.1, r() < 0.55 ? "#c98a3e" : "#fff0c4", f(0.14 + r() * 0.22))).join("")}
  ${rim(k, { w: 2.6, hi: 0.75, lo: 0.7, light: "#fff1c8", dark: "#8a4a16" })}
  ${holes.map(([x, y]) => `${spot(x, y, 1.5, "#8a4a16", 0.75)}${line(crescent(x, y, 1.6, 0.05, 0.45, 0.5), "#fff0c8", 0.4, 0.8)}`).join("")}
  ${many(sugar, k.n + 9, (i, r) => { const x = k.x + r() * k.w, y = k.y + r() * k.h, a = r() * 90; return `<rect x="-.75" y="-.75" width="1.500" height="1.500" transform="translate(${f(x)} ${f(y)}) rotate(${f(a)}) scale(${f(0.7 + r() * 0.6)})" fill="#fffdf4" fill-opacity=".9" stroke="#c98a3e" stroke-width=".25"/>`; }).join("")}`;
/** Icing or cream: thick, soft, a bright edge where it's highest. `sprinkles`: how many. */
export const icing = ({ sprinkles = 0, colours = ["#fff3c4", "#9fd9c6", "#b79be0", "#fff"] } = {}) => (k) => `
  ${fill(k.d, k.p.lin([k.x, k.y, k.x + k.w * 0.3, k.y + k.h], pale(k.c, 0.5), [0.45, k.c], deep(k.c, 0.2)))}
  ${rim(k, { w: 3.4, hi: 0.95, lo: 0.6, light: "#fff" })}
  ${many(sprinkles, k.n + 12, (i, r) => { const x = k.x + k.w * (0.08 + r() * 0.84), y = k.y + k.h * (0.1 + r() * 0.72), a = r() * 180, c = colours[i % colours.length]; return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})">${line("M-1.900 .5H1.900", deep(k.c, 0.5), 1.7, 0.35)}${line("M-1.900 0H1.900", c, 1.6)}${line("M-1.500-.4H.8", "#fff", 0.4, 0.8)}</g>`; }).join("")}`;

// ---------------------------------------------------------------- china, metal, glass
/** Glazed china seen a little from above: a flat ring with its rim, the hollow in the middle. */
export const saucer = ({ hollow = 0.62, gold = true } = {}) => (k) => {
  const { cx, cy } = k, [a, b] = [k.w / 2, k.h / 2], ring = (q, up = 0) => `M${f(cx - a * q)} ${f(cy - up)}A${f(a * q)} ${f(b * q)} 0 1 1 ${f(cx + a * q)} ${f(cy - up)}A${f(a * q)} ${f(b * q)} 0 1 1 ${f(cx - a * q)} ${f(cy - up)}Z`;
  return `${fill(k.d, k.p.lin([k.x, k.y, k.x + k.w, k.y + k.h], pale(k.c, 0.62), [0.35, k.c], [0.75, deep(k.c, 0.16)], deep(k.c, 0.34)))}
  ${gold ? `${line(ring(0.93, 0.6), "#8d5310", 1.7, 0.55)}${line(ring(0.93, 0.9), "#ffe9a6", 1.1)}` : ""}
  ${many(20, k.n, (i) => { const t = (i / 20) * TAU, x = cx + Math.cos(t) * a * 0.79, y = cy + Math.sin(t) * b * 0.79; return `${little(x, y, 5.6, pale(k.c, 0.9), 0.75, 0)}`; }).join("")}
  <path d="${ring(hollow)}" fill="${k.p.lin([cx - a * hollow, cy - b, cx + a * hollow, cy + b], deep(k.c, 0.34), [0.5, k.c], pale(k.c, 0.42))}"/>${line(ring(hollow), deep(k.c, 0.5), 0.6, 0.5)}
  ${line(ring(0.985, 0.4), "#fff", 1, 0.55)}
  ${line(`M${f(cx - a * 0.9)} ${f(cy + b * 0.1)}A${f(a * 0.9)} ${f(b * 0.86)} 0 0 0 ${f(cx - a * 0.3)} ${f(cy + b * 0.8)}`, "#fff", 2.6, 0.7)}${line(`M${f(cx + a * 0.72)} ${f(cy + b * 0.6)}A${f(a * 0.9)} ${f(b * 0.9)} 0 0 0 ${f(cx + a * 0.9)} ${f(cy + b * 0.1)}`, "#fff", 1.2, 0.5)}`;
};
/** Something round and upright (a cup, a pot, a candle): a bright band left of the middle, the shade on the right, light coming back at its very edge. */
export const turned = ({ hi = 0.75, lo = 0.42, back = 0.3, dark = null } = {}) => (k) => {
  const shade = dark ?? deep(k.c, lo);
  return `${fill(k.d, k.p.lin([k.x, 0, k.x + k.w, 0], mix(k.c, shade, 0.5), [0.12, mix(k.c, shade, 0.14)], [0.3, pale(k.c, hi)], [0.5, k.c], [0.84, shade], [0.95, mix(shade, k.c, back)], shade))}`;
};
/** A blown glass wall: nearly nothing in the middle, thick and bright at its edges, a window in it. */
export const glass = ({ window: win = true, tint = "#7fb4dc" } = {}) => (k) => `
  ${fill(k.d, k.p.rad([k.cx, k.cy, Math.max(k.w, k.h) * 0.6], mix(k.c, "#ffffff", 0.55), [0.62, k.c], [0.88, mix(k.c, tint, 0.55)], mix(k.c, tint, 0.85)))}
  <path d="${k.d}" fill="none" stroke="${mix(tint, "#3f5f94", 0.4)}" stroke-width="5" stroke-opacity=".3"/><path d="${k.d}" fill="none" stroke="#fff" stroke-width="2.200" stroke-opacity=".95" transform="translate(${f(k.cx * 0.075)} ${f(k.cy * 0.075)}) scale(.925)" stroke-dasharray="${f(k.h * 0.55)} ${f(k.h * 0.4)} ${f(k.h * 0.2)} ${f(k.h * 9)}"/>
  ${win ? `${line(`M${f(k.x + k.w * 0.18)} ${f(k.cy + k.h * 0.1)}Q${f(k.x + k.w * 0.13)} ${f(k.cy - k.h * 0.12)} ${f(k.x + k.w * 0.27)} ${f(k.y + k.h * 0.2)}`, "#fff", Math.max(1.4, k.w * 0.055), 0.95)}${line(`M${f(k.x + k.w * 0.86)} ${f(k.cy + k.h * 0.2)}Q${f(k.x + k.w * 0.92)} ${f(k.cy)} ${f(k.x + k.w * 0.85)} ${f(k.cy - k.h * 0.16)}`, "#fff", Math.max(0.8, k.w * 0.025), 0.75)}` : ""}`;
/** What's in the glass: deeper below, a bright skin on top, bubbles rising, light caught at the bottom right. */
export const liquid = ({ top = null, bubbles = 9, flat = 0.12 } = {}) => (k) => {
  const y = top ?? k.y;
  return `${fill(k.d, k.p.lin([k.x, k.y, k.x + k.w * 0.4, k.y + k.h], pale(k.c, 0.3), [0.36, k.c], deep(k.c, 0.36)))}
  ${k.p.soft(k.cx + k.w * 0.16, k.y + k.h * 0.74, k.w * 0.32, k.h * 0.24, pale(k.c, 0.8), 0.75)}
  <path d="${k.d}" fill="none" stroke="${deep(k.c, 0.6)}" stroke-width="4" stroke-opacity=".26"/>
  ${oval(k.cx, y + 1.4, k.w * 0.5, Math.max(1.8, k.w * flat * 0.5), pale(k.c, 0.62), 0.95)}${line(`M${f(k.cx - k.w * 0.46)} ${f(y + 1.6)}A${f(k.w * 0.46)} ${f(Math.max(1.8, k.w * flat * 0.5))} 0 0 0 ${f(k.cx + k.w * 0.46)} ${f(y + 1.6)}`, deep(k.c, 0.45), 0.6, 0.6)}
  ${many(bubbles, k.n + 6, (i, r) => { const x = k.x + k.w * (0.2 + r() * 0.6), v = k.y + k.h * (0.24 + r() * 0.62), s = 0.8 + r() * 1.9; return `<circle cx="${f(x)}" cy="${f(v)}" r="${f(s)}" fill="#fff" fill-opacity=".2" stroke="#fff" stroke-width=".5" stroke-opacity=".85"/>${spot(x - s * 0.3, v - s * 0.35, s * 0.28, "#fff")}`; }).join("")}
  ${line(`M${f(k.x + k.w * 0.16)} ${f(k.y + k.h * 0.34)}V${f(k.y + k.h * 0.62)}`, "#fff", Math.max(1.2, k.w * 0.05), 0.6)}`;
};
/** Cork: pale crumbs and dark holes, a cylinder with its upper end in the light. */
export const cork = (k) => `${turned({ hi: 0.5, lo: 0.4 })(k)}${many(Math.round((k.w * k.h) / 9), k.n + 3, (i, r) => oval(k.x + r() * k.w, k.y + r() * k.h, 0.4 + r() * 1.1, 0.3 + r() * 0.6, r() < 0.6 ? "#7a4a26" : "#f0cf9f", f(0.3 + r() * 0.4))).join("")}${oval(k.cx, k.y + 1.6, k.w * 0.46, 2, pale(k.c, 0.5), 0.8)}${rim(k, { w: 1.2, hi: 0.5, lo: 0.6 })}`;

// ---------------------------------------------------------------- things that grow
/** Hairs, blades, crumbs of the same tone go into one line together: `make(i, r)` answers [which of `tones`, its path]. */
const strands = (n, seed, tones, make) => { const all = tones.map(() => ""); many(n, seed, (i, r) => { const [t, d] = make(i, r); all[t] += d; }); return tones.map(([c, w, o], t) => (all[t] ? line(all[t], c, w, o) : "")).join(""); };
/** A leaf: its rib from stem to tip, side veins, one half in the light. `turn`: degrees, as the field was turned. */
export const leaf = (turn = 0, size = 1) => (k) => {
  const [a, b] = [8 * size, 16 * size], dark = deep(k.c, 0.5);
  return `${base(k, 0.3, 0.24)}<g transform="translate(${f(k.cx)} ${f(k.cy)}) rotate(${turn})">
  ${fill(`M0 ${f(-b * 1.1)}Q${f(a * 0.15)} 0 0 ${f(b * 1.1)}H${f(a * 1.5)}V${f(-b * 1.1)}Z`, dark, 0.22)}${fill(crescent(-a * 0.1, 0, b * 0.62, 0.42, 0.62, a * 0.4), "#fff", 0.34)}
  ${line(many(5, 1, (i) => { const v = b * (0.7 - i * 0.32), s = a * (0.95 - Math.abs(i - 2) * 0.13); return `M0 ${f(v)}Q${f(-s * 0.6)} ${f(v - b * 0.08)} ${f(-s)} ${f(v - b * 0.3)}M0 ${f(v)}Q${f(s * 0.6)} ${f(v - b * 0.08)} ${f(s)} ${f(v - b * 0.3)}`; }).join(""), pale(k.c, 0.7), 0.55 * Math.sqrt(size), 0.85)}
  ${line(`M0 ${f(b)}Q${f(a * 0.12)} 0 0 ${f(-b * 0.92)}`, dark, 1 * Math.sqrt(size), 0.55)}${line(`M-.4 ${f(b)}Q${f(a * 0.08)} 0 -.3 ${f(-b * 0.92)}`, pale(k.c, 0.75), 0.6 * Math.sqrt(size), 0.95)}</g>${rim(k, { w: 1.3, hi: 0.45, lo: 0.45 })}`;
};
/** The crown of a tree or a bush: clumps of leaves, lit from above left. */
export const crown = (k) => `${base(k, 0.1, 0.3)}${many(46, k.n + 2, (i, r) => { const t = i / 46, a = r() * TAU, q = Math.sqrt(r()) * 0.96, x = k.cx + Math.cos(a) * q * k.w * 0.5, y = k.cy + Math.sin(a) * q * k.h * 0.5, lit = (k.cx - x) / k.w + (k.cy - y) / k.h; return fill(blob(x, y, k.w * 0.085, k.w * 0.065, i + 3, 0.2, 7), lit > 0.05 + (r() - 0.5) * 0.3 ? pale(k.c, 0.2 + t * 0.32) : deep(k.c, 0.2 + r() * 0.26), 0.85); }).join("")}${line(many(24, k.n + 8, (i, r) => { const x = k.x + k.w * (0.12 + r() * 0.76), y = k.y + k.h * (0.12 + r() * 0.76); return `M${f(x)} ${f(y)}q1.200-1.900 2.800-.5`; }).join(""), deep(k.c, 0.5), 0.5, 0.6)}${k.p.soft(k.cx - k.w * 0.18, k.cy - k.h * 0.22, k.w * 0.32, k.h * 0.26, "#fff8d8", 0.4)}`;
/** Grass and a hill: blades standing along its rolls, a few flowers. */
export const grass = ({ n = 210, flowers = 0, tones = ["#fff", "#f7b7cf", "#ffe08a"], o = 0.62 } = {}) => (k) => `${fill(k.d, k.p.lin([0, k.y, 0, k.y + k.h], pale(k.c, 0.2), [0.4, k.c], deep(k.c, 0.34)))}${strokes(k, 26, { a: 0.1, long: 110, w: 11, o: 0.13 })}
  ${strands(n, k.n + 6, [[pale(k.c, 0.42), 0.6, o], [deep(k.c, 0.36), 0.6, o], [pale(k.c, 0.42), 0.9, o], [deep(k.c, 0.36), 0.9, o]], (i, r) => { const x = k.x + r() * k.w, t = r(), y = k.y + k.h * (0.03 + t * 0.95), h = 2.5 + t * 5; return [(r() < 0.5 ? 0 : 1) + (t > 0.5 ? 2 : 0), `M${f(x)} ${f(y)}q${f((r() - 0.5) * 2)} ${f(-h * 0.6)} ${f((r() - 0.4) * 4)} ${f(-h)}`]; })}
  ${many(flowers, k.n + 9, (i, r) => { const x = k.x + k.w * (0.03 + r() * 0.94), t = 0.35 + r() * 0.6, y = k.y + k.h * t, s = 0.7 + t * 0.7, c = tones[i % tones.length]; return `<g transform="translate(${f(x)} ${f(y)}) scale(${f(s)})">${line("M0 0V5", deep(k.c, 0.4), 0.6, 0.8)}${[0, 1, 2, 3, 4].map((a) => oval(0, -1.7, 0.95, 1.4, c, 1, `transform="rotate(${a * 72})"`)).join("")}${spot(0, 0, 0.8, "#f0b43c")}</g>`; }).join("")}`;
/** Water in the air, lit from above: puffs with bright tops and a soft shade underneath. */
export const cloudy = (k) => `${fill(k.d, k.p.lin([0, k.y, 0, k.y + k.h], pale(k.c, 0.72), [0.55, k.c], deep(k.c, 0.2)))}${many(Math.max(5, Math.round(k.w / 16)), k.n + 2, (i, r) => { const x = k.x + k.w * (0.1 + r() * 0.8), y = k.y + k.h * (0.42 + r() * 0.3), s = k.h * (0.24 + r() * 0.2); return `${k.p.soft(x, y, s * 1.3, s, "#fff", 0.7)}`; }).join("")}${[[-0.24, 0.1, 0.34], [0.06, -0.06, 0.42], [0.3, 0.2, 0.26]].map(([x, y, s]) => fill(crescent(k.cx + x * k.w, k.cy + y * k.h, s * k.h, 0.56, 0.9, 2), "#fff", 0.7)).join("")}${fill(k.d, k.p.lin([0, k.y + k.h * 0.6, 0, k.y + k.h], ["0", deep(k.c, 0.3), 0], [1, deep(k.c, 0.36), 0.5]))}${rim(k, { w: 1.5, hi: 0.9, lo: 0.15 })}`;
/** Fur: many short hairs that follow the body, `way(x, y)`: which way they lie there, in radians. `lift`: how much lighter the lit ones are. */
export const fur = (way, { n = 260, long = 6, hi = 0.35, lo = 0.2, lift = 0.8 } = {}) => (k) => `${fill(k.d, k.p.rad([k.cx - k.w * 0.16, k.cy - k.h * 0.26, Math.max(k.w, k.h) * 0.68], pale(k.c, hi), [0.52, k.c], deep(k.c, lo)))}${strands(n, k.n + 5, [[deep(k.c, 0.36), 0.7, 0.34], [pale(k.c, lift), 0.7, 0.75]], (i, r) => { const x = k.x + r() * k.w, y = k.y + r() * k.h, a = way(x, y) + (r() - 0.5) * 0.6, l = long * (0.6 + r() * 0.8), low = (x - k.cx) / k.w + (y - k.cy) / k.h > (r() - 0.4) * 0.9; return [low ? 0 : 1, `M${f(x)} ${f(y)}q${f(Math.cos(a + 0.2) * l * 0.5)} ${f(Math.sin(a + 0.2) * l * 0.5)} ${f(Math.cos(a) * l)} ${f(Math.sin(a) * l)}`]; })}`;
/** Where one coat meets another: hairs of both cross the edge of an oval patch. */
export const fringe = (cx, cy, rx, ry, c, other, way, n = 60, long = 6) => strands(n, 7, [[c, 1, 0.9], [other, 0.9, 0.9]], (i, r) => { const t = (i / n) * TAU + r() * 0.08, q = 0.93 + r() * 0.08, x = cx + Math.cos(t) * rx * q, y = cy + Math.sin(t) * ry * q, a = way(x, y) + (r() - 0.5) * 0.7, l = long * (0.6 + r() * 0.7), out = Math.cos(a) * Math.cos(t) + Math.sin(a) * Math.sin(t) > 0; return [out ? 0 : 1, `M${f(x - Math.cos(a) * l * 0.4)} ${f(y - Math.sin(a) * l * 0.4)}l${f(Math.cos(a) * l)} ${f(Math.sin(a) * l)}`]; });
export { TAU, box, fill, line, oval, poly, through };
