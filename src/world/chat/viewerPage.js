// The page's own full-screen viewer (round 13), for browsers and for GIFs: PhotoSwipe (MIT, photoswipe.com) turns and
// zooms the pictures, everything else is ours: a picture grows out of its tile, round corners and all, and goes back into
// it; pulled up or down it follows the finger while the dark fades; a tap hides everything but the picture. What stands
// round it: viewerChrome.js. Films: film.js. In the app sealed photos and films have a screen of their own
// (viewerNative.js, ios/App/App/ViewerScreen.swift), with the same looks and measures.
import "photoswipe/style.css";
import "./viewer.css";
import { aloudAgain, makeFilm, makeLine } from "./film.js";
import { makeChrome } from "./viewerChrome.js";
import { bringNear, makeAway, tileOf } from "./viewerTile.js";
import { darkOf, footOf, letsGo, mostOf, nearOf, placeOf, shapeOf } from "./viewerRules.js";

const GROW = { duration: 320, easing: "cubic-bezier(.22, 1, .36, 1)" };
const HOME = { duration: 260, easing: "cubic-bezier(.32, .72, .3, 1)" };
const HIDE_MS = 2800; // a film that plays is left alone after so long
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

let safe = null;
/** The phone's own edges, measured once. */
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

/** The film of the picture that was tapped, made inside the tap itself: an iPhone lets one with sound start from there only. */
export function filmFromTap(slide) {
  aloudAgain();
  const link = { changed: () => {} };
  const film = makeFilm(slide, { onChange: () => link.changed() });
  film.ready();
  return { film, link };
}

/**
 * Opens it. `lightboxOf`: PhotoSwipe, loaded. `asks`: { about, actions, onAction, place, mark }. Returns { close({ home,
 * now }), more(slides), refresh() }. `onGone` once it has left the page.
 */
export function openPage(PhotoSwipe, slides, index, { once, asks, tapped, onGone }) {
  const calm = still();
  const root = () => pswp.element;
  const sourceOf = (slide) => ({
    ...(slide.type === "video" ? { type: "film", film: slide, msrc: slide.poster ?? slide.thumb ?? "" } : slide.mp4 ? { type: "loop", loop: slide.mp4, msrc: slide.thumb ?? "" } : { src: slide.src, msrc: slide.shown ?? slide.thumb ?? slide.src }),
    width: slide.width || 1080,
    height: slide.height || 1080,
    alt: slide.alt ?? "",
  });
  const dataSource = slides.map(sourceOf);
  let first = tapped;
  if (!first) aloudAgain();
  const area = () => ({ W: innerWidth, H: innerHeight, ...safeArea(), foot: footOf({ many: slides.length > 1 && !once }) });
  const pswp = new PhotoSwipe({
    dataSource,
    index,
    showHideAnimationType: "none",
    bgOpacity: 1,
    spacing: 0.06,
    loop: false,
    initialZoomLevel: "fit",
    secondaryZoomLevel: (zoom) => zoom.fit * nearOf({ w: zoom.elementSize.x * zoom.fit, h: zoom.elementSize.y * zoom.fit }, { W: innerWidth, H: innerHeight }),
    maxZoomLevel: (zoom) => zoom.fit * mostOf(zoom.fit),
    paddingFn: (_, data) => {
      const { y, h } = placeOf(data, area());
      return { top: y, bottom: innerHeight - y - h, left: 0, right: 0 };
    },
    closeOnVerticalDrag: true,
    arrowPrev: false,
    arrowNext: false,
    zoom: false,
    close: false,
    counter: false,
    tapAction: () => bare(),
    imageClickAction: () => bare(),
    bgClickAction: (_, event) => (event?.pointerType === "mouse" ? leave() : bare()),
    doubleTapAction: "zoom",
    errorMsg: "this one couldn’t open just now",
    mainClass: once ? "chat-viewer chat-viewer--once" : "chat-viewer",
  });

  // ---------- films ----------
  let line = null;
  const filmOf = (content) => content?.mmFilm ?? null;
  const onScreen = () => filmOf(pswp.currSlide?.content);
  const filmChanged = () => {
    line?.draw();
    if (onScreen()?.state() === "rest") root()?.removeAttribute("data-bare"); // (at its end everything comes back)
    rest();
  };
  if (first) first.link.changed = filmChanged;
  pswp.on("contentLoad", (event) => {
    const { content } = event;
    if (content.data.type === "film") {
      event.preventDefault();
      if (content.element) return;
      const mine = first && content.index === index;
      content.mmFilm = mine ? first.film : makeFilm(content.data.film, { onChange: filmChanged });
      if (mine) first = null;
      content.element = content.mmFilm.node;
      content.onLoaded();
    } else if (content.data.type === "loop") {
      // A GIF that's a small film: it plays by itself, without a sound or a button.
      event.preventDefault();
      const film = Object.assign(document.createElement("video"), { src: content.data.loop, poster: content.data.msrc, autoplay: !calm, loop: true, muted: true, playsInline: true });
      film.setAttribute("playsinline", "");
      content.element = film;
      content.state = "loading";
      film.addEventListener("loadeddata", () => content.onLoaded(), { once: true });
      film.addEventListener("error", () => content.onError(), { once: true });
    }
  });
  // (Said to have another shape than it has: it stands as it is, never small in a frame of the wrong one.)
  function shaped(content, picture, slide = content.slide) {
    const { data } = content, shape = shapeOf(data, { width: picture.naturalWidth, height: picture.naturalHeight });
    if (shape.width === (slide ?? data).width && shape.height === (slide ?? data).height) return;
    Object.assign(data, shape);
    Object.assign(content, shape);
    if (!slide) return;
    Object.assign(slide, shape);
    if (!slide.holderElement) return; // (not on the page yet: it's put there at this size)
    content.placeholder?.destroy();
    content.placeholder = undefined;
    slide.currZoomLevel = slide.zoomLevels.initial; // (else it only moves, and keeps its old size)
    slide.resize();
  }
  // (A film's by its first picture. One fetched ahead is here before its slide is.)
  const look = (content, slide) => {
    const picture = filmOf(content) ? content.element?.querySelector("img") : content.element;
    if (picture?.tagName !== "IMG") return;
    if (picture.naturalWidth) shaped(content, picture, slide);
    else picture.addEventListener("load", () => content.element && shaped(content, picture), { once: true });
  };
  pswp.on("slideInit", ({ slide }) => look(slide.content, slide));
  pswp.on("loadComplete", ({ slide, content }) => look(content, slide));
  pswp.addFilter("isContentZoomable", (can, content) => (filmOf(content) ? true : can));
  pswp.addFilter("useContentPlaceholder", (use, content) => (content.data.type === "film" ? true : use));
  for (const tap of ["tapAction", "doubleTapAction", "imageClickAction"]) pswp.on(tap, (event) => event.originalEvent?.target?.closest?.(".mm-player button") && event.preventDefault());
  pswp.on("appendHeavyContent", ({ slide }) => slide.isActive && filmOf(slide.content)?.begin());
  pswp.on("contentActivate", ({ content }) => {
    filmOf(content) && line?.draw();
    // (A GIF among them goes on when it's swiped to.)
    if (content?.element?.tagName === "VIDEO" && !calm) content.element.play?.()?.catch?.(() => {});
  });
  pswp.on("contentDeactivate", ({ content }) => filmOf(content)?.pause());
  pswp.on("contentDestroy", ({ content }) => (filmOf(content)?.destroy(), (content.mmFilm = null)));

  // ---------- what stands round it ----------
  const chrome = makeChrome({ slides, once, mark: asks.mark, onClose: () => leave(), onGo: (i) => turn(i), onAct: (id) => asks.act(id, pswp.currIndex) });
  const draw = () => chrome.draw(pswp.currIndex, asks.about(pswp.currIndex), asks.actions(pswp.currIndex));
  pswp.on("uiRegister", () =>
    pswp.ui.registerElement({
      name: "round",
      isButton: false,
      appendTo: "root",
      onInit: (holder) => {
        holder.append(chrome.node);
        if (slides.some((slide) => slide.type === "video")) {
          line = makeLine(onScreen);
          chrome.line.append(line.node);
          line.draw();
        }
      },
    }),
  );
  /** A small one was tapped: its picture comes in from its side as the open one goes out, however far apart they are. */
  function turn(i) {
    const by = i - pswp.currIndex, old = pswp.currSlide?.container, holder = pswp.currSlide?.holderElement;
    if (!by || leaving) return;
    if (calm || !old || !holder) return void pswp.goTo(i);
    if (Math.abs(by) === 1) return void pswp.mainScroll.moveIndexBy(by, true);
    const wide = innerWidth * 1.06 * Math.sign(by), copy = document.createElement("div");
    copy.className = "pv-out";
    copy.append(old.cloneNode(true));
    pswp.scrollWrap.prepend(copy);
    pswp.goTo(i);
    pswp.currSlide.holderElement.animate([{ translate: `${wide}px 0` }, { translate: "0 0" }], GROW);
    copy.animate([{ translate: "0 0" }, { translate: `${-wide}px 0` }], { ...GROW, fill: "forwards" }).finished.finally(() => copy.remove());
  }
  let resting = 0;
  let hidItself = false; // (they went while a film played: the next one has them again)
  /** Everything but the picture away, or back. */
  function bare(on = !root()?.hasAttribute("data-bare")) {
    if (chrome.shutMenu()) return;
    root()?.toggleAttribute("data-bare", on);
    hidItself = false;
    rest();
  }
  /** While a film plays the rest goes by itself after a moment (unless a finger is on something, or it's read out). */
  function rest() {
    clearTimeout(resting);
    if (onScreen()?.state() !== "play") return;
    resting = setTimeout(() => {
      if (chrome.hasMenu() || onScreen()?.state() !== "play" || chrome.node.querySelector(".mm-line[data-held], [data-keys] :focus-visible") || root()?.hasAttribute("data-bare")) return;
      root()?.setAttribute("data-bare", "");
      hidItself = true;
    }, HIDE_MS);
  }
  chrome.node.addEventListener("pointerdown", rest);
  // (The ring round a button is for a keyboard; VoiceOver draws its own.)
  const byKeys = (event) => root()?.toggleAttribute("data-keys", event.type === "keydown");
  pswp.on("bindEvents", () => pswp.events.add(document, "keydown pointerdown", byKeys)); // (gone with it)
  pswp.on("keydown", ({ originalEvent: event }) => event.key === " " && onScreen() && !event.target.closest?.("button") && (event.preventDefault(), onScreen().toggle()));

  // ---------- its place on the page ----------
  const hide = makeAway(); // (the tile whose picture is up here is empty down there)
  const wrap = () => pswp.currSlide?.container;
  /** How the slide's own box stands when its picture covers the tile `t`, cut to it: { transform, clipPath }. */
  function over(t) {
    const slide = pswp.currSlide, unit = slide.currentResolution || slide.zoomLevels.initial;
    const [w, h] = [slide.width * unit, slide.height * unit], W = wrap().clientWidth;
    const scale = Math.max(t.w / w, t.h / h), [cx, cy] = [(w - t.w / scale) / 2, (h - t.h / scale) / 2];
    return {
      transform: `translate3d(${t.x - cx * scale}px, ${t.y - cy * scale}px, 0) scale3d(${scale}, ${scale}, 1)`,
      clipPath: `inset(${cy}px ${W - (w - cx)}px ${-(h - cy)}px ${cx}px round ${t.r / scale}px)`,
    };
  }
  /** … and as it stands now, whole. */
  function whole() {
    const slide = pswp.currSlide, unit = slide.currentResolution || slide.zoomLevels.initial;
    return { transform: wrap().style.transform, clipPath: `inset(0px ${wrap().clientWidth - slide.width * unit}px ${-slide.height * unit}px 0px round 0px)` };
  }
  function comeIn() {
    const element = asks.place(index), from = calm ? null : tileOf(element);
    // (Opened from a page that lies over everything, our road: over that, and the island over both.)
    let high = false;
    for (let node = element; node?.parentElement && !high; node = node.parentElement) high = Number(getComputedStyle(node).zIndex) > 100000;
    document.documentElement.toggleAttribute("data-pv-high", high);
    chrome.node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: calm ? 160 : 220, delay: from ? 130 : 0, fill: "backwards" });
    pswp.bg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: calm ? 160 : 240, easing: "linear" });
    if (from) wrap().animate([over(from), whole()], GROW);
    else pswp.scrollWrap.animate(calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: "scale(.94)" }, { opacity: 1, transform: "none" }], { duration: calm ? 160 : 240, easing: GROW.easing });
    hide(element);
  }

  let leaving = false;
  /** Off the page. (PhotoSwipe's own way out would first ask `close`, which is ours.) */
  let dead = false;
  function end() {
    if (dead) return;
    dead = true;
    document.documentElement.removeAttribute("data-pv-high");
    pswp.isDestroying = true;
    pswp.destroy();
  }
  /** Goes: back into its tile (`home`), or simply away. */
  function leave({ home = true, now = false } = {}) {
    if (now) return end();
    if (leaving) return undefined;
    leaving = true;
    onScreen()?.pause();
    chrome.shutMenu();
    pswp.animations.stopAll();
    root().setAttribute("data-leaving", "");
    const to = home && !calm ? tileOf(asks.place(pswp.currIndex)) : null;
    const dark = pswp.bgOpacity ?? 1;
    const gone = [pswp.bg.animate([{ opacity: dark }, { opacity: 0 }], { duration: to ? 220 : 180, easing: "linear", fill: "forwards" })];
    if (to) gone.push(wrap().animate([whole(), over(to)], { ...HOME, fill: "forwards" }));
    else {
      const by = pswp.currSlide.pan.y - pswp.currSlide.bounds.center.y;
      gone.push(pswp.scrollWrap.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: calm ? "none" : by ? `translateY(${Math.sign(by) * 90}px)` : "scale(.95)" }], { duration: 180, easing: "ease-in", fill: "forwards" }));
    }
    return Promise.allSettled(gone.map((one) => one.finished)).then(() => (hide(null), end()));
  }
  pswp.close = () => leave();

  // ---------- pulled up or down ----------
  let grip = null;
  pswp.on("verticalDrag", (event) => {
    event.preventDefault();
    const { p1, startP1 } = pswp.gestures, slide = pswp.currSlide;
    grip ??= { x: slide.pan.x, y: slide.pan.y, last: [] };
    const by = p1.y - startP1.y;
    grip.by = by;
    grip.last.push([performance.now(), p1.y]);
    if (grip.last.length > 6) grip.last.shift();
    slide.pan.x = grip.x + (p1.x - startP1.x);
    slide.pan.y = grip.y + by;
    pswp.applyBgOpacity(Math.min(0.999, darkOf(by, innerHeight)));
    slide.applyCurrentZoomPan();
    root().setAttribute("data-pull", "");
  });
  pswp.on("pointerUp", () => {
    if (!grip) return;
    const { by, last } = grip, [t0, y0] = last[0], [t1, y1] = last.at(-1);
    const speed = t1 > t0 && performance.now() - t1 < 80 ? ((y1 - y0) / (t1 - t0)) * 1000 : 0;
    grip = null;
    if (letsGo(by, speed)) return void leave();
    root().removeAttribute("data-pull"); // (PhotoSwipe lets it swing back into its place)
  });

  pswp.on("change", () => {
    if (!pswp.isOpen && !pswp.currSlide) return;
    if (hidItself) bare(false);
    draw();
    line?.draw();
    rest();
    if (leaving) return;
    bringNear(asks.place(pswp.currIndex));
    hide(asks.place(pswp.currIndex));
  });
  pswp.on("destroy", () => {
    clearTimeout(resting);
    line?.stop();
    first?.film.destroy();
    hide(null);
    onGone();
  });
  pswp.init();
  draw();
  comeIn();
  return {
    close: leave,
    refresh: () => !leaving && pswp.currSlide && draw(),
    more(some) {
      const from = dataSource.length;
      slides.push(...some);
      dataSource.push(...some.map(sourceOf));
      pswp.refreshSlideContent(from);
      draw();
    },
  };
}
