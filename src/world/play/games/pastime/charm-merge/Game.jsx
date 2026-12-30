import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { celebrate } from "../../../../../shared/effects.js";
import Solo, { Card, EndCard, Go, Hand, Little, Quiet, Say } from "../../_solo/Solo.jsx";
import { feel } from "../../_solo/feel.js";
import { burst, clear, fly, hold, hop, letGo, spring, squash, stillness, sway, swell, word } from "../../_solo/motion.js";
import { Roll, useShow } from "../../_solo/show.jsx";
import { useSize, useTimers } from "../_shared/PastimeShell.jsx";
import { load, save } from "../_shared/storage.js";
import { CROWN, LADDER, SIZE, isGame, move, newGame, points } from "./engine.js";
import { CharmArt, TONES } from "./art.jsx";
import "./Game.css";

// Charm ladder: a jewel box on the dressing table. Swipe, and every charm slides over the velvet as far as it can; two alike melt
// into the next one up. The whole ladder hangs on a red thread in the lid, so what comes next is always in sight. The charms lean
// after the finger before it lets go, and one long stroke can turn a corner and count as two.

const GAME = "charm-merge";
const TAKE_BACKS = 3;
const KEYS = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
const WAY = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const STEP = 20; // how far a finger travels before the charms go
const SLIDE = [820, 45]; // a charm on velvet: off at once, no bounce
const MEET = 118; // when two of them touch, ms
const RIM = 13; // the box round the velvet, px
const an = (word) => `${/^[aeiou]/.test(word) ? "an" : "a"} ${word}`;

function restore() {
  const saved = load(GAME);
  if (saved && isGame(saved.game)) return saved;
  const fresh = { game: newGame(), undo: null, takeBacks: TAKE_BACKS, best: saved?.best ?? 0, bestTier: saved?.bestTier ?? 1 };
  save(GAME, fresh);
  return fresh;
}

const tilesOf = (game) => game.cells.flatMap((cell, idx) => (cell ? [{ ...cell, idx }] : []));
/** What a swipe that way would move, before it's done: the ids of the charms that aren't stuck. */
function loose(game, direction) {
  const { slides } = move(game, direction, () => 0);
  return new Set(game.cells.flatMap((cell, idx) => (cell && slides[cell.id] != null && slides[cell.id] !== idx ? [cell.id] : [])));
}

const RULES = (
  <ul>
    <li>swipe any way: every charm slides as far as it can.</li>
    <li>two alike that meet become the next charm on the thread. the last one is a crown.</li>
    <li>keep your biggest in a corner. you can take back three swipes on each board.</li>
  </ul>
);

/** The dressing table: its mirror on the wall behind the box, its cloth with a scalloped hem. */
const Table = () => (
  <svg className="ladder-place" viewBox="0 0 414 896" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
    <path className="ladder-place__paper" d={Array.from({ length: 11 }, (_, i) => `M${i * 42 - 6} 0V400`).join("")} />
    <ellipse className="ladder-place__gilt" cx="207" cy="262" rx="150" ry="160" />
    <ellipse className="ladder-place__glass" cx="207" cy="262" rx="137" ry="147" />
    <path className="ladder-place__shine" d="M108 232c8-40 32-70 66-86M126 236c6-28 20-50 42-64" />
    <path className="ladder-place__cloth" d="M-20 330H434V900H-20Z" />
    <path className="ladder-place__hem" d="M-20 330H434" />
    <path className="ladder-place__lace" d={`M-14 344${Array.from({ length: 23 }, () => "q10 13 20 0").join("")}`} />
  </svg>
);
/** The lid stands open behind the charms: leather outside, satin inside, two brass pins for the thread. */
const Lid = () => (
  <svg className="ladder-lid__art" viewBox="0 0 400 104" preserveAspectRatio="none" aria-hidden="true">
    <path className="ladder-lid__out" d="M26 3H374C383 3 389 8 391 17L399 104H1L9 17C11 8 17 3 26 3Z" vectorEffect="non-scaling-stroke" />
    <path className="ladder-lid__in" d="M32 13H368C375 13 379 17 380 23L387 104H13L20 23C21 17 25 13 32 13Z" vectorEffect="non-scaling-stroke" />
    <path className="ladder-lid__fold" d="M70 14C64 46 60 76 58 104M135 14C132 46 130 76 129 104M200 14V104M265 14C268 46 270 76 271 104M330 14C336 46 340 76 342 104" vectorEffect="non-scaling-stroke" />
  </svg>
);

export default function CharmMerge({ onFinish }) {
  const initial = useMemo(restore, []);
  const [game, setGame] = useState(initial.game);
  const [undo, setUndo] = useState(initial.undo);
  const [takeBacks, setTakeBacks] = useState(initial.takeBacks ?? TAKE_BACKS);
  const [best, setBest] = useState(initial.best ?? 0);
  const [bestTier, setBestTier] = useState(initial.bestTier ?? 1);
  const [hung, setHung] = useState(initial.game.top); // how far up the thread is lit (a new charm has to get there first)
  // What lies in the box: its charms, the pairs that are just melting together, and how it came to lie so (`how`).
  const [view, setView] = useState(() => ({ tiles: tilesOf(initial.game), ghosts: [], how: { kind: "deal" } }));
  const [card, setCard] = useState(initial.game.over ? "over" : null);
  const [note, setNote] = useState(null);
  const [taught, setTaught] = useState(() => Boolean(load("seen-help", {})[GAME]));
  const [stage, tray, box, thread, friend] = [useRef(null), useRef(null), useRef(null), useRef(null), useRef(null)];
  const nodes = useRef(new Map());
  const swipe = useRef(null);
  const timers = useTimers();
  const show = useShow();
  const { width, height } = useSize(stage);
  const lid = height < 480 ? 74 : 104;
  const boardPx = Math.max(220, Math.min(430, Math.floor(Math.min(width - 28 - RIM * 2, height - lid - 58)) || 320));
  const gap = Math.round(boardPx * 0.026);
  const cell = (boardPx - gap * (SIZE + 1)) / SIZE;
  const spot = (idx) => [gap + (idx % SIZE) * (cell + gap), gap + Math.floor(idx / SIZE) * (cell + gap)];

  const persist = (next) => save(GAME, { game: next.game, undo: next.undo, takeBacks: next.takeBacks, best: next.best, bestTier: next.bestTier });
  function tell(text) {
    const key = Date.now();
    setNote({ text, key });
    timers.later(() => setNote((old) => (old?.key === key ? null : old)), 1700);
  }

  // Everything glides from where it lay to where it lies now; then what the swipe made comes to be, one thing after the other.
  const was = useRef(new Map());
  useLayoutEffect(() => {
    const { how, tiles, ghosts } = view;
    const old = was.current;
    was.current = new Map([...tiles, ...ghosts].map((tile) => [tile.id, tile.idx]));
    const node = (id) => nodes.current.get(id);
    const glide = (tile, from, options) => {
      const [a, b] = [spot(from), spot(tile.idx)];
      const one = node(tile.id);
      Object.assign(one.style, { translate: "", rotate: "", scale: "" });
      const by = how.lean?.has(tile.id) ? how.by : [0, 0];
      return spring(one, { x: a[0] - b[0] + by[0], y: a[1] - b[1] + by[1], ...options?.from }, {}, { kind: SLIDE, ...options });
    };
    if (how.kind === "deal") {
      tiles.forEach((tile, i) => spring(node(tile.id), { y: -30, rotate: i % 2 ? 24 : -24, scale: 0.5, opacity: 0 }, {}, { delay: 120 + i * Math.min(70, 340 / tiles.length) }));
      return;
    }
    if (how.kind === "back") {
      // Taken back: whatever had melted comes apart again.
      clear(ghosts.map((tile) => node(tile.id)), { to: { scale: 0.3, rotate: 60, opacity: 0 }, ms: 140 });
      tiles.forEach((tile) => {
        const from = old.get(tile.id) ?? how.from[tile.id] ?? tile.idx;
        if (from !== tile.idx || !old.has(tile.id)) glide(tile, from, { kind: "set", from: old.has(tile.id) ? {} : { scale: 0.7 } });
      });
      return;
    }
    if (how.kind !== "swipe") return;
    const across = how.way[0] !== 0;
    [...tiles, ...ghosts].forEach((tile) => {
      const from = old.get(tile.id);
      if (from == null) return;
      if (from !== tile.idx) {
        glide(tile, from);
        if (!ghosts.includes(tile)) squash(node(tile.id).firstElementChild, { hard: 0.42, side: across, delay: MEET });
      } else if (how.lean) glide(tile, from);
    });
    for (const merge of how.merges) {
      // Two melt into one: it isn't there before they meet, and swells out of the place where they did.
      const one = node(merge.id);
      if (stillness()) continue;
      one.style.opacity = "0";
      timers.later(() => {
        one.style.opacity = "";
        if (was.current.get(merge.id) !== merge.at) return; // (swiped on already)
        spring(one, { scale: 0.8 }, {}, { kind: "lively", v: 9 });
        one.firstElementChild.dataset.lit = "";
      }, MEET);
    }
    if (how.spawned) {
      // A new one rolls in from the side the others have left.
      const one = node(how.spawned);
      const far = cell * 0.9;
      spring(one, { x: -how.way[0] * far, y: -how.way[1] * far, rotate: (how.way[0] || how.way[1]) * -150, scale: 0.35, opacity: 0 }, {}, { kind: [300, 25], delay: MEET + 40 });
    }
  }, [view]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Where a place in the velvet is, counted in the stage. */
  const inStage = (idx) => {
    const [a, b] = [tray.current.getBoundingClientRect(), stage.current.getBoundingClientRect()];
    const [x, y] = spot(idx);
    return [a.left - b.left + x + cell / 2, a.top - b.top + y + cell / 2];
  };

  /** A new one for the thread: it flies up out of the box and hangs there. */
  function hang(tier, idx) {
    const place = thread.current?.querySelector(`[data-tier="${tier}"]`);
    const art = nodes.current.get(view.tiles.find((tile) => tile.idx === idx)?.id)?.querySelector(".rung-art") ?? tray.current.querySelector(`[data-at="${idx}"] .rung-art`);
    if (!place || !art || stillness()) return setHung((now) => Math.max(now, tier));
    const copy = art.cloneNode(true);
    const [a, b] = [art.getBoundingClientRect(), stage.current.getBoundingClientRect()];
    copy.style.cssText += `;position:absolute;z-index:14;left:${a.left - b.left}px;top:${a.top - b.top}px;pointer-events:none`;
    stage.current.append(copy);
    fly(copy, a, place.getBoundingClientRect(), {
      arc: 26,
      ms: 430,
      scale: [1.12, 30 / a.width],
      spin: 360,
      hit: () => {
        copy.remove();
        setHung((now) => Math.max(now, tier));
        swell(place, { much: 0.5 });
        sway(thread.current, 1.1, { beat: 460 });
        feel("right", Math.min(7, tier - 1));
        const at = place.getBoundingClientRect();
        burst(stage.current, at.left - b.left + at.width / 2, at.top - b.top + at.height / 2, { count: 5, kinds: ["spark"], far: 26, size: 11 });
      },
    });
  }

  function go(direction, lean = null, by = [0, 0]) {
    if (card) return;
    const result = move(game, direction);
    const [x, y] = WAY[direction];
    if (!result.moved) {
      // Nothing can go that way: the whole box says so.
      feel("nope");
      spring(box.current, { x: x * 6, y: y * 6 }, {}, { kind: "lively" });
      return;
    }
    const next = result.state;
    const mergedAway = new Set(result.merges.flatMap((merge) => merge.from));
    const ghosts = view.tiles.filter((tile) => mergedAway.has(tile.id)).map((tile) => ({ ...tile, idx: result.slides[tile.id] }));
    setView({ tiles: tilesOf(next), ghosts, how: { kind: "swipe", way: [x, y], merges: result.merges, spawned: next.spawned, lean, by } });
    timers.later(() => setView((old) => (old.ghosts === ghosts ? { ...old, ghosts: [], how: { kind: "rest" } } : old)), MEET + 24);
    spring(box.current, { x: x * 3, y: y * 3 }, {}, { kind: "set" });

    const biggest = Math.max(0, ...result.merges.map((merge) => merge.tier));
    feel("slide");
    if (biggest) {
      // Heard and felt as the two meet, not as the finger moves.
      timers.later(() => {
        feel("step", Math.min(9, biggest - 1));
        for (const merge of result.merges) {
          const [px, py] = inStage(merge.at);
          word(stage.current, px, py - cell * 0.42, `+${points(merge.tier)}`, { size: Math.min(34, 21 + merge.tier) });
          if (merge.tier >= 4) burst(stage.current, px, py, { count: Math.min(8, merge.tier), kinds: ["spark", "dot"], far: cell * 0.7, size: 12 });
        }
      }, MEET);
      if (!taught) {
        save("seen-help", { ...load("seen-help", {}), [GAME]: Date.now() });
        setTaught(true);
      }
    }
    if (next.top > game.top) {
      const at = result.merges.find((merge) => merge.tier === next.top)?.at;
      if (next.top > 2) {
        tell(`${an(LADDER[next.top].name)}!`);
        timers.later(() => hop(friend.current, { high: 14 }), MEET + 120);
      }
      if (next.top <= CROWN) timers.later(() => hang(next.top, at), MEET + 210);
    } else if (result.merges.length > 2) tell(result.merges.length > 3 ? "all at once" : "three at once");

    const nextBest = Math.max(best, next.score);
    const nextBestTier = Math.max(bestTier, next.top);
    setGame(next);
    setUndo(game);
    setBest(nextBest);
    setBestTier(nextBestTier);
    persist({ game: next, undo: game, takeBacks, best: nextBest, bestTier: nextBestTier });

    if (next.crowned && !game.crowned) {
      onFinish?.({ score: Math.round(next.score), crowned: true });
      show(async (rest) => {
        await rest(720);
        feel("win", 3);
        const rect = stage.current?.getBoundingClientRect();
        if (rect) celebrate({ x: (rect.left + rect.width / 2) / window.innerWidth, y: (rect.top + rect.height / 3) / window.innerHeight }, 1);
        await rest(900);
        setCard("crown");
      });
    } else if (next.over) {
      onFinish?.({ score: Math.round(next.score), crowned: Boolean(next.crowned) });
      // Full: they all look up once, from the smallest to the biggest, and then the card comes.
      show(async (rest) => {
        await rest(620);
        const all = tilesOf(next).sort((a, b) => a.tier - b.tier);
        for (const [i, tile] of all.entries()) {
          const one = nodes.current.get(tile.id);
          if (one) hop(one, { high: 5 + tile.tier });
          if (i % 3 === 0) feel("step", Math.min(9, Math.floor(i / 2)), { quiet: i % 6 > 0 });
          await rest(46);
        }
        await rest(520);
        setCard("over");
      });
    }
  }

  function takeBack() {
    if (!undo || takeBacks <= 0) return;
    const left = takeBacks - 1;
    // (A charm that isn't in the box any more had melted into the one that lies where the two went.)
    const from = {};
    for (const direction of Object.keys(WAY)) {
      const again = move(undo, direction, () => 0);
      if (again.moved && again.merges.every((merge) => game.cells[merge.at]?.id === merge.id)) for (const merge of again.merges) merge.from.forEach((id) => (from[id] = merge.at));
    }
    setGame(undo);
    setHung(undo.top);
    // (The one that had rolled in leaves as it came.)
    const gone = view.tiles.filter((tile) => tile.id === game.spawned);
    setView({ tiles: tilesOf(undo), ghosts: gone, how: { kind: "back", from } });
    timers.later(() => setView((old) => (old.ghosts === gone ? { ...old, ghosts: [], how: { kind: "rest" } } : old)), 170);
    setUndo(null);
    setTakeBacks(left);
    setCard(null);
    setNote(null);
    feel("slide");
    persist({ game: undo, undo: null, takeBacks: left, best, bestTier });
  }

  // The box is tipped out, and two new ones lie in it.
  function fresh() {
    const next = newGame();
    const all = [...nodes.current.values()].filter(Boolean);
    setCard(null);
    feel("gone");
    persist({ game: next, undo: null, takeBacks: TAKE_BACKS, best, bestTier });
    show(async () => {
      if (all.length && !stillness()) {
        await clear(all, { to: (i) => ({ x: (i % 2 ? 1 : -1) * (12 + (i % 5) * 9), y: 120, rotate: (i % 2 ? 1 : -1) * 50, scale: 0.6, opacity: 0 }), step: 14, ms: 240 });
      }
      setGame(next);
      setHung(next.top);
      setUndo(null);
      setTakeBacks(TAKE_BACKS);
      setView({ tiles: tilesOf(next), ghosts: [], how: { kind: "deal" } });
      setNote(null);
    });
  }

  // Arrow keys on a keyboard.
  const goRef = useRef(go);
  goRef.current = go;
  useEffect(() => {
    const onKey = (event) => {
      if (!KEYS[event.key] || event.target.closest?.("input, textarea")) return;
      event.preventDefault();
      goRef.current(KEYS[event.key]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // A swipe may start anywhere between the header and the thread. It counts as soon as the finger has
  // gone far enough; the same stroke may then turn and count again.
  function onPointerDown(event) {
    if (swipe.current || !event.isPrimary || event.target.closest("button")) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    swipe.current = { id: event.pointerId, x: event.clientX, y: event.clientY, last: null, way: null, by: [0, 0], frame: 0 };
  }
  // The charms that can go that way lean after the finger, a frame later at most; the others stay where they are.
  function follow(s) {
    s.frame = 0;
    if (swipe.current !== s || s.last || stillness()) return;
    const across = Math.abs(s.dx) > Math.abs(s.dy);
    const d = across ? s.dx : s.dy;
    const way = Math.abs(d) < 2 ? null : across ? (d > 0 ? "right" : "left") : d > 0 ? "down" : "up";
    if (way !== s.way) {
      s.loose?.forEach((id) => nodes.current.get(id) && letGo(nodes.current.get(id), { kind: "snap" }));
      s.loose = way && !card ? loose(game, way) : null;
      s.way = way;
    }
    const by = Math.sign(d) * Math.min(cell * 0.22, Math.abs(d) * 0.75);
    s.by = across ? [by, 0] : [0, by];
    s.loose?.forEach((id) => nodes.current.get(id) && hold(nodes.current.get(id), { x: s.by[0], y: s.by[1] }));
    if (s.loose && !s.loose.size) hold(box.current, { x: s.by[0] * 0.3, y: s.by[1] * 0.3 });
  }
  const back = (s) => {
    s.loose?.forEach((id) => nodes.current.get(id) && letGo(nodes.current.get(id)));
    if (box.current.style.translate) letGo(box.current, { kind: "lively" });
    s.loose = null;
  };
  function onPointerMove(event) {
    const s = swipe.current;
    if (!s || s.id !== event.pointerId) return;
    const dx = event.clientX - s.x, dy = event.clientY - s.y;
    const across = Math.abs(dx) > Math.abs(dy);
    const far = Math.max(Math.abs(dx), Math.abs(dy));
    const direction = across ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
    if (direction === s.last) {
      // Still going the way that already counted: carry the start along, so a turn is felt at once.
      if (across) s.x = event.clientX;
      else s.y = event.clientY;
      return;
    }
    if (far < (s.last ? STEP * 1.7 : STEP)) {
      [s.dx, s.dy] = [dx, dy];
      if (!s.last) s.frame ||= requestAnimationFrame(() => follow(s));
      return;
    }
    cancelAnimationFrame(s.frame);
    const lean = !s.last && s.way === direction && s.loose?.size ? s.loose : null;
    if (!lean) back(s);
    else if (box.current.style.translate) letGo(box.current);
    s.last = direction;
    s.x = event.clientX;
    s.y = event.clientY;
    s.loose = null;
    go(direction, lean, s.by);
  }
  function onPointerUp(event) {
    const s = swipe.current;
    if (s?.id !== event.pointerId) return;
    swipe.current = null;
    cancelAnimationFrame(s.frame);
    back(s);
  }
  useEffect(() => () => cancelAnimationFrame(swipe.current?.frame), []);

  const renderTile = (tile) => {
    const [x, y] = spot(tile.idx);
    return (
      <div key={tile.id} ref={(node) => void (node ? nodes.current.set(tile.id, node) : nodes.current.delete(tile.id))} className="rung" data-at={tile.idx} data-ghost={view.ghosts.includes(tile) || undefined} data-crown={tile.tier >= CROWN || undefined} style={{ left: x, top: y, width: cell, height: cell, "--tone": TONES[tile.tier] }}>
        <div className="rung__face">
          <CharmArt tier={tile.tier} size={Math.round(cell * 0.7)} />
        </div>
      </div>
    );
  };
  const goal = Math.min(LADDER.length - 1, game.top + 1);
  const words = note?.text ?? (taught ? (game.top >= CROWN ? "as high as you like" : `next, ${an(LADDER[goal].name)}`) : "two alike make the next one");
  const record = game.score > 0 && game.score >= best;

  return (
    <Solo
      game={GAME}
      ground="lilac"
      status={
        <span className="ladder-score">
          <Roll value={game.score} /> <small>points</small>
        </span>
      }
      best={best}
      rules={RULES}
    >
      <Table />
      <div className="solo-col ladder">
        <div className="ladder-stage" ref={stage} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
          <div className="ladder-box" ref={box} style={{ width: boardPx + RIM * 2, "--r": `${Math.round(cell * 0.24)}px`, "--rim": `${RIM}px` }}>
            <div className="ladder-lid" style={{ height: lid }}>
              <Lid />
              <div ref={thread} className="ladder-thread" role="img" aria-label={`up to ${an(LADDER[game.top].name)}, next ${an(LADDER[goal].name)}`}>
                <svg viewBox="0 0 360 40" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M4 5C80 23 280 23 356 5" vectorEffect="non-scaling-stroke" />
                  <path d="M4 5C80 23 280 23 356 5" vectorEffect="non-scaling-stroke" />
                </svg>
                {LADDER.slice(1, CROWN + 1).map((rung, i) => (
                  <span key={rung.name} data-tier={i + 1} data-reached={i + 1 <= hung || undefined} data-next={i + 1 === hung + 1 || undefined} style={{ "--sag": `${(1 - ((i - 4) / 4.6) ** 2) * 13}px` }}>
                    <CharmArt tier={i + 1} size={Math.min(32, boardPx / 11)} />
                  </span>
                ))}
              </div>
            </div>
            <div className="ladder-case">
              <div className="ladder-tray" ref={tray} style={{ width: boardPx, height: boardPx }} role="application" aria-label="the charms. swipe, or use the arrow keys, to slide them.">
                {Array.from({ length: SIZE * SIZE }, (_, idx) => {
                  const [x, y] = spot(idx);
                  return <div key={`s${idx}`} className="ladder-slot" style={{ left: x, top: y, width: cell, height: cell }} aria-hidden="true" />;
                })}
                {view.ghosts.map(renderTile)}
                {view.tiles.map(renderTile)}
                {!taught && game.moves < 2 && <Hand move="left" x={boardPx * 0.62} y={boardPx * 0.5} />}
              </div>
              <svg className="ladder-clasp" viewBox="0 0 44 26" aria-hidden="true">
                <path d="M6 3h32v11c0 5-7 9-16 9S6 19 6 14Z" />
                <circle cx="22" cy="12" r="3.600" />
              </svg>
            </div>
          </div>
        </div>
        <div className="solo-foot">
          <i ref={friend} className="ladder-friend">
            <Little size={72} mood={note ? "happy" : "awake"} sit={!note} />
          </i>
          <Say at={note?.key ?? words}>{words}</Say>
          <span className="ladder-tools">
            <Quiet icon="again" aria-label="a new board" onClick={() => setCard("restart")} disabled={game.moves === 0} />
            <Quiet icon="undo" onClick={takeBack} disabled={!undo || takeBacks <= 0} aria-label={`take back the last swipe, ${takeBacks} left`}>
              {takeBacks}
            </Quiet>
          </span>
        </div>
      </div>
      <Card
        open={card === "crown"}
        title="a crown!"
        onClose={() => setCard(null)}
        veil="soft"
        className="solo-end"
        top={
          <span className="solo-end__two" aria-hidden="true">
            <Little who="me" size={66} mood="happy" />
            <Little who="them" size={66} mood="happy" flip />
          </span>
        }
      >
        <CharmArt tier={CROWN} size={92} />
        <p className="solo-end__line">the whole thread, from a bead to the top. there are fancier crowns past this one.</p>
        <Go onClick={() => setCard(null)}>keep climbing</Go>
      </Card>
      <EndCard
        open={card === "over"}
        game={GAME}
        count={game.score}
        unit="points"
        line={`you made ${an(LADDER[game.top].name)}`}
        best={record}
        local={best}
        again="a new board"
        onAgain={fresh}
        more={
          undo && takeBacks > 0 ? (
            <Quiet icon="undo" onClick={takeBack}>
              take back that swipe
            </Quiet>
          ) : null
        }
      >
        <CharmArt tier={game.top} size={68} />
      </EndCard>
      <Card open={card === "restart"} title="a new board?" onClose={() => setCard(null)}>
        <p className="solo-end__line">this one goes away. your best stays.</p>
        <Go onClick={() => setCard(null)}>keep this one</Go>
        <div className="solo-row">
          <Quiet icon="again" onClick={fresh}>
            a new board
          </Quiet>
        </div>
      </Card>
    </Solo>
  );
}
