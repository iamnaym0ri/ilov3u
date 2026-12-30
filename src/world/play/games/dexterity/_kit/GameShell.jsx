import { useCallback, useEffect, useRef, useState } from "react";
import { prefersLessMotion } from "../../../../../shared/effects.js";
import Solo, { Choice, EndCard, Hand, useBests } from "../../_solo/Solo.jsx";
import { hop, spring, stillness } from "../../_solo/motion.js";
import { buzz, calmByDefault, rememberCalm } from "./feel.js";
import { pixelRatio } from "./sprites.js";
import { resumeAudio, suspendAudio, unlockAudio } from "./sound.js";
import { bestScore, saveBest, readText, writeText } from "./storage.js";
import "./shell.css";

// The frame the quick games share, on the solo games' own frame (../../_solo): it owns the canvas, the
// one animation loop, the numbers on the slim line, the pause card and the end of a round, best scores
// and calm mode. The scene fills the whole screen, under the header and down past the home bar, and it's
// there at once: the first touch starts the round and already counts. A game supplies an engine:
//
//   createEngine({ canvas, ctx, calm, hud, end, scene }) → {
//     ready?: Promise,             // sprites loading
//     resize(width, height, { top, bottom, dark }),  // CSS px of the play field; `top` and `bottom` are
//                                  // what the scene still paints above and below it
//     reset(settings),             // a fresh round; settings = { calm, preview, ...game options }
//     update(dt, now),             // seconds since the last frame (clamped)
//     idle?(dt),                   // the same while the scene waits for the first touch
//     render(),
//     pointer(kind, x, y, id, timeStamp),  // "down" | "move" | "up"
//     pace?(calm),                 // calm mode was switched in the middle of a round
//     key?(code, down), pause?(), resume?(), destroy?()
//   }
//
// The engine calls `hud(name, text)` when a number changes, `scene(name, value)` for the drawn ones
// that live beside the canvas (a prop `scene`, given what was last said) and `end(result)` when the round is over.

const FRAME_SAMPLES = 240;
const KEEP_EVERY_MS = 2000;
const ROUND_KEPT_MS = 14 * 24 * 3600_000;

export default function GameShell({
  id,
  ground = "sky",
  settings = null,
  hud = [],
  createEngine,
  // A finished round's report for the server (shared/games/catalogue.js lists each game's fields); the
  // server answers with the stickers it earned, and the play page shows those.
  report = (outcome) => ({ score: outcome.score }),
  rules,
  first = null, // { text, hand: { move, x, y } }: what to do, on the scene itself; x and y in parts of the field
  over = (result) => ({ count: result.score }), // what the end card says: { count, unit, line, children }
  menu = null, // something to choose before a round (the rhythm game's songs) instead of `first`
  calmChoice = true,
  onFinish,
  beforeStart,
  canStart = true,
  board = "best", // which best score to keep (the rhythm game keeps one per song and difficulty)
  localBest = null,
  scene: Scene = null, // drawn things beside the canvas: <Scene phase said={{ name: value }} refs />
  again = "again",
  more = null, // (toMenu) => a quieter button on the end card and the pause card
}) {
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const hudRefs = useRef({});
  const phaseRef = useRef("loading");
  const settingsRef = useRef(settings);
  const field = useRef({ width: 0, height: 0, top: 0, bottom: 0 });
  const mineRef = useRef(0);
  const boardRef = useRef(board);
  boardRef.current = board;
  const [phase, setPhaseState] = useState("loading");
  const [calm, setCalm] = useState(calmByDefault);
  const [best, setBest] = useState(() => bestScore(id, board));
  useEffect(() => setBest(bestScore(id, board)), [id, board]);
  const [result, setResult] = useState(null);
  const [shown, setShown] = useState(false);
  const [said, setSaid] = useState({});
  const mine = useBests(id, localBest ?? best).mine ?? 0;
  const calmRef = useRef(calm);
  calmRef.current = calm;
  settingsRef.current = settings;

  // The round in progress, kept on the phone (round.js): every couple of seconds while it's played
  // and whenever it's left. Over, or started over: gone.
  const keepRound = useCallback(() => {
    const at = phaseRef.current;
    if (at !== "playing" && at !== "paused") return;
    const round = engineRef.current?.snapshot?.() ?? null;
    writeText(`${id}:round`, round ? JSON.stringify({ at: Date.now(), calm: calmRef.current, board: boardRef.current, round }) : null);
  }, [id]);
  const putBackRound = useCallback(
    (engine) => {
      try {
        const kept = JSON.parse(readText(`${id}:round`, "null"));
        if (!kept?.round || kept.board !== boardRef.current || Date.now() - kept.at > ROUND_KEPT_MS) return false;
        engine.reset({ calm: kept.calm, ...settingsRef.current, preview: true });
        return engine.restore?.(kept.round) !== false;
      } catch {
        return false;
      }
    },
    [id],
  );

  const setPhase = useCallback((next) => {
    phaseRef.current = next;
    setPhaseState(next);
  }, []);

  // ---------- the loop ----------
  const loop = useRef({ raf: 0, last: 0, frames: new Float32Array(FRAME_SAMPLES), count: 0, long: 0, kept: 0 });

  const frame = useCallback((now) => {
    const state = loop.current;
    const engine = engineRef.current;
    const at = phaseRef.current;
    if (!engine || (at !== "playing" && !(at === "ready" && engine.idle))) {
      state.raf = 0;
      return;
    }
    const gap = state.last ? now - state.last : 16.7;
    state.last = now;
    state.frames[state.count % FRAME_SAMPLES] = gap;
    state.count += 1;
    if (gap > 25) state.long += 1;
    if (at === "ready") {
      engine.idle(Math.min(gap, 50) / 1000);
      engine.render();
      state.raf = requestAnimationFrame(frame);
      return;
    }
    engine.update(Math.min(gap, 50) / 1000, now);
    engine.render();
    if (now - state.kept > KEEP_EVERY_MS) {
      state.kept = now;
      keepRound();
    }
    state.raf = requestAnimationFrame(frame);
  }, [keepRound]);

  const startLoop = useCallback(() => {
    const state = loop.current;
    if (state.raf) return;
    state.last = 0;
    state.raf = requestAnimationFrame(frame);
  }, [frame]);

  const stopLoop = useCallback(() => {
    cancelAnimationFrame(loop.current.raf);
    loop.current.raf = 0;
  }, []);

  // Frame times for the lab's checks (dev only): window.__dexFrames() → { frames, avg, p95, max, long }.
  useEffect(() => {
    if (!import.meta.env.DEV) return undefined;
    window.__dexFrames = (reset = false) => {
      const state = loop.current;
      const n = Math.min(state.count, FRAME_SAMPLES);
      const list = Array.from(state.frames.slice(0, n)).sort((a, b) => a - b);
      const out = {
        frames: state.count,
        avg: n ? list.reduce((a, b) => a + b, 0) / n : 0,
        p95: n ? list[Math.floor(n * 0.95)] : 0,
        max: n ? list[n - 1] : 0,
        long: state.long,
      };
      if (reset) {
        state.count = 0;
        state.long = 0;
      }
      return out;
    };
    return () => delete window.__dexFrames;
  }, []);

  // ---------- the engine ----------
  const hudSet = useCallback((name, text) => {
    const node = hudRefs.current[name];
    if (!node) return;
    if (node.dataset.kind === "hearts") {
      const was = Number(node.dataset.value), is = Number(text);
      if (was === is) return;
      node.dataset.value = text;
      // One that's lost gives a last beat and lets go; one that comes back hops in.
      if (is < was) spring(node.children[is], { scale: 1.75, rotate: -14 }, {}, { kind: "lively" });
      else hop(node.children[was], { high: 9 });
    } else if (node.textContent !== text) {
      node.textContent = text;
      const unit = node.nextElementSibling;
      if (unit?.dataset.one) unit.textContent = text === "1" ? unit.dataset.one : unit.dataset.many;
      // A number that counts hops as it grows.
      if (node.dataset.hop && text && text !== "0") spring(node, { scale: 1.3, y: -3 }, {}, { kind: "lively" });
    }
  }, []);
  // Something for the drawn scene. A "style:<name>" goes straight onto the element (every frame, no React).
  const sceneRefs = useRef({});
  const tell = useCallback((name, value) => {
    if (name.startsWith("style:")) {
      const node = sceneRefs.current[name.slice(6)];
      if (node) node.style.transform = value;
    } else setSaid((old) => (old[name] === value ? old : { ...old, [name]: value }));
  }, []);

  const finish = useCallback(
    (outcome) => {
      if (phaseRef.current !== "playing") return;
      stopLoop();
      writeText(`${id}:round`, null);
      const saved = saveBest(id, outcome.score, boardRef.current);
      const isBest = saved.isNew && outcome.score > (boardRef.current === "best" ? mineRef.current : 0);
      setBest(saved.best);
      setResult({ ...outcome, isNewBest: isBest });
      setShown(true);
      setPhase("over");
      buzz(isBest ? "success" : "medium");
      Promise.resolve(onFinish?.(report(outcome))).catch(() => {});
    },
    [id, onFinish, report, setPhase, stopLoop],
  );
  const finishRef = useRef(finish);
  finishRef.current = finish;

  const size = useRef({ width: 0, height: 0, left: 0, top: 0 });
  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    const ctx = canvas.getContext("2d", { alpha: false });
    const engine = createEngine({
      canvas,
      ctx,
      calm: calmRef.current,
      hud: hudSet,
      end: (outcome) => finishRef.current(outcome),
      scene: tell,
    });
    engineRef.current = engine;
    // (A new engine knows neither the size nor day or night, also when the one before it was told.)
    field.current = {};
    if (import.meta.env.DEV) window.__dex = { engine, phase: () => phaseRef.current };

    const measure = () => {
      const rect = stage.getBoundingClientRect(), whole = canvas.getBoundingClientRect();
      // Sizes without the sheet's own opening (it may still be growing out of its card).
      const grown = whole.width / Math.max(1, canvas.offsetWidth) || 1;
      const width = Math.max(1, stage.offsetWidth);
      const height = Math.max(1, stage.offsetHeight);
      const top = Math.max(0, Math.round((rect.top - whole.top) / grown));
      const bottom = Math.max(0, canvas.offsetHeight - top - height);
      const dark = document.documentElement.dataset.scheme === "dark";
      const was = field.current;
      if (was.width === width && was.height === height && was.top === top && was.bottom === bottom && was.dark === dark) return;
      field.current = { width, height, top, bottom, dark };
      size.current = { width, height, left: rect.left, top: rect.top };
      const scale = pixelRatio();
      canvas.width = Math.round(canvas.offsetWidth * scale);
      canvas.height = Math.round(canvas.offsetHeight * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, top * scale);
      engine.resize(width, height, { top, bottom, dark });
      engine.render();
    };
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    observer.observe(canvas);
    measure();
    const scheme = new MutationObserver(measure);
    scheme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-scheme"] });

    let alive = true;
    Promise.resolve(engine.ready).then(() => {
      if (!alive) return;
      if (putBackRound(engine)) {
        engine.render();
        setPhase("paused");
        return;
      }
      engine.reset({ calm: calmRef.current, ...settingsRef.current, preview: true });
      engine.render();
      setPhase("ready");
      if (engine.idle && !prefersLessMotion()) startLoop();
    });
    return () => {
      alive = false;
      keepRound();
      observer.disconnect();
      scheme.disconnect();
      stopLoop();
      engine.destroy?.();
      engineRef.current = null;
    };
  }, [createEngine, hudSet, tell, setPhase, startLoop, stopLoop, keepRound, putBackRound]);

  // ---------- phases ----------
  const mineNow = useRef(mine);
  mineNow.current = mine;
  // One scene makes way for the next: what was there lies over the new one for a moment and goes, so nothing is cut.
  const giveWay = useCallback(() => {
    const canvas = canvasRef.current;
    if (stillness() || !canvas?.width) return;
    const old = document.createElement("canvas");
    [old.width, old.height, old.className] = [canvas.width, canvas.height, "dex__canvas"];
    old.getContext("2d").drawImage(canvas, 0, 0);
    canvas.after(old);
    old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 280, easing: "ease-in-out", fill: "both" }).finished.finally(() => old.remove());
  }, []);
  const play = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (phaseRef.current !== "ready") giveWay();
    unlockAudio();
    beforeStart?.();
    const rect = stageRef.current.getBoundingClientRect();
    size.current.left = rect.left;
    size.current.top = rect.top;
    setShown(false);
    setSaid({});
    mineRef.current = mineNow.current;
    stopLoop();
    engine.reset({ calm: calmRef.current, ...settingsRef.current });
    engine.render();
    setPhase("playing");
    startLoop();
  }, [beforeStart, setPhase, startLoop, stopLoop, giveWay]);

  const pause = useCallback(() => {
    if (phaseRef.current !== "playing") return;
    stopLoop();
    engineRef.current?.pause?.();
    suspendAudio();
    setPhase("paused");
    keepRound();
  }, [setPhase, stopLoop, keepRound]);

  const resume = useCallback(() => {
    if (phaseRef.current !== "paused") return;
    beforeStart?.();
    unlockAudio();
    resumeAudio();
    mineRef.current = mineNow.current;
    engineRef.current?.resume?.(settingsRef.current);
    setPhase("playing");
    startLoop();
  }, [beforeStart, setPhase, startLoop]);

  /** Back to the choosing, before a round (the rhythm game's songs). */
  const toMenu = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    writeText(`${id}:round`, null);
    giveWay();
    setShown(false);
    engine.reset({ calm: calmRef.current, ...settingsRef.current, preview: true });
    engine.render();
    setPhase("ready");
    if (engine.idle && !prefersLessMotion()) startLoop();
  }, [id, setPhase, startLoop, giveWay]);

  // Pause whenever partner A leaves: another app, the lock button, a call, the app switcher.
  useEffect(() => {
    const away = () => {
      if (document.hidden) pause();
    };
    const gone = () => pause();
    document.addEventListener("visibilitychange", away);
    window.addEventListener("pagehide", gone);
    window.addEventListener("blur", gone);
    return () => {
      document.removeEventListener("visibilitychange", away);
      window.removeEventListener("pagehide", gone);
      window.removeEventListener("blur", gone);
    };
  }, [pause]);

  // ---------- input ----------
  const startRef = useRef(null);
  startRef.current = menu || !canStart ? null : play;
  useEffect(() => {
    const stage = stageRef.current;
    const at = (event) => [event.clientX - size.current.left, event.clientY - size.current.top];
    const down = (event) => {
      if (event.target.closest("button, .solo-veil, .dex__menu")) return;
      // The first touch starts the round and is already the first move.
      if (phaseRef.current === "ready" && startRef.current) startRef.current();
      if (phaseRef.current !== "playing") return;
      event.preventDefault();
      stage.setPointerCapture?.(event.pointerId);
      // the sheet may have slid in since the last measure
      const rect = stage.getBoundingClientRect();
      size.current.left = rect.left;
      size.current.top = rect.top;
      const [x, y] = at(event);
      engineRef.current?.pointer("down", x, y, event.pointerId, event.timeStamp);
    };
    const move = (event) => {
      if (phaseRef.current !== "playing") return;
      const [x, y] = at(event);
      engineRef.current?.pointer("move", x, y, event.pointerId, event.timeStamp);
    };
    const up = (event) => {
      if (phaseRef.current !== "playing") return;
      const [x, y] = at(event);
      engineRef.current?.pointer("up", x, y, event.pointerId, event.timeStamp);
    };
    // No scrolling, rubber-banding, double-tap zoom or text magnifier while a finger is on the game.
    const still = (event) => {
      if (!event.target.closest(".solo-card, .dex__menu")) event.preventDefault();
    };
    const keys = (event) => {
      if (event.repeat) return;
      if (phaseRef.current === "ready" && event.type === "keydown" && startRef.current && /^(Space|Enter|Arrow|Digit|Numpad)/.test(event.code)) startRef.current();
      if (phaseRef.current !== "playing" || !engineRef.current?.key) return;
      if (engineRef.current.key(event.code, event.type === "keydown")) event.preventDefault();
    };
    stage.addEventListener("pointerdown", down);
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerup", up);
    stage.addEventListener("pointercancel", up);
    stage.addEventListener("touchmove", still, { passive: false });
    stage.addEventListener("gesturestart", still);
    window.addEventListener("keydown", keys);
    window.addEventListener("keyup", keys);
    return () => {
      stage.removeEventListener("pointerdown", down);
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerup", up);
      stage.removeEventListener("pointercancel", up);
      stage.removeEventListener("touchmove", still);
      stage.removeEventListener("gesturestart", still);
      window.removeEventListener("keydown", keys);
      window.removeEventListener("keyup", keys);
    };
  }, []);

  function choosePace(value) {
    const next = value === "calm";
    setCalm(next);
    rememberCalm(next);
    engineRef.current?.pace?.(next);
  }

  const ended = result ? over(result) : null;
  return (
    <Solo
      game={id}
      ground={ground}
      className="dex-frame"
      data-phase={phase}
      best={localBest ?? best}
      status={hud.map((item) =>
        item.kind === "hearts" ? (
          <b key={item.name} className="solo-hearts dex-hearts" ref={(node) => (hudRefs.current[item.name] = node)} data-kind="hearts" data-value={item.initial ?? "3"} aria-label="hearts left">
            {Array.from({ length: item.max ?? 3 }, (_, i) => (
              <svg key={i} viewBox="0 0 24 22" width="20" height="18" aria-hidden="true">
                <path d="M12 20S3 14.4 3 8.2A4.7 4.7 0 0 1 12 6a4.7 4.7 0 0 1 9 2.2C21 14.4 12 20 12 20Z" />
              </svg>
            ))}
          </b>
        ) : (
          <span key={item.name} className={`dex-number ${item.className ?? ""}`.trim()}>
            <b ref={(node) => (hudRefs.current[item.name] = node)} data-hop={item.hop || undefined}>
              {item.initial ?? ""}
            </b>
            {item.label && (
              <small data-one={item.one} data-many={item.label}>
                {item.label}
              </small>
            )}
          </span>
        ),
      )}
      rules={rules}
      onPause={pause}
      paused={phase === "paused"}
      onResume={canStart ? resume : undefined}
      onRestart={canStart ? play : undefined}
      pausedMore={more?.(toMenu)}
      extra={
        calmChoice && (
            <Choice
              label="how fast"
              value={calm ? "calm" : "quick"}
              onChange={choosePace}
              options={[
                ["quick", "quick"],
                ["calm", "calm", "slower, less wiggle"],
              ]}
            />
        )
      }
    >
      <div className="dex" data-phase={phase} ref={stageRef}>
        <canvas ref={canvasRef} className="dex__canvas" aria-hidden="true" />
        {Scene && phase !== "loading" && <Scene phase={phase} said={said} refs={sceneRefs} calm={calm} />}
        {phase === "ready" && menu && <div className="dex__menu">{typeof menu === "function" ? menu(play) : menu}</div>}
        {phase === "ready" && !menu && first && (
          <div className="dex__first" aria-live="polite">
            {first.text && (
              <p style={{ top: `${(first.at ?? 0.5) * 100}%` }}>
                <span>{first.text}</span>
              </p>
            )}
            {first.hand && <Hand move={first.hand.move} x={`${first.hand.x * 100}%`} y={`${first.hand.y * 100}%`} />}
          </div>
        )}
      </div>
      <EndCard
        open={phase === "over" && shown}
        game={id}
        count={ended?.count ?? null}
        title={ended?.title}
        unit={ended?.unit}
        line={ended?.line}
        best={Boolean(result?.isNewBest)}
        local={localBest ?? best}
        again={again}
        onAgain={play}
        more={more?.(toMenu)}
      >
        {ended?.children}
      </EndCard>
    </Solo>
  );
}
