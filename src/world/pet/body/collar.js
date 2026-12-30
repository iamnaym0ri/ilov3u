// The pet's collar: the band round its neck, the tag with its name on it, and a little something beside the tag. dog/draw.js and
// cat/draw.js say where it goes (`at`), this is what it looks like (lib/petWear.js says what there is). Both kinds wear the same ones.
import { RAD } from "./bones.js";
import { LONG_TAGS, collarOf } from "../../../lib/petWear.js";

const INK = "#46152a";
const LINE = 2.3;
const TURN = Math.PI * 2;

/** A point of the band and which way it runs there, `t` from 0 (its left end) to 1. */
function along(w, t) {
  const u = 1 - t, a = w * 0.55;
  const x = -w * u ** 3 - 3 * a * u * u * t + 3 * a * u * t * t + w * t ** 3;
  const y = -2.6 * (u ** 3 + t ** 3) + 15 * (u * u * t + u * t * t);
  const dx = 3 * u * u * (w - a) + 6 * u * t * 2 * a + 3 * t * t * (w - a);
  const dy = 3 * u * u * 7.6 - 3 * t * t * 7.6;
  return [x, y, Math.atan2(dy, dx)];
}
const heart = (ctx, x, y, r) => {
  ctx.beginPath();
  ctx.moveTo(x, y + r);
  ctx.bezierCurveTo(x - r * 2.1, y - r * 0.35, x - r * 0.85, y - r * 1.55, x, y - r * 0.45);
  ctx.bezierCurveTo(x + r * 0.85, y - r * 1.55, x + r * 2.1, y - r * 0.35, x, y + r);
  ctx.closePath();
};
const round = (ctx, x, y, r, ry = r) => (ctx.beginPath(), ctx.ellipse(x, y, r, ry, 0, 0, TURN));

// ---------- bands ----------
/** `p`: { ctx, w, c: the colours, ink(width, colour), fill(colour), k } */
function strap({ ctx, w, c, ink }, thick, { shade = true } = {}) {
  const band = (down = 0) => {
    ctx.beginPath();
    ctx.moveTo(-w, -2.6 + down);
    ctx.bezierCurveTo(-w * 0.55, 5 + down, w * 0.55, 5 + down, w, -2.6 + down);
  };
  band(), ink(thick + 3.2, INK);
  band(), ink(thick, c.band);
  if (!shade) return;
  band(thick * 0.32), ink(thick * 0.34, c.deep);
  ctx.globalAlpha = 0.8;
  band(-thick * 0.27), ink(0.9, c.light);
  ctx.globalAlpha = 1;
}
/** Something at each of these places of the band, the way it runs there. */
function each({ ctx, w }, places, draw) {
  for (const [i, t] of places.entries()) {
    const [x, y, turn] = along(w, t);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    draw(i, t);
    ctx.restore();
  }
}
const spread = (n, from = 0.07, to = 0.93) => Array.from({ length: n }, (_, i) => from + ((to - from) * i) / (n - 1));

const BANDS = {
  plain(p) {
    strap(p, 4);
    each(p, spread(9), () => (p.ctx.beginPath(), p.ctx.moveTo(-0.9, 0.1), p.ctx.lineTo(0.9, 0.1), p.ink(0.6, p.c.light)));
  },
  hearts(p) {
    strap(p, 4.6);
    each(p, [0.1, 0.27, 0.44, 0.61, 0.78, 0.93], () => (heart(p.ctx, 0, -0.1, 1.15), p.fill(p.c.two)));
  },
  studs(p) {
    strap(p, 4.6);
    each(p, [0.09, 0.24, 0.39, 0.54, 0.69, 0.84], () => {
      round(p.ctx, 0, 0, 1.35), p.fill(p.c.metal.deep);
      round(p.ctx, -0.1, -0.2, 1.05), p.fill(p.c.metal.face);
      round(p.ctx, -0.35, -0.5, 0.4), p.fill(p.c.metal.light);
    });
  },
  braid(p) {
    const n = 11, { ctx, c } = p;
    each(p, spread(n, 0.02, 0.98), () => (ctx.beginPath(), ctx.ellipse(0, 0, 3.1, 1.9, 0.62, 0, TURN), p.ink(2.9, INK)));
    each(p, spread(n, 0.02, 0.98), (i) => {
      ctx.beginPath(), ctx.ellipse(0, 0, 3.1, 1.85, 0.62, 0, TURN), p.fill(i % 2 ? c.two : c.band);
      p.ink(0.55, i % 2 ? c.band : c.deep);
      ctx.beginPath(), ctx.moveTo(-1.5, -1.5), ctx.lineTo(0.7, -0.4), p.ink(0.6, i % 2 ? "#ffffff" : c.light);
    });
  },
  gingham(p) {
    const { ctx, c } = p;
    strap({ ...p, c: { ...c, band: c.two } }, 5.4, { shade: false });
    each(p, spread(11, 0.03, 0.97), (i) => {
      if (i % 2) return;
      ctx.globalAlpha = 0.62, ctx.fillStyle = c.band, ctx.fillRect(-1.25, -2.7, 2.5, 5.4), ctx.globalAlpha = 1;
    });
    each(p, spread(33, 0.02, 0.98), () => {
      ctx.globalAlpha = 0.5, ctx.fillStyle = c.band;
      ctx.fillRect(-0.55, -1.75, 1.1, 1.2), ctx.fillRect(-0.55, 0.75, 1.1, 1.2);
      ctx.globalAlpha = 1;
    });
  },
  pearls(p) {
    const { ctx, c } = p, places = spread(10, 0.03, 0.97);
    const size = (i) => (i % 3 === 1 ? 1.55 : 2.15);
    each(p, places, (i) => (round(ctx, 0, 0, size(i)), p.ink(2.7, INK)));
    each(p, places, (i) => {
      round(ctx, 0, 0, size(i)), p.fill(i % 3 === 1 ? c.band : "#fffaf4");
      round(ctx, 0.25, 0.75, size(i) * 0.62, size(i) * 0.5), p.fill(i % 3 === 1 ? c.deep : "#ecdfe4");
      round(ctx, 0, 0.15, size(i) * 0.72, size(i) * 0.62), p.fill(i % 3 === 1 ? c.band : "#fffaf4");
      round(ctx, -0.55, -0.7, 0.5), p.fill("#ffffff");
    });
  },
  daisies(p) {
    const { ctx, c } = p;
    strap(p, 2.2, { shade: false });
    const flower = (r) => {
      for (let i = 0; i < 6; i++) ctx.beginPath(), ctx.ellipse(Math.cos((i * TURN) / 6) * r, Math.sin((i * TURN) / 6) * r, r * 0.72, r * 0.52, (i * TURN) / 6, 0, TURN), draw();
    };
    let draw;
    each(p, [0.08, 0.29, 0.5, 0.71, 0.92], () => ((draw = () => p.ink(2, INK)), flower(1.55)));
    each(p, [0.185, 0.395, 0.605, 0.815], (i) => (ctx.beginPath(), ctx.ellipse(0, i % 2 ? -1.3 : 1.3, 1.5, 0.75, i % 2 ? -0.5 : 0.5, 0, TURN), p.fill(c.light), p.ink(0.5, c.deep)));
    each(p, [0.08, 0.29, 0.5, 0.71, 0.92], () => {
      (draw = () => p.fill("#fffdf8")), flower(1.55);
      round(ctx, 0, 0, 1.05), p.fill("#f7b93c"), p.ink(0.45, "#c9801c");
    });
  },
  bow(p) {
    strap(p, 3.8);
  },
  scarf(p) {
    // A cloth tied behind, its corner over the chest.
    const { ctx, w, c, k } = p, tip = w * 0.22 * k;
    const cloth = () => {
      ctx.beginPath();
      ctx.moveTo(-w * 0.94, -2.2);
      ctx.bezierCurveTo(-w * 1.02, 5, tip - 8.5, 12, tip - 1.4, 16.4);
      ctx.quadraticCurveTo(tip, 17.2, tip + 1.4, 16.4);
      ctx.bezierCurveTo(tip + 8.5, 12, w * 1.06, 5, w * 0.94, -2.2);
      ctx.bezierCurveTo(w * 0.5, 4, -w * 0.5, 4, -w * 0.94, -2.2);
      ctx.closePath();
    };
    cloth(), p.ink(LINE * 1.5, INK), p.fill(c.band);
    ctx.save(), ctx.clip();
    cloth(), p.ink(2.4, c.deep);
    for (const [x, y] of [[-0.76, 2.9], [-0.6, 6.6], [-0.3, 4.8], [0.3, 4.6], [0.66, 6.8], [0.8, 3], [-0.28, 13.2], [0.26, 13.4], [0, 14.9]]) round(ctx, x * w + (y > 5 ? tip * 0.75 : 0), y, 0.95), p.fill(c.two);
    ctx.restore();
    strap(p, 3.4);
  },
  knit(p) {
    const { ctx, w, c, k } = p, x = -w * 0.4 * k;
    // Its loose end, with a fringe.
    ctx.save();
    ctx.translate(x, 2.5);
    ctx.rotate(0.16 * k);
    const end = () => (ctx.beginPath(), ctx.roundRect(-2.9, 0, 5.8, 9.6, 1));
    for (const i of [-2, 0, 2]) ctx.beginPath(), ctx.moveTo(i, 9), ctx.lineTo(i * 1.1, 12.2), p.ink(3.3, INK);
    end(), p.ink(LINE * 1.45, INK);
    for (const i of [-2, 0, 2]) ctx.beginPath(), ctx.moveTo(i, 9), ctx.lineTo(i * 1.1, 12), p.ink(1.3, c.band);
    end(), p.fill(c.band);
    for (const y of [5.4, 7.5]) (ctx.fillStyle = c.two), ctx.fillRect(-2.9, y, 5.8, 1.1);
    ctx.restore();
    strap(p, 6.2, { shade: false });
    each(p, spread(15, 0.02, 0.98), () => {
      for (const y of [-1.5, 0.9]) ctx.beginPath(), ctx.moveTo(-0.95, y - 0.8), ctx.lineTo(0, y + 0.5), ctx.lineTo(0.95, y - 0.8), p.ink(0.75, y < 0 ? c.light : c.deep);
    });
  },
};
/** The satin bow sits on the band; the tag hangs from its knot, between the two ends of the ribbon. */
function bow({ ctx, c, ink, fill }) {
  const loop = (s) => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(s * 2.4, -5.2, s * 8.4, -5.6, s * 8, -1);
    ctx.bezierCurveTo(s * 8.2, 3, s * 2.6, 3, 0, 0);
    ctx.closePath();
  };
  for (const s of [-1, 1]) loop(s), ink(LINE * 1.35, INK);
  for (const s of [-1, 1]) {
    loop(s), fill(c.band);
    ctx.beginPath(), ctx.moveTo(s * 1.4, 0), ctx.quadraticCurveTo(s * 4, 0.7, s * 6.2, -0.1), ink(1, c.deep);
    ctx.beginPath(), ctx.moveTo(s * 3, -2.9), ctx.quadraticCurveTo(s * 5.1, -4, s * 6.5, -2.5), ink(1, c.light);
  }
  ctx.beginPath(), ctx.roundRect(-1.9, -2.2, 3.8, 3.9, 1.7), ink(LINE * 1.2, INK), fill(c.band);
  ctx.beginPath(), ctx.moveTo(-0.7, -1), ctx.lineTo(0.5, -1.1), ink(0.8, c.light);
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
  for (const s of [-1, 1]) tail(s), ink(LINE * 1.35, INK), tail(s), fill(c.deep);
}

// ---------- tags ----------
const blob = (ctx, list) => {
  ctx.beginPath();
  for (const [x, y, rx, ry = rx] of list) ctx.moveTo(x + rx, y), ctx.ellipse(x, y, rx, ry, 0, 0, TURN);
};
/** Each draws its outline as a path; `h`: half its width. The middle of the words is at `y`, their room is `room` wide. */
const TAGS = {
  plate: { y: 6.6, path: (ctx, h) => (ctx.beginPath(), ctx.roundRect(-h, 2.5, h * 2, 8.2, 4.1)) },
  bone: {
    y: 6.7, more: 3,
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
    y: 6.9, more: 2.6, left: 0.9,
    path(ctx, h) {
      ctx.beginPath();
      ctx.moveTo(-h - 1.4, 6.9);
      ctx.bezierCurveTo(-h + 2, 1.6, h - 5, 1.2, h - 1.2, 5.7);
      ctx.quadraticCurveTo(h + 1.8, 2.6, h + 3.6, 2.9), ctx.quadraticCurveTo(h + 2.3, 6.9, h + 3.6, 10.9);
      ctx.quadraticCurveTo(h + 1.8, 11.2, h - 1.2, 8.1), ctx.bezierCurveTo(h - 5, 12.6, -h + 2, 12.2, -h - 1.4, 6.9), ctx.closePath();
    },
    after: (p, h) => (round(p.ctx, -h + 1.2, 5.9, 0.6), p.fill(p.m.text)),
  },
  cloud: {
    y: 7.4, more: 1.6,
    path(ctx, h) {
      ctx.beginPath();
      ctx.moveTo(-h + 0.6, 11.2), ctx.bezierCurveTo(-h - 2.8, 11.2, -h - 2.4, 5.6, -h + 1, 5.9);
      ctx.bezierCurveTo(-h + 1.4, 2.6, -h * 0.1 - 2.4, 1.6, -h * 0.1 - 0.4, 3.6), ctx.bezierCurveTo(h * 0.2 + 1, 0.8, h - 0.8, 2.2, h - 1, 5.5);
      ctx.bezierCurveTo(h + 2.8, 5.3, h + 2.6, 11.2, h - 0.6, 11.2), ctx.closePath();
    },
  },
  heart: { y: 7.4, path: (ctx) => heart(ctx, 0, 7.6, 5.7) },
  star: {
    y: 8.5,
    path(ctx) {
      ctx.beginPath();
      const p = Array.from({ length: 10 }, (_, i) => [Math.sin((i * TURN) / 10) * (i % 2 ? 4.2 : 7.4), 8.4 - Math.cos((i * TURN) / 10) * (i % 2 ? 4.2 : 7.4)]);
      const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      ctx.moveTo(...mid(p[9], p[0]));
      p.forEach((one, i) => ctx.quadraticCurveTo(...one, ...mid(one, p[(i + 1) % 10])));
      ctx.closePath();
    },
  },
  paw: { y: 9.6, small: 0.86, path: (ctx) => blob(ctx, [[0, 9.6, 4.7, 4], [-4.7, 5.9, 1.75, 2.2], [-1.75, 3.7, 1.75, 2.3], [1.75, 3.7, 1.75, 2.3], [4.7, 5.9, 1.75, 2.2]]) },
  flower: {
    y: 7.9, small: 0.86,
    path: (ctx) => blob(ctx, [...Array.from({ length: 5 }, (_, i) => [Math.sin((i * TURN) / 5) * 3.9, 7.9 - Math.cos((i * TURN) / 5) * 3.9, 2.9]), [0, 7.9, 3.6]]),
  },
};

function tagOf(p, look) {
  const { ctx, m, ink, fill, c } = p, tag = TAGS[c.tag] ?? TAGS.plate, long = LONG_TAGS.includes(c.tag) || !TAGS[c.tag];
  const words = long ? look.tag : [...(look.tag ?? "")][0] ?? "";
  const wide = long ? Math.max(10, Math.min(22, 5.4 + words.length * 2.9)) : 11, h = wide / 2;
  // The ring it hangs from.
  round(ctx, 0, 1.5, 1.8), ink(2.4, INK), ink(1, m.light);
  tag.path(ctx, h), ink(LINE * 1.5, INK);
  tag.path(ctx, h), fill(m.deep);
  ctx.save();
  tag.path(ctx, h), ctx.clip();
  ctx.translate(-0.1, -0.95);
  tag.path(ctx, h), fill(m.face);
  if (look.tagShine !== false) {
    ctx.globalAlpha = 0.75;
    ctx.beginPath(), ctx.moveTo(-h * 0.5, 0), ctx.lineTo(-h * 0.1, 0), ctx.lineTo(-h * 0.1 - 5, 14), ctx.lineTo(-h * 0.5 - 5, 14), ctx.closePath(), fill(m.light);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  tag.after?.(p, h);
  if (!words) return;
  const size = long ? Math.min(6.3, (wide - 3.6) / Math.max(1, words.length * 0.55)) : 7.6 * (tag.small ?? 1);
  ctx.fillStyle = m.text;
  ctx.font = `800 ${size.toFixed(2)}px ${look.font ?? "ui-rounded, system-ui, sans-serif"}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(words, tag.left ?? 0, tag.y + size * 0.34 - 0.2);
}

// ---------- the little something beside it ----------
const CHARMS = {
  bell({ ctx, m, ink, fill }) {
    round(ctx, 0, 4.4, 3), ink(LINE * 1.35, INK), fill(m.face);
    ctx.beginPath(), ctx.arc(0, 4.4, 2.5, 0.35, 2.2), ink(0.8, m.deep);
    ctx.beginPath(), ctx.moveTo(-1.9, 4.9), ctx.lineTo(1.9, 4.9), ink(0.8, INK);
    round(ctx, 0, 5, 0.75), fill(INK);
    round(ctx, -1.1, 3.1, 0.75), fill(m.light);
  },
  heart({ ctx, c, ink, fill }) {
    heart(ctx, 0, 4.3, 2.7), ink(LINE * 1.35, INK), fill(c.band === "#e0475b" ? "#fff1ec" : "#e0475b");
    round(ctx, -1.2, 3.1, 0.6), fill("#ffffff");
  },
  key({ ctx, m, ink }) {
    const it = () => (ctx.beginPath(), ctx.arc(0, 3, 1.75, 0, TURN), ctx.moveTo(0, 4.8), ctx.lineTo(0, 9.4), ctx.moveTo(0, 9), ctx.lineTo(1.9, 9), ctx.moveTo(0, 7), ctx.lineTo(1.5, 7));
    it(), ink(3.2, INK), it(), ink(1.35, m.face);
  },
  moon({ ctx, m, ink, fill }) {
    ctx.beginPath(), ctx.arc(0, 4.6, 3.2, 0.9, 5.1), ctx.quadraticCurveTo(-1.5, 5, 2, 7.1), ctx.closePath(), ink(LINE * 1.35, INK), fill(m.face);
    round(ctx, -1.8, 4, 0.55), fill(m.light);
  },
};

/**
 * `at`: { x, y: the middle of the band on the sheet, w: half its width, deg: how it lies, k: which way the pet is turned (1 to -1),
 * swing: how far the tag swings, in degrees, pen: how thick lines are (0.84 when it's small) }.
 * `look`: { collar: petWear.js collarOf, tag: its words, tagShine, font, only: "band", "tag" or "charm" by itself }. `part`: "band", "tag", or nothing for both.
 */
export function drawCollar(ctx, { x, y, w, deg, k, swing, pen }, look, part) {
  const c = look.collar?.style ? look.collar : { ...collarOf("ruby"), ...look.collar };
  const p = {
    ctx, w, k, c, m: c.metal,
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
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.translate(x, y);
  ctx.rotate(deg * RAD);
  // The ends of a band are cut straight: behind them the neck goes on.
  const only = look.only; // (the picker shows one part of it by itself)
  if (part !== "tag" && (!only || only === "band")) (ctx.lineCap = "butt"), (BANDS[c.style] ?? BANDS.plain)(p), (ctx.lineCap = "round");
  if (part === "band") return ctx.restore();
  // What hangs, hangs straight down, whatever its neck does.
  const hang = (at, down, by, draw) => {
    ctx.save();
    ctx.translate(at, down);
    ctx.rotate(-deg * RAD + by * RAD);
    draw();
    ctx.restore();
  };
  const front = w * 0.22 * k;
  const tied = c.style === "bow" && (!only || only === "band");
  if (tied) hang(front, 2.2, deg * 0.7, () => bowEnds(p));
  if (!only || only === "tag") hang(front, c.style === "knit" ? 5 : c.style === "bow" ? 4.4 : c.style === "scarf" ? 2.4 : 3.6, swing * 0.8, () => (c.style === "scarf" && ctx.scale(0.84, 0.84), tagOf(p, look)));
  if (tied) hang(front, 1.6, deg * 0.7, () => bow(p));
  if (CHARMS[c.charm] && (!only || only === "charm")) hang(-w * (LONG_TAGS.includes(c.tag) ? 0.74 : 0.44) * k, 1.4, swing * -0.6, () => CHARMS[c.charm](p));
  ctx.restore();
}
