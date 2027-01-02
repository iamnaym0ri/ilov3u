// "moving in" as one small round button over the whole app (round 15; before it a card that lay in two pages and pushed them about).
// The box with what comes next looking out of it, a ring that fills, how far they are. It can be taken anywhere, glides to the nearest
// side and stays there (spot.js), steps back while somebody scrolls, and isn't there while they write or something lies over the page.
// Held, an x comes up at the bottom: thrown onto it, it's put away. What it says is the host's business (me/FinishSetup.jsx).
//
// A finger moves it by hand, picture by picture; everything else is an animation the screen runs by itself.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { haptic } from "../../lib/native.js";
import { drawnAt, still } from "../../shared/edit/motion.js";
import { gliding, onStands } from "../../shared/glide.js";
import { party } from "../../shared/party.js";
import { measureBand } from "../companions/engine/levels.js";
import { One } from "./Duo.jsx";
import { FaceBack, FaceFront } from "./BoxFace.jsx";
import { keep, keptNow } from "./kept.js";
import { SIZE, clearOf, fieldOf, hits, landing, placeOf, spotAt, springing } from "./spot.js";
import { Thing } from "./things.jsx";
import "./float.css";

const HALF = SIZE / 2;
const MOVES = 6; // px: less is a tap with a shaky finger
const X_REACH = 64; // px: so near the x pulls it in
const px = (x, y) => `translate3d(${Math.round(x * 10) / 10}px, ${Math.round(y * 10) / 10}px, 0)`;

/** A ring of `of` small strokes, `done` of them red. A new one comes with the landing of the jump (`news`: how many). */
function Ring({ done, of, news }) {
  const [r, gap] = [27.2, of > 16 ? 3.4 : 5];
  const turn = 360 / of;
  const at = (deg) => `${Math.round((32 + r * Math.sin((deg * Math.PI) / 180)) * 100) / 100} ${Math.round((32 - r * Math.cos((deg * Math.PI) / 180)) * 100) / 100}`;
  const way = (i) => `M${at(i * turn + gap)}A${r} ${r} 0 0 1 ${at((i + 1) * turn - gap)}`;
  return (
    <svg className="fs-ringlet" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      {Array.from({ length: of }, (_, i) => (
        <g key={i}>
          <path d={way(i)} className="fs-ringlet__way" />
          <path d={way(i)} className="fs-ringlet__done" data-on={i < done || undefined} data-new={(i < done && i >= done - news) || undefined} />
        </g>
      ))}
    </svg>
  );
}

/** What's seen of it: the round plate, the ring, the box with what looks out of it, how far they are. */
export function Coin({ peek, done = 0, of = 0, news = 0, mood, tone }) {
  return (
    <span className="fs-coin" data-tone={tone}>
      <i className="fs-float__shade" />
      <i className="fs-float__disc" />
      {of > 0 && <Ring done={done} of={of} news={news} />}
      <span className="fs-box" data-mood={mood}>
        <FaceBack />
        {peek === "duo" ? (
          <span className="fs-box__duo" key="duo">
            <One who="lt" look="happy" act="sway" />
            <One who="three" look="happy" act="sway" />
          </span>
        ) : (
          peek && (
            <span className="fs-box__thing" key={peek.key} data-thing={peek.key}>
              <Thing of={peek.key} about={peek.about} />
            </span>
          )
        )}
        <FaceFront />
      </span>
      {of > 0 && (
        <b className="fs-float__n" key={done} aria-hidden="true">
          {done}/{of}
        </b>
      )}
    </span>
  );
}

/**
 * `peek`: what looks out of the box ({ key, about } or "duo": the two themselves); `done`, `of`; `tone`: "more" for the second box; `joy`: a victory right now, { id, title, text, many, big };
 * `tip`: a word beside it now and then ({ title, text }); `hop`: a number, and it hops each time that changes; `off`: not now; `gone`: the list has grown out
 * of it; `back`: it has just come back; `label`: for VoiceOver. `onOpen({ x, y, r })`: tapped; `onAway()`: thrown onto the x.
 */
export default function Float({ peek, done = 0, of = 0, tone, joy = null, tip = null, hop = 0, off = false, gone = false, back = false, label, onOpen, onAway, onPlace }) {
  const [root, swing, cross] = [useRef(null), useRef(null), useRef(null)];
  const [side, setSide] = useState(() => keptNow().spot?.side ?? "right");
  const [held, setHeld] = useState(false);
  const [near, setNear] = useState(false);
  const [thrown, setThrown] = useState(false);
  const me = useRef(null);
  me.current ??= { x: 0, y: 0, angle: 0, spin: 0, field: null, rest: null, finger: null, motion: null, moved: 0 };
  const latest = useRef({});
  latest.current = { onAway, off, gone };

  const draw = useCallback(() => void (root.current && (root.current.style.transform = px(me.current.x, me.current.y))), []);
  /** To `to`, from wherever it is, with what the finger gave it. */
  const glide = useCallback((to, v = { x: 0, y: 0 }, how) => {
    const one = me.current;
    const node = root.current;
    const from = { x: one.x, y: one.y };
    one.motion?.cancel();
    one.motion = null;
    Object.assign(one, to);
    draw();
    if (!node?.animate || still() || Math.hypot(to.x - from.x, to.y - from.y) < 1) return;
    const [xs, ys] = [springing(from.x, to.x, v.x, how), springing(from.y, to.y, v.y, how)];
    const frames = Array.from({ length: Math.max(xs.length, ys.length) }, (_, i) => ({ transform: px(xs[Math.min(i, xs.length - 1)], ys[Math.min(i, ys.length - 1)]) }));
    one.motion = node.animate(frames, { duration: ((frames.length - 1) * 1000) / 60, easing: "linear" });
    one.motion.onfinish = () => (one.motion = null);
  }, [draw]);

  /** Looks how much room there is, and who sits there. Only when all stands. */
  const look = useCallback((first = false) => {
    const one = me.current;
    if (one.finger || (!first && (gliding() || document.hidden || latest.current.off || latest.current.gone))) return;
    one.field = fieldOf(measureBand());
    const home = placeOf(keptNow().spot, one.field);
    const pet = document.querySelector(".pt-layer:not([data-covered]) .pt-hit")?.getBoundingClientRect();
    // (Only for one that has settled: it isn't chased about by somebody who's just walking past.)
    const there = pet?.width ? [pet.left + 8, pet.top + 6, pet.right - 8, pet.bottom] : null;
    const sits = there && one.pet && Math.abs(there[0] - one.pet[0]) < 5 && Math.abs(there[1] - one.pet[1]) < 5;
    one.pet = there;
    const to = sits ? clearOf(home, [there], one.field) : !there || !one.rest ? home : clearOf(home, [there], one.field).y === home.y ? home : one.rest;
    if (one.rest && Math.abs(to.x - one.rest.x) < 1 && Math.abs(to.y - one.rest.y) < 1) return;
    const was = one.rest;
    one.rest = to;
    if (was && !first) glide(to, undefined, { tight: 9, calm: 0.9 });
    else Object.assign(one, to), draw();
  }, [draw, glide]);
  useLayoutEffect(() => look(true), [look]);
  useEffect(() => {
    const again = () => look();
    const timer = setInterval(again, 1300);
    const stop = onStands(() => setTimeout(again, 60));
    window.addEventListener("resize", again);
    return () => (clearInterval(timer), stop(), window.removeEventListener("resize", again));
  }, [look]);
  useEffect(() => {
    onPlace?.(() => {
      const r = root.current?.getBoundingClientRect();
      return r ? { x: r.left + HALF, y: r.top + HALF } : null;
    });
  }, [onPlace]);

  // ---------- it steps back while the page moves ----------
  useEffect(() => {
    let timer = 0;
    const back = () => root.current?.removeAttribute("data-dim");
    const scrolled = (event) => {
      if (me.current.finger || (event.target !== document && event.target.clientHeight < innerHeight * 0.5)) return;
      if (!timer) root.current?.setAttribute("data-dim", "");
      clearTimeout(timer);
      timer = setTimeout(() => ((timer = 0), back()), 420);
    };
    window.addEventListener("scroll", scrolled, { passive: true, capture: true });
    return () => (clearTimeout(timer), window.removeEventListener("scroll", scrolled, { capture: true }));
  }, []);

  // ---------- the finger ----------
  /** While it's held it swings on the finger like something on a string. */
  const swings = useCallback(() => {
    const one = me.current;
    if (one.frame) return;
    let was = performance.now();
    const step = (now) => {
      const dt = Math.min(0.034, Math.max(0.001, (now - was) / 1000));
      was = now;
      const f = one.finger;
      const pull = f?.moving ? Math.max(-24, Math.min(24, f.vx * -26)) : 0;
      if (f && now - f.t > 60) f.vx *= 0.8;
      for (let i = 0; i < 3; i += 1) {
        one.spin += ((pull - one.angle) * 170 - one.spin * 11) * (dt / 3);
        one.angle += one.spin * (dt / 3);
      }
      const on = f?.moving || Math.abs(one.angle) > 0.15 || Math.abs(one.spin) > 2;
      swing.current && (swing.current.style.transform = on ? `rotate(${Math.round(one.angle * 10) / 10}deg) scale(${f?.moving ? 1.07 : 1})` : "");
      one.frame = on ? requestAnimationFrame(step) : 0;
      if (!on) one.angle = one.spin = 0;
    };
    one.frame = requestAnimationFrame(step);
  }, []);
  useEffect(() => () => cancelAnimationFrame(me.current.frame), []);

  const down = (event) => {
    if (event.button || me.current.finger) return;
    const one = me.current;
    if (one.motion) {
      // (Caught on its way: it stops under the finger.)
      Object.assign(one, (({ x, y }) => ({ x, y }))(drawnAt(root.current)));
      one.motion.cancel();
      one.motion = null;
      draw();
    }
    event.currentTarget.setPointerCapture?.(event.pointerId);
    one.finger = { id: event.pointerId, from: [event.clientX, event.clientY], at: [one.x, one.y], x: event.clientX, y: event.clientY, t: performance.now(), vx: 0, vy: 0, moving: false };
  };
  const move = (event) => {
    const one = me.current;
    const f = one.finger;
    if (!f || event.pointerId !== f.id) return;
    const [x, y, now] = [event.clientX, event.clientY, performance.now()];
    if (!f.moving) {
      if (Math.hypot(x - f.from[0], y - f.from[1]) < MOVES) return;
      f.moving = true;
      f.from = [x, y]; // (no jump of those first points)
      f.target = { x: innerWidth / 2, y: (one.field?.y1 ?? innerHeight - 160) + SIZE - 26 };
      setHeld(true);
      haptic("light");
      swings();
    }
    const dt = Math.max(1, now - f.t);
    const part = Math.min(1, dt / 50);
    f.vx += ((x - f.x) / dt - f.vx) * part;
    f.vy += ((y - f.y) / dt - f.vy) * part;
    Object.assign(f, { x, y, t: now });
    let [to, pulled] = [{ x: f.at[0] + x - f.from[0], y: f.at[1] + y - f.from[1] }, false];
    if (cross.current) {
      const away = Math.hypot(to.x + HALF - f.target.x, to.y + HALF - f.target.y);
      if (away < X_REACH) {
        // (The x draws it in, and it clings there until the finger really leaves.)
        pulled = true;
        to = { x: f.target.x - HALF + (to.x + HALF - f.target.x) * 0.16, y: f.target.y - HALF + (to.y + HALF - f.target.y) * 0.16 };
      }
    }
    if (pulled !== Boolean(f.pulled)) {
      f.pulled = pulled;
      setNear(pulled);
      if (pulled) haptic("medium");
      const from = { x: one.x, y: one.y };
      // (Over the jump between the two: a few frames of its own.)
      if (!still()) root.current.animate([{ translate: `${from.x - to.x}px ${from.y - to.y}px` }, { translate: "0 0" }], { duration: 170, easing: "cubic-bezier(.22, 1, .36, 1)" });
    }
    Object.assign(one, to);
    draw();
  };
  const up = (event) => {
    const one = me.current;
    const f = one.finger;
    if (!f || event.pointerId !== f.id) return;
    one.finger = null;
    if (!f.moving) return;
    one.moved = performance.now();
    setHeld(false);
    setNear(false);
    const v = performance.now() - f.t > 90 || event.type === "pointercancel" ? { x: 0, y: 0 } : { x: f.vx, y: f.vy };
    const middle = { x: one.x + HALF, y: one.y + HALF, vx: v.x, vy: v.y };
    if (f.pulled || (v.y > 0.35 && hits(middle, f.target, 34))) {
      glide({ x: f.target.x - HALF, y: f.target.y - HALF }, v, { tight: 24, calm: 1 });
      setThrown(true);
      haptic("medium");
      setTimeout(() => latest.current.onAway?.(), still() ? 0 : 340);
      return;
    }
    const to = landing({ x: one.x, y: one.y, vx: v.x, vy: v.y }, one.field);
    const spot = spotAt(to, one.field);
    one.rest = to;
    keep({ spot });
    setSide(spot.side);
    glide(to, v);
    setTimeout(() => haptic("light"), still() ? 0 : 240);
  };
  const tapped = () => {
    if (performance.now() - me.current.moved < 400) return; // (that was a throw)
    haptic("light");
    const r = root.current.getBoundingClientRect();
    onOpen?.({ x: r.left + HALF, y: r.top + HALF });
  };

  /** To the other side, for somebody who can't drag it (VoiceOver). */
  const across = () => {
    const spot = { side: side === "left" ? "right" : "left", at: keptNow().spot?.at ?? spotAt(me.current, me.current.field).at };
    keep({ spot });
    setSide(spot.side);
    look();
  };

  // ---------- a victory ----------
  const joyId = joy?.id ?? null;
  useEffect(() => {
    if (!joyId) return undefined;
    haptic("success");
    const timer = setTimeout(() => party({ from: root.current, size: joy.big ? "big" : "small" }), still() ? 0 : 330);
    return () => clearTimeout(timer);
  }, [joyId]); // eslint-disable-line react-hooks/exhaustive-deps

  const says = joy ?? (held || off || thrown ? null : tip);
  const hidden = off || gone;
  return createPortal(
    <>
      <div ref={root} className="fs-float" data-side={side} data-off={off || undefined} data-gone={gone || undefined} data-back={back || undefined} data-held={held || undefined} data-thrown={thrown || undefined} data-joy={joy ? (joy.big ? "big" : "small") : undefined} inert={hidden || undefined}>
        <button type="button" className="fs-float__hit" data-pt-own="" aria-haspopup="dialog" aria-label={label} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClick={tapped} onContextMenu={(event) => event.preventDefault()}>
          <span ref={swing} className="fs-float__swing">
            <span className="fs-float__jump" key={joyId ?? `hop${hop}`} data-hop={(!joy && hop > 0) || undefined}>
              <span className="fs-float__bob">
                <Coin peek={peek} done={done} of={of} news={joy?.many ?? 0} mood={joy ? "glad" : held ? "oh" : undefined} tone={tone} />
              </span>
            </span>
          </span>
        </button>
        {says && (
          <button type="button" className="fs-say" key={joyId ?? `tip ${says.title}`} tabIndex={-1} aria-hidden="true" onClick={tapped}>
            <b>{says.title}</b>
            {says.text && <small>{says.text}</small>}
          </button>
        )}
        {!hidden && (
          <button type="button" className="sr-only" onClick={across}>
            {`move it to the ${side === "left" ? "right" : "left"} side`}
          </button>
        )}
        {!hidden && onAway && (
          <button type="button" className="sr-only" onClick={() => onAway()}>
            put the moving box away
          </button>
        )}
      </div>
      <div ref={cross} className="fs-x" data-on={held || undefined} data-near={near || undefined} data-took={thrown || undefined} style={me.current.field ? { top: me.current.field.y1 + SIZE - 26 } : undefined} aria-hidden="true">
        <span>
          <svg viewBox="0 0 24 24" focusable="false">
            <path d="m6.5 6.5 11 11M17.5 6.500l-11 11" />
          </svg>
        </span>
      </div>
      <span className="sr-only" role="status">
        {joy ? `${joy.title}. ${joy.text ?? ""}` : ""}
      </span>
    </>,
    document.body,
  );
}
