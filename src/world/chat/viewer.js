// The full-screen viewer for photos and videos (round 13): one way in for everybody, two screens behind it with the same
// looks and measures. In the app the phone's own (viewerNative.js; ios/App/App/Viewer*.swift): it opens the sealed files
// itself, so no film ever lies in the page. In a browser the page's (viewerPage.js).
import { appCanShow } from "./viewerRules.js";
import { nativeViewer, openNative } from "./viewerNative.js";
import { filmFromTap, openPage } from "./viewerPage.js";

// The one open viewer, and a ticket per open: an open still loading when its page goes away (or
// another opens) never shows.
let current = null;
let ticket = 0;
let tapped = null; // the film of an open that's still loading

/**
 * Closes the open viewer, if any. Without a word it's gone at once (its page goes away: it lies over the page, so it would
 * stay over whatever opens next); `{ smooth: true }`: it fades. A view-once one counts as seen, as any close.
 */
export function closeViewer({ smooth = false } = {}) {
  ticket += 1;
  tapped?.film.destroy();
  tapped = null;
  const open = current;
  if (!open) return;
  if (!smooth) current = null;
  open.close({ home: false, now: !smooth });
}
/** Something about the pictures changed (kept, a heart): what stands round the open one is asked for again. */
// (Never what refresh() returns: an effect that hands React a promise breaks the page when it's cleaned up.)
export const refreshViewer = () => void current?.refresh();
/** Whether one is open. */
export const viewerOpen = () => Boolean(current);
globalThis.window?.addEventListener?.("ilov3u:locked", () => closeViewer());

/** Asks the page's functions; one that breaks costs its words, never the picture. `held`: what was just tapped, shown at once. */
function askers({ about, actions, onAction, place, mark }, slides, redraw) {
  const held = new Map(); // "index id" -> on
  const ask = (fn, i, other) => {
    try {
      return fn?.(i) ?? other;
    } catch {
      return other;
    }
  };
  const actionsOf = (i) => {
    const made = ask(actions, i, null) ?? { main: [], more: [] };
    const now = (one) => {
      const key = `${i} ${one?.id}`;
      if (!held.has(key)) return one;
      if (held.get(key) === one.on) held.delete(key);
      return { ...one, on: held.get(key) ?? one.on };
    };
    return { main: (made.main ?? []).map(now), more: made.more ?? [] };
  };
  return {
    about: (i) => ask(about, i, null),
    actions: actionsOf,
    place: (i) => ask(place, i, null) ?? slides[i]?.element ?? null,
    mark: mark ? (i) => Boolean(ask(mark, i, false)) : null,
    async act(id, i) {
      const one = actionsOf(i).main.find((made) => made?.id === id);
      const key = `${i} ${id}`;
      if (typeof one?.on === "boolean" && !one.ask) {
        held.set(key, !one.on);
        redraw();
      }
      let went = true;
      try {
        went = (await onAction?.(id, i)) !== false;
      } catch {
        went = false;
      }
      // (What it changed may take a moment to be read again; then the page's word counts.)
      if (held.has(key)) went ? setTimeout(() => (held.delete(key), redraw()), 1500) : held.delete(key);
      redraw();
    },
  };
}

/**
 * Opens the viewer.
 * @param slides [{ type: "image" | "video" | "gif", src, mp4?, thumb?, poster?, width, height, duration?, alt?, item?, element? }]
 * @param index which one to start on
 * @param options `once`: to be seen once: it says so, nothing can be done with it, and closing it is for good. `onClose`:
 *   once it has closed. `about(i)`: { who, when, words }, ready to show. `actions(i)`: { main, more }, each { id, icon
 *   (viewerIcons.js), label, text?: shown on the button, on?, danger?, ask?: the words that ask once more }. `onAction(id, i)`:
 *   one was tapped; it may return a promise (false, or an error: it didn't happen); the actions are asked for again after it.
 *   `place(i)`: the tile it belongs to right now (else the slide's `element`): it grows out of it and goes back into it.
 *   `onSeen`: what's to be seen once is on the screen now, all of it (closed before that, it stays unseen).
 *   `mark(i)`: whether its small picture in the strip wears the ribbon.
 * @returns { more(slides): more at the end while it's open, refresh(), close({ home }) }, or null when it was closed meanwhile.
 */
export async function openViewer(slides, index = 0, { once = false, onClose = null, onSeen = null, ...asked } = {}) {
  const at = Math.min(Math.max(0, index), slides.length - 1);
  const asks = askers(asked, slides, () => handle?.refresh());
  tapped?.film.destroy();
  tapped = null;
  const mine = ++ticket;
  let handle = null;
  const gone = () => {
    if (current === handle) current = null;
    onClose?.();
  };
  const previous = current;
  // In the app: what it can open itself (all of it, as a rule). The page's functions go on counting by their own list.
  const ours = nativeViewer() ? slides.flatMap((slide, i) => (appCanShow([slide]) ? [i] : [])) : [];
  if (ours.includes(at)) {
    current = null;
    previous?.close({ now: true });
    const by = (fn) => fn && ((i) => fn(ours[i]));
    const through = { about: by(asks.about), actions: by(asks.actions), place: by(asks.place), mark: by(asks.mark), act: (id, i) => asks.act(id, ours[i]) };
    const native = await openNative(ours.map((i) => slides[i]), ours.indexOf(at), { once, asks: through, onGone: gone, onSeen, wanted: () => mine === ticket }).catch(() => (gone(), null));
    if (!native) return null;
    const more = (some) => {
      const from = slides.length;
      slides.push(...some);
      const fresh = some.flatMap((slide, n) => (appCanShow([slide]) ? [from + n] : []));
      ours.push(...fresh);
      if (fresh.length) native.more(fresh.map((i) => slides[i]));
    };
    handle = { ...native, more };
    if (mine === ticket) current = handle;
    return handle;
  }
  // (Before anything is waited for: this is still the tap, and an iPhone lets a film with sound start from one.)
  if (slides[at]?.type === "video") tapped = filmFromTap(slides[at]);
  const [{ default: PhotoSwipe }] = await Promise.all([import("photoswipe")]);
  if (mine !== ticket) return null;
  const film = tapped;
  tapped = null;
  current = null;
  previous?.close({ now: true });
  handle = openPage(PhotoSwipe, slides, at, { once, asks, tapped: film, onGone: gone });
  current = handle;
  onSeen?.();
  return handle;
}
