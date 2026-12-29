// The candles. Their flames are drawn again, shape by shape, on the flame's own small sheet (24 by 44, the wick at the
// bottom), so whatever a flame does it still leans with the others.
import { add } from "./perform.js";
import { dot, eyes, glad, heart, heartPath, ink, stroke } from "./pen.js";

const fire = (outer, inner, more = "") => `<path d="${outer}" fill="url(#it-flame)"/>${inner ? `<path d="${inner}" fill="var(--it-flame-white)"/>` : ""}${more}`;
const F = { into: ".it-fire__lean", view: "0 0 24 44", at: [12, 41] };
// five shapes of one leap
const CROUCH = fire("M12.4 23C16 25.6 25 30 25 36C25 41 19 43 12 43C5 43 -1 41 -1 36C-1 30.4 8.4 27 12.4 23Z", "M12.2 32C14 33.6 18 35 18 38C18 40.6 15 41.4 12 41.4C9 41.4 6 40.6 6 38C6 35.2 10.6 34 12.2 32Z");
const TALL = fire("M12.6 -16C13 -4 18.4 8 18.4 25C18.4 36 16 42 12 42C8 42 5.6 36 5.6 25.4C5.6 10 11.6 -2 12.6 -16Z", "M12.2 10C12.6 18 15.4 23 15.4 31C15.4 37 14 40 12 40C10 40 8.6 37 8.6 31C8.6 23.6 11.8 18 12.2 10Z");
const EMBER = fire("M12.2 33C13 35.6 15.4 37 15.4 39.6C15.4 41.6 14 43 12 43C10 43 8.6 41.6 8.6 39.6C8.6 37.2 11.4 36 12.2 33Z", "");
const LEAP = fire("M15 -22C15 -13 24 -8 23 2C22.4 9 17 12 12 11.4C5 10.6 1 5 2 -1.6C3 -9 13 -13 15 -22Z", "M13.4 -8C13.6 -4 17.4 -2 16.6 3C16 7 13.6 8.6 11.6 8.4C8.6 8 7 5 7.6 2C8.2 -2 12.6 -4 13.4 -8Z", '<path d="M8 17C9.4 19 9.8 20.6 9 22.4C7.4 21.6 7 19 8 17Z" fill="var(--it-flame-light)"/>');
const LOVE = (s) => fire(heartPath(12, -6, 36 * s), heartPath(12, -4, 18 * s));

// a dancer: her skirt to the left, narrow, to the right, wide
const SPIN = [
  fire("M9 -2C16 6 10 14 15 22C19 28 27 32 24 38C21 43 6 44 1 40C-3 36 5 30 6 23C7 14 2 8 9 -2Z", "M10 14C13 20 9 25 14 31C17 35 18 38 14 40C10 41 6 40 6 37C6 32 10 28 9 23C8.4 19.6 8.6 17 10 14Z"),
  fire("M13 -4C10 6 16 13 13.4 21C12 27 19 33 18 38C17 42.6 7 42.6 6 38C5 33 11 27 9.6 20C8 12 14 5 13 -4Z", "M12.4 14C11 20 14 24 12.4 30C12 33 15 36 14 39C13 40.6 10.6 40.6 10 39C9 35 11.4 32 11 28C10.4 22 13 19 12.4 14Z"),
  fire("M15 -2C8 6 14 14 9 22C5 28 -3 32 0 38C3 43 18 44 23 40C27 36 19 30 18 23C17 14 22 8 15 -2Z", "M14 14C11 20 15 25 10 31C7 35 6 38 10 40C14 41 18 40 18 37C18 32 14 28 15 23C15.6 19.6 15.4 17 14 14Z"),
  fire("M12 -6C15 4 11 11 14 18C18 25 31 29 29 36C26 43 -2 43 -5 36C-7 29 6 25 10 18C12.6 11 9 4 12 -6Z", "M12 12C13.4 18 11.4 22 14.4 28C17 32 21 34 19.6 37.6C17 40.6 7 40.6 4.4 37.6C3 34 7 32 9.6 28C12.6 22 10.6 18 12 12Z"),
];
const BEAD = (look) => fire("M12.4 20C15 24 21 27 21 34C21 40 17 42.6 12 42.6C7 42.6 3 40 3 34C3 28 10 25 12.4 20Z", "", eyes(12, 35, 3.6, 1.7, look));
const PUFF = fire("M12.8 -12C13.6 0 25 9 25 25C25 36 19 42 12 42C5 42 -1 36 -1 25.6C-1 12 10.4 3 12.8 -12Z", "M12.3 12C13 19 18.6 23 18.6 31C18.6 37 15.6 40 12 40C8.4 40 5.4 37 5.4 31.4C5.4 24 11.4 19.6 12.3 12Z", glad(12, 33, 3.8, 2.2, 1.5));

const spark = (x, y, r = 2.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="var(--it-flame-light)" stroke="${ink("gold", 3)}" stroke-width="1"/>`;
/** Where the wick is just now: the flame's own place on the sheet. */
const wick = (it, x = 48) => { const f = it.querySelector(".it-fire"); return [f ? parseFloat(f.style.left) * 0.96 : x, f ? parseFloat(f.style.top) * 1.2 - 2.5 : 60]; };

const smoke = (d, w = 3.4) => `<path d="${d}" fill="none" stroke="var(--it-steam)" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
/** A candle that is burnt down: its wick glows once more, and the smoke draws `frames`. */
const lastBreath = (x, y, frames, more = null) => ({
  ms: 2100,
  peak: 1200,
  buzz: [900],
  again: ["squash", () => `<g fill="none" stroke="var(--it-steam)" stroke-width="3" stroke-linecap="round"><path d="M12 20C6 15 17 10 12 4"/></g>`, [x, y - 12]],
  play(s) {
    s.move("it", [[0, {}], [120, { sy: 0.96, sx: 1.02 }], [260, { sy: 1.02 }], [400, {}]]);
    s.put("glow", `<circle cx="${x}" cy="${y}" r="13" fill="url(#it-firefly)"/>${spark(x, y, 2.6)}`, { at: [x, y] }).fade("glow", [[90, 0], [200, 1], [420, 0.7], [620, 1], [900, 0.6], [1200, 0]]).move("glow", [[90, { s: 0.4 }, "out"], [220, { s: 1.15 }], [420, { s: 0.9 }], [620, { s: 1.1 }], [1200, { s: 0.7 }]]);
    frames.forEach((d, i) => s.put(`s${i}`, smoke(d), { at: [x, y] }));
    const last = frames.length - 1;
    frames.slice(0, -1).forEach((_, i) => s.on(`s${i}`, 300 + i * 170, 300 + (i + 1) * 170));
    const t = 300 + last * 170;
    s.fade(`s${last}`, [[t - 1, 0], [t, 1], [1500, 1], [2080, 0]]).move(`s${last}`, [[t, {}, "out"], [t + 200, { s: 1.06 }], [1500, { y: -3 }], [2080, { y: -15, s: 1.12 }]]);
    more?.(s);
  },
});
const hx = heartPath;

add({
  // it ducks, shoots up, jumps right off its wick, and up there it is a heart; then it drops back on
  "candle-cream": {
    ms: 2000,
    peak: 760,
    buzz: [420, 700],
    again: ["squash", () => spark(12, 12, 3), [45, 40]],
    play(s, it) {
      s.put("crouch", CROUCH, F).put("tall", TALL, F).put("ember", EMBER, F).put("leap", LEAP, F).put("love1", LOVE(0.7), { ...F, at: [12, -6] }).put("love2", LOVE(1), { ...F, at: [12, -6] });
      s.off(".it-fire__body", 110, 1700).flip(110, "crouch", 330, "tall", 440, "leap", 560, "love1", 660, "love2", 1320, "love1", 1410, "leap", 1500, "tall", 1590, "crouch", 1700).on("ember", 440, 1500);
      s.move("love2", [[660, { s: 0.9 }, "out"], [780, { s: 1.16 }], [900, { s: 0.98 }], [1010, { s: 1.12 }], [1130, { s: 1 }], [1320, { y: -2, s: 0.96 }]]).move("leap", [[440, { y: 8 }, "out"], [560, { y: -2 }], [1410, { y: -2 }, "in"], [1500, { y: 10 }]]);
      s.move("it", [[0, {}], [110, {}], [230, { sy: 0.95, sx: 1.025 }], [330, { sy: 0.95, sx: 1.025 }, "out"], [450, { sy: 1.025 }], [600, {}], [1560, {}], [1620, { sy: 0.965, sx: 1.02 }, "out"], [1780, { sy: 1.01 }], [1880, {}]]);
      const [x, y] = wick(it, 45);
      s.wisp("a", spark(x - 13, y - 30), { x: x - 13, y: y - 30, by: [-9, -14], from: 620, ms: 700 }).wisp("b", spark(x + 14, y - 34, 2), { x: x + 14, y: y - 34, by: [10, -12], from: 700, ms: 660 }).wisp("c", spark(x + 6, y - 46, 1.8), { x: x + 6, y: y - 46, by: [3, -16], from: 780, ms: 640 });
    },
  },

  // shy: it hides on its wick and looks who that was, left and right; oh, it's you!
  "candle-lavender": {
    ms: 2300,
    peak: 1300,
    buzz: [1260],
    again: ["sway", () => heart(12, 12, 13, "lilac", 3), [66, 66]],
    play(s, it) {
      s.put("mid", BEAD([0, 0.4]), F).put("left", BEAD([-1.4, -0.2]), F).put("right", BEAD([1.4, -0.2]), F).put("blink", fire("M12.4 20C15 24 21 27 21 34C21 40 17 42.6 12 42.6C7 42.6 3 40 3 34C3 28 10 25 12.4 20Z", "", stroke("M6.6 35H10.2M13.8 35H17.4", "ink", 2, 1.5)), F).put("puff", PUFF, F);
      s.off(".it-fire__body", 150, 1960).flip(150, "blink", 330, "mid", 460, "left", 780, "blink", 850, "right", 1140, "blink", 1240, "puff", 1960);
      const tiny = [[0, {}], [150, { sy: 0.6 }, "out"], [250, { s: 0.62 }], [400, { s: 0.72 }], [480, { s: 0.8, r: -13 }, "out"], [600, { s: 0.84, r: -17 }], [780, { s: 0.84, r: -14 }], [900, { s: 0.84, r: 15 }], [1100, { s: 0.84, r: 13 }], [1240, { sy: 0.6, sx: 0.9 }]];
      s.move(["blink", "mid", "left", "right"], tiny).move("puff", [[1240, { sy: 0.5 }, "out"], [1370, { sy: 1.14, sx: 0.94 }], [1500, { sy: 0.95, sx: 1.04 }], [1640, { r: -6 }], [1780, { r: 6 }], [1960, { s: 0.84 }]]);
      // the sprig lets go of a few blossoms: one, and then all of them at once
      const bloom = (x, y, r = 3.4) => `<g fill="${ink("lilac", 2)}" stroke="${ink("lilac", 4)}" stroke-width="1">${[0, 90, 180, 270].map((a) => `<ellipse cx="${x}" cy="${y - r}" rx="${r * 0.8}" ry="${r}" transform="rotate(${a} ${x} ${y})"/>`).join("")}</g>${dot(x, y, r * 0.4, "gold")}`;
      s.wisp("b0", bloom(58, 78), { x: 58, y: 78, by: [16, -26], from: 500, ms: 1000, r: 160 });
      s.wisp("b1", bloom(38, 70, 3.8), { x: 38, y: 70, by: [-20, -34], from: 1270, ms: 960, r: -170 }).wisp("b2", bloom(60, 68, 3.8), { x: 60, y: 68, by: [20, -38], from: 1300, ms: 960, r: 170 }).wisp("b3", bloom(30, 54, 3), { x: 30, y: 54, by: [-14, -36], from: 1360, ms: 900, r: 120 }).wisp("b4", bloom(68, 50, 3), { x: 68, y: 50, by: [12, -36], from: 1400, ms: 860, r: -130 });
      s.move("it", [[0, {}], [150, { sy: 0.975 }], [300, {}], [1200, { sy: 0.97, sx: 1.015 }, "out"], [1360, { sy: 1.025 }], [1500, {}]]);
      const [x, y] = wick(it);
      s.wisp("h", heart(x + 15, y - 40, 10), { x: x + 15, y: y - 40, by: [5, -16], from: 1420, ms: 780, r: 12 });
    },
  },

  // a dance: three turns on one toe, two sparks round her, and a bow to whoever is watching
  "candle-rose": {
    ms: 2300,
    peak: 900,
    buzz: [300, 1500],
    again: ["sway", () => spark(12, 12, 3), [48, 26]],
    play(s, it) {
      SPIN.forEach((d, i) => s.put(`p${i}`, d, F));
      s.put("bow", fire("M27 18C24 22 23 26 20 29C17 33 20 37 17 40C14 43 6 42.6 4 39C2 34 6 30 9 26C13 20 20 19 27 18Z", "M20 23.6C18 27 14 29 13.4 33C13 36 14 38 12 39.6C9.6 40.6 7.4 39 7.4 36.6C8 31 13 26 20 23.6Z"), F);
      const turn = [150, 260, 350, 430, 500, 565, 630, 695, 760, 825, 890, 960, 1040, 1130, 1240, 1380];
      turn.slice(0, -1).forEach((t, i) => s.on(`p${i % 4}`, t, turn[i + 1]));
      s.off(".it-fire__body", 150, 2040).flip(1380, "p3", 1500, "bow", 1860, "p1", 2040);
      const up = [[150, {}], [600, { sy: 1.12, sx: 0.96 }], [900, { sy: 1.24, sx: 1.04 }], [1240, { sy: 1.1 }], [1380, { s: 1 }]];
      s.move(["p0", "p1", "p2", "p3"], up).move("bow", [[1500, { r: -16, sy: 1.1 }, "out"], [1640, { r: 8 }], [1760, { r: 3 }], [1860, { r: -8, sy: 1.08 }]]);
      const [x, y] = wick(it);
      const round = (phase) => Array.from({ length: 21 }, (_, i) => { const a = (i / 7 + phase) * 2 * Math.PI; return [240 + i * 62, { x: Math.cos(a) * (15 + i * 0.4), y: -Math.sin(a) * 5 - i * 0.9, s: 1 - Math.sin(a) * 0.3 }, "line"]; });
      s.put("a", spark(x, y - 8, 2.8), { at: [x, y - 8] }).put("b", spark(x, y - 8, 2.8), { at: [x, y - 8] }).move("a", round(0)).move("b", round(0.5)).fade(["a", "b"], [[200, 0], [320, 1], [1380, 1], [1560, 0]]);
      s.wisp("h", heart(x + 17, y - 34, 11), { x: x + 17, y: y - 34, by: [6, -16], from: 1540, ms: 740, r: 12 });
    },
  },

  // burnt down, but not done: what's left of the smoke still knows what to say
  "out-candle-cream": lastBreath(45, 85, ["M45 80C42 76 47 73 45 69", "M45 80C41 74 49 69 45 62C42 56 38 54 40 48", "M45 80C41 73 50 67 46 60C40 52 30 48 31 38C33 30 43 32 45 40", `M45 80C41 74 49 70 45 62${hx(45, 42, 36)}`]),
  "out-candle-lavender": lastBreath(48, 90, ["M48 84C45 80 50 76 48 72", "M48 84C44 77 52 72 48 64C46 60 48 56 50 54", "M48 84C44 77 52 70 48 62C44 56 38 52 42 46C48 42 54 48 48 54", `M48 84C44 78 52 70 48 60${[0, 72, 144, 216, 288].map((a) => { const [c, d] = [Math.sin((a * Math.PI) / 180), -Math.cos((a * Math.PI) / 180)]; const [x, y] = [48 + c * 10, 42 + d * 10]; return `M${(x - 6).toFixed(1)} ${y.toFixed(1)}A6 6 0 1 1 ${(x + 6).toFixed(1)} ${y.toFixed(1)}A6 6 0 1 1 ${(x - 6).toFixed(1)} ${y.toFixed(1)}Z`; }).join("")}`]),
  "out-candle-rose": lastBreath(48, 80, ["M48 75C45 71 51 68 48 64", "M48 75C44 69 52 64 48 57", "M48 75C44 69 51 65 48 60M39 50A9 4 0 1 1 57 50A9 4 0 1 1 39 50Z", "M36 44A12 5.4 0 1 1 60 44A12 5.4 0 1 1 36 44ZM40 58A8 3.6 0 1 1 56 58A8 3.6 0 1 1 40 58Z"], (s) => s.put("through", heart(48, 56, 13), { at: [48, 56] }).fade("through", [[880, 0], [980, 1], [1500, 1], [1960, 0]]).move("through", [[880, { y: 18, s: 0.4 }, "out"], [1240, { y: -10, s: 1.1 }], [1500, { y: -18, s: 1 }], [1960, { y: -36, s: 0.9, r: 8 }]])),
});
