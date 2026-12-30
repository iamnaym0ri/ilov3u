import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { celebrate } from "../../../../../shared/effects.js";
import Solo, { EndCard, Hand, Little, Quiet, Say } from "../../_solo/Solo.jsx";
import { feel } from "../../_solo/feel.js";
import { burst, clear, deal, fly, hold, hop, letGo, now, spring, squash, stillness, stop, sway } from "../../_solo/motion.js";
import { Roll, useShow } from "../../_solo/show.jsx";
import { useSize, useTimers } from "../_shared/PastimeShell.jsx";
import { load, save } from "../_shared/storage.js";
import { SIZE, adjacent, findMove, flowersFor, gardenDone, harvest, newGarden, playSwap } from "./engine.js";
import { Basket, HERB_NAMES, HerbSprite, Yard } from "./art.jsx";
import "./Game.css";

// Herb patch: a raised bed in the kitchen garden. Slide a herb over its neighbour, three of a kind are plucked and jump into the
// basket on the fence; the ones above hop down, and new ones grow up out of the earth. No clock and no running out: fewer moves
// only make more flowers.

const GAME = "herb-match";
const SLIP = [460, 31]; // a herb that hops down a place or two: quick, with a little weight
const TIMES = { swap: 130, clear: 170, fall: 250, stir: 420 };
const CHEERS = ["lovely", "so pretty", "what a harvest", "a garden party", "everything’s blooming"];
const TAUGHT = () => Boolean(load("seen-help", {})[GAME]);

function restore() {
  const saved = load(GAME);
  if (saved?.garden?.board?.cells?.length === SIZE.w * SIZE.h && saved.garden.plan?.goals) return saved;
  const fresh = { garden: newGarden(1), best: {} };
  save(GAME, fresh);
  return fresh;
}

const Flowers = ({ count, size = 20 }) => (
  <span className="herb-flowers" role="img" aria-label={`${count} of 3 flowers`}>
    {[0, 1, 2].map((i) => (
      <svg key={i} viewBox="4 4 40 40" width={size} height={size} aria-hidden="true" data-on={i < count || undefined} style={{ "--i": i }}>
        <use href="#herb-star" />
      </svg>
    ))}
  </span>
);

function Tile({ cell, idx, w, node, gone, selected, hint }) {
  const { kind, special } = cell;
  return (
    <div
      ref={node}
      className="herb-tile"
      data-gone={gone || undefined}
      data-selected={selected || undefined}
      data-hint={hint ? "" : undefined}
      data-special={special || undefined}
      style={{ left: `calc(var(--cell) * ${idx % w})`, top: `calc(var(--cell) * ${Math.floor(idx / w)})`, "--lx": hint?.[0] ?? 0, "--ly": hint?.[1] ?? 0 }}
    >
      <i>
        <svg className="herb-tile__art" viewBox="0 0 48 48" aria-hidden="true">
          {special === "can" && <use href="#herb-dew" />}
          <use href={special === "honey" ? "#herb-honey" : `#herb-${kind}`} />
          {special === "row" && <use href="#herb-ribbon-row" />}
          {special === "col" && <use href="#herb-ribbon-col" />}
        </svg>
      </i>
    </div>
  );
}

const RULES = (
  <ul>
    <li>slide a herb over its neighbour. three of a kind in a line are gathered.</li>
    <li>gather what stands at the top, and free the vines by matching on them or beside them.</li>
    <li>four in a line, five, or a corner leave something special behind. fewer moves, more flowers.</li>
  </ul>
);

export default function HerbMatch({ onFinish }) {
  const initial = useMemo(restore, []);
  const [painted, setPainted] = useState(false); // (the bed is shown with all its herbs, not one after the other)
  const [garden, setGarden] = useState(initial.garden);
  const [best, setBest] = useState(initial.best ?? {});
  // What stands in the bed and how it came to (`how`), what has just been plucked and is on its way, and the vines that came loose.
  const [view, setView] = useState(() => ({ cells: initial.garden.board.cells, vines: initial.garden.board.vines, how: { kind: "grow" } }));
  const [gone, setGone] = useState([]);
  const [freed, setFreed] = useState([]);
  const [live, setLive] = useState(() => ({ gathered: initial.garden.gathered, vinesLeft: initial.garden.vinesLeft }));
  const [selected, setSelected] = useState(null);
  const [hint, setHint] = useState(null);
  const [cheer, setCheer] = useState(null);
  const [taught, setTaught] = useState(TAUGHT);
  const baskets = useRef(new Map());
  const friend = useRef(null);
  const [finished, setFinished] = useState(null);
  const busy = useRef(false);
  const stage = useRef(null);
  const board = useRef(null);
  const nodes = useRef(new Map());
  const drag = useRef(null);
  const hurry = useRef(false);
  const show = useShow();
  const timers = useTimers();
  const { width, height } = useSize(stage);
  const { w, h } = SIZE;
  const cell = Math.max(34, Math.min(68, Math.floor(Math.min((width - 18) / w, (height - 34) / h)) || 48));

  // Gentle nudge after a while without a move.
  const hintTimer = useRef(0);
  const armHint = useCallback(() => {
    timers.cancel(hintTimer.current);
    setHint(null);
    hintTimer.current = timers.later(() => !busy.current && !gardenDone(garden) && setHint(findMove(garden.board, Math.random)), 9000);
  }, [garden, timers]);
  useEffect(() => {
    if (!finished) armHint();
  }, [armHint, finished]);

  const say = (text) => {
    setCheer({ text, key: Math.random() });
    timers.later(() => setCheer(null), 1500);
  };

  // Whatever stands somewhere else than before hops there; what's new grows out of the earth.
  const was = useRef(new Map());
  useLayoutEffect(() => {
    const { how, cells } = view;
    const old = was.current;
    was.current = new Map(cells.flatMap((each, i) => (each ? [[each.id, i]] : [])));
    const grow = (id, delay) => spring(artOf(id), { sx: 0.45, sy: 0 }, {}, { kind: [420, 20], delay });
    cells.forEach((each, i) => {
      if (!each) return;
      const [r, c, from] = [Math.floor(i / w), i % w, old.get(each.id)];
      if (how.kind === "grow") return void grow(each.id, 90 + (h - 1 - r + c) * 26);
      if (from == null) return void grow(each.id, how.kind === "clear" ? 90 : 70 + (how.drops?.[each.id] - r) * 34 + c * 5);
      if (from === i) return;
      const by = how.held?.get(each.id) ?? [0, 0];
      const node = nodes.current.get(each.id);
      Object.assign(node.style, { translate: "", rotate: "", scale: "" });
      const y = (Math.floor(from / w) - r) * cell + by[1];
      spring(node, { x: ((from % w) - c) * cell + by[0], y }, {}, { kind: how.kind === "stir" ? "soft" : how.kind === "swap" ? [620, 40] : SLIP, delay: how.kind === "fall" ? c * 7 : how.kind === "stir" ? (i % 9) * 12 : 0 });
      if (how.kind === "fall") squash(artOf(each.id), { hard: 0.8, delay: 120 + c * 7 + Math.min(60, -y * 0.3) });
    });
  }, [view]); // eslint-disable-line react-hooks/exhaustive-deps
  const artOf = (id) => nodes.current.get(id)?.firstElementChild;

  /** What a gathering looks like: pulled up, over the fence into its basket; the rest just goes. `first`: where it all began. */
  function pluck(step, wanted, first) {
    const calm = stillness();
    const made = step.made;
    const hits = {};
    const sweep = step.removed.some((each) => each.special);
    let birds = 0;
    const [r0, c0] = [Math.floor(first / w), first % w];
    for (const each of step.removed) {
      const [r, c] = [Math.floor(each.idx / w), each.idx % w];
      const node = nodes.current.get(each.id);
      if (!node || calm) continue;
      stop(node);
      const delay = sweep ? Math.max(Math.abs(r - r0), Math.abs(c - c0)) * 24 : 0;
      if (each.special === "row" || each.special === "col" || each.special === "can") gust(each, delay);
      // Four or more of them run together into the special one that's left behind.
      const into = made.find((m) => m.idx !== each.idx && (m.kind ?? step.removed.find((one) => one.idx === m.idx)?.kind) === each.kind && (Math.floor(m.idx / w) === r || m.idx % w === c));
      const to = wanted.has(each.kind) && each.special !== "honey" && birds < 12 && baskets.current.get(each.kind);
      if (into) {
        clear([node], { to: { x: ((into.idx % w) - c) * cell, y: (Math.floor(into.idx / w) - r) * cell, scale: 0.5, opacity: 0.2 }, ms: 150 });
      } else if (to) {
        const i = birds++;
        spring(artOf(each.id), { sx: 0.78, sy: 1.32, y: -5 }, {}, { kind: "lively", delay: delay + i * 26 });
        const [up, mouth] = [node.getBoundingClientRect(), to.querySelector(".herb-basket__mouth").getBoundingClientRect()];
        fly(node, up, mouth, {
          arc: 34 + (i % 3) * 12 + (up.top - mouth.top) * 0.3, // (high enough to come down into it)
          ms: 400,
          delay: delay + i * 26,
          spin: c < 3 ? 200 : -200,
          scale: [1.04, 0.6],
          hit: () => {
            node.style.opacity = "0";
            hits[each.kind] = (hits[each.kind] ?? 0) + 1;
            sway(to, (c < 3 ? 1 : -1) * Math.min(4.5, 2 + hits[each.kind] * 0.5), { beat: 420, beats: 2 });
            if (hits[each.kind] === 1) feel("tap", 0, { quiet: true });
          },
        });
      } else clear([node], { to: { y: -cell * 0.24, scale: 0.35, rotate: (c % 2 ? 1 : -1) * 24, opacity: 0 }, ms: 170, delay });
      if (step.removed.length < 9) crumbs(r, c, delay);
    }
    made.forEach((m) => burst(board.current, ((m.idx % w) + 0.5) * cell, (Math.floor(m.idx / w) + 0.5) * cell, { count: 6, kinds: ["spark"], far: cell * 0.8, size: 13, delay: 130 }));
  }
  /** Earth that comes up with the roots. */
  function crumbs(r, c, delay) {
    for (const side of [-1, 1]) {
      const bit = document.createElement("i");
      bit.className = "herb-crumb";
      bit.style.left = `${(c + 0.5) * cell}px`;
      bit.style.top = `${(r + 0.82) * cell}px`;
      board.current.append(bit);
      const x = side * cell * (0.2 + Math.random() * 0.18);
      bit.animate(Array.from({ length: 15 }, (_, i) => ({ translate: `${(x * i) / 14}px ${(-cell * 0.9 * (i / 14) * (1 - i / 14) + 4 * (i / 14)).toFixed(1)}px`, opacity: i > 10 ? 1 - (i - 10) / 4 : 1 })), { duration: 270, delay, fill: "both" }).finished.finally(() => bit.remove());
    }
  }
  /** A bundle's ribbon runs along its row or down its column; a watering can splashes round itself. */
  function gust(each, delay) {
    const one = document.createElement("i");
    one.className = "herb-gust";
    one.dataset.way = each.special;
    const [x, y] = [((each.idx % w) + 0.5) * cell, (Math.floor(each.idx / w) + 0.5) * cell];
    const across = each.special === "row";
    if (each.special === "can") Object.assign(one.style, { left: `${x - cell * 1.5}px`, top: `${y - cell * 1.5}px`, width: `${cell * 3}px`, height: `${cell * 3}px` });
    else Object.assign(one.style, across ? { left: 0, right: 0, top: `${y - 6}px`, height: "12px", transformOrigin: `${x}px 50%` } : { top: 0, bottom: 0, left: `${x - 6}px`, width: "12px", transformOrigin: `50% ${y}px` });
    board.current.append(one);
    const a = each.special === "can" ? [{ scale: 0.2, opacity: 0.9 }, { scale: 1, opacity: 0.8, offset: 0.55, easing: "linear" }, { scale: 1.12, opacity: 0 }] : [{ scale: across ? "0 1" : "1 0" }, { scale: "1 1", offset: 0.45, easing: "ease-in" }, { scale: across ? "1 0" : "0 1" }];
    one.animate(a, { duration: 340, delay, easing: "cubic-bezier(.2, .7, .3, 1)", fill: "both" }).finished.finally(() => one.remove());
  }

  /** Two that don't go together: over to each other, a shake of the head, and back. */
  function refuse(a, b) {
    const [one, two] = [a, b].map((i) => nodes.current.get(garden.board.cells[i]?.id));
    if (!one || !two) return;
    feel("nope");
    const [dx, dy] = [((b % w) - (a % w)) * cell, (Math.floor(b / w) - Math.floor(a / w)) * cell];
    if (stillness()) return [one, two].forEach((node) => letGo(node));
    const from = [now(one), now(two)];
    for (const node of [one, two]) Object.assign(node.style, { translate: "", rotate: "", scale: "" });
    spring(one, from[0], { x: dx * 0.72, y: dy * 0.72, rotate: 7 }, { kind: "snap", hold: true });
    spring(two, from[1], { x: -dx * 0.72, y: -dy * 0.72, rotate: -7 }, { kind: "snap", hold: true });
    timers.later(() => [one, two].forEach((node) => spring(node, null, {}, { kind: "lively" })), 130);
  }

  // A finished garden is told once its last herb is in the basket, or when somebody leaves before that.
  const told = useRef(null);
  const tell = () => {
    told.current?.();
    told.current = null;
  };
  useEffect(() => tell, []); // eslint-disable-line react-hooks/exhaustive-deps

  // The move counts at once and is kept; what it does in the bed is shown after it, wave by wave.
  function attempt(a, b, held) {
    if (busy.current || finished) return;
    if (!taught) {
      save("seen-help", { ...load("seen-help", {}), [GAME]: Date.now() });
      setTaught(true);
    }
    setSelected(null);
    setHint(null);
    timers.cancel(hintTimer.current);
    const result = playSwap(garden.board, a, b);
    if (!result.valid) {
      refuse(a, b);
      return armHint();
    }
    busy.current = true;
    hurry.current = false;
    feel("slide");
    const before = garden;
    const next = harvest(garden, result);
    const done = gardenDone(next);
    const flowers = flowersFor(next);
    const nextBest = done ? { ...best, [next.plan.n]: Math.max(best[next.plan.n] ?? 0, flowers) } : best;
    setGarden(next);
    save(GAME, { garden: done ? newGarden(next.plan.n + 1) : next, best: nextBest });
    if (done) {
      setBest(nextBest);
      told.current = () => onFinish?.({ garden: next.plan.n });
    }
    show(async (still) => {
      const rest = (ms) => still(hurry.current ? ms * 0.55 : ms); // (a finger that already wants to go on hurries it along)
      let wave = 0;
      let gathered = { ...before.gathered };
      const goals = new Map(before.plan.goals.map((goal) => [goal.kind, goal.count]));
      for (const step of result.steps) {
        if (step.type === "swap") {
          setView((old) => ({ ...old, cells: step.cells, how: { kind: "swap", held } }));
          await rest(TIMES.swap);
        } else if (step.type === "clear") {
          const wanted = new Set([...goals].filter(([kind, count]) => gathered[kind] < count).map(([kind]) => kind));
          for (const each of step.removed) if (goals.has(each.kind) && each.special !== "honey") gathered = { ...gathered, [each.kind]: Math.min(goals.get(each.kind), gathered[each.kind] + 1) };
          const shown = gathered, left = step.vines.filter(Boolean).length;
          pluck(step, wanted, wave ? (step.removed[0]?.idx ?? b) : b);
          feel("step", Math.min(9, wave * 2 + 1));
          if (step.made.length) timers.later(() => feel("right", 1), 130);
          if (!stillness()) setGone((old) => [...old, ...step.removed]);
          timers.later(() => setGone((old) => old.filter((each) => !step.removed.includes(each))), 860);
          timers.later(() => setLive({ gathered: shown, vinesLeft: left }), stillness() ? 0 : 330);
          setView((old) => {
            const loose = old.vines.flatMap((vine, i) => (vine && !step.vines[i] ? [i] : []));
            if (loose.length) {
              setFreed(loose);
              timers.later(() => setFreed([]), 520);
            }
            return { cells: step.cells, vines: step.vines, how: { kind: "clear" } };
          });
          wave++;
          await rest(TIMES.clear + (step.removed.some((each) => each.special) ? 90 : 0));
        } else if (step.type === "fall") {
          setView((old) => ({ ...old, cells: step.cells, how: { kind: "fall", drops: step.drops } }));
          timers.later(() => feel("set", 0, { quiet: true }), 130);
          await rest(TIMES.fall);
        } else if (step.type === "shuffle") {
          say("a little stir");
          feel("slide");
          setView((old) => ({ ...old, cells: step.cells, how: { kind: "stir" } }));
          await rest(TIMES.stir);
        }
      }
      if (result.cascades >= 2) {
        say(CHEERS[Math.min(CHEERS.length - 1, result.cascades - 2)]);
        hop(friend.current, { high: 10 });
      }
      busy.current = false;
      if (!done) return;
      tell();
      // Everything's in: the baskets hop one after the other, what's left in the bed waves, and then the card comes.
      busy.current = true;
      await still(260);
      let i = 0;
      for (const basket of [...baskets.current.values()].filter(Boolean)) {
        hop(basket, { high: 15, lean: i % 2 ? 4 : -4 });
        feel("right", i++ * 2);
        await still(110);
      }
      hop(friend.current, { high: 18 });
      next.board.cells.forEach((each, idx) => each && idx % 2 === 0 && sway(artOf(each.id), idx % w < 3 ? 9 : -9, { beat: 420, beats: 2, delay: (idx % w) * 40 }));
      const rect = board.current?.getBoundingClientRect();
      if (rect) celebrate({ x: (rect.left + rect.width / 2) / window.innerWidth, y: (rect.top + rect.height / 3) / window.innerHeight }, 0.8);
      feel("win", 2);
      await still(820);
      setFinished({ n: next.plan.n, moves: next.moves, par: next.plan.par, flowers });
      busy.current = false;
    });
  }

  // The old bed is cleared, the baskets go home full, empty ones are hung up, and the new herbs grow.
  function startGarden(n) {
    const fresh = newGarden(n);
    busy.current = true;
    setFinished(null);
    setSelected(null);
    setHint(null);
    save(GAME, { garden: fresh, best });
    feel("gone");
    show(async (rest) => {
      const old = [...baskets.current.values()].filter(Boolean);
      clear(old, { to: { y: -70, rotate: 5, opacity: 0 }, step: 40, ms: 210 });
      await clear(view.cells.map((each) => each && artOf(each.id)), { to: { sx: 0.5, sy: 0, opacity: 1 }, step: 5, most: 200, ms: 150 });
      was.current = new Map();
      setGarden(fresh);
      setView({ cells: fresh.board.cells, vines: fresh.board.vines, how: { kind: "grow" } });
      setLive({ gathered: fresh.gathered, vinesLeft: fresh.vinesLeft });
      setHung((old) => old + 1);
      await rest(340);
      busy.current = false;
    });
  }
  const [hung, setHung] = useState(0);
  useLayoutEffect(() => {
    const all = [...baskets.current.values()].filter(Boolean);
    deal(all, { from: { y: -46, rotate: -7, opacity: 0 }, step: 60, kind: "lively", delay: 60 });
  }, [hung]);

  // Touch: a herb hangs on the finger and its neighbour makes way; past the middle they change places. Or tap one, then the other.
  const cellAt = (event) => {
    const rect = board.current.getBoundingClientRect();
    const c = Math.floor((event.clientX - rect.left) / cell);
    const r = Math.floor((event.clientY - rect.top) / cell);
    return r >= 0 && r < h && c >= 0 && c < w ? r * w + c : null;
  };
  const nodeAt = (i) => nodes.current.get(view.cells[i]?.id);
  function onPointerDown(event) {
    if (!event.isPrimary) return;
    if (busy.current) hurry.current = true;
    if (busy.current || finished) return;
    const idx = cellAt(event);
    if (idx == null) return;
    board.current.setPointerCapture?.(event.pointerId);
    drag.current = { idx, x: event.clientX, y: event.clientY, moved: false, other: null };
    spring(artOf(view.cells[idx]?.id), null, { scale: 1.12, y: -3 }, { kind: "snap", hold: true });
    armHint();
  }
  const down = (d) => {
    if (d.put) return;
    d.put = true;
    spring(artOf(view.cells[d.idx]?.id), null, {}, { kind: "lively" });
  };
  const back = (d, except) => [d.idx, d.other].forEach((i) => i != null && i !== except && nodeAt(i)?.style.translate && letGo(nodeAt(i)));
  function onPointerMove(event) {
    const d = drag.current;
    if (!d || d.moved || busy.current) return;
    const [dx, dy] = [event.clientX - d.x, event.clientY - d.y];
    const across = Math.abs(dx) > Math.abs(dy);
    const far = across ? dx : dy;
    const [r, c] = [Math.floor(d.idx / w), d.idx % w];
    const target = across ? (dx > 0 ? (c < w - 1 ? d.idx + 1 : null) : c > 0 ? d.idx - 1 : null) : dy > 0 ? (r < h - 1 ? d.idx + w : null) : r > 0 ? d.idx - w : null;
    if (d.other !== target && d.other != null && nodeAt(d.other)?.style.translate) letGo(nodeAt(d.other));
    d.other = target;
    // (At the edge of the bed it only leans.)
    const by = target == null ? Math.sign(far) * Math.min(cell * 0.14, Math.abs(far) * 0.3) : Math.sign(far) * Math.min(cell, Math.abs(far));
    if (stillness()) {
      if (Math.abs(far) < cell * 0.4 || target == null) return;
    } else {
      hold(nodeAt(d.idx), across ? { x: by } : { y: by });
      if (target != null) hold(nodeAt(target), across ? { x: -by * 0.8 } : { y: -by * 0.8 });
      if (target == null || Math.abs(far) < cell * 0.46) return;
    }
    d.moved = true;
    down(d);
    const held = new Map([[view.cells[d.idx].id, across ? [by, 0] : [0, by]], [view.cells[target].id, across ? [-by * 0.8, 0] : [0, -by * 0.8]]]);
    attempt(d.idx, target, held);
  }
  function onPointerUp(event) {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    down(d);
    if (d.moved) return;
    back(d);
    if (Math.hypot(event.clientX - d.x, event.clientY - d.y) > 12) return feel("tap", 0, { quiet: true }); // (let go halfway: both are back where they were)
    const idx = cellAt(event) ?? d.idx;
    if (selected != null && selected !== idx && adjacent(w, selected, idx)) attempt(selected, idx);
    else {
      setSelected(selected === idx ? null : idx);
      feel("tap");
    }
  }

  const keep = (id) => (node) => void (node ? nodes.current.set(id, node) : nodes.current.delete(id));
  const tiles = view.cells.flatMap((each, idx) => {
    if (!each) return [];
    const lean = hint && (hint.a === idx ? [Math.sign((hint.b % w) - (idx % w)), Math.sign(Math.floor(hint.b / w) - Math.floor(idx / w))] : hint.b === idx ? [Math.sign((hint.a % w) - (idx % w)), Math.sign(Math.floor(hint.a / w) - Math.floor(idx / w))] : null);
    return [<Tile key={each.id} node={keep(each.id)} cell={each} idx={idx} w={w} selected={selected === idx} hint={lean} />];
  });
  const lying = new Set(view.cells.map((each) => each?.id));
  for (const each of gone) if (!lying.has(each.id)) tiles.push(<Tile key={each.id} node={keep(each.id)} cell={each} idx={each.idx} w={w} gone />);

  const plan = garden.plan;
  const first = useMemo(() => (taught ? null : findMove(garden.board)), [taught, garden.board]);
  const words = cheer?.text ?? (selected != null ? "now the one beside it" : garden.moves === 0 ? (plan.vines ? "mind the vines" : "make three in a line") : live.vinesLeft === 0 && plan.vines > 0 && plan.goals.some((g) => (live.gathered[g.kind] ?? 0) < g.count) ? "the vines are gone" : "gather what’s at the top");
  return (
    <Solo
      game={GAME}
      ground="mint"
      status={
        <>
          garden {plan.n}
          <span className="herb-count">
            <Flowers count={flowersFor(garden)} />
            <small>
              {garden.moves} {garden.moves === 1 ? "move" : "moves"}
            </small>
          </span>
        </>
      }
      best={Math.max(0, ...Object.keys(best).map(Number))}
      rules={RULES}
    >
      <HerbSprite onReady={() => setPainted(true)} />
      <Yard />
      <div className="solo-col herb">
        <div className="herb-goals" role="status" aria-live="polite" data-many={plan.goals.length + (plan.vines ? 1 : 0) > 3 || undefined}>
          <span className="herb-fence" aria-hidden="true" />
          {[...plan.goals, ...(plan.vines ? [{ kind: "vine", count: plan.vines }] : [])].map((goal) => {
            const vine = goal.kind === "vine";
            const left = vine ? live.vinesLeft : goal.count - (live.gathered[goal.kind] ?? 0);
            const name = vine ? (left ? `${left} vines to free` : "no vines left") : left > 0 ? `${left} ${HERB_NAMES[goal.kind]} to go` : `${HERB_NAMES[goal.kind]}: done`;
            return (
              <span key={goal.kind} ref={(node) => void (node ? baskets.current.set(goal.kind, node) : baskets.current.delete(goal.kind))} className="herb-basket" data-done={left <= 0 || undefined} aria-label={name}>
                <Basket kind={goal.kind} full={1 - left / goal.count} />
                <b>
                  <svg viewBox="0 0 48 48" aria-hidden="true">
                    <use href={`#herb-${goal.kind}`} />
                  </svg>
                  {left > 0 ? <Roll value={left} /> : <Done />}
                </b>
              </span>
            );
          })}
        </div>
        <div className="herb-yard">
          <div className="herb-stage" ref={stage}>
            <div className="herb-frame">
              <i />
              <i />
              <i />
              <i />
              <div
                ref={board}
                className="herb-board"
                data-painted={painted || undefined}
                style={{ "--cell": `${cell}px`, width: cell * w, height: cell * h }}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={() => {
                  const d = drag.current;
                  drag.current = null;
                  if (d && !d.moved) down(d), back(d);
                }}
                role="grid"
                aria-label={`the herbs, ${w} by ${h}`}
              >
                {tiles}
                {[...view.vines.keys()].map((idx) =>
                  view.vines[idx] || freed.includes(idx) ? (
                    <svg key={`v${idx}`} className="herb-vine" data-free={!view.vines[idx] || undefined} viewBox="0 0 48 48" aria-hidden="true" style={{ left: `calc(var(--cell) * ${idx % w})`, top: `calc(var(--cell) * ${Math.floor(idx / w)})` }}>
                      <use href="#herb-vine" />
                    </svg>
                  ) : null,
                )}
                {first && !hint && (
                  <Hand
                    move={first.b === first.a + 1 ? "right" : first.b === first.a - 1 ? "left" : first.b > first.a ? "down" : "up"}
                    x={((first.a % w) + 0.5) * cell}
                    y={(Math.floor(first.a / w) + 0.5) * cell}
                  />
                )}
              </div>
            </div>
          </div>
          <div className="solo-foot">
            <i ref={friend} className="herb-friend">
              <Little size={72} mood={cheer ? "happy" : "awake"} sit={!cheer} />
            </i>
            <Say at={cheer?.key ?? words}>{words}</Say>
            <span className="herb-tools">
              <Quiet icon="again" aria-label="plant this garden again" onClick={() => !busy.current && startGarden(plan.n)} disabled={garden.moves === 0} />
              <Quiet icon="hint" onClick={() => !busy.current && setHint(findMove(garden.board, Math.random))}>
                hint
              </Quiet>
            </span>
          </div>
        </div>
        <EndCard
          open={Boolean(finished)}
          game={GAME}
          local={Math.max(0, ...Object.keys(best).map(Number))}
          title={`garden ${finished?.n} gathered`}
          line={finished ? `${finished.moves} moves${finished.moves > finished.par ? `. ${finished.par} would make three flowers` : ""}` : ""}
          again="next garden"
          onAgain={() => startGarden(finished.n + 1)}
          more={
            <Quiet icon="again" onClick={() => startGarden(finished.n)}>
              this one again
            </Quiet>
          }
        >
          <Flowers count={finished?.flowers ?? 0} size={46} />
        </EndCard>
      </div>
    </Solo>
  );
}

const Done = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
    <path d="m4.500 13 5 5L19.500 7" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
