// YouTube's own player, as a guest in our page (round 4). It needs a real web address behind it (an app's page has
// none: error 153), so it lives in a small page of ours, https://ilov3u.love/yt.html (public/yt.html), shown in a
// frame. The two talk with postMessage, and only with each other. The rules it's shown by:
// - visible, at least 200 x 200, nothing over it, its controls and its logo as they are;
// - it starts with a tap, once more than half of it is on screen, and pauses when it leaves the screen;
// - no sound without its picture: the frame is taken out of the page the moment nobody can see it.
export const PLAYER_PAGE = "https://ilov3u.love/yt.html";
const pageNow = () => PLAYER_PAGE;
const WORD = "ilov3u-yt";

/** The answers of YouTube's that mean "not in here": gone, private, or its owner doesn't let other apps play it. */
export const NOT_HERE = Object.freeze({ 2: "gone", 100: "gone", 101: "refused", 150: "refused", 152: "refused", 153: "refused" });

/**
 * Puts the player into `host`. `onSay({ is, at, length, code })`: "ready", "playing", "paused", "loading", "time",
 * "ended" or "failed". Returns `{ show(), play(at), pause(), seek(at), end() }`.
 */
export function openTube(host, { id, from = 0, onSay }) {
  const at = new URL(pageNow(), location.href);
  // After the #: a browser never sends that part, so our own server doesn't learn which song plays.
  at.hash = new URLSearchParams({ v: id, ...(from > 0 ? { start: String(Math.round(from)) } : {}) }).toString();
  const frame = document.createElement("iframe");
  frame.title = "the song on YouTube";
  frame.allow = "autoplay; encrypted-media; fullscreen";
  frame.referrerPolicy = "strict-origin-when-cross-origin";
  frame.src = at.href;
  let ready = false;
  let wanted = false;
  // (Only a player that has come, on a screen that stands: until then the empty screen is seen.)
  const look = () => ready && wanted && (frame.dataset.seen = "");
  const hear = (event) => {
    if (event.source !== frame.contentWindow || event.origin !== at.origin) return;
    if (event.data?.from !== WORD || typeof event.data.is !== "string") return;
    if (event.data.is === "ready") {
      ready = true;
      look();
    }
    onSay(event.data);
  };
  window.addEventListener("message", hear);
  host.append(frame);
  const tell = (what) => frame.contentWindow?.postMessage({ to: WORD, ...what }, at.origin);
  return {
    show() {
      wanted = true;
      look();
    },
    play: (seconds) => tell({ do: "play", ...(Number.isFinite(seconds) ? { at: seconds } : {}) }),
    pause: () => tell({ do: "pause" }),
    seek: (seconds) => tell({ do: "seek", at: seconds }),
    /** Silence at once; the picture fades, then its frame leaves the page. */
    end() {
      window.removeEventListener("message", hear);
      tell({ do: "pause" });
      delete frame.dataset.seen;
      frame.inert = true;
      setTimeout(() => frame.remove(), 200);
    },
  };
}
