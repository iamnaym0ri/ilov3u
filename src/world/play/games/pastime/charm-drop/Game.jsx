import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { haptic } from "../../../../../lib/native.js";
import { celebrate } from "../../../../../shared/effects.js";
import Solo, { EndCard, Hand, Little } from "../../_solo/Solo.jsx";
import { feel } from "../../_solo/feel.js";
import { burst, clear, fly, hop, land, spring, stillness, word } from "../../_solo/motion.js";
import { Roll, useShow } from "../../_solo/show.jsx";
import { usePause, useSize, useTimers } from "../_shared/PastimeShell.jsx";
import { load, save } from "../_shared/storage.js";
import { COLS, ROWS, drop, ghostOf, hardDrop, hold, isGame, move, newGame, resting, rotate, stepFor } from "./engine.js";
import { CharmCell, makeSprites } from "./art.jsx";
import { ROLL_MS, SETTLE_MS, drawRoll, freshLoop, glide, paint, settle } from "./paint.js";
import "./Game.css";

// Charm drop: charms fall into a big glass jar on the kitchen counter. Slide to move, tap to turn, flick down to drop, on the jar
// itself or with the four keys on the counter. A fresh jar waits for the first touch; one you left waits paused. A full row rolls
// up like a sweet, hops out over the lip and is caught (paint.js draws what's inside).

const GAME = "charm-drop";
const LOCK_DELAY = 0.5;
const CHEERS = { 2: "two rows", 3: "three rows!", 4: "four rows!" };

function restore() {
  const saved = load(GAME);
  return { game: saved && isGame(saved.game) && !saved.game.over ? saved.game : null, best: saved?.best ?? 0 };
}

const RULES = (
  <ul>
    <li>slide to move a charm, tap to turn it.</li>
    <li>flick down to drop it, or drag down to hurry it along.</li>
    <li>flick up to keep one for later. a full row rolls up and is gone.</li>
  </ul>
);

const ICONS = {
  left: <path d="M14.500 5.500 8 12l6.500 6.500" />,
  right: <path d="M9.500 5.500 16 12l-6.500 6.500" />,
  turn: <path d="M18.700 9.500A7.300 7.300 0 1 0 19.300 13M19.300 4.500v5.200h-5.200" />,
  drop: <path d="M12 3.500v10.800M7 9.800l5 5 5-5M5.500 20h13" />,
};
const Key = ({ name, label, ...rest }) => (
  <button type="button" className="solo-key drop-key" data-key={name} aria-label={label} {...rest}>
    <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.800" strokeLinecap="round" strokeLinejoin="round">
      {ICONS[name]}
    </svg>
  </button>
);

export default function CharmDrop({ onFinish }) {
  const initial = useMemo(restore, []);
  const game = useRef(initial.game ?? newGame());
  const [hud, setHud] = useState(() => ({ ...game.current }));
  const [best, setBest] = useState(initial.best);
  const [record, setRecord] = useState(false);
  const [glad, setGlad] = useState(0);
  const [waiting, setWaiting] = useState(!initial.game); // a fresh jar: nothing falls until the first touch
  const [ended, setEnded] = useState(false);
  const [userPaused, setUserPaused] = useState(Boolean(initial.game));
  const { paused: away, resume } = usePause();
  const paused = (away && !waiting) || userPaused;
  const running = !paused && !waiting && !hud.over;
  const stage = useRef(null);
  const canvas = useRef(null);
  const jar = useRef(null);
  const sprites = useRef(null);
  const timers = useTimers();
  const loop = useRef(freshLoop());
  const [cork, friend] = [useRef(null), useRef(null)];
  const [corked, setCorked] = useState(false);
  const show = useShow();
  const { width, height } = useSize(stage);
  const calm = stillness();
  const cell = Math.max(14, Math.floor(Math.min((width - 112) / COLS, (height - 46) / ROWS)) || 24);
  const over = hud.over;

  const sync = () => setHud({ ...game.current });

  // A row that has rolled up hops out over the lip, into the arms of the one who waits there.
  function throwOut(rows, grid) {
    const [a, b] = [canvas.current.getBoundingClientRect(), stage.current.getBoundingClientRect()];
    const to = friend.current.getBoundingClientRect();
    rows.forEach((row, i) => {
      const r = Math.round(cell * 0.78), dpr = Math.min(3, window.devicePixelRatio || 1);
      const roll = document.createElement("canvas");
      roll.width = roll.height = r * 2 * dpr;
      const ctx = roll.getContext("2d");
      ctx.scale(dpr, dpr);
      drawRoll(ctx, r, r, r - 1, 0, grid[row]);
      const at = { x: a.right - cell * 0.4, y: a.top + (row + 0.5) * cell };
      roll.style.cssText = `position:absolute;z-index:6;left:${at.x - b.left - r}px;top:${at.y - b.top - r}px;width:${r * 2}px;height:${r * 2}px;pointer-events:none`;
      stage.current.append(roll);
      fly(roll, at, { x: to.left + to.width / 2, y: to.top + to.height * 0.45 }, {
        arc: Math.max(90, at.y - a.top + 60),
        ms: 520,
        delay: i * 80,
        spin: 420,
        scale: [1, 0.5],
        hit: () => {
          roll.remove();
          feel("step", 3 + i);
          hop(friend.current, { high: 9 + i * 3 });
          const box = friend.current.getBoundingClientRect();
          burst(stage.current, box.left - b.left + box.width / 2, box.top - b.top + 12, { count: 4, kinds: ["heart", "spark"], far: 28, size: 12 });
        },
      });
    });
  }

  function afterLock({ state, cleared, landed }, before, hard) {
    const L = loop.current, now = performance.now();
    const far = hard ? ghostOf(before).y - before.current.y : 0;
    const ms = calm || far < 1 ? 0 : 46 + Math.min(64, far * 5);
    game.current = state;
    Object.assign(L, { lock: 0, resets: 0, dt: 0, pull: 0 });
    if (ms) L.fall = { type: before.current.type, cells: landed, far, at: now, ms };
    if (!calm) L.land = { cells: new Set(landed.map(([x, y]) => `${x},${y}`)), at: now + ms, hard: hard ? 1.25 : 0.8 };
    const thud = () => {
      feel("set");
      spring(jar.current, { y: hard ? 5 : 1.6 }, {}, { kind: "lively" });
    };
    if (cleared.length) {
      const grid = before.grid.map((row) => [...row]);
      for (const [x, y] of landed) if (y >= 0) grid[y][x] = before.current.type;
      // (What lies above the rows that go: it comes down, and gives way once it has.)
      const above = [];
      state.grid.forEach((row, y) => y <= Math.max(...cleared) && row.forEach((type, x) => type && above.push(`${x},${y}`)));
      L.strung = { rows: cleared, grid, at: now + ms, cells: above };
      L.land = null;
      L.hold = (ms + (calm ? 120 : ROLL_MS + SETTLE_MS)) / 1000;
      if (ms) thud();
      const worth = state.score - before.score;
      timers.later(() => {
        feel("right", cleared.length * 2 - 2);
        if (calm) return;
        const [a, b] = [canvas.current.getBoundingClientRect(), stage.current.getBoundingClientRect()];
        const [x, y] = [a.left - b.left + a.width / 2, a.top - b.top + (Math.max(2.4, cleared[0]) - 0.2) * cell];
        word(stage.current, x, y, `+${worth}`, { size: 34 });
        if (CHEERS[cleared.length]) word(stage.current, x, y - 34, CHEERS[cleared.length], { size: 26, delay: 110 });
      }, ms + 60);
      if (!calm) timers.later(() => throwOut(cleared, grid), ms + ROLL_MS - 10);
      setGlad(now);
      timers.later(() => setGlad((old) => (old === now ? 0 : old)), 1700);
      if (cleared.length === 4) {
        const rect = canvas.current?.getBoundingClientRect();
        if (rect) timers.later(() => celebrate({ x: (rect.left + rect.width / 2) / window.innerWidth, y: (rect.top + rect.height * 0.7) / window.innerHeight }, 0.6), ms + ROLL_MS);
        // Counted with the jar (it's saved and resumed with it), for the report at the end.
        state.fours = (state.fours ?? 0) + 1;
      }
    } else if (ms) timers.later(thud, ms);
    else thud();
    if (state.over) {
      const nextBest = Math.max(best, state.score);
      setRecord(state.score > best);
      setBest(nextBest);
      save(GAME, { game: null, best: nextBest });
      // A finished jar: the server keeps the best and gives its stickers (a string of four, twenty rows).
      onFinish?.({ score: Math.round(state.score), lines: state.lines, fours: state.fours ?? 0 });
      // Full: the cork goes on, and only then the card comes.
      show(async (rest) => {
        await rest(520);
        setCorked(true);
        await rest(calm ? 0 : 900);
        setEnded(true);
      });
    } else save(GAME, { game: state, best });
    sync();
  }
  useLayoutEffect(() => {
    if (corked) land(cork.current, { high: 150, lean: -14, hard: 0.7, hit: () => (feel("set"), spring(jar.current, { y: 6 }, {}, { kind: "lively" }), hop(friend.current, { high: 6 })) });
  }, [corked]);

  // What the player does. A move or turn on the floor gives the charm a moment longer before it settles.
  function act(kind) {
    if (paused || game.current.over) return;
    if (waiting) {
      setWaiting(false);
      loop.current.dt = 0;
    }
    const before = game.current;
    let after = before;
    if (kind === "left") after = move(before, -1);
    else if (kind === "right") after = move(before, 1);
    else if (kind === "rotate") after = rotate(before, 1);
    else if (kind === "soft") {
      const result = drop(before, { soft: true });
      if (result.locked) return afterLock(result, before);
      after = result.state;
      loop.current.dt = 0;
    } else if (kind === "hard") return afterLock(hardDrop(before), before, true);
    else if (kind === "hold") {
      after = hold(before);
      if (after !== before) feel("lift");
    }
    if (after === before) {
      // (Against a wall, or no room to turn: it knocks there and comes back.)
      if (kind === "left" || kind === "right") loop.current.bump = kind === "left" ? -0.2 : 0.2;
      else if (kind === "rotate") loop.current.spin += 9;
      return;
    }
    if ((kind === "left" || kind === "right" || kind === "rotate") && resting(after) && loop.current.resets < 15) {
      loop.current.lock = 0;
      loop.current.resets++;
    }
    if (kind === "rotate") {
      feel("tap");
      if (!calm) loop.current.turn -= Math.PI / 2;
    }
    if (kind === "left" || kind === "right") haptic("selection");
    game.current = after;
    save(GAME, { game: after, best });
    sync();
  }
  const actRef = useRef(act);
  actRef.current = act;

  // Fall and draw, a frame at a time, only while someone plays: a paused, finished or waiting jar is
  // painted once and the loop rests. A frame repaints only when something moved.
  const runningRef = useRef(running);
  runningRef.current = running;
  const afterLockRef = useRef(afterLock);
  afterLockRef.current = afterLock;
  useEffect(() => {
    const node = canvas.current;
    if (!node || !cell || !width) return undefined;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    if (node.width !== COLS * cell * dpr || !sprites.current || sprites.current.cell !== cell) {
      node.width = COLS * cell * dpr;
      node.height = ROWS * cell * dpr;
      sprites.current = { ...makeSprites(cell, dpr), cell };
    }
    const ctx = node.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const L = loop.current;
    if (!running && !over) {
      if (!L.empty) {
        L.strung = L.land = L.fall = L.x = null;
        paint(ctx, game.current, cell, sprites.current, L, 0);
        return undefined;
      }
    }
    let frame = 0;
    let last = performance.now();
    let painted = null;
    const until = last + 900; // the last charm still lands when the jar is full, and one that's tipped out is seen empty
    const draw = (now) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const g = game.current;
      if (!g.over && runningRef.current) {
        if (L.hold > 0) L.hold -= dt; // a row is being strung: nothing falls meanwhile
        else if (resting(g)) {
          L.lock += dt;
          if (L.lock >= LOCK_DELAY) afterLockRef.current(drop(g), g);
        } else {
          L.lock = 0;
          L.dt += dt;
          if (L.dt >= stepFor(g)) {
            L.dt = 0;
            game.current = drop(g).state;
          }
        }
      }
      const showing = settle(L, now, calm);
      const gliding = glide(L, game.current, dt, calm);
      if (painted !== game.current || gliding || showing || L.pull) {
        paint(ctx, game.current, cell, sprites.current, L, now);
        painted = gliding || showing ? null : game.current;
      }
      if (runningRef.current || now < until) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [cell, calm, running, over, Boolean(width)]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep the place when the app goes away.
  useEffect(() => {
    if (away && !waiting && !game.current.over) save(GAME, { game: game.current, best });
  }, [away]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keyboard, for a computer.
  useEffect(() => {
    const keys = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "rotate", ArrowDown: "soft", " ": "hard", c: "hold", C: "hold" };
    const onKey = (event) => {
      if (event.key === "p") return setUserPaused((p) => !p);
      if (!keys[event.key]) return;
      event.preventDefault();
      actRef.current(keys[event.key]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // The finger, anywhere on the stage: tap turns, sideways moves square by square under it, down
  // hurries, a flick down drops, a flick up keeps.
  const touch = useRef(null);
  function onPointerDown(event) {
    if (touch.current || event.target.closest("button")) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    loop.current.pull = 0;
    touch.current = { id: event.pointerId, x0: event.clientX, y0: event.clientY, x: event.clientX, y: event.clientY, t0: performance.now(), moved: false, side: false };
  }
  function onPointerMove(event) {
    const t = touch.current;
    if (!t || t.id !== event.pointerId) return;
    const dx = event.clientX - t.x;
    const dy = event.clientY - t.y;
    const step = Math.max(20, cell * 0.82);
    if (Math.abs(dx) >= step && (t.side || Math.abs(dx) > Math.abs(dy))) {
      const n = Math.trunc(dx / step);
      for (let i = 0; i < Math.abs(n); i++) actRef.current(n > 0 ? "right" : "left");
      t.x += n * step;
      t.y = event.clientY;
      t.moved = t.side = true;
    }
    // (Between two squares the charm already leans the way the finger goes.)
    const rest = event.clientX - t.x;
    loop.current.pull = !calm && (t.side || Math.abs(rest) > Math.abs(event.clientY - t.y0)) ? Math.max(-1, Math.min(1, rest / step)) : 0;
    // Down counts once the finger has been down a moment, so a quick flick is only a flick.
    if (dy >= step && Math.abs(event.clientX - t.x0) < cell * 1.5 && performance.now() - t.t0 > 170) {
      const n = Math.trunc(dy / step);
      for (let i = 0; i < n; i++) actRef.current("soft");
      t.y += n * step;
      t.moved = true;
    }
  }
  function onPointerUp(event) {
    const t = touch.current;
    if (!t || t.id !== event.pointerId) return;
    touch.current = null;
    loop.current.pull = 0;
    if (event.type === "pointercancel") return;
    const ms = performance.now() - t.t0;
    const dy = event.clientY - t.y0;
    const dx = event.clientX - t.x0;
    if (ms < 280 && dy > 44 && Math.abs(dx) < dy * 0.7) return actRef.current("hard");
    if (ms < 300 && dy < -44 && Math.abs(dx) < -dy * 0.7) return actRef.current("hold");
    if (!t.moved && Math.hypot(dx, dy) < 14) actRef.current("rotate");
  }

  // The arrows repeat while held.
  const repeat = useRef(0);
  const release = () => clearTimeout(repeat.current);
  const press = (kind) => ({
    onPointerDown: (event) => {
      event.preventDefault();
      actRef.current(kind);
      release();
      if (kind !== "left" && kind !== "right") return;
      const again = () => {
        actRef.current(kind);
        repeat.current = setTimeout(again, 60);
      };
      repeat.current = setTimeout(again, 190);
    },
    onPointerUp: release,
    onPointerLeave: release,
    onPointerCancel: release,
    onClick: (event) => event.detail === 0 && actRef.current(kind), // a keyboard or VoiceOver
  });
  useEffect(() => release, []);

  // The cork comes off, the jar is tipped out, and a fresh one stands there.
  async function again() {
    const had = game.current;
    const full = had.grid.some((row) => row.some(Boolean));
    setUserPaused(false);
    setEnded(false);
    setRecord(false);
    resume();
    feel("gone");
    if (corked && !calm) await clear([cork.current], { to: { x: 40, y: -190, rotate: 40, opacity: 0 }, ms: 230 });
    setCorked(false);
    game.current = newGame();
    loop.current = { ...freshLoop(), empty: full && !calm ? { grid: had.grid, at: performance.now() } : null };
    setWaiting(true);
    sync();
    save(GAME, { game: null, best });
    timers.later(sync, 460); // (empty now: the hand shows how again)
  }

  const g = hud;
  return (
    <Solo
      game={GAME}
      ground="sky"
      status={
        <>
          <Roll value={g.score} />
          <small>
            {g.lines} {g.lines === 1 ? "row" : "rows"}
          </small>
        </>
      }
      best={best}
      rules={RULES}
      onPause={() => !over && setUserPaused(true)}
      paused={paused && !over}
      pausedLine={userPaused && !away && initial.game && g.pieces === initial.game.pieces ? "your jar, just as you left it" : null}
      onResume={() => {
        resume();
        setUserPaused(false);
        loop.current.dt = 0;
      }}
      onRestart={again}
    >
      <Kitchen />
      <div className="solo-col drop">
        <div className="drop-stage" ref={stage} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
          <div className="drop-jar" ref={jar} style={{ "--cell": `${cell}px` }}>
            <canvas ref={canvas} style={{ width: cell * COLS, height: cell * ROWS }} role="img" aria-label={`the jar. ${g.lines} rows strung, ${g.score} points.`} />
            <span className="drop-glass" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="drop-lip" aria-hidden="true" />
            {corked && (
              <svg ref={cork} className="drop-cork" viewBox="0 0 200 58" preserveAspectRatio="none" aria-hidden="true">
                <path className="drop-cork__side" d="M12 24H188L181 52C181 55 178 57 175 57H25C22 57 19 55 19 52Z" vectorEffect="non-scaling-stroke" />
                <path className="drop-cork__top" d="M8 15C8 8 14 3 22 3H178C186 3 192 8 192 15V20C192 25 188 28 183 28H17C12 28 8 25 8 20Z" vectorEffect="non-scaling-stroke" />
                <path className="drop-cork__spots" d="M34 13h9M70 18h5M104 11h11M150 17h7M172 11h5M52 40h6M96 44h9M140 39h6" vectorEffect="non-scaling-stroke" />
              </svg>
            )}
            {waiting && !loop.current.empty && (
              <span className="drop-first">
                <Hand move="right" x={cell * 4} y={cell * 3.2} />
                <b>slide it, tap to turn</b>
              </span>
            )}
          </div>
          <div className="drop-side" style={{ height: cell * ROWS + 12 }}>
            <div className="drop-shelf drop-next" aria-label={`next: ${g.queue.slice(0, 2).join(", ")}`}>
              <small>next</small>
              <Waiting key={`${g.pieces}-0`} type={g.queue[0]} size={13} from={0.78} />
            </div>
            <div className="drop-shelf drop-then" aria-hidden="true">
              <Waiting key={`${g.pieces}-1`} type={g.queue[1]} size={10} from={0} />
            </div>
            <button type="button" className="drop-keep solo-touch" onClick={() => act("hold")} disabled={!g.canHold || over} aria-label={g.hold ? `swap for the ${g.hold} you kept` : "keep this one for later"}>
              <small>keep</small>
              <span>{g.hold && <Waiting key={g.hold} type={g.hold} size={11} from={0.4} />}</span>
            </button>
            <i ref={friend} className="drop-them">
              <Little size={66} mood={glad ? "happy" : corked ? "asleep" : "awake"} sit={!glad} />
            </i>
          </div>
        </div>
        <div className="solo-table drop-keys">
          <Key name="left" label="move left" {...press("left")} />
          <Key name="right" label="move right" {...press("right")} />
          <Key name="drop" label="drop it" {...press("hard")} />
          <Key name="turn" label="turn it" {...press("rotate")} />
        </div>
      </div>
      <EndCard open={over && ended} game={GAME} count={g.score} unit="points" line={`the jar is full. ${g.lines} ${g.lines === 1 ? "row" : "rows"} rolled up`} best={record} local={best} again="a fresh jar" onAgain={again} />
    </Solo>
  );
}

/** One that waits its turn: it comes up from where the one behind it stood. */
function Waiting({ type, size, from }) {
  const node = useRef(null);
  useLayoutEffect(() => void spring(node.current, from ? { y: 34, scale: from } : { x: 26, scale: 0.6, opacity: 0 }, {}, { kind: "set" }), []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <span ref={node} className="drop-waits">
      <CharmCell type={type} size={size} />
    </span>
  );
}

/** The kitchen: pale tiles, one in a while with a flower on it. */
const Kitchen = () => (
  <svg className="drop-place" aria-hidden="true">
    <defs>
      <pattern id="drop-tiles" width="156" height="156" patternUnits="userSpaceOnUse">
        <path className="drop-place__line" d="M0 0H156M0 52H156M0 104H156M0 0V156M52 0V156M104 0V156" />
        <g className="drop-place__flower" transform="translate(130 78)">
          <path d="M0-3C-6-6-7-13-3-15-1-16 0-14 0-14S1-16 3-15C7-13 6-6 0-3Z" />
          <path d="M0-3C-6-6-7-13-3-15-1-16 0-14 0-14S1-16 3-15C7-13 6-6 0-3Z" transform="rotate(90)" />
          <path d="M0-3C-6-6-7-13-3-15-1-16 0-14 0-14S1-16 3-15C7-13 6-6 0-3Z" transform="rotate(180)" />
          <path d="M0-3C-6-6-7-13-3-15-1-16 0-14 0-14S1-16 3-15C7-13 6-6 0-3Z" transform="rotate(270)" />
        </g>
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#drop-tiles)" />
  </svg>
);
