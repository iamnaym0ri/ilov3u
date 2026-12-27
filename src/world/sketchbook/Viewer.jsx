// One drawing, big (round 3). It comes up out of where it lies (the open book on the play page, or its place further in)
// and goes back there. Sideways is the next one, down is back, a tap plays it again as it was drawn. Under it, what
// one can do with it: love it, draw back, put it on this phone's own screens again or on theirs (round 4), take it out.
// Everything stays in the book until somebody takes it out, so there's no "keep".
import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNames } from "../../lib/account.js";
import { usePartnerClock } from "../../lib/session.js";
import { putOnMyScreen, useDoors, useScreens } from "../../lib/drawnScreens.js";
import { openDoors } from "../draw/doors.js";
import { useSetup } from "../draw/setup/useSetup.jsx";
import { haptic } from "../../lib/native.js";
import { stripPng } from "../../lib/imageMeta.js";
import { defaultCore } from "../../lib/core.js";
import { useShrineActions } from "../../lib/shrine.js";
import { prefersLessMotion } from "../../shared/effects.js";
import { downloadBlob } from "../studio/drawingTools.js";
import { KINDS } from "../play/gallery/kinds.js";
import { useMarkNotesSeen } from "../play/gallery/useArtworks.js";
import { LEAVE, MOVE, glide, onto, place, spotOf } from "./glide.js";
import { CloseMark, LockMark, PhoneMark } from "./Colours.jsx";
import { HeartArt, PencilMark } from "./marks.jsx";
import { inkOfPicture } from "./inPicture.js";
import { dayOf, isFromGame, takingOut } from "./pieces.js";
import InkCanvas from "./InkCanvas.jsx";
import NotesSheet from "./NotesSheet.jsx";
import Sheet, { sheetRatio } from "./Sheet.jsx";
import "./viewer.css";

const line = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" };
const ICONS = {
  pin: <path d="M9 3.5h6l-1 5 3.5 3.5h-11L10 8.5Zm3 8.5v8.5" />,
  share: <path d="M12 3.5v11M8 7.2l4-3.7 4 3.7M7.5 10.5H6.4c-1 0-1.9.9-1.9 1.9v6.2c0 1 .9 1.9 1.9 1.9h11.2c1 0 1.9-.9 1.9-1.9v-6.2c0-1-.9-1.9-1.9-1.9h-1.1" />,
  out: <path d="M4.5 7h15M9.5 7V4.8c0-.5.4-.8.8-.8h3.4c.5 0 .8.4.8.8V7M6.5 7l.9 12.2c.1.9.8 1.6 1.7 1.6h5.8c.9 0 1.6-.7 1.7-1.6L17.5 7" />,
  note: <path d="M4.5 6.5h15v11h-8.2L7 20.5v-3H4.5ZM8.5 10.5h7M8.5 13.5h4" />,
};
const Icon = ({ name, on }) => <svg viewBox="0 0 24 24" {...line} fill={on ? "currentColor" : "none"} aria-hidden="true">{ICONS[name]}</svg>;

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
  const [asking, setAsking] = useState(false);
  const [noting, setNoting] = useState(false);
  const [naming, setNaming] = useState(false);
  const [trouble, setTrouble] = useState("");
  const [where, setWhere] = useState(null); // where on this phone it was just put: { id, words }
  const doors = useDoors().data;
  const setup = useSetup();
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
    const w = Math.min(room.w - 48, (room.h - 34) * ratio, 460);
    return { w, h: w / ratio };
  };
  const sheetNode = useCallback(() => track.current?.querySelector(`[data-look="${CSS.escape(live.current.id)}"] .piece`) ?? null, []);
  const live = useRef({});
  live.current = { id: piece.id, index };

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
  const again = strokes?.plain ? () => setPlay((n) => n + 1) : null;
  const step = (by) => {
    const next = list[index + by];
    const w = room?.w ?? innerWidth;
    if (!next) return glide(track.current, { transform: `translateX(${-index * w}px)` }, { ms: 320 });
    haptic("light");
    onOut?.(next.id);
    onStep(next.id);
    return glide(track.current, { transform: `translateX(${-(index + by) * w}px)` }, { ms: 380 });
  };
  const drag = useRef(null); // { id, x, y, at, axis, seen: [[t, x, y], …] }
  const hold = {
    onPointerDown(event) {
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
        place(sheetNode(), { transform: `translateY(${y}px) scale(${1 - Math.min(y, 360) / 1600})` });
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
      return my > 110 || (speed(2) > 0.5 && my > 24) ? close() : glide(sheetNode(), {}, { ms: 320 });
    },
    onPointerCancel(event) {
      const now = drag.current;
      if (now?.id !== event.pointerId) return;
      drag.current = null;
      if (now.axis === "x") step(0);
      else if (now.axis === "y") glide(sheetNode(), {}, { ms: 320 });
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
  /** On this phone's own screens, through every door that's open; none yet, and they can be opened right here. */
  const onMine = async () => {
    haptic("light");
    setAsking(false);
    if (!Object.keys(openDoors(doors)).length) return setup.show({});
    const now = await putOnMyScreen(piece.id).catch(() => null);
    if (!now) return setTrouble("that didn’t work. try again?");
    haptic("success");
    return setWhere({ id: piece.id, words: now.wall && now.lock ? "it’s on your lock screen and your wallpaper ♡" : now.wall ? "it’s on your wallpaper ♡" : now.lock ? "it’s on your lock screen ♡" : now.widget ? "it’s in your widget ♡" : "nothing is open for it on this phone right now." });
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
    await glide(sheet, { transform: "translateY(60px) rotate(-7deg) scale(.6)", opacity: "0" }, { ms: 260, ease: LEAVE });
    const work = chat ? (piece.mine ? defaultCore().delete(gone) : defaultCore().hide(gone)) : actions.removePin(gone);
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
  const answer = () => onDraw(piece.drawing ? { place: piece.drawing.on ? "phone" : "page", on: piece.drawing.on ?? undefined, answer: { id: piece.id, mine: false, drawing: piece.drawing }, from: sheetNode() } : { place: "page", from: null });
  const toPhone = () => onDraw({ place: "phone", on: piece.drawing?.on ?? "lock", strokes: { strokes: strokes.strokes, h: strokes.h, on: strokes.on ?? null }, from: piece.kind === "phone" ? sheetNode() : null });

  const acts = [
    !piece.mine && !chat && { key: "note", label: piece.art?.myNotes?.length ? "your note" : "a note", run: () => setNoting(true) },
    piece.drawing && doors?.available && { key: "mine", label: piece.kind === "phone" && !piece.mine ? "my screen again" : "my screen", on: where?.id === piece.id, run: onMine },
    !piece.mine && strokes && { key: "theirs", label: `${name}’s phone`, run: toPhone },
    !chat && piece.mine && { key: "pin", label: piece.pinned ? "pinned" : "pin it up", on: piece.pinned, run: pin },
    { key: "share", label: "share", run: share },
    (piece.mine || chat) && { key: "out", label: asking ? "sure?" : piece.mine ? "take out" : "hide", asking, run: takeOut },
  ].filter(Boolean);
  const reaction = piece.mine && piece.reaction;
  const notes = piece.notes ?? [];
  const near = useMemo(() => list.map((each, i) => [each, i]).filter(([, i]) => Math.abs(i - index) <= 1), [list, index]);
  return createPortal(
    <div ref={root} className="viewer" role="dialog" aria-modal="true" aria-label={wordsOf(piece, name)} tabIndex={-1} onKeyDown={(event) => (event.key === "Escape" ? close() : event.key === "ArrowRight" ? step(1) : event.key === "ArrowLeft" ? step(-1) : undefined)}>
      <div ref={ground} className="viewer__ground" aria-hidden="true" />
      <header ref={bar} className="viewer__bar">
        <button type="button" aria-label="Close" onClick={close}><CloseMark /></button>
        {again && <button type="button" className="viewer__again" onClick={again}>watch it being drawn</button>}
      </header>
      <div ref={stage} className="viewer__stage" {...hold}>
        <div ref={track} className="viewer__track">
          {room && near.map(([each, i]) => {
            const { w, h } = sizeOf(each);
            return (
              <div key={each.id} className="viewer__one" data-look={each.id} aria-hidden={i !== index} style={{ left: i * room.w + (room.w - w) / 2, top: (room.h - h) / 2, width: w, height: h }}>
                <Sheet piece={each} eager play={i === index && each.drawing ? play : 0} screen={each.kind === "phone" ? screens?.[each.mine ? "theirs" : "mine"][each.drawing.on] : null} tz={each.mine ? clock.tz : undefined}>
                  {each.from === "book" && i === index && <Full piece={each} strokes={strokes} play={play} />}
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
            <span key={where?.words ?? "when"} role="status">{where?.id === piece.id ? where.words : piece.title ? `${wordsOf(piece, name)}, ${dayOf(piece.at)}` : dayOf(piece.at)}</span>
            {piece.mine && piece.kind === "page" && <button type="button" onClick={() => setNaming(true)}>{piece.title ? "rename" : "name it"}</button>}
          </p>
        </div>
        {(reaction || notes.length > 0) && (
          <ul className="viewer__notes">
            {reaction && <li><i>{reaction === "heart" ? <HeartArt /> : reaction}</i><span>{piece.mine ? `${name} loves it` : "you love it"}</span></li>}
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
              {act.key === "mine" ? <LockMark /> : act.key === "theirs" ? <PhoneMark /> : <Icon name={act.key} on={act.on} />}
              <span>{act.label}</span>
            </button>
          ))}
        </div>
        {asking && <p className="viewer__say" role="status">{piece.mine ? (chat ? "it leaves the book and the chat, for both of you." : "it leaves the book for both of you.") : `only from your phone. ${name} keeps it.`}</p>}
        {trouble && <p className="viewer__say" role="alert">{trouble}</p>}
      </div>
      {setup.inFront}
      {!piece.mine && piece.art && <NotesSheet piece={piece} open={noting} onClose={() => setNoting(false)} />}
    </div>,
    document.body,
  );
}

/** A book page at its full size, over its small copy; its strokes, when it's watched again. */
function Full({ piece, strokes, play }) {
  const [there, setThere] = useState(false);
  const [playing, setPlaying] = useState(false);
  useEffect(() => setPlaying(play > 0), [play]);
  return (
    <>
      <img className="viewer__full" src={piece.url} alt="" draggable={false} data-there={there ? "" : undefined} onLoad={() => setThere(true)} />
      {playing && strokes?.plain && <InkCanvas className="viewer__ink" strokes={strokes.strokes} h={strokes.h} paper={strokes.paper ? `book:${strokes.paper}` : "book:dots"} play={play} most={6000} onPlayed={() => setPlaying(false)} />}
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
