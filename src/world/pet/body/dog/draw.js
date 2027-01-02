// Puts the bones of a moment (rig.js) on a canvas: head.js draws its head, body.js the rest, breeds.js says what makes it a corgi or
// a husky. One canvas for the whole pet, so the page has one thing to move. No state in here.
//
// Turning round isn't a mirror: seen from above its back is a bow (turn.js), its chest is round before its hips are, and halfway it
// stands there round and short, looking at you. The head has a depth of its own and turns by itself.
import { hangOn } from "../hangOn.js";
import { MIDDLE, legFill, legInk, legOf, legOver, ruffFill, ruffInk, tailOf, trunk, trunkFill, trunkInk } from "./body.js";
import { headOf } from "./head.js";
import { backTufts } from "../tufts.js";
import { clamp, mix, pen } from "./shapes.js";

export { MIDDLE };
export const INK = "#46152a";

// ---------- colours ----------
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hex = (c) => `#${c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("")}`;
const coats = new Map();
/** Its colours when nobody looked after it: the same, greyer. */
function dulled(breed, by) {
  let kept = coats.get(breed);
  if (!kept) coats.set(breed, (kept = []));
  const at = Math.round(by * 20);
  if (kept[at]) return kept[at];
  const out = {};
  for (const [key, color] of Object.entries(breed.colors)) {
    if (!by || color[0] !== "#" || color.length !== 7) out[key] = color;
    else {
      const c = rgb(color), grey = c[0] * 0.35 + c[1] * 0.5 + c[2] * 0.15;
      out[key] = hex(c.map((v, i) => mix(v, grey * 0.94 + [6, 3, 4][i], by)));
    }
  }
  return (kept[at] = out);
}

// On its back its tag has slid down onto its chest: how far, and how it lies there.
const LIES = { x: -15, y: -3, tilt: -6 };
/** Where its collar goes at this moment; what it looks like is collar.js. `part`: "band", "tag", or both. */
function collarOf(ctx, breed, b, look, map, part) {
  const L = b.line, B = breed.band;
  const [cx, cy] = map(L[2]), [nx, ny] = map(L[3]);
  const k = b.turned ? clamp(b.turned.chest, -1, 1) : b.turn;
  const x = mix(cx, nx, B.at) + (B.x ?? 0) * k, y = Math.min(mix(cy, ny, B.at) + B.down, 73);
  const deg = clamp(-(b.upDeg - breed.back[1]) * 0.3 * k, -20, 20) + 8 * k;
  hangOn(ctx, { x, y, w: B.w, deg, k, swing: b.tag, pen: pen.k }, look, part, clamp(b.roll - 1, 0, 1), LIES);
}

/** A leg on its way from one side to the other: as thick as both, `q` of the near one. */
function between2(breed, key, q) {
  const [n, f] = [breed.legs[`${key[0]}n`], breed.legs[`${key[0]}f`]], out = { ...n };
  for (const part in f) if (typeof f[part] === "number" && typeof n[part] === "number") out[part] = mix(f[part], n[part], q);
  return out;
}

const BIT = { crumb: "#c98247", drop: "#9fd3f2", snot: "#cfe6f2", earth: "#a5714c" };
/** Crumbs, drops, earth: they fly, and they're gone. */
function bitsOf(ctx, bits, c, map) {
  for (const one of bits) {
    if (one.x == null) continue;
    ctx.globalAlpha = clamp((1.1 - one.t) * 4, 0, 1);
    const [x, y] = map([one.x, one.y]);
    ctx.beginPath();
    ctx.ellipse(x, y, one.r, one.r * (one.what === "drop" ? 1.4 : 0.86), one.spin, 0, 6.28319);
    ctx.fillStyle = BIT[one.what];
    ctx.fill();
    if (one.what === "crumb" || one.what === "earth") (ctx.strokeStyle = c.ink), (ctx.lineWidth = 0.7 * pen.k), ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/**
 * The whole pet at one moment. `ctx` stands on the sheet (100 by 92, the ground at 86). `look`: { collar: { band, light },
 * tag, dull: 0 to 1, rough: its fur, 0 to 1, holds: what's in its mouth (ctx, x, y, dir) }.
 */
export function drawPet(ctx, breed, bones, look) {
  const b = bones;
  b.dull = Math.round((look.dull ?? 0) * 20) / 20;
  b.rough = look.rough ?? 0;
  pen.k = look.fine ? 0.86 : 1;
  b.eyes = look.fine ? 1.1 : 1;
  b.holds = look.holds;
  const k = Math.abs(b.turn) < 0.06 ? 0.06 * (b.turn < 0 ? -1 : 1) : clamp(b.turn, -1.05, 1.05);
  const { turned } = b;
  const map = turned ? (p) => turned.bow.put(p) : ([x, y]) => [MIDDLE + (x - MIDDLE) * k, y];
  const c = dulled(breed, b.dull);
  ctx.lineCap = ctx.lineJoin = "round";

  const legs = {};
  for (const key of ["bf", "ff", "bn", "fn"]) {
    const one = b.legs[key];
    if (one.on) legs[key] = legOf(between2(breed, key, one.near), one, key[0] === "b", one.k);
    else legs[key] = legOf(breed.legs[key], { ...one, from: map(one.from), joint: map(one.joint), wrist: map(one.wrist) }, key[0] === "b", k);
  }
  const far = (key) => {
    legInk(ctx, legs[key], c);
    // (Turning, the one behind comes into the light, and the other one leaves it.)
    const shade = turned ? clamp(Math.abs(b.legs[key].k) * 1.5 - 0.2, 0, 1) : 1;
    if (shade < 1) legFill(ctx, legs[key], c, { near: "plain" });
    ctx.globalAlpha = key === "bn" ? 0 : shade;
    if (ctx.globalAlpha) legFill(ctx, legs[key], c, { near: false });
    ctx.globalAlpha = 1;
  };
  const near = (key, much = 1) => {
    if (much < 0.01) return;
    ctx.globalAlpha = much;
    legFill(ctx, legs[key], c, { near: true, roll: b.roll });
    ctx.globalAlpha = 1;
  };
  const tr = trunk(breed, b, k);
  // (Looking at you both hind legs are behind it, and both front ones before it: from one to the other softly.)
  const back = turned && b.roll < 0.5 ? clamp((0.56 - Math.abs(turned.hips)) / 0.16, 0, 1) : 0, front = turned && b.roll < 0.5 ? clamp((0.56 - Math.abs(turned.chest)) / 0.16, 0, 1) : 0;

  if (!b.wrap) tailOf(ctx, breed, b, c, map);
  far("bf"), back && far("bn"), far("ff");
  if (b.rough) backTufts(ctx, { line: b.line, roll: b.roll, map, k, much: b.rough, color: c.coat, ink: c.ink, width: 3.6 * pen.k });
  // Everything on this side has one outline.
  trunkInk(ctx, breed, b, c, tr);
  if (!back) legInk(ctx, legs.bn, c);
  legInk(ctx, legs.fn, c);
  ruffInk(ctx, breed, b, c, tr);
  trunkFill(ctx, breed, b, c, tr);
  near("bn", 1 - back);
  if (b.wrap) tailOf(ctx, breed, b, c, map);
  near("ff", front);
  near("fn");
  ruffFill(ctx, breed, b, c, tr);
  collarOf(ctx, breed, b, look, map, b.front ? "band" : null);
  headOf(ctx, breed, b, c, map(b.line[3]));
  if (b.bits?.length) bitsOf(ctx, b.bits, c, map);
  // (A leg before its face; and its name is never behind a paw.)
  if (b.front) legOver(ctx, legs[b.front], c), collarOf(ctx, breed, b, look, map, "tag");
}
