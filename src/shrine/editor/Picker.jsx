// Choosing one of many (round 2): a strip that slides with the phone's own momentum and settles softly, small
// words for the kinds of thing in it, and, from the button at its end, all of them at once in a grid. A tap
// chooses: the ring travels there, the strip brings it to the middle, and the shrine above has it already.
// What's in the strip flies to its place in the grid and back, so it's never two different lists.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { haptic } from "../../lib/native.js";
import { EASE, TIME } from "../../shared/edit/motion.js";
import { PlusMark, plusSaid } from "../../world/plus/gate.jsx";
import { Chips, Icon, still, useToolGlide } from "./parts.jsx";

/** One choice. What it looks like is only drawn once it's near the screen (there are up to thirty, some of them busy). */
function Choice({ item, on, mark, near, render, onPick, eye }) {
  const node = useRef(null);
  const [seen, setSeen] = useState(near);
  useEffect(() => {
    if (seen || !eye.current) return undefined;
    return eye.current(node.current, () => setSeen(true));
  }, [seen, eye]);
  return (
    <button ref={node} type="button" role="radio" aria-checked={on} aria-label={`${item.say ?? item.label}${plusSaid(mark)}`} className="choice" data-key={item.key} data-new={item.fresh || undefined} onClick={() => onPick(item)}>
      <span className="choice__plate">
        {(seen || near) && <span className="choice__look">{render(item)}</span>}
        {item.fresh && (
          <i className="choice__plus" aria-hidden="true">
            <Icon name="plus" />
          </i>
        )}
      </span>
      <span className="choice__name" aria-hidden="true">
        {item.label}
      </span>
      {mark && <PlusMark />}
    </button>
  );
}

/** Tells each choice when it comes near: one observer for the whole list. */
function useEye(root, key) {
  const eye = useRef(null);
  const waiting = useRef(new Map());
  if (!eye.current)
    eye.current = (node, seen) => {
      waiting.current.set(node, seen);
      eye.watch?.observe(node);
      return () => {
        waiting.current.delete(node);
        eye.watch?.unobserve(node);
      };
    };
  useLayoutEffect(() => {
    if (typeof IntersectionObserver === "undefined") {
      for (const seen of waiting.current.values()) seen();
      return undefined;
    }
    eye.watch = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) waiting.current.get(entry.target)?.();
      },
      { root: root.current, rootMargin: "240px" },
    );
    for (const node of waiting.current.keys()) eye.watch.observe(node);
    return () => eye.watch.disconnect();
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return eye;
}

const plateOf = (root, key) => root?.querySelector(`.choice[data-key="${CSS.escape(key)}"] .choice__plate`);
const placeIn = (root, node) => {
  let x = 0;
  let y = 0;
  for (let at = node; at && at !== root; at = at.offsetParent) {
    x += at.offsetLeft;
    y += at.offsetTop;
  }
  return { x, y };
};

/** Where a kind begins: at its words, or at its first thing. */
const startOf = (root, part) => placeIn(root, part.querySelector("h4") ?? part.querySelector(".choice"));

/**
 * `groups`: `[{ key, label, items: [{ key, label, say?, fresh? }] }]` (one group: no words over it). `render(item)`
 * draws what a choice looks like, `width` by `height` px of plate. `open`, `setOpen`: all of them at once.
 * `more`: `{ key, label, onPick }`, one more word at the end of the row that leads somewhere else; `begin`: the kind
 * it opens at, instead of at the chosen one. `shutOnPick`: a choice in the grid leads somewhere (a pin to write on),
 * so the grid goes back to its strip with it. `marks(item)`: it comes with plus, and wears the small star.
 */
export function Picker({ groups, value, onPick, render, width, height, label, open = false, setOpen = null, className = "", more = null, begin = null, shutOnPick = false, marks = null }) {
  const root = useRef(null);
  const list = useRef(null); // what scrolls
  const inner = useRef(null); // what's in it
  const ring = useRef(null);
  const glide = useToolGlide();
  const items = useMemo(() => groups.flatMap((group) => group.items), [groups]);
  const index = items.findIndex((item) => item.key === value);
  const [kind, setKind] = useState(() => begin ?? groups.find((g) => g.items.some((i) => i.key === value))?.key ?? groups[0]?.key);
  const eye = useEye(list, open);
  const many = groups.length > 1;
  const runsOn = many && groups.some((group) => group.items.length < 3); // (too few of a kind for a row of its own)

  const going = useRef(0); // until when it scrolls by itself
  const first = useRef(true);

  // ---------- the ring ----------
  const ringAt = useRef(null);
  const setRing = useCallback((key, jump) => {
    const node = ring.current;
    const plate = key === undefined || key === null ? null : plateOf(inner.current, key);
    if (!node) return;
    if (!plate) return void ((node.style.opacity = "0"), (ringAt.current = null));
    const { x, y } = placeIn(inner.current, plate);
    // (Straight there the first time: its own motion is given back once that has been drawn.)
    const quiet = jump || ringAt.current === null;
    if (quiet) node.style.transition = "none";
    else node.style.transition = "";
    Object.assign(node.style, { opacity: "1", width: `${plate.offsetWidth}px`, height: `${plate.offsetHeight}px`, transform: `translate3d(${x}px, ${y}px, 0)` });
    ringAt.current = key;
  }, []);

  /** Brings a choice to the middle of the strip (or into sight in the grid). */
  const bring = useCallback(
    (key, smooth) => {
      const node = list.current;
      const plate = plateOf(inner.current, key);
      if (!node || !plate) return;
      const { x, y } = placeIn(inner.current, plate);
      const how = smooth && !still() ? "smooth" : "instant";
      if (!open) node.scrollTo({ left: x - (node.clientWidth - plate.offsetWidth) / 2, behavior: how });
      else if (y < node.scrollTop + 28 || y + plate.offsetHeight + 24 > node.scrollTop + node.clientHeight) node.scrollTo({ top: y - (node.clientHeight - plate.offsetHeight) / 2, behavior: how });
    },
    [open],
  );

  // ---------- strip and grid: the same things, in other places ----------
  const from = useRef(null); // where each was on the screen, as the other one opened
  const turn = (quiet = false) => {
    if (quiet !== true) haptic("light");
    const view = list.current.getBoundingClientRect();
    from.current = new Map(
      [...inner.current.querySelectorAll(".choice")]
        .map((node) => [node.dataset.key, node.querySelector(".choice__plate").getBoundingClientRect()])
        .filter(([, box]) => box.right > view.left - 20 && box.left < view.right + 20 && box.bottom > view.top - 20 && box.top < view.bottom + 20),
    );
    setOpen(!open);
  };
  useLayoutEffect(() => {
    going.current = performance.now() + 500; // (it goes to the chosen one by itself: the words stay with that)
    setRing(value, true);
    if (begin && !open && first.current) goTo(begin, "instant");
    else bring(value, false);
    const were = from.current;
    from.current = null;
    if (!were || still()) return;
    // (The panel starts its glide first: from here on everything is measured where it's really drawn.)
    glide?.now();
    const view = list.current.getBoundingClientRect();
    let n = 0;
    for (const node of inner.current.querySelectorAll(".choice")) {
      const box = node.querySelector(".choice__plate").getBoundingClientRect();
      if (box.bottom < view.top - 40 || box.top > view.bottom + 200 || box.right < view.left - 40 || box.left > view.right + 40) continue;
      const was = were.get(node.dataset.key);
      if (was) {
        const to = { x: was.left + was.width / 2 - (box.left + box.width / 2), y: was.top + was.height / 2 - (box.top + box.height / 2), s: was.width / box.width };
        const move = node.animate([{ transform: `translate3d(${to.x}px, ${to.y}px, 0) scale(${to.s})` }, { transform: "none" }], { duration: TIME.panel, easing: EASE.go });
        node.style.zIndex = "1";
        move.onfinish = () => (node.style.zIndex = "");
      } else node.animate([{ opacity: 0, transform: "scale(.9)" }, { opacity: 1, transform: "none" }], { duration: TIME.small, delay: 60 + Math.min(6, n++) * 32, easing: EASE.go, fill: "backwards" });
    }
    ring.current.animate([{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1 }], { duration: TIME.panel });
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // Chosen here or elsewhere ("undo"): the ring goes there and the strip follows.
  useLayoutEffect(() => {
    if (first.current) return void (first.current = false);
    going.current = performance.now() + 700;
    setKind(groups.find((g) => g.items.some((i) => i.key === value))?.key ?? groups[0]?.key);
    setRing(value, false);
    bring(value, true);
  }, [value, items.length]); // eslint-disable-line react-hooks/exhaustive-deps
  // (The faces and the pictures may still come and change a width; a turned phone does.)
  useEffect(() => {
    if (typeof ResizeObserver === "undefined") return undefined;
    let told = false;
    const watch = new ResizeObserver(() => (told ? ringAt.current !== null && setRing(ringAt.current, true) : (told = true)));
    watch.observe(inner.current);
    return () => watch.disconnect();
  }, [open, setRing]);

  const pick = (item) => {
    haptic("selection");
    if (open && shutOnPick) {
      turn(true);
      onPick(item.key);
      return;
    }
    // At once, before anything above is drawn again.
    if (onPick(item.key) !== false) setRing(item.key, false);
  };

  // ---------- the words over it follow what's in sight; a tap on one goes there ----------
  const frame = useRef(0);
  const look = () => {
    frame.current = 0;
    const node = list.current;
    if (!node || !many || performance.now() < going.current) return;
    const edge = open ? node.scrollTop + 60 : node.scrollLeft + node.clientWidth * 0.42;
    const end = open ? node.scrollTop + node.clientHeight >= node.scrollHeight - 4 : node.scrollLeft + node.clientWidth >= node.scrollWidth - 4;
    let now = groups[0].key;
    for (const part of inner.current.querySelectorAll("[data-group]")) if (startOf(inner.current, part)[open ? "y" : "x"] <= edge) now = part.dataset.group;
    if (end && !open) now = groups[groups.length - 1].key;
    setKind(now);
  };
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  function goTo(key, how = still() ? "instant" : "smooth") {
    if (how === "smooth") haptic("selection");
    setKind(key);
    going.current = performance.now() + 700;
    const part = inner.current.querySelector(`[data-group="${key}"]`);
    const { x, y } = startOf(inner.current, part);
    list.current.scrollTo({ ...(open ? { top: Math.max(0, y - 8) } : { left: x - 16 }), behavior: how });
  }

  return (
    <div ref={root} className={`picker ${className}`} data-open={open || undefined} data-runs-on={runsOn || undefined} style={{ "--w": `${width}px`, "--h": `${height}px` }}>
      {(many || setOpen) && (
        <div className="picker__bar">
          {many ? <Chips items={more ? [...groups, more] : groups} value={kind} onPick={(key) => (key === more?.key ? more.onPick() : goTo(key))} label={`kinds of ${label}`} /> : <span />}
          {setOpen && (
            <button type="button" className="picker__all" aria-expanded={open} aria-label={open ? "back to one row" : `see every ${label}`} onClick={turn}>
              <span data-on={!open || undefined}>
                <Icon name="grid" />
              </span>
              <span data-on={open || undefined}>
                <Icon name="less" />
              </span>
            </button>
          )}
        </div>
      )}
      <div ref={list} className={open ? "picker__grid" : "picker__row"} role="radiogroup" aria-label={label} data-scrolls={open || undefined} onScroll={() => (frame.current ||= requestAnimationFrame(look))} onPointerDown={() => (going.current = 0)}>
        <div ref={inner} className="picker__in">
          <i ref={ring} className="picker__ring" aria-hidden="true" />
          {groups.map((group) => (
            <div key={group.key} className="picker__group" data-group={group.key}>
              {open && many && !runsOn && <h4>{group.label}</h4>}
              <div className="picker__cells">
                {group.items.map((item) => (
                  <Choice key={item.key} item={item} on={item.key === value} mark={marks?.(item) || undefined} near={Math.abs(items.indexOf(item) - Math.max(0, index)) < 5} render={render} onPick={pick} eye={eye} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
