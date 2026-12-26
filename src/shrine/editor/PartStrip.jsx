// The song as a strip of bars under a window that stays put (shrine v3): the strip moves under the finger, with
// the phone's own momentum, and comes to rest on a whole second; what's in the window is what plays, also while the
// finger still has it, whenever it holds still for a moment (round 2).
//
// How it's drawn: the colours lie still underneath, and what moves over them is a sheet of the card's own paper
// with the bars cut out of it. So a bar changes colour as it passes into the window without a line of script,
// and the scrolling is WebKit's own, at the screen's full rate.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { barsOf } from "../../lib/songSpots.js";
import { haptic } from "../../lib/native.js";
import { Icon, still } from "./parts.jsx";
import { clock } from "./songs.js";

const WINDOW = 0.58; // of the strip's width
const BAR = 3;
const PITCH = 5;
const TRY_MS = 170; // the finger holds still this long: they want to hear it there

/** The paper with the bars cut out, `grown` from 0 (a flat line) to 1. */
function cut(canvas, { width, height, bars, paper, grown }) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== Math.round(width * dpr)) canvas.width = Math.round(width * dpr);
  if (canvas.height !== Math.round(height * dpr)) canvas.height = Math.round(height * dpr);
  const c = canvas.getContext("2d");
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.globalCompositeOperation = "source-over";
  c.clearRect(0, 0, width, height);
  c.fillStyle = "#ffffff";
  c.fillStyle = paper;
  c.fillRect(0, 0, width, height);
  c.globalCompositeOperation = "destination-out";
  c.beginPath();
  bars.forEach((h, i) => {
    const tall = Math.max(BAR, (0.09 + (h - 0.09) * grown) * (height - 6));
    const x = i * PITCH + (PITCH - BAR) / 2;
    const y = (height - tall) / 2;
    if (c.roundRect) c.roundRect(x, y, BAR, tall, BAR / 2);
    else c.rect(x, y, BAR, tall);
  });
  c.fill();
}

/**
 * `seconds`: how long what's shown is; `start`, `length`: the part. `table`: its loudness (null: still coming,
 * or a whole song, which no app may read: then `ruler` draws plain marks). `spots`: places to jump to.
 * `round`: what plays now. `onMove(start)` as it passes each second, `onHold()` as a finger takes it,
 * `onTry(start)` when it's held still there, `onRest(start)` when it has come to rest.
 */
export default function PartStrip({ seconds, start, length, table, ruler = false, spots = [], round, onMove, onHold, onTry, onRest }) {
  const outer = useRef(null);
  const scroller = useRef(null);
  const canvas = useRef(null);
  const paper = useRef(null);
  const [wide, setWide] = useState(() => Math.min(560, window.innerWidth));
  const view = Math.round((wide * WINDOW) / PITCH) * PITCH;
  const side = (wide - view) / 2;
  const perSecond = view / length;
  const total = Math.max(view, Math.round(seconds * perSecond));
  const last = Math.max(0, Math.floor(seconds) - length);
  const hand = useRef({ now: start, own: true, touching: false, held: false, timer: 0, tries: 0, tried: null, felt: 0 });
  const latest = useRef({});
  latest.current = { perSecond, last, onMove, onHold, onTry, onRest };

  useLayoutEffect(() => {
    const measure = () => outer.current?.clientWidth && setWide(outer.current.clientWidth);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(outer.current);
    return () => watch.disconnect();
  }, []);

  // The bars: cut at once when they're known already, growing out of the line when they've just come.
  const waited = useRef(false);
  useLayoutEffect(() => {
    const node = canvas.current;
    if (!node) return undefined;
    const height = node.parentElement.clientHeight;
    const colour = getComputedStyle(paper.current.firstElementChild).backgroundColor;
    const count = Math.max(1, Math.floor(total / PITCH));
    const bars = table ? barsOf(table, count) : Array.from({ length: count }, () => 0.09);
    const draw = (grown) => cut(node, { width: total, height, bars, paper: colour, grown });
    const grows = table && waited.current && !still();
    waited.current = !table;
    if (!grows) return void draw(1);
    let frame = 0;
    const t0 = performance.now();
    const step = (now) => {
      const t = Math.min(1, Math.max(0, (now - t0) / 340));
      draw(1 - (1 - t) ** 3);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    draw(0);
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      draw(1);
    };
  }, [table, total]);

  // To where the part starts: at once when the strip itself changed, gliding when only the start did.
  const placed = useRef(null);
  useLayoutEffect(() => {
    const node = scroller.current;
    const h = hand.current;
    const to = start * perSecond;
    const strip = `${perSecond}:${seconds}`;
    const same = placed.current === strip;
    placed.current = strip;
    if (same && (h.touching || (h.now === start && Math.abs(node.scrollLeft - to) < 2))) return;
    h.now = start;
    h.own = true;
    node.scrollTo({ left: to, behavior: same && !still() ? "smooth" : "instant" });
  }, [start, perSecond, seconds]);

  const rest = () => {
    const h = hand.current;
    clearTimeout(h.timer);
    h.timer = setTimeout(() => {
      if (h.touching) return;
      const moved = h.held;
      h.held = false;
      h.own = false;
      h.tried = null;
      if (moved) latest.current.onRest?.(h.now);
    }, 130);
  };
  const onScroll = () => {
    const h = hand.current;
    const { perSecond: per, last: end } = latest.current;
    if (!h.own) {
      if (!h.held) {
        h.held = true;
        latest.current.onHold?.();
      }
      const s = Math.max(0, Math.min(end, Math.round(scroller.current.scrollLeft / per)));
      if (s !== h.now) {
        h.now = s;
        latest.current.onMove?.(s);
        const t = performance.now();
        if (t - h.felt > 55) {
          h.felt = t;
          haptic("selection");
        }
      }
      clearTimeout(h.tries);
      h.tries = setTimeout(() => {
        if (!h.touching || h.tried === h.now) return;
        h.tried = h.now;
        latest.current.onTry?.(h.now);
      }, TRY_MS);
    }
    rest();
  };
  useEffect(
    () => () => {
      clearTimeout(hand.current.timer);
      clearTimeout(hand.current.tries);
    },
    [],
  );
  const down = () => Object.assign(hand.current, { touching: true, own: false });
  const up = () => {
    hand.current.touching = false;
    rest();
  };
  const jump = (at) => {
    const s = Math.max(0, Math.min(last, Math.round(at)));
    haptic("light");
    latest.current.onRest?.(s);
  };
  const run = round ? { animationDuration: `${round.length}s`, animationDelay: `${Math.min(0, round.at - Date.now()) / 1000}s` } : null;
  return (
    <div
      ref={outer}
      className="part-strip"
      data-sheet-no-drag
      data-waiting={(!table && !ruler) || undefined}
      data-fixed={last === 0 || undefined}
      style={{ "--view": `${view}px`, "--side": `${side}px` }}
    >
      <div className="part-strip__ink" aria-hidden="true">
        <span>{round && <i key={round.at} style={run} />}</span>
      </div>
      <div
        ref={scroller}
        className="part-strip__scroll"
        role="slider"
        tabIndex={0}
        aria-label="where the song starts"
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={start}
        aria-valuetext={`from ${clock(start)} to ${clock(start + length)}`}
        onScroll={onScroll}
        onTouchStart={down}
        onTouchEnd={up}
        onTouchCancel={up}
        onWheel={() => (hand.current.own = false)}
        onKeyDown={(event) => {
          const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
          if (!by) return;
          event.preventDefault();
          jump(start + by);
        }}
      >
        <div
          ref={paper}
          className="part-strip__paper"
          style={{ width: total + side * 2 }}
          onClick={(event) => {
            const x = event.clientX - event.currentTarget.getBoundingClientRect().left - side;
            if (x >= 0 && x <= total && last > 0) jump(x / perSecond);
          }}
        >
          <span className="part-strip__end" data-side="left" />
          <span className="part-strip__end" data-side="right" />
          <div className="part-strip__bars" style={{ left: side, width: total }}>
            {ruler ? <span className="part-strip__ruler" /> : <canvas ref={canvas} style={{ width: total }} aria-hidden="true" />}
          </div>
          {ruler &&
            Array.from({ length: Math.floor(seconds / 15) + 1 }, (_, i) => (
              <span key={i} className="part-strip__time" style={{ left: side + i * 15 * perSecond }} aria-hidden="true">
                {clock(i * 15)}
              </span>
            ))}
          {spots.map((spot) => (
            <span key={spot.key} className="part-strip__spot" style={{ left: side + spot.at * perSecond }} aria-hidden="true">
              <Icon name="heart" />
            </span>
          ))}
          {Array.from({ length: last + 1 }, (_, s) => (
            <span key={s} className="part-strip__stop" style={{ left: side + s * perSecond }} />
          ))}
        </div>
      </div>
      <div className="part-strip__window" aria-hidden="true">
        {round && (
          <span key={round.at} className="part-strip__run" style={run}>
            <i />
          </span>
        )}
      </div>
    </div>
  );
}
