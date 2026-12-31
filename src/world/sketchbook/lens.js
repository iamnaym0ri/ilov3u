// Looking closer at the page: how it's zoomed is { z, x, y }: a point p of the stage at rest is seen at p * z + (x, y).
// Pure geometry, for the canvas (Easel.jsx) and the tests. The canvases never grow: close up they show a part of the page.

export const WHOLE = Object.freeze({ z: 1, x: 0, y: 0 });
export const MOST = 6;
const AIR = 18; // of the cloth that's still seen beyond the page's edge

/** Where `box` is seen. */
export const seenAt = ({ z, x, y }, box) => ({ x: box.x * z + x, y: box.y * z + y, w: box.w * z, h: box.h * z });
/** What `inner` shows of `outer`; null if nothing. */
export function shared(outer, inner) {
  const [x, y] = [Math.max(outer.x, inner.x), Math.max(outer.y, inner.y)];
  const [w, h] = [Math.min(outer.x + outer.w, inner.x + inner.w) - x, Math.min(outer.y + outer.h, inner.y + inner.h) - y];
  return w > 0 && h > 0 ? { x, y, w, h } : null;
}
/** The nearest view that's allowed: the page fills the stage as far as it can, and nobody loses it. */
export function settled({ z, x, y }, box, room) {
  if (z <= 1.060) return WHOLE;
  const k = Math.min(MOST, z);
  // (Back to the largest there is, around the middle of the stage.)
  if (k !== z) [x, y] = [room.w / 2 - ((room.w / 2 - x) * k) / z, room.h / 2 - ((room.h / 2 - y) * k) / z];
  const along = (at, from, size, all) => {
    const [start, long] = [from * k + at, size * k];
    const [low, high] = [AIR, all - AIR - long];
    return at + Math.min(Math.max(low, high), Math.max(Math.min(low, high), start)) - start;
  };
  return { z: k, x: along(x, box.x, box.w, room.w), y: along(y, box.y, box.h, room.h) };
}
/** Two fingers: from `view`, with their middle and distance then and now. Past the ends it gives way, less and less. */
export function pinched(view, from, to) {
  let z = view.z * (to.d / Math.max(20, from.d));
  if (z < 1) z = 1 - (1 - z) * 0.35;
  if (z > MOST) z = MOST + (z - MOST) * 0.25;
  const k = z / view.z;
  return { z, x: to.x - (from.x - view.x) * k, y: to.y - (from.y - view.y) * k };
}
/** What moves a picture painted for `rest` to where `view` has it: a CSS transform from the corner. */
export function shiftOf(view, rest) {
  const s = view.z / rest.z;
  return `translate3d(${view.x - rest.x * s}px, ${view.y - rest.y * s}px, 0) scale(${s})`;
}
/** The part of a window onto the plane that's seen: `ink`, the whole window on the stage at rest; `win`, its place on the plane. */
export function partOf(view, ink, win, room) {
  const all = seenAt(view, ink);
  const box = view.z === 1 ? all : shared(all, { x: 0, y: 0, w: room.w, h: room.h });
  if (!box) return { box: all, win };
  // On whole points, so the dots of the canvas lie on the screen's.
  const [x, y] = [Math.max(all.x, Math.floor(box.x)), Math.max(all.y, Math.floor(box.y))];
  const cut = view.z === 1 ? all : { x, y, w: Math.ceil(box.x + box.w - x), h: Math.ceil(box.y + box.h - y) };
  const k = win.w / all.w;
  return { box: cut, win: { x: win.x + (cut.x - all.x) * k, y: win.y + (cut.y - all.y) * k, w: cut.w * k, h: cut.h * k } };
}
