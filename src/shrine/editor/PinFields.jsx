// How a pin is written when it isn't only lines (round 3): a day and what for, one line, a strip's photos, a pad to
// draw on. Each writes into the draft as it goes, so the board behind has it already.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PIN_INK, STRIP_PHOTOS, isDay, linesOfKind } from "../../../shared/shrine.js";
import { encodeStroke, pointCount, simplify } from "../../../shared/duo/drawing.js";
import { FANCY_HINT, hadFancyLetters, plainLetters } from "../../../shared/plainLetters.js";
import { INKS, INK_NAMES, PAGE } from "../../world/draw/ink.js";
import { useTravel } from "../../shared/edit/motion.js";
import { haptic } from "../../lib/native.js";
import { Ink, strokePath } from "../stage/pins/Drawing.jsx";
import { Done, Icon, still } from "./parts.jsx";

/** One line. */
export function OneField({ value, onWrite, ask, max, label, typing }) {
  const [hint, setHint] = useState(false);
  return (
    <>
      <span className="tool-field" data-typed>
        <input
          className="tool-input"
          value={value}
          placeholder={ask}
          maxLength={max}
          enterKeyHint="done"
          autoComplete="off"
          aria-label={label}
          onChange={(event) => {
            const raw = event.target.value;
            if (hadFancyLetters(raw)) setHint(true);
            onWrite(plainLetters(raw).slice(0, max));
          }}
          onKeyDown={(event) => event.key === "Enter" && !event.nativeEvent.isComposing && event.currentTarget.blur()}
        />
        {max - value.length <= 12 && <small className="tool-left">{max - value.length}</small>}
        <Done show={typing} />
      </span>
      {hint && (
        <p className="tool-note" role="status">
          {FANCY_HINT}
        </p>
      )}
    </>
  );
}

// ---------- counting down ----------
const inFull = (date) => new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`)).toLowerCase();

/** What it's for, and the day (the iPhone's own picker opens from the whole row). */
export function DayField({ date, onDate, value, onWrite, ask, typing }) {
  return (
    <>
      <OneField value={value} onWrite={onWrite} ask={ask} max={linesOfKind("countdown").max} label="what you’re counting down to" typing={typing} />
      <label className="tool-day" data-empty={!date || undefined}>
        <Icon name="day" />
        <span aria-hidden="true">{date ? inFull(date) : "choose the day"}</span>
        <Icon name="next" />
        <input
          type="date"
          value={date}
          min="1900-01-01"
          max="2199-12-31"
          aria-label="the day"
          onClick={(event) => {
            // (Where a click on the words only puts the cursor in it.)
            try {
              event.currentTarget.showPicker?.();
            } catch {
              // it's open already
            }
          }}
          onChange={(event) => {
            const next = event.target.value;
            if (!isDay(next)) return; // (the picker's "reset": the day stays)
            haptic("selection");
            onDate(next);
          }}
        />
      </label>
    </>
  );
}

// ---------- photo booth ----------
let made = 0;
/** Up to four places in a row: tap one to choose its photo, drag to put it elsewhere, the cross takes it out. */
export function StripField({ shots, onShots }) {
  const row = useRef(null);
  const picker = useRef(null);
  const wants = useRef(0); // the place the next photo is for
  const drag = useRef(null);
  const [held, setHeld] = useState(null); // { from, to, dx, dy }
  const were = useRef(null); // where each was on the screen as it was let go
  const cells = () => [...row.current.querySelectorAll(".shot")];

  const choose = (at) => {
    wants.current = at;
    picker.current.multiple = at >= shots.length;
    picker.current.click();
  };
  const add = (files) => {
    const fresh = [...files].filter((file) => file.type.startsWith("image/")).map((file) => ({ key: `shot-${(made += 1)}`, file, src: URL.createObjectURL(file) }));
    if (!fresh.length) return;
    haptic("light");
    const next = shots.slice();
    if (wants.current < shots.length) next.splice(wants.current, 1, fresh[0]);
    else next.push(...fresh);
    onShots(next.slice(0, STRIP_PHOTOS));
  };
  const remember = () => (were.current = new Map(cells().map((cell) => [cell.dataset.shot, cell.getBoundingClientRect()])));
  const cut = (at) => {
    haptic("light");
    remember();
    onShots(shots.filter((_, i) => i !== at));
  };
  const move = (from, to) => {
    const next = shots.slice();
    next.splice(to, 0, ...next.splice(from, 1));
    onShots(next);
  };
  // What was let go, or made room, slides from where it was to where it belongs.
  useLayoutEffect(() => {
    const before = were.current;
    were.current = null;
    if (!before || still()) return;
    for (const cell of cells()) {
      const from = before.get(cell.dataset.shot);
      const to = cell.getBoundingClientRect();
      if (from && Math.abs(from.left - to.left) + Math.abs(from.top - to.top) > 1) cell.animate([{ transform: `translate3d(${from.left - to.left}px, ${from.top - to.top}px, 0)` }, { transform: "none" }], { duration: 300, easing: "cubic-bezier(.22, 1, .36, 1)" });
    }
  }, [shots]);

  const down = (event, i) => {
    if (event.target.closest(".shot__cut") || (event.pointerType === "mouse" && event.button !== 0)) return;
    const cell = event.currentTarget;
    const all = cells();
    const step = all[1] ? all[1].offsetLeft - all[0].offsetLeft : cell.offsetWidth + 8;
    drag.current = { from: i, to: i, x: event.clientX, y: event.clientY, step, moved: false };
    cell.setPointerCapture?.(event.pointerId);
  };
  const go = (event) => {
    const d = drag.current;
    if (!d) return;
    const [dx, dy] = [event.clientX - d.x, event.clientY - d.y];
    if (!d.moved && Math.hypot(dx, dy) < 6) return;
    if (!d.moved) haptic("light");
    d.moved = true;
    const to = Math.min(shots.length - 1, Math.max(0, d.from + Math.round(dx / d.step)));
    if (to !== d.to) haptic("selection");
    d.to = to;
    setHeld({ from: d.from, to, dx, dy: Math.max(-24, Math.min(24, dy * 0.4)) });
  };
  const up = (event, i) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (!d.moved) return void (event.type === "pointerup" && choose(i));
    remember();
    setHeld(null);
    if (event.type === "pointerup" && d.to !== d.from) move(d.from, d.to);
    else onShots(shots.slice()); // (back to its own place, sliding)
  };
  const shift = (i) => {
    if (!held) return undefined;
    if (i === held.from) return { transform: `translate3d(${held.dx}px, ${held.dy}px, 0) scale(1.06)`, zIndex: 2, transition: "none" };
    const by = held.from < i && i <= held.to ? -1 : held.to <= i && i < held.from ? 1 : 0;
    return { transform: by ? `translate3d(calc(${by} * (100% + 8px)), 0, 0)` : "none", transition: "transform var(--t-small) var(--go)" };
  };
  return (
    <div ref={row} className="shots" data-sheet-no-drag role="group" aria-label="the strip’s photos">
      {shots.map((shot, i) => (
        <div key={shot.key} className="shot" data-shot={shot.key} style={shift(i)} onPointerDown={(event) => down(event, i)} onPointerMove={go} onPointerUp={(event) => up(event, i)} onPointerCancel={(event) => up(event, i)}>
          <button type="button" className="shot__photo" aria-label={`photo ${i + 1} of ${shots.length}. Choose another`} onClick={(event) => event.detail === 0 && choose(i)}>
            <img src={shot.src} alt="" draggable={false} />
          </button>
          <button type="button" className="shot__cut" aria-label={`Take photo ${i + 1} out`} onClick={() => cut(i)}>
            <Icon name="cross" />
          </button>
          {i > 0 && <button type="button" className="sr-only" onClick={() => move(i, i - 1)}>{`Move photo ${i + 1} earlier`}</button>}
        </div>
      ))}
      {Array.from({ length: STRIP_PHOTOS - shots.length }, (_, k) => (
        <button key={`empty-${shots.length + k}`} type="button" className="shot__empty" data-next={k === 0 || undefined} onClick={() => choose(shots.length)} aria-label="Choose photos" tabIndex={k ? -1 : 0} aria-hidden={k > 0 || undefined}>
          <Icon name="plus" />
        </button>
      ))}
      <input
        ref={picker}
        type="file"
        accept="image/*"
        hidden
        aria-label="Choose photos for the strip"
        onChange={(event) => {
          add(event.target.files ?? []);
          event.target.value = "";
        }}
      />
    </div>
  );
}

// ---------- a little drawing ----------
const PEN_NAMES = ["fine pen", "soft pen"];
const DRAWN_WITH = INKS.slice(0, 6);
// The pen in the hand stays the same from one drawing to the next.
let hand = { ink: 0, size: 0 };

/** The pad: the pin's own paper, as big as there's room for. A finger draws; the board has each line as it's done. */
export function InkField({ ink, onInk }) {
  const pad = useRef(null);
  const wet = useRef(null); // the line being drawn, as a path
  const line = useRef(null);
  const past = useRef([]); // for undo
  const [pen, setPen] = useState(hand);
  const [full, setFull] = useState(false);
  const inks = useRef(null);
  const ring = useTravel(inks, "[data-on]", [pen.ink], { stretch: false });
  const latest = useRef(ink);
  latest.current = ink;
  const take = (change) => {
    haptic("selection");
    hand = { ...hand, ...change };
    setPen(hand);
  };
  const left = PIN_INK.points - pointCount(ink);
  const at = (event) => {
    const box = pad.current.getBoundingClientRect();
    const to = (v, low, size) => Math.round(Math.min(PAGE, Math.max(0, ((v - low) / size) * PAGE)));
    return [to(event.clientX, box.left, box.width), to(event.clientY, box.top, box.height)];
  };
  const wetLine = () => {
    const l = line.current;
    if (!l) return;
    l.frame = 0;
    wet.current.setAttribute("d", strokePath(l.points, pen.size, false));
  };
  const down = (event) => {
    if (line.current || (event.pointerType === "mouse" && event.button !== 0)) return;
    if (ink.length >= PIN_INK.strokes || left < 8) {
      haptic("warning");
      return setFull(true);
    }
    event.currentTarget.setPointerCapture?.(event.pointerId);
    line.current = { id: event.pointerId, began: performance.now(), points: [[...at(event), 0]], frame: 0 };
    wet.current.setAttribute("fill", DRAWN_WITH[pen.ink]);
    wetLine();
  };
  const go = (event) => {
    const l = line.current;
    if (!l || l.id !== event.pointerId) return;
    const many = event.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const one of many.length ? many : [event]) {
      const [x, y] = at(one);
      const [px, py] = l.points.at(-1);
      if (Math.hypot(x - px, y - py) < 3) continue;
      l.points.push([x, y, Math.round(performance.now() - l.began)]);
    }
    l.frame ||= requestAnimationFrame(wetLine);
  };
  const up = (event) => {
    const l = line.current;
    if (!l || l.id !== event.pointerId) return;
    cancelAnimationFrame(l.frame);
    line.current = null;
    // Only the points that make the line, and never more than there's room for.
    let kept = simplify(l.points, 2.4);
    for (let by = 5; kept.length > left && by < 60; by *= 1.6) kept = simplify(l.points, by);
    if (kept.length > left) return void wet.current.setAttribute("d", "");
    past.current = [...past.current.slice(-30), latest.current];
    onInk([...latest.current, encodeStroke({ ink: pen.ink, size: pen.size, gapMs: 120, points: kept })]);
  };
  // (The wet line goes in the same moment as the dry one is there.)
  useLayoutEffect(() => {
    if (!line.current) wet.current.setAttribute("d", "");
    if (ink.length < PIN_INK.strokes && left >= 8) setFull(false);
  }, [ink]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => cancelAnimationFrame(line.current?.frame), []);
  const undo = () => {
    haptic("light");
    onInk(past.current.pop() ?? ink.slice(0, -1));
  };
  const clear = () => {
    haptic("light");
    past.current = [...past.current.slice(-30), ink];
    onInk([]);
  };
  return (
    <>
      <div className="inkpad">
        <div ref={pad} className="inkpad__paper" data-sheet-no-drag data-empty={!ink.length || undefined} role="img" aria-label="the paper: draw with a finger" onPointerDown={down} onPointerMove={go} onPointerUp={up} onPointerCancel={up}>
          <span className="inkpad__ask" aria-hidden="true">
            draw here
          </span>
          <Ink strokes={ink} className="inkpad__ink" />
          <svg className="inkpad__ink" viewBox={`0 0 ${PAGE} ${PAGE}`} aria-hidden="true" focusable="false">
            <path ref={wet} />
          </svg>
        </div>
        <div className="inkpad__side">
          <div ref={inks} className="inkpad__inks" role="radiogroup" aria-label="ink">
            <i ref={ring} className="inkpad__ring" aria-hidden="true" />
            {DRAWN_WITH.map((colour, i) => (
              <button key={colour} type="button" role="radio" aria-checked={pen.ink === i} aria-label={INK_NAMES[i]} data-on={pen.ink === i || undefined} style={{ "--swatch": colour }} onClick={() => take({ ink: i })} />
            ))}
          </div>
          <div className="inkpad__pens" role="radiogroup" aria-label="pen" style={{ "--swatch": DRAWN_WITH[pen.ink] }}>
            {PEN_NAMES.map((name, i) => (
              <button key={name} type="button" role="radio" aria-checked={pen.size === i} aria-label={name} onClick={() => take({ size: i })}>
                <i data-size={i} />
              </button>
            ))}
          </div>
          <div className="inkpad__do">
            <button type="button" onClick={undo} disabled={!ink.length && !past.current.length} aria-label="Undo the last line">
              <Icon name="undo" />
            </button>
            <button type="button" onClick={clear} disabled={!ink.length} aria-label="A clean sheet">
              <Icon name="sheet" />
            </button>
          </div>
        </div>
      </div>
      {full && (
        <p className="tool-note" role="status">
          the paper is full ♡ take a line back to draw another
        </p>
      )}
    </>
  );
}
