// The editor's room (round 2). Opening it isn't opening anything: the shrine steps back, its own buttons turn into
// the editor's, and the tools come up from under it over the tab bar. Closing is the same the other way round, and
// what was changed is already there. A finger can take hold of it at any moment: pulled down by the tools' edge (or
// by the shrine itself, where nothing else is moved by it), the tools go with the finger and the shrine starts home.
//
// Under it lies the real page, out of sight while the editor covers it (editor/copy.js makes the two the same).
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AskCard } from "../../shared/edit/EditPencil.jsx";
import { restShrines, useModal } from "../../shared/edit/modal.js";
import { drawnAt } from "../../shared/edit/motion.js";
import { haptic } from "../../lib/native.js";
import { drawn, homeOf, lendBars, lendTop, lookAt, pageOf, sameMoment, topRowOf } from "./copy.js";
import { Icon, doneTyping, still } from "./parts.jsx";

const OPEN_MS = 480; // --t-page
const HOME_MS = 460;

/** What scrolls up and down between a finger and the panel, and isn't at its top. */
function scrolledIn(target, root) {
  for (let node = target; node && node !== root; node = node.parentElement) if (node.scrollTop > 0 && /auto|scroll/.test(getComputedStyle(node).overflowY)) return true;
  return false;
}

/** The finger that closes it. Sideways it leaves the strips alone; in a list it waits for the list's top. */
function usePullAway({ root, live, tools, enabled, onLeave }) {
  const latest = useRef(onLeave);
  latest.current = onLeave;
  useEffect(() => {
    const node = root.current;
    if (!node || !enabled) return undefined;
    let pull = null;
    const bar = () => node.querySelector(".studio__bar");
    const begin = (x, y, target) => {
      pull = null;
      if (target.closest?.(".edit-sheet__asking, [data-sheet-no-drag], .studio__bar")) return;
      pull = { x, y, target, moving: false, typing: Boolean(target.closest?.("input, textarea")), last: y, lastT: performance.now(), speed: 0 };
    };
    const move = (x, y, event) => {
      if (!pull) return;
      const [dx, dy] = [x - pull.x, y - pull.y];
      if (!pull.moving) {
        if (Math.abs(dx) < 7 && Math.abs(dy) < 7) return;
        // Not a pull: sideways, upwards, in something written or in a list that can still go up.
        if (dy < 0 || Math.abs(dx) > dy || pull.typing || scrolledIn(pull.target, node)) return void (pull = null);
        if (doneTyping()) return void (pull = null); // (the first pull only puts the keyboard away)
        const panel = tools.current;
        pull.tall = panel.offsetHeight;
        pull.from = Math.max(0, drawnAt(panel).y);
        pull.p0 = pull.from / pull.tall;
        pull.y = y;
        pull.moving = true;
        node.dataset.held = "";
        live.current?.hold();
      }
      event?.cancelable && event.preventDefault();
      const now = performance.now();
      const raw = pull.from + y - pull.y;
      pull.at = raw < 0 ? -Math.min(16, Math.sqrt(-raw) * 1.6) : raw;
      pull.speed = (y - pull.last) / Math.max(1, now - pull.lastT);
      pull.last = y;
      pull.lastT = now;
      tools.current.style.transform = `translate3d(0, ${pull.at}px, 0)`;
      const p = Math.max(0, pull.at) / pull.tall;
      // The shrine goes part of the way with the finger, and all of it once let go.
      live.current?.pull(p >= pull.p0 ? ((p - pull.p0) / Math.max(0.01, 1 - pull.p0)) * 0.72 : -(pull.p0 - p) / pull.p0);
      bar().style.opacity = String(Math.max(0, 1 - p * 2.4));
    };
    const end = () => {
      if (!pull?.moving) return void (pull = null);
      const { at, tall } = pull;
      const speed = performance.now() - pull.lastT > 90 ? 0 : pull.speed;
      pull = null;
      const away = at > Math.min(150, tall * 0.4) || (speed > 0.5 && at > 20);
      live.current?.free();
      delete node.dataset.held;
      const left = away && latest.current();
      tools.current.style.transform = "";
      bar().style.opacity = "";
      if (!left) live.current?.aim();
    };
    const onStart = (event) => (event.touches.length === 1 ? begin(event.touches[0].clientX, event.touches[0].clientY, event.target) : end());
    const onMove = (event) => pull && move(event.touches[0].clientX, event.touches[0].clientY, event);
    const onMouse = (event) => {
      if (event.pointerType !== "mouse" || event.button !== 0 || !event.target.closest(".studio__grab")) return;
      begin(event.clientX, event.clientY, event.target);
      const go = (e) => move(e.clientX, e.clientY, e);
      const stop = () => {
        window.removeEventListener("pointermove", go);
        window.removeEventListener("pointerup", stop);
        end();
      };
      window.addEventListener("pointermove", go);
      window.addEventListener("pointerup", stop);
    };
    node.addEventListener("touchstart", onStart, { passive: true });
    node.addEventListener("touchmove", onMove, { passive: false });
    node.addEventListener("touchend", end);
    node.addEventListener("touchcancel", end);
    node.addEventListener("pointerdown", onMouse);
    return () => {
      node.removeEventListener("touchstart", onStart);
      node.removeEventListener("touchmove", onMove);
      node.removeEventListener("touchend", end);
      node.removeEventListener("touchcancel", end);
      node.removeEventListener("pointerdown", onMouse);
    };
  }, [root, live, tools, enabled]);
}

/**
 * `children(shell)` is the editor's inside. `onSave()` writes the changes and says which part to come back to;
 * `before()`, if there is one, is asked first and may say false (they keep editing).
 * `onClose()` as it starts to leave, `onGone()` once the page is itself again.
 */
export default function Studio({ title, dirty, middle = null, before = null, onSave, onClose, onGone, children }) {
  const titleId = useId();
  const marker = useRef(null);
  const page = useRef(null);
  // Where the page has its pencil and its speaker: the editor's own row lies there. (Known before anything is laid
  // out, so nothing is laid out twice.)
  const [row] = useState(() => {
    const pencil = topRowOf(pageOf(null))?.querySelector(".shrine-edit")?.getBoundingClientRect();
    return pencil?.height && pencil.top > 0 ? { "--bar-top": `${Math.round(pencil.top)}px`, "--bar-side": `${Math.round(pencil.left)}px` } : null;
  });
  const root = useRef(null);
  const live = useRef(null);
  const tools = useRef(null);
  const bars = useRef(null);
  const bar = useRef(null);
  const [phase, setPhase] = useState("still"); // still (exactly the page), open, leaving
  const [asking, setAsking] = useState(false);
  const saved = useRef(false);
  const covered = useRef(0); // the moment after which the page needn't be drawn any more
  const latest = useRef({});
  latest.current = { phase, dirty, before, onClose, onGone, onSave };

  // (Asked for by the camera before anything here has run: the marker lies in the page already.)
  const home = useCallback(() => homeOf((page.current ??= pageOf(marker.current))), []);
  const topOf = useCallback((part) => {
    const at = bar.current;
    if (!at) return 0;
    return part === "backdrop" ? at.offsetTop : at.offsetTop + at.offsetHeight + 8;
  }, []);

  useLayoutEffect(() => {
    page.current ??= pageOf(marker.current);
    lendTop(live.current?.top.current, page.current);
    lendBars(bars.current);
  }, []);
  // The copy is there and drawn; from here on nobody can tell it from the page, so it may move.
  useEffect(() => {
    let gone = false;
    drawn(live.current?.root.current).then(() => {
      if (gone || latest.current.phase !== "still") return;
      sameMoment(page.current, live.current?.root.current, true);
      setPhase("open");
      covered.current = setTimeout(() => {
        document.documentElement.dataset.studio = "";
        restShrines("covered");
        lendTop(live.current?.top.current, null);
        bars.current?.replaceChildren();
      }, still() ? 200 : OPEN_MS + 400); // (once everything has come to rest)
    });
    return () => {
      gone = true;
      clearTimeout(covered.current);
      delete document.documentElement.dataset.studio;
    };
  }, []);

  const leave = useCallback((part = null) => {
    if (latest.current.phase === "leaving") return;
    clearTimeout(covered.current);
    delete document.documentElement.dataset.studio;
    restShrines(null);
    latest.current.onClose?.();
    // The page has the changes now. (Two frames: it's laid out with them before anyone measures it.)
    const ready = part ? new Promise((done) => requestAnimationFrame(() => (lookAt(page.current, part), requestAnimationFrame(done)))) : Promise.resolve();
    ready.then(() => {
      lendTop(live.current?.top.current, page.current);
      lendBars(bars.current);
      setPhase("leaving");
      // (The page's small title bar comes with its new place a moment later: lent as soon as it's there.)
      if (part) setTimeout(() => lendBars(bars.current), 120);
      setTimeout(async () => {
        await drawn(page.current, 400);
        sameMoment(live.current?.root.current, page.current);
        latest.current.onGone?.();
      }, still() ? 180 : HOME_MS + 30);
    });
  }, []);
  const ask = useCallback(() => {
    if (latest.current.dirty) return setAsking(true), false;
    leave();
    return true;
  }, [leave]);

  usePullAway({ root, live, tools, enabled: phase !== "leaving", onLeave: ask });
  useModal(root, phase !== "leaving", () => (asking ? setAsking(false) : ask()), { rests: false });

  const save = async () => {
    if (!dirty || saved.current) return;
    doneTyping();
    saved.current = true;
    if (latest.current.before && (!(await latest.current.before()) || !latest.current.dirty)) return void (saved.current = false);
    leave(latest.current.onSave?.() ?? null);
  };
  const shell = useMemo(() => ({ live, tools, home, topOf, open: phase === "open" || (phase === "leaving" && still()) }), [home, topOf, phase]);
  return (
    <>
      <span ref={marker} hidden />
      {createPortal(
        <div ref={root} className="studio-room" style={row} data-room={phase} data-asking={asking || undefined} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
          <h2 id={titleId} className="sr-only">
            {title}
          </h2>
          {children(shell)}
          <div ref={bars} className="studio-room__bars" aria-hidden="true" inert />
          <div ref={bar} className="studio__bar">
            <button type="button" className="studio__close" aria-label="Close" onClick={ask}>
              <Icon name="cross" />
            </button>
            <div className="studio__middle">{middle}</div>
            <button
              type="button"
              className="studio__save"
              disabled={!dirty}
              onClick={() => {
                haptic("success");
                save();
              }}
            >
              <span>save</span>
            </button>
          </div>
          <AskCard
            show={asking}
            label="Discard changes?"
            words="throw away what you changed?"
            keep="keep editing"
            go="throw it away"
            onKeep={() => setAsking(false)}
            onGo={() => {
              setAsking(false);
              leave();
            }}
          />
        </div>,
        document.body,
      )}
    </>
  );
}
