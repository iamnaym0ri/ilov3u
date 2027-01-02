// The button becomes the whole screen, and the whole screen the button again (round 15): a round piece of the page's own ground grows out
// of wherever the button stands, what's on the page comes up over it, and back the same way. One movement, all of it transforms and
// opacity the screen runs by itself. Pulled down from the top it lets go of the screen and shrinks back too.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { haptic } from "../../lib/native.js";
import { useModal } from "../../shared/edit/modal.js";
import { drawnAt, still } from "../../shared/edit/motion.js";
import { rest } from "../../shared/rest.js";
import "./unfold.css";

const DISC = 400; // px, how large the round piece lies there (unfold.css)
const SEED = 58; // … and the button it comes out of
const TIME = { grow: 460, words: 190, shrink: 400 };
const GROW = "cubic-bezier(.36, .06, .22, 1)";
const SHRINK = "cubic-bezier(.6, 0, .2, 1)";
const PULL = { starts: 3, far: 130, fast: 0.55 };

const middle = () => ({ x: innerWidth - 40, y: innerHeight * 0.62 });
/** How large the round piece has to be to cover everything from `at`. */
const cover = ({ x, y }) => (2 * Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 24) / DISC;

/**
 * `open`; `from`: { x, y } where it comes out of; `to()`: where it goes back to, or null (nothing waits there: it fades away); `onClose`: somebody wants it shut; `onClosed`: it's gone;
 * `seed`: what the button shows: it opens with it, and it's there again at the end; `onBegin`: it's on the screen; `onUp`: it's all there. `children`: what's on it, in a scroller of its own; `head`: what stays above it.
 */
export default function Unfold({ open, from, to, seed, label, head, children, onClose, onBegin, onUp, onClosed }) {
  const [there, setThere] = useState(open);
  const [stands, setStands] = useState(false);
  const [full, setFull] = useState(false); // (what's on it is put together while the round piece already grows)
  const [root, disc, ground, page, scroller, face] = [useRef(null), useRef(null), useRef(null), useRef(null), useRef(null), useRef(null)];
  const runs = useRef([]);
  const pulled = useRef(null); // { y, s }: where a finger has it
  const latest = useRef({});
  latest.current = { from, to, onClose, onBegin, onUp, onClosed };
  if (open && !there) setThere(true);

  useModal(root, there && open, () => latest.current.onClose?.());

  const stop = () => runs.current.splice(0).forEach((run) => run.cancel());
  const run = (node, frames, options) => {
    const motion = node.animate(frames, { fill: "both", ...options });
    runs.current.push(motion);
    return motion.finished.catch(() => {});
  };
  const put = (at, scale) => `translate3d(${at.x - DISC / 2}px, ${at.y - DISC / 2}px, 0) scale(${scale})`;

  useLayoutEffect(() => {
    if (!there || !root.current) return undefined;
    let live = true;
    const grown = runs.current.length && disc.current ? drawnAt(disc.current).s : 0; // (shut again on its way up)
    const done = (then) => () => live && then();
    stop();
    if (open) {
      latest.current.onBegin?.();
      const at = latest.current.from?.x ? latest.current.from : middle();
      const origin = `${at.x}px ${at.y}px`;
      pulled.current = null;
      // (The next picture shows that it heard the tap. Only then comes the work.)
      requestAnimationFrame(() => setTimeout(done(() => setFull(true))));
      page.current.style.transform = ground.current.style.transform = "";
      page.current.style.transformOrigin = ground.current.style.transformOrigin = origin;
      if (still()) {
        ground.current.style.opacity = 1;
        run(root.current, [{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: "linear" }).then(done(() => (stop(), setStands(true), latest.current.onUp?.())));
        return () => (live = false);
      }
      ground.current.style.opacity = 0;
      const seedAt = (s) => `translate3d(${at.x - 32}px, ${at.y - 32}px, 0) scale(${s})`;
      run(face.current, [{ transform: seedAt(1), opacity: 1 }, { opacity: 0.9, offset: 0.35 }, { transform: seedAt(2.4), opacity: 0 }], { duration: 260, easing: "cubic-bezier(.4, 0, .6, 1)" });
      const all = [
        run(disc.current, [{ transform: put(at, SEED / DISC) }, { transform: put(at, cover(at)) }], { duration: TIME.grow, easing: GROW }),
        run(page.current, [{ transform: "scale(.72)" }, { transform: "scale(1)" }], { duration: TIME.grow + 60, easing: "cubic-bezier(.25, .7, .2, 1)" }),
        run(page.current, [{ opacity: 0 }, { opacity: 1 }], { duration: TIME.words, delay: 205, easing: "linear" }),
      ];
      Promise.all(all).then(
        done(() => {
          ground.current.style.opacity = 1;
          stop();
          setStands(true);
          latest.current.onUp?.();
        }),
      );
      return () => (live = false);
    }
    // ---------- back into the button ----------
    setStands(false);
    const back = latest.current.to?.() ?? null;
    const at = back ?? latest.current.from ?? middle();
    const finish = done(() => {
      setThere(false);
      setFull(false);
      pulled.current = null;
      latest.current.onClosed?.();
    });
    if (still()) {
      run(root.current, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: "linear" }).then(finish);
      return () => (live = false);
    }
    const pull = pulled.current;
    if (back) run(face.current, [{ transform: `translate3d(${at.x - 32}px, ${at.y - 32}px, 0) scale(2)`, opacity: 0 }, { opacity: 1, offset: 0.6 }, { transform: `translate3d(${at.x - 32}px, ${at.y - 32}px, 0) scale(1)`, opacity: 1 }], { duration: 190, delay: TIME.shrink - 190, easing: "cubic-bezier(.3, 0, .2, 1)" });
    const origin = `${at.x}px ${at.y}px`;
    const was = pull ? `translate3d(0, ${pull.y}px, 0) scale(${pull.s})` : "none";
    // (A finger had it half way: the round piece starts smaller, and the page that's still there goes under in it.)
    for (const node of [page.current, ground.current]) node.style.transform = "";
    page.current.style.transformOrigin = origin;
    if (pull) run(ground.current, [{ transform: was, opacity: 1 }, { opacity: 1, offset: 0.25 }, { transform: `translate3d(0, ${pull.y + 60}px, 0) scale(.8)`, opacity: 0 }], { duration: 220, easing: "linear" });
    else ground.current.style.opacity = 0;
    run(page.current, [{ transform: was }, { transform: "scale(.5)" }], { duration: TIME.shrink, easing: SHRINK });
    run(page.current, [{ opacity: 1 }, { opacity: 0 }], { duration: 130, easing: "linear" });
    run(disc.current, [{ transform: put(at, grown || cover(at) * (pull ? 0.6 : 1)), opacity: pull ? 0 : 1 }, { opacity: 1, offset: pull ? 0.2 : 0 }, { transform: put(at, back ? SEED / DISC : 0.02), opacity: 1 }], { duration: TIME.shrink, easing: SHRINK }).then(finish);
    return () => (live = false);
  }, [open, there]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => stop, []);
  // (Nobody sees the page it lies over: it stands still meanwhile, and goes on as this one leaves.)
  useLayoutEffect(() => {
    const under = document.getElementById("root");
    if (!stands || !open || !under) return undefined;
    rest(under, true);
    return () => rest(under, false);
  }, [stands, open]);

  // ---------- pulled down ----------
  useEffect(() => {
    const node = root.current;
    if (!there || !open || !stands || !node) return undefined;
    let drag = null;
    const draw = () => {
      const { y, s } = pulled.current;
      const how = `translate3d(0, ${y}px, 0) scale(${s})`;
      page.current.style.transformOrigin = ground.current.style.transformOrigin = "50% 0";
      page.current.style.transform = ground.current.style.transform = how;
    };
    const start = (event) => {
      if (event.touches.length > 1) return void (drag = null);
      const touch = event.touches[0];
      drag = { y: touch.clientY, x: touch.clientX, on: false, last: touch.clientY, t: event.timeStamp, v: 0, can: scroller.current.scrollTop <= 0 };
    };
    const move = (event) => {
      if (!drag?.can) return;
      const touch = event.touches[0];
      const by = touch.clientY - drag.y;
      if (!drag.on) {
        if (Math.abs(by) < PULL.starts && Math.abs(touch.clientX - drag.x) < PULL.starts) return;
        if (by <= 0 || Math.abs(touch.clientX - drag.x) > by || scroller.current.scrollTop > 0) return void (drag.can = false);
        drag.on = true;
        drag.y = touch.clientY;
        node.setAttribute("data-pulled", "");
      }
      event.preventDefault();
      const dt = Math.max(1, event.timeStamp - drag.t);
      drag.v += ((touch.clientY - drag.last) / dt - drag.v) * Math.min(1, dt / 50);
      Object.assign(drag, { last: touch.clientY, t: event.timeStamp });
      const d = Math.max(0, touch.clientY - drag.y);
      const near = d >= PULL.far;
      if (near !== Boolean(drag.near)) (drag.near = near), near && haptic("light");
      pulled.current = { y: d * 0.72, s: 1 - Math.min(0.12, d / 2600) };
      draw();
    };
    const end = (event) => {
      if (!drag?.on) return void (drag = null);
      const gone = event.type !== "touchcancel" && (drag.last - drag.y > PULL.far || (drag.v > PULL.fast && drag.last - drag.y > 30));
      drag = null;
      node.removeAttribute("data-pulled");
      if (gone) return latest.current.onClose?.();
      const { y, s } = pulled.current;
      pulled.current = null;
      for (const one of [page.current, ground.current]) {
        one.style.transform = "";
        if (!still()) one.animate([{ transform: `translate3d(0, ${y}px, 0) scale(${s})` }, { transform: "none" }], { duration: 360, easing: "cubic-bezier(.22, 1, .36, 1)" });
      }
    };
    node.addEventListener("touchstart", start, { passive: true });
    node.addEventListener("touchmove", move, { passive: false });
    node.addEventListener("touchend", end);
    node.addEventListener("touchcancel", end);
    return () => (node.removeEventListener("touchstart", start), node.removeEventListener("touchmove", move, { passive: false }), node.removeEventListener("touchend", end), node.removeEventListener("touchcancel", end));
  }, [there, open, stands]);

  if (!there) return null;
  return createPortal(
    <div ref={root} className="fs-un" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} data-stands={stands || undefined} data-goes={!open || undefined}>
      <i ref={disc} className="fs-un__disc" />
      <i ref={ground} className="fs-un__ground" />
      <div ref={page} className="fs-un__page">
        {head}
        <div ref={scroller} className="fs-un__scroll">
          {full && <div className="fs-un__full">{children}</div>}
        </div>
      </div>
      <span ref={face} className="fs-un__face" aria-hidden="true">
        {seed}
      </span>
    </div>,
    document.body,
  );
}
