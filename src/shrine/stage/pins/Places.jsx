// "our places" (round 3): a folded paper map, drawn, of nowhere in particular: no location is ever read or kept. A
// small heart on each place, its name beside it, a dotted trail from one to the next, and two pawns that go along it
// together, one leg at a time: when it's tapped, and now and then by themselves. The land differs from pin to pin and
// is always the same for the same one (its `seed`).
import { useCallback, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { haptic } from "../../../lib/native.js";
import { RubyHeart } from "../art.jsx";
import { arrive } from "../taps/board.js";
import { play, still } from "../items/motion.js";
import { dice, hash } from "./memory.js";
import { useStir } from "./stir.js";

const r1 = (n) => Math.round(n * 10) / 10;
const TIP = 5; // how far the folded edge goes up and down

/** The sheet with its two folds: its outline, and the panel that lies in the shade. */
function sheet(w, h) {
  const [a, b] = [r1(w / 3), r1((w * 2) / 3)];
  return {
    edge: `M1 ${TIP + 1} ${a} 1 ${b} ${TIP + 1} ${w - 1} 1V${h - TIP - 1}L${b} ${h - 1} ${a} ${h - TIP - 1} 1 ${h - 1}Z`,
    shade: `M${a} 1 ${b} ${TIP + 1}V${h - 1}L${a} ${h - TIP - 1}Z`,
    folds: `M${a} 1V${h - TIP - 1}M${b} ${TIP + 1}V${h - 1}`,
  };
}

/** The land under it: water that comes in on one side and goes out on another, two woods, a few roads. */
function land(w, h, seed) {
  const roll = dice(seed);
  const some = (low, high) => r1(low + roll() * (high - low));
  const flip = roll() < 0.5;
  const at = (x) => r1(flip ? w - x : x);
  const y0 = some(h * 0.16, h * 0.34);
  const y1 = some(h * 0.62, h * 0.86);
  const river = `M${at(-12)} ${y0}C${at(w * 0.34)} ${r1(y0 - 18)} ${at(w * 0.3)} ${r1((y0 + y1) / 2)} ${at(w * 0.56)} ${r1((y0 + y1) / 2 + 6)}S${at(w * 0.74)} ${y1} ${at(w + 12)} ${r1(y1 - 6)}`;
  const wood = (x, y, s) => ({ x: at(x), y, s, d: `M${r1(-s)} 4C${r1(-s * 1.2)} ${r1(-s * 0.5)} ${r1(-s * 0.4)} ${r1(-s * 0.9)} 0 ${r1(-s * 0.62)}S${r1(s * 1.2)} ${r1(-s * 0.7)} ${r1(s * 1.1)} ${r1(s * 0.08)} ${r1(s * 0.3)} ${r1(s * 0.72)} ${r1(-s * 0.2)} ${r1(s * 0.6)} ${r1(-s * 0.86)} ${r1(s * 0.52)} ${r1(-s)} 4Z` });
  const woods = [wood(some(w * 0.7, w * 0.86), some(h * 0.12, h * 0.3), some(26, 34)), wood(some(w * 0.12, w * 0.28), some(h * 0.7, h * 0.86), some(24, 36))];
  if (h > 260) woods.push(wood(some(w * 0.66, w * 0.9), some(h * 0.5, h * 0.58), some(18, 24)));
  const roads = [`M${at(some(w * 0.4, w * 0.6))} -4C${at(w * 0.5)} ${r1(h * 0.3)} ${at(w * 0.86)} ${r1(h * 0.4)} ${at(some(w * 0.7, w * 0.94))} ${h + 4}`, `M${at(-4)} ${some(h * 0.48, h * 0.6)}C${at(w * 0.2)} ${r1(h * 0.5)} ${at(w * 0.3)} ${r1(h * 0.8)} ${at(some(w * 0.36, w * 0.5))} ${h + 4}`];
  return { river, woods, roads };
}

/** The first of a few places round `x y` where a tree stands on nobody's name. */
function clearing(x, y, words, w, h) {
  for (const [dx, dy] of [[0, 0], [0, 16], [0, -16], [14, 8], [-14, 8], [16, -14], [-16, -14], [0, 28], [0, -28]]) {
    const at = { x: x + dx, y: y + dy };
    if (at.x < 10 || at.x > w - 10 || at.y < 18 || at.y > h - 16) continue;
    if (words.every((b) => at.x + 7 < b.x || at.x - 7 > b.x + b.w || at.y + 7 < b.y || at.y - 11 > b.y + b.h)) return at;
  }
  return null;
}
const Tree = ({ x, y }) => (
  <g transform={`translate(${r1(x)} ${r1(y)})`}>
    <path className="pin-map__trunk" d="M0 0v5" />
    <path className="pin-map__tree" d="M0-9C4-6 5-3.5 4.6-1.2 3.8.9 1.8 1.2 0 1.2S-3.8.9-4.6-1.2C-5-3.5-4-6 0-9Z" />
  </g>
);

const Pawn = ({ who }) => (
  <svg className="pin-map__pawn" data-who={who} viewBox="0 0 14 18" aria-hidden="true" focusable="false">
    <path d="M2 16.6c0-3.2 1.9-4.2 2.7-7h4.6c.8 2.8 2.7 3.8 2.7 7Z" />
    <circle cx="7" cy="5.4" r="3.9" />
  </svg>
);

export function Places({ pin, spot }) {
  const root = useRef(null);
  const clip = `map${useId().replace(/[^\w-]/g, "")}`;
  const legs = useRef([]);
  const walk = useRef({ at: 0, way: 1, busy: false });
  const [box, setBox] = useState(null); // { w, h, hearts: [{ x, y }] }
  const names = pin.items;
  const seed = pin.seed ?? hash(pin.id) % 10_000;
  // Where each heart stands: left, right, left, right, never twice at the same place.
  const sides = useMemo(() => {
    const roll = dice(seed + 7);
    const first = roll() < 0.5 ? 0 : 1;
    return names.map((_, i) => ({ right: (i + first) % 2 === 1, in: Math.round(roll() * 14) }));
  }, [seed, names.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // The names are written first, as high as they need; then the land and the trail are drawn to fit.
  useLayoutEffect(() => {
    const node = root.current;
    if (!node) return undefined;
    const read = () => {
      const list = node.querySelector("ol");
      const hearts = [...node.querySelectorAll(".pin-map__heart")].map((heart) => ({ x: list.offsetLeft + heart.offsetLeft + heart.offsetWidth / 2, y: list.offsetTop + heart.offsetTop + heart.offsetHeight / 2 }));
      const title = node.querySelector("h3");
      const words = [...node.querySelectorAll("li > *")].map((one) => ({ x: list.offsetLeft + one.offsetLeft, y: list.offsetTop + one.offsetTop, w: one.offsetWidth, h: one.offsetHeight }));
      // (Where the pawns rest is taken as well.)
      const taken = [{ x: title.offsetLeft, y: title.offsetTop, w: 84, h: title.offsetHeight }, ...words, ...hearts.map(({ x, y }) => ({ x: x - 12, y: y + 8, w: 24, h: 22 }))];
      const next = { w: node.offsetWidth, h: node.offsetHeight, hearts, taken };
      if (next.w) setBox((was) => (JSON.stringify(was) === JSON.stringify(next) ? was : next));
    };
    read();
    if (typeof ResizeObserver === "undefined") return undefined;
    const watch = new ResizeObserver(read);
    watch.observe(node);
    return () => watch.disconnect();
  }, [names, sides]);

  const drawn = useMemo(() => {
    if (!box) return null;
    const under = land(box.w, box.h, seed);
    const trees = under.woods.flatMap(({ x, y, s }) => [clearing(x - s * 0.3, y, box.taken, box.w, box.h), clearing(x + s * 0.34, y + s * 0.2, box.taken, box.w, box.h)]).filter(Boolean);
    return { ...sheet(box.w, box.h), ...under, trees };
  }, [box, seed]);
  const trail = useMemo(
    () =>
      (box?.hearts ?? []).slice(1).map((to, i) => {
        const from = box.hearts[i];
        const [y0, y1] = [from.y + 15, to.y - 16];
        const mid = (y0 + y1) / 2;
        const bow = 12 + ((seed >> (i + 1)) % 9);
        const side = Math.sign(to.x - from.x) || 1;
        return `M${from.x} ${y0}C${from.x - side * bow} ${mid + 5} ${from.x + side * 26} ${mid + 1} ${(from.x + to.x) / 2} ${mid}S${to.x + side * bow} ${mid - 5} ${to.x} ${y1}`;
      }),
    [box, seed],
  );

  /** Where the two rest at a place: beside its heart, on the trail's side. */
  const restAt = useCallback(
    (i) => {
      const heart = box?.hearts[Math.min(i, box.hearts.length - 1)];
      const out = sides[Math.min(i, sides.length - 1)]?.right ? 1 : -1;
      return heart ? [{ x: heart.x + out * 1 - 6, y: heart.y + 13 }, { x: heart.x + out * 1 + 5, y: heart.y + 14 }] : null;
    },
    [box, sides],
  );
  const pawns = () => [...(root.current?.querySelectorAll(".pin-map__pawn") ?? [])];
  const stand = useCallback(() => {
    walk.current.at = Math.min(walk.current.at, Math.max(0, names.length - 1));
    const rest = restAt(walk.current.at);
    if (rest) pawns().forEach((pawn, i) => (pawn.style.transform = `translate(${r1(rest[i].x)}px, ${r1(rest[i].y)}px)`));
  }, [restAt, names.length]);
  useLayoutEffect(stand, [stand]);

  /** One leg on, hopping like on a board game, the second a step behind; the heart they come to is glad. */
  const go = (pressed = false) => {
    const w = walk.current;
    if (w.busy || names.length < 2 || still()) return;
    if (w.at + w.way < 0 || w.at + w.way > names.length - 1) w.way = -w.way;
    const back = w.way < 0;
    const path = legs.current[back ? w.at - 1 : w.at];
    const [from, to] = [restAt(w.at), restAt(w.at + w.way)];
    if (!path || !from || !to) return;
    w.busy = true;
    const long = path.getTotalLength();
    const hops = Math.max(4, Math.round(long / 24));
    const steps = hops * 4;
    pawns().forEach((pawn, i) => {
      const at = Array.from({ length: steps + 1 }, (_, k) => {
        const t = k / steps;
        const p = path.getPointAtLength(long * (back ? 1 - t : t));
        // (from beside the one heart onto the trail, and off it to beside the other)
        const [a, b] = [Math.max(0, 1 - t * 5), Math.max(0, t * 5 - 4)];
        const x = (p.x - 5) * (1 - a - b) + from[i].x * a + to[i].x * b;
        const y = (p.y - 8) * (1 - a - b) + from[i].y * a + to[i].y * b;
        return { transform: `translate(${r1(x)}px, ${r1(y - 6 * Math.abs(Math.sin((Math.PI * k) / 4)))}px)`, offset: t };
      });
      const run = pawn.animate(at, { duration: hops * 230, delay: i * 190, easing: "linear", fill: "backwards" });
      pawn.style.transform = at[steps].transform;
      if (i === 1)
        run.onfinish = () => {
          w.busy = false;
          if (pressed) arrive(root.current, box.hearts[w.at], to);
        };
    });
    w.at += w.way;
    const heart = root.current.querySelectorAll(".pin-map__heart")[w.at];
    play(heart, [{ transform: "none" }, { transform: "translateY(-5px) scale(1.12)", offset: 0.3 }, { transform: "scale(1.08, .9)", offset: 0.6 }, { transform: "none" }], { duration: 560, delay: hops * 230 - 40 });
  };
  useStir(root, () => go());
  return (
    <section ref={root} className="shrine-pin shrine-pin--places" {...spot} data-lively="own" aria-label={`our places: ${names.join(", ")}`} onClick={() => (haptic("light"), go(true))}>
      {drawn && (
        <svg className="pin-map__sheet" width={box.w} height={box.h} viewBox={`0 0 ${box.w} ${box.h}`} aria-hidden="true" focusable="false">
          <clipPath id={clip}>
            <path d={drawn.edge} />
          </clipPath>
          <path className="pin-map__paper" d={drawn.edge} />
          <g clipPath={`url(#${clip})`}>
            {drawn.roads.map((d) => (
              <path key={d} className="pin-map__road" d={d} />
            ))}
            {drawn.woods.map(({ x, y, d }) => (
              <g key={d} transform={`translate(${x} ${y})`}>
                <path className="pin-map__wood" d={d} />
              </g>
            ))}
            <path className="pin-map__river" d={drawn.river} />
            {drawn.trees.map((at, i) => (
              <Tree key={i} {...at} />
            ))}
            <path className="pin-map__shade" d={drawn.shade} />
          </g>
          <path className="pin-map__folds" d={drawn.folds} />
          <path className="pin-map__edge" d={drawn.edge} />
          {trail.map((d, i) => (
            <path key={i} ref={(node) => (legs.current[i] = node)} className="pin-map__trail" d={d} />
          ))}
        </svg>
      )}
      <h3>our places</h3>
      <ol>
        {names.map((name, i) => (
          <li key={i} data-right={sides[i]?.right || undefined} style={{ "--in": `${sides[i]?.in ?? 0}px` }}>
            <i className="pin-map__heart" aria-hidden="true">
              <RubyHeart />
            </i>
            <span>{name}</span>
          </li>
        ))}
      </ol>
      <Pawn who="b" />
      <Pawn who="a" />
    </section>
  );
}
