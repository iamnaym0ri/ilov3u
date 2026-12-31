// The open book as the sketchbook's pages show it: bookArt.jsx painted once into pictures (_solo/paint.jsx), and until they're
// there, or where nobody waits for them, the same book in a few plain colours, so nothing ever stands empty.
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePicture } from "../play/games/_solo/paint.jsx";
import { BOX, BendArt, BookBase, CastArt, PAGE_BOX, PageArt, THREAD_BOX, ThreadArt, WIDE, inksOf } from "./bookArt.jsx";
import "./book.css";

// ---------- light or dark ----------
const isNight = () => document.documentElement.dataset.scheme === "dark";
const hear = (fn) => {
  const watcher = new MutationObserver(fn);
  watcher.observe(document.documentElement, { attributes: true, attributeFilter: ["data-scheme"] });
  return () => watcher.disconnect();
};
export const useNight = () => useSyncExternalStore(hear, isNight, () => false);

/** How wide a node is on the page, in whole points; 0 until it's known. */
export function useWide(ref) {
  const [wide, setWide] = useState(0);
  useLayoutEffect(() => {
    const measure = () => ref.current?.offsetWidth && setWide(ref.current.offsetWidth);
    measure();
    const watcher = new ResizeObserver(measure);
    watcher.observe(ref.current);
    return () => watcher.disconnect();
  }, [ref]);
  return wide;
}

const SOON = { soon: true };
/** The book's pictures for a book `wide` points wide: { base, left, right, thread } (addresses, once `ready`). */
export function useBookArt(wide) {
  const dark = useNight();
  const on = dark ? "dark" : "light";
  const k = wide / WIDE;
  const art = {
    base: usePicture(`sb-base:${on}`, <BookBase dark={dark} />, BOX, BOX[2] * k, SOON),
    left: usePicture(`sb-left:${on}`, <PageArt side="left" dark={dark} />, PAGE_BOX.left, PAGE_BOX.left[2] * k, SOON),
    right: usePicture(`sb-right:${on}`, <PageArt side="right" dark={dark} />, PAGE_BOX.right, PAGE_BOX.right[2] * k, SOON),
    thread: usePicture(`sb-thread:${on}`, <ThreadArt dark={dark} />, THREAD_BOX, THREAD_BOX[2] * k, SOON),
  };
  // All of it at once, or the plain one: never half a book.
  return art.base && art.left && art.right && art.thread ? { dark, ready: true, ...art } : { dark, ready: false };
}
/** What only a turning page needs, painted when somebody may turn one (`wide` is 0 until then). */
export const useTurnArt = (wide) => {
  const w = PAGE_BOX.left[2] * (wide / WIDE);
  return {
    bend: { left: usePicture("sb-bend:left", <BendArt side="left" />, PAGE_BOX.left, w), right: usePicture("sb-bend:right", <BendArt side="right" />, PAGE_BOX.right, w) },
    cast: { left: usePicture("sb-cast:left", <CastArt side="left" />, PAGE_BOX.left, w), right: usePicture("sb-cast:right", <CastArt side="right" />, PAGE_BOX.right, w) },
  };
};

/** The same book in plain colours: there with the page itself. */
export function PlainBook({ dark = false }) {
  const c = inksOf(dark);
  return (
    <svg className="sb-plain" viewBox="0 0 344 226" aria-hidden="true">
      <rect x="0" y="3" width="344" height="223" rx="9" fill={c.deep} />
      <rect width="344" height="222" rx="8.5" fill={c.case} />
      <path d="M12 9.500C48 9 84 7 118 7C143 6.500 161 9.500 172 16.500C183 9.500 201 6.500 226 7C260 7 296 9 332 9.500V214C296 214 260 212 226 211C201 210 183 214 172 219C161 214 143 210 118 211C84 212 48 214 12 214Z" fill={c.under} />
      <path d="M12 9.500C48 9 84 7 118 7C143 6.500 161 9.500 172 16.500C183 9.500 201 6.500 226 7C260 7 296 9 332 9.500V206.500C296 206 260 204 226 203.500C201 203 183 206.500 172 213.500C161 206.500 143 203 118 203.500C84 204 48 206 12 206.500Z" fill={c.paper} />
      <path d="M172 16.500C161 9.500 150 7.500 140 7V203.500C150 203.500 161 206.500 172 213.500Z" fill={c.fold} opacity="0.12" />
    </svg>
  );
}

const Layer = ({ is, src, nodeRef }) => (src ? <img ref={nodeRef} className="sb-print" data-is={is} src={src} alt="" draggable="false" /> : null);
export { Layer };

/** The whole open book, nothing on its pages: fills its `.book`. */
export function BookArt() {
  const box = useRef(null);
  const art = useBookArt(useWide(box));
  return (
    <span ref={box} className="sb-art" aria-hidden="true">
      {!art.ready && <PlainBook dark={art.dark} />}
      <Layer is="base" src={art.base} />
      <Layer is="left" src={art.left} />
      <Layer is="right" src={art.right} />
      <Layer is="thread" src={art.thread} />
    </span>
  );
}
/** (The pencil is in its loop now, in the book's own picture; world/draw/ScreenDrawing.jsx still asks for it.) */
export const BookPencil = () => null;
