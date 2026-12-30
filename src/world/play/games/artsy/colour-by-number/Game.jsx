import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useGesture } from "@use-gesture/react";
import { Hand, Quiet, Tool, Tools } from "../../_solo/Solo.jsx";
import { feel } from "../../_solo/feel.js";
import { burst, hop, nope, spring, squash, stillness } from "../../_solo/motion.js";
import { Roll, useShow } from "../../_solo/show.jsx";
import { Frame } from "../_kit/Frame.jsx";
import { useCalm, useElementSize, useSavedState } from "../_kit/hooks.js";
import { KeepCard } from "../_kit/Keep.jsx";
import { pictureById } from "./pictures.js";
import PictureArt, { INK, deepOf, regionSpots } from "./PictureArt.jsx";
import { CARD, Details, FRAMED, Finished, SHEET, paintPicture, useFinished } from "./Painting.jsx";
import { MAX_ZOOM, canFill, decodeIds, hintRegion, labelSpots, nextColour, progress, toPicture, viewBox, zoomAround } from "./logic.js";
import Brush from "./Brush.jsx";
import Wall, { Bars, frameOf } from "./Wall.jsx";
import "./colour-by-number.css";

// Colour by number, in a small studio: a sketch comes out of the plan chest onto the board, colour runs into its fields from under the
// finger and dries into folds, grain and glaze (finished.js); with the last field light and shade come over all of it, and the painting
// gets its frame and its nail on the wall.
const EMPTY = { current: null, fills: {}, finished: {} };
const RULES = (
  <ul>
    <li>dip the brush into a paint, then tap the fields with <b>its number</b></li>
    <li>two fingers bring the picture nearer, one finger moves it</li>
    <li><b>find</b> shows a field you’ve missed</li>
  </ul>
);

export default function ColourByNumber({ onFinish: onFinished }) {
  const [saved, setSaved] = useSavedState("colour-by-number", EMPTY);
  const [open, setOpen] = useState(null); // { id, from }: the one on the board, and where it was taken from
  const [came, setCame] = useState(null); // what comes back to the wall: { id, rect, hung }
  const [card, setCard] = useState(null); // { picture, fresh }
  const picture = open ? pictureById(open.id) : null;

  function paint(id, regions) {
    setSaved((old) => ({ ...old, current: id, fills: { ...old.fills, [id]: [...new Set([...(old.fills?.[id] ?? []), ...regions])] } }));
  }
  function finish(id) {
    const at = new Date().toISOString();
    setSaved((old) => ({ ...old, current: null, finished: { ...old.finished, [id]: [...(old.finished?.[id] ?? []), at] } }));
    // The server counts the different pictures finished (every one of them earns a sticker).
    onFinished?.({ picture: id });
  }
  function again(id) {
    setSaved((old) => ({ ...old, current: id, fills: { ...old.fills, [id]: [] } }));
    setCard(null);
    setOpen({ id, from: null, n: Date.now() });
    feel("lift");
  }
  function back(rect, hung = false) {
    setCame({ id: open.id, rect, hung });
    setOpen(null);
  }
  const board = useRef(null);
  const times = card ? saved.finished?.[card.picture.id]?.length ?? 0 : 0;
  return (
    <Frame game="colour-by-number" className="cbn" ground="butter" rules={RULES}>
      {picture ? (
        <Easel key={`${picture.id}${open.n ?? ""}`} picture={picture} from={open.from} filled={saved.fills?.[picture.id] ?? []} boardRef={board} onPaint={(regions) => paint(picture.id, regions)} onFinish={() => finish(picture.id)} onDone={() => setCard({ picture, fresh: true })} onClose={back} />
      ) : (
        <Wall saved={saved} came={came} onOpen={(id, from) => { setCame(null); setOpen({ id, from }); }} onView={(each) => setCard({ picture: each })} />
      )}
      <KeepCard
        open={Boolean(card)}
        onClose={() => {
          setCard(null);
          if (card?.fresh) back(board.current?.(), true);
        }}
        title={card?.fresh ? (times > 1 ? "painted once more" : "all painted") : "from your wall"}
        name={card?.picture.name}
        line={card ? `${finishedOn(saved.finished?.[card.picture.id]?.at(-1))}${times > 1 ? `, ${times} times now` : ""}` : null}
        make={() => paintPicture(card.picture)}
        picture={{ file: `colour-by-number-${card?.picture.id}`, title: `colour by number: ${card?.picture.name}`, alt: `a coloured-in picture: ${card?.picture.name}` }}
        drawn={card && <Finished picture={card.picture} width={CARD} uid={`done-${card.picture.id}`} />}
        more={
          <>
            {card?.fresh && <Quiet onClick={() => { setCard(null); back(board.current?.(), true); }}>hang it on the wall</Quiet>}
            <Quiet icon="again" onClick={() => again(card.picture.id)}>colour it again</Quiet>
          </>
        }
      />
    </Frame>
  );
}
const finishedOn = (iso) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "finished" : `finished ${date.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`;
};

// ---------------------------------------------------------------- painting
function Easel({ picture, from, filled, boardRef, onPaint, onFinish, onDone, onClose }) {
  const calm = useCalm();
  const show = useShow();
  const stageRef = useRef(null), paperRef = useRef(null), svgRef = useRef(null), boxRef = useRef(null), rootRef = useRef(null), brushRef = useRef(null), dipRef = useRef(null), clipRef = useRef(null), frameRef = useRef(null), shineRef = useRef(null), details = useRef(null);
  const stage = useElementSize(stageRef);
  const done = useMemo(() => new Set(filled), [filled]);
  const state = progress(picture, done);
  const [selected, setSelected] = useState(() => Math.max(0, nextColour(picture, done)));
  const holding = useRef(selected); // (the paint on the brush now, also for what comes a moment later)
  holding.current = selected;
  const [spots, setSpots] = useState(null);
  const [blooms, setBlooms] = useState({});
  const [pulse, setPulse] = useState(-1);
  const [zoom, setZoom] = useState(1);
  const [framing, setFraming] = useState(false);
  const [lit, setLit] = useState(false); // (all of it is painted: light and shade have come over it)
  const view = useRef({ z: 1, cx: picture.width / 2, cy: picture.height / 2 });
  const tween = useRef(0);
  const lastTap = useRef(null);
  const framed = useRef(false);
  const run = useRef(0); // (fields painted one after the other: the note climbs)
  const wasComplete = useRef(state.complete);
  const doneNow = useRef(done); // (two quick taps between two drawings)
  doneNow.current = new Set([...done, ...doneNow.current]);
  const fit = stage.width ? Math.min(stage.width / picture.width, stage.height / picture.height) : 0;
  // (made ready while the last fields are being painted)
  const nearly = fit && state.done > state.total * 0.6 ? picture : null;
  const finished = useFinished(nearly, picture.width * fit);
  useFinished(nearly, CARD);
  useFinished(nearly, SHEET);

  // Where each number sits (once per picture). A shape too small to ever tap counts as painted.
  useEffect(() => {
    let live = true;
    regionSpots(picture, labelSpots, decodeIds).then((found) => {
      if (!live) return;
      setSpots(found);
      const hidden = found.map((spot, i) => (spot.area < 6 ? i : -1)).filter((i) => i >= 0 && !done.has(i));
      if (hidden.length) onPaint(hidden);
    });
    return () => {
      live = false;
    };
  }, [picture]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Where the paper lies on the screen when all of it is seen. */
  const paperRect = () => {
    const rect = stageRef.current.getBoundingClientRect();
    const k = Math.min(rect.width / picture.width, rect.height / picture.height);
    const [width, height] = [picture.width * k, picture.height * k];
    return { left: rect.left + (rect.width - width) / 2, top: rect.top + (rect.height - height) / 2, width, height };
  };
  // (framed, it's a little smaller: the frame needs room too)
  boardRef.current = () => {
    if (!stageRef.current) return null;
    const { left, top, width, height } = paperRect(), k = framed.current ? FRAMED : 1;
    return { left: left + (width * (1 - k)) / 2, top: top + (height * (1 - k)) / 2, width: width * k, height: height * k };
  };
  // Laid onto the board, from the drawer it was taken out of; the clip takes hold of it.
  useLayoutEffect(() => {
    if (!fit) return;
    const to = paperRect();
    if (from) spring(paperRef.current, { x: from.left + from.width / 2 - to.left - to.width / 2, y: from.top + from.height / 2 - to.top - to.height / 2, scale: from.width / to.width, rotate: -2 }, {}, { kind: "soft" });
    else spring(paperRef.current, { y: 40, opacity: 0 }, {}, { kind: "set" });
    spring(clipRef.current, { y: -34, opacity: 0 }, {}, { kind: "set", delay: 210 });
  }, [Boolean(fit)]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- the view ----------
  const apply = useCallback(
    (next) => {
      if (!stage.width) return;
      const box = viewBox(next, stage, picture);
      view.current = { z: box.z, cx: box.cx, cy: box.cy };
      svgRef.current?.setAttribute("viewBox", `${box.x} ${box.y} ${box.w} ${box.h}`);
      details.current?.view(box, fit);
      return box;
    },
    [stage, picture, fit],
  );
  useLayoutEffect(() => {
    apply(view.current);
  }, [apply]);
  const settle = () => setZoom(view.current.z);
  const animateTo = (target) => {
    cancelAnimationFrame(tween.current);
    const start = { ...view.current };
    if (calm) {
      apply(target);
      settle();
      return;
    }
    const began = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - began) / 320);
      const e = 1 - (1 - t) ** 3;
      apply({ z: start.z + (target.z - start.z) * e, cx: start.cx + (target.cx - start.cx) * e, cy: start.cy + (target.cy - start.cy) * e });
      if (t < 1) tween.current = requestAnimationFrame(step);
      else settle();
    };
    tween.current = requestAnimationFrame(step);
  };
  useEffect(() => () => cancelAnimationFrame(tween.current), []);
  const whole = { z: 1, cx: picture.width / 2, cy: picture.height / 2 };
  const box = () => viewBox(view.current, stage, picture);
  const stagePoint = (clientX, clientY) => {
    const rect = stageRef.current.getBoundingClientRect();
    return [clientX - rect.left, clientY - rect.top];
  };

  // ---------- the brush ----------
  const pan = (c) => boxRef.current?.querySelector(`[data-c="${c}"]`);
  /** The brush goes over to its paint and dips. */
  const placed = useRef(null);
  const [side, setSide] = useState("right");
  useLayoutEffect(() => {
    const node = pan(selected), brush = brushRef.current;
    if (!node || !brush) return;
    const x = node.offsetLeft + node.offsetWidth / 2;
    const was = placed.current;
    brush.style.left = `${x}px`;
    placed.current = x;
    const tin = boxRef.current;
    setSide(x - tin.scrollLeft > tin.clientWidth * 0.52 ? "left" : "right");
    if (was === null || was === x) return;
    spring(brush, { x: was - x }, {}, { kind: "snap" });
    spring(dipRef.current, { y: -20, rotate: was < x ? 16 : -16 }, {}, { kind: "lively" });
    node.scrollIntoView({ block: "nearest", inline: "nearest", behavior: calm ? "instant" : "smooth" });
  }, [selected, fit]); // eslint-disable-line react-hooks/exhaustive-deps
  function dip(c) {
    if (state.complete) return;
    if (c === selected) return void spring(dipRef.current, { y: -14 }, {}, { kind: "lively" });
    holding.current = c;
    setSelected(c);
    run.current = 0;
    feel("tap");
  }

  // ---------- painting a shape ----------
  function tapAt(clientX, clientY) {
    if (state.complete) return;
    const target = document.elementFromPoint(clientX, clientY)?.closest?.("[data-i]");
    const i = target && stageRef.current.contains(target) ? Number(target.dataset.i) : -1;
    const [sx, sy] = stagePoint(clientX, clientY);
    const [px, py] = toPicture(box(), sx, sy);
    const now = performance.now();
    const previous = lastTap.current;
    lastTap.current = { at: now, sx, sy };
    if (i >= 0 && canFill(picture, doneNow.current, i, selected)) {
      lastTap.current = null;
      fill(i, px, py);
      return;
    }
    // A second quick tap that didn't paint anything zooms in (or back out).
    if (previous && now - previous.at < 340 && Math.hypot(previous.sx - sx, previous.sy - sy) < 30) {
      lastTap.current = null;
      if (view.current.z < 2.2) animateTo(zoomTarget(3, px, py, sx, sy));
      else animateTo(whole);
      return;
    }
    if (i >= 0 && !doneNow.current.has(i)) {
      // Another number: it shakes its head, and its paint says "here".
      const c = picture.regions[i].c;
      run.current = 0;
      nope(svgRef.current.querySelector(`[data-n="${i}"]`), { far: 5 });
      const node = pan(c);
      node?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: calm ? "instant" : "smooth" });
      hop(node, { high: 11, lean: 5 });
      feel("nope");
    }
  }
  const zoomTarget = (z, px, py, sx, sy) => {
    const box = zoomAround(z, px, py, sx, sy, stage, picture);
    return { z: box.z, cx: box.cx, cy: box.cy };
  };

  const last = useRef(null);
  function fill(i, px, py) {
    const spot = spots?.[i];
    if (!stillness()) {
      // As far as the farthest corner of its field, and it takes longer the bigger that is.
      let r = 260;
      try {
        const b = svgRef.current.querySelector(`[data-i="${i}"]`).getBBox();
        r = Math.max(...[[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]].map(([x, y]) => Math.hypot(x - px, y - py))) * 1.14 + 4;
      } catch {
        // (not drawn yet: big enough for any)
      }
      const ms = Math.round(Math.min(620, 230 + r * 1.3));
      setBlooms((old) => ({ ...old, [i]: { x: px, y: py, r, ms } }));
      setTimeout(() => setBlooms((old) => {
        const next = { ...old };
        delete next[i];
        return next;
      }), ms + 30);
      const node = stageRef.current, rect = node.getBoundingClientRect(), b = box();
      burst(node, (px - b.x) * b.scale, (py - b.y) * b.scale, { count: spot && spot.area < 500 ? 3 : 5, kinds: ["dot"], far: 30, size: 8 });
      node.querySelectorAll(":scope > i").forEach((one) => (one.style.color = picture.palette[selected].hex));
      last.current = { x: rect.left + sx(px, b), y: rect.top + (py - b.y) * b.scale };
    }
    feel("step", Math.min(7, run.current++));
    onPaint([i]);
    const after = new Set(doneNow.current).add(i);
    doneNow.current = after;
    const now = progress(picture, after);
    if (now.complete) return;
    if (now.colours[selected].done === now.colours[selected].total) {
      const next = nextColour(picture, after, selected);
      setTimeout(() => {
        feel("right", 1);
        const node = pan(selected);
        squash(node, { hard: 1.2 });
        if (node && rootRef.current) {
          const a = node.getBoundingClientRect(), r = rootRef.current.getBoundingClientRect();
          burst(rootRef.current, a.left + a.width / 2 - r.left, a.top - r.top + 10, { count: 5, kinds: ["heart"], far: 40, up: 0.7, size: 13 });
        }
        // (unless another paint has been taken meanwhile)
        if (holding.current !== selected) return;
        setSelected(next);
        run.current = 0;
      }, calm ? 0 : 340);
    }
  }
  const sx = (px, b) => (px - b.x) * b.scale;

  // Finishing: out to the whole of it, four sides of a frame come round it, light goes over the glass, and there's the card.
  useEffect(() => {
    if (!state.complete || wasComplete.current) return;
    wasComplete.current = true;
    onFinish();
    if (stillness()) {
      apply(whole);
      settle();
      framed.current = true;
      setLit(true);
      setFraming(true);
      paperRef.current.style.transform = `scale(${FRAMED})`;
      onDone();
      return;
    }
    show(async (rest) => {
      await rest(430);
      if (view.current.z > 1.02) {
        animateTo(whole);
        await rest(340);
      }
      setLit(true);
      feel("slide");
      await rest(760);
      spring(clipRef.current, null, { y: -40, opacity: 0 }, { kind: "set", hold: true });
      framed.current = true;
      setFraming(true);
      spring(paperRef.current, null, { scale: FRAMED }, { kind: "soft", hold: true });
      await rest(20);
      const bar = (side) => frameRef.current?.querySelector(`[data-bar="${side}"]`);
      [["left", { x: -190 }], ["right", { x: 190 }], ["top", { y: -210 }], ["bottom", { y: 210 }]].forEach(([side, at], i) => {
        spring(bar(side), { ...at, opacity: 0 }, {}, { kind: "snap", delay: i * 95 });
        setTimeout(() => feel("step", 1 + i), i * 95 + 130);
      });
      await rest(520);
      spring(paperRef.current, { scale: FRAMED * 0.975 }, { scale: FRAMED }, { kind: "lively", hold: true });
      shineRef.current?.animate([{ translate: "-130% 0", opacity: 0.75 }, { translate: "130% 0", opacity: 0.75 }], { duration: 620, easing: "cubic-bezier(0.4, 0, 0.5, 1)" });
      feel("win");
      const paper = paperRect(), r = rootRef.current.getBoundingClientRect();
      burst(rootRef.current, paper.left + paper.width / 2 - r.left, paper.top + paper.height * 0.42 - r.top, { count: 12, kinds: ["heart", "star", "petal"], far: 170, up: 0.4, size: 20 });
      await rest(680);
      onDone();
    });
  }, [state.complete]); // eslint-disable-line react-hooks/exhaustive-deps

  function hint() {
    if (!spots) return;
    let i = hintRegion(picture, done, selected, spots);
    if (i < 0) {
      // (nothing left of this paint: one of the next)
      const next = nextColour(picture, done, selected);
      if (next < 0) return;
      setSelected(next);
      i = hintRegion(picture, done, next, spots);
      if (i < 0) return;
    }
    const spot = spots[i];
    // Close enough that its number reads at about 22 px, never further out than it already is.
    const size = Math.min(19, Math.max(3.8, spot.r * 1.1));
    const z = Math.min(6, Math.max(1.6, 22 / (size * fit)));
    animateTo({ z, cx: spot.x, cy: spot.y });
    setPulse(-1);
    requestAnimationFrame(() => setPulse(i));
    feel("slide");
  }
  useEffect(() => {
    if (pulse < 0) return;
    const timer = setTimeout(() => setPulse(-1), 1700);
    return () => clearTimeout(timer);
  }, [pulse]);

  // ---------- touch: one finger paints or pans, two fingers zoom ----------
  useGesture(
    {
      onDrag: ({ tap, pinching, cancel, delta: [dx, dy], xy: [x, y], first, last: over, event }) => {
        if (pinching) return cancel();
        if (first) cancelAnimationFrame(tween.current);
        if (tap) {
          if (event?.pointerType === "mouse" && event.button !== 0) return;
          tapAt(x, y);
          return;
        }
        const b = box();
        apply({ z: view.current.z, cx: view.current.cx - dx / b.scale, cy: view.current.cy - dy / b.scale });
        if (over) settle();
      },
      onPinch: ({ origin: [ox, oy], offset: [z], first, last: over, memo }) => {
        if (first) cancelAnimationFrame(tween.current);
        const [x, y] = stagePoint(ox, oy);
        const anchor = memo ?? toPicture(box(), x, y);
        const next = zoomAround(z, anchor[0], anchor[1], x, y, stage, picture);
        apply({ z: next.z, cx: next.cx, cy: next.cy });
        if (over) settle();
        return anchor;
      },
      onWheel: ({ event, delta: [, dy], ctrlKey }) => {
        if (!ctrlKey && Math.abs(dy) < 1) return;
        event.preventDefault();
        const [x, y] = stagePoint(event.clientX, event.clientY);
        const [px, py] = toPicture(box(), x, y);
        const next = zoomAround(view.current.z * Math.exp(-dy / 300), px, py, x, y, stage, picture);
        apply({ z: next.z, cx: next.cx, cy: next.cy });
        settle();
      },
    },
    {
      target: stageRef,
      eventOptions: { passive: false },
      drag: { filterTaps: true, tapsThreshold: 8, pointer: { buttons: [1, 2, 4] } },
      pinch: { scaleBounds: { min: 1, max: MAX_ZOOM }, from: () => [view.current.z, 0], rubberband: false },
    },
  );

  const colourDone = (c) => state.colours[c].done === state.colours[c].total;
  const paint = picture.palette[selected];
  const near = zoom > 1.05;
  const frame = { width: (picture.width + 58) * fit, height: (picture.height + 58) * fit };
  return (
    <div className="solo-col cbn-easel" ref={rootRef}>
      <Tools
        className="cbn-tools"
        left={
          <>
            <Tool icon="grid" label="all pictures" onClick={() => { feel("slide"); onClose(paperRect(), state.complete); }} />
            <span className="cbn-name">
              <b>{picture.name}</b>
              <span className="cbn-meter" role="img" aria-label={`${state.done} of ${state.total} painted`}>
                <i style={{ transform: `scaleX(${state.total ? state.done / state.total : 0})` }} />
              </span>
            </span>
          </>
        }
      >
        {near && <Tool icon={<FitIcon />} label="see the whole picture" className="cbn-fit" onClick={() => { animateTo(whole); feel("slide"); }} />}
        <Tool icon="hint" disabled={state.complete || !spots} onClick={hint}>
          find
        </Tool>
      </Tools>
      <div className="cbn-board">
        <div className="cbn-stage" ref={stageRef} data-near={near || undefined}>
          <div className="cbn-paper" ref={paperRef}>
          <PictureArt
            svgRef={svgRef}
            className="cbn-art"
            picture={picture}
            filled={done}
            selected={state.complete ? -1 : selected}
            spots={spots}
            labelScale={(fit || 1) * zoom}
            blooms={blooms}
            pulse={pulse}
            shadow={!near}
            uid={`cbn-${picture.id}`}
            viewBox={(() => {
              if (!stage.width) return undefined;
              const b = viewBox(view.current, stage, picture);
              return `${b.x} ${b.y} ${b.w} ${b.h}`;
            })()}
            label={`${picture.name}: ${state.done} of ${state.total} shapes painted`}
          />
          {fit > 0 && <Details picture={picture} filled={done} blooms={blooms} api={details} calm={calm} size={fit} />}
          {finished && <img className="cbn-lit" src={finished} alt="" draggable="false" data-on={lit || undefined} style={{ width: picture.width * fit, height: picture.height * fit }} />}
          {framing && (
            <>
              <span className="cbn-glass" style={{ width: picture.width * fit, height: picture.height * fit }} aria-hidden="true"><i ref={shineRef} /></span>
              <svg ref={frameRef} className="cbn-frame" style={frame} viewBox={`-29 -29 ${picture.width + 58} ${picture.height + 58}`} aria-hidden="true">
                <Bars picture={picture} wood={frameOf(picture.id)} uid="easel" />
              </svg>
            </>
          )}
          </div>
        </div>
        <Clip nodeRef={clipRef} away={near} />
      </div>
      <div className="solo-table cbn-tray">
        <div className="cbn-tin">
          <div className="cbn-palette" ref={boxRef} role="radiogroup" aria-label="paint pots">
            {picture.palette.map((each, c) => {
              const { done: n, total } = state.colours[c];
              return (
                <button key={c} type="button" role="radio" data-c={c} aria-checked={selected === c} aria-label={`${c + 1}, ${each.name}${colourDone(c) ? ", all painted" : `, ${total - n} left`}`} className="cbn-pan" data-done={colourDone(c) || undefined} onClick={() => dip(c)} style={{ "--paint": each.hex, "--deep": deepOf(each.hex, 0.34), color: readableOn(each.hex) }}>
                  <span>
                    <i style={{ transform: `scaleY(${(0.26 + 0.74 * (1 - n / total)).toFixed(3)})` }} />
                    <b>{colourDone(c) ? <Heart /> : c + 1}</b>
                  </span>
                </button>
              );
            })}
            {/* What's on the brush, said beside its handle: on the side with more room. */}
            <span className="cbn-brush" ref={brushRef} data-side={side} data-away={state.complete || undefined}>
              <span ref={dipRef} aria-hidden="true"><Brush c={paint?.hex} /></span>
              <p className="cbn-say" aria-live="polite">
                <b>{state.complete ? "all painted" : paint?.name}</b>
                {!state.complete && <span>{colourDone(selected) ? "all done" : <><Roll value={state.colours[selected].total - state.colours[selected].done} /> left</>}</span>}
              </p>
            </span>
          </div>
        </div>
      </div>
      {spots && state.done === 0 && !near && fit > 0 && <FirstHand picture={picture} spots={spots} selected={selected} paper={paperRect} root={rootRef} />}
    </div>
  );
}
/** The very first time: a finger on a field that can be painted now. */
function FirstHand({ picture, spots, selected, paper, root }) {
  const [at, setAt] = useState(null);
  useEffect(() => {
    const best = picture.regions.map((region, i) => (region.c === selected ? i : -1)).filter((i) => i >= 0).sort((a, b) => spots[b].area - spots[a].area)[0];
    if (best === undefined) return undefined;
    const timer = setTimeout(() => {
      if (!root.current) return;
      const rect = paper(), box = root.current.getBoundingClientRect(), k = rect.width / picture.width;
      setAt([rect.left - box.left + spots[best].x * k, rect.top - box.top + spots[best].y * k]);
    }, 700);
    return () => clearTimeout(timer);
  }, [selected]); // eslint-disable-line react-hooks/exhaustive-deps
  return at ? <Hand x={at[0]} y={at[1]} /> : null;
}

/** A bulldog clip of lacquered steel, its two wire handles folded up. */
const Clip = ({ nodeRef, away }) => (
  <span className="cbn-clip" ref={nodeRef} aria-hidden="true">
    <svg viewBox="0 0 96 46" data-away={away || undefined}>
      <defs>
        <linearGradient id="cbn-c-tin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f77f97" /><stop offset=".2" stopColor="#e23a5c" /><stop offset=".72" stopColor="#c42149" /><stop offset="1" stopColor="#8e1537" /></linearGradient>
      </defs>
      <path d="M9 38h78l1.500 5H7.500Z" fill="#4a1c2c" opacity=".26" />
      <path d="M36 17C34 1 62 1 60 17M42 17C41 7.500 55 7.500 54 17" fill="none" stroke="#4c5676" strokeWidth="4.600" />
      <path d="M36 17C34 1 62 1 60 17M42 17C41 7.500 55 7.500 54 17" fill="none" stroke="#c3cce0" strokeWidth="3" />
      <path d="M37 11C39 5 45 4.600 48 4.600" fill="none" stroke="#fff" strokeWidth="1.200" strokeLinecap="round" />
      <path d="M12 16h72l6 20a5 5 0 0 1-5 6H11a5 5 0 0 1-5-6Z" fill="url(#cbn-c-tin)" stroke="#5d0f29" strokeWidth="1.500" strokeLinejoin="round" />
      <path d="M12.500 19.300h71M8.500 36.500h79" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="1.200" strokeLinecap="round" />
      <path d="M8.200 34.600h79.600" fill="none" stroke="#5d0f29" strokeOpacity=".5" strokeWidth="1.100" />
      <path d="M16 23.500h34M55 23.500h7" stroke="#ffd3dc" strokeOpacity=".9" strokeWidth="2.200" strokeLinecap="round" />
      <path d="M30 14.500h36v4.500H30Z" fill="#dfe5f2" stroke="#4c5676" strokeWidth="1" />
    </svg>
  </span>
);
const Heart = () => <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path d="M12 20.500S3 14.700 3 8.600A4.900 4.900 0 0 1 12 6.200a4.900 4.900 0 0 1 9 2.400c0 6.100-9 11.900-9 11.900Z" fill="currentColor" /></svg>;
/** Dark numbers on light paint, light on dark. */
function readableOn(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.55 ? "#46152a" : "#fffaff";
}
const FitIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5" />
  </svg>
);
