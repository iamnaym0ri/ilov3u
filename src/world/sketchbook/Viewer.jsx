// One drawing, big (round 3). It comes up out of where it lies (the open book on the play page, or its place further in)
// and goes back there. Here it lies on a page of its own on the cloth, held by what held it there (round 11). Sideways is the
// next one, down is back; a tap, or the tab at the page's edge, plays it again as it was drawn. Under it, what one can do
// with it: draw back and love it, and quietly the rest: this phone's own screens again or theirs (round 4), take it out.
// Everything stays in the book until somebody takes it out, so there's no "keep".
import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNames } from "../../lib/account.js";
import { usePartnerClock } from "../../lib/session.js";
import { putOnMyScreen, useDoors, useScreens } from "../../lib/drawnScreens.js";
import { haptic } from "../../lib/native.js";
import { stripPng } from "../../lib/imageMeta.js";
import { useShrineActions } from "../../lib/shrine.js";
import { prefersLessMotion } from "../../shared/effects.js";
import { downloadBlob } from "../studio/drawingTools.js";
import { KINDS } from "../play/gallery/kinds.js";
import { useMarkNotesSeen } from "../play/gallery/useArtworks.js";
import { LEAVE, MOVE, glide, onto, place, spotOf } from "./glide.js";
import { CloseMark } from "./Colours.jsx";
import { HeartArt, PencilMark } from "./marks.jsx";
import { inkOfPicture } from "./inPicture.js";
import { dayOf, isFromGame, mayTakeOut, takeOutOf, takingOut } from "./pieces.js";
import InkCanvas from "./InkCanvas.jsx";
import NotesSheet from "./NotesSheet.jsx";
import Sheet, { sheetRatio } from "./Sheet.jsx";
import "./desk.css";
import "./viewer.css";

// One pen for all of them, a little unsteady, like the lines on the pages.
const line = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" };
const PHONE = "M7.600 3.800c2.900-.3 5.900-.3 8.800 0 .9.1 1.300.6 1.400 1.500.3 4.500.3 9 0 13.500-.1.9-.5 1.400-1.400 1.500-2.900.2-5.900.2-8.800 0-.9-.1-1.300-.6-1.400-1.500-.3-4.500-.3-9 0-13.500.1-.9.5-1.400 1.400-1.500Z";
const ICONS = {
  pin: <path d="M9.200 3.900c2-.5 4-.5 5.900-.1l-.8 4.800 3.300 3.300c-3.700.6-7.500.6-11.200.1l3.400-3.500ZM12.100 12.500c.1 2.600 0 5.300-.2 8" />,
  share: <path fill="none" d="M12.100 14.200c-.1-3.500-.1-7 0-10.400M8.200 7.300c1.400-1 2.700-2.200 3.900-3.600 1.100 1.300 2.400 2.500 3.800 3.500M7.600 10.600c-2-.2-3 .4-3.100 1.900-.1 2.100-.1 4.200.1 6.300.1 1.200.8 1.800 2 1.900 3.600.2 7.200.2 10.800 0 1.200-.1 1.900-.7 2-1.900.2-2.100.2-4.200.1-6.300-.1-1.500-1.100-2.100-3.100-1.900" />,
  out: <path d="M4.600 7.200c4.900-.4 9.900-.4 14.800 0M9.400 6.900c-.1-2.200.5-3 2.600-3s2.700.8 2.600 3M6.500 7.300c.2 4 .5 8 .9 12 .1.9.7 1.400 1.600 1.500 2 .2 4 .2 6 0 .9-.1 1.500-.6 1.600-1.500.4-4 .7-8 .9-12M10.200 11c.1 2 .2 4 .4 6M13.800 11c-.1 2-.2 4-.4 6" />,
  hide: <path d="M4 10.300c4.800 5.300 11.200 5.300 16 0M6.600 13l-1.600 2.500M10.300 14.300l-.6 3M13.800 14.300l.6 3M17.500 12.900l1.700 2.400" />,
  note: <path d="M4.600 6.700c5-.4 9.900-.4 14.800 0 .2 3.500.2 7 0 10.500-2.600.2-5.200.3-7.800.2-1.500 1-3 2.100-4.400 3.300 0-1.200 0-2.300-.1-3.400l-2.500-.2c-.2-3.400-.2-6.900 0-10.400ZM8.500 10.600c2.300-.2 4.600-.2 7 0M8.500 13.600c1.300-.1 2.600-.1 4 0" />,
  mine: <><path fill="none" d={PHONE} /><path d="M12 14.800c-1.800-1.300-3.300-2.600-3.100-4.200.2-1.700 2.200-2 3.100-.4.9-1.600 2.900-1.300 3.100.4.2 1.600-1.300 2.900-3.100 4.200Z" /></>,
  theirs: <path d={`${PHONE}M8.900 12.200c2-.1 4-.1 6 0M12.700 9.700c.8.8 1.600 1.600 2.400 2.500-.8.9-1.600 1.700-2.400 2.500`} />,
};
const Icon = ({ name, on }) => <svg viewBox="0 0 24 24" {...line} fill={on ? "currentColor" : "none"} aria-hidden="true">{ICONS[name]}</svg>;

/** The page it lies on is so much bigger than the drawing; under it, room for its tab. */
const EDGE = { side: 16, top: 18, bottom: 50 };

/** What it is, in a few words, with whoever drew it. */
export function wordsOf(piece, name) {
  const who = piece.mine ? "you" : name;
  if (piece.kind === "phone") return piece.mine ? `you drew this on ${name}’s phone` : `${name} drew this on your phone`;
  if (piece.kind === "note") return `${who} sent this`;
  if (piece.kind === "page") return `${who} drew this`;
  return `${who} made this ${KINDS.find((kind) => kind.id === piece.kind)?.one ?? "picture"}`;
}

/** A book page's own strokes, once they're read out of its picture; a sent drawing has them already. */
function useStrokes(piece) {
  const [read, setRead] = useState(null); // { id, ink }
  useEffect(() => {
    if (piece?.from !== "book" || piece.kind !== "page" || !piece.url) return undefined;
    let live = true;
    inkOfPicture(piece.url).then((ink) => live && setRead({ id: piece.id, ink })).catch(() => {});
    return () => {
      live = false;
    };
  }, [piece?.id, piece?.url]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!piece) return null;
  if (piece.drawing) return { ...piece.drawing, plain: true };
  return read?.id === piece.id ? read.ink : null;
}

/**
 * `list`: what can be stepped through; `id`: the one that's up. `placeOf(id)`: where it lies on the page beneath, or
 * null. `onStep(id)`, `onClose()`: the address follows. `onDraw({ place, answer | strokes, from })`: the canvas.
 */
export default function Viewer({ ref, list, id, from = null, placeOf, onStep, onOut, onClose, onDraw }) {
  const names = useNames();
  const name = names.partner === "your partner" ? "your person" : names.partner;
  const screens = useScreens().data;
  const clock = usePartnerClock();
  const actions = useShrineActions();
  const index = Math.max(0, list.findIndex((piece) => piece.id === id));
  const piece = list[index];
  const strokes = useStrokes(piece);
  const root = useRef(null);
  const ground = useRef(null);
  const bar = useRef(null);
  const panel = useRef(null);
  const track = useRef(null);
  const stage = useRef(null);
  const [room, setRoom] = useState(null);
  const [play, setPlay] = useState(0);
  const [drawing, setDrawing] = useState(false); // it's drawing itself just now
  const [asking, setAsking] = useState(false);
  const [noting, setNoting] = useState(false);
  const [naming, setNaming] = useState(false);
  const [trouble, setTrouble] = useState("");
  const [where, setWhere] = useState(null); // where on this phone it was just put: { id, words }
  const doors = useDoors().data;
  const leaving = useRef(false);

  useLayoutEffect(() => {
    const node = stage.current;
    const measure = () => setRoom({ w: node.clientWidth, h: node.clientHeight });
    measure();
    const watcher = new ResizeObserver(measure);
    watcher.observe(node);
    return () => watcher.disconnect();
  }, []);
  const sizeOf = (each) => {
    const ratio = sheetRatio(each);
    const free = room.h - EDGE.top - EDGE.bottom - 14; // between the page's own margins, with some cloth above it
    const w = Math.min(room.w - EDGE.side * 2 - 28, free * ratio, 460);
    // A wide page stays clear of the corner with the cross.
    const low = w + EDGE.side * 2 > room.w - 116 ? 48 : 14;
    const width = Math.min(w, (free + 14 - low) * ratio);
    const h = width / ratio;
    return { w: width, h, top: low + EDGE.top + Math.max(0, (room.h - low - EDGE.top - EDGE.bottom - h) / 2) };
  };
  const sheetNode = useCallback(() => track.current?.querySelector(`[data-look="${CSS.escape(live.current.id)}"] .piece`) ?? null, []);
  const live = useRef({});
  live.current = { id: piece.id, index };
  // The page under it, with its tab and its heart: there when the drawing has landed, and still as it flies off.
  const pageNode = () => track.current?.querySelector(`[data-look="${CSS.escape(live.current.id)}"] .sb-mount`) ?? null;

  // ---------- in, and back to where it lies ----------
  const opened = useRef(false);
  useLayoutEffect(() => {
    if (!room) return;
    if (!opened.current) {
      opened.current = true;
      place(track.current, { transform: `translateX(${-index * room.w}px)` });
      const spot = prefersLessMotion() ? null : spotOf(from ?? placeOf?.(piece.id));
      const sheet = sheetNode();
      place(ground.current, { opacity: "0" });
      place(bar.current, { opacity: "0" });
      place(panel.current, { transform: "translateY(70%)", opacity: "0" });
      if (spot && sheet) place(sheet, { transform: onto(spot, spotOf(sheet)) });
      else place(sheet, { transform: "translateY(24px) scale(.94)", opacity: "0" });
      glide(ground.current, {}, { ms: 240, ease: "linear" });
      glide(bar.current, {}, { ms: 240, ease: "linear", delay: 120 });
      glide(panel.current, {}, { ms: 440, delay: 70, fade: [160, 70] });
      glide(sheet, {}, { ms: 480 });
      place(pageNode(), { transform: "translateY(14px) scale(.95)", opacity: "0" });
      glide(pageNode(), {}, { ms: 420, delay: spot ? 130 : 0, fade: [180, spot ? 130 : 0] });
      onOut?.(piece.id);
    } else place(track.current, { transform: `translateX(${-live.current.index * room.w}px)` });
  }, [room]); // eslint-disable-line react-hooks/exhaustive-deps
  const close = async () => {
    if (leaving.current) return;
    leaving.current = true;
    const sheet = sheetNode();
    const home = placeOf?.(piece.id);
    if (home) {
      const box = home.getBoundingClientRect();
      if (box.bottom < 90 || box.top > innerHeight - 90) home.scrollIntoView({ block: "center" });
    }
    const spot = prefersLessMotion() ? null : spotOf(home);
    glide(bar.current, { opacity: "0" }, { ms: 120, ease: "linear" });
    glide(panel.current, { transform: "translateY(70%)", opacity: "0" }, { ms: 240, ease: LEAVE });
    glide(pageNode(), { opacity: "0" }, { ms: 150, ease: "linear" });
    glide(ground.current, { opacity: "0" }, { ms: 260, ease: "linear", delay: spot ? 100 : 0 });
    if (spot && sheet) {
      const at = getComputedStyle(sheet).transform; // a finger may have it half way down
      const rest = (place(sheet, {}), spotOf(sheet));
      place(sheet, { transform: at });
      await glide(sheet, { transform: onto(spot, rest) }, { ms: 420, ease: MOVE });
    } else await glide(sheet, { transform: "translateY(40px) scale(.92)", opacity: "0" }, { ms: 220, ease: LEAVE });
    onClose();
  };
  useImperativeHandle(ref, () => ({ close, sheet: sheetNode }));

  // ---------- sideways, down, and a tap ----------
  const again = strokes?.plain ? () => (setPlay((n) => n + 1), setDrawing(true)) : null;
  const played = useCallback(() => setDrawing(false), []);
  const step = (by) => {
    const next = list[index + by];
    const w = room?.w ?? innerWidth;
    if (!next) return glide(track.current, { transform: `translateX(${-index * w}px)` }, { ms: 320 });
    haptic("light");
    onOut?.(next.id);
    onStep(next.id);
    return glide(track.current, { transform: `translateX(${-(index + by) * w}px)` }, { ms: 380 });
  };
  const lie = () => (glide(sheetNode(), {}, { ms: 320 }), glide(pageNode(), {}, { ms: 320 }));
  const drag = useRef(null); // { id, x, y, at, axis, seen: [[t, x, y], …] }
  const hold = {
    onPointerDown(event) {
      if (event.target.closest(".sb-watch")) return;
      if (drag.current || leaving.current || !room || (event.pointerType === "mouse" && event.button !== 0)) return;
      drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, axis: null, seen: [] };
      event.currentTarget.setPointerCapture?.(event.pointerId);
    },
    onPointerMove(event) {
      const now = drag.current;
      if (now?.id !== event.pointerId) return;
      const [mx, my] = [event.clientX - now.x, event.clientY - now.y];
      now.axis ??= Math.hypot(mx, my) > 8 ? (Math.abs(mx) > Math.abs(my) ? "x" : "y") : null;
      now.seen = [...now.seen.slice(-4), [event.timeStamp, mx, my]];
      if (now.axis === "x") {
        const edge = (mx > 0 && !index) || (mx < 0 && index === list.length - 1);
        place(track.current, { transform: `translateX(${-index * room.w + (edge ? mx * 0.3 : mx)}px)` });
      } else if (now.axis === "y") {
        const y = Math.max(0, my);
        const transform = `translateY(${y}px) scale(${1 - Math.min(y, 360) / 1600})`;
        place(sheetNode(), { transform });
        place(pageNode(), { transform });
      }
    },
    onPointerUp(event) {
      const now = drag.current;
      if (now?.id !== event.pointerId) return;
      drag.current = null;
      if (!now.axis) return again?.();
      const [first, last] = [now.seen[0], now.seen.at(-1)];
      const speed = (k) => (last[k] - first[k]) / Math.max(16, last[0] - first[0]);
      const [mx, my] = [last[1], Math.max(0, last[2])];
      if (now.axis === "x") return step(Math.abs(mx) > 70 || (Math.abs(speed(1)) > 0.45 && Math.sign(speed(1)) === Math.sign(mx)) ? -Math.sign(mx) : 0);
      return my > 110 || (speed(2) > 0.5 && my > 24) ? close() : lie();
    },
    onPointerCancel(event) {
      const now = drag.current;
      if (now?.id !== event.pointerId) return;
      drag.current = null;
      if (now.axis === "x") step(0);
      else if (now.axis === "y") lie();
    },
  };
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add("viewer-open");
    const before = document.activeElement;
    root.current?.focus({ preventScroll: true });
    return () => {
      html.classList.remove("viewer-open");
      before?.focus?.({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    setPlay(0);
    setDrawing(false);
    setAsking(false);
    setNaming(false);
    setTrouble("");
    setWhere(null);
  }, [piece.id]);

  // Opening one of one's own pages marks the partner's notes on it seen; they still say "new" while it's up.
  const seen = useMarkNotesSeen();
  const [fresh, setFresh] = useState(() => new Set());
  useEffect(() => {
    const unread = piece.mine ? (piece.notes ?? []).filter((note) => !note.seenAt) : [];
    if (!unread.length) return;
    setFresh((now) => new Set([...now, ...unread.map((note) => note.id)]));
    seen.mutate(piece.id);
  }, [piece.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- what one can do with it ----------
  const chat = piece.from === "chat";
  const loved = !piece.mine && piece.reaction === "heart";
  const attempt = (promise) => Promise.resolve(promise).catch((error) => setTrouble(error?.message || "that didn’t work. try again?"));
  const love = () => (haptic("light"), attempt(actions.react(piece.id, loved ? null : "heart")));
  /** On this phone's own screens, through every door that's open. */
  const onMine = async () => {
    haptic("light");
    setAsking(false);
    const now = await putOnMyScreen(piece.id).catch(() => null);
    if (!now) return setTrouble("that didn’t work. try again?");
    if (!now.lock && !now.widget) return setTrouble("your lock screen is closed for drawings. it’s in settings.");
    haptic("success");
    return setWhere({ id: piece.id, words: now.lock ? "it’s on your lock screen ♡" : "it’s in your widget ♡" });
  };
  const pin = () => (haptic("light"), attempt(actions.editPin(piece.id, { board: !piece.pinned })));
  const call = (words) => {
    setNaming(false);
    if (words !== piece.title) attempt(actions.editPin(piece.id, { prompt: words || "a little doodle" }));
  };
  const takeOut = async () => {
    if (!asking) return setAsking(true);
    haptic("medium");
    const gone = piece.id;
    const next = list[index + 1] ?? list[index - 1];
    const sheet = sheetNode();
    glide(pageNode(), { opacity: "0" }, { ms: 200, ease: "linear" });
    await glide(sheet, { transform: "translateY(60px) rotate(-7deg) scale(.6)", opacity: "0" }, { ms: 260, ease: LEAVE });
    const work = takeOutOf(piece, actions);
    if (next) onStep(next.id);
    else onClose();
    return attempt(takingOut(gone, work));
  };
  const share = async () => {
    setTrouble("");
    try {
      const response = await fetch(piece.url);
      if (!response.ok) throw new Error("this picture couldn’t be fetched. try again?");
      let blob = await response.blob();
      // Out of the app goes the picture alone, not the strokes that ride in it.
      if (blob.type === "image/png") blob = new Blob([withoutInk(stripPng(new Uint8Array(await blob.arrayBuffer())))], { type: "image/png" });
      const file = new File([blob], `ilov3u-drawing-${piece.id.slice(0, 8)}.${blob.type === "image/webp" ? "webp" : blob.type === "image/jpeg" ? "jpg" : "png"}`, { type: blob.type || "image/png" });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
      else downloadBlob(blob, file.name);
    } catch (error) {
      if (error?.name !== "AbortError") setTrouble(error?.message || "that didn’t work. try again?");
    }
  };
  const answer = () => onDraw(piece.drawing ? { place: piece.drawing.on ? "phone" : "page", answer: { id: piece.id, mine: false, drawing: piece.drawing }, from: sheetNode() } : { place: "page", from: null });
  const toPhone = () => onDraw({ place: "phone", strokes: { strokes: strokes.strokes, h: strokes.h, on: strokes.on ?? null }, from: piece.kind === "phone" ? sheetNode() : null });

  const acts = [
    !piece.mine && !chat && { key: "note", label: piece.art?.myNotes?.length ? "your note" : "a note", run: () => setNoting(true) },
    piece.drawing && doors?.available && { key: "mine", label: piece.kind === "phone" && !piece.mine ? "my screen again" : "my screen", on: where?.id === piece.id, run: onMine },
    !piece.mine && strokes && { key: "theirs", label: `${name}’s phone`, run: toPhone },
    !chat && piece.mine && { key: "pin", label: piece.pinned ? "pinned" : "pin it up", on: piece.pinned, run: pin },
    { key: "share", label: "share", run: share },
    mayTakeOut(piece) && { key: "out", icon: piece.mine ? "out" : "hide", label: asking ? "sure?" : piece.mine ? "take out" : "hide", asking, run: takeOut },
  ].filter(Boolean);
  const reaction = piece.mine && piece.reaction;
  const notes = piece.notes ?? [];
  const near = useMemo(() => list.map((each, i) => [each, i]).filter(([, i]) => Math.abs(i - index) <= 1), [list, index]);
  return createPortal(
    <div ref={root} className="viewer dk" role="dialog" aria-modal="true" aria-label={wordsOf(piece, name)} tabIndex={-1} onKeyDown={(event) => (event.key === "Escape" ? close() : event.key === "ArrowRight" ? step(1) : event.key === "ArrowLeft" ? step(-1) : undefined)}>
      <div ref={ground} className="viewer__ground dk-cloth" aria-hidden="true" />
      <header ref={bar} className="viewer__bar">
        <button type="button" aria-label="Close" onClick={close}><CloseMark /></button>
      </header>
      <div ref={stage} className="viewer__stage" {...hold}>
        <div ref={track} className="viewer__track">
          {room && near.map(([each, i]) => {
            const { w, h, top } = sizeOf(each);
            return (
              <div key={each.id} className="viewer__one" data-look={each.id} aria-hidden={i !== index} style={{ left: i * room.w + (room.w - w) / 2, top, width: w, height: h }}>
                <span className="sb-mount" data-by={each.mine ? "me" : "them"}>
                  {i === index && again && (
                    <button type="button" className="sb-watch" data-on={drawing ? "" : undefined} aria-label="watch it being drawn" onClick={again}>
                      <PencilMark />
                      <svg viewBox="0 0 20 20" className="sb-watch__play" aria-hidden="true"><path d="M5.600 3.400c3.800 1.900 7.300 4 10.600 6.400.3.200.300.500 0 .7-3.300 2.300-6.800 4.400-10.500 6.200-.4.2-.7 0-.7-.4-.2-4.200-.2-8.300 0-12.500 0-.4.300-.6.600-.4Z" /></svg>
                      watch
                    </button>
                  )}
                </span>
                <Sheet piece={each} eager play={i === index && each.drawing ? play : 0} onPlayed={played} screen={each.kind === "phone" ? screens?.[each.mine ? "theirs" : "mine"][each.drawing.on] : null} tz={each.mine ? clock.tz : undefined}>
                  {each.from === "book" && i === index && <Full piece={each} strokes={strokes} play={play} onPlayed={played} />}
                  {each.reaction && <i key={each.reaction} className="sb-loved" aria-hidden="true">{each.reaction === "heart" ? <HeartArt /> : each.reaction}</i>}
                </Sheet>
              </div>
            );
          })}
        </div>
      </div>
      <div ref={panel} className="viewer__panel">
        <div className="viewer__words">
          {naming ? (
            <input autoFocus aria-label="its name" defaultValue={piece.title} maxLength={120} placeholder="its name" enterKeyHint="done" onKeyDown={(event) => (event.stopPropagation(), (event.key === "Enter" || event.key === "Escape") && event.currentTarget.blur())} onBlur={(event) => call(event.currentTarget.value.trim())} />
          ) : (
            <h2>{piece.title || wordsOf(piece, name)}</h2>
          )}
          <p>
            <span key={where?.words ?? "when"} role="status">{where?.id === piece.id ? where.words : piece.title ? `${wordsOf(piece, name)}, ${dayOf(piece.at)}` : dayOf(piece.at)}{reaction && where?.id !== piece.id ? `. ${name} loves it` : ""}</span>
            {piece.mine && piece.kind === "page" && <button type="button" onClick={() => setNaming(true)}>{piece.title ? "rename" : "name it"}</button>}
          </p>
        </div>
        {notes.length > 0 && (
          <ul className="viewer__notes">
            {notes.map((note) => (
              <li key={note.id}><span>“{note.body}”</span>{fresh.has(note.id) && <b>new</b>}</li>
            ))}
          </ul>
        )}
        <div className="viewer__main">
          {piece.mine ? (
            strokes && !isFromGame(piece) && <button type="button" className="viewer__go" onClick={toPhone}><PencilMark /> {chat && piece.kind === "phone" ? `on ${name}’s phone again` : `put it on ${name}’s phone`}</button>
          ) : (
            <>
              <button type="button" className="viewer__go" onClick={answer}><PencilMark /> draw back</button>
              <button type="button" className="viewer__love" aria-pressed={loved} aria-label={loved ? "you love it. take the heart back" : "love it"} onClick={love}><HeartArt empty={!loved} /></button>
            </>
          )}
        </div>
        <div className="viewer__acts">
          {acts.map((act) => (
            <button key={act.key} type="button" data-asking={act.asking || undefined} aria-pressed={act.on} onClick={act.run}>
              <Icon name={act.icon ?? act.key} on={act.on} />
              <span>{act.label}</span>
            </button>
          ))}
        </div>
        {asking && <p className="viewer__say" role="status">{piece.mine ? (piece.kind === "note" ? "it leaves the book and the chat, for both of you." : "it leaves the book for both of you.") : `only from your phone. ${name} keeps it.`}</p>}
        {trouble && <p className="viewer__say" role="alert">{trouble}</p>}
      </div>
      {!piece.mine && piece.art && <NotesSheet piece={piece} open={noting} onClose={() => setNoting(false)} />}
    </div>,
    document.body,
  );
}

/** A book page at its full size, over its small copy; its strokes, when it's watched again. */
function Full({ piece, strokes, play, onPlayed }) {
  const [there, setThere] = useState(false);
  const [playing, setPlaying] = useState(false);
  useEffect(() => setPlaying(play > 0), [play]);
  return (
    <>
      <img className="viewer__full" src={piece.url} alt="" draggable={false} data-there={there ? "" : undefined} onLoad={() => setThere(true)} />
      {playing && strokes?.plain && <InkCanvas className="viewer__ink" strokes={strokes.strokes} h={strokes.h} paper={strokes.paper ? `book:${strokes.paper}` : "book:dots"} play={play} most={6000} onPlayed={() => (setPlaying(false), onPlayed?.())} />}
    </>
  );
}
function withoutInk(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const keep = [bytes.subarray(0, 8)];
  for (let at = 8; at + 12 <= bytes.length; ) {
    const long = view.getUint32(at) + 12;
    if (String.fromCharCode(...bytes.subarray(at + 4, at + 8)) !== "inKs") keep.push(bytes.subarray(at, at + long));
    at += long;
  }
  const out = new Uint8Array(keep.reduce((sum, part) => sum + part.length, 0));
  keep.reduce((at, part) => (out.set(part, at), at + part.length), 0);
  return out;
}
