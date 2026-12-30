// What hangs on the doll swings: her hair, her skirt, what she's holding; and she tilts her head. A few springs, drawn straight into
// her picture while they move and gone again when they rest. Now and then she blinks.
import { useCallback, useEffect, useMemo, useRef } from "react";
import { stillness } from "../../_solo/motion.js";

const HARD = { head: [120, 11], hair: [62, 4.6], skirt: [120, 6.5], long: [190, 11] }; // [how strong, how damped]
const REST = { head: 0, hair: 0, skirt: 0, long: 1 };
const still = () => ({ head: 0, hair: 0, skirt: 0, long: 1, vhead: 0, vhair: 0, vskirt: 0, vlong: 0, aim: 0 });
const f = (n) => n.toFixed(2);
/** Leans to the side from `y` down (and a little the other way above it). */
const lean = (y, deg, long = 1) => `translate(0 ${y}) skewX(${f(-deg)}) scale(1 ${long.toFixed(3)}) translate(0 ${-y})`;

/** `svg.current`: the doll's picture. */
export function useSwing(svg, idle) {
  const at = useRef(still());
  const frame = useRef(0), last = useRef(0);
  const draw = useCallback(() => {
    const node = svg.current;
    if (!node) return;
    const { head, hair, skirt, long } = at.current;
    const calm = !head && !hair && !skirt && long === 1;
    const set = (css, way) => node.querySelectorAll(css).forEach((one) => (calm ? one.removeAttribute("transform") : one.setAttribute("transform", way)));
    const tilt = `rotate(${f(head)} 120 148)`;
    set("[data-head]", tilt);
    set('[data-hair="back"]', `${tilt} ${lean(94, hair, long)}`);
    set('[data-hair="front"]', lean(94, hair * 0.5, 1 + (long - 1) * 0.6));
    set('[data-slot="bottom"]', lean(202, skirt));
    set('[data-slot="dress"]:not([data-sleeves])', lean(184, skirt));
    set('[data-slot="outer"]:not([data-sleeves])', lean(170, skirt * 0.5));
    set('[data-slot="hand"]', `rotate(${f(hair * 0.7)} 154 229)`);
    set('[data-slot="back"]', `rotate(${f(-hair * 0.5)} 120 180)`);
  }, [svg]);
  const tick = useCallback((time) => {
    const dt = Math.min(0.026, last.current ? (time - last.current) / 1000 : 0.016);
    last.current = time;
    const one = at.current;
    for (let step = 0; step < 2; step++)
      for (const part of Object.keys(HARD)) {
        const [k, c] = HARD[part];
        const goal = part === "head" ? one.aim : REST[part];
        // (Hair is carried by the head: it stays behind when that moves.)
        const pull = part === "hair" ? -one.vhead * 5 : 0;
        one[`v${part}`] += ((goal - one[part]) * k - one[`v${part}`] * c + pull) * (dt / 2);
        one[part] += one[`v${part}`] * (dt / 2);
      }
    one.hair = Math.max(-15, Math.min(15, one.hair));
    const calm = Object.keys(HARD).every((part) => Math.abs(one[part] - (part === "head" ? one.aim : REST[part])) < (part === "long" ? 0.002 : 0.04) && Math.abs(one[`v${part}`]) < (part === "long" ? 0.02 : 0.5));
    if (calm) Object.assign(one, still(), { aim: one.aim, head: one.aim });
    draw();
    frame.current = calm ? 0 : requestAnimationFrame(tick);
    if (calm) last.current = 0;
  }, [draw]);
  const wake = useCallback(() => {
    if (!frame.current && !stillness()) frame.current = requestAnimationFrame(tick);
  }, [tick]);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const blink = useCallback(() => {
    if (stillness()) return;
    const eyes = svg.current?.querySelector("[data-eyes]");
    if (!eyes?.animate) return;
    eyes.style.transformOrigin = "120px 111px";
    eyes.animate([{ transform: "scaleY(1)" }, { transform: "scaleY(0.08)", offset: 0.42 }, { transform: "scaleY(0.08)", offset: 0.55 }, { transform: "scaleY(1)" }], { duration: 190, easing: "ease-in-out" });
  }, [svg]);
  useEffect(() => {
    if (!idle) return undefined;
    let n = 0;
    const timer = setInterval(() => {
      blink();
      // Every third time she tilts her head as well.
      if (n++ % 3 === 2 && !at.current.aim) {
        at.current.vhead += n % 2 ? 30 : -30;
        wake();
      }
    }, 4300);
    return () => clearInterval(timer);
  }, [idle, blink, wake]);

  return useMemo(() => ({
    /** Pushes, as speeds (degrees a second); `from`: where it starts instead of where it is. */
    push({ head = 0, hair = 0, skirt = 0, long = 0, from } = {}) {
      if (stillness()) return;
      const one = at.current;
      if (from) Object.assign(one, from);
      one.vhead += head;
      one.vhair += hair;
      one.vskirt += skirt;
      one.vlong += long;
      draw();
      wake();
    },
    /** She looks towards something (degrees), 0: straight on again. */
    look(deg) {
      at.current.aim = deg;
      wake();
    },
    draw,
    blink,
  }), [draw, wake, blink]);
}
