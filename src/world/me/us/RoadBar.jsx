// The bar of the whole road (round 13): the close button, its name, the plus, and behind them nothing but a breath of the land
// itself, as the shrine's bar is a breath of its scene. What goes by under it fades into the ground it stands on: no band and no
// edge, and at the very top of the road nothing at all. One still layer with a still mask. While the road is scrolled only its
// one colour changes, looked up in a list that was made before (roadBar.js); nothing is measured and nothing blurred.
import { useEffect, useLayoutEffect, useRef } from "react";
import { setBarText } from "../../../lib/native.js";
import { inkFor, tintAt, tintsOf } from "./roadBar.js";
import "./roadBar.css";

/** Any colour a stylesheet may name, as "rgb(r g b)". */
function plain(colour) {
  if (/^(#[0-9a-f]{6}|rgb)/i.test(colour)) return colour;
  const pen = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
  pen.fillStyle = colour;
  pen.fillRect(0, 0, 1, 1);
  return `rgb(${[...pen.getImageData(0, 0, 1, 1).data].slice(0, 3).join(" ")})`;
}

const FULL = 38; // after so many points from the very top it's all there

/**
 * `list(plain)`: what lies above the hills and the hills themselves, for tintsOf (ThreadSheet.jsx): asked again when there are other
 * `rows`, or another light (`look`). `soft`: { current: (ms) => … }: the next changes of colour take that long.
 */
export default function RoadBar({ bar, scroll, stage, list, rows, look, on, soft, onClose, onAdd }) {
  const veil = useRef(null);
  const now = useRef({ list: null, look, at: 0, ink: null, colour: "", much: -1 });
  const made = useRef(null);
  made.current = list;

  useLayoutEffect(() => {
    const [node, box, state] = [scroll.current, veil.current, now.current];
    let line = 0; // where under the bar the land is looked at: at the lower edge of its words
    const paint = () => {
      const top = node.scrollTop;
      const { at, c } = tintAt(state.list, top + line, state.at);
      state.at = at;
      const colour = `rgb(${c.join(" ")})`;
      if (colour !== state.colour) box.style.backgroundColor = state.colour = colour;
      const much = Math.round(Math.min(1, Math.max(0, top / FULL)) * 50) / 50;
      if (much !== state.much) box.style.opacity = state.much = much;
      const ink = inkFor(c, state.ink);
      if (ink !== state.ink) {
        state.ink = bar.current.dataset.ink = ink;
        if (state.on) setBarText(ink === "light" ? "dark" : "light");
      }
    };
    const make = () => {
      line = bar.current.offsetHeight - 8;
      state.list = tintsOf(made.current(plain));
      paint();
    };
    // (The hour changes with the land under it, never at once.)
    if (state.list) soft.current?.(state.look === look ? 420 : 1400);
    state.look = look;
    make();
    node.addEventListener("scroll", paint, { passive: true });
    // (A window on the iPad that changes its size.)
    const size = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(make);
    size?.observe(stage.current);
    return () => (node.removeEventListener("scroll", paint), size?.disconnect());
  }, [rows, look]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let timer = 0;
    soft.current = (ms) => {
      clearTimeout(timer);
      veil.current.style.transition = `background-color ${ms}ms linear`;
      timer = setTimeout(() => veil.current && (veil.current.style.transition = ""), ms + 60);
    };
    return () => clearTimeout(timer);
  }, [soft]);

  // The clock and the battery read as the bar does, for as long as the road is open.
  useEffect(() => {
    const state = now.current;
    state.on = on;
    if (!on) return undefined;
    setBarText(state.ink === "light" ? "dark" : "light");
    return () => {
      state.on = false;
      setBarText(document.documentElement.dataset.scheme === "dark" ? "dark" : "light");
    };
  }, [on]);

  return (
    <>
      <span className="rm-veil" data-chrome="veil" aria-hidden="true">
        <span ref={veil} className="rm-veil__in" />
      </span>
      <header ref={bar} className="road-page__bar" data-chrome="">
        <button type="button" onClick={onClose} aria-label="close">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
        <h2>our road</h2>
        <button type="button" onClick={onAdd} aria-label="add a day of your own">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        </button>
      </header>
    </>
  );
}
