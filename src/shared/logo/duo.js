// The two characters: the logo's "<" and "3", with a little face each, and the word they live with.
// "<" is you, "3" is your person. The opening (shared/opening) and the first-run screens
// (world/onboarding) both cast them from here.
//
// A character is the logo's own glyph (art.js) in a box that moves, turns and squashes from its feet,
// and a face on top that can open, close, smile, yawn and look around. With no face showing and no
// movement, it is the logo: that is how the launch image and every scene begin.
import { GLYPH_AT, GLYPH_BOX, LETTER_BOX, MARK, WORD, armsSvg, letterSvgs, ltSvg, markPoint, threeSvg, wordSvg } from "./art.js";
import { bake, track } from "./rig.js";

/** Off: the characters act with their bodies alone, and the logo never wears a face. */
export const FACES = true;

const r = (n) => Math.round(n * 1000) / 1000;
/** A still picture box in % of its parent: `box` inside `within`, both {x, y, w, h}. */
export const place = (box, within) =>
  `left:${r(((box.x - within.x) / within.w) * 100)}%;top:${r(((box.y - within.y) / within.h) * 100)}%;width:${r((box.w / within.w) * 100)}%;height:${r((box.h / within.h) * 100)}%;`;
const origin = (point, box) => `transform-origin:${r(((point.x - box.x) / box.w) * 100)}% ${r(((point.y - box.y) / box.h) * 100)}%;`;

// ---------- faces ----------

const PLUM = "#481531";
const FACE = {
  // Each face sits where the glyph is widest: the "<"'s point, the 3's waist. In the glyphs' own units.
  lt: { x: 247, y: 508, eyes: 29, cheek: "#f6b3cb", cheeks: 52 },
  three: { x: 668, y: 498, eyes: 30, cheek: "#ff9fb8", cheeks: 53 },
};
const FACE_SIZE = 190;
/** A face's own drawing board: 190 units square, its middle between the eyes. */
const board = (inner) => `<svg viewBox="-95 -95 190 190" aria-hidden="true" focusable="false">${inner}</svg>`;
const line = (d, width = 11) => `<path d="${d}" fill="none" stroke="${PLUM}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const eye = (x) => `<ellipse cx="${x}" cy="0" rx="14.5" ry="18.5" fill="${PLUM}"/><circle cx="${x + 4.5}" cy="-7" r="5.2" fill="#fff"/>`;
const FEATURES = {
  cheeks: (f) => `<ellipse cx="${-f.cheeks}" cy="27" rx="19" ry="11.5" fill="${f.cheek}"/><ellipse cx="${f.cheeks}" cy="27" rx="19" ry="11.5" fill="${f.cheek}"/>`,
  open: (f) => eye(-f.eyes) + eye(f.eyes),
  happy: (f) => line(`M${-f.eyes - 16} 6q16-21 32 0M${f.eyes - 16} 6q16-21 32 0`),
  asleep: (f) => line(`M${-f.eyes - 15} 0q15 13 30 0M${f.eyes - 15} 0q15 13 30 0`, 9.5),
  smile: () => line("M-12 17q12 13 24 0", 8.5),
  oh: () => `<ellipse cx="0" cy="27" rx="10.5" ry="12.5" fill="${PLUM}"/>`,
};

function faceMarkup(who, within) {
  if (!FACES) return "";
  const f = FACE[who];
  const at = markPoint(f.x, f.y);
  const box = { x: at.x - FACE_SIZE / 2, y: at.y - FACE_SIZE / 2, w: FACE_SIZE, h: FACE_SIZE };
  const features = Object.entries(FEATURES)
    .map(([name, draw]) => `<i class="duo__feature duo__feature--${name}">${name === "open" ? `<i class="duo__lid">${board(draw(f))}</i>` : board(draw(f))}</i>`)
    .join("");
  return `<i class="duo__face" style="${place(box, within)}">${features}</i>`;
}

// ---------- the cast ----------

/** One character. `arms`: the "<" that can open its arms; `box`: its picture box, in the mark's units. */
export function characterMarkup(who, { arms = false, box = GLYPH_BOX[who] } = {}) {
  const whole = `<i class="duo__whole">${who === "lt" ? ltSvg(box) : threeSvg(box)}</i>`;
  const limbs = arms
    ? armsSvg(box)
        .map((svg, i) => `<i class="duo__arm duo__arm--${i % 2 ? "low" : "up"}" style="${origin(GLYPH_AT.lt.point, box)}">${svg}</i>`)
        .join("")
    : "";
  return `<b class="duo__one duo__one--${who}" style="${origin(GLYPH_AT[who].foot, box)}">${whole}${limbs}${faceMarkup(who, box)}</b>`;
}
/** Where a character's box goes inside the mark's 1024 square. */
export const characterPlace = (who) => place(GLYPH_BOX[who], { x: 0, y: 0, w: MARK, h: MARK });

/** The word: one picture, or six letters that share a baseline. */
export function wordMarkup({ ink, letters = false }) {
  if (!letters) return `<i class="duo__word">${wordSvg(ink)}</i>`;
  return letterSvgs(ink)
    .map((svg, i) => `<i class="duo__letter" style="${place(LETTER_BOX[i], WORD)}transform-origin:50% 84%;">${svg}</i>`)
    .join("");
}

// ---------- directing them ----------

const SWAP = 34; // ms: how fast one look turns into the next

/**
 * A face over time. `looks`: [[ms, {eyes: "open"|"happy"|"asleep"|"none", mouth: "smile"|"oh"|"none", cheeks: 0..}], …];
 * what a look leaves out stays as it was. `gaze`: {x, y} tracks in points (where they look). `blinks`: ms.
 * `start`: the look it already has (none: a face that isn't there yet, as on the launch image).
 */
export const BLANK = Object.freeze({ eyes: "none", mouth: "none", cheeks: 0 });
export function actFace(one, { looks, gaze = {}, blinks = [], start = BLANK, to, u }) {
  const face = one.querySelector(".duo__face");
  if (!face) return [];
  const list = [];
  let last = { ...BLANK, ...start };
  const steps = [[0, last], ...looks.map(([t, look]) => [t, (last = { ...last, ...look })])];
  const shown = (pick) => (t) => {
    let value = pick(steps[0][1]);
    for (let i = 1; i < steps.length; i++) {
      const [at, look] = steps[i];
      if (t < at) break;
      const next = pick(look);
      const p = Math.min(1, (t - at) / SWAP);
      value += (next - value) * p;
    }
    return value;
  };
  const feature = (name) => face.querySelector(`.duo__feature--${name}`);
  const used = (key, name) => steps.some(([, look]) => look[key] === name);
  // (A face that carries on only unfolds its eyes when they were shut.)
  const opens = steps.filter(([, look], i) => i && look.eyes === "open" && (start === BLANK || steps[i - 1][1].eyes !== "open"));
  const lids = (t) => {
    // Opening eyes unfold; a blink folds them shut and back.
    let lid = 1;
    for (const [at] of opens) if (t >= at && t < at + 150) lid = Math.min(lid, track([at, 0.1], [at + 90, 1.16], [at + 150, 1])(t));
    for (const at of blinks) if (t >= at && t < at + 150) lid = Math.min(lid, track([at, 1], [at + 55, 0.08], [at + 80, 0.08], [at + 150, 1])(t));
    return lid;
  };
  for (const name of ["open", "happy", "asleep"]) {
    if (used("eyes", name)) list.push(bake(feature(name), { o: shown((look) => (look.eyes === name ? 1 : 0)), ...(name === "open" ? { sy: lids } : {}) }, { to, u }));
  }
  for (const name of ["smile", "oh"]) {
    if (used("mouth", name)) list.push(bake(feature(name), { o: shown((look) => (look.mouth === name ? 1 : 0)), ...(name === "oh" ? { s: shown((look) => (look.mouth === "oh" ? (look.wide ?? 1) : 0.4)) } : {}) }, { to, u }));
  }
  const blush = shown((look) => look.cheeks ?? 0);
  list.push(bake(feature("cheeks"), { o: (t) => Math.min(1, blush(t)), s: (t) => 0.8 + 0.2 * blush(t) }, { to, u }));
  if (gaze.x || gaze.y || gaze.r) list.push(bake(face, gaze, { to, u }));
  return list;
}

/** Opens and closes the "<"'s arms: `open` is degrees for each arm over time (negative: it closes). */
export function actArms(one, open, { to, u, from = 0 }) {
  const list = [];
  const whole = one.querySelector(".duo__whole");
  // The arms stand in for the whole "<" while they move: the same picture, so the swap doesn't show.
  list.push(whole.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1, delay: from, fill: "both" }));
  one.querySelectorAll(".duo__arm").forEach((arm) => {
    const way = arm.classList.contains("duo__arm--up") ? -1 : 1;
    list.push(arm.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1, delay: from, fill: "both" }));
    list.push(bake(arm, { r: (t) => way * open(t) }, { to, u }));
  });
  return list;
}
