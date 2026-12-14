// The big line of every first-run step, and how it writes itself: the slideshow's own five ways
// (design/intro PROPOSAL.md section 10, "The words"), so the two read as one hand.
//
// `[brackets]` in a title mark its key word, which gets the pink mark: a band, or a drawn underline.
// `wordsOf` splits a title for the markup (Words in ui.jsx); `writeWords` plays it. Screen readers get
// the plain sentence; the moving copy is hidden from them.

const SPRING = "cubic-bezier(.34, 1.3, .64, 1)";
const OUT = "cubic-bezier(.22, 1, .36, 1)";
const IN_OUT = "cubic-bezier(.65, 0, .35, 1)";

/** The title as it's said. */
export const plain = (title) => String(title ?? "").replace(/[[\]]/g, "");

/** The title in pieces: [{ text, marked }], one per word; `marked` words share one mark. */
export function wordsOf(title) {
  const out = [];
  let marked = false;
  for (const word of String(title ?? "").trim().split(/\s+/)) {
    const opens = word.startsWith("["), closes = /\]/.test(word);
    if (opens) marked = true;
    const [, text, tail = ""] = word.replace("[", "").match(/^([^\]]*)\]?(.*)$/);
    out.push({ text: closes ? text : text + tail, marked, tail: closes ? tail : "" });
    if (closes) marked = false;
  }
  return out;
}

const WAYS = {
  /** Each word springs up. */
  pop: { of: ".jy-w", step: 55, ms: 480, easing: SPRING, from: () => ({ transform: "translateY(.45em) scale(.82)", opacity: 0 }) },
  /** Letters flow in like handwriting. */
  ink: { of: ".jy-c", step: 13, ms: 320, easing: OUT, from: () => ({ transform: "translateY(.22em) rotate(5deg)", opacity: 0 }) },
  /** Typed, letter by letter. */
  type: { of: ".jy-c", step: 26, ms: 70, easing: "linear", from: () => ({ opacity: 0 }) },
  /** Each word is stuck on, with a tilt that straightens. */
  sticker: { of: ".jy-w", step: 70, ms: 440, easing: SPRING, from: (i) => ({ transform: `scale(1.32) rotate(${i % 2 ? 7 : -7}deg)`, opacity: 0 }) },
  /** Words rise out of their line. */
  rise: { of: ".jy-w", step: 55, ms: 560, easing: OUT, from: () => ({ transform: "translateY(.9em)", opacity: 0 }) },
};

/** Writes `node` (a Words heading) after `wait` ms, its mark at `markAt` (else as the words end). Returns how long until it's all there. */
export function writeWords(node, how = "pop", wait = 0, markAt = Math.max(wait + 320, 0)) {
  const way = WAYS[how] ?? WAYS.pop;
  const parts = [...node.querySelectorAll(way.of)];
  parts.forEach((part, i) => {
    const from = way.from(i);
    part.animate([from, { ...("transform" in from ? { transform: "none" } : {}), opacity: 1 }], { duration: way.ms, delay: wait + i * way.step, easing: way.easing, fill: "backwards" });
  });
  const done = wait + parts.length * way.step;
  const late = Math.max(markAt, done);
  node.querySelectorAll(".jy-mark__band").forEach((mark) => {
    mark.animate([{ transform: "scaleX(0)" }, { transform: "none" }], { duration: 420, delay: late, easing: IN_OUT, fill: "backwards" });
  });
  // The drawn line is uncovered from its left end: its window slides in, the line keeps its place.
  node.querySelectorAll(".jy-mark__line").forEach((mark) => {
    const wipe = { duration: 520, delay: late, easing: IN_OUT, fill: "backwards" };
    mark.animate([{ transform: "translateX(-101%)" }, { transform: "none" }], wipe);
    mark.firstElementChild?.animate([{ transform: "translateX(101%)" }, { transform: "none" }], wipe);
  });
  return done + way.ms;
}

/** Things that come up after the words: a line, a field, a button. */
export function rise(node, delay, { y = 10, ms = 360 } = {}) {
  return node.animate([{ transform: `translateY(${y}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: ms, delay, easing: OUT, fill: "backwards" });
}
