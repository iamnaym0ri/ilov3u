// The app's own full-screen viewer (round 13; ios/App/App/ViewerPlugin.swift, ViewerScreen.swift): the page says what to show,
// what stands round it and where the tiles are; the phone opens the sealed files itself, so no photo or film lies in the page.
// What's tapped there comes back as an event. An older app hasn't got it: then the page's own viewer (viewerPage.js).
import { Capacitor, registerPlugin } from "@capacitor/core";
import { haptic, isNativeApp } from "../../lib/native.js";
import { touchesOn } from "../../lib/touches.js";
import { cleanActions } from "./viewerRules.js";
import { bringNear, makeAway, tileOf } from "./viewerTile.js";

let plugin = null;
// Never returned from an async function or awaited itself (a plugin object answers `then`).
const app = () => (plugin ??= registerPlugin("AppViewer"));
export const nativeViewer = () => isNativeApp() && Capacitor.isPluginAvailable("AppViewer");

/** The phone does it from the opened file. Rejects with code "denied" (Photos are closed) / "cancelled" (put away). */
export const nativeSave = ({ src, type }) => app().save({ src, type }).then(() => {});
export const nativeShare = ({ src, type, name }) => app().share({ src, type, name }).then(() => {});

let now = null; // the open one: { id, hear(event) }
let listening = null;
const listen = () => (listening ??= Promise.resolve(app().addListener("viewer", (event) => now?.id === event?.id && now.hear(event))).then(() => {}));
let count = 0;
const quiet = (promise) => promise.catch(() => {});

if (globalThis.window && nativeViewer()) {
  // The page was loaded again under an open one: nobody hears that one any more.
  quiet(app().close({ now: true }));
  // What the page's island says would be under it: it's said there too (lib/said.js).
  window.addEventListener("ilov3u:said", ({ detail }) => now && detail?.title && quiet(app().say({ id: now.id, title: detail.title, text: detail.text ?? "" })));
}

const plain = ({ type, src, thumb, poster, mp4, width, height, duration, item, alt }) => ({
  type,
  ...(src ? { src } : {}),
  ...((thumb ?? poster) ? { thumb: thumb ?? poster } : {}),
  ...(mp4 ? { mp4 } : {}),
  width: width || 1080,
  height: height || 1080,
  duration: duration || item?.duration || 0,
  alt: alt ?? "",
});

/**
 * Opens it, through `asks` ({ about, actions, place, mark, act }). `wanted()`: whether it's still wanted once it's there.
 * `onSeen`: what's to be seen once is on the screen. Returns { close({ home, now }), more(slides), refresh() } or null.
 */
export async function openNative(slides, index, { once = false, asks, onGone, onSeen = null, wanted = () => true }) {
  const id = `v${Date.now().toString(36)}-${(count += 1)}`, away = makeAway();
  let at = index, gone = false;
  const round = (i) => ({ about: asks.about(i) ?? {}, actions: cleanActions(once ? null : asks.actions(i)), place: tileOf(asks.place(i)) });
  /** The open one and the two on each side, so the next is right the moment it's turned to. */
  const around = (reach = 2) => Object.fromEntries(slides.flatMap((_, i) => (Math.abs(i - at) <= reach ? [[String(i), round(i)]] : [])));
  const kept = () => (asks.mark ? { kept: slides.flatMap((_, i) => (asks.mark(i) ? [i] : [])) } : {});
  const refresh = () => gone || quiet(app().update({ id, around: around(), ...kept() }));
  const mine = {
    id,
    hear({ type, index: i, action }) {
      if (type === "at") {
        at = i;
        bringNear(asks.place(i));
        away(asks.place(i));
        refresh();
      } else if (type === "place") quiet(app().update({ id, around: around(0) }));
      else if (type === "action") {
        haptic("light");
        asks.act(action, i);
      } else if (type === "aloud") window.dispatchEvent(new CustomEvent("ilov3u:voice", { detail: mine }));
      else if (type === "seen") onSeen?.();
      else if (type === "closed" && !gone) {
        gone = true;
        away(null);
        if (now === mine) now = null;
        onGone?.();
      }
    },
  };
  await listen();
  now = mine;
  try {
    await app().open({ id, slides: slides.map(plain), index, once, around: around(), kept: [], ...kept(), touches: touchesOn() });
  } catch (error) {
    if (now === mine) now = null;
    if (!gone && error?.code === "closed") return (mine.hear({ type: "closed" }), null);
    throw error;
  }
  const close = ({ home = true, now: atOnce = false } = {}) => quiet(app().close({ id, home, now: atOnce }));
  if (!wanted()) return (close({ now: true }), null);
  if (!gone) away(asks.place(at));
  return {
    close,
    refresh,
    more(some) {
      slides.push(...some);
      quiet(app().add({ id, slides: some.map(plain) }));
      refresh();
    },
  };
}
