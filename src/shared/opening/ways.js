// How the opening waits and how it leaves (index.js), apart from its scenes.
//
// - waiting: the scene is over and the first screen isn't ready. The pair share a small heartbeat and
//   blink now and then (asleep, they breathe, and a z drifts up), so a slow start never looks stuck.
// - leaving: they crouch and hop, and take the pink cover up with them, its scalloped hem passing over
//   the first screen. Nothing cross-fades, so the two pictures never blur into each other.
import { add, bake, io, ioSine, outQ, track } from "../logo/rig.js";

const BEAT_MS = 1700;
const SLEEP_MS = 3200;

/** Starts the waiting loop `from` ms into the opening; returns its animations (they run until it leaves). */
export function wait(root, u, from, kind = "beat") {
  const list = [];
  const loop = (node, how, span, delay = 0) => {
    const animation = bake(node, how, { to: span, u, fill: "none", iterations: Infinity });
    animation.effect.updateTiming({ delay: from + delay });
    list.push(animation);
  };
  const [lt, three] = ["lt", "three"].map((who) => root.querySelector(`.opening__spot--${who} .opening__breath`));
  if (kind === "sleep") {
    const breath = (late) => (t) => Math.sin(((t - late) / SLEEP_MS) * Math.PI * 2) * 0.5 - Math.sin((-late / SLEEP_MS) * Math.PI * 2) * 0.5;
    loop(lt, { sy: (t) => 1 + breath(0)(t) * 0.03, sx: (t) => 1 - breath(0)(t) * 0.012 }, SLEEP_MS);
    loop(three, { sy: (t) => 1 + breath(240)(t) * 0.03, sx: (t) => 1 - breath(240)(t) * 0.012 }, SLEEP_MS);
    root.querySelectorAll(".opening__prop--z").forEach((z, i) => {
      const drift = { y: track([0, 14], [1500, -24, outQ]), x: (t) => Math.sin(t / 260) * 3.5, r: track([0, -12], [1500, 10]), s: track([0, 0.4], [500, 1, outQ]), o: track([0, 0], [220, 1], [1050, 1], [1500, 0]) };
      loop(z, drift, SLEEP_MS, -340 + i * 620);
    });
    return list;
  }
  const beat = add(track([150, 0], [250, 1, outQ], [390, 0.1], [480, 0.7, outQ], [760, 0, ioSine]));
  loop(lt, { s: (t) => 1 + beat(t) * 0.05, r: (t) => beat(t) * 2.4 }, BEAT_MS);
  loop(three, { s: (t) => 1 + beat(t) * 0.05, r: (t) => beat(t) * -2.4 }, BEAT_MS);
  root.querySelectorAll(".duo__lid").forEach((eyes, i) => {
    loop(eyes, { sy: track([2300, 1], [2365, 0.08], [2390, 0.08], [2480, 1]) }, BEAT_MS * 2, i * 60);
  });
  return list;
}

export const EXIT_MS = 460;
/** They hop, and the cover goes up with them. */
export function leaveUp(root, u, height) {
  const crouch = 90;
  const go = { to: EXIT_MS, u: 1 };
  const up = (extra, late = 0) => track([crouch + late, 0], [EXIT_MS, extra, (p) => p * p * (1.35 - 0.35 * p)]);
  const list = [bake(root.querySelector(".opening__cover"), { y: up(-(height + 24)) }, go)];
  const fold = track([0, 0], [crouch, 0.1, outQ], [crouch + 90, -0.07, outQ], [EXIT_MS, -0.03]);
  const mark = root.querySelector(".opening__mark");
  if (mark) list.push(bake(mark, { y: (t) => up(-70 * u)(t) + fold(t) * 40 * u, sx: (t) => 1 + fold(t) * 0.6, sy: (t) => 1 - fold(t) }, go));
  const word = root.querySelector(".opening__word");
  if (word) list.push(bake(word, { y: track([0, 0], [crouch, 2.5 * u], [EXIT_MS, 16 * u, io]) }, go));
  return list;
}

/** The calm way (Reduce Motion): the mark fades, then the plain cover, so two pictures never mix. */
export function fadeAway(root) {
  const out = (node, delay, duration) => node.animate([{ opacity: 1 }, { opacity: 0 }], { delay, duration, easing: "ease-out", fill: "both" });
  return [out(root.querySelector(".opening__view"), 0, 130), out(root, 110, 200)];
}
