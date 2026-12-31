// The photo and video viewer: PhotoSwipe (MIT, photoswipe.com) with our own film player (film.js, round 7). A tapped
// photo grows out of its tile to the full width of the screen at its own height; pinch or double-tap to zoom, swipe
// sideways through the message's photos and videos, swipe down (or tap the ✕) to close. A tapped film plays at once, with
// its sound; one that's swiped to waits at its picture for a tap. Loaded only when first used.
import "photoswipe/style.css";
import "./viewer.css";
import { makeFilm, makeLine } from "./film.js";

const LINE = 46; // the room a film's line has over what's at the foot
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
let tapped = null; // the film of an open that's still loading
const shut = (lightbox) => (lightbox.pswp ? lightbox.pswp.destroy() : lightbox.destroy());

/**
 * Closes the open viewer, if any, when its page goes away: the viewer lives on the document's body,
 * so without this it would stay over whatever opens next. A view-once one counts as seen, as any close.
 */
export function closeViewer() {
  ticket += 1;
  tapped?.destroy();
  tapped = null;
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
  let line = null;
  const newFilm = (slide) => makeFilm(slide, { onChange: () => line?.draw() });
  // (Before anything is waited for: this is still the tap, and an iPhone lets a film with sound start from one.)
  tapped?.destroy();
  tapped = slides[index]?.type === "video" ? newFilm(slides[index]) : null;
  tapped?.ready();
  const mine = ++ticket;
  const [{ default: PhotoSwipeLightbox }] = await Promise.all([import("photoswipe/lightbox"), import("photoswipe")]);
  if (mine !== ticket) return null;
  let opened = tapped;
  tapped = null;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse = matchMedia("(pointer: coarse)").matches;
  const sourceOf = (slide) => ({
    ...(slide.type === "video" ? { type: "film", film: slide, msrc: slide.poster ?? "" } : slide.mp4 ? { type: "loop", loop: slide.mp4, msrc: slide.thumb ?? "" } : { src: slide.src, msrc: slide.thumb ?? slide.src }),
    width: slide.width || 1080,
    height: slide.height || 1080,
    alt: slide.alt ?? "",
    element: slide.element ?? undefined,
    thumbCropped: true,
  });
  const dataSource = slides.map(sourceOf);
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
    // (A film leaves room for its line too.)
    paddingFn: (_, data) => ({ top: safeArea().top + (bar ? 52 : 0), bottom: safeArea().bottom + (bar?.height ?? 0) + (data?.type === "film" ? LINE + (once ? 62 : bar ? 0 : 14) : 0), left: 0, right: 0 }),
    arrowPrev: !coarse,
    arrowNext: !coarse,
    zoom: !coarse,
    counter: slides.length > 1,
    closeTitle: "Close",
    closeSVG: CLOSE_SVG,
    errorMsg: "this one couldn’t open just now",
    mainClass: once ? "chat-viewer chat-viewer--once" : "chat-viewer",
  });
  const filmOf = (content) => content?.mmFilm ?? null;
  const onScreen = () => filmOf(lightbox.pswp?.currSlide?.content);
  lightbox.on("contentLoad", (event) => {
    const { content } = event;
    if (content.data.type !== "film") return;
    event.preventDefault();
    if (content.element) return;
    const first = opened && content.index === index;
    content.mmFilm = first ? opened : newFilm(content.data.film);
    if (first) opened = null;
    content.element = content.mmFilm.node;
    content.onLoaded();
  });
  // Films grow out of their tile, can be pinched and pulled away like a photo; a tap is the player's own.
  lightbox.addFilter("isContentZoomable", (can, content) => (filmOf(content) ? true : can));
  lightbox.addFilter("useContentPlaceholder", (use, content) => (content.data.type === "film" ? true : use));
  for (const tap of ["tapAction", "doubleTapAction", "imageClickAction"])
    lightbox.on(tap, (event) => event.originalEvent?.target?.closest?.(".mm-player") && event.preventDefault());
  lightbox.on("appendHeavyContent", ({ slide }) => slide.isActive && filmOf(slide.content)?.begin());
  lightbox.on("contentActivate", ({ content }) => filmOf(content) && line?.draw());
  lightbox.on("contentDeactivate", ({ content }) => filmOf(content)?.pause());
  lightbox.on("contentDestroy", ({ content }) => (filmOf(content)?.destroy(), (content.mmFilm = null)));
  lightbox.on("change", () => line?.draw());
  lightbox.on("close", () => onScreen()?.pause());
  if (slides.some((slide) => slide.type === "video"))
    lightbox.on("uiRegister", () =>
      lightbox.pswp.ui.registerElement({
        name: "film-line",
        order: 10,
        isButton: false,
        appendTo: "root",
        onInit: (node) => {
          line = makeLine(onScreen);
          node.style.setProperty("--mm-foot", `${bar ? bar.height - 6 : once ? 62 : 14}px`);
          node.append(line.node);
          line.draw();
        },
      }),
    );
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
  // (A GIF among them goes on when it's swiped to.)
  lightbox.on("contentActivate", ({ content }) => {
    const film = content?.element;
    if (film?.tagName === "VIDEO") film.play?.()?.catch?.(() => {});
  });
  if (onClose) lightbox.on("destroy", () => onClose());
  lightbox.on("destroy", () => {
    line?.stop();
    if (current === lightbox) current = null;
    setTimeout(() => lightbox.destroy(), 0);
  });
  const previous = current;
  current = lightbox;
  if (previous) shut(previous);
  lightbox.init();
  lightbox.loadAndOpen(index);
  /** More at the end, while it's open: the next swipe finds them. */
  lightbox.more = (some) => {
    if (current !== lightbox) return;
    const from = dataSource.length;
    slides.push(...some);
    dataSource.push(...some.map(sourceOf));
    lightbox.pswp?.refreshSlideContent(from);
  };
  return lightbox;
}
