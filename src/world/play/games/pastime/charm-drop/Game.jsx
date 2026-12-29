import { useEffect, useMemo, useRef, useState } from "react";
import { haptic } from "../../../../../lib/native.js";
import { celebrate } from "../../../../../shared/effects.js";
import Solo, { EndCard, Hand, Little } from "../../_solo/Solo.jsx";
import { prefersLessMotion, usePause, useSize, useTimers } from "../_shared/PastimeShell.jsx";
import { play } from "../_shared/sound.js";
import { load, save } from "../_shared/storage.js";
import { COLS, ROWS, cellsOf, drop, ghostOf, hardDrop, hold, isGame, move, newGame, resting, rotate, stepFor } from "./engine.js";
import { CHARM_LOOKS, CharmCell, drawCell, makeSprites } from "./art.jsx";
import "./Game.css";

// Charm drop: charms fall into a jar. Slide to move, tap to turn, flick down to drop, on the jar itself
// or with the four keys under it. A fresh jar waits for the first touch; one you left waits paused.
// A charm glides from square to square, lands with a squash, and a full row is strung on a red thread
// before the ones above come down.

const GAME = "charm-drop";
const LOCK_DELAY = 0.5;
const STRING_MS = 230, SETTLE_MS = 150, LAND_MS = 170;
const CHEERS = { 2: "two rows", 3: "three rows!", 4: "four rows!" };

function restore() {
  const saved = load(GAME);
  return { game: saved && isGame(saved.game) && !saved.game.over ? saved.game : null, best: saved?.best ?? 0 };
}

const RULES = (
  <ul>
    <li>slide to move a charm, tap to turn it.</li>
    <li>flick down to drop it, or drag down to hurry it along.</li>
    <li>flick up to keep one for later. a full row is strung up and gone.</li>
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
  const [pops, setPops] = useState([]);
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
  const loop = useRef({ dt: 0, lock: 0, resets: 0, hold: 0, strung: null, land: null, x: null, y: null, who: "" });
  const { width, height } = useSize(stage);
  const calm = prefersLessMotion();
  const cell = Math.max(14, Math.floor(Math.min((width - 110) / COLS, (height - 30) / ROWS)) || 24);
  const over = hud.over;

  const sync = () => setHud({ ...game.current });

  function afterLock({ state, cleared, landed }, before, hard) {
    const L = loop.current, now = performance.now();
    game.current = state;
    L.lock = 0;
    L.resets = 0;
    L.dt = 0;
    if (!calm) L.land = { cells: new Set(landed.map(([x, y]) => `${x},${y}`)), at: now };
    if (hard && !calm) jar.current?.animate?.([{ transform: "none" }, { transform: "translateY(5px)" }, { transform: "none" }], { duration: 160, easing: "ease-out" });
    if (cleared.length) {
      const grid = before.grid.map((row) => [...row]);
      for (const [x, y] of landed) if (y >= 0) grid[y][x] = before.current.type;
      L.strung = { rows: cleared, grid, at: now };
      L.land = null;
      L.hold = (calm ? 120 : STRING_MS + SETTLE_MS) / 1000;
      play("chime", 2 + cleared.length * 2);
      haptic(cleared.length >= 3 ? "medium" : "light");
      const pop = { key: now, row: cleared[Math.floor(cleared.length / 2)], worth: state.score - before.score, text: CHEERS[cleared.length] };
      setPops((old) => [...old.slice(-2), pop]);
      setGlad(now);
      timers.later(() => setPops((old) => old.filter((each) => each !== pop)), 1300);
      timers.later(() => setGlad((old) => (old === now ? 0 : old)), 1500);
      if (cleared.length === 4) {
        const rect = canvas.current?.getBoundingClientRect();
        if (rect) celebrate({ x: (rect.left + rect.width / 2) / window.innerWidth, y: (rect.top + rect.height * 0.7) / window.innerHeight }, 0.6);
        // Counted with the jar (it's saved and resumed with it), for the report at the end.
        state.fours = (state.fours ?? 0) + 1;
      }
    } else {
      play("drop");
      haptic("light");
    }
    if (state.over) {
      play("win", 0);
      haptic("warning");
      const nextBest = Math.max(best, state.score);
      setRecord(state.score > best);
      setBest(nextBest);
      save(GAME, { game: null, best: nextBest });
      // A finished jar: the server keeps the best and gives its stickers (a string of four, twenty rows).
      onFinish?.({ score: Math.round(state.score), lines: state.lines, fours: state.fours ?? 0 });
      timers.later(() => setEnded(true), calm ? 200 : 900);
    } else save(GAME, { game: state, best });
    sync();
  }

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
      if (after !== before) {
        play("swap");
        haptic("light");
      }
    }
    if (after === before) return;
    if ((kind === "left" || kind === "right" || kind === "rotate") && resting(after) && loop.current.resets < 15) {
      loop.current.lock = 0;
      loop.current.resets++;
    }
    if (kind === "rotate") play("tap");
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
      L.strung = L.land = L.x = null;
      paint(ctx, game.current, cell, sprites.current, L, 0);
      return undefined;
    }
    let frame = 0;
    let last = performance.now();
    let painted = null;
    const until = over ? last + 900 : Infinity; // the last charm still lands when the jar is full
    const draw = (now) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const g = game.current;
      if (!g.over) {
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
      if (L.strung && now - L.strung.at > (calm ? 120 : STRING_MS + SETTLE_MS)) {
        L.strung = null;
        painted = null;
      }
      if (L.land && now - L.land.at > LAND_MS) {
        L.land = null;
        painted = null;
      }
      const gliding = glide(L, game.current, dt, calm);
      if (painted !== game.current || gliding || L.strung || L.land) {
        paint(ctx, game.current, cell, sprites.current, L, now);
        painted = gliding ? null : game.current;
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

  function again() {
    game.current = newGame();
    loop.current = { dt: 0, lock: 0, resets: 0, hold: 0, strung: null, land: null, x: null, y: null, who: "" };
    setUserPaused(false);
    setEnded(false);
    setRecord(false);
    setWaiting(true);
    resume();
    sync();
    save(GAME, { game: null, best });
  }

  const g = hud;
  return (
    <Solo
      game={GAME}
      ground="sky"
      status={
        <>
          <b>{g.score}</b>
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
      <div className="solo-col drop">
        <div className="drop-stage" ref={stage} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
          <div className="drop-jar" ref={jar} style={{ "--cell": `${cell}px` }}>
            <canvas ref={canvas} style={{ width: cell * COLS, height: cell * ROWS }} role="img" aria-label={`the jar. ${g.lines} rows strung, ${g.score} points.`} />
            {pops.map((pop) => (
              <span key={pop.key} className="drop-pop" style={{ top: Math.max(1.5, pop.row - 2.4) * cell }}>
                <b>+{pop.worth}</b>
                {pop.text && <i>{pop.text}</i>}
              </span>
            ))}
            {waiting && (
              <span className="drop-first">
                <Hand move="right" x={cell * 4} y={cell * 3.2} />
                <b>slide it, tap to turn</b>
              </span>
            )}
          </div>
          <div className="drop-side" style={{ height: cell * ROWS }}>
            <div className="drop-next" aria-label={`next: ${g.queue.slice(0, 2).join(", ")}`}>
              <small>next</small>
              {g.queue.slice(0, 2).map((type, i) => (
                <span key={`${g.pieces}-${i}`} data-at={i}>
                  <CharmCell type={type} size={i ? 10 : 13.5} />
                </span>
              ))}
            </div>
            <button type="button" className="drop-keep" onClick={() => act("hold")} disabled={!g.canHold || over} aria-label={g.hold ? `swap for the ${g.hold} you kept` : "keep this one for later"}>
              <small>keep</small>
              {g.hold ? <CharmCell type={g.hold} size={12.500} /> : <em aria-hidden="true" />}
            </button>
            <span className="drop-them">
              <Little size={64} mood={glad ? "happy" : over ? "asleep" : "awake"} sit={!glad} />
            </span>
          </div>
        </div>
        <div className="drop-keys">
          <Key name="left" label="move left" {...press("left")} />
          <Key name="right" label="move right" {...press("right")} />
          <Key name="drop" label="drop it" {...press("hard")} />
          <Key name="turn" label="turn it" {...press("rotate")} />
        </div>
      </div>
      <EndCard open={over && ended} game={GAME} count={g.score} unit="points" line={`the jar is full. ${g.lines} ${g.lines === 1 ? "row" : "rows"} strung`} best={record} local={best} again="a fresh jar" onAgain={again} />
    </Solo>
  );
}

/** Eases the falling charm from the square it was on to the one it's on. True while it's still moving. */
function glide(L, g, dt, calm) {
  const { x, y, type } = g.current;
  const who = `${g.pieces}:${type}`;
  if (calm || L.x == null || L.who !== who) {
    L.x = x;
    L.y = y;
    L.who = who;
    return false;
  }
  const pull = 1 - Math.exp(-dt * 30);
  L.x += (x - L.x) * pull;
  L.y += (y - L.y) * pull;
  if (Math.abs(x - L.x) < 0.02) L.x = x;
  if (Math.abs(y - L.y) < 0.02) L.y = y;
  return L.x !== x || L.y !== y;
}

const ease = (t) => t * t * (3 - 2 * t);

function paint(ctx, g, cell, sprites, L, now) {
  const w = COLS * cell, h = ROWS * cell;
  const dark = document.documentElement.dataset.scheme === "dark";
  ctx.clearRect(0, 0, w, h);
  // The inside of the jar: every other column a breath darker, so a charm can be aimed by eye.
  ctx.fillStyle = dark ? "rgba(190, 210, 255, 0.045)" : "rgba(77, 99, 168, 0.07)";
  for (let x = 0; x < COLS; x += 2) ctx.fillRect(x * cell, 0, cell, h);

  const cells = (grid, skip) => {
    for (let y = 0; y < ROWS; y++) {
      if (skip?.includes(y)) continue;
      for (let x = 0; x < COLS; x++) if (grid[y][x]) drawCell(ctx, sprites, grid[y][x], x * cell, y * cell, cell);
    }
  };
  if (L.strung) {
    const { rows, grid, at } = L.strung;
    const t = (now - at) / STRING_MS;
    if (t < 1) {
      cells(grid, rows);
      // The thread runs through from the left; each charm hops off it as it passes.
      for (const y of rows) {
        for (let x = 0; x < COLS; x++) {
          const p = Math.max(0, Math.min(1, (t * 1.5 - (x / COLS) * 0.75) / 0.6));
          const s = p < 0.35 ? 1 + p * 0.5 : Math.max(0, 1.17 * (1 - (p - 0.35) / 0.65));
          if (s > 0.02) ctx.drawImage(sprites[grid[y][x]], (x + 0.5 - s / 2) * cell, (y + 0.5 - s / 2) * cell - Math.sin(p * Math.PI) * cell * 0.25, cell * s, cell * s);
        }
        ctx.strokeStyle = dark ? "#ff8296" : "#d9304f";
        ctx.lineWidth = Math.max(2, cell * 0.1);
        ctx.lineCap = "round";
        ctx.globalAlpha = t > 0.75 ? (1 - t) * 4 : 1;
        ctx.beginPath();
        ctx.moveTo(0, (y + 0.5) * cell);
        ctx.lineTo(w * Math.min(1, t * 1.7), (y + 0.5) * cell);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    } else {
      // Then the ones above come down.
      const p = Math.min(1, (t - 1) * (STRING_MS / SETTLE_MS)) ** 2;
      for (let y = ROWS - 1; y >= 0; y--) {
        if (rows.includes(y)) continue;
        const down = rows.filter((row) => row > y).length;
        for (let x = 0; x < COLS; x++) if (grid[y][x]) drawCell(ctx, sprites, grid[y][x], x * cell, (y + down * p) * cell, cell);
      }
    }
  } else if (L.land) {
    // What just landed squashes a little and comes back.
    const t = Math.min(1, (now - L.land.at) / LAND_MS);
    const s = 1 - Math.sin(t * Math.PI) * 0.17 * (1 - t * 0.4);
    for (let y = 0; y < ROWS; y++)
      for (let x = 0; x < COLS; x++) {
        if (!g.grid[y][x]) continue;
        if (L.land.cells.has(`${x},${y}`)) ctx.drawImage(sprites[g.grid[y][x]], (x - (1 - s) * 0.25) * cell, (y + 1 - s) * cell, cell * (1 + (1 - s) * 0.5), cell * s);
        else drawCell(ctx, sprites, g.grid[y][x], x * cell, y * cell, cell);
      }
  } else cells(g.grid);

  if (g.over || !g.current) return;
  const look = CHARM_LOOKS[g.current.type];
  // Where it will land: an outline, never mistaken for a charm that's there.
  if (!L.strung) {
    ctx.strokeStyle = dark ? look.top : look.edge;
    ctx.fillStyle = look.fill;
    ctx.lineWidth = Math.max(1.4, cell * 0.06);
    for (const [x, y] of cellsOf(ghostOf(g))) {
      if (y < 0) continue;
      ctx.beginPath();
      ctx.roundRect?.(x * cell + 2.5, y * cell + 2.5, cell - 5, cell - 5, cell * 0.22);
      ctx.globalAlpha = 0.14;
      ctx.fill();
      ctx.globalAlpha = 0.55;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  const ox = (L.x ?? g.current.x) - g.current.x, oy = (L.y ?? g.current.y) - g.current.y;
  if (L.strung) ctx.globalAlpha = ease(Math.min(1, (now - L.strung.at) / STRING_MS));
  for (const [x, y] of cellsOf(g.current)) if (y + oy > -1) drawCell(ctx, sprites, g.current.type, (x + ox) * cell, (y + oy) * cell, cell);
  ctx.globalAlpha = 1;
}
