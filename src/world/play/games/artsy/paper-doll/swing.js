// Everything on the doll swings: her hair in parts, each a little later than the last, her skirt, what she holds; she tilts her
// head, looks towards what is brought to her, breathes, blinks and now and then shifts her weight. A few springs that write one
// matrix for every group of pictures while something moves, and are gone again when it rests.
import { useCallback, useEffect, useMemo, useRef } from "react";
import { stillness } from "../../_solo/motion.js";
import { BODY } from "./shape.js";

export const TILT = -2.5; // (her head leans a little, round her neck)
const NECK = [120, 134], ROOT = 78, SEAM = 184; // where her head turns, where her hair starts to hang, where a skirt does

// [how strong, how damped, how much it's thrown by her head, by her weight]
const HARD = { head: [120, 11, 0, 0], hair: [58, 4.4, -5, 1.4], locks: [84, 5.6, -4, 1.2], tail: [44, 3, -7, 2], tail2: [39, 2.7, -7, 2], skirt: [108, 6, 0, -2.4], hand: [74, 4.2, -1.5, 1.5], long: [190, 11, 0, 0], lean: [36, 9, 0, 0], gx: [260, 26, 0, 0], gy: [260, 26, 0, 0] };
const PARTS = Object.keys(HARD), REST = { long: 1 };
const FINE = { long: 0.002, gx: 0.02, gy: 0.02, lean: 0.01 };
const still = () => Object.fromEntries(PARTS.flatMap((part) => [[part, REST[part] ?? 0], [`v${part}`, 0]]));

// ---------------------------------------------------------------- matrices, in doll space: [a, b, c, d, e, f]
const RAD = Math.PI / 180;
const times = ([a, b, c, d, e, f], [g, h, i, j, k, l]) => [a * g + c * h, b * g + d * h, a * i + c * j, b * i + d * j, a * k + c * l + e, b * k + d * l + f];
const turn = (deg, [x, y]) => { const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD); return [c, s, -s, c, x - c * x + s * y, y - s * x - c * y]; };
/** Leans to the side from `y` down, `long` times as long. */
const lean = (y, deg, long = 1) => { const k = Math.tan(-deg * RAD) * long; return [1, 0, k, long, -k * y, y - long * y]; };
const undo = ([a, b, c, d, e, f]) => { const q = a * d - b * c; return [d / q, -b / q, -c / q, a / q, (c * f - d * e) / q, (b * e - a * f) / q]; };

/** Every group's matrix. `ties`: where her tails are tied. */
export function groups(at, ties = []) {
  const head = turn(TILT + at.head, NECK), wear = lean(SEAM, at.skirt);
  return {
    head,
    iris: times(head, [1, 0, 0, 1, at.gx, at.gy]),
    hairback: times(head, lean(ROOT, at.hair, at.long)),
    locks: times(head, lean(ROOT, at.locks, 1 + (at.long - 1) * 0.8)),
    tail0: times(head, times(turn(-at.tail, ties[0] ?? NECK), lean(ties[0]?.[1] ?? ROOT, at.tail * 0.4, at.long))),
    tail1: times(head, times(turn(-at.tail2, ties[1] ?? NECK), lean(ties[1]?.[1] ?? ROOT, at.tail2 * 0.4, at.long))),
    bottom: wear,
    dress: wear,
    top: lean(SEAM, at.skirt * 0.35),
    outer: lean(SEAM, at.skirt * 0.6),
    hand: turn(-at.hand, BODY.grip.at),
    back: times(turn(at.hair * 0.35, [120, 165]), lean(165, at.skirt * 0.25)),
  };
}

/** `box.current`: the element her pictures are in (each with data-moves). `scale`: px for one unit; `ties`: see `groups`. */
export function useSwing(box, idle, scale, ties) {
  const at = useRef(null), aim = useRef({ head: 0, gx: 0, gy: 0, lean: 0 });
  at.current ??= still();
  const frame = useRef(0), last = useRef(0);
  const facts = useRef({});
  facts.current = { scale, ties };
  const draw = useCallback(() => {
    const node = box.current;
    if (!node) return;
    const k = facts.current.scale, all = groups(at.current, facts.current.ties);
    for (const one of node.querySelectorAll("[data-moves]")) {
      const m = all[one.dataset.moves];
      if (!m) continue;
      const css = `matrix(${m[0].toFixed(4)},${m[1].toFixed(4)},${m[2].toFixed(4)},${m[3].toFixed(4)},${(m[4] * k).toFixed(2)},${(m[5] * k).toFixed(2)})`;
      if (one.style.transform !== css) one.style.transform = css;
    }
    node.style.transform = at.current.lean ? `skewX(${(-at.current.lean).toFixed(3)}deg)` : "";
  }, [box]);
  const tick = useCallback((time) => {
    const dt = Math.min(0.026, last.current ? (time - last.current) / 1000 : 0.016);
    last.current = time;
    const one = at.current;
    let calm = true;
    for (let step = 0; step < 2; step++)
      for (const part of PARTS) {
        const [k, c, byHead, byLean] = HARD[part], goal = aim.current[part] ?? REST[part] ?? 0;
        one[`v${part}`] += ((goal - one[part]) * k - one[`v${part}`] * c + one.vhead * byHead + one.vlean * byLean * 5) * (dt / 2);
        one[part] += one[`v${part}`] * (dt / 2);
        if (step && (Math.abs(one[part] - goal) > (FINE[part] ?? 0.04) || Math.abs(one[`v${part}`]) > (FINE[part] ?? 0.04) * 12)) calm = false;
      }
    for (const part of ["hair", "locks"]) one[part] = Math.max(-9, Math.min(9, one[part]));
    one.skirt = Math.max(-11, Math.min(11, one.skirt));
    for (const part of ["tail", "tail2", "hand"]) one[part] = Math.max(-26, Math.min(26, one[part]));
    if (calm) Object.assign(one, still(), aim.current);
    draw();
    frame.current = calm ? 0 : requestAnimationFrame(tick);
    if (calm) last.current = 0;
  }, [draw]);
  const wake = useCallback(() => {
    if (!frame.current && !stillness()) frame.current = requestAnimationFrame(tick);
  }, [tick]);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const blink = useCallback((times = 1) => {
    if (stillness()) return;
    box.current?.querySelector("[data-shut]")?.animate?.([{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.74 }, { opacity: 0 }], { duration: 190, iterations: times });
  }, [box]);
  useEffect(() => {
    if (!idle) return undefined;
    let n = 0, timer = 0;
    const next = () => {
      timer = setTimeout(() => {
        n++;
        const free = !aim.current.head && !aim.current.gx;
        blink(n % 4 === 1 ? 2 : 1);
        if (free && n % 3 === 0) {
          // She shifts her weight, and her head goes the other way a little.
          aim.current.lean = aim.current.lean > 0 ? -0.35 : 0.55;
          at.current.vhead += aim.current.lean > 0 ? -16 : 16;
          wake();
        } else if (free && n % 3 === 1) {
          at.current.vhead += n % 2 ? 24 : -24;
          wake();
        }
        next();
      }, 3400 + ((n * 1373) % 2300));
    };
    next();
    return () => clearTimeout(timer);
  }, [idle, blink, wake]);

  return useMemo(() => ({
    /** Pushes, as speeds (degrees a second); `from`: where it starts instead of where it is. */
    push({ from, hair, ...speeds } = {}) {
      if (stillness()) return;
      const one = at.current;
      if (from) Object.assign(one, from);
      if (hair) for (const [part, much] of [["hair", 1], ["locks", 0.8], ["tail", 1.9], ["tail2", 1.7]]) one[`v${part}`] += hair * much;
      for (const [part, much] of Object.entries(speeds)) one[`v${part}`] += much;
      draw();
      wake();
    },
    /** She looks towards a place, [x, y] in her own space (null: at you again), and leans her head to it. */
    look(to) {
      const x = to ? Math.max(-1, Math.min(1, (to[0] - 120) / 90)) : 0, y = to ? Math.max(-1, Math.min(1, (to[1] - 100) / 150)) : 0;
      Object.assign(aim.current, { head: x * 3.6, gx: x * 1.25, gy: y * 0.85 });
      if (stillness()) Object.assign(at.current, aim.current);
      draw();
      wake();
    },
    /** Where a place of her space (as it's drawn) is while she moves, and back. */
    back(moves, [x, y]) {
      const m = groups(at.current, facts.current.ties)[moves];
      if (!m) return [x, y];
      const [a, b, c, d, e, f] = undo(m);
      return [a * x + c * y + e, b * x + d * y + f];
    },
    draw,
    blink,
  }), [draw, wake, blink]);
}
