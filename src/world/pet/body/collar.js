// The pet's collar: the band round its neck, the ring the tag hangs from, the tag with its name on it, and a little something beside
// it. dog/draw.js and cat/draw.js say where it goes (`at`), this is what it looks like (lib/petWear.js says what there is). Both
// kinds wear the same ones, and on the rail they hang from a peg (`look.hung`), drawn by the same hand.
// Leather has grain, a burnished edge, a seam and a buckle; cloth has folds and a hem and no shine; metal has one hard light.
import { RAD } from "./bones.js";
import { LONG_TAGS, collarOf } from "../../../lib/petWear.js";

const INK = "#46152a";
const LINE = 2.3;
const TURN = Math.PI * 2;

// ---------- the line it lies along ----------
/** Round a neck: half of it `w` wide. */
const onNeck = (w) => [[-w, -2.6], [-w * 0.55, 5], [w * 0.55, 5], [w, -2.6]];
/** Over a peg at 0 0: a long loop, its lowest place at 0 28. */
const ON_PEG = [[-2.6, -1.4], [-25, 37.8], [25, 37.8], [2.6, -1.4]];
/** A point of the band and which way it runs there, `t` from 0 (its left end) to 1. */
function along([a, b, c, d], t) {
  const u = 1 - t;
  const at = (i) => a[i] * u ** 3 + 3 * b[i] * u * u * t + 3 * c[i] * u * t * t + d[i] * t ** 3;
  const go = (i) => 3 * u * u * (b[i] - a[i]) + 6 * u * t * (c[i] - b[i]) + 3 * t * t * (d[i] - c[i]);
  return [at(0), at(1), Math.atan2(go(1), go(0))];
}
/** The band as a path, `off` units to its lower side. */
function band({ ctx, line, hung }, off = 0) {
  const [a, b, c, d] = line;
  ctx.beginPath();
  if (!hung) {
    ctx.moveTo(a[0], a[1] + off);
    ctx.bezierCurveTo(b[0], b[1] + off, c[0], c[1] + off, d[0], d[1] + off);
    return;
  }
  for (let i = 0; i <= 26; i++) {
    const [x, y, turn] = along(line, i / 26);
    ctx[i ? "lineTo" : "moveTo"](x - Math.sin(turn) * off, y + Math.cos(turn) * off);
  }
}
const heart = (ctx, x, y, r) => {
  ctx.beginPath();
  ctx.moveTo(x, y + r);
  ctx.bezierCurveTo(x - r * 2.1, y - r * 0.35, x - r * 0.85, y - r * 1.55, x, y - r * 0.45);
  ctx.bezierCurveTo(x + r * 0.85, y - r * 1.55, x + r * 2.1, y - r * 0.35, x, y + r);
  ctx.closePath();
};
const round = (ctx, x, y, r, ry = r) => (ctx.beginPath(), ctx.ellipse(x, y, r, ry, 0, 0, TURN));
const line = (ctx, ...at) => {
  ctx.beginPath();
  for (let i = 0; i < at.length; i += 2) ctx[i ? "lineTo" : "moveTo"](at[i], at[i + 1]);
};
/** Something at each of these places of the band, the way it runs there. */
function each({ ctx, line: l }, places, draw) {
  for (const [i, t] of places.entries()) {
    const [x, y, turn] = along(l, t);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    draw(i, t);
    ctx.restore();
  }
}
/** The same way along the long loop, whatever the curve's own pace: place `s` (0 to 1) of its length. */
let even = null;
function evenly(s) {
  if (!even) {
    even = [0];
    for (let i = 1; i <= 60; i++) {
      const [a, b] = [along(ON_PEG, (i - 1) / 60), along(ON_PEG, i / 60)];
      even.push(even[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
    }
  }
  const want = s * even[60], i = Math.max(1, even.findIndex((one) => one >= want));
  return (i - 1 + (want - even[i - 1]) / (even[i] - even[i - 1] || 1)) / 60;
}
/** `n` places along it (on the long loop over a peg more of them, so that a pattern is as close as on the neck). */
const spread = (p, n, from = 0.07, to = 0.93) => {
  const many = p.hung ? Math.round(n * 1.9) : n;
  return Array.from({ length: many }, (_, i) => from + ((to - from) * i) / (many - 1)).map((t) => (p.hung ? evenly(t) : t));
};
const seam = (p, off, color, [on, rest], width) => {
  p.ctx.save();
  p.ctx.setLineDash([on, rest]);
  band(p, off), p.ink(width, color);
  p.ctx.restore();
};

// ---------- what it's made of ----------
/** `p`: { ctx, line, w, c: the colours, ink(width, colour), fill(colour), k, hung, close: seen from near } */
function outline(p, thick) {
  band(p), p.ink(thick + 3.2, INK);
}
function leather(p, thick) {
  outline(p, thick);
  band(p), p.ink(thick, p.c.deep); // (its burnished edge)
  band(p, -thick * 0.06), p.ink(thick * 0.78, p.c.band);
  p.ctx.globalAlpha = 0.5;
  band(p, -thick * 0.25), p.ink(thick * 0.2, p.c.light);
  p.ctx.globalAlpha = 1;
  if (!p.close) return;
  // Its grain.
  each(p, spread(p, 19, 0.03, 0.97), (i) => {
    const y = ((i * 37) % 11) / 11 - 0.5;
    p.ctx.globalAlpha = 0.45;
    line(p.ctx, -0.7, y * thick * 0.5, 0.3, y * thick * 0.5 + 0.25), p.ink(0.3, p.c.deep);
    line(p.ctx, 0.5, -y * thick * 0.42, 1.1, -y * thick * 0.42 - 0.2), p.ink(0.26, p.c.light);
    p.ctx.globalAlpha = 1;
  });
}
const stitched = (p, thick) => {
  for (const s of [-1, 1]) seam(p, s * thick * 0.27, p.c.two, [0.95, 0.85], p.close ? 0.42 : 0.5);
};
function cloth(p, thick, color = p.c.band) {
  outline(p, thick);
  band(p), p.ink(thick, color);
}
/** Where two bits of leather meet: a frame, a pin in the next hole, and the loop that holds its end. */
function buckle(p, thick) {
  const { ctx, m } = p, h = thick * 0.5 + 1.25;
  if (!p.hung && p.c.charm !== "none") return; // (what hangs there hangs in front of it)
  each(p, [p.hung ? 0.79 : 0.13], () => {
    for (const x of [5, 7.2]) round(ctx, x, 0, 0.42), p.fill(INK);
    ctx.beginPath(), ctx.roundRect(2.7, -thick * 0.5 - 0.5, 1.5, thick + 1, 0.5), p.ink(1.5, INK), p.fill(p.c.band);
    line(ctx, 3.1, -thick * 0.4, 3.1, thick * 0.2), p.ink(0.4, p.c.light);
    ctx.beginPath(), ctx.roundRect(-2.1, -h, 4.2, h * 2, 1.2), p.ink(p.close ? 2.7 : 2.3, INK), p.ink(1.25, m.deep);
    ctx.beginPath(), ctx.roundRect(-2.1, -h - 0.15, 4.2, h * 2, 1.2), p.ink(0.85, m.face);
    line(ctx, -1.4, -h - 0.2, 0.7, -h - 0.2), p.ink(0.5, m.light);
    line(ctx, -2, 0, 2.5, 0), p.ink(p.close ? 1.9 : 1.5, INK), p.ink(0.95, m.face);
  });
}

const BANDS = {
  plain(p) {
    leather(p, 4.4), stitched(p, 4.4), buckle(p, 4.4);
  },
  hearts(p) {
    // Hearts pressed into the leather.
    leather(p, 4.8);
    each(p, spread(p, 6, 0.1, 0.93), (i, t) => {
      if (!p.hung && t < 0.2) return;
      heart(p.ctx, 0, 0.2, 1.3), p.fill(p.c.deep);
      heart(p.ctx, 0, -0.1, 1.15), p.fill(p.c.two);
    });
    buckle(p, 4.8);
  },
  studs(p) {
    leather(p, 4.8);
    each(p, spread(p, 6, 0.24, 0.93), (i, t) => {
      if (p.hung && Math.abs(t - 0.79) < 0.06) return;
      round(p.ctx, 0.1, 0.25, 1.5), p.fill(p.c.deep);
      round(p.ctx, 0, 0, 1.35), p.fill(p.m.deep);
      round(p.ctx, -0.1, -0.2, 1.05), p.fill(p.m.face);
      round(p.ctx, -0.35, -0.5, 0.42), p.fill("#ffffff");
    });
    buckle(p, 4.8);
  },
  braid(p) {
    const places = spread(p, 11, 0.02, 0.98), { ctx, c } = p;
    each(p, places, () => (ctx.beginPath(), ctx.ellipse(0, 0, 3.1, 1.9, 0.62, 0, TURN), p.ink(2.9, INK)));
    each(p, places, (i) => {
      ctx.beginPath(), ctx.ellipse(0, 0, 3.1, 1.85, 0.62, 0, TURN), p.fill(i % 2 ? c.two : c.band);
      p.ink(0.55, i % 2 ? c.band : c.deep);
      for (const y of p.close ? [-0.9, 0, 0.9] : [0.6]) line(ctx, -1.6, y - 0.7, 1.5, y + 1), p.ink(0.3, i % 2 ? c.band : c.deep);
      line(ctx, -1.5, -1.5, 0.7, -0.4), p.ink(0.6, i % 2 ? "#ffffff" : c.light);
    });
  },
  gingham(p) {
    const { ctx, c } = p;
    cloth(p, 5.4, c.two);
    each(p, spread(p, 11, 0.03, 0.97), (i) => {
      if (i % 2) return;
      (ctx.globalAlpha = 0.62), (ctx.fillStyle = c.band), ctx.fillRect(-1.25, -2.7, 2.5, 5.4), (ctx.globalAlpha = 1);
    });
    each(p, spread(p, 33, 0.02, 0.98), () => {
      (ctx.globalAlpha = 0.5), (ctx.fillStyle = c.band);
      ctx.fillRect(-0.55, -1.75, 1.1, 1.2), ctx.fillRect(-0.55, 0.75, 1.1, 1.2);
      ctx.globalAlpha = 1;
    });
    for (const s of [-1, 1]) seam(p, s * 2.35, c.band, [0.7, 0.7], 0.42);
    folds(p, 5.4);
  },
  pearls(p) {
    const { ctx, c } = p, places = spread(p, 10, 0.03, 0.97);
    const size = (i) => (i % 3 === 1 ? 1.55 : 2.15);
    each(p, places, (i) => (round(ctx, 0, 0, size(i)), p.ink(2.7, INK)));
    each(p, places, (i) => {
      const small = i % 3 === 1;
      round(ctx, 0, 0, size(i)), p.fill(small ? c.band : "#fffaf4");
      round(ctx, 0.25, 0.75, size(i) * 0.62, size(i) * 0.5), p.fill(small ? c.deep : "#ecdfe4");
      round(ctx, 0, 0.15, size(i) * 0.72, size(i) * 0.62), p.fill(small ? c.band : "#fffaf4");
      if (!small) (ctx.globalAlpha = 0.6), ctx.beginPath(), ctx.arc(0, 0, 1.45, 0.5, 1.9), p.ink(0.5, c.light), (ctx.globalAlpha = 1);
      round(ctx, -0.55, -0.7, 0.55), p.fill("#ffffff");
    });
  },
  daisies(p) {
    const { ctx, c } = p;
    band(p), p.ink(3.9, INK), band(p), p.ink(1.5, c.band), band(p, -0.3), p.ink(0.5, c.light); // (a stalk)
    const flower = (r, draw) => {
      for (let i = 0; i < 7; i++) ctx.beginPath(), ctx.ellipse(Math.cos((i * TURN) / 7) * r, Math.sin((i * TURN) / 7) * r, r * 0.74, r * 0.44, (i * TURN) / 7, 0, TURN), draw();
    };
    const heads = spread(p, 5, 0.08, 0.92), between = heads.slice(1).map((t, i) => (t + heads[i]) / 2);
    each(p, between, (i) => {
      const s = i % 2 ? -1 : 1;
      ctx.beginPath(), ctx.moveTo(-1.7, 0), ctx.quadraticCurveTo(-0.4, s * 2.6, 2, s * 2.3), ctx.quadraticCurveTo(1.5, s * 0.2, -1.7, 0), ctx.closePath();
      p.ink(1.9, INK), p.fill(c.light), line(ctx, -1, s * 0.5, 1.3, s * 1.8), p.ink(0.4, c.deep);
    });
    each(p, heads, () => flower(1.7, () => p.ink(2, INK)));
    each(p, heads, () => {
      flower(1.7, () => (p.fill("#fffdf8"), p.ink(0.3, "#e4d3d6")));
      round(ctx, 0, 0, 1.1), p.fill("#f7b93c"), p.ink(0.45, "#c9801c");
      round(ctx, -0.35, -0.4, 0.35), p.fill("#ffe59a");
    });
  },
  bow(p) {
    cloth(p, 4);
    band(p, 1), p.ink(0.9, p.c.deep);
    p.ctx.globalAlpha = 0.9;
    band(p, -0.9), p.ink(0.8, p.c.light);
    p.ctx.globalAlpha = 1;
  },
  scarf(p) {
    if (p.hung) return hungScarf(p);
    // A square of cotton folded once and tied behind: its corner lies over the chest, in folds that come from the knot.
    const { ctx, w, c, k } = p, tip = w * 0.22 * k;
    const all = () => {
      ctx.beginPath();
      ctx.moveTo(-w * 0.94, -2.2);
      ctx.bezierCurveTo(-w * 1.02, 5, tip - 8.5, 12, tip - 1.4, 17);
      ctx.quadraticCurveTo(tip, 17.9, tip + 1.4, 17);
      ctx.bezierCurveTo(tip + 8.5, 12, w * 1.06, 5, w * 0.94, -2.2);
      ctx.bezierCurveTo(w * 0.5, 4, -w * 0.5, 4, -w * 0.94, -2.2);
      ctx.closePath();
    };
    all(), p.ink(LINE * 1.5, INK), p.fill(c.band);
    ctx.save(), ctx.clip();
    // (The folds: where it turns away from the light.)
    ctx.globalAlpha = 0.55;
    for (const [x, by, to] of [[-0.66, -5.2, 8], [0.16, -0.6, 14], [0.72, 4.6, 8.4]]) {
      ctx.beginPath(), ctx.moveTo(w * x - 1.1, 1), ctx.quadraticCurveTo(w * x - by * 0.3, to * 0.6, tip + by, to + 1.4), ctx.quadraticCurveTo(w * x + 1 - by * 0.2, to * 0.5, w * x + 1.1, 1), ctx.closePath(), p.fill(c.deep);
    }
    ctx.globalAlpha = 1;
    for (const [x, y] of [[-0.8, 3.4], [-0.52, 7], [-0.3, 4.6], [-0.06, 8.6], [0.34, 4.6], [0.6, 7.4], [0.84, 3.2], [-0.2, 12], [0.26, 11.6], [0.02, 15]]) paisley(p, x * w + (y > 5 ? tip * 0.75 : 0), y, x);
    all(), p.ink(3, c.deep), all(), p.ink(1.2, c.band); // (its hem)
    ctx.save(), ctx.setLineDash([0.9, 0.8]), all(), p.ink(0.45, c.two), ctx.restore();
    ctx.restore();
    // Rolled at the neck.
    band(p), p.ink(6.400, INK), band(p), p.ink(3.4, c.band), band(p, 0.9), p.ink(1, c.deep);
    each(p, spread(p, 8, 0.06, 0.94), () => (line(ctx, -0.9, -1.2, 0.8, 1.2), p.ink(0.5, c.light)));
  },
  knit(p) {
    const { ctx, w, c, k } = p, stitches = (places) => each(p, places, () => {
      for (const y of [-1.9, 0, 1.9]) line(ctx, -0.95, y - 0.85, 0, y + 0.35, 0.95, y - 0.85), p.ink(0.7, y < 0 ? c.light : c.deep);
    });
    // Its loose end, with a fringe.
    const [ex, ey] = p.hung ? along(p.line, 0.34) : [-w * 0.4 * k, 2.5];
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(p.hung ? 0 : 0.16 * k);
    const end = () => (ctx.beginPath(), ctx.roundRect(-3.2, 0, 6.4, 10.4, 1.2));
    for (const i of [-2.3, 0, 2.3]) line(ctx, i, 10, i * 1.12, 13.2), p.ink(3.3, INK);
    end(), p.ink(LINE * 1.45, INK);
    for (const i of [-2.3, -0.8, 0.8, 2.3]) line(ctx, i, 10, i * 1.12, 13), p.ink(1.1, Math.abs(i) > 1 ? c.band : c.light);
    end(), p.fill(c.band);
    for (const y of [5.8, 8]) (ctx.fillStyle = c.two), ctx.fillRect(-3.2, y, 6.4, 1.2);
    for (const y of [1.9, 3.5, 5.1]) for (const x of [-2, 0, 2]) line(ctx, x - 0.8, y - 0.6, x, y + 0.4, x + 0.8, y - 0.6), p.ink(0.5, c.deep);
    ctx.restore();
    cloth(p, 6.8);
    stitches(spread(p, 15, 0.02, 0.98));
  },
};
/** Small soft creases across a cloth. */
function folds(p, thick) {
  p.ctx.globalAlpha = 0.34;
  each(p, spread(p, 4, 0.16, 0.86), (i) => (p.ctx.beginPath(), p.ctx.moveTo(-0.5, -thick / 2), p.ctx.quadraticCurveTo(i % 2 ? 1.3 : -1.300, 0, 0.5, thick / 2), p.ink(0.9, p.c.deep)));
  p.ctx.globalAlpha = 1;
}
/** A drop with a dot in it, and here and there only a dot. */
function paisley(p, x, y, turn) {
  const { ctx, c } = p;
  ctx.save(), ctx.translate(x, y), ctx.rotate(turn * 1.4 + 0.5);
  ctx.beginPath(), ctx.moveTo(0.3, -1.6), ctx.bezierCurveTo(2, -0.5, 1.4, 1.5, 0, 1.4), ctx.bezierCurveTo(-1.6, 1.300, -1.300, -0.6, 0.3, -1.6), ctx.closePath(), p.fill(c.two);
  round(ctx, 0.05, 0.35, 0.45), p.fill(c.band);
  ctx.restore();
}
/** Over the peg, both its ends down. */
function hungScarf(p) {
  const { ctx, c } = p;
  const all = () => {
    ctx.beginPath();
    ctx.moveTo(-3.6, -1.5), ctx.bezierCurveTo(-5, 7, -13, 15, -14.600, 25), ctx.quadraticCurveTo(-7, 27, -1.6, 34.6), ctx.quadraticCurveTo(0, 36, 1.6, 34.6), ctx.quadraticCurveTo(7, 27, 14.600, 25);
    ctx.bezierCurveTo(13, 15, 5, 7, 3.6, -1.5), ctx.quadraticCurveTo(0, -4.600, -3.6, -1.5), ctx.closePath();
  };
  all(), p.ink(LINE * 1.5, INK), p.fill(c.band);
  ctx.save(), ctx.clip();
  ctx.globalAlpha = 0.55;
  for (const [x, at, wide] of [[-9.5, 27, 2.300], [-3.400, 33, 1.900], [3.800, 32, 2.100], [10, 26, 2]]) ctx.beginPath(), ctx.moveTo(x * 0.14, 0), ctx.quadraticCurveTo(x * 0.5 - 1, 14, x - wide / 2, at), ctx.lineTo(x + wide / 2, at), ctx.quadraticCurveTo(x * 0.6 + 1, 14, x * 0.14, 0), ctx.closePath(), p.fill(c.deep);
  ctx.globalAlpha = 1;
  for (const [x, y] of [[-1.5, 8], [3.2, 11.5], [-4.6, 14], [0.4, 16.5], [-8.6, 20], [-2.800, 23], [5.4, 19.5], [9.6, 21.5], [1.600, 29], [-11.5, 24.4], [6.600, 25.600]]) paisley(p, x, y, x / 12);
  all(), p.ink(3, c.deep), all(), p.ink(1.2, c.band);
  ctx.save(), ctx.setLineDash([0.9, 0.8]), all(), p.ink(0.45, c.two), ctx.restore();
  ctx.restore();
}
/** The satin bow sits on the band; the tag hangs from its knot, between the two ends of the ribbon. */
function bow({ ctx, c, ink, fill }) {
  const loop = (s) => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(s * 2.4, -5.8, s * 9, -6.2, s * 8.800, -1);
    ctx.bezierCurveTo(s * 9, 3.400, s * 2.6, 3.200, 0, 0);
    ctx.closePath();
  };
  for (const s of [-1, 1]) loop(s), ink(LINE * 1.35, INK);
  for (const s of [-1, 1]) {
    loop(s), fill(c.band);
    ctx.save(), loop(s), ctx.clip();
    // (You see into the loop, and how the satin is gathered at the knot.)
    ctx.beginPath(), ctx.ellipse(s * 6.8, -0.700, 2.5, 1.9, s * -0.2, 0, TURN), fill(c.deep);
    ctx.beginPath(), ctx.moveTo(s * 3, -4.300), ctx.quadraticCurveTo(s * 6, -5.400, s * 8.300, -3.100), ink(1.5, c.light);
    for (const [x, y] of [[5.4, 1.5], [4.600, -2]]) ctx.beginPath(), ctx.moveTo(s * 0.8, y * 0.14), ctx.quadraticCurveTo(s * 3, y * 0.5, s * x, y), ink(0.7, c.deep);
    ctx.restore();
  }
  ctx.beginPath(), ctx.roundRect(-2, -2.3, 4, 4.2, 1.7), ink(LINE * 1.2, INK), fill(c.band);
  ctx.beginPath(), ctx.moveTo(0.9, -1.7), ctx.quadraticCurveTo(1.400, 0, 0.8, 1.4), ink(0.6, c.deep);
  ctx.beginPath(), ctx.moveTo(-0.9, -1.2), ctx.lineTo(0.2, -1.4), ink(0.8, c.light);
}
function bowEnds({ ctx, c, ink, fill }) {
  const tail = (s) => {
    ctx.beginPath();
    ctx.moveTo(s * 0.4, 0);
    ctx.quadraticCurveTo(s * 7, 1.6, s * 10.6, 6.6);
    ctx.lineTo(s * 9, 6.9);
    ctx.lineTo(s * 8.2, 8.7);
    ctx.quadraticCurveTo(s * 5, 4.6, s * 0.2, 1.6);
    ctx.closePath();
  };
  for (const s of [-1, 1]) {
    tail(s), ink(LINE * 1.35, INK), tail(s), fill(c.deep);
    ctx.beginPath(), ctx.moveTo(s * 2, 0.9), ctx.quadraticCurveTo(s * 6.400, 2.2, s * 9.300, 6.1), ink(0.9, c.band);
  }
}

// ---------- metal ----------
/** The D sewn into the band: a tab of leather (or of the cloth) holds it. */
function dee(p) {
  const { ctx, c, m, ink, fill } = p;
  ctx.beginPath(), ctx.moveTo(-2.5, 0), ctx.bezierCurveTo(-2.7, 3.600, 2.7, 3.600, 2.5, 0), ink(3, INK), ink(1.300, m.deep);
  ctx.beginPath(), ctx.moveTo(-2.5, -0.100), ctx.bezierCurveTo(-2.7, 3.400, 2.7, 3.400, 2.5, -0.100), ink(0.8, m.face);
  ctx.beginPath(), ctx.moveTo(-1.800, 1.800), ctx.quadraticCurveTo(-1, 2.500, 0, 2.500), ink(0.5, m.light);
  ctx.beginPath(), ctx.roundRect(-2.300, -2.300, 4.600, 3, 0.9), ink(1.700, INK), fill(c.band);
  line(ctx, -1.500, -0.200, 1.500, -0.200), ink(0.4, c.two);
}
/** The small ring that holds something in a hole at 0 `at`: behind it all round, in front only where it comes through. */
const ring = {
  behind({ ctx, m, ink }, at, r) {
    round(ctx, 0, at - r, r), ink(2.300, INK), ink(1, m.deep);
  },
  front({ ctx, m, ink }, at, r) {
    round(ctx, 0, at, 0.72), (ctx.fillStyle = INK), ctx.fill();
    ctx.beginPath(), ctx.arc(0, at - r, r, 0.25, 1.75), ink(2, INK);
    ctx.beginPath(), ctx.arc(0, at - r, r, -0.9, 1.75), ink(0.95, m.light);
  },
};

// ---------- tags ----------
const blob = (ctx, list) => {
  ctx.beginPath();
  for (const [x, y, rx, ry = rx] of list) ctx.moveTo(x + rx, y), ctx.ellipse(x, y, rx, ry, 0, 0, TURN);
};
/** Each draws its outline as a path; `h`: half its width. The middle of the words is at `y`; `ear`: where its hole is. */
const TAGS = {
  plate: { y: 6.6, ear: 2.300, path: (ctx, h) => (ctx.beginPath(), ctx.roundRect(-h, 2.5, h * 2, 8.2, 4.1)) },
  bone: {
    y: 6.7, ear: 2.800,
    path(ctx, h) {
      const e = h - 2.2;
      ctx.beginPath();
      ctx.moveTo(-e, 3.2), ctx.lineTo(e, 3.2);
      ctx.bezierCurveTo(e - 0.4, 0.8, e + 4, 0.4, e + 3.9, 3.8), ctx.quadraticCurveTo(e + 5.1, 6.7, e + 3.9, 9.6);
      ctx.bezierCurveTo(e + 4, 13, e - 0.4, 12.6, e, 10.2), ctx.lineTo(-e, 10.2);
      ctx.bezierCurveTo(-e + 0.4, 12.6, -e - 4, 13, -e - 3.9, 9.6), ctx.quadraticCurveTo(-e - 5.1, 6.7, -e - 3.9, 3.8);
      ctx.bezierCurveTo(-e - 4, 0.4, -e + 0.4, 0.8, -e, 3.2), ctx.closePath();
    },
  },
  fish: {
    y: 6.9, left: 0.9, ear: 2.600,
    path(ctx, h) {
      ctx.beginPath();
      ctx.moveTo(-h - 1.4, 6.9);
      ctx.bezierCurveTo(-h + 2, 1.6, h - 5, 1.2, h - 1.2, 5.7);
      ctx.quadraticCurveTo(h + 1.8, 2.6, h + 3.6, 2.9), ctx.quadraticCurveTo(h + 2.3, 6.9, h + 3.6, 10.9);
      ctx.quadraticCurveTo(h + 1.8, 11.2, h - 1.2, 8.1), ctx.bezierCurveTo(h - 5, 12.6, -h + 2, 12.2, -h - 1.4, 6.9), ctx.closePath();
    },
    after(p, h) {
      round(p.ctx, -h + 1.2, 5.9, 0.6), p.fill(p.m.text);
      for (const y of [5.200, 6.900, 8.600]) line(p.ctx, h + 1.200, 6.9 + (y - 6.9) * 0.9, h + 2.500, 6.9 + (y - 6.9) * 1.700), p.ink(0.4, p.m.deep);
    },
  },
  cloud: {
    y: 7.4, ear: 2.100,
    path(ctx, h) {
      ctx.beginPath();
      ctx.moveTo(-h + 0.6, 11.2), ctx.bezierCurveTo(-h - 2.8, 11.2, -h - 2.4, 5.6, -h + 1, 5.9);
      ctx.bezierCurveTo(-h + 1.4, 2.6, -h * 0.1 - 2.4, 1.6, -h * 0.1 - 0.4, 3.6), ctx.bezierCurveTo(h * 0.2 + 1, 0.8, h - 0.8, 2.2, h - 1, 5.5);
      ctx.bezierCurveTo(h + 2.8, 5.3, h + 2.6, 11.2, h - 0.6, 11.2), ctx.closePath();
    },
  },
  heart: { y: 7.4, ear: 3.700, path: (ctx) => heart(ctx, 0, 7.6, 5.7) },
  star: {
    y: 8.5, ear: 2.300,
    path(ctx) {
      ctx.beginPath();
      const p = Array.from({ length: 10 }, (_, i) => [Math.sin((i * TURN) / 10) * (i % 2 ? 4.2 : 7.4), 8.4 - Math.cos((i * TURN) / 10) * (i % 2 ? 4.2 : 7.4)]);
      const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      ctx.moveTo(...mid(p[9], p[0]));
      p.forEach((one, i) => ctx.quadraticCurveTo(...one, ...mid(one, p[(i + 1) % 10])));
      ctx.closePath();
    },
  },
  paw: { y: 9.6, small: 0.86, ear: 2.300, path: (ctx) => blob(ctx, [[0, 9.6, 4.7, 4], [-4.7, 5.9, 1.75, 2.2], [-1.75, 3.7, 1.75, 2.3], [1.75, 3.7, 1.75, 2.3], [4.7, 5.9, 1.75, 2.2]]) },
  flower: {
    y: 7.9, small: 0.86, ear: 2.400,
    path: (ctx) => blob(ctx, [...Array.from({ length: 5 }, (_, i) => [Math.sin((i * TURN) / 5) * 3.9, 7.9 - Math.cos((i * TURN) / 5) * 3.9, 2.9]), [0, 7.9, 3.6]]),
  },
};

function tagOf(p, look, swing) {
  const { ctx, m, ink, fill, c } = p, tag = TAGS[c.tag] ?? TAGS.plate, long = LONG_TAGS.includes(c.tag) || !TAGS[c.tag];
  const words = long ? look.tag : [...(look.tag ?? "")][0] ?? "";
  const wide = long ? Math.max(10, Math.min(22, 5.4 + words.length * 2.9)) : 11, h = wide / 2, hole = 2.900, r = 1.700;
  // (It turns a little on its ring as it swings, and the light runs over it; hanging still, the light lies still.)
  const turned = Math.max(-1, Math.min(1, swing / 42)), down = hole - tag.ear + 0.300;
  ring.behind(p, hole, r);
  ctx.save();
  ctx.scale(1 - Math.abs(turned) * 0.16, 1);
  ctx.translate(0, down);
  const ear = () => round(ctx, 0, tag.ear, 1.900);
  const whole = () => tag.path(ctx, h);
  ear(), ink(LINE * 1.5, INK), whole(), ink(LINE * 1.5, INK);
  ear(), fill(m.face), whole(), fill(m.deep);
  ctx.save();
  whole(), ctx.clip();
  ctx.translate(-0.1, -0.95);
  whole(), fill(m.face);
  if (look.tagShine !== false) {
    const at = -h * 0.3 + turned * (h + 5);
    ctx.globalAlpha = 0.8;
    ctx.beginPath(), ctx.moveTo(at - 1.100, 0), ctx.lineTo(at + 1.100, 0), ctx.lineTo(at - 3.900, 14), ctx.lineTo(at - 6.100, 14), ctx.closePath(), fill(m.light);
    ctx.beginPath(), ctx.moveTo(at + 2.200, 0), ctx.lineTo(at + 2.900, 0), ctx.lineTo(at - 2.100, 14), ctx.lineTo(at - 2.800, 14), ctx.closePath(), fill(m.light);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  // Its rim is raised.
  ctx.save();
  whole(), ctx.clip();
  ctx.globalAlpha = 0.55, whole(), ink(1.700, m.deep), ctx.globalAlpha = 1;
  ctx.restore();
  tag.after?.(p, h);
  if (words) {
    const size = long ? Math.min(6.3, (wide - 3.6) / Math.max(1, words.length * 0.55)) : 7.6 * (tag.small ?? 1);
    ctx.font = `800 ${size.toFixed(2)}px ${look.font ?? "ui-rounded, system-ui, sans-serif"}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    // (Engraved: the light catches its lower edge.)
    ctx.fillStyle = m.light, ctx.fillText(words, tag.left ?? 0, tag.y + size * 0.34 + 0.150);
    ctx.fillStyle = m.text, ctx.fillText(words, tag.left ?? 0, tag.y + size * 0.34 - 0.2);
  }
  ctx.restore();
  ring.front(p, hole, r);
}

// ---------- the little something beside it ----------
const CHARMS = {
  bell({ ctx, m, ink, fill }) {
    round(ctx, 0, 4.9, 3.200), ink(LINE * 1.35, INK), fill(m.face);
    ctx.beginPath(), ctx.arc(0, 4.9, 2.600, 0.35, 2.2), ink(0.9, m.deep);
    line(ctx, -3, 4.600, 3, 4.600), ink(0.9, m.deep), line(ctx, -2.800, 4.200, 1, 4.200), ink(0.4, m.light);
    line(ctx, 0, 5.700, 0, 7.800), ink(0.9, INK), round(ctx, 0, 5.700, 0.8), fill(INK);
    round(ctx, -1.2, 3.200, 0.8), fill(m.light);
  },
  heart({ ctx, c, ink, fill }) {
    const red = c.band !== "#e0475b";
    heart(ctx, 0, 4.800, 2.9), ink(LINE * 1.35, INK), fill(red ? "#b32a45" : "#e6c9c6");
    heart(ctx, -0.100, 4.500, 2.600), fill(red ? "#e0475b" : "#fff1ec");
    round(ctx, -1.300, 3.500, 0.7), fill("#ffffff");
  },
  key({ ctx, m, ink }) {
    const it = () => (heart(ctx, 0, 3.600, 1.900), ctx.moveTo(0, 5.500), ctx.lineTo(0, 10.600), ctx.moveTo(0, 10.100), ctx.lineTo(2, 10.100), ctx.moveTo(0, 8.100), ctx.lineTo(1.6, 8.100));
    it(), ink(3.3, INK), it(), ink(1.45, m.deep), ctx.translate(-0.200, -0.200), it(), ink(0.9, m.face);
  },
  moon({ ctx, m, ink, fill }) {
    const it = () => (ctx.beginPath(), ctx.arc(0, 5.100, 3.5, 0.9, 5.1), ctx.quadraticCurveTo(-1.5, 5.5, 2.200, 7.850), ctx.closePath());
    it(), ink(LINE * 1.35, INK), fill(m.deep);
    ctx.save(), it(), ctx.clip(), ctx.translate(-0.500, -0.400), it(), fill(m.face), ctx.restore();
    round(ctx, -2.100, 4.300, 0.6), fill(m.light);
  },
};

/**
 * `at`: { x, y: the middle of the band on the sheet, w: half its width, deg: how it lies, k: which way the pet is turned (1 to -1),
 * swing: how far the tag swings, in degrees, pen: how thick lines are (0.84 when it's small) }.
 * `look`: { collar: petWear.js collarOf, tag: its words, tagShine, font, only: "band", "tag" or "charm" by itself, close: seen from
 * near (its grain too), hung: it hangs from a peg at `x` `y` (Rail.jsx) }. `part`: "band", "tag", or nothing for both.
 */
export function drawCollar(ctx, { x, y, w, deg, k, swing, pen }, look, part) {
  const c = look.collar?.style ? look.collar : { ...collarOf("ruby"), ...look.collar };
  const p = {
    ctx, w, k, c, m: c.metal, hung: Boolean(look.hung), close: Boolean(look.close), line: look.hung ? ON_PEG : onNeck(w),
    ink(width, color) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width * (color === INK ? pen : 1);
      ctx.stroke();
    },
    fill(color) {
      ctx.fillStyle = color;
      ctx.fill();
    },
  };
  const style = BANDS[c.style] ? c.style : "plain", only = look.only; // (`only`: one part of it by itself)
  const has = (one) => !only || only === one;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.translate(x, y);
  ctx.rotate(deg * RAD);
  // The ends of a band are cut straight: behind them the neck goes on.
  if (part !== "tag" && has("band")) (ctx.lineCap = "butt"), BANDS[style](p), (ctx.lineCap = "round");
  if (part === "band") return ctx.restore();
  // What hangs, hangs straight down, whatever its neck does.
  const hang = (at, down, by, draw) => {
    ctx.save();
    ctx.translate(at, down);
    ctx.rotate(-deg * RAD + by * RAD);
    draw();
    ctx.restore();
  };
  const low = p.hung ? along(p.line, 0.5)[1] : 0, front = p.hung ? 0 : w * 0.22 * k;
  const tied = style === "bow" && has("band");
  const from = low + (p.hung && style === "scarf" ? 5.800 : { knit: 4.600, bow: 3.300, scarf: 2, pearls: 2.400, daisies: 2.200, braid: 2.900 }[style] ?? 2.600);
  if (tied) hang(front, low + 2.2, deg * 0.7, () => bowEnds(p));
  if (has("tag")) {
    // (Sewn into the band it stays there; only what hangs from it swings.)
    if (!tied && style !== "scarf" && only !== "tag") hang(front, from - 0.5, deg * 0.7, () => dee(p));
    hang(front, from + (only === "tag" ? 0 : tied || style === "scarf" ? 0 : 1), swing * 0.8, () => (style === "scarf" && ctx.scale(0.86, 0.86), tagOf(p, look, swing)));
  }
  if (tied) hang(front, low + 1.6, deg * 0.7, () => bow(p));
  if (CHARMS[c.charm] && has("charm")) {
    const wide = LONG_TAGS.includes(c.tag), [cx, cy] = p.hung ? along(p.line, wide ? 0.3 : 0.38) : [-w * (wide ? 0.76 : 0.46) * k, wide ? 0.4 : 1.4];
    hang(cx, cy + 0.600, swing * 1.050, () => (round(ctx, 0, 1, 1.300), p.ink(2.300, INK), p.ink(0.9, p.m.face), CHARMS[c.charm](p)));
  }
  ctx.restore();
}
