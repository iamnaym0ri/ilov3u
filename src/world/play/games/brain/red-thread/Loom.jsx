// The board itself: pins on felt, the ends on their buttons, and a canvas with the threads between them.
// The canvas is painted only while something moves (a finger, a string that still rings, a thread that
// falls); React hears of a move only when the thread reaches another pin.
import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef } from "react";
import { prefersLessMotion } from "../../../../../shared/effects.js";
import { endAt, isTied, threadAt } from "./logic.js";
import { End, PAIRS } from "./pairs.jsx";
import { along, drawStitches, drawYarn, route } from "./yarn.js";

const SWING = 0.17; // of a cell
const HINT_MS = 7000;
const HEART = "M0 9.5C-9 3.3-12-2.2-10.2-6.6-8.3-11-2.3-11.2 0-6.7 2.3-11.2 8.3-11 10.2-6.6 12-2.2 9 3.3 0 9.5z";

/** The pins, drawn once: bare ones stand up off the felt, one with a thread round it is pressed in. */
function pins(cell, scale) {
  const paint = (r, draw) => {
    const canvas = document.createElement("canvas");
    canvas.w = r * 4;
    canvas.width = canvas.height = Math.ceil(canvas.w * scale);
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);
    ctx.translate(r * 2, r * 2);
    draw(ctx, r);
    return canvas;
  };
  const dot = (ctx, x, y, r, fill) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  return {
    bare: paint(Math.max(3.6, cell * 0.088), (ctx, r) => {
      dot(ctx, 0, r * 0.62, r * 1.06, "rgba(6, 22, 28, 0.42)");
      dot(ctx, 0, 0, r, "#7b5a2c");
      dot(ctx, 0, -r * 0.08, r * 0.76, "#f1cd86");
      dot(ctx, -r * 0.24, -r * 0.34, r * 0.27, "#fffbea");
    }),
    held: paint(Math.max(2.7, cell * 0.062), (ctx, r) => {
      dot(ctx, 0, 0, r * 1.1, "#5e3c22");
      dot(ctx, 0, -r * 0.1, r * 0.72, "#ffe2a4");
    }),
  };
}

const Loom = forwardRef(function Loom({ board, threads, hand, cell, picked, hops, glad, hint, done, label, onDown, onMove, onUp, onTap, children }, ref) {
  const { size: n, paths, kinds } = board;
  const canvas = useRef(null);
  const root = useRef(null);
  const now = useRef({});
  now.current = { board, threads, hand, cell, hint, done };
  const live = useRef({ raf: 0, last: 0, swings: new Map(), scraps: [], tip: null, finger: null, hintAt: 0, heartAt: 0, pins: null });
  const width = Math.max(9, cell * 0.25);
  const edge = Math.round(cell * 0.12);
  const box = n * cell + edge * 2;

  const at = (i) => [edge + ((i % n) + 0.5) * cell, edge + (Math.floor(i / n) + 0.5) * cell];
  const look = (pair) => PAIRS[now.current.board.kinds[pair]];

  // ---------- painting ----------
  const paint = useRef(null);
  paint.current = (time) => {
    const ctx = canvas.current?.getContext("2d");
    const s = live.current;
    if (!ctx || !s.pins) return false;
    const { board: b, threads: laid, hand: held, hint: shown } = now.current;
    const dt = s.last ? Math.min(0.05, (time - s.last) / 1000) : 0.016;
    s.last = time;
    let more = false;
    ctx.clearRect(0, 0, box, box);
    const used = new Set(laid.flat());
    for (let i = 0; i < n * n; i++) if (!used.has(i) && endAt(b, i) === -1) ctx.drawImage(s.pins.bare, at(i)[0] - s.pins.bare.w / 2, at(i)[1] - s.pins.bare.w / 2, s.pins.bare.w, s.pins.bare.w);

    if (shown) {
      const age = time - s.hintAt;
      const going = Math.min(1, age / 700);
      const fade = Math.min(1, Math.max(0, (HINT_MS - age) / 500));
      if (fade > 0) {
        drawStitches(ctx, route(b.paths[shown.pair].map(at), cell), look(shown.pair), width, 1 - (1 - going) ** 3, 0.95 * fade);
        more = age < 760 || age > HINT_MS - 560 ? true : more;
        if (!more) {
          clearTimeout(s.wait);
          s.wait = setTimeout(() => wake(), Math.max(16, HINT_MS - 540 - age));
        }
      }
    }

    const order = laid.map((_, p) => p).sort((x, y) => (x === held?.pair) - (y === held?.pair));
    for (const p of order) {
      const path = laid[p];
      const mine = held?.pair === p;
      const tied = isTied(b, p, path);
      if (path.length < 2 && !mine) continue;
      const stops = (path.length ? path : held.path).map(at);
      if (mine && s.finger && !tied) {
        // The loose end goes to the finger, as far as the yarn reaches.
        const [lx, ly] = stops.at(-1);
        let dx = s.finger[0] - lx, dy = s.finger[1] - ly;
        const far = Math.hypot(dx, dy) || 1, reach = Math.min(far, cell * 0.72);
        dx = (dx / far) * reach;
        dy = (dy / far) * reach;
        s.tip ??= [lx, ly];
        const pull = 1 - Math.exp(-30 * dt);
        s.tip[0] += (lx + dx - s.tip[0]) * pull;
        s.tip[1] += (ly + dy - s.tip[1]) * pull;
        if (Math.hypot(lx + dx - s.tip[0], ly + dy - s.tip[1]) > 0.4) more = true;
        if (Math.hypot(s.tip[0] - lx, s.tip[1] - ly) > 2) stops.push([...s.tip]);
      } else if (!tied && path.length > 1) {
        // Let go: the end hangs a little past its last pin.
        const [a, z] = [stops.at(-2), stops.at(-1)];
        stops.push([z[0] + (z[0] - a[0]) * 0.26, z[1] + (z[1] - a[1]) * 0.26 + cell * 0.1]);
      }
      const swing = s.swings.get(p);
      let out = 0, beat = 0;
      if (swing) {
        swing.t += dt;
        out = swing.t < 0 ? 0 : swing.out * Math.exp(-4.6 * swing.t);
        beat = swing.t * 44;
        if (swing.t > 0 && out < 0.35) s.swings.delete(p);
        else more = true;
      }
      drawYarn(ctx, route(stops, cell, out, beat), look(p), width);
      if (mine && s.finger && !tied) {
        const [x, y] = stops.at(-1);
        ctx.fillStyle = look(p).ink;
        ctx.beginPath();
        ctx.arc(x, y, width * 0.74, 0, 7);
        ctx.fill();
        ctx.fillStyle = look(p).colour;
        ctx.beginPath();
        ctx.arc(x, y, width * 0.56, 0, 7);
        ctx.fill();
        ctx.strokeStyle = look(p).ply;
        ctx.lineWidth = width * 0.13;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(x, y, width * 0.3, 2.6, 4.9);
        ctx.stroke();
      }
    }
    for (const i of used) if (endAt(b, i) === -1) ctx.drawImage(s.pins.held, at(i)[0] - s.pins.held.w / 2, at(i)[1] - s.pins.held.w / 2, s.pins.held.w, s.pins.held.w);

    // What was cut loose falls off the pins.
    s.scraps = s.scraps.filter((scrap) => (scrap.t += dt) < 0.62);
    for (const scrap of s.scraps) {
      more = true;
      const t = scrap.t;
      drawYarn(ctx, scrap.points.map(([x, y], i) => [x + Math.sin(i * 0.5 + t * 9) * t * 9 + scrap.lean * t * 40, y + 760 * t * t * (0.55 + (i / scrap.points.length) * 0.45)]), scrap.look, width * (1 - t * 0.4), { alpha: Math.min(1, (0.62 - t) / 0.3), shade: false });
    }

    // The end of a board: a heart runs along the red thread, from me to them.
    if (s.heartAt) {
      const t = (time - s.heartAt) / 950;
      if (t > 0 && t < 1) {
        const go = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
        const mine = laid[0][0] === b.paths[0][0] ? laid[0] : [...laid[0]].reverse();
        const [x, y] = along(route(mine.map(at), cell), go);
        const big = (cell / 40) * (1 + Math.sin(t * Math.PI * 6) * 0.12) * Math.min(1, t * 9, (1 - t) * 9);
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(big, big);
        const heart = new Path2D(HEART);
        ctx.lineWidth = 5;
        ctx.lineJoin = "round";
        ctx.strokeStyle = "#8f1330";
        ctx.stroke(heart);
        ctx.fillStyle = "#fff4f1";
        ctx.fill(heart);
        ctx.restore();
      }
      if (t < 1) more = true;
      else s.heartAt = 0;
    }
    return more;
  };
  const wake = () => {
    const s = live.current;
    if (s.raf) return;
    s.last = 0;
    const go = (time) => {
      s.raf = 0;
      if (paint.current(time) || s.finger) s.raf = requestAnimationFrame(go);
    };
    s.raf = requestAnimationFrame(go);
  };

  useLayoutEffect(() => {
    const scale = Math.min(3, window.devicePixelRatio || 1);
    const node = canvas.current;
    node.width = node.height = Math.round(box * scale);
    node.getContext("2d").setTransform(scale, 0, 0, scale, 0, 0);
    live.current.pins = pins(cell, scale);
    paint.current(performance.now());
  }, [box, cell]);
  useLayoutEffect(() => {
    paint.current(performance.now());
    wake();
  }, [threads, hand, hint, board]);
  useEffect(() => {
    if (hint) live.current.hintAt = performance.now();
    wake();
  }, [hint]);
  useEffect(
    () => () => {
      cancelAnimationFrame(live.current.raf);
      clearTimeout(live.current.wait);
    },
    [],
  );

  useImperativeHandle(ref, () => ({
    /** A thread rings: it swings between its pins until it's still. */
    ring(pair, later = 0, much = 1) {
      if (prefersLessMotion()) return;
      live.current.swings.set(pair, { t: -later, out: cell * SWING * much });
      wake();
    },
    /** These pins of a pair's thread came loose. */
    drop(pair, cells) {
      if (prefersLessMotion() || cells.length < 2) return;
      live.current.scraps.push({ t: 0, look: look(pair), lean: cells[0] % 2 ? 1 : -1, points: route(cells.map(at), cell) });
      wake();
    },
    heart() {
      if (prefersLessMotion()) return;
      live.current.heartAt = performance.now();
      wake();
    },
  }));

  // ---------- the finger ----------
  const pointer = useRef(null);
  const where = (event) => {
    const rect = canvas.current.getBoundingClientRect();
    const grown = rect.width / box || 1;
    return [(event.clientX - rect.left) / grown, (event.clientY - rect.top) / grown];
  };
  const under = ([x, y], loose = true) => {
    const c = Math.max(0, Math.min(n - 1, Math.floor((x - edge) / cell))), r = Math.max(0, Math.min(n - 1, Math.floor((y - edge) / cell)));
    const i = r * n + c;
    const [mx, my] = at(i);
    // Between two pins nobody has been reached yet (and a corner cut a little short is no detour).
    return loose || Math.max(Math.abs(x - mx), Math.abs(y - my)) < cell * 0.42 || x < 0 || y < 0 || x > box || y > box ? i : -1;
  };
  const down = (event) => {
    if (!event.isPrimary || pointer.current !== null) return;
    event.preventDefault();
    const spot = where(event);
    root.current.setPointerCapture?.(event.pointerId);
    pointer.current = event.pointerId;
    const got = onDown(under(spot));
    live.current.tip = null;
    live.current.finger = got ? spot : null;
    wake();
  };
  const move = (event) => {
    if (event.pointerId !== pointer.current) return;
    const spot = where(event);
    if (live.current.finger) live.current.finger = spot;
    const i = under(spot, false);
    if (i !== -1) onMove(i);
    wake();
  };
  const up = (event) => {
    if (event.pointerId !== pointer.current) return;
    pointer.current = null;
    live.current.finger = live.current.tip = null;
    onUp(event.type === "pointercancel");
    wake();
  };

  const ends = useMemo(() => paths.flatMap((path, pair) => [[path[0], pair, 0], [path.at(-1), pair, 1]]), [paths]);
  const arrows = (event) => {
    const way = { ArrowUp: -n, ArrowDown: n, ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!way) return;
    event.preventDefault();
    const next = Number(event.target.dataset.cell) + way;
    root.current.querySelector(`[data-cell="${next}"]`)?.focus();
  };
  return (
    <div ref={root} className="rth-felt" style={{ width: box, height: box, "--rth-cell": `${cell}px` }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} data-done={done || undefined}>
      <span className="rth-hem" aria-hidden="true" />
      <canvas ref={canvas} className="rth-yarn" style={{ width: box, height: box }} aria-hidden="true" />
      {ends.map(([i, pair, side]) => {
        const [x, y] = at(i);
        const tied = isTied(board, pair, threads[pair]);
        return (
          <span
            key={`${i}`}
            className="rth-end"
            data-us={pair === 0 || undefined}
            data-tied={tied || undefined}
            data-picked={(picked === pair && !tied) || undefined}
            style={{ left: x, top: y, "--c": PAIRS[kinds[pair]].colour, "--i": PAIRS[kinds[pair]].ink, "--d": (Math.floor(i / n) + (i % n)) % (n * 2) }}
            aria-hidden="true"
          >
            <span key={hops[pair] ?? 0} className="rth-button" data-hop={hops[pair] ? (side ? "b" : "a") : undefined}>
              <End kind={kinds[pair]} side={side} glad={pair === 0 && glad} />
            </span>
          </span>
        );
      })}
      <div className="rth-cells" role="group" aria-label={label} style={{ inset: edge, gridTemplateColumns: `repeat(${n}, 1fr)` }} onKeyDown={arrows}>
        {Array.from({ length: n * n }, (_, i) => {
          const end = endAt(board, i), pair = end !== -1 ? end : threadAt(threads, i);
          const what = pair === -1 ? "a bare pin" : PAIRS[kinds[pair]];
          const name = end !== -1 ? `${what.names[paths[pair][0] === i ? 0 : 1]}${isTied(board, pair, threads[pair]) ? ", tied" : ""}` : pair === -1 ? what : pair ? `thread of the ${what.names.join(" and the ")}` : "your red thread";
          return <button key={i} type="button" data-cell={i} tabIndex={i ? -1 : 0} disabled={done} aria-label={`row ${Math.floor(i / n) + 1}, column ${(i % n) + 1}: ${name}`} onClick={(event) => event.detail === 0 && onTap(i)} />;
        })}
      </div>
      {children?.(at)}
    </div>
  );
});
export default Loom;
