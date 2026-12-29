// The one canvas (round 3; two pages since round 5): the card that lands on their lock screen, and beside it a page of our
// sketchbook. A finger anywhere but on the paper slides from one to the other, and so do their two names at the top;
// each has its own drawing and its own pencils. It opens out of what was tapped (the open book's page, the little phone),
// takes ink from its first frame, keeps what's half drawn, and goes back into the place it's for.
// Their lock screen fills the canvas at its real size, and one draws in the card itself (request 574, draw/lockFrame.js);
// on it lies their real wallpaper when they gave it (round 4), else paper with one tap to ask for it.
//
// Used by the play page (PlaySection: ?sketchbook=1, ?paint=) and as a page of its own, before anything else of the app
// (world/draw/DrawPage.jsx: a widget, the Control, the chat's "draw"): so nothing heavy is imported here.
import { Suspense, lazy, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { haptic } from "../../lib/native.js";
import { prefersLessMotion } from "../../shared/effects.js";
import { INKS, PAGE, paintPaper, paintStrokes } from "../draw/ink.js";
import { isShape, renderPaper } from "../studio/drawingTools.js";
import { drawHere } from "../draw/doors.js";
import { LOCK_CARD, inkGate, lockFrame, underInCard } from "../draw/lockFrame.js";
import { PENS, WIDE, cardWindow, intoCard, nearestInk, noteWindow, pageWindow, phoneWindow, toInk, visible } from "./strokes.js";
import { paintPlane } from "./plane.js";
import InkCanvas from "./InkCanvas.jsx";
import { readFlag, writeFlag } from "./draft.js";
import { GO, LEAVE, MOVE, glide, onto, place as put, spotOf } from "./glide.js";
import { CardMark, CloseMark, MoreMark, PageMark, Paintbox, PenMark, Pencils, Rubber, UndoMark } from "./Colours.jsx";
import Phone, { EDGE, phoneTall } from "./Phone.jsx";
import { useLeaf } from "./useLeaf.js";
import "./easel.css";

// Fetched while the first lines are being drawn, so it's there when it's asked for.
const boxCode = () => import("./ArtBox.jsx");
const ArtBox = lazy(boxCode);

const CREAM = INKS[6];
const lightInk = (colour) => nearestInk(colour).ink === 6;
const BETWEEN = 28; // the air between the two pages, while one passes the other

/** A node's inside size, kept current. */
function useRoom(ref) {
  const [room, setRoom] = useState(null);
  useLayoutEffect(() => {
    const node = ref.current;
    // (Hidden for a moment, it has no size: what it had stays.)
    const measure = () => {
      const [w, h] = [node.clientWidth, node.clientHeight];
      if (w > 120 && h > 120) setRoom((old) => (old && old.w === w && old.h === h ? old : { w, h }));
    };
    measure();
    const watcher = new ResizeObserver(measure);
    watcher.observe(node);
    return () => watcher.disconnect();
  }, [ref]);
  return room;
}

/** Their lock screen at its real size, edge to edge: the card low, where the finger works, the clock above it; the rest of it goes on behind the bar and the tools. */
function layCard(room, aspect, tall) {
  const w = Math.min(room.w, 560, (room.h - 40) / 0.76);
  const k = w / PAGE;
  const frame = lockFrame(tall);
  const under = Math.min(64, Math.max(16, (room.h - w * 0.76) * 0.22));
  const x = (room.w - w) / 2;
  const y = room.h - under - (tall - LOCK_CARD.below) * k;
  const edge = (w / (1 - EDGE * 2)) * EDGE;
  const body = { x: x - edge, y: y - edge, w: w + edge * 2 };
  body.h = body.w * phoneTall(tall);
  const u = WIDE / PAGE;
  const glass = phoneWindow(aspect, tall);
  return {
    body,
    glass: { x, y },
    ink: { x: x + frame.x * k, y: y + frame.y * k, w: frame.w * k, h: frame.h * k },
    win: { x: glass.x + frame.x * u, y: glass.y + frame.y * u, w: frame.w * u, h: frame.h * u },
    clock: Math.max(0.114 * tall * k, 18 - y),
  };
}
/** A page of the book, or a note, in the middle of the desk. */
function laySheet(room, aspect) {
  const w = Math.floor(Math.min(room.w - 32, (room.h - 14) / aspect, 560));
  const body = { w, h: Math.round(w * aspect) };
  body.x = Math.round((room.w - body.w) / 2);
  body.y = Math.round((room.h - body.h) / 2);
  return { body, ink: body, win: pageWindow(aspect), clock: null };
}

/**
 * `slot`: "pair" (the card and our sketchbook), "note" (a little note for the chat), "back" (the answer to `answer`: { id,
 * mine, drawing }) or "again" (`again`: { strokes, h, on }, one that's drawn already, onto a card). `start.place`: "phone" for the card, "page"
 * for the other one. `from`: the element it opens out of. `spots`: where it goes back into, asked when it does: { page(),
 * phone() } (elements, or null). `phone`: theirs, { name, tz, screens, doors (which are open there), quiet (their quiet
 * hours, now) }. `askWallpaper()`: the wish (lib/screenWish.js), a promise of whether it went. `paints`: colours that came
 * with the address. `send(strokes, how)`: puts it on its way: { id, sent }, or { error }. `keep(page)`: into our book: { id }.
 * `farewell(done)`: words for it here, as it goes, when the page beneath can't say them. `onAway(place, done)`: which one is in the air
 * as it closes. `onClose(done)`: it's closed; `done` says what became of the drawing (`done.back()`: it's half drawn again), or null.
 */
export default function Easel({ ref, slot = "pair", start = {}, answer = null, again = null, from = null, spots = {}, phone, paints = null, onPaints, send, keep, farewell = null, askWallpaper = null, onAway, onClose, onReady, afterStroke }) {
  const { name, tz, screens, doors = null, quiet = false } = phone;
  const pair = slot === "pair";
  const alone = pair ? null : slot === "note" || (answer && !answer.drawing.on) ? "note" : "card";
  const given = screens?.theirs?.lock ?? null;
  const root = useRef(null);
  const stageRef = useRef(null);
  const flyer = useRef(null);
  const track = useRef(null);
  const thumb = useRef(null);
  const paperCanvas = useRef(null);
  const inks = { card: useRef(null), sheet: useRef(null) };
  const ground = useRef(null);
  const bar = useRef(null);
  const dock = useRef(null);

  // ---------- the two pages, and which one is here ----------
  const card = useLeaf({ kind: "card", slot: pair ? "card" : alone === "card" && answer ? "back" : null, answer: alone === "card" ? answer : null, again, screen: given?.tall ?? screens?.theirs?.home?.tall ?? null });
  const sheet = useLeaf({ kind: pair ? "book" : "note", slot: pair ? "book" : alone === "note" ? (answer ? "back" : "note") : null, answer: alone === "note" ? answer : null });
  const leaves = pair ? [card, sheet] : [alone === "card" ? card : sheet];
  const [at, setAt] = useState(() => (pair && start.place !== "phone" ? 1 : 0));
  const leaf = leaves[at];
  const onCard = leaf.kind === "card";
  const [both, setBoth] = useState(false); // the other one is there too: once this one takes ink
  const { kit, pen, history } = leaf;
  const [box, setBox] = useState(null); // the art box: null, "all" or "paints"
  const [boxed, setBoxed] = useState(false); // it has been open: from then on it shuts itself
  useEffect(() => {
    if (box) setBoxed(true);
  }, [box]);
  const [step, setStep] = useState("draw"); // "draw" → "leaving"
  const [say, setSay] = useState("");
  const [busy, setBusy] = useState(false);
  // An answer in the card lies on what it answers.
  const below = useMemo(() => (answer?.drawing.on ? underInCard(answer.drawing, card.tall) : null), [answer, card.tall]);

  const room = useRoom(stageRef);
  const lay = useMemo(() => (room?.w ? { card: layCard(room, card.aspect, card.tall), sheet: laySheet(room, sheet.aspect), span: room.w + BETWEEN } : null), [room, card.aspect, card.tall, sheet.aspect]);
  const nameOf = (each) => (each.kind === "card" ? "card" : "sheet");
  const live = useRef({});
  live.current = { ...live.current, lay, at, leaves, step, busy, box, both };

  // ---------- painting ----------
  const sharp = Math.min(window.devicePixelRatio || 1, 2.5);
  const look = useCallback(
    (each) => {
      const which = nameOf(each);
      const canvas = inks[which].current;
      const area = live.current.lay?.[which];
      if (!canvas || !area) return;
      const [width, height] = [Math.round(area.ink.w * sharp), Math.round(area.ink.h * sharp)];
      if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
      each.pen.mount(canvas);
      each.pen.look({ win: area.win, k: width / area.win.w, clip: null, edge: which === "card" });
    },
    [sharp], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const paintGround = useCallback(
    (canvas, key, width) => {
      const height = Math.round(width * sheet.aspect);
      Object.assign(canvas, { width, height });
      const ctx = canvas.getContext("2d");
      if (sheet.kind === "book") return renderPaper(ctx, key, width, height);
      paintPaper(ctx, key, width, height);
      if (answer && !answer.drawing.on) paintStrokes(ctx, [...answer.drawing.under, ...answer.drawing.strokes], width);
      return undefined;
    },
    [sheet.aspect, sheet.kind, answer],
  );
  const sheetHere = both || leaf === sheet;
  useLayoutEffect(() => {
    if (lay && sheetHere && paperCanvas.current) paintGround(paperCanvas.current, sheet.paper, Math.round(lay.sheet.body.w * sharp));
  }, [lay?.sheet.body.w, sheet.paper, paintGround, sharp, sheetHere]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- the way in ----------
  /** The page as it lies on the screen when nothing moves. */
  const restOf = (each) => {
    const area = live.current.lay[nameOf(each)].body;
    const base = stageRef.current.getBoundingClientRect();
    return { x: base.left + area.x + area.w / 2, y: base.top + area.y + area.h / 2, w: area.w, h: area.h };
  };
  const slide = (x) => `translate3d(${x}px, 0, 0)`;
  // On the play page their lock screen is seen close up, only its top and the card (LockPeek.jsx, `data-melt`): the card and
  // its ink travel, and the rest of the phone comes and goes around them.
  const around = (go) => flyer.current?.querySelectorAll(".easel__leaf[data-here] :is(.easel__phone, .easel__above)").forEach(go);
  const opened = useRef(false);
  useLayoutEffect(() => {
    if (!lay) return;
    leaves.forEach(look);
    put(track.current, { transform: slide(-live.current.at * lay.span) });
    put(thumb.current, { transform: `translateX(${live.current.at * 100}%)` });
    if (opened.current) return;
    opened.current = true;
    onReady?.();
    const spot = prefersLessMotion() ? null : spotOf(from);
    put(ground.current, { opacity: "0" });
    put(bar.current, { opacity: "0", transform: "translateY(-14px)" });
    put(dock.current, { transform: "translateY(104%)" });
    put(flyer.current, spot ? { transform: onto(spot, restOf(leaves[live.current.at])), opacity: from.dataset.blank === undefined ? "1" : "0" } : { transform: "translateY(26px) scale(.96)", opacity: "0" });
    if (spot && from.dataset.melt !== undefined) {
      around((node) => {
        put(node, { opacity: "0" });
        glide(node, {}, { ms: 240, delay: 60, ease: "linear" });
      });
    }
    glide(ground.current, {}, { ms: 180, ease: "linear" });
    glide(bar.current, {}, { ms: 380, delay: 110 });
    glide(dock.current, {}, { ms: 460, delay: 30 });
    glide(flyer.current, {}, { ms: 480, fade: [80, 0] }).then(() => pair && setBoth(true));
  }, [lay]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    if (both) leaves.forEach(look);
  }, [both]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- from one to the other ----------
  /** `speed`: the finger's, in points a millisecond. */
  const goTo = (next, speed = 0) => {
    const { lay: now, at: here } = live.current;
    if (!now) return;
    const node = track.current;
    const far = Math.abs(new DOMMatrix(getComputedStyle(node).transform).m41 + next * now.span);
    // It goes on as fast as the finger left it, and comes to rest softly.
    const ms = Math.round(Math.min(460, Math.max(260, speed ? (far / Math.max(0.5, Math.abs(speed))) * 2.6 : 420)));
    glide(node, { transform: slide(-next * now.span) }, { ms, ease: GO });
    glide(thumb.current, { transform: `translateX(${next * 100}%)` }, { ms, ease: GO });
    if (next === here) return;
    haptic("selection");
    leaves[here].save();
    live.current.at = next;
    setAt(next);
    setBox(null);
    setSay("");
  };
  const turn = (next) => {
    if (next === at || !leaves[next] || step !== "draw" || busy || pen.busy) return;
    setBoth(true);
    goTo(next);
  };
  const drag = useRef(null); // { id, x, y, from, axis, seen: [[t, x], …] }
  const canSlide = () => pair && !drag.current && !finger.current && live.current.step === "draw" && !live.current.busy && !live.current.box && live.current.lay;
  const grab = (event) => {
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, axis: null, seen: [[event.timeStamp, event.clientX]] };
  };
  const slideDown = (event) => {
    if (!canSlide() || (event.pointerType === "mouse" && event.button !== 0) || event.target.closest(".easel__touch, .artbox, .artbox__veil")) return;
    grab(event);
  };
  const slideMove = (event) => {
    const now = drag.current;
    if (now?.id !== event.pointerId) return;
    const [mx, my] = [event.clientX - now.x, event.clientY - now.y];
    if (!now.axis) {
      if (Math.hypot(mx, my) < 7) return;
      if (Math.abs(mx) < Math.abs(my)) return void (drag.current = null);
      now.axis = "x";
      now.from = new DOMMatrix(getComputedStyle(track.current).transform).m41;
      now.x = event.clientX;
      root.current.setPointerCapture?.(event.pointerId);
      if (!live.current.both) setBoth(true);
      return;
    }
    now.seen = [...now.seen.slice(-11), [event.timeStamp, event.clientX]];
    const { span } = live.current.lay;
    const free = now.from + mx;
    const x = free > 0 ? free * 0.28 : free < -span ? -span + (free + span) * 0.28 : free;
    put(track.current, { transform: slide(x) });
    put(thumb.current, { transform: `translateX(${Math.min(104, Math.max(-4, (-x / span) * 100))}%)` });
  };
  const slideUp = (event) => {
    const now = drag.current;
    if (now?.id !== event.pointerId) return;
    drag.current = null;
    if (!now.axis) return;
    // As fast as in its last tenth of a second; or, without any hurry, a third of the way.
    const last = now.seen.at(-1);
    const first = now.seen.find(([t]) => last[0] - t < 100) ?? last;
    const speed = event.timeStamp - last[0] > 90 ? 0 : (last[1] - first[1]) / Math.max(16, last[0] - first[0]);
    const { lay: { span }, at: here } = live.current;
    const gone = -new DOMMatrix(getComputedStyle(track.current).transform).m41 / span - here;
    const step = Math.abs(speed) > 0.3 ? (Math.sign(speed) === -Math.sign(gone) ? Math.sign(gone) : 0) : Math.abs(gone) > 0.33 ? Math.sign(gone) : 0;
    goTo(Math.min(leaves.length - 1, Math.max(0, here + step)), speed);
  };
  // Once, the first time: the other page looks round the corner, so one knows it's there.
  useEffect(() => {
    if (!both || !pair || prefersLessMotion() || readFlag("two-pages")) return undefined;
    const timer = setTimeout(async () => {
      const { lay: now, at: here } = live.current;
      if (!canSlide() || !now) return;
      writeFlag("two-pages");
      const way = here ? 1 : -1;
      const there = await glide(track.current, { transform: slide(-here * now.span + way * 64) }, { ms: 420, ease: MOVE });
      if (there && !drag.current) glide(track.current, { transform: slide(-live.current.at * now.span) }, { ms: 520, ease: GO });
    }, 700);
    return () => clearTimeout(timer);
  }, [both]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- the way out ----------
  const save = () => leaves.forEach((each) => each.save());
  /** Everything goes back into the page's or the phone's place, then `onClose(result)`. */
  const leave = async (result = null) => {
    if (live.current.leaving) return;
    live.current.leaving = true;
    const here = live.current.leaves[live.current.at];
    const target = here.kind === "card" ? "phone" : "page";
    setStep("leaving");
    setBox(null);
    const words = result && farewell?.(result);
    onAway?.(target, result);
    save();
    const how = { ms: 440, ease: MOVE };
    glide(bar.current, { opacity: "0", transform: "translateY(-14px)" }, { ms: 200, ease: LEAVE });
    glide(dock.current, { transform: "translateY(104%)" }, { ms: 280, ease: LEAVE });
    if (words) {
      // Nothing beneath to land on: it's said here, and it flies off to them.
      setSay(words);
      await new Promise((go) => setTimeout(go, 900));
      glide(ground.current, { opacity: "0" }, { ms: 300, ease: "linear", delay: 160 });
      await glide(flyer.current, prefersLessMotion() ? { opacity: "0" } : { transform: "translateY(-58vh) scale(.42) rotate(5deg)", opacity: "0" }, { ms: 420, ease: LEAVE, fade: [200, 220] });
      return onClose(result);
    }
    // The page beneath draws what's there now, so what flies lands on its like.
    await new Promise((go) => requestAnimationFrame(() => requestAnimationFrame(go)));
    const place = spots[target]?.(result);
    const spot = prefersLessMotion() ? null : spotOf(place);
    if (spot && place.dataset.melt !== undefined) around((node) => glide(node, { opacity: "0" }, { ms: 220, delay: 130, ease: "linear" }));
    glide(ground.current, { opacity: "0" }, { ms: 300, ease: "linear", delay: spot ? 120 : 0 });
    if (spot) await glide(flyer.current, { transform: onto(spot, restOf(here)) }, how);
    else await glide(flyer.current, { transform: "translateY(30px) scale(.96)", opacity: "0" }, { ms: 260, ease: LEAVE });
    return onClose(result);
  };
  const close = () => leave();
  useImperativeHandle(ref, () => ({ close }));

  useEffect(() => {
    const timer = setTimeout(boxCode, 600);
    return () => clearTimeout(timer);
  }, []);

  // The rest of the app holds still, and the iPhone's edge swipe doesn't take a long line for "back".
  useEffect(() => {
    const html = document.documentElement;
    const swipe = (enabled) => window.webkit?.messageHandlers?.appSwipeBack?.postMessage(enabled);
    html.classList.add("easel-open");
    swipe(false);
    const before = document.activeElement;
    root.current?.focus({ preventScroll: true });
    return () => {
      html.classList.remove("easel-open");
      swipe(true);
      before?.focus?.({ preventScroll: true });
    };
  }, []);

  // ---------- the finger ----------
  const finger = useRef(null);
  const unit = (event, rect, win) => [((event.clientX - rect.left) / rect.width) * win.w + win.x, ((event.clientY - rect.top) / rect.height) * win.h + win.y, event.timeStamp || performance.now()];
  const down = (event) => {
    // A second finger, as soon as the first: both were for the pages, not for the paper.
    if (finger.current && pair && event.pointerType === "touch" && event.timeStamp - finger.current.since < 220) {
      finger.current = null;
      pen.cancel();
      return grab(event);
    }
    const area = live.current.lay?.[nameOf(leaf)];
    if (finger.current || drag.current || busy || step !== "draw" || !area || (event.pointerType === "mouse" && event.button !== 0)) return undefined;
    const base = stageRef.current.getBoundingClientRect();
    const rect = { left: base.left + area.ink.x, top: base.top + area.ink.y, width: area.ink.w, height: area.ink.h };
    const point = unit(event, rect, area.win);
    // In the card a line stops at its edge (half a line's width inside it; the rubber may go right up to it).
    let gate = null;
    if (onCard) {
      const inside = cardWindow(phoneWindow(card.aspect, card.tall), card.tall);
      const half = kit.tool === "eraser" ? 0 : Math.min(kit.size, PENS[1]) / 2;
      gate = inkGate({ x: inside.x + half, y: inside.y + half, w: inside.w - half * 2, h: inside.h - half * 2 }, { begin: (first) => pen.begin(first, first[2], kit), move: pen.move, end: pen.end });
      gate.begin(point);
    } else if (!pen.begin(point, point[2], kit)) return undefined;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    finger.current = { id: event.pointerId, rect, win: area.win, gate, pen, since: event.timeStamp };
    leaf.touch();
    if (box) setBox(null);
    return undefined;
  };
  const move = (event) => {
    if (finger.current?.id !== event.pointerId) return;
    const { rect, win, gate, pen: hand } = finger.current;
    const seen = event.nativeEvent.getCoalescedEvents?.() ?? [];
    const next = event.nativeEvent.getPredictedEvents?.() ?? [];
    (gate ?? hand).move((seen.length ? seen : [event.nativeEvent]).map((each) => unit(each, rect, win)), next.slice(0, 2).map((each) => unit(each, rect, win)));
  };
  const up = (event) => {
    if (finger.current?.id !== event.pointerId) return;
    const { gate, pen: hand } = finger.current;
    finger.current = null;
    (gate ?? hand).end(event.timeStamp || performance.now());
    afterStroke?.(hand);
  };
  const cancel = (event) => {
    if (finger.current?.id !== event.pointerId) return;
    finger.current.pen.cancel();
    finger.current = null;
  };

  // ---------- the tools ----------
  const hush = useRef(0);
  const tell = useCallback((words) => {
    setSay(words);
    clearTimeout(hush.current);
    hush.current = setTimeout(() => setSay(""), 3000);
  }, []);
  useEffect(() => () => clearTimeout(hush.current), []);
  const hold = (change) => {
    leaf.setKit((held) => ({ ...held, ...change }));
    haptic("selection");
  };
  const paint = (color) => {
    // Cream on a light page wouldn't show: the night paper comes under it, if there's nothing on the page yet.
    if (color === CREAM && !onCard && !history.count && !answer) leaf.setPaper("night");
    hold({ color, ...(kit.tool === "eraser" ? { tool: kit.brush } : {}) });
  };
  const thick = Math.abs(kit.size - PENS[1]) < Math.abs(kit.size - PENS[0]) ? 1 : 0;
  const rubbing = kit.tool === "eraser";
  const fresh = () => {
    pen.clear();
    setBox(null);
    tell("a fresh page. undo brings the other one back");
  };
  useEffect(() => {
    if (!paints?.length || !pair) return;
    sheet.setKit((held) => ({ ...held, custom: [...new Set([...paints, ...held.custom])].slice(0, 18), color: paints[0], tool: held.tool === "eraser" ? held.brush : held.tool }));
    tell("your colour-club paints are here ♡");
    onPaints?.();
  }, [paints?.join()]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- where it goes: the page says it ----------
  async function sendIt() {
    const { aspect, tall } = leaf;
    const win = onCard ? phoneWindow(aspect, tall) : noteWindow(aspect);
    const { strokes } = toInk(onCard ? intoCard(pen.strokes, cardWindow(win, tall)) : pen.strokes, win);
    if (!strokes.length) return tell("draw something first ♡");
    setBusy(true);
    const under = answer && !onCard ? [...answer.drawing.under, ...answer.drawing.strokes] : onCard ? below : null;
    const went = await send(strokes, { ...(onCard ? { on: "lock", h: tall, under } : { paper: leaf.paper, under }), back: answer?.id ?? null }).catch((error) => ({ error: error?.message || "that didn’t go. try again?" }));
    if (went.error) {
      setBusy(false);
      return tell(went.error);
    }
    haptic("success");
    return leave({ kind: onCard ? "phone" : "note", id: went.id, sent: went.sent, back: leaf.gone(), paper: leaf.paper, under: under ?? [], on: onCard ? "lock" : null, strokes, tall });
  }
  async function keepIt() {
    setBusy(true);
    try {
      const { aspect, paper } = sheet;
      const canvas = document.createElement("canvas");
      paintGround(canvas, paper, 1600);
      const over = document.createElement("canvas"); // the rubber takes ink, never the paper
      Object.assign(over, { width: canvas.width, height: canvas.height });
      paintPlane(over.getContext("2d"), visible(pen.strokes), pageWindow(aspect), 1600 / WIDE);
      const ctx = canvas.getContext("2d");
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(over, 0, 0);
      over.width = 0;
      const [width, height] = [canvas.width, canvas.height];
      const blob = await new Promise((made) => canvas.toBlob(made, "image/png"));
      canvas.width = 0;
      if (!blob) throw new Error("the page couldn’t be made into a picture. try again?");
      const { strokes, simpler } = toInk(pen.strokes, pageWindow(aspect));
      const { id } = await keep({ file: new File([blob], `ilov3u-doodle-${Date.now()}.png`, { type: "image/png" }), width, height, ink: { h: Math.round(PAGE * aspect), paper, strokes, plain: !simpler } });
      haptic("success");
      sheet.gone();
      return leave({ kind: "book", id, page: { drawing: { strokes: pen.strokes }, aspect, paper, place: "page" } });
    } catch (error) {
      setBusy(false);
      return tell(error?.message || "that didn’t keep. try again?");
    }
  }
  const finish = () => {
    if (busy) return undefined;
    if (!visible(pen.strokes).length) return tell("draw something first ♡");
    return leaf.kind === "book" ? keepIt() : sendIt();
  };
  const keys = (event) => {
    if (event.key === "Escape") return box ? setBox(null) : close();
    if (step !== "draw") return undefined;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
      event.preventDefault();
      if (event.shiftKey) pen.redo();
      else pen.undo();
    }
    return undefined;
  };

  const rich = leaf.kind === "book";
  const special = rich && (isShape(kit.tool) || !["ink", "eraser"].includes(kit.tool) || kit.mirror);
  const touchOf = (each, area) => {
    const more = each.kind === "card" ? 14 : 0; // a touch that just missed the card begins at its edge
    const handlers = each === leaf ? { onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: cancel, onLostPointerCapture: up } : {};
    return <div className="easel__touch" style={{ left: area.ink.x - more, top: area.ink.y - more, width: area.ink.w + more * 2, height: area.ink.h + more * 2 }} role="img" aria-label={each.kind === "card" ? `the card on ${name}’s lock screen: draw with your finger` : "your page: draw with your finger"} {...handlers} onContextMenu={(event) => event.preventDefault()} />;
  };
  const boxOf = ({ x, y, w, h }) => ({ left: x, top: y, width: w, height: h });
  return createPortal(
    <div ref={root} className="easel" data-slot={slot} data-leaf={leaf.kind} data-cards={pair || alone === "card" ? "" : undefined} data-step={step} role="dialog" aria-modal="true" aria-label={answer ? `draw back to ${name}` : "a page to draw on"} tabIndex={-1} onKeyDown={keys} onPointerDown={slideDown} onPointerMove={slideMove} onPointerUp={slideUp} onPointerCancel={slideUp}>
      <div ref={ground} className="easel__ground" aria-hidden="true" />
      <header ref={bar} className="easel__bar" inert={step !== "draw"}>
        <button type="button" className="easel__round" aria-label="Close" onClick={close}>
          <CloseMark />
        </button>
        {pair ? (
          <div className="easel__places" role="radiogroup" aria-label="what to draw on">
            <i ref={thumb} aria-hidden="true" />
            {[["card", CardMark], ["doodle", PageMark]].map(([words, Mark], i) => (
              <button key={words} type="button" role="radio" aria-checked={at === i} onClick={() => turn(i)}>
                <Mark />
                <span>{words}</span>
              </button>
            ))}
          </div>
        ) : (
          <h1 className="easel__title">{answer ? "draw back" : alone === "note" ? "a little note" : `a card for ${name}`}</h1>
        )}
        <button type="button" className="easel__done" aria-busy={busy} disabled={busy || !history.count} onClick={finish}>
          {rich ? "keep" : "send"}
        </button>
      </header>

      <div ref={stageRef} className="easel__stage">
        {lay && (
          <div ref={flyer} className="easel__flyer" style={{ transformOrigin: `${lay[nameOf(leaf)].body.x + lay[nameOf(leaf)].body.w / 2}px ${lay[nameOf(leaf)].body.y + lay[nameOf(leaf)].body.h / 2}px` }}>
            <div ref={track} className="easel__track">
              {leaves.map((each, i) => {
                if (each !== leaf && !both) return null;
                const which = nameOf(each);
                const area = lay[which];
                const here = each === leaf;
                return (
                  <section key={which} className="easel__leaf" data-kind={each.kind} data-here={here ? "" : undefined} style={{ left: i * lay.span }} inert={!here}>
                    {which === "card" ? (
                      <div className="easel__phone" style={{ left: area.body.x, top: area.body.y, width: area.body.w }}>
                        <Phone which="lock" screen={given} tz={tz} tall={each.tall} style={{ "--clock-at": `${area.clock}px` }}>
                          <i className="easel__card" style={{ left: area.ink.x - area.glass.x, top: area.ink.y - area.glass.y, width: area.ink.w, height: area.ink.h }} />
                          {below?.length > 0 && <InkCanvas strokes={below} h={each.tall} edge />}
                        </Phone>
                      </div>
                    ) : (
                      <div className="easel__paper" style={boxOf(area.body)}>
                        <canvas ref={paperCanvas} aria-hidden="true" />
                        {each.kind === "note" && <span className="easel__washi" data-by={answer ? "them" : "me"} aria-hidden="true" />}
                      </div>
                    )}
                    <canvas ref={inks[which]} className="easel__ink" style={boxOf(area.ink)} aria-hidden="true" />
                    <p className="easel__hint" data-gone={each.blank && !answer && !again ? undefined : ""} data-dark={(which === "card" ? given?.tone !== "light" : each.paper === "night") ? "" : undefined} style={boxOf(area.ink)} aria-hidden="true">
                      {which === "card" ? drawHere({ doors, name, quiet }) : each.kind === "book" ? "a flower? a tiny cat?" : "draw them something"}
                    </p>
                    {touchOf(each, area)}
                    {which === "card" && askWallpaper && !given && step === "draw" && (
                      <div className="easel__above" style={{ left: area.ink.x, width: area.ink.w, bottom: room.h - area.ink.y }}>
                        <AskWallpaper name={name} there={each.blank} ask={askWallpaper} />
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div ref={dock} className="easel__dock" inert={step !== "draw"}>
        <div className="easel__tools">
          <div className="easel__pair">
            <button type="button" className="easel__tool" aria-label="Undo" disabled={!history.canUndo} onClick={() => (pen.undo(), haptic("light"))}>
              <UndoMark />
            </button>
            <button type="button" className="easel__tool" aria-label="Redo" disabled={!history.canRedo} onClick={() => (pen.redo(), haptic("light"))}>
              <UndoMark flip />
            </button>
          </div>
          <div className="easel__pair easel__pens" role="radiogroup" aria-label="pen">
            {["fine pen", "soft pen"].map((label, i) => (
              <button key={label} type="button" role="radio" className="easel__tool" style={rubbing ? undefined : { color: lightInk(kit.color) ? "#b59a7c" : kit.color }} aria-label={label} aria-checked={!rubbing && !isShape(kit.tool) && thick === i} onClick={() => hold({ size: PENS[i], ...(rubbing || isShape(kit.tool) ? { tool: kit.brush } : {}) })}>
                <PenMark soft={i === 1} />
              </button>
            ))}
            <button type="button" role="radio" className="easel__tool" aria-label="rubber" aria-checked={rubbing} onClick={() => hold({ tool: "eraser", ...(kit.size < PENS[1] ? { size: PENS[1] } : {}) })}>
              <Rubber />
            </button>
          </div>
          <button type="button" className="easel__tool easel__more" aria-label={rich ? "more brushes, shapes and papers" : "more"} aria-expanded={Boolean(box)} data-on={special ? "" : undefined} onClick={() => (setBox((is) => (is ? null : "all")), haptic("light"))}>
            <MoreMark />
          </button>
        </div>
        <Pencils colour={rubbing ? null : kit.color} onPick={paint}>
          {rich && (
            <button type="button" className="cp__pencil" data-on={!INKS.includes(kit.color) && !rubbing ? "" : undefined} aria-label="every paint, and mixing" onClick={() => (setBox((is) => (is === "paints" ? null : "paints")), haptic("light"))}>
              <span>
                <Paintbox />
              </span>
            </button>
          )}
        </Pencils>
      </div>

      <Suspense fallback={null}>
        {(box || boxed) && <ArtBox open={box} rich={rich} onPhone={onCard} note={leaf.kind === "note"} kit={kit} paper={leaf.paper} canClear={history.count > 0} onKit={hold} onPaint={paint} onPaper={(key) => (leaf.setPaper(key), haptic("light"))} onFresh={fresh} onTell={tell} onClose={() => setBox(null)} />}
      </Suspense>
      <p className="easel__say" role="status" data-shown={say ? "" : undefined}>
        {say}
      </p>
    </div>,
    document.body,
  );
}

/** On the plain paper of a phone nobody has seen: may I have your wallpaper? One tap, and the wish is with them. The canvas never waits for it: it goes as soon as they draw. */
function AskWallpaper({ name, there, ask }) {
  const [asked, setAsked] = useState(false);
  const go = async () => {
    haptic("light");
    setAsked("going");
    setAsked((await ask()) ? "asked" : false);
  };
  return (
    <button type="button" className="easel__may" data-there={there ? "" : undefined} inert={!there} disabled={Boolean(asked)} onClick={go}>
      <span role="status">{asked === "asked" ? "asked ♡" : `ask for ${name}’s wallpaper`}</span>
    </button>
  );
}
