// The widgets' numbers, the same ones as in the iPhone's code (ios/App/Widgets/Signals/SignalsWidgetViews.swift and
// Jar/NoteJarViews.swift). Everything is measured on a widget 158 high and grows with it: 141 on the smallest iPhone, 170 on
// the largest.
export const UNIT = 158;

/** Four signals (small) or six (medium): the caption, the two birds on the tiles' edge, the thread between them, the tiles. */
export function signalPlaces(w, h, count) {
  const u = h / UNIT, cols = count > 4 ? 3 : 2, pad = 11 * u, gap = 7 * u, top = 40 * u;
  const tile = { w: (w - pad * 2 - gap * (cols - 1)) / cols, h: (h - top - pad - gap) / 2 };
  const tiles = Array.from({ length: count }, (_, i) => ({ x: pad + (i % cols) * (tile.w + gap), y: top + Math.floor(i / cols) * (tile.h + gap), ...tile }));
  const bird = { w: 27.5 * u, h: 18.7 * u }, inset = cols === 3 ? tile.w * 0.5 : 19 * u;
  const you = { x: pad + inset, y: top + 0.6 * u }, them = { x: w - pad - inset, y: top + 0.6 * u };
  // beak to beak, hanging a little
  const a = { x: you.x + 11.4 * u, y: top - 10.2 * u }, b = { x: them.x - 11.4 * u, y: a.y }, sag = 5 * u;
  return { u, tiles, bird, you, them, thread: { a, b, sag }, caption: { y: 15 * u, w: w - pad * 2, size: (cols === 3 ? 13 : 11.5) * u } };
}
/** A point of the hanging thread, 0 at your bird, 1 at theirs. */
export const onThread = ({ a, b, sag }, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + 2 * t * (1 - t) * sag });
/** Where the heart is: in the middle, over to them once yours has gone, by you while theirs is new. */
export const HEART_AT = { idle: 0.5, sent: 0.84, received: 0.16 };

/** One size for the lines that take turns above the thread ("to mochi", "sent to mochi"): as large as the longest of them fits, three quarters at least. */
export function lineSize(lines, size, width) {
  const pen = (lineSize.pen ??= globalThis.document?.createElement("canvas").getContext("2d"));
  if (!pen) return size;
  pen.font = `700 ${size}px ${getComputedStyle(document.documentElement).getPropertyValue("--font-ui") || "sans-serif"}`;
  const longest = Math.max(1, ...lines.map((line) => pen.measureText(line).width));
  return size * Math.max(0.75, Math.min(1, (width * 0.98) / longest));
}

/** The jar on its shelf; with a note, its paper stands on the shelf too (small: in front of the jar). */
export function jarPlaces(w, h, medium) {
  const u = h / UNIT, shelf = 113 * u, jarH = 105 * u, jar = { w: (jarH * 132) / 174, h: jarH };
  const cx = medium ? 73 * u : w / 2;
  return {
    u,
    shelf: { y: shelf, w: 364 * u, h: 24 * u },
    jar: { x: cx - jar.w / 2, y: shelf + 2.5 * u - (jarH * 165) / 174, ...jar },
    caption: { x: medium ? cx : w / 2, y: 145 * u, size: 11.5 * u, w: medium ? 98 * u : w - 24 * u },
    // the two of them on the shelf: yours beside the jar, theirs on its other side, or on the edge of the note they wrote
    bird: { w: 27.5 * u, h: 18.7 * u },
    you: { x: medium ? 17 * u : 20 * u, y: shelf + 2 * u },
    them: medium ? { x: w - 34 * u, y: 24 * u } : { x: w - 20 * u, y: shelf + 2 * u },
    themOnNote: medium ? { x: w - 34 * u, y: 24 * u } : { x: w - 32 * u, y: 26 * u },
    note: medium ? { x: 124 * u, y: 23 * u, w: w - 138 * u, h: shelf + 3 * u - 23 * u } : { x: 10 * u, y: 25 * u, w: w - 20 * u, h: shelf + 5 * u - 25 * u },
  };
}
/** The hand's size for a note: the largest of three it fits in (the iPhone measures it, here it goes by how much it says). */
export function noteSize(text, medium) {
  const n = text.length;
  if (medium) return n <= 28 ? 24 : n <= 58 ? 17.5 : 13;
  return n <= 20 ? 20 : n <= 40 ? 16 : 13;
}
/** Its lines are this high (what the font asks for: SwiftUI can't set them closer), and there's room for so many. */
export const NOTE_LINE = 1.25;
export const noteLines = (size) => Math.floor(67 / (size * NOTE_LINE));
/** How full the jar looks: the picture's name, and the notes in it. */
export const jarFill = (total) => (total <= 0 ? ["empty", 0] : total < 5 ? ["some", 3] : total < 9 ? ["more", 6] : ["full", 10]);
