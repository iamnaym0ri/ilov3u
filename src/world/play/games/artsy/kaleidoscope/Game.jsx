import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Go, Hand, Little, Quiet, Tool, Tools } from "../../_solo/Solo.jsx";
import { feel } from "../../_solo/feel.js";
import { hop, spring, stillness, stop, way } from "../../_solo/motion.js";
import { Swap } from "../../_solo/show.jsx";
import { Frame, Note, useNote } from "../_kit/Frame.jsx";
import { KeepCard } from "../_kit/Keep.jsx";
import { useCalm, useElementSize, usePageVisible, useSavedState } from "../_kit/hooks.js";
import { BRUSHES, PALETTES, PAPERS, SIZE, SIZES, SIZE_NAMES, SLICE_CHOICES, copyPoint, isBlank, nearestCheckpoint, strokeColour, symmetry, tidyPoints, turned, visibleStrokes } from "./logic.js";
import { paintDrawing, paintStroke } from "./render.js";
import { Coach, Evening, Guides, Ring, Shine, Stand } from "./Scope.jsx";
import { BrushIcon, Gem, MirrorIcon, PaletteIcon, SizeIcon, SliceIcon, SpinIcon, SweepIcon } from "./icons.jsx";
import "./kaleidoscope.css";

// The kaleidoscope: a thing of brass and wood on the window sill. One stroke in its glass is turned and mirrored into a flower;
// the ring round it turns with a finger, and then the picture folds through itself, as in a real one. The plate is kept on the
// phone while it's drawn, so leaving the game never loses it.

const START = { strokes: [], undone: [], palette: "dusk", paper: "night", n: 8, mirror: true, brush: "glow", size: 1, colour: 0, turns: false, hinted: false, ringed: false };
const CHECKPOINT_EVERY = 20;
const RULES = (
  <ul>
    <li>draw in the glass with one finger: every stroke <b>blooms</b> all around</li>
    <li>turn the <b>brass ring</b>, and the picture folds through itself</li>
    <li>colours, brushes and slices lie on the sill. keep the ones you like</li>
  </ul>
);
const TUNE = [0, 2, 4, 3, 5, 2, 6, 4, 3, 1, 2, 4]; // (what the ring plays, a note every twelfth of a turn)

export default function Kaleidoscope({ onFinish }) {
  // Written in the pauses (each stroke pushes it back), and at once when the app goes to the background.
  const [draft, setDraft] = useSavedState("kaleidoscope", START, 2000);
  const settings = { ...START, ...draft };
  const set = (change) => setDraft((old) => ({ ...START, ...old, ...change }));
  const palette = PALETTES.find((each) => each.id === settings.palette) ?? PALETTES[0];
  const paper = PAPERS.find((each) => each.id === settings.paper) ?? PAPERS[0];
  const brush = BRUSHES.find((each) => each.id === settings.brush) ?? BRUSHES[0];
  const calm = useCalm();
  const visible = usePageVisible();

  const stageRef = useRef(null), glassRef = useRef(null), inkRef = useRef(null), liveRef = useRef(null), goneRef = useRef(null);
  const withRef = useRef(null), backRef = useRef(null), ringRef = useRef(null), bloomRef = useRef(null), usRef = useRef(null);
  const stage = useElementSize(stageRef);
  const wide = Math.max(150, Math.floor(Math.min(stage.width - 14, (stage.height - 4) / 1.13, 440)));
  const side = Math.round(wide * 0.845);
  const dpr = Math.min(2, typeof window === "undefined" ? 1 : window.devicePixelRatio || 1);
  const strokes = useRef(settings.strokes);
  const undone = useRef(settings.undone);
  const checkpoints = useRef(new Map());
  const active = useRef(null);
  const frame = useRef(0);
  const [, rerender] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [keeping, setKeeping] = useState(false);
  const [drawer, setDrawer] = useState("sill"); // "sill" | "brush" | "slices" | "palette"
  const [leaving, setLeaving] = useState(false);
  const [note, say] = useNote();

  const blank = isBlank(strokes.current);
  const coach = (!settings.hinted && blank) || leaving;
  const askRing = !coach && !settings.ringed && !drawing && visibleStrokes(strokes.current).length >= 2;

  // ---------- drawing what's there ----------
  const redraw = useCallback((count = strokes.current.length) => {
    const canvas = inkRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const start = nearestCheckpoint(checkpoints.current, count);
    if (start) ctx.drawImage(checkpoints.current.get(start), 0, 0);
    for (let i = start; i < count; i++) paintStroke(ctx, strokes.current[i], canvas.width / SIZE);
  }, []);
  const remember = () => {
    const count = strokes.current.length;
    if (!count || count % CHECKPOINT_EVERY) return;
    const copy = document.createElement("canvas");
    copy.width = inkRef.current.width;
    copy.height = inkRef.current.height;
    copy.getContext("2d").drawImage(inkRef.current, 0, 0);
    checkpoints.current.set(count, copy);
    if (checkpoints.current.size > 6) checkpoints.current.delete(Math.min(...checkpoints.current.keys()));
  };
  const save = () => set({ strokes: strokes.current, undone: undone.current });

  // ---------- the ring: what lies in the glass goes with it, the mirrored copies go against it ----------
  // Two more canvases hold the two kinds of copies; they're painted while nobody waits, and only shown while it turns.
  const layers = useRef({ of: null, timer: 0 });
  const paintLayers = useCallback(() => {
    clearTimeout(layers.current.timer);
    const now = strokes.current;
    if (layers.current.of === now) return;
    const before = layers.current.of;
    const more = before && now.length === before.length + 1 && now[now.length - 2] === before.at(-1) && now.at(-1).tool !== "clear";
    for (const [canvas, kind] of [[withRef.current, "on"], [backRef.current, "back"]]) {
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!more) ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const stroke of more ? [now.at(-1)] : visibleStrokes(now)) paintStroke(ctx, stroke, canvas.width / SIZE, true, kind);
    }
    layers.current.of = now;
  }, []);
  const paintLayersSoon = useCallback((ms = 160) => {
    clearTimeout(layers.current.timer);
    layers.current.timer = setTimeout(paintLayers, ms);
  }, [paintLayers]);

  const turn = useRef({ at: 0, ring: 0, v: 0, motor: 0, held: null, frame: 0, last: 0, notch: 0, on: false });
  const put = () => {
    const { at, ring } = turn.current;
    const [a, r] = [(at * 180) / Math.PI, (ring * 180) / Math.PI];
    if (ringRef.current) ringRef.current.style.rotate = `${r.toFixed(2)}deg`;
    if (withRef.current) withRef.current.style.rotate = `${a.toFixed(2)}deg`;
    if (backRef.current) backRef.current.style.rotate = `${(-a).toFixed(2)}deg`;
    const notch = Math.floor(ring / (Math.PI / 15));
    if (notch !== turn.current.notch) {
      turn.current.notch = notch;
      if (((notch % 5) + 5) % 5 === 0) feel("step", TUNE[(((notch / 5) % 12) + 12) % 12]);
      else if (!turn.current.motor) feel("slide", 0, { quiet: true });
    }
  };
  /** It stands still again: the turned picture becomes the picture. */
  const rest = useCallback(() => {
    const one = turn.current;
    cancelAnimationFrame(one.frame);
    one.frame = one.v = one.last = 0;
    if (!one.on) return;
    one.on = false;
    if (one.at && !isBlank(strokes.current)) {
      strokes.current = turned(strokes.current, one.at);
      undone.current = turned(undone.current, one.at);
      checkpoints.current.clear();
      redraw();
      save();
      paintLayersSoon();
    }
    one.at = 0;
    delete glassRef.current?.dataset.turning;
  }, [redraw]); // eslint-disable-line react-hooks/exhaustive-deps
  const tick = (time) => {
    const one = turn.current;
    const dt = Math.min(0.04, one.last ? (time - one.last) / 1000 : 0.016);
    one.last = time;
    if (one.held === null) {
      one.v += (one.motor - one.v) * Math.min(1, dt * (one.motor ? 2.2 : 1.7));
      one.at += one.v * dt;
      one.ring += one.v * dt;
      put();
      if (!one.motor && Math.abs(one.v) < 0.05) return rest();
    }
    one.frame = requestAnimationFrame(tick);
  };
  const begin = () => {
    const one = turn.current;
    if (!one.on) {
      paintLayers();
      one.on = true;
      one.at = 0;
      put();
      if (glassRef.current) glassRef.current.dataset.turning = "";
    }
    if (!one.frame) {
      one.last = 0;
      one.frame = requestAnimationFrame(tick);
    }
  };
  useEffect(() => {
    turn.current.motor = spinning && visible ? 0.3 : 0;
    if (spinning) begin();
  }, [spinning, visible]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (calm) setSpinning(false);
  }, [calm]);
  useEffect(() => () => {
    cancelAnimationFrame(turn.current.frame);
    cancelAnimationFrame(frame.current);
    clearTimeout(layers.current.timer);
  }, []);

  const angleOf = (event) => {
    const box = glassRef.current.getBoundingClientRect();
    return Math.atan2(event.clientY - box.top - box.height / 2, event.clientX - box.left - box.width / 2);
  };
  const ringHand = {
    onPointerDown(event) {
      if (!event.isPrimary || (event.button ?? 0) > 0) return;
      event.preventDefault();
      event.currentTarget.setPointerCapture?.(event.pointerId);
      const one = turn.current;
      setSpinning(false);
      one.motor = one.v = 0;
      one.held = { id: event.pointerId, angle: angleOf(event), time: event.timeStamp };
      feel("lift");
      begin();
    },
    onPointerMove(event) {
      const { held } = turn.current;
      if (!held || held.id !== event.pointerId) return;
      const one = turn.current;
      const angle = angleOf(event);
      let by = angle - held.angle;
      by -= Math.round(by / (2 * Math.PI)) * 2 * Math.PI;
      const dt = Math.max(4, event.timeStamp - held.time) / 1000;
      one.v += (Math.max(-9, Math.min(9, by / dt)) - one.v) * 0.35;
      one.at += by;
      one.ring += by;
      one.held = { ...held, angle, time: event.timeStamp };
      put();
    },
    onPointerUp: (event) => letGo(event),
    onPointerCancel: (event) => letGo(event),
  };
  function letGo(event) {
    const one = turn.current;
    if (!one.held || one.held.id !== event.pointerId) return;
    if (event.timeStamp - one.held.time > 80 || stillness()) one.v = 0;
    one.held = null;
    if (!settings.ringed) set({ ringed: true });
    if (Math.abs(one.v) < 0.05) rest();
  }

  useLayoutEffect(() => {
    if (!stage.width) return;
    for (const ref of [inkRef, liveRef, goneRef, withRef, backRef]) ref.current.width = ref.current.height = Math.round(side * dpr);
    checkpoints.current.clear();
    layers.current.of = null;
    redraw();
    paintLayersSoon(300);
  }, [side, dpr, stage.width, redraw, paintLayersSoon]);
  // The first moment: it's put down on the sill, and its ring still turns a little.
  useLayoutEffect(() => {
    if (!stage.width || stillness()) return;
    turn.current.ring = -0.9;
    spring(ringRef.current, { rotate: -100 }, { rotate: 0 }, { kind: [38, 9] });
    turn.current.ring = 0;
  }, [Boolean(stage.width)]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- the finger in the glass ----------
  const pointer = useRef(null);
  const toDrawing = (event) => {
    const rect = liveRef.current.getBoundingClientRect();
    return [((event.clientX - rect.left) / rect.width) * SIZE, ((event.clientY - rect.top) / rect.height) * SIZE, event.pointerType === "pen" ? Math.max(0.1, event.pressure) : 0.5];
  };
  const paintLive = () => {
    if (frame.current) return; // (one paint a frame, however many moves arrive)
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      const canvas = liveRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (active.current) paintStroke(ctx, active.current, canvas.width / SIZE, false);
    });
  };
  function down(event) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    if (drawer !== "sill") setDrawer("sill");
    if (spinning) setSpinning(false);
    turn.current.motor = 0;
    rest();
    if (pointer.current !== null) {
      // A second finger: that's not drawing. The first stroke is let go.
      active.current = null;
      pointer.current = -1;
      setDrawing(false);
      paintLive();
      return;
    }
    if (!settings.hinted) {
      set({ hinted: true });
      setLeaving(true);
      setTimeout(() => setLeaving(false), 300);
    }
    event.currentTarget.setPointerCapture?.(event.pointerId);
    pointer.current = event.pointerId;
    active.current = { tool: settings.brush, color: strokeColour(settings, palette, strokes.current), size: SIZES[settings.size] ?? SIZES[1], n: settings.n, mirror: settings.mirror, points: [toDrawing(event)] };
    setDrawing(true);
    paintLive();
  }
  function move(event) {
    if (!active.current || event.pointerId !== pointer.current) return;
    const events = event.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const each of events.length ? events : [event.nativeEvent]) active.current.points.push(toDrawing(each));
    paintLive();
  }
  function up(event) {
    if (pointer.current === -1) {
      if (event.isPrimary || event.type === "pointercancel") pointer.current = null;
      return;
    }
    if (event.pointerId !== pointer.current) return;
    pointer.current = null;
    const stroke = active.current;
    active.current = null;
    setDrawing(false);
    paintLive();
    if (!stroke || event.type === "pointercancel") return;
    stroke.points = tidyPoints(stroke.points);
    for (const at of [...checkpoints.current.keys()]) if (at > strokes.current.length) checkpoints.current.delete(at);
    strokes.current = [...strokes.current, stroke];
    undone.current = [];
    paintStroke(inkRef.current.getContext("2d"), stroke, inkRef.current.width / SIZE);
    remember();
    save();
    paintLayersSoon();
    if (stroke.tool !== "eraser") bloom(stroke);
  }
  /** Where every copy of the stroke ends, a spark opens and is gone. */
  function bloom(stroke) {
    feel("step", visibleStrokes(strokes.current).length % 8, { quiet: false });
    if (stillness() || !bloomRef.current) return;
    const copies = symmetry(stroke.n, stroke.mirror);
    const every = Math.ceil(copies.length / 12);
    copies.filter((_, i) => i % every === 0).forEach((copy, i) => {
      const [x, y] = copyPoint(stroke.points.at(-1), copy);
      if (Math.hypot(x - 500, y - 500) > 480) return;
      const bit = document.createElement("i");
      bit.style.left = `${x / 10}%`;
      bit.style.top = `${y / 10}%`;
      bit.style.setProperty("--bloom", stroke.color);
      bloomRef.current.append(bit);
      const frames = [...way("lively").slice(0, 16).map((t) => ({ scale: String(t), rotate: `${(t * 50).toFixed(1)}deg`, opacity: 1 })), { scale: "0", rotate: "110deg", opacity: 0.4 }];
      bit.animate(frames, { duration: 430, delay: i * 9, fill: "both" }).finished.finally(() => bit.remove());
    });
  }

  /** What was there goes softly while the plate is already the new one. */
  function fade(kind) {
    const ghost = goneRef.current;
    const ctx = ghost.getContext("2d");
    ctx.clearRect(0, 0, ghost.width, ghost.height);
    if (stillness()) return;
    ctx.drawImage(inkRef.current, 0, 0);
    const [to, ms] = kind === "sweep" ? [{ scale: "0.5", rotate: "80deg", opacity: 0 }, 380] : [{ opacity: 0 }, 190];
    stop(ghost);
    ghost.getAnimations().forEach((one) => one.cancel());
    ghost.animate([{ scale: "1", rotate: "0deg", opacity: 1 }, to], { duration: ms, easing: "cubic-bezier(.4, 0, .8, .6)" }).finished.then(() => ctx.clearRect(0, 0, ghost.width, ghost.height), () => {});
  }
  function undo() {
    rest();
    if (!strokes.current.length) return;
    fade();
    undone.current = [...undone.current, strokes.current.at(-1)];
    strokes.current = strokes.current.slice(0, -1);
    redraw();
    save();
    paintLayersSoon();
    feel("slide");
  }
  function redo() {
    rest();
    if (!undone.current.length) return;
    const stroke = undone.current.at(-1);
    undone.current = undone.current.slice(0, -1);
    if (stroke.tool === "clear") fade("sweep");
    strokes.current = [...strokes.current, stroke];
    if (stroke.tool === "clear") redraw();
    else paintStroke(inkRef.current.getContext("2d"), stroke, inkRef.current.width / SIZE);
    remember();
    save();
    paintLayersSoon();
    feel("slide");
  }
  /** A fresh plate. It's one more step in the history, so undo brings the drawing back. */
  function fresh({ line = "a fresh plate. undo brings it back" } = {}) {
    setSpinning(false);
    turn.current.motor = 0;
    rest();
    if (isBlank(strokes.current)) return;
    fade("sweep");
    strokes.current = [...strokes.current, { tool: "clear" }];
    undone.current = [];
    redraw();
    save();
    paintLayersSoon();
    rerender((n) => n + 1);
    // The ring gives it a push.
    if (!stillness()) spring(ringRef.current, null, { rotate: (turn.current.ring * 180) / Math.PI + 48 }, { kind: [60, 11] }).then((over) => {
      if (over && !turn.current.on) (turn.current.ring += (48 * Math.PI) / 180), put();
    });
    feel("gone");
    say(line);
  }
  const glad = () => usRef.current?.querySelectorAll(".cr").forEach((node, i) => hop(node, { high: 14, delay: i * 90 }));

  const choose = (change) => {
    set(change);
    setDrawer("sill");
    feel("set");
  };
  const open = (name) => {
    setDrawer(name);
    feel("tap");
  };
  const inked = settings.brush === "eraser" ? "ink" : settings.brush;
  const papers = useMemo(() => PAPERS.map((each) => <i key={each.id} style={{ background: each.fill }} />), []);
  const at = PAPERS.indexOf(paper);

  return (
    <Frame game="kaleidoscope" className="kal" ground="lilac" rules={RULES} data-paper={paper.id}>
      <Evening />
      <div className="solo-col">
        <Tools
          className="kal-tools"
          left={
            <>
              <Tool icon="undo" label="undo" disabled={!strokes.current.length} onClick={undo} />
              <Tool icon={<span className="kal-flip"><UndoFlip /></span>} label="redo" disabled={!undone.current.length} onClick={redo} />
              <Tool icon={<SweepIcon />} label="clear the plate" disabled={blank} onClick={() => fresh()} />
            </>
          }
        >
          {!calm && (
            <Tool icon={<SpinIcon />} aria-pressed={spinning} disabled={blank} onClick={() => { setSpinning((on) => !on); feel("tap"); if (!settings.ringed) set({ ringed: true }); }}>
              {spinning ? "stop" : "spin"}
            </Tool>
          )}
          <Tool main icon={<Heart />} disabled={blank} onClick={() => { setSpinning(false); turn.current.motor = 0; rest(); setDrawer("sill"); setKeeping(true); feel("tap"); }}>
            save
          </Tool>
        </Tools>

        <div className="kal-stage" ref={stageRef}>
          <Note note={note} />
          <div className="kal-scope" style={{ width: wide, height: Math.round(wide * 1.15) }}>
            <div className="kal-us" ref={usRef} aria-hidden="true">
              <Little who="them" size={wide * 0.145} mood={drawing ? "awake" : blank ? "awake" : "happy"} sit />
              <Little who="me" size={wide * 0.145} mood={drawing ? "awake" : blank ? "awake" : "happy"} sit flip />
            </div>
            <div className="kal-round">
              <div className="kal-ring" {...ringHand}>
                <span ref={ringRef} className="kal-ring__turns">
                  <Ring />
                </span>
              </div>
              <div className="kal-glass" ref={glassRef} data-blank={blank || undefined}>
                <span className="kal-papers" aria-hidden="true">
                  {papers.map((each, i) => (
                    <span key={i} data-on={i === at || undefined}>{each}</span>
                  ))}
                </span>
                <canvas ref={inkRef} className="kal-canvas kal-ink" aria-hidden="true" />
                <canvas ref={withRef} className="kal-canvas kal-turns" aria-hidden="true" />
                <canvas ref={backRef} className="kal-canvas kal-turns" aria-hidden="true" />
                <canvas ref={goneRef} className="kal-canvas kal-gone" aria-hidden="true" />
                <Guides key={`${settings.n}${settings.mirror}`} n={settings.n} mirror={settings.mirror} colour={paper.guide} />
                <canvas
                  ref={liveRef}
                  className="kal-canvas kal-canvas--live"
                  role="img"
                  aria-label={`kaleidoscope plate, ${settings.n} ${settings.mirror ? "mirrored " : ""}slices. draw with one finger.`}
                  onPointerDown={down}
                  onPointerMove={move}
                  onPointerUp={up}
                  onPointerCancel={up}
                  onLostPointerCapture={(event) => event.pointerId === pointer.current && up(event)}
                  onContextMenu={(event) => event.preventDefault()}
                />
                <span className="kal-bloom" ref={bloomRef} aria-hidden="true" />
                {coach && <Coach n={settings.n} mirror={settings.mirror} calm={calm} leaving={leaving} night={paper.id === "night"} />}
                {blank && <p className="kal-hello" data-first={coach || undefined} data-leaving={leaving || drawing || undefined}>{coach ? "one stroke, and it blooms" : "draw here"}</p>}
              </div>
              <Shine />
              {askRing && <Hand move="up" x="95%" y="54%" />}
            </div>
            <Stand />
          </div>
        </div>

        <div className="solo-table kal-sill">
          {askRing && <p className="kal-hint" role="status">now turn the brass ring</p>}
          <Swap at={drawer} way={drawer === "sill" ? "back" : "on"} className="kal-drawers">
            {drawer === "brush" ? (
              <div className="kal-options" data-of="brush" role="radiogroup" aria-label="brush">
                {BRUSHES.map((each) => (
                  <button key={each.id} type="button" role="radio" aria-checked={settings.brush === each.id} className="solo-key kal-option" onClick={() => choose({ brush: each.id })}>
                    <BrushIcon id={each.id} />
                    <b>{each.name}</b>
                    <small>{each.line}</small>
                  </button>
                ))}
              </div>
            ) : drawer === "slices" ? (
              <div className="kal-options" data-of="slices" role="radiogroup" aria-label="slices">
                {SLICE_CHOICES.map((n) => (
                  <button key={n} type="button" role="radio" aria-checked={settings.n === n} aria-label={`${n} slices`} className="solo-key kal-option" onClick={() => choose({ n })}>
                    <SliceIcon n={n} />
                    <b>{n}</b>
                  </button>
                ))}
              </div>
            ) : drawer === "palette" ? (
              <div className="kal-options" data-of="palette" role="radiogroup" aria-label="palette">
                {PALETTES.map((each) => (
                  <button key={each.id} type="button" role="radio" aria-checked={palette.id === each.id} className="solo-key kal-option" onClick={() => choose({ palette: each.id })}>
                    <span className="kal-six" aria-hidden="true">
                      {each.colors.map((colour) => <i key={colour} style={{ background: colour }} />)}
                    </span>
                    <b>{each.name}</b>
                  </button>
                ))}
              </div>
            ) : (
              <div className="kal-row">
                <div className="kal-gems" role="radiogroup" aria-label={`colours, ${palette.name}`}>
                  <button type="button" className="kal-gem kal-gem--box solo-touch" aria-label={`change colours (now ${palette.name})`} aria-expanded={false} onClick={() => open("palette")}>
                    <PaletteIcon colours={palette.colors} />
                  </button>
                  {palette.colors.map((colour, i) => (
                    <button key={`${palette.id}${i}`} type="button" role="radio" className="kal-gem solo-touch" aria-checked={!settings.turns && settings.colour === i && settings.brush !== "eraser"} aria-label={`colour ${i + 1}`} onClick={() => { set({ colour: i, turns: false, brush: inked }); feel("set", i); }}>
                      <Gem colour={colour} cut={i} />
                    </button>
                  ))}
                  <button type="button" role="radio" className="kal-gem solo-touch" aria-checked={settings.turns && settings.brush !== "eraser"} aria-label="rainbow: each stroke takes the next colour" onClick={() => { set({ turns: true, brush: inked }); feel("set"); }}>
                    <Gem all={palette.colors} />
                  </button>
                </div>
                <div className="kal-keys" role="toolbar" aria-label="tools">
                  <Key label={brush.name} hint="brush" expanded={false} onClick={() => open("brush")}><BrushIcon id={brush.id} /></Key>
                  <Key label={SIZE_NAMES[settings.size] ?? "medium"} hint="brush size" onClick={() => { set({ size: (settings.size + 1) % SIZES.length }); feel("tap"); }}><SizeIcon size={settings.size} /></Key>
                  <Key label={`${settings.n} slices`} hint="slices" expanded={false} onClick={() => open("slices")}><SliceIcon n={settings.n} /></Key>
                  <Key label={settings.mirror ? "mirror" : "no mirror"} hint="mirror each slice" pressed={settings.mirror} onClick={() => { set({ mirror: !settings.mirror }); feel("tap"); }}><MirrorIcon on={settings.mirror} /></Key>
                  <Key label={paper.name} hint="paper" onClick={() => { set({ paper: PAPERS[(at + 1) % PAPERS.length].id }); feel("tap"); }}><span className="kal-paper">{papers.map((each, i) => <span key={i} data-on={i === at || undefined}>{each}</span>)}</span></Key>
                </div>
              </div>
            )}
          </Swap>
        </div>
      </div>

      <KeepCard
        open={keeping}
        onClose={() => setKeeping(false)}
        title="a kaleidoscope to keep"
        shape="square"
        make={() => paintDrawing(visibleStrokes(strokes.current), paper)}
        picture={{ file: "kaleidoscope", title: "a little kaleidoscope", alt: "a kaleidoscope drawing" }}
        onSent={() => { onFinish?.({}); glad(); }}
        onKept={() => { onFinish?.({}); glad(); }}
        more={<Quiet icon="again" onClick={() => { setKeeping(false); setTimeout(() => fresh({ line: "a fresh plate. undo brings the last one back" }), 190); }}>a fresh plate</Quiet>}
      />
    </Frame>
  );
}

const Key = ({ label, hint, expanded, pressed, onClick, children }) => (
  <button type="button" className="solo-key kal-key" aria-label={`${hint}: ${label}`} aria-expanded={expanded} aria-pressed={pressed} onClick={onClick}>
    <span className="kal-key__icon" aria-hidden="true">{children}</span>
    <span className="kal-key__name" aria-hidden="true"><i key={label}>{label}</i></span>
  </button>
);
const Heart = () => (
  <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true">
    <path d="M12 20.500S3 14.700 3 8.600A4.900 4.900 0 0 1 12 6.200a4.900 4.900 0 0 1 9 2.400c0 6.100-9 11.900-9 11.900Z" fill="currentColor" />
  </svg>
);
const UndoFlip = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M8.500 7.500 4.600 11.400l3.900 3.900M5 11.400h8.400a4.800 4.800 0 0 1 0 9.600H10.600" transform="translate(23.600 -2.200) scale(-1 1)" />
  </svg>
);
