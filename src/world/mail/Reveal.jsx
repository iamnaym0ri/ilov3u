import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CARRY, LEAVE, MOVE, again, atRest, bezier, during, glide, lift, mix, putBack, rectOf, reducedMotion, sampled, thrown, together } from "./flight.js";

export { rectOf, reducedMotion } from "./flight.js";

// The middle-of-the-screen moment for the notes & letters section: a jar note, a little note or a letter
// comes up from where it was lying, opens over a quiet cream veil, and its reactions fade in underneath.
// A tap outside, a swipe down, the x or Escape send it home the way it came. Nothing behind it scrolls,
// and the iPhone's edge swipe pauses while it's open (like the play hub's game sheet).
//
// RevealLayer is the stage (portalled to <body>: the content column is its own stacking context). What
// lies on it knows its own way home: it says so with useLeaving(), and the stage waits for it. FoldCard is one
// folded paper; notes and letters have their envelope (EnvelopeScene.jsx).

/** Tells the iPhone app to pause its edge swipe-back while the reveal is open (if the build supports it). */
function setSwipeBack(enabled) {
  try {
    window.webkit?.messageHandlers?.appSwipeBack?.postMessage(enabled);
  } catch {
    // Older builds have no such handler; the swipe then goes back as usual.
  }
}

const EXIT_MS = 220;
const SWIPE_CLOSE = 110;
const Leaving = createContext(null);

/**
 * `leave(pull)` starts the way home and says how long it takes: ms, or `{ ms, clear, held }` with when the veil lifts
 * (`[delay, duration]`). `pull`: how far down a finger has the stage, and how fast; it finds its way back, unless the
 * paper takes that along itself (`held`). The newest one mounted is asked.
 */
export function useLeaving(leave) {
  const stage = useContext(Leaving);
  const latest = useRef(leave);
  latest.current = leave;
  useEffect(() => {
    if (!stage) return undefined;
    const ask = (pull) => latest.current?.(pull);
    stage.add(ask);
    return () => stage.delete(ask);
  }, [stage]);
}

/**
 * The stage. `open` mounts it; closing plays the way home before it unmounts (the last children stay
 * on screen meanwhile). `children` fill a column: the paper(s), then what's under them.
 */
export function RevealLayer({ open, onClose, label, kind = "note", children }) {
  const [mounted, setMounted] = useState(open);
  const [exit, setExit] = useState(false);
  const last = useRef(children);
  const root = useRef(null);
  const stage = useRef(null);
  const veil = useRef(null);
  const cross = useRef(null);
  const pulled = useRef(null); // { y, v }: how far down a finger has it, and how fast
  const going = useRef([]); // the stage's own part of the way home
  const leaving = useRef(null);
  leaving.current ??= new Set();
  const close = useRef(onClose);
  close.current = onClose;
  // (Its kind too: it says how wide the papers are, and they mustn't change on their way home.)
  const lastKind = useRef(kind);
  if (open) {
    last.current = children;
    lastKind.current = kind;
  }

  useEffect(() => {
    if (open) {
      setMounted(true);
      setExit(false);
      // Opened again before the last one had gone: no leftover drag, no veil half lifted.
      for (const motion of going.current.splice(0)) motion.cancel();
      pulled.current = null;
      if (stage.current) stage.current.style.transform = "";
      if (veil.current) veil.current.style.opacity = "";
      return undefined;
    }
    if (!mounted) return undefined;
    const calm = reducedMotion();
    // A finger that had pulled it down lets it go: it finds its way home from there, with the speed it had.
    const pull = pulled.current;
    pulled.current = null;
    if (stage.current) stage.current.style.transition = "none";
    const said = calm ? [] : [...leaving.current].map((ask) => ask(pull) ?? 0).map((answer) => (typeof answer === "number" ? { ms: answer } : answer));
    const ms = calm ? 160 : Math.max(EXIT_MS, ...said.map((answer) => answer.ms));
    if (!calm) {
      const [delay, duration] = said.find((answer) => answer.clear)?.clear ?? [ms * 0.36, ms * 0.6];
      // Closed before it was all there, the veil and the x go from where they are.
      const away = (node, timing) => node && going.current.push(node.animate([{ opacity: getComputedStyle(node).opacity }, { opacity: 0 }], { easing: "ease-in-out", fill: "both", ...timing }));
      away(veil.current, { delay, duration });
      away(cross.current, { duration: 140 });
      if (pull && stage.current && !said.some((answer) => answer.held)) {
        stage.current.style.transform = "";
        const back = glide(pull.y, 0, 420, { v: pull.v });
        const down = stage.current.animate(sampled(420, (t) => ({ transform: `translate3d(0, ${back(t).at.toFixed(2)}px, 0)` }), 14), { duration: 420, easing: "linear" });
        down.currentTime = 1000 / 60; // (or it would stand still for a frame)
        going.current.push(down);
      }
    }
    setExit(true);
    const timer = setTimeout(() => {
      setMounted(false);
      setExit(false);
    }, ms);
    return () => clearTimeout(timer);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // While it's up: nothing behind scrolls, the edge swipe pauses, Escape and a tap on the current
  // tab close it, and focus moves in (and back to where it was afterwards).
  useEffect(() => {
    if (!mounted) return undefined;
    const html = document.documentElement;
    html.classList.add("mail-reveal-open");
    setSwipeBack(false);
    const previous = document.activeElement;
    root.current?.focus({ preventScroll: true });
    const onKey = (event) => {
      // A writing sheet (over the reveal) takes its own Escape first.
      if (event.key === "Escape" && !document.querySelector(".edit-sheet")) close.current?.();
    };
    const onReselect = () => close.current?.();
    document.addEventListener("keydown", onKey);
    document.addEventListener("app:tab-reselect", onReselect);
    return () => {
      html.classList.remove("mail-reveal-open");
      setSwipeBack(true);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("app:tab-reselect", onReselect);
      previous?.focus?.({ preventScroll: true });
    };
  }, [mounted]);

  // Swipe down to close: the paper follows the finger (unless they're scrolling a long letter that
  // isn't at its top), the veil lightens, and a long or quick enough pull lets it go.
  useEffect(() => {
    const element = root.current;
    if (!mounted || !element) return undefined;
    let start = null;
    const setDrag = (y, animate, v = 0) => {
      const node = stage.current;
      if (!node) return;
      node.style.transition = animate ? "transform 320ms cubic-bezier(0.22, 1, 0.36, 1)" : "none";
      node.style.transform = y ? `translate3d(0, ${y}px, 0)` : "";
      pulled.current = y ? { y, v } : null;
      if (veil.current) {
        veil.current.style.transition = animate ? "opacity 320ms cubic-bezier(0.22, 1, 0.36, 1)" : "none";
        veil.current.style.opacity = y ? String(Math.max(0.35, 1 - y / 480)) : "";
      }
    };
    const down = (event) => {
      if (event.touches.length !== 1) {
        start = null;
        return;
      }
      const scroller = event.target.closest?.(".reveal-scroll");
      start = { y: event.touches[0].clientY, t: performance.now(), scroller, dragging: false, last: 0, at: performance.now(), v: 0 };
    };
    const move = (event) => {
      if (!start) return;
      const dy = event.touches[0].clientY - start.y;
      const scrollable = start.scroller && start.scroller.scrollHeight > start.scroller.clientHeight + 1;
      if (!start.dragging) {
        if (scrollable && (start.scroller.scrollTop > 0 || dy < 0)) return; // their scroll, not ours
        if (event.target.closest?.(".reaction-bar__tray")) return;
        if (dy > 6) start.dragging = true;
        else {
          // Nothing behind the reveal may scroll.
          if (!scrollable && event.cancelable) event.preventDefault();
          return;
        }
      }
      if (event.cancelable) event.preventDefault();
      const now = performance.now();
      start.v = mix(start.v, (dy - start.last) / Math.max(1, now - start.at), 0.6);
      start.last = dy;
      start.at = now;
      setDrag(dy > 0 ? dy : dy / 4, false, dy > 0 ? start.v : 0);
    };
    const up = () => {
      if (!start) return;
      const { dragging, last: dy, t, at } = start;
      start = null;
      if (!dragging) return;
      const speed = dy / Math.max(1, performance.now() - t);
      if (dy > SWIPE_CLOSE || (dy > 36 && speed > 0.55)) {
        // (A finger that rested before it let go had no speed left.)
        if (pulled.current && performance.now() - at > 90) pulled.current.v = 0;
        close.current?.();
      }
      else setDrag(0, true);
    };
    element.addEventListener("touchstart", down, { passive: true });
    element.addEventListener("touchmove", move, { passive: false });
    element.addEventListener("touchend", up);
    element.addEventListener("touchcancel", up);
    return () => {
      element.removeEventListener("touchstart", down);
      element.removeEventListener("touchmove", move);
      element.removeEventListener("touchend", up);
      element.removeEventListener("touchcancel", up);
    };
  }, [mounted]);

  if (!mounted) return null;
  return createPortal(
    <div
      ref={root}
      className="mail-reveal"
      data-kind={open ? kind : lastKind.current}
      data-exit={exit || undefined}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      tabIndex={-1}
      onClick={(event) => {
        // A tap anywhere that isn't the paper or one of its buttons sends it home.
        if (exit) return;
        if (event.target.closest?.(".reveal-card, .nv-scene, .mail-reveal__after > *, .mail-reveal__ghost, button, a, input, textarea")) return;
        onClose?.();
      }}
    >
      <div ref={veil} className="mail-reveal__veil" aria-hidden="true" />
      <Leaving.Provider value={leaving.current}>
        {/* (What sets out from half under a bar comes out from under it: NoteFlight.jsx opens this window.) */}
        <div className="nt-gate">
          <div className="nt-gate__in">
            <div ref={stage} className="mail-reveal__stage">
              {open ? children : last.current}
            </div>
          </div>
        </div>
      </Leaving.Provider>
      <button ref={cross} type="button" className="mail-reveal__close" onClick={() => onClose?.()} aria-label="Close">
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      </button>
    </div>,
    document.body,
  );
}

/** Straight there with a little lift in the middle: the way every paper travels. `from` is null for "from below". */
export function wayHere(box, from) {
  const cx = box.left + box.width / 2;
  const cy = box.top + box.height / 2;
  if (!from) return { dx: 0, dy: innerHeight * 0.5, k: 0.82, far: true };
  return { dx: from.left + from.width / 2 - cx, dy: from.top + from.height / 2 - cy, k: from.width / box.width, far: false };
}

const FLY = 460;
const UNFOLD = 300; // it starts to open just before it lands
const SWING = 460;
const PUSH = bezier(0.5, 0, 0.9, 0.55);
const LAND = bezier(0.12, 0.5, 0.3, 1);

/**
 * One paper on the stage. `paper()` draws it. `folded`: it comes folded in half, its back held by a heart,
 * and swings open as it lands (an unread note, a note from the jar); otherwise the open sheet just
 * comes up (a note read before, a quiet message). It goes home the same way: folded again when
 * `foldBack`, else the open sheet. `origin`: flight.js rectOf, or null to come from below (`home`, when it
 * goes back somewhere else than it came from). `stock`: the paper's own data attribute, for its back.
 * `onShown` fires as it lands, for what goes under it to fade in; `onHome` as it's back where it lay.
 */
export function FoldCard({ paper, origin = null, home = origin, folded = true, foldBack = false, onShown, onHome, className = "", stock = null, seal = null }) {
  const [phase, setPhase] = useState(() => (reducedMotion() ? "open" : folded ? "folded" : "flying"));
  const box = useRef(null);
  const face = useRef(null);
  const back = useRef(null);
  const turned = useRef(false); // closed on its way: it's going back, and must never arrive
  const moving = useRef(null);
  const shown = useRef(onShown);
  shown.current = onShown;

  /** Every part of the way as one timeline: `here` (0 to 1) how much it has arrived, `flat` how much it's open. */
  const parts = (ms, way, here, flat, fade) => {
    const card = box.current;
    const h = card.offsetHeight;
    const still = thrown(way.v);
    const animations = [
      card.animate(
        sampled(ms, (t) => {
          const p = here(t);
          const up = way.far ? 0 : Math.sin(Math.PI * p) * Math.min(46, Math.abs(way.dy) * 0.12 + 14);
          // Folded, only its lower half is there: held so that half sits in the middle.
          const half = (1 - flat(t)) * h * 0.25;
          const k = mix(way.k, 1, p);
          return {
            transform: `translate3d(${(way.dx * (1 - p)).toFixed(2)}px, ${(way.dy * (1 - p) - up - half * k + still(t)).toFixed(2)}px, 0) scale(${k.toFixed(4)}) rotate(${(-7 * (1 - p) * (way.far ? 0 : 1)).toFixed(2)}deg)`,
            opacity: fade(t),
          };
        }),
        { duration: ms, fill: "both", easing: "linear" },
      ),
    ];
    if (face.current && back.current) {
      // Two pieces on one hinge: the back until it's edge-on, then the face.
      const angle = (t) => 180 * flat(t);
      animations.push(
        back.current.animate(sampled(ms, (t) => ({ transform: `perspective(1100px) rotateX(${Math.min(90, angle(t)).toFixed(2)}deg)`, opacity: angle(t) < 90 ? 1 : 0 })), { duration: ms, fill: "both", easing: "linear" }),
        face.current.animate(sampled(ms, (t) => ({ transform: `perspective(1100px) rotateX(${Math.min(0, angle(t) - 180).toFixed(2)}deg)`, opacity: angle(t) < 90 ? 0 : 1 })), { duration: ms, fill: "both", easing: "linear" }),
      );
    }
    return together(animations);
  };

  useLayoutEffect(() => {
    if (phase === "open") {
      shown.current?.();
      return undefined;
    }
    if (phase !== "folded" && phase !== "flying") return undefined;
    const way = wayHere(atRest(box.current), origin);
    lift(origin);
    const ms = phase === "folded" ? UNFOLD + SWING : FLY;
    const flat = phase === "folded" ? (t) => mix(during(t, UNFOLD, UNFOLD + SWING * 0.45, PUSH) * 0.5, 1, during(t, UNFOLD + SWING * 0.45, UNFOLD + SWING, LAND)) : () => 1;
    const run = parts(ms, way, (t) => during(t, 0, FLY, CARRY), flat, (t) => (way.far ? during(t, 0, 160) : during(t, 0, 60)));
    moving.current = run;
    // What goes under it comes while the last of the fold lies down.
    const early = setTimeout(() => shown.current?.(), Math.max(0, ms - 180));
    let alive = true;
    const settle = () => {
      if (!alive || turned.current) return;
      alive = false;
      setPhase("open");
      run.drop();
    };
    run.finished.then(settle).catch(() => {});
    // Never stuck folded: if the animations don't report back (a background tab), open anyway.
    const safety = setTimeout(settle, ms + 2000);
    return () => {
      alive = false;
      clearTimeout(early);
      clearTimeout(safety);
    };
  }, [phase === "open"]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => putBack(origin), []); // eslint-disable-line react-hooks/exhaustive-deps

  // The way home.
  const [homeward, setHomeward] = useState(null);
  useLeaving((pull) => {
    if (phase === "home") return 0;
    if (phase !== "open" && moving.current) {
      turned.current = true;
      const ms = moving.current.back(1.9);
      setTimeout(() => putBack(origin), ms);
      return ms + 40;
    }
    const to = again(home);
    const ms = foldBack ? 520 : 340;
    setPhase("home");
    setHomeward({ to, ms, v: pull?.v });
    return { ms: ms + 30, held: true };
  });
  useLayoutEffect(() => {
    if (!homeward) return undefined;
    const { to, ms, v } = homeward;
    // (From where a finger may have pulled it: the stage stays there.)
    const way = { ...wayHere(box.current.getBoundingClientRect(), to), v };
    if (way.far) way.dy = 60;
    const start = foldBack ? 130 : 0;
    const flat = foldBack ? (t) => 1 - mix(during(t, 0, 170, PUSH) * 0.5, 1, during(t, 170, 330, LAND)) : () => 1;
    const run = parts(ms, way, (t) => 1 - during(t, start, ms, way.far ? LEAVE : MOVE), flat, (t) => (way.far ? 1 - during(t, 60, ms) : 1 - during(t, ms - 70, ms)));
    if (v) run.goOn();
    const landed = setTimeout(() => {
      putBack(origin);
      onHome?.();
    }, Math.max(0, ms - 90));
    return () => {
      clearTimeout(landed);
      run.drop();
    };
  }, [homeward]); // eslint-disable-line react-hooks/exhaustive-deps

  const hinged = phase === "folded" || (phase === "home" && foldBack);
  return (
    <div ref={box} className={`reveal-card ${className}`.trim()} {...stock} data-phase={phase} data-hinged={hinged || undefined} onClick={phase === "folded" || phase === "flying" ? () => moving.current?.hurry(2.6) : undefined}>
      <div className="reveal-card__base">{paper()}</div>
      {hinged && (
        <div className="reveal-fold" aria-hidden="true" inert>
          <div ref={face} className="reveal-fold__face">
            {paper()}
          </div>
          <div ref={back} className="reveal-fold__back">
            {seal ?? (
              <>
                <svg className="reveal-fold__heart" viewBox="-12 -12 24 24" width="46" height="46" aria-hidden="true">
                  <path d="M0 8.4C-7.6 3.4-9.6-1.4-7.7-4.6-5.7-7.7-1.6-6.9 0-3.7 1.6-6.9 5.7-7.7 7.7-4.6 9.6-1.4 7.6 3.4 0 8.4Z" fill="var(--mat-ruby)" />
                </svg>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * A paper that just left (the jar's "another one"): drawn where it was, tucked aside, then gone. The new
 * one comes up at the same time.
 */
export function SweptPaper({ rect, paper, onGone }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    if (reducedMotion()) {
      onGone?.();
      return undefined;
    }
    const animation = node.animate(
      [
        { transform: "translate3d(0, 0, 0) rotate(0deg)", opacity: 1 },
        { transform: "translate3d(-46%, 26px, 0) rotate(-9deg) scale(0.94)", opacity: 0 },
      ],
      { duration: 240, easing: "cubic-bezier(0.5, 0, 0.75, 0)", fill: "both" },
    );
    animation.finished.then(() => onGone?.()).catch(() => {});
    return () => animation.cancel();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div ref={ref} className="mail-reveal__ghost" aria-hidden="true" inert style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }}>
      {paper()}
    </div>
  );
}
