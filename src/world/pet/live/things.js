// What lies about: a ball, a ball of yarn and its thread, bowls, the basket, the red dot, a feather on its string. The same line and
// flat colours as the pet. `things(layer)` keeps one small drawing for each and moves it; nothing here decides anything.
import { INK } from "../body/draw.js";
import { BUNDLE, CLOTH, PICTURE, biscuit } from "./bag.js";

const L = `stroke="${INK}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"`;
const svg = (w, h, inner) => `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true" focusable="false">${inner}</svg>`;

export const BALL = `<circle cx="13" cy="13" r="10.6" fill="#f7ca75" ${L}/><path d="M4.4 8.2C9 9.4 12.6 6.4 13.4 2.6M21.8 18.4C17 16.8 13.4 19.4 12.6 23.4" fill="none" stroke="#e0475b" stroke-width="3" stroke-linecap="round"/><path d="M7 8.6c.9-1.8 2.3-3 4-3.5" fill="none" stroke="#fff3cf" stroke-width="1.8" stroke-linecap="round"/><circle cx="13" cy="13" r="10.6" fill="none" ${L}/>`;
export const MOUSE = `<path d="M4 17.4C3 10 9.6 6 15.6 8.6c4 1.7 6.6 5.6 7.4 9.4Z" fill="#b8a4d4" ${L}/><path d="M22.6 17.6c2.6-.4 3-3 1.4-4.6" fill="none" ${L}/><circle cx="9.4" cy="8.6" r="3" fill="#f2a5b4" ${L}/><circle cx="7.4" cy="13.4" r="1.1" fill="${INK}"/>`;
export const YARN = `<circle cx="13" cy="13" r="10.4" fill="#e0647c" ${L}/><path d="M4.6 10.4C9 6 16 5.4 21 8.6M3.6 14.6C8.6 9.4 17.4 9 22.4 13M5.4 19c4.4-5 11.4-5.4 15.8-1.4M9.6 3.8C6.6 9 7 17.6 10.4 22.4" fill="none" stroke="#b83a56" stroke-width="1.7" stroke-linecap="round"/><path d="M7.4 7.8c1.2-1.3 2.4-2 4-2.4" fill="none" stroke="#ffb3c1" stroke-width="1.8" stroke-linecap="round"/>`;
const bowl = (kind) => `<path d="M4.5 8.6C6-1.6 32-1.6 33.5 8.6Z" class="pt-fill" fill="${kind === "water" ? "#8ec9ec" : "#b5713f"}" ${L}/>${kind === "water" ? "" : `<g class="pt-fill" fill="#d59257"><circle cx="13" cy="4.8" r="2"/><circle cx="19" cy="3.2" r="2"/><circle cx="25" cy="5" r="2"/></g>`}<path d="M3 8.6H35L31.6 18.4C31.2 19.6 30.4 20 29.2 20H8.8C7.6 20 6.8 19.6 6.4 18.4Z" fill="${kind === "water" ? "#6fa5d8" : "#e0647c"}" ${L}/><path d="M19 17.2c-1.2-.9-2.8-2-2.8-3.6 0-1.1.8-1.8 1.7-1.7.5 0 .9.3 1.1.8.2-.5.6-.8 1.1-.8.9-.1 1.7.6 1.7 1.7 0 1.6-1.6 2.7-2.8 3.6Z" fill="#fff3e8"/>`;
export const BASKET_BACK = `<path d="M6 22C6 8 24 3 48 3s42 5 42 19v10H6Z" fill="#a8703f" ${L}/><path d="M13 23c1-9 16-13 35-13s34 4 35 13v9H13Z" fill="#8a5730"/><path d="M12 30c4-9 17-12 36-12s32 3 36 12Z" fill="#fbe3d4"/>`;
export const BASKET_FRONT = `<path d="M3 16.4C3 13 5.4 11.6 9 12.4c23 5 55 5 78 0 3.6-.8 6 .6 6 4L88.6 32c-.6 2.4-2 3.4-4.6 3.4H12C9.4 35.4 8 34.4 7.4 32Z" fill="#c98a50" ${L}/><path d="M6.6 23.4c24 5.4 58 5.4 82.8 0M20 17.6l1.4 17M34 19.4l.6 15.6M48 20v15M62 19.4L61.4 35M76 17.6l-1.4 17" fill="none" stroke="#a0683a" stroke-width="2" stroke-linecap="round"/><path d="M5 13.4c-1.6-3 .6-5.4 4-4.6 24 5.4 54 5.4 78 0 3.4-.8 5.6 1.6 4 4.6-26 6.4-60 6.4-86 0Z" fill="#e2a566" ${L}/>`;
// (Low, so all of it is seen that lies on it.)
export const CUSHION = `<path d="M3.4 12C3.400 5.600 20 2.200 46 2.200s42.600 3.400 42.600 9.800S84 21 78 21H14C8 21 3.400 18.400 3.400 12Z" fill="#c9627a" ${L}/><path d="M9 11c1-4.400 16-6.400 37-6.400S82 6.600 83 11s-16 5.600-37 5.600S8 15.400 9 11Z" fill="#f3b3b9"/><path d="M14 9.400c4-1.800 11-2.900 19-3.200" fill="none" stroke="#fde0de" stroke-width="1.800" stroke-linecap="round"/>`;
const FEATHER = `<path d="M12 1.5c6.4 5.4 8.4 14.4 3.4 24.6L12 30l-3.4-3.9C3.6 15.9 5.6 6.9 12 1.5Z" fill="#8fc0ea" ${L}/><path d="M12 6v22M12 13l4-3.4M12 18.6l4.4-3.6M12 13L8 9.6M12 18.6L7.6 15" fill="none" stroke="#4a7fb5" stroke-width="1.7" stroke-linecap="round"/><path d="M12 30v5" ${L}/>`;

const KINDS = {
  ball: { w: 26, h: 26, art: (one) => svg(26, 26, one.kind === "mouse" ? MOUSE : BALL), at: [13, 13] },
  yarn: { w: 26, h: 26, art: () => svg(26, 26, YARN), at: [13, 13] },
  bowl: { w: 38, h: 22, art: (one) => svg(38, 22, bowl(one.kind)), at: [19, 21] },
  basketBack: { w: 96, h: 36, art: () => svg(96, 36, BASKET_BACK), at: [48, 36], back: true },
  basketFront: { w: 96, h: 37, art: () => svg(96, 37, BASKET_FRONT), at: [48, 36] },
  cushion: { w: 92, h: 23, art: () => svg(92, 23, CUSHION), at: [46, 22], back: true },
  cloth: { w: 69, h: 19, art: () => svg(69, 19, CLOTH), at: [34, 17], back: true },
  bundle: { w: 36, h: 39, art: () => svg(36, 39, BUNDLE), at: [18, 37] },
  bit0: { w: 26, h: 26, art: (one) => svg(26, 26, one.kind === "yarn" ? YARN : BALL), at: [13, 13] },
  bit1: { w: 24, h: 14, art: (one) => svg(24, 14, biscuit(one.cat)), at: [12, 12] },
  bit2: { w: 26, h: 28, art: () => svg(26, 28, PICTURE), at: [13, 26] },
  feather: { w: 24, h: 36, art: () => svg(24, 36, FEATHER), at: [12, 35] },
};

/** One drawing for each thing there is, in two layers: behind the pet and before it. */
export function things(back, front) {
  const on = {};
  const node = (key, one) => {
    const kind = KINDS[key];
    const id = `${key}:${one.kind ?? ""}`;
    if (on[key]?.id === id) return on[key].el;
    on[key]?.el.remove();
    const el = document.createElement("div");
    el.className = `pt-thing pt-thing--${key}`;
    el.innerHTML = kind.art(one);
    el.style.cssText = `width:${kind.w}px;height:${kind.h}px;margin:${-kind.at[1]}px 0 0 ${-kind.at[0]}px;transform-origin:${kind.at[0]}px ${kind.at[1]}px`;
    (kind.back ? back : front).append(el);
    on[key] = { id, el, last: "" };
    return el;
  };
  const move = (key, one, transform) => {
    const el = node(key, one);
    if (on[key].last !== transform) el.style.transform = on[key].last = transform;
    return el;
  };
  const drop = (key) => {
    if (!on[key]) return;
    on[key].el.remove();
    delete on[key];
  };
  const n = (v) => Math.round(v * 10) / 10;
  let thread = null;
  let string = null;
  let dot = null;
  const line = (name) => {
    const el = document.createElement("div");
    el.className = name;
    front.append(el);
    return el;
  };
  return {
    /** `y0`: the ground. `u`: px a unit of the pet's sheet. */
    paint(l) {
      const t = l.toys;
      const y0 = l.room.floor;
      const u = l.scale;
      if (t.ball) move("ball", t.ball, `translate3d(${n(t.ball.x)}px,${n(t.ball.y - (t.ball.kind === "mouse" ? 0 : 0))}px,0) rotate(${n(t.ball.kind === "mouse" ? 0 : t.ball.spin)}deg) scale(${n(t.ball.size * 10) / 10 * 0.76})`);
      else drop("ball");
      if (t.yarn) {
        const shrink = 1 - Math.min(0.3, t.yarn.long / 500);
        move("yarn", t.yarn, `translate3d(${n(t.yarn.x)}px,${n(y0 - 9.4 * shrink)}px,0) rotate(${n(t.yarn.spin)}deg) scale(${n(t.yarn.size * 10) / 10 * 0.82 * shrink})`);
        // Its thread lies in soft waves from where it began.
        if (!thread) {
          thread = document.createElementNS("http://www.w3.org/2000/svg", "svg");
          thread.setAttribute("class", "pt-thread");
          thread.innerHTML = `<path fill="none" stroke="#e0647c" stroke-width="2" stroke-linecap="round"/>`;
          back.append(thread);
        }
        const [a, b] = [Math.min(t.yarn.from, t.yarn.x), Math.max(t.yarn.from, t.yarn.x)];
        let d = `M${n(a)} ${y0 - 1.6}`;
        const k = Math.max(1, Math.round((b - a) / 16));
        for (let i = 1; i <= k; i++) d += `Q${n(a + ((b - a) * (i - 0.5)) / k)} ${n(y0 - 1.6 - (i % 2 ? 4.6 : -0.6) * Math.min(1, (b - a) / 40))} ${n(a + ((b - a) * i) / k)} ${y0 - 1.6}`;
        thread.firstChild.setAttribute("d", b - a > 2 ? d : "");
        thread.style.opacity = t.yarn.want ? 1 : t.yarn.size;
      } else {
        drop("yarn");
        thread?.remove();
        thread = null;
      }
      if (t.bowl) {
        const el = move("bowl", t.bowl, `translate3d(${n(t.bowl.x)}px,${y0 + 1}px,0) scale(${n(t.bowl.size * 10) / 10})`);
        const fill = `scaleY(${n(Math.max(0.02, t.bowl.full) * 10) / 10})`;
        if (el.dataset.full !== fill) for (const part of ((el.dataset.full = fill), el.querySelectorAll(".pt-fill"))) part.style.transform = fill;
      } else drop("bowl");
      if (t.basket) {
        const s = `translate3d(${n(t.basket.x)}px,${y0 + 1}px,0) scale(${n(t.basket.size * 100) / 100 * u * 1.16})`;
        move("basketBack", t.basket, s);
        move("basketFront", t.basket, s);
      } else drop("basketBack"), drop("basketFront");
      if (t.cushion) move("cushion", t.cushion, `translate3d(${n(t.cushion.x)}px,${y0 + 1}px,0) scale(${n(t.cushion.size * 100) / 100 * u * 1.2})`);
      else drop("cushion");
      const p = t.pack;
      if (p) {
        const put = (key, one, s) => move(key, one, `translate3d(${n(one.x)}px,${n(y0 - (one.y ?? 0))}px,0) rotate(${n(one.spin ?? 0)}deg) scale(${n(s * 100) / 100})`);
        if (p.tied) {
          for (const key of ["cloth", "bit0", "bit1", "bit2"]) drop(key);
          move("bundle", p, `translate3d(${n(p.x)}px,${y0}px,0) scale(${n(u * 85) / 100})`).classList.add("pt-pop");
        } else {
          put("cloth", { x: p.x, y: 0 }, u);
          p.bits.forEach((one, k) => (one.gone ? drop(`bit${k}`) : put(`bit${k}`, k ? one : { ...one, y: one.y + 9.8 * u }, u * 0.92)));
        }
      } else for (const key of ["cloth", "bundle", "bit0", "bit1", "bit2"]) drop(key);
      if (t.feather) {
        const f = t.feather;
        move("feather", f, `translate3d(${n(f.px)}px,${n(f.py)}px,0) rotate(${n(180 + f.spin)}deg) scale(.86)`);
        string ??= line("pt-string");
        const [dx, dy] = [f.px - f.x, f.py - f.y];
        string.style.transform = `translate3d(${n(f.x)}px,${n(f.y)}px,0) rotate(${n((Math.atan2(dy, dx) * 180) / Math.PI)}deg) scaleX(${n(Math.hypot(dx, dy)) / 100})`;
      } else {
        drop("feather");
        string?.remove();
        string = null;
      }
      if (t.dot?.on) {
        dot ??= line("pt-thing pt-thing--dot");
        dot.style.transform = `translate3d(${n(t.dot.x)}px,${n(t.dot.y)}px,0)`;
        dot.style.opacity = t.dot.under ? 0.25 : 1;
      } else {
        dot?.remove();
        dot = null;
      }
    },
    ball: () => on.ball?.el ?? null,
    clear() {
      for (const key of Object.keys(on)) drop(key);
      for (const one of [thread, string, dot]) one?.remove();
      thread = string = dot = null;
    },
  };
}
