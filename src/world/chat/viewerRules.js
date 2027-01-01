// What the full-screen viewer goes by, without a page or a phone: the app's own viewer goes by the same
// (ios/App/App/ViewerRules.swift), so the two look alike. Tested in scripts/test-viewer.mjs.

/** The measures both have, in points. */
export const SIZES = Object.freeze({ bar: 56, actions: 58, strip: 54, line: 46, small: 40, gap: 6, rest: 10 });

/** What a picture keeps clear of, when it can: the buttons at the foot and the strip of several. (Words and a film's line lie over it.) */
export const footOf = ({ many = false }) => SIZES.actions + (many ? SIZES.strip : 0);

/**
 * Where a picture or a film stands: as large as the whole screen lets it, in the middle of the screen; what stands round it
 * lies over it. One that would go under the buttons while there's room above moves up by that much, never under the bar.
 */
export function placeOf({ width, height }, { W, H, top = 0, bottom = 0, foot = 0 }) {
  const scale = Math.min(W / width, H / height);
  const w = width * scale, h = height * scale;
  const middle = (H - h) / 2, under = middle + h - (H - bottom - foot), room = middle - top - SIZES.bar;
  const y = middle - Math.max(0, Math.min(under, room));
  return { x: (W - w) / 2, y, w, h, scale };
}

/** A picture's size: as it was said, unless what's really there has another shape (then that, as large). */
export function shapeOf({ width, height }, real) {
  if (!(real?.width > 0 && real.height > 0) || Math.abs((real.width / real.height) / (width / height) - 1) < 0.04) return { width, height };
  const scale = Math.max(width, height) / Math.max(real.width, real.height);
  return { width: Math.round(real.width * scale), height: Math.round(real.height * scale) };
}

/** How far a double tap goes in: until the picture fills the screen, when that's neither too little nor too much. */
export function nearOf({ w, h }, { W, H }) {
  const fill = Math.max(W / w, H / h);
  return fill >= 1.6 && fill <= 3.2 ? fill : 2.5;
}
/** … and the fingers: at least five times, or twice the picture's own size. */
export const mostOf = (scale) => Math.max(5, 2 / scale);

/**
 * Let go after a pull of `by` points (down is more than nothing) at `speed` points a second: does it go back to where it
 * came from? Far enough, or quick enough the same way; a flick back the other way keeps it.
 */
export const letsGo = (by, speed) => (Math.abs(by) > 110 ? by * speed > -300 * Math.abs(by) : Math.abs(by) > 12 && Math.sign(by) === Math.sign(speed) && Math.abs(speed) > 700);
/** How dark it still is behind a picture pulled that far. */
export const darkOf = (by, H) => Math.max(0, 1 - Math.abs(by) / (H * 0.42));

export const clock = (seconds) => {
  const all = Math.max(0, Math.floor(Number(seconds) || 0));
  const [h, m, s] = [Math.floor(all / 3600), Math.floor((all % 3600) / 60), all % 60];
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
};

/** An action as both viewers take it; anything odd is left out. */
export function cleanAction(one) {
  if (!one || typeof one.id !== "string" || !one.id || typeof one.label !== "string") return null;
  return {
    id: one.id,
    icon: typeof one.icon === "string" ? one.icon : "more",
    label: one.label,
    ...(typeof one.text === "string" && one.text ? { text: one.text } : {}),
    ...(typeof one.on === "boolean" ? { on: one.on } : {}),
    ...(one.danger ? { danger: true } : {}),
    ...(typeof one.ask === "string" && one.ask ? { ask: one.ask } : {}),
  };
}
export const cleanActions = (made) => ({ main: (made?.main ?? []).map(cleanAction).filter(Boolean).slice(0, 4), more: (made?.more ?? []).map(cleanAction).filter(Boolean) });

const SEALED = /^ilov3u-media:\/\/(?:item\/[0-9a-f-]{36}(?:\/(?:full|thumb)(?:\/\d{1,2})?)?|stage\/[A-Za-z0-9_-]{1,64}(?:\/(?:full|thumb))?)$/i;
/** A file the app can open by itself: sealed, or picked and still on its way. */
export const isOurs = (address) => typeof address === "string" && SEALED.test(address);
/** Whether the app's own viewer can show all of these (a GIF comes from where the page has it from too). */
export const appCanShow = (slides) => slides.length > 0 && slides.every(({ type, src, mp4 }) => isOurs(src) || (type === "gif" && /^https:/.test(mp4 ?? src ?? "")));
/** The address of a sealed film made small by the app, for behind a page (lib/filmBytes.js): `ilov3u-media://item/<id>/calm`. */
export const calmOf = (src) => String(src).replace(/^(ilov3u-media:\/\/item\/[0-9a-f-]{36})(?:\/full)?(?=\/|$)/i, "$1/calm");
