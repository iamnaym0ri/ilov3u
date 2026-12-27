// The drawn rings: small lives that wrap round a round photo, some of each behind it, some in front. Shapes are in
// art/<key>.js, their time in art/<key>.css (both written by the rings' atelier), and each is fetched only when
// somebody wears it or looks at it. The same way of working as the shrine's frames (shrine/stage/frames.jsx).
//
// Every moving piece is its own small layer, and only translate, rotate, scale and opacity change. How a ring comes
// (`arrive`) uses `transform`, which the stories never touch, so it never cuts into one.
import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import { still } from "../../../../shared/edit/motion.js";
import { useResting } from "../../../../shared/resting.js";
import { DRAWN } from "./list.js";
import "./ring.css";

// ---------- fetched once, then simply there ----------
const files = import.meta.glob("./art/*.js");
const here = new Map();
const coming = new Map();
/** Fetches a ring's drawing; resolves to it (null when there is none, or it couldn't be read). */
export function openRing(key) {
  if (!DRAWN.has(key)) return Promise.resolve(null);
  if (here.has(key)) return Promise.resolve(here.get(key));
  if (!coming.has(key)) {
    const load = files[`./art/${key}.js`];
    coming.set(
      key,
      (load ? load() : Promise.reject(new Error("no such ring")))
        .then((file) => (here.set(key, file.default), file.default))
        .catch(() => (coming.delete(key), null)),
    );
  }
  return coming.get(key);
}

// ---------- drawing ----------
const units = (v) => `calc(var(--u) * ${v})`;
let made = 0;

function Piece({ p, uid, small }) {
  if (small ? p.f : p.m) return null;
  const [l, t, w, h] = p.b;
  return (
    <i
      className="rp"
      data-p={p.p}
      data-lead={p.l ? "" : undefined}
      style={{ left: units(p.x), top: units(p.y), width: units(w), height: units(h), transformOrigin: `${((-l / w) * 100).toFixed(2)}% ${((-t / h) * 100).toFixed(2)}%` }}
    >
      {p.u?.map((kid) => <Piece key={kid.p} p={kid} uid={uid} small={small} />)}
      {p.g && <b className="rp-glow" style={{ background: p.g }} />}
      {p.a && <svg viewBox={p.b.join(" ")} focusable="false" dangerouslySetInnerHTML={{ __html: p.a.replaceAll("~", uid) }} />}
      {p.k?.map((kid) => <Piece key={kid.p} p={kid} uid={uid} small={small} />)}
    </i>
  );
}

const Side = memo(function Side({ art, side, small, life, flip, leaving }) {
  const [uid] = useState(() => `r${(made += 1).toString(36)}-`);
  const shapes = art.defs?.[side === "back" ? 0 : 1];
  return (
    <span className="rg" data-rg={art.key} data-side={side} data-small={small || undefined} data-life={life} data-flip={flip || undefined} data-leaving={leaving || undefined} aria-hidden="true">
      {shapes && <svg className="rg-shapes" focusable="false" dangerouslySetInnerHTML={{ __html: shapes.replaceAll("~", uid) }} />}
      {art[side].map((p) => (
        <Piece key={p.p} p={p} uid={uid} small={small} />
      ))}
    </span>
  );
});

// How a piece comes: from where (`offset: 0`; where it goes is its own place), in `transform`, which its story leaves alone.
const COMES = {
  pop: [{ offset: 0, opacity: 0, transform: "scale(.4)" }],
  hoop: [{ offset: 0, opacity: 0, transform: "scale(.93)" }],
};
/** Put on for the first time: its pieces arrive one after another, the hoop first. */
function arrive(box) {
  if (!box || still()) return;
  box.querySelectorAll(".rg:not([data-leaving])").forEach((side) => {
    let n = 0;
    for (const el of side.children) {
      if (!el.dataset.p) continue;
      const how = n ? "pop" : "hoop";
      el.animate(COMES[how], { duration: how === "pop" ? 460 : 380, delay: Math.min(300, n++ * 42), fill: "backwards", easing: how === "pop" ? "cubic-bezier(.34, 1.45, .64, 1)" : "cubic-bezier(.22, 1, .36, 1)" });
    }
  });
}

const stories = (node) => (node?.getAnimations ? node.getAnimations({ subtree: true }).filter((run) => String(run.animationName ?? "").startsWith("rg-")) : []);
/** One picture takes another's place: its ring goes on from where the other's had got to, so nobody sees the change. */
export function sameTime(from, to) {
  const at = new Map(stories(from).map((run) => [run.animationName, run.currentTime]));
  for (const run of stories(to)) if (at.has(run.animationName)) run.currentTime = at.get(run.animationName);
}

const OUT_MS = 170;
/**
 * The two sides of a ring round the photo in `box`: `[back, front, art]`, both null until its drawing is here (then it
 * comes in softly). `life`: "full" (its whole story), "soft" (only its lead), "none". `flip`: seen in a mirror.
 * `showy`: another ring arrives piece by piece, and the old one goes first (where one is chosen).
 * `together`: runs on the page's own clock, so two that belong together keep the same time.
 */
export function useRing(ring, box, { small = false, life = "full", flip = false, showy = false, together = false } = {}) {
  const key = DRAWN.has(ring) ? ring : null;
  const [state, setState] = useState(() => ({ art: here.get(key) ?? null, gone: null, fresh: false }));
  const first = useRef(Boolean(key) && !here.has(key));
  useEffect(() => {
    let live = true;
    const put = (art) => live && setState((was) => (was.art === art ? was : { art, gone: showy ? was.art : null, fresh: true }));
    if (!key) put(null);
    else if (here.has(key)) put(here.get(key));
    else openRing(key).then(put);
    return () => void (live = false);
  }, [key, showy]);
  const now = state.art && state.art.key === key ? state.art : showy ? state.art : null;
  useLayoutEffect(() => {
    if (!state.fresh || !box.current) return undefined;
    if (showy && !first.current) arrive(box.current);
    else if (!still()) box.current.querySelectorAll(".rg:not([data-leaving])").forEach((el) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: "ease-out" }));
    first.current = false;
    const timer = setTimeout(() => setState((s) => (s.art === state.art ? { ...s, gone: null, fresh: false } : s)), OUT_MS);
    return () => clearTimeout(timer);
  }, [state.art]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    if (!together || !now || life === "none" || !box.current?.getAnimations) return undefined;
    // One clock for both: every story starts at the page's own beginning.
    const keep = () => stories(box.current).forEach((run) => run.playState === "running" && (run.startTime = 0));
    keep();
    // (What stood still while it was out of sight joins in again as it comes back.)
    const watch = new MutationObserver(() => !box.current?.hasAttribute("data-resting") && requestAnimationFrame(keep));
    watch.observe(box.current, { attributes: true, attributeFilter: ["data-resting"] });
    return () => watch.disconnect();
  }, [now, together, life, box]);
  const side = (name) => (
    <>
      {state.gone && state.gone !== now && <Side key={`gone ${state.gone.key}`} art={state.gone} side={name} small={small} life="none" flip={flip} leaving />}
      {now && <Side key={now.key} art={now} side={name} small={small} life={life} flip={flip} />}
    </>
  );
  return [side("back"), side("front"), now];
}

/**
 * A drawn ring round any round picture of another page (`children`, `size` px across): the simple drawing with its one
 * slow motion. With no ring, or one of the coloured edges, the picture stands as it is.
 */
export function RingAround({ ring, size, children, className = "", ...how }) {
  const box = useRef(null);
  useResting(box);
  const [back, front, art] = useRing(ring, box, { small: true, life: "soft", ...how });
  return (
    <span ref={box} className={`ring-around ${className}`.trim()} data-drawn={art ? "" : undefined} style={{ "--u": `${(size / 120).toFixed(4)}px` }}>
      {back}
      {children}
      {front}
    </span>
  );
}
