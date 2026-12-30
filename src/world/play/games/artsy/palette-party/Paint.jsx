import { useEffect, useImperativeHandle, useLayoutEffect, useRef } from "react";
import { feel } from "../../_solo/feel.js";
import { nope, spring, squash } from "../../_solo/motion.js";
import { useDrag } from "../../_solo/show.jsx";
import { carry } from "../_kit/carry.js";
import { BOX, FULL, levelOf, paintGlass } from "./glass.js";
import "./paint.css";

// The colour club's paint, shared by the game alone and the one for two: a heart of glass in two halves with a pane between
// them, so the eye can compare what's in them, and the pots the drops are taken from.

const HEART = "M150 252C62 188 22 140 22 88C22 48 52 20 88 20C115 20 138 36 150 60C162 36 185 20 212 20C248 20 278 48 278 88C278 140 238 188 150 252Z";
const TOP = 44, TALL = 366;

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
      <svg className="mk-glass__back" viewBox={`0 ${-TOP} 300 ${TALL}`} aria-hidden="true">
        <path className="mk-glass__brass" d="M150 288C112 282 86 254 74 214M150 288C188 282 214 254 226 214" />
        <circle className="mk-glass__ball" cx="73" cy="210" r="6" />
        <circle className="mk-glass__ball" cx="227" cy="210" r="6" />
        <path className="mk-glass__in" d={HEART} />
      </svg>
      <canvas ref={canvas} className="mk-glass__paint" aria-hidden="true" />
      <svg className="mk-glass__front" viewBox={`0 ${-TOP} 300 ${TALL}`} aria-hidden="true">
        {!left && leftName && <text className="mk-glass__name" x="88" y="118">{leftName}</text>}
        {!right && rightName && <text className="mk-glass__name" x="212" y="118">{rightName}</text>}
        <g className="mk-glass__pane">
          <path className="mk-glass__pane-line" d="M150 54V247" />
          <path className="mk-glass__pane-glass" d="M150 54V247" />
          <path className="mk-glass__brass" d="M150 54V46" />
          <circle className="mk-glass__ring" cx="150" cy="37" r="9" />
        </g>
        <path className="mk-glass__edge" d={HEART} />
        <path className="mk-glass__wall" d={HEART} />
        <path className="mk-glass__shine" d="M44 92C43 68 58 49 79 45M44 108C45 113 46 117 48 121" />
        <path className="mk-glass__shine mk-glass__shine--b" d="M256 96C257 118 246 138 232 155" />
        <Mouth x={88} closed={cork === "l"} />
        <Mouth x={212} closed={cork === "r"} />
        <path className="mk-glass__cup" d="M112 231C116 252 131 266 143 270V286H157V270C169 266 184 252 188 231C176 245 163 253 150 260C137 253 124 245 112 231Z" />
        <path className="mk-glass__cup-light" d="M120 247C127 257 136 263 146 266" />
        <path className="mk-glass__foot" d="M146 284h8c1 12 8 18 22 20 16 2 26 5 26 10 0 4-6 5-12 5H110c-6 0-12-1-12-5 0-5 10-8 26-10 14-2 21-8 22-20Z" />
        <path className="mk-glass__foot-light" d="M112 312c10-3 22-4 32-7" />
      </svg>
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
const Mouth = ({ x, closed }) => (
  <g transform={`translate(${x} 0)`}>
    {closed && <path className="mk-glass__cork" d="M-10.500-15.500c4-2 17-2 21 0L8.500 11h-17Z" />}
    {closed && <path className="mk-glass__cork-dots" d="M-4-10h.01M3-5h.01M-2 0h.01M5-12h.01" />}
    <path className="mk-glass__neck" d="M-12 23V5h24v18" />
    <path className="mk-glass__lip" d="M-15-1h30a3.500 3.500 0 0 1 0 7h-30a3.500 3.500 0 0 1 0-7Z" />
  </g>
);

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
        <Pot key={paint.id} paint={paint} lean={LEAN[i % 4]} nodes={nodes} onDrip={drip} over={(x, y) => {
          const box = glass.current?.node?.getBoundingClientRect();
          return Boolean(box) && x > box.left - 10 && x < box.right + 10 && y > box.top - 40 && y < box.bottom;
        }} />
      ))}
    </div>
  );
}

function Pot({ paint, lean, nodes, onDrip, over }) {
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
      style={{ "--paint": paint.hex, "--lean": `${lean}deg` }}
      aria-label={`a drop of ${paint.name}${paint.count ? `, ${paint.count} in the mix` : ""}`}
      aria-disabled={paint.spent || undefined}
      onClick={(event) => event.detail === 0 && onDrip(paint)}
      {...drag}
    >
      <span className="mk-pot__all" aria-hidden="true">
        <svg className="mk-pot__back" viewBox="0 0 72 74">
          <ellipse cx="36" cy="19" rx="26.500" ry="8.500" className="mk-pot__rim" />
          <ellipse cx="36" cy="20.500" rx="22" ry="6" className="mk-pot__paint" />
        </svg>
        <span className="mk-pot__stick">
          <span ref={(node) => void (nodes.current[paint.id] = node)} className="mk-pip">
            <svg viewBox="0 0 22 84">
              <path className="mk-pip__tube" d="M7 26h8v36c0 5-2.500 8-3 18h-2c-.5-10-3-13-3-18Z" />
              <path className="mk-pip__fill" d="M8.300 44h5.400v18c0 4-1.700 7-2.300 14h-.8c-.6-7-2.300-10-2.300-14Z" />
              <path className="mk-pip__light" d="M9.700 30v9" />
              <path className="mk-pip__band" d="M4.800 21.500h12.400a1.800 1.800 0 0 1 1.800 1.800v3.400a1.800 1.800 0 0 1-1.800 1.800H4.800A1.800 1.800 0 0 1 3 26.700v-3.400a1.800 1.800 0 0 1 1.800-1.800Z" />
              <g className="mk-pip__bulb">
                <path d="M5.500 21.500C5.500 17 3.500 14 3.500 9.500 3.500 4.500 6.800 1.500 11 1.500s7.500 3 7.500 8c0 4.500-2 7.500-2 12Z" />
                <path className="mk-pip__bulb-light" d="M7.300 7.500C7.800 5.700 8.900 4.700 10.400 4.400" />
              </g>
            </svg>
          </span>
          <i className="mk-pot__tip" />
        </span>
        <svg className="mk-pot__front" viewBox="0 0 72 74">
          <path className="mk-pot__paint mk-pot__paint--near" d="M14 20.500c4 3.900 12.400 6 22 6s18-2.100 22-6c-1 .4-9 4-22 4s-21-3.600-22-4Z" />
          <path className="mk-pot__body" d="M9.500 19C10 24.600 22 27.500 36 27.500S62 24.600 62.500 19c1.800 12 1.300 28-4 43.500C57 67 50 70.500 36 70.500S15 67 13.500 62.500C8.200 47 7.700 31 9.500 19Z" />
          <path className="mk-pot__run" d="M9.600 20.500C12 25.200 23 27.500 36 27.500s24-2.300 26.400-7c.5 4.500.5 9 .2 13.500-.3 3.500-4.800 3.400-5 0-.2-3.500-4.200-3.500-4.400 0-.3 6.500.2 9-.2 13-.4 3.600-5.400 3.500-5.700 0-.4-4.500.2-8-.4-11.500-.6-3.300-4.400-3.200-4.900 0-.4 2.600-4.800 2.700-5.200 0-.6-3.700-5-3.700-5.500 0-.4 4 0 6.500-.3 9.500-.4 3.300-5.200 3.300-5.500 0-.3-4 .2-7-.4-10.500-.6-3-4.500-3-5-.2-.6 3.200-5.200 3.200-5.400.4-.3-4.200-.2-9.200.4-14.200Z" />
          <path className="mk-pot__light" d="M15.500 44C16 51 17.300 56.500 19.500 61" />
        </svg>
        {paint.count > 0 && (
          <span className="mk-pot__count" key={paint.count}>
            <svg viewBox="0 0 26 32"><path d="M13 1.500C18 9 24 14 24 20.500a11 9.800 0 0 1-22 0C2 14 8 9 13 1.500Z" /></svg>
            <b>{paint.count}</b>
          </span>
        )}
      </span>
      <span className="mk-pot__name">{paint.name}</span>
    </button>
  );
}
