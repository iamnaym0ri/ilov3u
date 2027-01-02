// What every show stands on: whether it's awake, a small script for playing by itself, the finger that shows how, and two drawn faces.
import { createContext, useContext, useEffect, useRef } from "react";
import { still } from "../../shared/edit/motion.js";

/** False while it's out of sight, covered, or the phone is put away: whatever a show moves by itself (frames, timers) rests then. CSS rests by itself. */
export const Awake = createContext(true);
export const useAwake = () => useContext(Awake);

/**
 * Plays by itself, over and over, while `on`: `script` is an async function of `{ wait, alive }`. Written as it happens: move the
 * finger, `await wait(600)`, tap, … Whenever it's switched off, what it still waits for never comes. Never with motion reduced: the
 * show stands in its prettiest still then.
 */
export function useScript(script, on, { pause = 2400 } = {}) {
  const latest = useRef(script);
  latest.current = script;
  useEffect(() => {
    if (!on || still()) return undefined;
    let alive = true;
    const timers = new Set();
    const wait = (ms) =>
      new Promise((go) => {
        const timer = setTimeout(() => (timers.delete(timer), alive && go()), ms);
        timers.add(timer);
      });
    (async () => {
      while (alive) {
        await latest.current({ wait, alive: () => alive });
        await wait(pause);
      }
    })();
    return () => {
      alive = false;
      timers.forEach(clearTimeout);
    };
  }, [on, pause]);
}

/** Calls `onTried` once, however often they do it. */
export function useTried(onTried) {
  const told = useRef(false);
  const latest = useRef(onTried);
  latest.current = onTried;
  return useRef(() => {
    if (told.current) return;
    told.current = true;
    latest.current?.();
  }).current;
}

/**
 * The fingertip that shows how: at `x`, `y` of the show (px), `down` while it touches, gone without `on`. `ms`: how long it takes to get
 * there. `turn`: where the hand comes from, in degrees: below (-14), from the right (-84), from the left (84): never over words.
 */
export function Finger({ x, y, down = false, on = true, ms = 520, turn = -14 }) {
  return (
    <span className="tr-finger" data-on={on || undefined} data-down={down || undefined} style={{ transform: `translate3d(${x}px, ${y}px, 0)`, transitionDuration: `${ms}ms, 200ms` }} aria-hidden="true">
      <i />
      <svg viewBox="-16 -8 48 60" style={{ "--tr-turn": `${turn}deg` }} focusable="false">
        <path className="tr-finger__hand" d="M-7 46V6.500a7 7 0 0 1 14 0V24c2-1.600 7.500-1 8 2.500 2.500-1.200 7-.2 7 3.500 3 0 6 1.500 6 5.500V46c0 3-1.500 5-4 6H-2c-3-1-5-3-5-6Z" />
        <path className="tr-finger__nail" d="M-3.800 8V5.800a3.800 3.800 0 0 1 7.600 0V8c0 2-1.600 3.400-3.800 3.400S-3.800 10-3.800 8Z" />
      </svg>
    </span>
  );
}

/** bun and mochi, as the intro has them: drawn, made up. */
const DRAWN = {
  bun: { back: "#f8dcea", hair: "M12 42c0-15 9-25.5 20-25.5S52 27 52 42v12H12z", over: false, hairColour: "#7b4a36", top: "#d993b5", skin: "#f2c9a6", cy: 35, r: 11.5 },
  mochi: { back: "#ffe4d2", hair: "M19 33c-1.2-9.5 5-16.5 13-16.5S46.2 23.5 45 33c-2.6-4.8-7.2-7.4-13-7.4S21.6 28.2 19 33z", over: true, hairColour: "#3a2a2e", top: "#8fa8d6", skin: "#e8b48f", cy: 34, r: 12 },
};
/** Somebody's face, filling its box: their own picture, one of the two drawn ones, or else the first letter of their name. */
export function Face({ who, className = "" }) {
  const p = DRAWN[who?.drawn];
  if (who?.picture) return <img className={`tr-face ${className}`} src={who.picture} alt="" draggable={false} />;
  if (!p) return <span className={`tr-face tr-face--letter ${className}`} aria-hidden="true">{[...(who?.name ?? "")][0] ?? "♥"}</span>;
  const hair = <path d={p.hair} fill={p.hairColour} />;
  return (
    <svg className={`tr-face ${className}`} viewBox="0 0 64 64" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <rect x="-20" y="-20" width="104" height="104" fill={p.back} />
      {!p.over && hair}
      <path d="M9 68c0-12 10-18.500 23-18.500S55 56 55 68z" fill={p.top} />
      <circle cx="32" cy={p.cy} r={p.r} fill={p.skin} />
      {p.over && hair}
      <g fill="none" stroke="#6b4434" strokeWidth="1.700" strokeLinecap="round">
        <path d="M25.800 34.500q1.800-2 3.600 0M34.600 34.500q1.800-2 3.600 0M29.300 39.300q2.700 2.500 5.400 0" />
      </g>
    </svg>
  );
}
