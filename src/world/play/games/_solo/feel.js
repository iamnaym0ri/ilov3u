// What a game sounds and feels like, for every game the same few words: a finger, a pick, a place, a right, a no, a step up, a win.
// Tiny tones made on the spot, all from one five-note scale, so whatever comes together sounds well; and a tap of the phone to each.
import { haptic } from "../../../../lib/native.js";
import { soundOn } from "./sound.js";

let context = null;
/** The one audio context of these sounds (null where there's none). Starts inside a touch, as iPhones want it. */
export function audio() {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return null;
  try {
    context ??= new Context();
    if (context.state === "suspended") context.resume().catch(() => {});
  } catch {
    return null;
  }
  return context;
}
function tone(ctx, at, f, long, { to = f, type = "triangle", loud = 0.05, soft = 0.006 } = {}) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f, at);
  if (to !== f) osc.frequency.exponentialRampToValueAtTime(to, at + long);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(loud, at + soft);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + long);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + long + 0.02);
}
/** D, E, G, A, C and up again. */
const SCALE = [587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093];
const note = (n) => SCALE[Math.max(0, Math.min(SCALE.length - 1, n))];
const SOUNDS = {
  tap: (c, t) => tone(c, t, 880, 0.045, { to: 720, loud: 0.028 }),
  lift: (c, t) => tone(c, t, 520, 0.08, { to: 700, loud: 0.035 }),
  // (Wood: a low knock and a short bright edge.)
  set: (c, t) => (tone(c, t, 210, 0.07, { to: 130, loud: 0.09 }), tone(c, t, 980, 0.03, { to: 620, loud: 0.03 })),
  slide: (c, t) => tone(c, t, 420, 0.07, { to: 520, loud: 0.026 }),
  right: (c, t, n) => (tone(c, t, note(n), 0.16), tone(c, t + 0.07, note(n + 2), 0.24, { loud: 0.045 })),
  step: (c, t, n) => tone(c, t, note(n), 0.16, { loud: 0.05 }),
  nope: (c, t) => (tone(c, t, 300, 0.12, { to: 262, loud: 0.045 }), tone(c, t + 0.09, 247, 0.16, { to: 220, loud: 0.04 })),
  gone: (c, t) => tone(c, t, 420, 0.16, { to: 210, loud: 0.035 }),
  win: (c, t) => [0, 2, 3, 5, 7].forEach((n, i) => tone(c, t + i * 0.08, note(n), 0.36, { loud: 0.045 })),
};
const TOUCH = { tap: "light", lift: "selection", set: "light", slide: "selection", right: "medium", step: "light", nope: "warning", gone: "light", win: "success" };
let last = 0;
/** `kind`: tap, lift, set, slide, right, step, nope, gone, win. `n`: how far up the scale (a chain climbs). `quiet`: only the touch. */
export function feel(kind, n = 0, { quiet = false } = {}) {
  const at = performance.now();
  const touch = TOUCH[kind] ?? "light";
  // (Never a buzz: small taps keep 45 ms apart.)
  if ((touch !== "light" && touch !== "selection") || at - last > 45) (last = at), haptic(touch);
  if (quiet || !soundOn()) return;
  const ctx = audio();
  if (!ctx) return;
  try {
    SOUNDS[kind]?.(ctx, ctx.currentTime + 0.004, n);
  } catch {
    // (A sound is never worth an error.)
  }
}
