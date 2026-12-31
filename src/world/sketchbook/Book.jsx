// The open book that can be leafed through (round 11): theirs on the left, mine on the right, the newest spread first and the
// older ones behind it. A swipe over it, or a tap on a corner, turns one page (useTurning.js); on the newest spread the right
// corner turns up a fresh one, and that's the canvas. The pictures are painted once (art.jsx); at rest nothing here moves.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePicture } from "../play/games/_solo/paint.jsx";
import { Layer, PlainBook, useBookArt, useTurnArt, useWide } from "./art.jsx";
import { CurlArt } from "./bookArt.jsx";
import { useTurning } from "./useTurning.js";

/** The first letter of a name, whatever it's written in; a heart where there's none yet. */
export function initialOf(name) {
  const [first] = String(name ?? "").trim().match(/\p{Extended_Pictographic}|\p{L}\p{M}*|\p{N}/u) ?? [];
  return first ? first.toLowerCase() : "♡";
}

/**
 * `spreads`: how many there are; `at`, `onAt(i)`: the open one. `page(side, i)`: what lies on that page. `initials`: [mine,
 * theirs]. `onFresh()`: a fresh page was turned up (null: there's one lying there already). `covered`: the canvas is over it;
 * `used`: and something was drawn there.
 */
export default function Book({ spreads, at, onAt, page, initials = null, onFresh = null, covered = false, used = false, children }) {
  const root = useRef(null);
  const wide = useWide(root);
  const art = useBookArt(wide);
  // The neighbours wait behind the open spread once the page has long come to rest, or as a finger begins to turn.
  const [near, setNear] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setNear(true), 3200);
    return () => clearTimeout(timer);
  }, []);
  const turning = useTurnArt(near ? wide : 0);
  const [asked, setAsked] = useState(0); // how often a fresh page was turned up
  const can = (way) => (way > 0 ? at < spreads - 1 : at > 0 || Boolean(onFresh));
  const { hold, turn, settle, undo } = useTurning({
    root, at, can,
    fresh: (way) => way < 0 && at === 0,
    onNear: () => setNear(true),
    onTurned: (way) => (way < 0 && at === 0 ? (setAsked((n) => n + 1), onFresh?.()) : onAt(at + way)),
  });
  // The canvas came out of the fresh page. With something drawn on it the book lies open behind it as it did, and shows that;
  // with nothing, the fresh page is still there as the canvas goes back into it, and then it's turned back.
  useLayoutEffect(() => {
    if (used) settle();
  }, [used, settle]);
  const was = useRef(covered);
  useEffect(() => {
    const closed = was.current && !covered;
    was.current = covered;
    if (covered) return undefined;
    const timer = setTimeout(undo, closed ? 160 : 3000);
    return () => clearTimeout(timer);
  }, [covered, undo, asked]);

  const open = [at];
  if (near) for (const i of [at - 1, at + 1]) if (i >= 0 ? i < spreads : onFresh) open.push(i);
  open.sort((a, b) => a - b);
  const face = (side, i) => (
    <div key={`${side}:${i}`} className="sb-face" data-face={`${side}:${i}`} data-side={side} data-on={i === at ? "" : undefined} data-curl={(side === "left" ? i < spreads - 1 : i > 0 || onFresh) ? "" : undefined} aria-hidden={i === at ? undefined : true}>
      {art[side] && <img className="sb-leafpaper" src={art[side]} alt="" draggable="false" />}
      {i >= 0 && page(side, i)}
      {turning.bend[side] && <img className="sb-bend" src={turning.bend[side]} alt="" draggable="false" />}
    </div>
  );
  return (
    <div ref={root} className="book" data-painted={art.ready ? "" : undefined} {...hold}>
      {!art.ready && <PlainBook dark={art.dark} />}
      <Layer is="base" src={art.base} />
      {initials && <span className="sb-initials" aria-hidden="true">{initials[0]}<i>♥</i>{initials[1]}</span>}
      {open.map((i) => face("left", i))}
      {open.map((i) => face("right", i))}
      {["left", "right"].map((side) => turning.cast[side] && <img key={side} className="sb-cast" data-side={side} src={turning.cast[side]} alt="" draggable="false" />)}
      <Layer is="thread" src={art.thread} />
      {at < spreads - 1 && <Corner side="left" wide={wide} dark={art.dark} label="older pages" onTurn={() => turn(1)} />}
      {(at > 0 || onFresh) && <Corner key={at ? "on" : "fresh"} side="right" mark={at ? "on" : "fresh"} wide={wide} dark={art.dark} label={at ? "newer pages" : "a fresh page"} onTurn={() => turn(-1)} />}
      {children}
    </div>
  );
}

const CURL = [-3, -3, 51, 51];
/** A corner that has rolled up by itself: that's where one takes hold of a page. */
function Corner({ side, mark = "on", wide, dark, label, onTurn }) {
  const url = usePicture(`sb-curl:${mark}:${dark ? "dark" : "light"}`, <CurlArt dark={dark} mark={mark} />, CURL, (51 / 344) * wide);
  if (!url) return null;
  return (
    <button type="button" className="sb-corner" data-side={side} aria-label={label} onClick={onTurn}>
      <img src={url} alt="" draggable="false" />
    </button>
  );
}
