// The spoiler's dust: random particles rather than rows, like Threads and Telegram. Tiny round specks scattered at random over the lines of the hidden words
// only (so a spoiler keeps the shape of what it hides), each drifting its own way and fading in and
// out once over its own short life. A tap clears them in a ring that spreads from the finger, and
// the words show inside the ring. Numbers from Telegram's own open-source apps (SpoilerEffect.java,
// Telegram Web A): ~10 specks per 100 px² on words, 3 on photos; 8–20 px/s; 1–3 s lives; opacity
// steps of 0.3 / 0.6 / 1; the ring reaches 1.04 × the farthest corner, easing in. One animation
// frame drives every spoiler on screen, only those on screen, at 30 fps (the ring at full rate); with
// Reduce Motion the specks hold still and the reveal is a short crossfade.

const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const easeIn = (t) => t * t;
const STEPS = [0.3, 0.6, 1];
const BLOWN = 0.38; // seconds a speck takes to vanish once the ring has passed it
const DRIFT_MS = 1000 / 30;

export const stillDust = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- the one loop ----------
const moving = new Set();
let raf = 0;
let then = 0;
function tick(now) {
  raf = 0;
  const dt = then ? Math.min(0.06, (now - then) / 1000) : 1 / 60;
  then = now;
  for (const field of moving) field.frame(dt, now);
  wake();
}
function wake() {
  if (raf) return;
  if (!moving.size || (typeof document !== "undefined" && document.hidden)) {
    then = 0;
    return;
  }
  raf = requestAnimationFrame(tick);
}
if (typeof document !== "undefined") document.addEventListener("visibilitychange", wake);

// ---------- on screen or not ----------
const byCanvas = new WeakMap();
let seen = null;
function observe(field) {
  if (typeof IntersectionObserver === "undefined") return field.setVisible(true);
  seen ??= new IntersectionObserver((entries) => entries.forEach((entry) => byCanvas.get(entry.target)?.setVisible(entry.isIntersecting)), { rootMargin: "80px 0px" });
  byCanvas.set(field.canvas, field);
  seen.observe(field.canvas);
}

// Shared scratch for sorting specks by opacity step while drawing (drawing is synchronous).
let order = new Uint16Array(4096 * STEPS.length);

class Field {
  constructor(canvas, options) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.o = options;
    this.still = stillDust();
    this.alpha = options.alpha ?? 1;
    this.visible = false;
    this.n = 0;
    this.w = 0;
    this.h = 0;
    this.ring = null;
    this.fade = null;
    this.drawn = 0;
    this.measure = this.measure.bind(this);
    this.measure();
    if (typeof ResizeObserver !== "undefined") {
      this.resizer = new ResizeObserver(() => this.measure());
      this.resizer.observe(canvas);
      for (const node of options.watch ?? []) node && this.resizer.observe(node);
    }
    observe(this);
  }

  /** Sizes the canvas and scatters the specks over the areas to cover. */
  measure() {
    const { canvas, o } = this;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h || this.dead) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const width = Math.round(w * dpr);
    const height = Math.round(h * dpr);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.w = w;
    this.h = h;
    const areas = (o.areas?.(canvas) ?? [{ x: 0, y: 0, w, h }]).filter((a) => a.w > 0.5 && a.h > 0.5);
    this.areas = areas.length ? areas : [{ x: 0, y: 0, w, h }];
    let sum = 0;
    this.cumulative = this.areas.map((a) => (sum += a.w * a.h));
    this.total = sum;
    const density = this.still ? (o.stillDensity ?? o.density * 2) : o.density;
    const n = Math.max(8, Math.min(o.max ?? 4000, 4000, Math.round(sum * density)));
    if (n !== this.n) {
      this.n = n;
      this.x = new Float32Array(n);
      this.y = new Float32Array(n);
      this.vx = new Float32Array(n);
      this.vy = new Float32Array(n);
      this.age = new Float32Array(n);
      this.life = new Float32Array(n);
      this.step = new Uint8Array(n);
      this.size = new Float32Array(n);
      this.home = new Uint16Array(n);
      this.gone = new Float32Array(n);
      if (order.length < n * STEPS.length) order = new Uint16Array(n * STEPS.length);
    }
    for (let i = 0; i < n; i++) this.seed(i, true);
    this.color = typeof o.color === "function" ? o.color() : (o.color ?? "#fff");
    this.draw();
  }

  pick() {
    const r = Math.random() * this.total;
    const { cumulative } = this;
    for (let i = 0; i < cumulative.length; i++) if (r <= cumulative[i]) return i;
    return cumulative.length - 1;
  }

  /** A new speck somewhere at random, drifting a random way; `fresh` ones start part-way through life. */
  seed(i, fresh) {
    const home = this.pick();
    const a = this.areas[home];
    const [s0, s1] = this.o.size ?? [1.1, 1.5];
    const [v0, v1] = this.o.speed ?? [8, 20];
    const angle = Math.random() * TAU;
    const speed = rand(v0, v1);
    this.home[i] = home;
    this.x[i] = a.x + Math.random() * a.w;
    this.y[i] = a.y + Math.random() * a.h;
    this.vx[i] = Math.cos(angle) * speed;
    this.vy[i] = Math.sin(angle) * speed;
    this.life[i] = rand(1, 3);
    this.age[i] = fresh ? Math.random() * this.life[i] : 0;
    this.step[i] = (Math.random() * STEPS.length) | 0;
    this.size[i] = this.still ? Math.max(1, s0 * 0.8) : rand(s0, s1);
    this.gone[i] = -1;
  }

  setVisible(visible) {
    this.visible = visible;
    this.sync();
  }

  /** In the loop only while it's on screen and something moves. */
  sync() {
    if (this.dead) return;
    const run = this.visible && (!this.still || this.ring || this.fade);
    if (run) moving.add(this);
    else moving.delete(this);
    if (this.visible && !run) this.draw();
    wake();
  }

  frame(dt, now) {
    let r = -1;
    const ring = this.ring;
    if (ring) {
      ring.t = Math.min(1, ring.t + (dt * 1000) / ring.dur);
      r = ring.max * easeIn(ring.t);
      ring.onRing?.(r);
    }
    if (this.fade) {
      const fade = this.fade;
      fade.t = Math.min(1, fade.t + (dt * 1000) / fade.dur);
      this.alpha = fade.from + (fade.to - fade.from) * fade.t;
      if (fade.t >= 1) {
        this.fade = null;
        fade.done();
      }
    }
    // The drift runs at 30 fps (as Telegram's does); the ring and fades at the screen's own rate.
    this.lag = (this.lag ?? 0) + dt;
    if (!ring && !this.fade && now - this.drawn < DRIFT_MS) return;
    const step = this.still ? 0 : this.lag;
    this.lag = 0;
    this.drawn = now;
    let alive = 0;
    const { x, y, vx, vy, age, life, gone, home, areas, n } = this;
    for (let i = 0; i < n; i++) {
      if (gone[i] >= BLOWN) continue;
      if (gone[i] >= 0) {
        gone[i] += step || dt;
        x[i] += vx[i] * (step || dt);
        y[i] += vy[i] * (step || dt);
        alive++;
        continue;
      }
      x[i] += vx[i] * step;
      y[i] += vy[i] * step;
      age[i] += step;
      if (r >= 0) {
        const dx = x[i] - ring.x;
        const dy = y[i] - ring.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < r) {
          // The ring has passed: off it goes, outward, fading.
          gone[i] = 0;
          const push = this.still ? 0 : rand(30, 80);
          vx[i] += (dx / d) * push;
          vy[i] += (dy / d) * push;
          alive++;
          continue;
        }
      }
      const a = areas[home[i]];
      if (age[i] >= life[i] || x[i] < a.x - 1 || x[i] > a.x + a.w + 1 || y[i] < a.y - 1 || y[i] > a.y + a.h + 1) {
        // No new specks while the ring clears them.
        if (ring) {
          gone[i] = BLOWN;
          continue;
        }
        this.seed(i, false);
      }
      alive++;
    }
    this.draw();
    if (ring && ring.t >= 1 && !alive) {
      this.ring = null;
      this.ctx.clearRect(0, 0, this.w, this.h);
      ring.done();
      this.sync();
    } else if (!this.ring && !this.fade && this.still) this.sync();
  }

  draw() {
    const { ctx, n, x, y, age, life, step, size, gone, w, h } = this;
    if (!w || !n) return;
    ctx.clearRect(0, 0, w, h);
    if (this.alpha <= 0.01) return;
    const counts = [0, 0, 0];
    const lane = n;
    for (let i = 0; i < n; i++) {
      if (gone[i] >= BLOWN) continue;
      // Each speck rises and falls once over its life (a half-sine); still ones stay lit.
      let a = this.still ? 1 : Math.sin((Math.PI * age[i]) / life[i]);
      if (gone[i] >= 0) a *= 1 - gone[i] / BLOWN;
      if (a <= 0.08) continue;
      // Lower in life, a step down: three batches of fills per frame, never one per speck.
      const s = a > 0.66 ? step[i] : a > 0.33 ? Math.max(0, step[i] - 1) : 0;
      order[s * lane + counts[s]++] = i;
    }
    ctx.fillStyle = this.color;
    for (let s = 0; s < STEPS.length; s++) {
      if (!counts[s]) continue;
      ctx.globalAlpha = STEPS[s] * this.alpha;
      ctx.beginPath();
      for (let k = 0; k < counts[s]; k++) {
        const i = order[s * lane + k];
        const r = size[i] / 2;
        ctx.moveTo(x[i] + r, y[i]);
        ctx.arc(x[i], y[i], r, 0, TAU);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /**
   * Clears the specks in a ring from (x, y) (CSS px from the canvas's corner; the middle if not
   * given), calling `onRing(radius)` as it grows. Resolves once the last speck has gone.
   */
  reveal(at, onRing) {
    this.fade = null;
    this.alpha = 1;
    if (!this.w) {
      onRing?.(1e4);
      return Promise.resolve();
    }
    const px = at?.x ?? this.w / 2;
    const py = at?.y ?? this.h / 2;
    const far = Math.max(Math.hypot(px, py), Math.hypot(this.w - px, py), Math.hypot(px, this.h - py), Math.hypot(this.w - px, this.h - py)) * 1.04;
    if (this.still) {
      onRing?.(far + 40);
      return this.fadeTo(0, 250);
    }
    const dur = this.o.ringMs ?? Math.min(550, Math.max(280, far * 1.2));
    // Whatever happens, it's settled a little after the ring would have finished.
    return new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        resolve();
      };
      this.ring = { x: px, y: py, max: far, t: 0, dur, onRing, done };
      this.visible = true;
      this.sync();
      setTimeout(done, dur + BLOWN * 1000 + 400);
    });
  }

  /** The specks come back (scattered afresh), fading in. */
  cover(ms = 400) {
    if (this.ring) {
      const ring = this.ring;
      this.ring = null;
      ring.done();
    }
    for (let i = 0; i < this.n; i++) this.seed(i, true);
    this.alpha = 0;
    return this.fadeTo(1, ms);
  }

  fadeTo(to, ms) {
    return new Promise((resolve) => {
      if (this.fade) this.fade.done();
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        resolve();
      };
      this.fade = { from: this.alpha, to, t: 0, dur: ms, done };
      this.sync();
      setTimeout(() => {
        if (this.fade?.done === done) {
          this.alpha = to;
          this.fade = null;
          this.draw();
        }
        done();
      }, ms + 300);
    });
  }

  recolor() {
    if (typeof this.o.color === "function") this.color = this.o.color();
    this.draw();
  }

  destroy() {
    this.dead = true;
    moving.delete(this);
    this.resizer?.disconnect();
    seen?.unobserve(this.canvas);
    byCanvas.delete(this.canvas);
    this.ring?.done();
    this.fade?.done();
    wake();
  }
}

/**
 * Dust on a canvas (sized by CSS). Options: `areas(canvas)` → [{ x, y, w, h }] to cover, in CSS px
 * from the canvas's corner (the whole canvas if absent); `color` (or a function giving one);
 * `density` (specks per px²); `max`; `size` [min, max] px; `speed` [min, max] px/s; `alpha`;
 * `watch` (more elements whose resizing re-measures); `ringMs`.
 */
export function createDust(canvas, options) {
  return new Field(canvas, options);
}

/**
 * The line boxes of `words` (one per line, as wide as the words on it), relative to `canvas`, for
 * dust that keeps the shape of the words. Measured unscaled, so a pop-in animation doesn't skew it.
 */
export function lineAreas(words, canvas) {
  if (!words || !canvas) return null;
  const range = document.createRange();
  range.selectNodeContents(words);
  const box = canvas.getBoundingClientRect();
  const scale = box.width / (canvas.clientWidth || box.width) || 1;
  const lines = [];
  for (const rect of range.getClientRects()) {
    if (rect.width < 1 || rect.height < 1) continue;
    const top = (rect.top - box.top) / scale;
    const left = (rect.left - box.left) / scale;
    const w = rect.width / scale;
    const h = rect.height / scale;
    const line = lines.find((l) => Math.abs(l.top + l.h / 2 - (top + h / 2)) < Math.min(l.h, h) * 0.5);
    if (line) {
      const right = Math.max(line.left + line.w, left + w);
      line.left = Math.min(line.left, left);
      line.w = right - line.left;
      line.top = Math.min(line.top, top);
      line.h = Math.max(line.h, h);
    } else lines.push({ top, left, w, h });
  }
  return lines.map((l) => ({ x: l.left - 2, y: l.top, w: l.w + 4, h: l.h }));
}
