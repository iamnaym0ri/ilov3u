// How the little ones get from one thing to the next, and what they do while they wait (round 7). critters.css says what each
// pose looks like and how the steps go; this is what lies between. Nobody just slides from a pose into another: a body
// gathers a little the other way first, goes, goes a touch too far and settles; the head comes after the body, ears and tail
// after the head; and a foot that has to stand somewhere else is lifted and put down there.
//
// Every part goes on from wherever it is at that moment. A "way" says for a part where it is on its way there, and what's
// added on top: [when (0 to 1), how far from the old place to the new one, { x, y, turn, wide, tall, lean }].

const NONE = [1, 0, 0, 1, 0, 0];
const RAD = Math.PI / 180;
const read = (text) => (!text || text === "none" ? NONE : (text.match(/-?[\d.]+(?:e-?\d+)?/g) ?? NONE).slice(0, 6).map(Number));
const write = (m) => `matrix(${m.map((n) => +n.toFixed(4)).join(", ")})`;
const between = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const times = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[4], m[5]];
/** `m`, moved on the sheet and then turned, leant over and pressed in its own place. */
const tweak = (m, { x = 0, y = 0, turn = 0, wide = 1, tall = 1, lean = 0 } = {}) => {
  const [c, s] = [Math.cos(turn * RAD), Math.sin(turn * RAD)];
  const out = times(times(m, [c, s, -s, c]), [wide, 0, Math.tan(lean * RAD) * tall, tall]);
  return [out[0], out[1], out[2], out[3], m[4] + x, m[5] + y];
};

const SOFT = "cubic-bezier(.37, 0, .63, 1)"; // from rest to rest
const FALL = "cubic-bezier(.5, 0, .9, .6)"; // as things fall
const LATE = { head: 40, ear: 70, tail: 90, bit: 60 }; // who comes after the body, in ms

// ---------- the ways ----------
const OFF = {
  ms: 400,
  torso: [[0.36, 0.05, { x: -1.7, y: 1.1, turn: -1.6 }], [0.76, 1, { x: 1.3, y: -0.5, turn: 0.9 }]],
  head: [[0.4, 0.05, { x: -1.4, y: 1.5, turn: 2 }], [0.8, 1, { x: 1.4, y: -0.6 }]],
  tail: [[0.45, 0.1, { turn: 5 }]],
  ear: [[0.5, 0.1, { turn: -7 }]],
};
const HALT = {
  ms: 580,
  torso: [[0.3, 0.6, { x: 2, y: 0.9, turn: 1.4 }], [0.64, 1, { x: -0.9, turn: -0.7 }]],
  head: [[0.34, 0.5, { x: 2.4, y: 1.7, turn: 3 }], [0.7, 1, { x: -0.9, y: -0.6, turn: -1.4 }]],
  tail: [[0.36, 0.6, { turn: -8 }], [0.7, 1, { turn: 5 }]],
  ear: [[0.36, 0.5, { turn: 9 }], [0.68, 1, { turn: -5 }]],
};
const DOWN = {
  ms: 640,
  torso: [[0.2, 0.05, { y: -1.4, turn: 1.6 }], [0.6, 1, { y: 1.7, turn: -1.4, tall: 0.95, wide: 1.02 }], [0.8, 1, { y: -0.4, tall: 1.012 }]],
  head: [[0.24, 0.05, { y: 1, turn: 3 }], [0.64, 1, { y: 2.6, turn: 2.4 }], [0.84, 1, { y: -0.6, turn: -0.8 }]],
  tail: [[0.24, 0.1, { turn: -6 }], [0.68, 1, { turn: 10 }], [0.86, 1, { turn: -3 }]],
  ear: [[0.3, 0.2, { turn: -5 }], [0.66, 1, { turn: 9 }], [0.84, 1, { turn: -4 }]],
};
const UP = {
  ms: 540,
  torso: [[0.26, 0.04, { x: 1.3, y: 1.3, turn: 1.4, tall: 0.965 }], [0.68, 1, { y: -1.7, tall: 1.03 }], [0.86, 1, { y: 0.4 }]],
  head: [[0.22, 0.06, { x: 2, y: 2, turn: 4 }], [0.7, 1, { y: -1.8, turn: -2.4 }], [0.88, 1, { y: 0.6 }]],
  tail: [[0.3, 0.1, { turn: 6 }], [0.72, 1, { turn: -7 }]],
  ear: [[0.34, 0.1, { turn: 7 }], [0.72, 1, { turn: -7 }]],
};
const DOZE = {
  ms: 1350,
  // (Its head sinks, it catches itself once more, and then it lies down after all.)
  torso: [[0.3, 0.1, { tall: 0.985 }], [0.44, 0.06], [0.78, 1, { y: 0.6, tall: 0.96, wide: 1.02 }]],
  head: [[0.25, 0.3, { turn: 7 }], [0.38, 0.05, { y: -0.8, turn: -3 }], [0.5, 0.08, { turn: 1 }], [0.82, 1, { y: 1.2, turn: 2 }]],
  tail: [[0.44, 0.06], [0.8, 1, { turn: -6 }]],
  ear: [[0.28, 0.2, { turn: 6 }], [0.4, 0.05, { turn: -8 }], [0.8, 1, { turn: 4 }]],
};
const WAKE = {
  ms: 1000,
  torso: [[0.2, 0.06, { y: 0.8, tall: 0.97 }], [0.52, 1, { y: -1, tall: 1.05, wide: 0.985 }], [0.76, 1, { y: 0.6, tall: 0.98 }]],
  head: [[0.12, 0.05, { y: 1 }], [0.44, 1, { y: -2.4, turn: -6 }], [0.7, 1, { y: 1, turn: 2 }]],
  tail: [[0.2, 0.05, { turn: 4 }], [0.56, 1, { turn: -9 }], [0.78, 1, { turn: 4 }]],
  ear: [[0.2, 0.05, { turn: -10 }], [0.5, 1, { turn: 6 }], [0.7, 1, { turn: -4 }]],
};
const PLAIN = { ms: 300 };
const ARM = [[0.26, -0.1], [0.72, 1.12]]; // a hand draws back before it goes up, and up a little too far
/** Whoever stands upright turns around the ground: their weight goes with a press, not a tilt of the back. */
const UPRIGHT = {
  off: { ms: 420, torso: [[0.36, 0, { x: -0.8, y: 0.6, turn: -4, tall: 0.975 }], [0.76, 1, { y: -0.8, turn: 2 }]], head: [[0.4, 0.1, { turn: 3 }], [0.8, 1, { turn: -2 }]], tail: OFF.tail, ear: OFF.ear },
  halt: { ms: 620, torso: [[0.28, 0.6, { x: 0.8, turn: 4, tall: 0.98 }], [0.6, 1, { turn: -2.4 }], [0.82, 1, { turn: 0.7 }]], head: [[0.32, 0.5, { x: 0.8, y: 0.8, turn: 3.4 }], [0.68, 1, { turn: -2 }]], tail: HALT.tail, ear: HALT.ear },
  down: { ms: 640, torso: [[0.22, 0, { y: -2.2, tall: 1.03, wide: 0.985 }], [0.54, 1, { y: 0.6, tall: 0.92, wide: 1.05 }], [0.76, 1, { y: -0.4, tall: 1.018, wide: 0.99 }]], head: [[0.24, 0, { y: -0.6, turn: -2 }], [0.6, 1, { y: 1.8, turn: 3 }], [0.82, 1, { y: -0.4, turn: -1 }]], tail: DOWN.tail, ear: DOWN.ear },
  up: { ms: 540, torso: [[0.26, 0, { y: 0.6, turn: 2, tall: 0.93, wide: 1.04 }], [0.62, 1, { y: -2.4, tall: 1.04, wide: 0.98 }], [0.84, 1, { tall: 0.985 }]], head: [[0.22, 0, { y: 1, turn: 4 }], [0.68, 1, { y: -0.8, turn: -3 }]], tail: UP.tail, ear: UP.ear },
};
/** Air carries: all of it is slower, leans further, and swings longer. */
const FLOAT = {
  off: { ms: 760, torso: [[0.3, -0.9, { x: -1.4 }], [0.72, 1.5, { x: 1 }]], tail: [[0.34, 0, { turn: 7 }], [0.76, 1, { turn: -9 }]], bit: [[0.4, 0, { turn: -4 }]] },
  halt: { ms: 1100, torso: [[0.24, -0.25, { x: 1.4 }], [0.54, 1.8, { x: -1.4 }], [0.8, 0.8]], tail: [[0.3, 0, { turn: -12 }], [0.62, 1, { turn: 7 }], [0.84, 1, { turn: -3 }]] },
  down: { ms: 820, all: [[0.2, 0, { y: -2 }], [0.58, 1, { y: 0.8, tall: 0.93, wide: 1.04 }], [0.78, 1, { y: -1, tall: 1.015 }]], tail: [[0.4, 0.4, { turn: -9 }], [0.7, 1, { turn: 6 }]], head: UPRIGHT.down.head },
  up: { ms: 780, all: [[0.2, 0, { y: 1, tall: 0.94, wide: 1.03 }], [0.62, 1.4, { tall: 1.03 }]], tail: [[0.3, 0.1, { turn: 7 }], [0.7, 1, { turn: -7 }]], head: UPRIGHT.up.head },
};

const seat = (pose, sits) => (pose === "sleep" ? 2 : pose === "sit" || (sits && pose === "wave") ? 1 : 0);
/** Which way it is from `was` to `pose` for this skeleton. `sits`: it sits down to wave (the unicorn doesn't). */
export function wayOf(was, pose, gait, upright, sits = !upright) {
  const own = gait === "float" ? FLOAT : upright ? UPRIGHT : { off: OFF, halt: HALT, down: DOWN, up: UP };
  const [a, b] = [seat(was, sits), seat(pose, sits)];
  if (b === 2) return DOZE;
  if (a === 2) return WAKE;
  if (b > a) return own.down;
  if (b < a) return pose === "happy" && !sits && !upright ? { ...own.up, ms: 340 } : own.up; // (up on its feet before it rears)
  if (pose === "walk") return own.off;
  if (was === "walk") return own.halt;
  return pose === "happy" ? { ms: 180 } : PLAIN;
}

const ROLES = [["cr__all", "all"], ["cr__torso", "torso"], ["cr__head", "head"], ["cr__tail", "tail"], ["cr__ear", "ear"], ["cr__arm", "arm"], ["cr__leg", "leg"]];
/** (`data-role`: a part that goes like another one, a lock of hair like an ear; `data-late`: how late it is, in ms.) */
export const roleOf = (node) => node.dataset.role ?? ROLES.find(([name]) => node.classList.contains(name))?.[1] ?? (QUIET.test(node.getAttribute("class")) ? "quiet" : "bit");
const QUIET = /cr__(nod|breath|swish|eyes)|cf-(loose|iris|wave|foam)|-live/; // (the small life inside a part goes straight on: its part has the way there already)
/** Big wings open a little with everything they do; a lock, a plume swings after it, and back. */
const AFTER = { wing: [[0.34, 0.1, { turn: 6 }], [0.72, 1, { turn: -5 }]], lock: [[0.36, 0.1, { turn: 4 }], [0.74, 1, { turn: -4 }]] };
const NEXT = { bn: 0, ff: 1, bf: 2, fn: 3 }; // the order feet are set down in

/** The motion of one part from `from` to `to` (its transforms as text), or null when it has nothing to do. */
export function wayFor(node, role, way, from, to, was, pose) {
  const [a, b] = [read(from), read(to)];
  const same = a.every((v, i) => Math.abs(v - b[i]) < (i > 3 ? 0.05 : 0.002));
  const frames = [{ transform: write(a), offset: 0, easing: SOFT }];
  const add = (stops) => {
    for (const [at, share, more] of stops) frames.push({ transform: write(tweak(between(a, b, share), more)), offset: at, easing: SOFT });
  };
  let [ms, delay] = [way.ms, node.dataset.late == null ? (LATE[role] ?? 0) : pose === "happy" ? 0 : Number(node.dataset.late)];
  if (role === "leg") {
    const goes = Math.hypot(b[4] - a[4], (b[2] - a[2]) * 20);
    const up = a[5] < -1 || a[3] < 0.97; // it's in the air already
    if (same) return null;
    const folds = Math.abs(b[3] - a[3]) > 0.3 && way.torso; // (a leg that folds under the body goes exactly as fast as the body comes down)
    ms = Math.min(300, 150 + goes * 12);
    if (folds && !(pose === "wave" && node.classList.contains("cr__leg--fn"))) {
      add(way.torso.map(([at, share]) => [at, share]));
      [ms, delay] = [way.ms, 0];
    } else if (pose === "wave" && node.classList.contains("cr__leg--fn")) {
      // (Up from the ground first, then round to the side of the face, a little too far, and back.)
      const turn = Math.atan2(b[1], b[0]) / RAD;
      for (const [at, m, more] of [[0.26, a, { x: 2, y: -2.6, turn: -24 }], [0.54, NONE, { x: b[4] * 0.8, y: b[5] - 1, turn: turn * 0.66 }], [0.8, b, { turn: -8 }]]) frames.push({ transform: write(tweak(m, more)), offset: at, easing: SOFT });
      [ms, delay] = [520, 150];
    } else if (pose === "happy") ms = 380;
    else if (!up && goes > 0.8) {
      add([[0.5, 0.5, { y: -Math.min(3.4, 1.2 + goes * 0.3) }]]);
      delay = (NEXT[node.classList[1].slice(9)] ?? 0) * (way.ms > 500 ? 70 : 34);
    } else if (up) was === "wave" ? (ms = 420) : (frames[0].easing = FALL); // (a paw that waved is put down, not dropped)
  } else if (role === "all" && !way.all && a[5] < -1.5 && Math.abs(b[5]) < 1.5) {
    // Stopped in the middle of a leap: it comes down first, and gives in the knees.
    frames[0].easing = FALL;
    add([[0.42, 1, { tall: 0.93, wide: 1.04 }], [0.7, 1, { tall: 1.02, wide: 0.99 }]]);
    ms = 420;
  } else if (role === "arm") {
    if (same) return null;
    ms = 420;
    if (pose === "wave" || (was === "wave" && pose !== "happy")) add(ARM);
  } else if (way[role] ?? (pose !== "happy" && AFTER[role])) add(way[role] ?? AFTER[role]);
  else if (same) return null;
  // (Without a last one, the last frame is wherever the new pose has got to by then.)
  return { frames, options: { duration: ms, delay, fill: "backwards" } };
}

/** Big eyes (castFolk.jsx) aren't open the one moment and shut the next: the lid comes down first, or goes up (`now`: how they were just now). */
export function lidsOf(svg, was, pose, now) {
  const [from, to] = [was, pose].map((one) => one === "sleep" || one === "happy");
  if (from === to) return [];
  const time = { duration: 110 };
  const low = "translateY(1.6px) scale(1.02, .34)";
  const eyes = svg.querySelector(".cr__eyes").animate(to ? [{ transform: now }, { transform: low }] : [{ transform: low }, {}], time);
  if (!to) return [eyes];
  const as = (selector, opacity) => svg.querySelector(selector).animate([{ opacity }, { opacity }], time);
  return [eyes, as(".cr__open", 1), as(pose === "sleep" ? ".cr__shut" : ".cr__glad", 0)];
}

// ---------- while they wait ----------
const EYES = ".cr__open";
/** One look to a side is the eyes first, then the head. */
const LOOK = {
  ms: 2700,
  eyes: [[0.08, { x: -1.7 }], [0.42, { x: -1.7, y: -0.2 }], [0.52, { x: 1.5, y: -0.5 }], [0.86, { x: 1.5, y: -0.5 }]],
  head: [[0.16, { x: -1, turn: -4 }], [0.44, { x: -1, turn: -4.4 }], [0.6, { x: 0.8, y: -0.8, turn: 3 }], [0.88, { x: 0.8, y: -0.7, turn: 3.2 }]],
  ear: [[0.12, { turn: -6 }], [0.2, {}], [0.54, { turn: 7 }], [0.62, {}]],
};
const YAWN = {
  ms: 2400,
  yawns: true,
  head: [[0.1, { y: 1.2, turn: 3 }], [0.32, { y: -1.4, turn: -8 }], [0.6, { y: -1.6, turn: -9 }], [0.76, { y: 1.8, turn: 4 }], [0.9, { y: -0.3, turn: -1 }]],
  torso: [[0.1, { tall: 0.985 }], [0.34, { tall: 1.025, wide: 0.99 }], [0.6, { tall: 1.03, wide: 0.99 }], [0.78, { tall: 0.975, wide: 1.01 }]],
  ear: [[0.3, { turn: -12 }], [0.62, { turn: -14 }], [0.78, { turn: 5 }]],
};
/** Paws out in front, the back end up. */
const STRETCH = {
  ms: 2600,
  shut: [0.3, 0.72],
  torso: [[0.1, { y: -0.6, turn: -1 }], [0.34, { x: -2, y: 1.6, turn: 9 }], [0.66, { x: -2.6, y: 1.8, turn: 10 }], [0.84, { y: -0.6, turn: -1.4 }]],
  head: [[0.1, { y: -0.6 }], [0.36, { x: -0.6, y: 8, turn: 3 }], [0.52, { x: -1, y: 8.4, turn: -3 }], [0.68, { x: -1, y: 8.2, turn: -4 }], [0.86, { y: -1, turn: 2 }]],
  fore: [[0.12, {}], [0.34, { x: 4, y: 6, tall: 0.7, lean: -20 }], [0.66, { x: 4, y: 6.4, tall: 0.68, lean: -22 }], [0.84, {}]],
  tail: [[0.36, { y: -1, turn: 12 }], [0.52, { y: -1, turn: 17 }], [0.66, { y: -1, turn: 11 }], [0.84, { turn: -4 }]],
};
const zig = (n, size, from, to) => Array.from({ length: n }, (_, i) => [from + ((to - from) * i) / (n - 1), { turn: (i % 2 ? -1 : 1) * size * Math.sin((Math.PI * (i + 0.9)) / (n + 0.8)) }]);
const SHAKE = {
  ms: 1300,
  shut: [0.16, 0.74],
  head: zig(8, 7, 0.14, 0.76),
  torso: zig(8, 2, 0.2, 0.82),
  ear: zig(8, 18, 0.18, 0.84),
  tail: zig(7, 12, 0.26, 0.92),
};
/** From one foot to the other. */
const SHIFT = {
  ms: 2100,
  torso: [[0.12, { x: 1, turn: 3.4 }], [0.34, { x: 1, turn: 3.6 }], [0.56, { x: -1, turn: -3.4 }], [0.78, { x: -1, turn: -3.2 }]],
  head: [[0.18, { turn: -2.4 }], [0.36, { turn: -2.6 }], [0.62, { turn: 2.4 }], [0.8, { turn: 2 }]],
  bn: [[0.1, {}], [0.2, { y: -2.4, turn: 9 }], [0.32, {}]],
  bf: [[0.54, {}], [0.64, { y: -2.4, turn: 9 }], [0.76, {}]],
};
/** Once around itself, lying in the air. */
const SWAY = {
  ms: 3000,
  torso: [[0.2, { x: -2.4, turn: -7 }], [0.5, { x: 2.4, turn: 7 }], [0.76, { x: -0.8, turn: -2.6 }]],
  tail: [[0.28, { turn: 9 }], [0.58, { turn: -10 }], [0.84, { turn: 4 }]],
};
/** Nose down to the ground: something smells good (useWalk.js, on their way). */
const SNIFFS = [[0.16, { x: 1.5, y: 9, turn: 10 }], [0.27, { x: 3, y: 12.5, turn: 15 }], [0.36, { x: 2.6, y: 10.8, turn: 12 }], [0.45, { x: 3.6, y: 12.8, turn: 15 }], [0.54, { x: 3, y: 11, turn: 12 }], [0.63, { x: 4, y: 12.8, turn: 15 }], [0.72, { x: 3.4, y: 11.4, turn: 12 }], [0.88, { y: -1, turn: -2 }]];
const SNIFF = {
  ms: 1420,
  head: SNIFFS,
  torso: [[0.2, { y: 1, turn: 3 }], [0.72, { y: 1, turn: 3.4 }], [0.88, { y: -0.6, turn: -0.8 }]],
  tail: [[0.3, { turn: 8 }], [0.5, { turn: -4 }], [0.7, { turn: 9 }], [0.88, { turn: -3 }]],
  // (Who stands upright bows down with all of it.)
  bow: { torso: [[0.2, { x: -1, turn: 13, tall: 0.97 }], [0.34, { x: -1, turn: 16, tall: 0.95 }], [0.46, { x: -1, turn: 13.6, tall: 0.97 }], [0.58, { x: -1, turn: 16, tall: 0.95 }], [0.72, { x: -1, turn: 14, tall: 0.97 }], [0.88, { turn: -2.4, tall: 1.015 }]], head: [[0.24, { y: 0.6, turn: 5 }], [0.72, { y: 0.6, turn: 5 }], [0.9, { turn: -2 }]] },
};
export const HABITS = { sniff: SNIFF, look: LOOK, yawn: YAWN, stretch: STRETCH, shake: SHAKE, shift: SHIFT, sway: SWAY };
/** What each skeleton does, now and then; a kind can have its own list (`idle` in the cast). */
const USUAL = { four: ["look", "yawn", "stretch", "shake"], two: ["look", "shift", "yawn"], hop: ["look", "shake", "yawn"], float: ["look", "sway", "yawn"] };
/** What it could do now: `turn` counts on, so nothing comes twice in a row. */
export function habitOf(kind, pose, turn) {
  const list = (kind.idle ?? USUAL[kind.gait]).filter((name) => (name.only ?? pose) === pose && (name !== "stretch" || pose === "stand") && (name !== "shift" || pose === "stand") && (name !== "yawn" || kind.face.mouth || kind.face.smile));
  return list.length ? list[turn % list.length] : null;
}

/** Does it once: one of those above, or one of a kind's own (castFolk.jsx, castBeasts.jsx). Its `parts` say where what goes: [selector,
    its stops, how many ms late] (the last two in either order), a stop being [when, { x, y, turn, wide, tall, lean, o, go }]: `o` how much
    of it is seen, `go` how it goes on from there. Returns the motions, so whoever comes next can end them. */
export function doHabit(svg, name) {
  const { bow, ...plain } = HABITS[name] ?? name;
  const habit = bow && (svg.dataset.upright != null || ["two", "float"].includes(svg.dataset.gait)) ? { ...plain, ...bow } : plain;
  const runs = [];
  const go = (nodes, stops, late = 0) => {
    for (const node of nodes) {
      // (The small life inside a part and what comes and goes begin from nothing, not from the middle of a wing beat.)
      const rest = QUIET.test(node.getAttribute("class")) || stops[0][1].o != null ? NONE : read(getComputedStyle(node).transform);
      runs.push(node.animate(stops.map(([at, more]) => ({ transform: write(tweak(rest, more)), offset: at, easing: more.go ?? SOFT, ...(more.o != null && { opacity: more.o }) })), { duration: habit.ms, delay: late, easing: "linear" }));
    }
  };
  const all = (selector) => svg.querySelectorAll(selector);
  const opaque = (selector, [a, b], shown) => {
    const [on, off] = shown ? [1, 0] : [0, 1];
    for (const node of all(selector)) runs.push(node.animate([{ opacity: off, offset: 0 }, { opacity: off, offset: a }, { opacity: on, offset: a + 0.02 }, { opacity: on, offset: b }, { opacity: off, offset: b + 0.02 }, { opacity: off, offset: 1 }], { duration: habit.ms }));
  };
  if (habit.torso) go(all(".cr__torso"), habit.torso);
  // (On a long neck the head goes where the neck takes it.)
  const neck = habit.head && all("[data-neck]");
  if (neck?.length) go(neck, habit.head.map(([at, { y = 0, turn = 0 }]) => [at, { turn: y * 2.2 + turn * 0.7 }]));
  else if (habit.head) go(all(".cr__head"), habit.head);
  if (habit.ear) go(all(".cr__ear"), habit.ear, 30);
  if (habit.tail) go(all(".cr__tail"), habit.tail, 40);
  if (habit.eyes) go(all(EYES), habit.eyes);
  if (habit.fore) go(all(".cr__leg--fn, .cr__leg--ff"), habit.fore);
  for (const leg of ["bn", "bf"]) if (habit[leg]) go(all(`.cr__leg--${leg}`), habit[leg]);
  for (const [selector, ...rest] of habit.parts ?? []) go(all(selector), rest.find(Array.isArray), rest.find(Number.isFinite));
  const shut = habit.shut ?? (habit.yawns ? [0.2, 0.72] : null);
  if (shut) opaque(EYES, shut, false), opaque(".cr__shut", shut, true);
  if (habit.yawns) {
    opaque(".cr__mouth, .cr__teeth", [0.18, 0.68], false);
    for (const node of all(".cr__laugh")) {
      const scale = (n, m = n) => `scale(${n}, ${m})`;
      runs.push(node.animate([{ opacity: 0, transform: scale(0.3), offset: 0 }, { opacity: 0, transform: scale(0.3), offset: 0.18 }, { opacity: 1, transform: scale(0.42), offset: 0.2, easing: SOFT }, { opacity: 1, transform: scale(0.94, 1.22), offset: 0.38, easing: SOFT }, { opacity: 1, transform: scale(0.98, 1.3), offset: 0.56, easing: SOFT }, { opacity: 1, transform: scale(0.4, 0.3), offset: 0.68 }, { opacity: 0, transform: scale(0.3), offset: 0.7 }, { opacity: 0, transform: scale(0.3), offset: 1 }], { duration: habit.ms }));
    }
  }
  // (A kind's own: what only breathes holds its breath for it, see castFolk.css.)
  if (name.name && runs.length) {
    svg.dataset.acts = name.name;
    const done = () => delete svg.dataset.acts;
    runs[0].finished.then(done, done);
  }
  return runs;
}
