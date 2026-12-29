// The photo and video viewer: PhotoSwipe (MIT, photoswipe.com) with its video plugin
// (ISC). A tapped photo grows out of its tile to the full width of the screen at its own height;
// pinch or double-tap to zoom, swipe sideways through the message's photos and videos, swipe down
// (or tap the ✕) to close. Videos play with sound and native controls. Loaded only when first used.
import "photoswipe/style.css";

let safe = null;
/** The phone's safe-area insets, measured once (the viewer keeps photos clear of the notch). */
function safeArea() {
  if (safe) return safe;
  const probe = document.createElement("div");
  probe.style.cssText = "position:fixed;visibility:hidden;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)";
  document.body.append(probe);
  const style = getComputedStyle(probe);
  safe = { top: parseFloat(style.paddingTop) || 0, bottom: parseFloat(style.paddingBottom) || 0 };
  probe.remove();
  return safe;
}

const CLOSE_SVG = '<svg aria-hidden="true" class="pswp__icn" viewBox="0 0 24 24" width="24" height="24"><path d="m6 6 12 12M6 18 18 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

// The one open viewer, and a ticket per open: an open still loading when its page goes away (or
// another opens) never shows.
let current = null;
let ticket = 0;
const shut = (lightbox) => (lightbox.pswp ? lightbox.pswp.destroy() : lightbox.destroy());

/**
 * Closes the open viewer, if any, when its page goes away: the viewer lives on the document's body,
 * so without this it would stay over whatever opens next. A view-once one counts as seen, as any close.
 */
export function closeViewer() {
  ticket += 1;
  const lightbox = current;
  current = null;
  if (lightbox) shut(lightbox);
}

/**
 * Opens the viewer.
 * @param slides [{ type: "image"|"video", src, poster?, width, height, alt?, element? }]
 * @param index which slide to start on
 * @param options `once`: a view-once photo or video: it says so, can't be held to
 *   save, and closing it is for good; `onClose` is called once the viewer has closed. `bar`: { height, onReady({ node,
 *   pswp }) }: an empty node over the foot of the screen for what can be done with the pictures (ViewerBar.jsx draws in
 *   it); the pictures keep `height` clear of it, and a tap on one hides it with the rest.
 */
export async function openViewer(slides, index = 0, { once = false, onClose = null, bar = null } = {}) {
  const mine = ++ticket;
  const [{ default: PhotoSwipeLightbox }, { default: PhotoSwipeVideoPlugin }] = await Promise.all([import("photoswipe/lightbox"), import("photoswipe-video-plugin")]);
  if (mine !== ticket) return null;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse = matchMedia("(pointer: coarse)").matches;
  const dataSource = slides.map((slide) => ({
    ...(slide.type === "video" ? { type: "video", videoSrc: slide.src, msrc: slide.poster ?? "" } : slide.mp4 ? { type: "loop", loop: slide.mp4, msrc: slide.thumb ?? "" } : { src: slide.src, msrc: slide.thumb ?? slide.src }),
    width: slide.width || 1080,
    height: slide.height || 1080,
    alt: slide.alt ?? "",
    element: slide.element ?? undefined,
    thumbCropped: true,
  }));
  const lightbox = new PhotoSwipeLightbox({
    dataSource,
    pswpModule: () => import("photoswipe"),
    showHideAnimationType: reduced ? "none" : "zoom",
    bgOpacity: 1,
    spacing: 0.08,
    loop: false,
    // Photos open as wide as the screen at their own height; a double tap fills it.
    initialZoomLevel: "fit",
    secondaryZoomLevel: 2.5,
    maxZoomLevel: 5,
    paddingFn: () => ({ top: safeArea().top + (bar ? 52 : 0), bottom: safeArea().bottom + (bar?.height ?? 0), left: 0, right: 0 }),
    arrowPrev: !coarse,
    arrowNext: !coarse,
    zoom: !coarse,
    counter: slides.length > 1,
    closeTitle: "Close",
    closeSVG: CLOSE_SVG,
    errorMsg: "this one couldn’t open just now",
    mainClass: once ? "chat-viewer chat-viewer--once" : "chat-viewer",
  });
  const videoAttributes = once
    ? { controls: "", playsinline: "", preload: "auto", controlslist: "nodownload noplaybackrate noremoteplayback", disablepictureinpicture: "", disableremoteplayback: "" }
    : { controls: "", playsinline: "", preload: "auto" };
  new PhotoSwipeVideoPlugin(lightbox, { videoAttributes, autoplay: once });
  if (once)
    lightbox.on("uiRegister", () =>
      lightbox.pswp.ui.registerElement({ name: "once-note", order: 6, isButton: false, appendTo: "root", html: "① view once · it’s gone when you close it" }),
    );
  if (bar)
    lightbox.on("uiRegister", () =>
      lightbox.pswp.ui.registerElement({ name: "foot", order: 9, isButton: false, appendTo: "root", onInit: (node, pswp) => bar.onReady({ node, pswp }) }),
    );
  // A GIF that's a small film: it plays by itself, without a sound or controls.
  lightbox.on("contentLoad", (event) => {
    const { content } = event;
    if (content.data.type !== "loop") return;
    event.preventDefault();
    const film = Object.assign(document.createElement("video"), { src: content.data.loop, poster: content.data.msrc, autoplay: !reduced, loop: true, muted: true, playsInline: true });
    film.setAttribute("playsinline", "");
    content.element = film;
    content.state = "loading";
    film.addEventListener("loadeddata", () => content.onLoaded(), { once: true });
    film.addEventListener("error", () => content.onError(), { once: true });
  });
  if (onClose) lightbox.on("destroy", () => onClose());
  // A video that can't start by itself (no gesture left) simply waits for its play button.
  lightbox.on("contentActivate", ({ content }) => {
    const video = content?.element;
    if (video?.tagName === "VIDEO") video.play?.()?.catch?.(() => {});
  });
  lightbox.on("destroy", () => {
    if (current === lightbox) current = null;
    setTimeout(() => lightbox.destroy(), 0);
  });
  const previous = current;
  current = lightbox;
  if (previous) shut(previous);
  lightbox.init();
  lightbox.loadAndOpen(index);
  return lightbox;
}
