import { memo, useEffect, useImperativeHandle, useLayoutEffect, useRef } from "react";
import { feel } from "../../_solo/feel.js";
import { nope, spring, squash } from "../../_solo/motion.js";
import { useDrag } from "../../_solo/show.jsx";
import { usePiece } from "../../_solo/paint.jsx";
import { carry } from "../_kit/carry.js";
import { badge, bulb, dropper, heartBack, heartFront, paneArt, potBack, potFront } from "./clubArt.js";
import { BOX, FULL, levelOf, paintGlass } from "./glass.js";
import "./paint.css";

// The colour club's paint, shared by the game alone and the one for two: a heart of glass in two halves with a pane between
// them, so the eye can compare what's in them, and the pots the drops are taken from.

const TOP = 44, TALL = 366;
const WIDE = 340, ALL = [0, -TOP, 300, TALL], PANE = [136, 24, 28, 230]; // (as wide as the heart ever gets; what of its drawing is where)
/** One of its pictures (clubArt.js). */
const Glass = memo(({ of, box = ALL, art, className }) => {
  const one = usePiece(`club:${of}`, () => ({ svg: art() }), box, (WIDE * box[2]) / 300, { soon: true });
  return <span className={className} aria-hidden="true">{one && <img src={one.url} alt="" draggable="false" />}</span>;
});

/**
 * `left`, `right`: the colours in it (null: empty), `leftDrops`, `rightDrops`: how full (left out: to the brim). `round`: a new one
 * lets the old colour run out first. `cork`: the half that's closed. `joined`: the pane is pulled out and both run together.
 * `api.current`: pour(side, dropHex, { hex, drops }, wait), mouthAt(side), jolt(force), the node itself.
 */
export function GlassHeart({ left, right, leftDrops, rightDrops, round = 0, leftName, rightName, cork = "l", score = null, joined = false, label, api, children }) {
  const root = useRef(null);
  const canvas = useRef(null);
  const glass = useRef(null);
  const waiting = useRef({ l: 0, r: 0 });
  const timers = useRef([]);
  const seen = useRef(null);
  const want = { l: [left, leftDrops == null ? FULL : levelOf(leftDrops)], r: [right, rightDrops == null ? FULL : levelOf(rightDrops)] };
  const latest = useRef(want);
  latest.current = want;

  useLayoutEffect(() => {
    const one = paintGlass(canvas.current);
    glass.current = one;
    const fit = () => canvas.current && one.size(canvas.current.clientWidth);
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(canvas.current);
    seen.current = null;
    const late = timers.current;
    // Now and then a little air goes up in it.
    const air = setInterval(() => document.visibilityState !== "hidden" && one.still && one.bubble(Math.random() < 0.5 ? "l" : "r"), 7600);
    return () => {
      watch.disconnect();
      clearInterval(air);
      late.forEach(clearTimeout);
      one.end();
    };
  }, []);

  useLayoutEffect(() => {
    const before = seen.current;
    seen.current = { left, right, l: want.l[1], r: want.r[1], round };
    const fresh = Boolean(before && before.round !== round);
    for (const [side, key] of [["l", "left"], ["r", "right"]]) {
      if (before && !fresh && before[key] === seen.current[key] && before[side] === want[side][1]) continue;
      if (waiting.current[side]) continue; // (the drop that's on its way brings it)
      glass.current.set(side, ...want[side], { fresh });
    }
  }, [left, right, want.l[1], want.r[1], round]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => glass.current.join(joined), [joined]);

  useImperativeHandle(api, () => ({
    node: root.current,
    jolt: (force) => glass.current.jolt(force),
    mouthAt(side = "r") {
      const box = canvas.current.getBoundingClientRect();
      const one = box.width / BOX.w;
      return [box.left + glass.current.mouth(side) * one, box.top + (TOP - 1) * one, box];
    },
    pour(side, hex, after, wait = 0) {
      waiting.current[side]++;
      const land = () => {
        waiting.current[side]--;
        feel("step", Math.min(9, (after.drops ?? 1) - 1));
        if (waiting.current[side]) glass.current.set(side, after.hex, levelOf(after.drops));
        else glass.current.set(side, ...latest.current[side]);
      };
      timers.current.push(setTimeout(() => glass.current.drip(side, hex, land), wait));
    },
  }), []);

  return (
    <span ref={root} className="mk-glass" data-joined={joined || undefined} role="img" aria-label={label}>
      <Glass of="back" art={heartBack} className="mk-glass__layer" />
      <canvas ref={canvas} className="mk-glass__paint" aria-hidden="true" />
      {(!left && leftName) || (!right && rightName) ? (
        <svg className="mk-glass__names" viewBox={`0 ${-TOP} 300 ${TALL}`} aria-hidden="true">
          {!left && leftName && <text className="mk-glass__name" x="88" y="118">{leftName}</text>}
          {!right && rightName && <text className="mk-glass__name" x="212" y="118">{rightName}</text>}
        </svg>
      ) : null}
      <Glass of="pane" box={PANE} art={paneArt} className="mk-glass__pane" />
      <Glass key={cork} of={`front:${cork}`} art={() => heartFront(cork)} className="mk-glass__layer" />
      {children}
      {score != null && (
        <span className="mk-score" key={score} aria-hidden="true">
          <svg viewBox="0 0 150 60"><path d="M4 4C30 20 54 27 75 28C96 27 120 20 146 4" /></svg>
          <b>
            {score}
            <small>%</small>
          </b>
        </span>
      )}
    </span>
  );
}
/** A small drawing that stands in the page as it is. */
export const Thing = memo(({ of, box, className, style }) => <svg className={className} style={style} viewBox={box} aria-hidden="true" dangerouslySetInnerHTML={{ __html: of }} />);

const LEAN = [9, -8, 7, -10]; // (how each dropper stands in its pot)
const LIFT_MS = 210, AGAIN_MS = 120, STAY_MS = 330;
/**
 * The pots on the table, a dropper standing in each. A tap (or a dropper carried over and let go) takes a drop to the glass:
 * `paints`: [{ id, name, hex, count, spent }], `onDrop(id)` puts it in the mix and answers { hex, drops } (what the half holds
 * then), or nothing when it can't. `side`: which half it goes into.
 */
export function Pots({ paints, glass, side = "r", onDrop, label = "paint pots: tap one for a drop", className = "" }) {
  const nodes = useRef({});
  const out = useRef(null); // the dropper that's away: { id, home, next }
  useEffect(() => () => clearTimeout(out.current?.home), []);

  const back = () => {
    if (!out.current) return;
    clearTimeout(out.current.home);
    const node = nodes.current[out.current.id];
    out.current = null;
    if (node) spring(node, null, {}, { kind: "set" });
  };
  function drip(paint, from = null) {
    const node = nodes.current[paint.id];
    const pot = node?.closest(".mk-pot");
    if (!node || !glass.current) return;
    const after = onDrop(paint.id);
    if (!after) {
      feel("nope");
      nope(pot.querySelector(".mk-pot__all"), { far: 5 });
      return void (from && spring(node, from, {}, { kind: "set" }));
    }
    const time = performance.now();
    if (out.current && out.current.id !== paint.id) back();
    let wait = Math.max(0, (out.current?.next ?? 0) - time);
    if (!out.current || from) {
      const [x, y] = glass.current.mouthAt(side);
      // (Where its tip is when it stands in its pot.)
      const home = pot.querySelector(".mk-pot__tip").getBoundingClientRect();
      feel("lift");
      spring(node, from, { x: x - home.left, y: y - home.top, rotate: -LEAN[paints.indexOf(paint) % 4] }, { kind: [760, 47], hold: true });
      wait = from ? 130 : LIFT_MS;
      out.current = { id: paint.id };
    }
    clearTimeout(out.current.home);
    out.current.next = time + wait + AGAIN_MS;
    out.current.home = setTimeout(back, wait + STAY_MS);
    glass.current.pour(side, paint.hex, after, wait);
    squash(node.querySelector(".mk-pip__bulb"), { hard: 1.5, delay: Math.max(0, wait - 40) });
  }
  return (
    <div className={`mk-pots ${className}`.trim()} role="group" aria-label={label} style={{ "--pots": paints.length }}>
      {paints.map((paint, i) => (
        <Pot key={paint.id} paint={paint} lean={LEAN[i % 4]} seed={i + 1} nodes={nodes} onDrip={drip} over={(x, y) => {
          const box = glass.current?.node?.getBoundingClientRect();
          return Boolean(box) && x > box.left - 10 && x < box.right + 10 && y > box.top - 40 && y < box.bottom;
        }} />
      ))}
    </div>
  );
}

const [BULB, BADGE] = [bulb(), badge()];
function Pot({ paint, lean, seed, nodes, onDrip, over }) {
  const held = useRef(null);
  useEffect(() => () => held.current?.end(), []);
  const drag = useDrag({
    start() {
      held.current = carry(nodes.current[paint.id], { lift: 30, scale: 1.08 });
      feel("lift");
    },
    move: ({ dx, dy }) => held.current?.to(dx, dy),
    end({ x, y, cancelled }) {
      const one = held.current;
      held.current = null;
      if (!cancelled && over(x, y)) return onDrip(paint, one.end());
      one.home();
      feel("set", 0, { quiet: true });
    },
    tap: () => onDrip(paint),
  });
  return (
    <button
      type="button"
      className="mk-pot"
      style={{ "--lean": `${lean}deg` }}
      aria-label={`a drop of ${paint.name}${paint.count ? `, ${paint.count} in the mix` : ""}`}
      aria-disabled={paint.spent || undefined}
      onClick={(event) => event.detail === 0 && onDrip(paint)}
      {...drag}
    >
      <span className="mk-pot__all" aria-hidden="true">
        <Thing className="mk-pot__back" box="0 0 72 74" of={potBack(paint.hex, paint.id)} />
        <span className="mk-pot__stick">
          <span ref={(node) => void (nodes.current[paint.id] = node)} className="mk-pip">
            <span className="mk-pip__lean">
              <Thing box="0 0 22 84" of={dropper(paint.hex, paint.id)} />
              <Thing className="mk-pip__bulb" box="0 0 22 84" of={BULB} />
            </span>
          </span>
          <i className="mk-pot__tip" />
        </span>
        <Thing className="mk-pot__front" box="0 0 72 74" of={potFront(paint.hex, paint.id, seed)} />
        {paint.count > 0 && (
          <span className="mk-pot__count" key={paint.count}>
            <Thing box="0 0 26 32" of={BADGE} />
            <b>{paint.count}</b>
          </span>
        )}
      </span>
      <span className="mk-pot__name">{paint.name}</span>
    </button>
  );
}
