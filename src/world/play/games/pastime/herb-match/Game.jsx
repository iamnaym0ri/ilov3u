import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { haptic } from "../../../../../lib/native.js";
import { celebrate } from "../../../../../shared/effects.js";
import Solo, { EndCard, Hand, Little, Quiet, Say } from "../../_solo/Solo.jsx";
import { prefersLessMotion, useSize, useTimers } from "../_shared/PastimeShell.jsx";
import { play } from "../_shared/sound.js";
import { load, save } from "../_shared/storage.js";
import { SIZE, adjacent, findMove, flowersFor, gardenDone, harvest, newGarden, playSwap } from "./engine.js";
import { HERB_NAMES, HerbIcon, HerbSprite } from "./art.jsx";
import "./Game.css";

// Herb patch: slide a herb over its neighbour, three of a kind are gathered and fly up to their count.
// No clock and no running out: fewer moves only make more flowers. What falls lands with some weight.

const GAME = "herb-match";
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

function Tile({ cell, idx, w, state, selected, hint, drop, land }) {
  const r = Math.floor(idx / w), c = idx % w;
  const special = cell.special;
  return (
    <div
      className="herb-tile"
      data-state={state}
      data-selected={selected || undefined}
      data-hint={hint ? "" : undefined}
      data-land={land || undefined}
      data-special={special || undefined}
      style={{ transform: `translate3d(calc(var(--cell) * ${c}), calc(var(--cell) * ${r}), 0)`, "--drop": drop ?? 0, "--lx": hint?.[0] ?? 0, "--ly": hint?.[1] ?? 0 }}
    >
      <svg className="herb-tile__art" viewBox="0 0 48 48" aria-hidden="true">
        {special === "can" && <use href="#herb-dew" />}
        <use href={special === "honey" ? "#herb-honey" : `#herb-${cell.kind}`} />
        {special === "row" && <use href="#herb-ribbon-row" />}
        {special === "col" && <use href="#herb-ribbon-col" />}
      </svg>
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
  const [garden, setGarden] = useState(initial.garden);
  const [best, setBest] = useState(initial.best ?? {});
  const [view, setView] = useState(() => ({ cells: initial.garden.board.cells, vines: initial.garden.board.vines, removed: [], made: new Set(), drops: {}, land: null }));
  const [live, setLive] = useState(() => ({ gathered: initial.garden.gathered, vinesLeft: initial.garden.vinesLeft }));
  const [selected, setSelected] = useState(null);
  const [hint, setHint] = useState(null);
  const [cheer, setCheer] = useState(null);
  const [taught, setTaught] = useState(TAUGHT);
  const [flying, setFlying] = useState([]); // gathered herbs on their way up to their count
  const goals = useRef({});
  const root = useRef(null);
  const [finished, setFinished] = useState(null);
  const [bump, setBump] = useState({});
  const busy = useRef(false);
  const stage = useRef(null);
  const board = useRef(null);
  const drag = useRef(null);
  const timers = useTimers();
  const { width, height } = useSize(stage);
  const calm = prefersLessMotion();
  const T = calm ? { swap: 70, clear: 120, fall: 110, shuffle: 200 } : { swap: 150, clear: 230, fall: 250, shuffle: 480 };
  const { w, h } = SIZE;
  const cell = Math.max(34, Math.min(68, Math.floor(Math.min((width - 18) / w, (height - 22) / h)) || 48));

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

  /** The gathered ones fly up to their count (at most ten at a time; the rest are simply counted). */
  function fly(list) {
    if (calm || !root.current || !board.current) return;
    const home = root.current.getBoundingClientRect(), from = board.current.getBoundingClientRect();
    const birds = list.slice(0, 10).flatMap((each, i) => {
      const to = goals.current[each.kind]?.getBoundingClientRect();
      if (!to) return [];
      const x = from.left - home.left + (each.idx % w) * cell, y = from.top - home.top + Math.floor(each.idx / w) * cell;
      return [{ key: `${each.id}-${Math.random()}`, kind: each.kind, x, y, dx: to.left - home.left + to.width / 2 - x - cell / 2, dy: to.top - home.top + to.height / 2 - y - cell / 2, i }];
    });
    if (!birds.length) return;
    setFlying((old) => [...old.slice(-14), ...birds]);
    timers.later(() => setFlying((old) => old.filter((b) => !birds.includes(b))), 760);
  }

  async function attempt(a, b) {
    if (busy.current || finished) return;
    busy.current = true;
    if (!taught) {
      save("seen-help", { ...load("seen-help", {}), [GAME]: Date.now() });
      setTaught(true);
    }
    setSelected(null);
    setHint(null);
    timers.cancel(hintTimer.current);
    const result = playSwap(garden.board, a, b);
    if (!result.valid) {
      if (result.steps.length) {
        setView((old) => ({ ...old, cells: result.steps[0].cells }));
        play("swap");
        await timers.wait(T.swap);
        setView((old) => ({ ...old, cells: garden.board.cells }));
        play("nope");
        await timers.wait(T.swap);
      }
      busy.current = false;
      armHint();
      return;
    }
    haptic("light");
    play("swap");
    let wave = 0;
    let gathered = { ...garden.gathered };
    const goalKinds = new Set(garden.plan.goals.map((goal) => goal.kind));
    for (const step of result.steps) {
      if (step.type === "swap") {
        setView((old) => ({ ...old, cells: step.cells, removed: [], drops: {} }));
        await timers.wait(T.swap);
      } else if (step.type === "clear") {
        const bumped = {}, up = [];
        for (const removed of step.removed) {
          if (!removed.kind || !goalKinds.has(removed.kind) || removed.special === "honey") continue;
          const goal = garden.plan.goals.find((g) => g.kind === removed.kind);
          if (gathered[removed.kind] < goal.count) up.push(removed);
          gathered = { ...gathered, [removed.kind]: Math.min(goal.count, gathered[removed.kind] + 1) };
          bumped[removed.kind] = Math.random();
        }
        fly(up);
        setLive({ gathered, vinesLeft: step.vines.filter(Boolean).length });
        setBump((old) => ({ ...old, ...bumped }));
        setView({ cells: step.cells, vines: step.vines, removed: step.removed, made: new Set(step.made.map((m) => m.id)), drops: {}, land: null });
        play("pop", Math.min(8, wave * 2 + 1));
        if (wave > 0) haptic("light");
        if (step.made.length) play("chime", 5);
        wave++;
        await timers.wait(T.clear);
      } else if (step.type === "fall") {
        // Whatever ends up somewhere else falls and lands.
        setView((old) => {
          const was = new Map(old.cells.map((each, i) => [each?.id, i]));
          return { ...old, cells: step.cells, removed: [], made: new Set(), drops: step.drops, land: new Set(step.cells.flatMap((each, i) => (each && was.get(each.id) !== i ? [each.id] : []))) };
        });
        await timers.wait(T.fall);
      } else if (step.type === "shuffle") {
        say("a little stir");
        setView((old) => ({ ...old, cells: step.cells, drops: {} }));
        await timers.wait(T.shuffle);
      }
    }
    if (result.cascades >= 2) say(CHEERS[Math.min(CHEERS.length - 1, result.cascades - 2)]);
    const next = harvest(garden, result);
    setLive({ gathered: next.gathered, vinesLeft: next.vinesLeft });
    setView((old) => ({ ...old, drops: {} }));
    if (gardenDone(next)) {
      const flowers = flowersFor(next);
      const nextBest = { ...best, [next.plan.n]: Math.max(best[next.plan.n] ?? 0, flowers) };
      setBest(nextBest);
      setGarden(next);
      save(GAME, { garden: newGarden(next.plan.n + 1), best: nextBest });
      play("win", 2);
      haptic("success");
      const rect = board.current?.getBoundingClientRect();
      if (rect) celebrate({ x: (rect.left + rect.width / 2) / window.innerWidth, y: (rect.top + rect.height / 3) / window.innerHeight }, 0.8);
      onFinish?.({ garden: next.plan.n });
      timers.later(() => setFinished({ n: next.plan.n, moves: next.moves, par: next.plan.par, flowers }), calm ? 200 : 900);
    } else {
      setGarden(next);
      save(GAME, { garden: next, best });
    }
    busy.current = false;
  }

  function startGarden(n) {
    const fresh = newGarden(n);
    setFinished(null);
    setGarden(fresh);
    setView({ cells: fresh.board.cells, vines: fresh.board.vines, removed: [], made: new Set(), drops: {}, land: null });
    setLive({ gathered: fresh.gathered, vinesLeft: fresh.vinesLeft });
    save(GAME, { garden: fresh, best });
  }

  // Touch: slide a herb toward a neighbour, or tap one and then the other.
  const cellAt = (event) => {
    const rect = board.current.getBoundingClientRect();
    const c = Math.floor((event.clientX - rect.left) / cell);
    const r = Math.floor((event.clientY - rect.top) / cell);
    return r >= 0 && r < h && c >= 0 && c < w ? r * w + c : null;
  };
  function onPointerDown(event) {
    if (busy.current || finished) return;
    const idx = cellAt(event);
    if (idx == null) return;
    board.current.setPointerCapture?.(event.pointerId);
    drag.current = { idx, x: event.clientX, y: event.clientY, moved: false };
    armHint();
  }
  function onPointerMove(event) {
    const d = drag.current;
    if (!d || d.moved) return;
    const dx = event.clientX - d.x, dy = event.clientY - d.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < cell * 0.32) return;
    d.moved = true;
    const r = Math.floor(d.idx / w), c = d.idx % w;
    const target = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? (c < w - 1 ? d.idx + 1 : null) : c > 0 ? d.idx - 1 : null) : dy > 0 ? (r < h - 1 ? d.idx + w : null) : r > 0 ? d.idx - w : null;
    if (target != null) attempt(d.idx, target);
  }
  function onPointerUp(event) {
    const d = drag.current;
    drag.current = null;
    if (!d || d.moved) return;
    const idx = cellAt(event) ?? d.idx;
    if (selected != null && selected !== idx && adjacent(w, selected, idx)) attempt(selected, idx);
    else {
      setSelected(selected === idx ? null : idx);
      play("tap");
    }
  }

  const tiles = [];
  view.cells.forEach((each, idx) => {
    if (!each) return;
    tiles.push(
      <Tile key={each.id} cell={each} idx={idx} w={w}
        state={view.made.has(each.id) ? "grow" : view.drops[each.id] ? "new" : undefined}
        drop={view.drops[each.id]}
        selected={selected === idx}
        land={view.land?.has(each.id)}
        hint={hint && (hint.a === idx ? [Math.sign((hint.b % w) - (idx % w)), Math.sign(Math.floor(hint.b / w) - Math.floor(idx / w))] : hint.b === idx ? [Math.sign((hint.a % w) - (idx % w)), Math.sign(Math.floor(hint.a / w) - Math.floor(idx / w))] : null)} />,
    );
  });
  view.removed.forEach((each) => {
    if (view.made.has(each.id)) return;
    tiles.push(<Tile key={each.id} cell={each} idx={each.idx} w={w} state="pop" />);
  });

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
      <HerbSprite />
      <div className="solo-col herb" ref={root}>
        <div className="herb-goals" role="status" aria-live="polite">
          {plan.goals.map((goal) => {
            const left = goal.count - (live.gathered[goal.kind] ?? 0);
            return (
              <span key={goal.kind} className="herb-goal" data-done={left <= 0 || undefined} aria-label={left > 0 ? `${left} ${HERB_NAMES[goal.kind]} to go` : `${HERB_NAMES[goal.kind]}: done`}>
                <i key={bump[goal.kind] ?? "still"} ref={(node) => (goals.current[goal.kind] = node)} data-bump={bump[goal.kind] ? "" : undefined}>
                  <HerbIcon kind={goal.kind} size={36} />
                </i>
                <b>{left > 0 ? left : <Done />}</b>
              </span>
            );
          })}
          {plan.vines > 0 && (
            <span className="herb-goal" data-done={live.vinesLeft === 0 || undefined} aria-label={live.vinesLeft ? `${live.vinesLeft} vines to free` : "no vines left"}>
              <i>
                <svg viewBox="0 0 48 48" width="36" height="36" aria-hidden="true">
                  <use href="#herb-vine" />
                </svg>
              </i>
              <b>{live.vinesLeft || <Done />}</b>
            </span>
          )}
        </div>
        <div className="herb-stage" ref={stage}>
          <div className="herb-frame">
            <div
              ref={board}
              className="herb-board"
              style={{ "--cell": `${cell}px`, width: cell * w, height: cell * h, "--t-fall": `${T.fall}ms`, "--t-clear": `${T.clear}ms` }}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={() => (drag.current = null)}
              role="grid"
              aria-label={`the herbs, ${w} by ${h}`}
            >
              {tiles}
              {view.vines.map((vine, idx) =>
                vine ? (
                  <svg key={`v${idx}`} className="herb-vine" viewBox="0 0 48 48" aria-hidden="true" style={{ transform: `translate3d(calc(var(--cell) * ${idx % w}), calc(var(--cell) * ${Math.floor(idx / w)}), 0)` }}>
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
          <Little size={72} mood={cheer ? "happy" : "awake"} sit={!cheer} />
          <Say at={cheer?.key ?? words}>{words}</Say>
          <span className="herb-tools">
            <Quiet icon="again" aria-label="plant this garden again" onClick={() => !busy.current && startGarden(plan.n)} disabled={garden.moves === 0} />
            <Quiet icon="hint" onClick={() => !busy.current && setHint(findMove(garden.board, Math.random))}>
              hint
            </Quiet>
          </span>
        </div>
        {flying.map((bird) => (
          <span key={bird.key} className="herb-bird" aria-hidden="true" style={{ left: bird.x, top: bird.y, width: cell, height: cell, "--dx": `${bird.dx}px`, "--dy": `${bird.dy}px`, "--i": bird.i }}>
            <i>
              <HerbIcon kind={bird.kind} size={cell * 0.86} />
            </i>
          </span>
        ))}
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
