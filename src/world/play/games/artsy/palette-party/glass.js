// The paint inside the glass heart (Paint.jsx), drawn on a canvas: it rises and falls, makes waves where a drop falls in, and
// every drop goes down as a cloud that melts into the mix. It runs only while something moves, then it stands still.
import { stillness } from "../../_solo/motion.js";

export const BOX = { w: 300, h: 316, top: 44 }; // (the heart's own units; `top`: how much room there is over it, for the drop)
export const HALF = {
  l: "M150 252C62 188 22 140 22 88C22 48 52 20 88 20C115 20 138 36 150 60Z",
  r: "M150 252C238 188 278 140 278 88C278 48 248 20 212 20C185 20 162 36 150 60Z",
};
const WHOLE = "M150 252C62 188 22 140 22 88C22 48 52 20 88 20C115 20 138 36 150 60C162 36 185 20 212 20C248 20 278 48 278 88C278 140 238 188 150 252Z";
const SIDES = { l: { x0: 20, x1: 150, mouth: 88 }, r: { x0: 150, x1: 280, mouth: 212 } };
const N = 18;
const FLOOR = 254, HIGH = 230;
/** How full a half is with n drops in it: the first one already shows its colour, the last ones hardly raise it. */
export const levelOf = (n) => (n > 0 ? 0.42 + 0.46 * (1 - Math.exp(-(n - 1) / 4)) : 0);
export const FULL = 0.86;

const rgbOf = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const css = (rgb, a = 1) => `rgba(${rgb.map((v) => Math.round(v)).join(",")},${a})`;
const toward = (rgb, to, by) => rgb.map((v, i) => v + (to[i] - v) * by);
const WHITE = [255, 253, 248], DEEP = [52, 18, 44];

export function paintGlass(canvas) {
  const ctx = canvas.getContext("2d");
  const paths = { l: new Path2D(HALF.l), r: new Path2D(HALF.r), whole: new Path2D(WHOLE) };
  // Where the glass is at a height: its left wall, from the pane's foot up. (The right one is the same, mirrored.)
  const walls = Array.from({ length: 65 }, (_, i) => {
    let [out, inside] = [14, 149];
    for (let k = 0; k < 9; k++) ctx.isPointInPath(paths.whole, (out + inside) / 2, 60 + i * 3) ? (inside = (out + inside) / 2) : (out = (out + inside) / 2);
    return 150 - inside;
  });
  const wideAt = (y) => walls[Math.max(0, Math.min(64, Math.round((y - 60) / 3)))];
  const half = () => ({ colour: null, to: null, level: 0, speed: 0, goal: 0, next: null, h: new Float32Array(N), v: new Float32Array(N), clouds: [], drops: [], bubbles: [] });
  const sides = { l: half(), r: half() };
  let joined = 0, joinTo = 0, scale = 1, frame = 0, last = 0, asleep = true, gone = false;

  const yOf = (level) => FLOOR - level * HIGH;
  const colX = (side, i) => SIDES[side].x0 + ((SIDES[side].x1 - SIDES[side].x0) * i) / (N - 1);
  const surface = (side, x) => {
    const one = sides[side];
    const at = Math.max(0, Math.min(N - 1.001, ((x - SIDES[side].x0) / (SIDES[side].x1 - SIDES[side].x0)) * (N - 1)));
    const i = Math.floor(at);
    return yOf(one.level) + one.h[i] + (one.h[i + 1] - one.h[i]) * (at - i);
  };

  function push(side, x, force) {
    const one = sides[side];
    for (let i = 0; i < N; i++) one.v[i] += force * Math.exp(-(((colX(side, i) - x) / 17) ** 2));
  }

  function step(dt) {
    let busy = false;
    joined += (joinTo - joined) * Math.min(1, dt * 5);
    if (Math.abs(joinTo - joined) > 0.004) busy = true;
    else joined = joinTo;
    for (const side of ["l", "r"]) {
      const one = sides[side];
      // Out with the old colour first, then the next one comes up from below.
      if (one.next && one.level < 0.012) {
        ({ to: one.to, goal: one.goal } = one.next);
        one.colour = one.to;
        one.next = null;
        one.speed = 0;
        push(side, SIDES[side].mouth, 90);
      }
      // (Without the pane between them the two stand equally high.)
      const both = joinTo && !one.next && sides.l.colour && sides.r.colour;
      const goal = one.next ? 0 : both ? (sides.l.goal + sides.r.goal) / 2 : one.goal;
      const k = one.next ? 90 : 74, c = one.next ? 20 : 13;
      one.speed += ((goal - one.level) * k - one.speed * c) * dt;
      one.level = Math.max(0, one.level + one.speed * dt);
      if (Math.abs(goal - one.level) > 0.0008 || Math.abs(one.speed) > 0.002 || one.next) busy = true;
      else one.level = goal;
      if (!one.next && one.goal === 0 && one.level < 0.006) one.colour = null;
      if (one.colour && one.to) {
        one.colour = toward(one.colour, one.to, 1 - Math.exp(-dt * 5.2));
        if (Math.abs(one.colour[0] - one.to[0]) + Math.abs(one.colour[1] - one.to[1]) + Math.abs(one.colour[2] - one.to[2]) > 0.8) busy = true;
      }
      const { h, v } = one;
      for (let i = 0; i < N; i++) {
        let [a, b] = [h[Math.max(0, i - 1)], h[Math.min(N - 1, i + 1)]];
        if (both && side === "l" && i === N - 1) b = sides.r.h[0];
        if (both && side === "r" && i === 0) a = sides.l.h[N - 1];
        v[i] += (-h[i] * 95 - v[i] * 3.1 + (a + b - 2 * h[i]) * 900) * dt;
      }
      for (let i = 0; i < N; i++) {
        h[i] = Math.max(-26, Math.min(26, h[i] + v[i] * dt));
        if (Math.abs(h[i]) > 0.12 || Math.abs(v[i]) > 1.4) busy = true;
      }
      one.drops = one.drops.filter((drop) => {
        drop.v += (drop.small ? 2300 : 3400) * dt;
        drop.y += drop.v * dt;
        drop.x += (drop.vx ?? 0) * dt;
        const y = one.level > 0.01 ? surface(side, drop.x) : 200; // (the bare glass under its mouth)
        if (drop.small) return drop.y < y || drop.v < 0;
        if (drop.y < y - 2) return true;
        drop.hit?.();
        push(side, drop.x, 270);
        if (one.colour) for (let i = 0; i < 6; i++) one.clouds.push({ x: drop.x + (Math.random() - 0.5) * 16, y: y + 5, vx: (i - 2.5) * 21, vy: 74 + Math.random() * 74, r: 11 + Math.random() * 7, age: -i * 0.03, turn: Math.random() * 6.3, rgb: drop.rgb });
        for (const s of [-1, 1]) one.drops.push({ small: true, x: drop.x + s * 5, y: y - 3, v: -230 - Math.random() * 90, vx: s * (34 + Math.random() * 34), rgb: drop.rgb });
        return false;
      });
      one.clouds = one.clouds.filter((cloud) => {
        cloud.age += dt;
        if (cloud.age < 0) return true;
        const slow = Math.exp(-dt * 2.4);
        cloud.vx *= slow;
        cloud.vy *= slow;
        cloud.x += (cloud.vx + Math.sin(cloud.turn + cloud.age * 5) * 16) * dt;
        cloud.y += (cloud.vy + Math.cos(cloud.turn + cloud.age * 4) * 10) * dt;
        cloud.r += 34 * dt;
        return cloud.age < 1.15;
      });
      one.bubbles = one.bubbles.filter((bubble) => {
        bubble.age += dt;
        if (bubble.age < 0) return true;
        bubble.y -= (26 + bubble.r * 7) * dt;
        const at = bubble.x + Math.sin(bubble.age * 6) * 2;
        if (bubble.y - bubble.r > surface(side, at)) return true;
        push(side, at, 26);
        return false;
      });
      if (one.drops.length || one.clouds.length || one.bubbles.length) busy = true;
    }
    return busy;
  }

  function pool(side) {
    ctx.beginPath();
    ctx.moveTo(SIDES[side].x0 - 2, FLOOR + 6);
    ctx.lineTo(SIDES[side].x0 - 2, surface(side, SIDES[side].x0));
    for (let i = 0; i < N - 1; i++) {
      const [x, y, u, w] = [colX(side, i), yOf(sides[side].level) + sides[side].h[i], colX(side, i + 1), yOf(sides[side].level) + sides[side].h[i + 1]];
      ctx.quadraticCurveTo(x, y, (x + u) / 2, (y + w) / 2);
    }
    ctx.lineTo(SIDES[side].x1, surface(side, SIDES[side].x1));
    ctx.lineTo(SIDES[side].x1, FLOOR + 6);
    ctx.closePath();
  }

  /** The surface seen a little from above: its near edge is the wave, its far edge a flat arch from wall to wall. */
  function face(side) {
    const one = sides[side], wide = Math.max(6, wideAt(yOf(one.level))), far = [];
    ctx.beginPath();
    for (let i = 0; i < N; i++) {
      const x = colX(side, i), y = yOf(one.level) + one.h[i];
      far.push([x, y - 6 * Math.sqrt(Math.max(0, 1 - ((x - 150) / wide) ** 2)) * Math.min(1, wide / 60)]);
      ctx[i ? "lineTo" : "moveTo"](x, y);
    }
    for (const [x, y] of far.reverse()) ctx.lineTo(x, y);
    ctx.closePath();
    return far;
  }
  const along = (points) => {
    ctx.beginPath();
    points.forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"](x, y));
    ctx.stroke();
  };

  function draw() {
    ctx.setTransform(scale, 0, 0, scale, 0, BOX.top * scale);
    ctx.clearRect(0, -BOX.top, BOX.w, BOX.h);
    for (const side of ["l", "r"]) {
      const one = sides[side];
      ctx.save();
      // (The two halves overlap by a hair, so no light shows between them once the pane is out.)
      ctx.clip(paths.whole);
      ctx.beginPath();
      ctx.rect(side === "l" ? 0 : 149.3, -BOX.top, 150.7, BOX.h);
      ctx.clip();
      if (one.colour && one.level > 0.004) {
        const other = sides[side === "l" ? "r" : "l"];
        let fill = css(one.colour);
        // With the pane out the two run into each other in the middle.
        if (joined > 0.01 && other.colour) {
          const mid = toward(one.colour, other.colour, 0.5);
          const edge = side === "l" ? 150 - 74 * joined : 150 + 74 * joined;
          fill = ctx.createLinearGradient(edge, 0, 150, 0);
          fill.addColorStop(0, css(one.colour));
          fill.addColorStop(1, css(toward(one.colour, mid, joined)));
        }
        pool(side);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.save();
        ctx.clip();
        for (const cloud of one.clouds) {
          if (cloud.age < 0) continue;
          const a = Math.min(1, cloud.age * 9) * Math.max(0, 1 - cloud.age / 1.15) ** 1.3 * 0.9;
          const g = ctx.createRadialGradient(cloud.x, cloud.y, 0, cloud.x, cloud.y, cloud.r);
          g.addColorStop(0, css(cloud.rgb, a));
          g.addColorStop(0.55, css(cloud.rgb, a * 0.62));
          g.addColorStop(1, css(cloud.rgb, 0));
          ctx.fillStyle = g;
          ctx.fillRect(cloud.x - cloud.r, cloud.y - cloud.r, cloud.r * 2, cloud.r * 2);
        }
        // Its depth: clear and even along the pane, deeper towards the wall and the foot. The same on both sides, or two equal
        // colours wouldn't look equal.
        const dark = toward(one.colour, DEEP, 0.72), light = toward(one.colour, WHITE, 0.62);
        const deepen = ctx.createRadialGradient(150, 118, 60, 150, 112, 146);
        deepen.addColorStop(0, css(dark, 0));
        deepen.addColorStop(0.55, css(dark, 0.07));
        deepen.addColorStop(1, css(dark, 0.42));
        ctx.fillStyle = deepen;
        ctx.fillRect(0, 0, 300, 260);
        ctx.lineWidth = 15;
        ctx.strokeStyle = css(dark, 0.16);
        if (joined < 0.98) (ctx.globalAlpha = 1 - joined), ctx.stroke(paths[side]);
        if (joined > 0.02) (ctx.globalAlpha = joined), ctx.stroke(paths.whole);
        ctx.globalAlpha = 1;
        // (The light that comes back up from the thick foot of the glass.)
        const up = ctx.createRadialGradient(150, 236, 2, 150, 226, 52);
        up.addColorStop(0, css(light, 0.5));
        up.addColorStop(1, css(light, 0));
        ctx.fillStyle = up;
        ctx.fillRect(90, 170, 120, 90);
        ctx.restore();
        // Its surface: lighter, a bright line where it climbs the glass, a thin dark one at its far side.
        const far = face(side), top = yOf(one.level);
        const sheen = ctx.createLinearGradient(0, top - 7, 0, top + 1);
        sheen.addColorStop(0, css(toward(one.colour, DEEP, 0.16)));
        sheen.addColorStop(1, css(toward(one.colour, WHITE, 0.5)));
        ctx.fillStyle = sheen;
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = css(toward(one.colour, DEEP, 0.45), 0.8);
        along(far);
        ctx.lineWidth = 1.7;
        ctx.strokeStyle = css(toward(one.colour, WHITE, 0.8), 0.95);
        along(Array.from({ length: N }, (_, i) => [colX(side, i), yOf(one.level) + one.h[i]]));
        for (const bubble of one.bubbles) {
          if (bubble.age < 0) continue;
          ctx.beginPath();
          ctx.arc(bubble.x + Math.sin(bubble.age * 6) * 2, bubble.y, bubble.r, 0, 6.3);
          ctx.fillStyle = css(WHITE, 0.16);
          ctx.fill();
          ctx.lineWidth = 0.8;
          ctx.strokeStyle = css(WHITE, 0.85);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(bubble.x + Math.sin(bubble.age * 6) * 2 - bubble.r * 0.35, bubble.y - bubble.r * 0.4, bubble.r * 0.26, 0, 6.3);
          ctx.fillStyle = css(WHITE);
          ctx.fill();
        }
      }
      ctx.restore();
      for (const drop of one.drops) {
        const long = drop.small ? 1 : Math.min(1.6, 1 + drop.v / 1500), r = drop.small ? 2.6 : 7.2;
        ctx.beginPath();
        ctx.moveTo(drop.x, drop.y - r * 1.9 * long);
        ctx.bezierCurveTo(drop.x + r * 0.5, drop.y - r * long, drop.x + r, drop.y - r * 0.3, drop.x + r, drop.y);
        ctx.arc(drop.x, drop.y, r, 0, Math.PI);
        ctx.bezierCurveTo(drop.x - r, drop.y - r * 0.3, drop.x - r * 0.5, drop.y - r * long, drop.x, drop.y - r * 1.9 * long);
        const round = ctx.createRadialGradient(drop.x - r * 0.35, drop.y - r * 0.4, 0, drop.x, drop.y, r * 1.7);
        round.addColorStop(0, css(toward(drop.rgb, WHITE, 0.6)));
        round.addColorStop(0.42, css(drop.rgb));
        round.addColorStop(1, css(toward(drop.rgb, DEEP, 0.42)));
        ctx.fillStyle = round;
        ctx.fill();
        ctx.lineWidth = drop.small ? 0.6 : 0.9;
        ctx.strokeStyle = css(toward(drop.rgb, DEEP, 0.6));
        ctx.stroke();
        if (drop.small) continue;
        ctx.beginPath();
        ctx.arc(drop.x - r * 0.4, drop.y - r * 0.2, r * 0.2, 0, 6.3);
        ctx.fillStyle = css(WHITE);
        ctx.fill();
      }
    }
  }

  function tick(now) {
    frame = 0;
    if (gone) return;
    let left = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60);
    last = now;
    let busy = false;
    while (left > 0.0005) {
      const dt = Math.min(left, 1 / 120);
      busy = step(dt);
      left -= dt;
    }
    draw();
    if (busy) frame = requestAnimationFrame(tick);
    else (asleep = true), (last = 0);
  }
  function wake() {
    if (gone) return;
    asleep = false;
    if (!frame) frame = requestAnimationFrame(tick);
  }
  function settleNow() {
    for (const one of Object.values(sides)) {
      if (one.next) ({ to: one.to, goal: one.goal } = one.next), (one.next = null);
      Object.assign(one, { colour: one.to, level: joinTo && sides.l.to && sides.r.to ? (sides.l.goal + sides.r.goal) / 2 : one.goal, speed: 0, clouds: [], drops: [], bubbles: [] });
      if (!one.goal) one.colour = null;
      one.h.fill(0);
      one.v.fill(0);
    }
    joined = joinTo;
    draw();
  }

  return {
    size(width) {
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      const px = Math.round(width * dpr);
      if (!px || canvas.width === px) return;
      canvas.width = px;
      canvas.height = Math.round((px * BOX.h) / BOX.w);
      scale = px / BOX.w;
      draw();
    },
    /** What a half holds from now on. `fresh`: another round, the old colour runs out first. `at`: already like that (no show). */
    set(side, hex, level, { fresh = false, at = false } = {}) {
      const one = sides[side];
      const to = hex ? rgbOf(hex) : null;
      if (fresh && one.colour && to) one.next = { to, goal: level };
      else {
        one.next = null;
        one.to = to ?? one.to;
        one.goal = to ? level : 0;
        if (!one.colour && to) one.colour = to;
        if (one.goal > one.level + 0.02) one.speed += 1.1 + (one.goal - one.level);
      }
      if (at || stillness()) return settleNow();
      return wake();
    },
    /** A drop lets go over the mouth of a half; `hit` when it touches what's in there. */
    drip(side, hex, hit) {
      if (stillness()) return hit?.();
      sides[side].drops.push({ x: SIDES[side].mouth + (Math.random() - 0.5) * 5, y: -8, v: 190, rgb: rgbOf(hex), hit });
      return wake();
    },
    /** Knocked against: both halves slosh to and fro. */
    jolt(force = 1) {
      if (stillness()) return;
      for (const side of ["l", "r"]) for (let i = 0; i < N; i++) sides[side].v[i] += ((i / (N - 1)) * 2 - 1) * 175 * force * (side === "l" ? 1 : -1);
      wake();
    },
    bubble(side) {
      const one = sides[side];
      if (stillness() || one.level < 0.3) return;
      for (let i = 0; i < 2; i++) one.bubbles.push({ x: (side === "l" ? 122 : 178) + (Math.random() - 0.5) * 24, y: 218 - Math.random() * 10, r: 2 + Math.random() * 2, age: -i * 0.35 });
      wake();
    },
    join(on) {
      joinTo = on ? 1 : 0;
      if (on) push("l", 150, 60), push("r", 150, -60);
      if (stillness()) settleNow();
      else wake();
    },
    mouth: (side) => SIDES[side].mouth,
    get still() {
      return asleep;
    },
    end() {
      gone = true;
      cancelAnimationFrame(frame);
    },
  };
}
