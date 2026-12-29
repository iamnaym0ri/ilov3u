import { useEffect, useState } from "react";

// The small shows on a game's start page: a few seconds of the real game, round and round. A scene is
// a list of beats (ms each); it's drawn once per beat, and what differs glides there on `transform`
// and `opacity`, so a show costs a handful of renders a round and nothing between them. Everything
// is placed on a table of 320 by 240 units, from its middle. Little motion: it rests on one beat (`rest`).

const still = () => typeof matchMedia === "function" && (matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.littleMotion === "off");

/** `children(beat)` draws the scene; the last beat is the fade before the next round. */
export function Scene({ beats, rest = beats.length - 2, children }) {
  const [now, setNow] = useState(() => (still() ? { beat: rest, round: 0 } : { beat: 0, round: 0 }));
  useEffect(() => {
    if (still()) return undefined;
    // Out of sight (the app in the background): the round waits where it is.
    const timer = setTimeout(function next() {
      if (document.hidden) return void setTimeout(() => setNow((was) => ({ ...was })), 1000);
      setNow((was) => (was.beat + 1 < beats.length ? { ...was, beat: was.beat + 1 } : { beat: 0, round: was.round + 1 }));
    }, beats[now.beat]);
    return () => clearTimeout(timer);
  }, [now]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="demo">
      <div className="demo__scene" key={now.round} data-end={now.beat === beats.length - 1 || undefined}>
        {children(now.beat)}
      </div>
    </div>
  );
}

/** A size in the table's units. */
export const u = (n) => `calc(${n} * var(--u))`;

/** Something on the table, its middle at (x, y). It glides to wherever the next beat puts it. */
export function At({ x, y, w, h = w, s = 1, r = 0, o = 1, ms = 440, wait = 0, ease = "var(--go)", className = "", style, children, ...rest }) {
  return (
    <span
      className={`demo-at ${className}`.trim()}
      style={{
        ...(w ? { width: u(w), height: u(h) } : {}),
        transform: `translate(calc(${x} * var(--u) - 50%), calc(${y} * var(--u) - 50%)) rotate(${r}deg) scale(${s})`,
        opacity: o,
        transition: `transform ${ms}ms ${ease} ${wait}ms, opacity ${Math.min(ms, 260)}ms ease ${wait}ms`,
        ...style,
      }}
      {...rest}
    >
      {children}
    </span>
  );
}

/** Whoever's playing: a fingertip. */
export const Finger = ({ down = false, ...at }) => <At w={30} className="demo-finger" data-down={down || undefined} ms={520} ease="var(--move)" {...at} />;

/** A shape popping in where it is, `after` ms into its beat (its own animation, so it doesn't glide). */
export const pick = (beat, ...steps) => steps.findLast(([from]) => beat >= from)?.[1];
