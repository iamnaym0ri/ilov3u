// The one canvas (round 3; two pages since round 5): the card that lands on their lock screen, and beside it a page of our
// sketchbook. A finger anywhere but on the paper slides from one to the other, and so do their two names at the top;
// each has its own drawing and its own pencils. It opens out of what was tapped (the open book's page, the little phone),
// takes ink from its first frame, keeps what's half drawn, and goes back into the place it's for.
// Two fingers bring the page closer (useLens.js, lens.js); what fingers and the pencil do is in hand.js, what they draw in
// pen.js, the pencil case in Dock.jsx and its little sheets in ArtBox.jsx.
// Their lock screen fills the canvas at its real size, and one draws in the card itself (request 574, draw/lockFrame.js);
// on it lies their real wallpaper when they gave it (round 4), else paper with one tap to ask for it.
//
// Used by the play page (PlaySection: ?sketchbook=1, ?paint=) and as a page of its own, before anything else of the app
// (world/draw/DrawPage.jsx: a widget, the Control, the chat's "draw"): so nothing heavy is imported here.
import { Suspense, lazy, memo, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { haptic } from "../../lib/native.js";
import { prefersLessMotion } from "../../shared/effects.js";
import { clearMissing, pointOut } from "../../shared/missing/missing.js";
import { INKS, PAGE, paintPaper } from "../draw/ink.js";
import { renderPaper } from "../studio/drawingTools.js";
import { isForm, isStamp } from "../studio/forms.js";
import { drawHere } from "../draw/doors.js";
import { LOCK_CARD, lockFrame, underInCard } from "../draw/lockFrame.js";
import { PENS, WIDE, cardWindow, intoCard, noteWindow, pageWindow, phoneWindow, toInk, visible } from "./strokes.js";
import { paintPlane } from "./plane.js";
import { createHand } from "./hand.js";
import { WHOLE, partOf, seenAt, settled } from "./lens.js";
import { useLens } from "./useLens.js";
import { holdDrafts, readFlag, writeFlag } from "./draft.js";
import { GO, LEAVE, MOVE, glide, onto, place as put, spotOf } from "./glide.js";
import { CardMark, CloseMark, PageMark } from "./Colours.jsx";
import Dock, { THINGS } from "./Dock.jsx";
import Held from "./Held.jsx";
import Leaf, { paintFold } from "./Leaf.jsx";
import Phone, { EDGE, phoneTall } from "./Phone.jsx";
import { onPlane, useLeaf } from "./useLeaf.js";
import { rest as standStill } from "../../shared/rest.js";
import "./desk.css";
import "./easel.css";

// Fetched while the first lines are being drawn, so it's there when it's asked for: the little sheets, the paint pot, and what
// makes a clean circle of a rough one.
const boxCode = () => import("./ArtBox.jsx");
const ArtBox = lazy(boxCode);
const more = { guess: null, pour: null };
const guessCode = () => import("./guess.js").then((code) => (more.guess = code.guess));
const pourCode = () => import("./pour.js").then((code) => (more.pour = code.pour));

const CREAM = INKS[6];
/** How thick each tool is until one says otherwise. */
const THICK = { ink: PENS[1], pen: 12, pencil: 16, marker: 22, crayon: 24, eraser: 32 };
const WAXY = new Set(["pencil", "marker", "crayon"]);
const BETWEEN = 64; // the air between the two pages, while one passes the other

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
  const w = Math.floor(Math.min(room.w - 38, (room.h - 30) / aspect, 900));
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
  const papers = { card: useRef(null), sheet: useRef(null) };
  const inks = { card: useRef(null), sheet: useRef(null) };
  const lenses = { card: useRef(null), sheet: useRef(null) };
  const fars = { card: useRef(null), sheet: useRef(null) }; // the whole of it, small, seen only while it moves
  const touches = { card: useRef(null), sheet: useRef(null) };
  const pill = useRef(null);
  const drop = useRef(null);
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
  const rich = leaf.kind === "book";
  const [box, setBox] = useState(null); // the little sheet that's open: null, "tool", "shapes", "stamps", "papers" or "paints"
  const [boxed, setBoxed] = useState(false); // one has been open: from then on it shuts itself
  useEffect(() => {
    if (!box) return;
    setBoxed(true);
    setSay("");
  }, [box]);
  const [known, setKnown] = useState(() => THINGS.filter((thing) => readFlag(`thing-${thing}`)));
  const [step, setStep] = useState("draw"); // "draw" → "leaving"
  const [say, setSay] = useState("");
  const [busy, setBusy] = useState(false);
  // An answer in the card lies on what it answers.
  const below = useMemo(() => (answer?.drawing.on ? underInCard(answer.drawing, card.tall) : null), [answer, card.tall]);

  const room = useRoom(stageRef);
  const lay = useMemo(() => (room?.w ? { card: layCard(room, card.aspect, card.tall), sheet: laySheet(room, sheet.aspect), span: room.w + BETWEEN } : null), [room, card.aspect, card.tall, sheet.aspect]);
  const nameOf = (each) => (each.kind === "card" ? "card" : "sheet");
  const live = useRef({});
  live.current = { ...live.current, lay, room, at, leaves, step, busy, box, both };
  // What lies under the ink and is ink itself: the drawing one answers.
  const beneath = useMemo(
    () => ({
      card: below?.length ? onPlane({ strokes: below, h: card.tall, on: "lock" }, card.aspect, card.tall) : null,
      sheet: answer && !answer.drawing.on ? onPlane({ strokes: [...answer.drawing.under, ...answer.drawing.strokes], h: PAGE, on: null }, 1, PAGE) : null,
    }),
    [below, answer, card.aspect, card.tall],
  );

  // ---------- closer ----------
  const farAt = useRef({ stale: true, timer: 0 });
  const lens = useLens({
    node: () => lenses[nameOf(live.current.leaves[live.current.at])].current,
    moving(on) {
      const which = nameOf(live.current.leaves[live.current.at]);
      if (on) paintFar();
      const node = fars[which].current?.parentElement;
      if (node) node.style.visibility = on && live.current.view.z > 1 ? "visible" : "hidden";
    },
    said(z) {
      const node = pill.current;
      if (!node) return;
      node.toggleAttribute("data-shown", z > 1.060);
      node.inert = z <= 1.060;
      if (z > 1.060) node.firstElementChild.textContent = `${Math.min(6, z).toFixed(1).replace(".0", "")}×`;
    },
  });
  const { view } = lens;
  live.current.view = view;
  /** The parts of each page that are seen: { ink, paper }, each { box, win } (lens.js). */
  const parts = useMemo(() => {
    if (!lay) return null;
    const of = (which) => {
      const now = which === nameOf(leaf) ? view : WHOLE;
      return { ink: partOf(now, lay[which].ink, lay[which].win, room), view: now };
    };
    return { card: of("card"), sheet: of("sheet") };
  }, [lay, room, view, leaf.kind]); // eslint-disable-line react-hooks/exhaustive-deps
  live.current.parts = parts;

  // ---------- painting ----------
  const sharp = Math.min(window.devicePixelRatio || 1, 2.5);
  const sized = (canvas, w, h) => {
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
    return canvas.getContext("2d");
  };
  const look = useCallback(
    (each) => {
      const which = nameOf(each);
      const canvas = inks[which].current;
      const part = live.current.parts?.[which].ink;
      if (!canvas || !part) return;
      const width = Math.round(part.box.w * sharp);
      sized(canvas, width, Math.round(part.box.h * sharp));
      each.pen.mount(canvas);
      each.pen.look({ win: part.win, k: width / part.win.w, edge: which === "card", inked: each.kind !== "book", fence: which === "card" ? cardWindow(phoneWindow(each.aspect, each.tall), each.tall) : null });
    },
    [sharp], // eslint-disable-line react-hooks/exhaustive-deps
  );
  /** The page without what's drawn on it, `win` of it: its paper, and the drawing under one's own. */
  const groundOf = useCallback(
    (ctx, key, width, height, win) => {
      const k = width / win.w;
      if (sheet.kind === "book") renderPaper(ctx, key, width, height, win, WIDE * sheet.aspect);
      else {
        const whole = Object.assign(document.createElement("canvas"), { width: Math.min(1800, Math.round(WIDE * k)), height: Math.min(1800, Math.round(WIDE * k)) });
        paintPaper(whole.getContext("2d"), key, whole.width, whole.height);
        const each = whole.width / WIDE;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(whole, win.x * each, win.y * each, win.w * each, win.h * each, 0, 0, width, height);
        whole.width = 0;
      }
      if (beneath.sheet) paintPlane(ctx, beneath.sheet, win, k);
    },
    [sheet.aspect, sheet.kind, beneath],
  );
  const sheetHere = both || leaf === sheet;
  useLayoutEffect(() => {
    if (!parts) return;
    const paint = (which) => {
      const canvas = papers[which].current;
      if (!canvas) return null;
      const { box: { w, h }, win } = parts[which].ink;
      const width = Math.round(w * sharp);
      return [sized(canvas, width, Math.round(h * sharp)), canvas.width, canvas.height, win, width / win.w];
    };
    const [on, under] = [paint("sheet"), beneath.card && paint("card")];
    if (on) {
      const [ctx, width, height, win, k] = on;
      groundOf(ctx, sheet.paper, width, height, win);
      if (sheet.kind === "book") paintFold(ctx, width, height, win, k);
    }
    if (under) {
      const [ctx, width, height, win, k] = under;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, width, height);
      paintPlane(ctx, beneath.card, win, k, true, false);
    }
  }, [parts, sheet.paper, groundOf, sharp, sheetHere, beneath]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Close up, the whole page once more, small: it's what comes in at the sides while two fingers move it. */
  function paintFar() {
    const { lay: now, parts: seen, leaves: all, at: here, view: near } = live.current;
    clearTimeout(farAt.current.timer);
    if (!now || near.z === 1 || !farAt.current.stale) return;
    farAt.current.stale = false;
    const each = all[here], which = nameOf(each), { ink, win } = now[which];
    const canvas = fars[which].current;
    if (!canvas) return;
    const [width, height] = [Math.round(ink.w * 2), Math.round(ink.h * 2)];
    const ctx = sized(canvas, width, height), k = width / win.w;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (which === "sheet") {
      groundOf(ctx, each.paper, width, height, win);
      if (each.kind === "book") paintFold(ctx, width, height, win, k);
    } else if (beneath.card) paintPlane(ctx, beneath.card, win, k, true, false);
    const over = Object.assign(document.createElement("canvas"), { width, height }); // the rubber takes ink, never the paper
    paintPlane(over.getContext("2d"), visible(each.pen.strokes), win, k, which === "card", each.kind !== "book");
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(over, 0, 0);
    over.width = 0;
    // Where the sharp one lies, this one isn't: in the card they'd be seen through each other.
    if (which === "card") {
      const part = seen.card.ink.win;
      ctx.clearRect((part.x - win.x) * k, (part.y - win.y) * k, part.w * k, part.h * k);
    }
  }
  const farLater = (ms) => {
    farAt.current.stale = true;
    clearTimeout(farAt.current.timer);
    if (live.current.view.z > 1) farAt.current.timer = setTimeout(paintFar, ms);
  };
  useEffect(() => () => clearTimeout(farAt.current.timer), []);
  useEffect(() => farLater(320), [history]); // eslint-disable-line react-hooks/exhaustive-deps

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
  const around = (go) => flyer.current?.querySelectorAll(".easel__leaf[data-here] :is(.easel__phone, .easel__above, .ez-frame)").forEach(go);
  /** The covers of our book: the page comes out of it, and they come after. */
  const covers = (go) => flyer.current?.querySelectorAll(".easel__leaf[data-here] .easel__around").forEach(go);
  // Under the canvas nobody sees the app: once it's covered nothing in it moves, until one goes back.
  const covered = useRef(0);
  const hushBelow = () => {
    clearTimeout(covered.current);
    covered.current = setTimeout(() => {
      if (live.current.leaving) return;
      if (hand.current.busy) return hushBelow();
      holdDrafts(true);
      standStill(document.getElementById("root"), true);
    }, 300);
  };
  const wakeBelow = () => {
    clearTimeout(covered.current);
    holdDrafts(false);
    standStill(document.getElementById("root"), false);
  };
  const opened = useRef(false);
  useLayoutEffect(() => {
    if (!lay) return;
    lens.laid();
    leaves.forEach(look);
    farLater(90);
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
    if (spot && leaves[live.current.at].kind === "book") {
      covers((node) => {
        put(node, { opacity: "0" });
        glide(node, {}, { ms: 200, delay: 200, ease: "linear" });
      });
    }
    glide(ground.current, {}, { ms: 180, ease: "linear" });
    glide(bar.current, {}, { ms: 380, delay: 110 });
    glide(dock.current, {}, { ms: 460, delay: 30 });
    glide(flyer.current, {}, { ms: 480, fade: [80, 0] }).then(() => {
      if (pair) setBoth(true);
      hushBelow();
    });
  }, [parts]); // eslint-disable-line react-hooks/exhaustive-deps
  // Another size (turned round): the whole page again.
  useEffect(() => {
    if (live.current.view.z > 1) lens.rest(WHOLE);
  }, [room]); // eslint-disable-line react-hooks/exhaustive-deps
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
    leaves[here].pen.letGo();
    leaves[here].save();
    live.current.at = next;
    setAt(next);
    setBox(null);
    setSay("");
  };
  const turn = (next) => {
    if (next === at || !leaves[next] || step !== "draw" || busy || hand.current.busy) return;
    setBoth(true);
    whole().then(() => goTo(next));
  };
  const whole = async () => {
    if (lens.seen().z !== 1 || live.current.view.z !== 1) await lens.go(WHOLE, 240);
  };
  const peeking = useRef(false);
  const drag = useRef(null); // { id, x, y, from, axis, seen: [[t, x], …] }
  const canSlide = () => pair && !drag.current && live.current.step === "draw" && !live.current.busy && lens.seen().z === 1 && live.current.lay;
  /** `own`: it began on the bar or the pencil case; one beside the page comes from the hand (hand.js). */
  const grab = (event, own = false) => {
    drag.current = { own, id: event.pointerId, x: event.clientX, y: event.clientY, axis: null, seen: [[event.timeStamp, event.clientX]] };
  };
  const slideDown = (event) => {
    if ((event.pointerType === "mouse" && event.button !== 0) || event.target.closest(".easel__stage, .ez-tin__row, .ez-box") || !canSlide()) return;
    grab(event, true);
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
      if (now.own) root.current.setPointerCapture?.(event.pointerId);
      setBox(null);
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
    if (!now || (event && now.id !== event.pointerId)) return;
    drag.current = null;
    if (!now.axis) return;
    if (!event) return void goTo(live.current.at);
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
      if (!canSlide() || !now || hand.current.busy || live.current.box) return;
      writeFlag("two-pages");
      peeking.current = true;
      const way = here ? 1 : -1;
      const there = await glide(track.current, { transform: slide(-here * now.span + way * 64) }, { ms: 420, ease: MOVE });
      if (there && !drag.current?.axis) await glide(track.current, { transform: slide(-live.current.at * now.span) }, { ms: 520, ease: GO });
      peeking.current = false;
    }, 700);
    return () => clearTimeout(timer);
  }, [both]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- the way out ----------
  const save = () => leaves.forEach((each) => each.save());
  /** Everything goes back into the page's or the phone's place, then `onClose(result)`. */
  const leave = async (result = null) => {
    if (live.current.leaving) return;
    live.current.leaving = true;
    clearMissing();
    wakeBelow();
    leaves.forEach((each) => each.pen.letGo());
    await whole();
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
    if (spot && here.kind === "book") covers((node) => glide(node, { opacity: "0" }, { ms: 160, ease: "linear" }));
    if (spot && place.dataset.melt !== undefined) around((node) => glide(node, { opacity: "0" }, { ms: 220, delay: 130, ease: "linear" }));
    glide(ground.current, { opacity: "0" }, { ms: 300, ease: "linear", delay: spot ? 120 : 0 });
    if (spot) await glide(flyer.current, { transform: onto(spot, restOf(here)) }, how);
    else await glide(flyer.current, { transform: "translateY(30px) scale(.96)", opacity: "0" }, { ms: 260, ease: LEAVE });
    return onClose(result);
  };
  const close = () => leave();
  useImperativeHandle(ref, () => ({ close }));

  useEffect(() => {
    const timer = setTimeout(() => [boxCode, guessCode, pourCode].forEach((get) => get().catch(() => {})), 600);
    return () => (clearTimeout(timer), clearMissing());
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
      wakeBelow();
      swipe(true);
      before?.focus?.({ preventScroll: true });
    };
  }, []);

  // ---------- the hand ----------
  const act = useRef({});
  const stageAt = useRef({ left: 0, top: 0 }); // (asked once a touch: to ask at every move would lay the whole page out each time)
  /** What's in the hand, as the pen takes it. */
  const kitOf = ({ kind, kit: held }) => (kind === "book" && (isForm(held.tool) || held.tool === "fill") && WAXY.has(held.brush) ? { ...held, look: held.brush } : held);
  const now = () => {
    const { lay: area, room: all, parts: seen, leaves: each, at: here, step: going, busy: away } = live.current;
    if (!area || !seen || going !== "draw") return null;
    const page = each[here], which = nameOf(page);
    return {
      pen: page.pen, kit: kitOf(page), rich: page.kind === "book", stage: stageAt.current, view: lens.seen(), can: !away && !drag.current,
      part: partOf(lens.seen(), area[which].ink, area[which].win, all), air: which === "card" ? 14 : 0,
      gate: which === "card" ? cardWindow(phoneWindow(page.aspect, page.tall), page.tall) : null,
    };
  };
  const hand = useRef(null);
  hand.current ??= createHand({
    now,
    slide: { down: (event) => act.current.canSlide() && (act.current.grab(event), true), move: (event) => act.current.slideMove(event), up: (event) => act.current.slideUp(event) },
    onDraw: () => act.current.drew(),
    onDrawn: (one) => act.current.drawn(one),
    onView: (next) => lens.show(next),
    onRest: (next) => act.current.rest(next),
    onPour: (point, there) => act.current.pour(point, there),
    onUndo: () => act.current.undo(),
    onRedo: () => act.current.redo(),
    onClean: () => haptic("light"),
    guess: () => more.guess,
  });
  useEffect(() => () => hand.current.stop(), []);
  const down = (event) => {
    if (event.target.closest("button")) return;
    const { left, top } = stageRef.current.getBoundingClientRect();
    stageAt.current = { left, top };
    lens.halt();
    if (peeking.current) {
      // It was just looking round the corner: under a finger the page lies where it belongs.
      peeking.current = false;
      put(track.current, { transform: slide(-live.current.at * live.current.lay.span) });
    }
    try {
      stageRef.current.setPointerCapture?.(event.pointerId);
    } catch {
      // (It has gone already.)
    }
    hand.current.down(event);
  };
  /** Where two fingers left it: as near as it may be, and softly. Null: the whole page. */
  const rest = (next) => {
    const { lay: area, room: all, leaves: each, at: here } = live.current;
    const to = next ? settled(next, area[nameOf(each[here])].ink, all) : WHOLE;
    lens.go(to, Math.hypot(to.x - lens.seen().x, to.y - lens.seen().y) < 1 && to.z === lens.seen().z ? 0 : 280);
  };
  const pour = async (point, [x, y]) => {
    // The drop falls at once; where the colour runs is worked out as it spreads (a moment, on an old iPad).
    const node = drop.current, still = prefersLessMotion();
    node.style.background = leaf.kit.color;
    node.animate([0.2, 1.700].map((k, i) => ({ transform: `translate3d(${x}px, ${y}px, 0) scale(${still ? 1 : k})`, opacity: i ? 0 : 0.85 })), { duration: 460, easing: "ease-out" });
    await new Promise((next) => requestAnimationFrame(() => setTimeout(next)));
    const fill = more.pour ?? (await pourCode().catch(() => null));
    const { parts: seen, leaves: each, at: here, view: near } = live.current;
    const page = each[here], area = seen[nameOf(page)].ink, held = kitOf(page);
    const inside = nameOf(page) === "card" ? cardWindow(phoneWindow(page.aspect, page.tall), page.tall) : pageWindow(page.aspect);
    const got = fill?.({ strokes: visible(page.pen.strokes), at: point, win: inside, near: near.z > 1 ? area.win : null, mirror: held.mirror });
    if (!got) return tell("tap inside a line you drew, and it’s coloured in");
    page.touch();
    page.pen.add({ tool: "fill", color: held.color, opacity: held.opacity ?? 1, ...(held.look ? { look: held.look } : {}), ...got });
    haptic("light");
    return undefined;
  };
  // What two fingers can do is said once, when somebody has drawn a little.
  const lines = useRef(0);
  const drawn = (one) => {
    lines.current += 1;
    if (lines.current === 3 && !readFlag("two-fingers")) {
      setTimeout(() => {
        if (hand.current.busy || live.current.step !== "draw" || live.current.box) return void (lines.current = 2);
        writeFlag("two-fingers");
        tell("two fingers bring it closer, a tap with two takes a line back", 4600);
      }, 700);
    }
    afterStroke?.(one);
  };

  // ---------- the tools ----------
  const hush = useRef(0);
  const tell = useCallback((words, ms = 3000) => {
    setSay(words);
    clearTimeout(hush.current);
    hush.current = setTimeout(() => setSay(""), ms);
  }, []);
  useEffect(() => () => clearTimeout(hush.current), []);
  const hold = (change) => {
    leaf.setKit((held) => ({ ...held, ...change }));
    haptic("selection");
  };
  /** A tool as it was left: how thick, how strong. */
  const asLeft = (tool) => {
    const { size = tool === "ink" && !rich ? PENS[kit.size > 13 ? 1 : 0] : THICK[tool], opacity = 1 } = (rich || tool === "eraser" ? kit.sizes?.[tool] : null) ?? {};
    return { size, opacity };
  };
  const brushed = () => (kit.tool === "eraser" ? asLeft(kit.brush) : {});
  /** One tap: it's in the hand. One more: its little sheet. */
  const takeTool = (id, nib) => {
    pen.letGo();
    if (kit.tool === id && (nib === null || nib === kit.size)) return setBox(box === "tool" ? null : "tool");
    setBox(null);
    return hold({ tool: id, ...(id === "eraser" ? {} : { brush: id }), ...asLeft(id), ...(nib ? { size: nib } : {}) });
  };
  const learnt = (thing) => {
    if (known.includes(thing)) return;
    writeFlag(`thing-${thing}`);
    setKnown((had) => [...had, thing]);
  };
  const last = useRef({ shapes: "heart", stamps: "kitten" });
  const takeThing = (thing) => {
    learnt(thing);
    if (thing === "fill") {
      pen.letGo();
      setBox(null);
      return hold(kit.tool === "fill" ? { tool: kit.brush } : { tool: "fill", ...brushed() });
    }
    const mine = thing === "shapes" ? isForm(kit.tool) && !isStamp(kit.tool) : isStamp(kit.tool);
    if (["shapes", "stamps"].includes(thing) && !mine) {
      pen.letGo();
      hold({ tool: last.current[thing], ...brushed() });
    } else haptic("selection");
    return setBox(box === thing ? null : thing);
  };
  const takeForm = (id) => {
    pen.letGo();
    last.current[isStamp(id) ? "stamps" : "shapes"] = id;
    hold({ tool: id, ...brushed() });
    setBox(null);
  };
  const paint = (color) => {
    // Cream on a light page wouldn't show: the night paper comes under it, if there's nothing on the page yet.
    if (color === CREAM && !onCard && !history.count && !answer) leaf.setPaper("night");
    pen.letGo(); // another colour is for what comes next: a box that's drawn keeps its own
    hold({ color, ...(kit.tool === "eraser" ? { tool: kit.brush, ...brushed() } : {}) });
  };
  /** From a little sheet: how thick, how strong, outline or filled, the mirror. Each tool keeps its own. */
  const change = (what) => {
    leaf.setKit((held) => {
      const tool = held.tool === "eraser" ? "eraser" : held.brush;
      const sizes = "size" in what || "opacity" in what ? { ...held.sizes, [tool]: { size: what.size ?? held.size, opacity: what.opacity ?? held.opacity } } : held.sizes;
      return { ...held, ...what, sizes };
    });
    if (pen.held) {
      const { size, opacity, fill } = what;
      pen.adjust({ ...(size ? { size } : {}), ...(opacity ? { opacity } : {}), ...(fill !== undefined ? { fill } : {}) });
      pen.settle();
    }
  };
  const undo = () => {
    if (!history.canUndo) return;
    pen.undo();
    haptic("light");
  };
  const redo = () => {
    if (!history.canRedo) return;
    pen.redo();
    haptic("light");
  };
  const fresh = () => {
    pen.clear();
    setBox(null);
    tell("a fresh page. undo brings the other one back");
  };
  const drew = () => {
    leaf.touch();
    clearMissing();
    if (live.current.box) setBox(null);
  };
  act.current = { canSlide, grab, slideMove, slideUp, drew, drawn, rest, pour, undo, redo, takeTool, takeThing, paint };
  const [dockActs] = useState(() => ({ onUndo: () => act.current.undo(), onRedo: () => act.current.redo(), onTool: (id, nib) => act.current.takeTool(id, nib), onThing: (name) => act.current.takeThing(name), onColour: (colour) => act.current.paint(colour) }));
  useEffect(() => {
    if (!paints?.length || !pair) return;
    sheet.setKit((held) => ({ ...held, custom: [...new Set([...paints, ...held.custom])].slice(0, 18), color: paints[0], tool: held.tool === "eraser" ? held.brush : held.tool }));
    tell("your colour-club paints are here ♡");
    onPaints?.();
  }, [paints?.join()]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- where it goes: the page says it ----------
  /** Nothing on it: the page itself shows where it's missing (shared/missing). */
  function nothingYet() {
    setBox(null);
    setSay("");
    pointOut([{ at: () => touches[nameOf(leaf)].current, say: "a drawing" }], { so: leaf.kind === "book" ? "it’s in our book" : "it can go" });
  }
  async function sendIt() {
    const { aspect, tall } = leaf;
    const win = onCard ? phoneWindow(aspect, tall) : noteWindow(aspect);
    const { strokes } = toInk(onCard ? intoCard(pen.strokes, cardWindow(win, tall)) : pen.strokes, win);
    if (!strokes.length) return nothingYet();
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
      // Drawn close up, it's kept larger, so what's small on it is still there.
      const wide = visible(pen.strokes).some((stroke) => stroke.z) ? 2400 : 1600;
      const canvas = Object.assign(document.createElement("canvas"), { width: wide, height: Math.round(wide * aspect) });
      const ctx = canvas.getContext("2d");
      groundOf(ctx, paper, canvas.width, canvas.height, pageWindow(aspect));
      const over = document.createElement("canvas"); // the rubber takes ink, never the paper
      Object.assign(over, { width: canvas.width, height: canvas.height });
      paintPlane(over.getContext("2d"), visible(pen.strokes), pageWindow(aspect), wide / WIDE);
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
    pen.letGo();
    if (!visible(pen.strokes).some((stroke) => stroke.tool !== "eraser")) return nothingYet();
    setBox(null);
    return leaf.kind === "book" ? keepIt() : sendIt();
  };
  const keys = (event) => {
    if (event.key === "Escape") return box ? setBox(null) : close();
    if (step !== "draw") return undefined;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
      event.preventDefault();
      if (event.shiftKey) redo();
      else undo();
    }
    return undefined;
  };

  const boxOf = ({ x, y, w, h }) => ({ left: x, top: y, width: w, height: h });
  return createPortal(
    <div ref={root} className="easel dk" data-slot={slot} data-leaf={leaf.kind} data-cards={pair || alone === "card" ? "" : undefined} data-step={step} role="dialog" aria-modal="true" aria-label={answer ? `draw back to ${name}` : "a page to draw on"} tabIndex={-1} onKeyDown={keys} onPointerDown={slideDown} onPointerMove={(event) => drag.current?.own && slideMove(event)} onPointerUp={(event) => drag.current?.own && slideUp(event)} onPointerCancel={(event) => drag.current?.own && slideUp(event)}>
      <div ref={ground} className="easel__ground dk-cloth" aria-hidden="true" />
      <header ref={bar} className="easel__bar" inert={step !== "draw"}>
        <i className="easel__under dk-cloth" aria-hidden="true" />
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
        <button type="button" className="easel__done" aria-busy={busy} onClick={finish}>
          {rich ? "keep" : "send"}
        </button>
      </header>

      <div ref={stageRef} className="easel__stage" onPointerDown={down} onPointerMove={(event) => hand.current.move(event)} onPointerUp={(event) => hand.current.up(event)} onPointerCancel={(event) => hand.current.cancel(event)} onContextMenu={(event) => event.preventDefault()}>
        {lay && (
          <div ref={flyer} className="easel__flyer" style={{ transformOrigin: `${lay[nameOf(leaf)].body.x + lay[nameOf(leaf)].body.w / 2}px ${lay[nameOf(leaf)].body.y + lay[nameOf(leaf)].body.h / 2}px` }}>
            <div ref={track} className="easel__track">
              {leaves.map((each, i) => {
                if (each !== leaf && !both) return null;
                const which = nameOf(each);
                const area = lay[which];
                const here = each === leaf;
                const { ink, view: near } = parts[which];
                const inkBox = boxOf(ink.box);
                return (
                  <section key={which} className="easel__leaf" data-kind={each.kind} data-here={here ? "" : undefined} style={{ left: i * lay.span }} inert={!here}>
                    <div ref={lenses[which]} className="ez-lens">
                      {which === "card" && <TheirPhone area={area} view={near} screen={given} tz={tz} tall={each.tall} />}
                      {near.z > 1 && (
                        <div className="ez-far" style={{ transform: `translate(${near.x}px, ${near.y}px) scale(${near.z})` }} aria-hidden="true">
                          {each.kind === "book" && <Leaf page={area.body} room={room} view={WHOLE} name="far" />}
                          <canvas ref={fars[which]} style={boxOf(area.ink)} />
                        </div>
                      )}
                      {each.kind === "book" && <Leaf page={area.body} room={room} view={near} />}
                      {which === "sheet" ? (
                        <div className="easel__paper" data-kind={each.kind} data-near={near.z > 1 ? "" : undefined} style={inkBox}>
                          <canvas ref={papers.sheet} aria-hidden="true" />
                          {each.kind === "note" && near.z === 1 && <span className="easel__washi" data-by={answer ? "them" : "me"} aria-hidden="true" />}
                        </div>
                      ) : (
                        beneath.card && <canvas ref={papers.card} className="easel__ink" style={inkBox} aria-hidden="true" />
                      )}
                      <canvas ref={inks[which]} className="easel__ink" style={inkBox} aria-hidden="true" />
                      {which === "card" && <i className="ez-frame" style={{ ...boxOf(seenAt(near, area.ink)), borderRadius: area.ink.w * 0.064 * near.z }} aria-hidden="true" />}
                      {here && rich && kit.mirror && <i className="ez-mirror" style={{ left: seenAt(near, area.body).x + (area.body.w * near.z) / 2, top: ink.box.y, height: ink.box.h }} aria-hidden="true" />}
                      <p className="easel__hint" data-gone={each.blank && !answer && !again && near.z === 1 ? undefined : ""} data-dark={(which === "card" ? given?.tone !== "light" : each.paper === "night") ? "" : undefined} style={boxOf(area.ink)} aria-hidden="true">
                        {which === "card" ? drawHere({ doors, name, quiet }) : each.kind === "book" ? "a flower? a tiny cat?" : "draw them something"}
                      </p>
                      <div ref={touches[which]} className="easel__touch" style={inkBox} role="img" aria-label={which === "card" ? `the card on ${name}’s lock screen: draw with your finger` : "your page: draw with your finger"} />
                      {here && <Held pen={each.pen} part={ink} room={room} />}
                    </div>
                    {which === "card" && askWallpaper && !given && step === "draw" && (
                      <div className="easel__above" style={{ left: area.ink.x, width: area.ink.w, bottom: room.h - area.ink.y }}>
                        <AskWallpaper name={name} there={each.blank && near.z === 1} ask={askWallpaper} />
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          </div>
        )}
        <i ref={drop} className="ez-drop" aria-hidden="true" />
        <button ref={pill} type="button" className="ez-pill" inert={view.z <= 1.060} aria-label="the whole page" onClick={() => lens.go(WHOLE)}>
          <span />
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 3.500V8H3.500M12 16.500V12h4.500M8 8 3 3M12 12l5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        <p className="easel__say" role="status" data-shown={say ? "" : undefined}>
          {say}
        </p>
      </div>

      <div ref={dock} className="easel__dock" inert={step !== "draw"}>
        <Dock rich={rich} held={isStamp(kit.tool) ? "stamp" : isForm(kit.tool) ? "shape" : kit.tool} soft={kit.size > 13} colour={kit.color} custom={kit.custom} canUndo={history.canUndo} canRedo={history.canRedo} sheet={box} known={known} {...dockActs} />
      </div>

      <Suspense fallback={null}>
        {(box || boxed) && <ArtBox open={box} dock={dock} rich={rich} kit={kit} note={leaf.kind === "note"} paper={leaf.paper} canClear={history.count > 0} onKit={change} onForm={takeForm} onPaint={paint} onPaper={(key) => (leaf.setPaper(key), haptic("light"))} onFresh={fresh} onTell={tell} onClose={() => setBox(null)} />}
      </Suspense>
    </div>,
    document.body,
  );
}

/** Their lock screen under the card. It's one picture, laid closer as it is: what's sharp close up is what one draws. */
const TheirPhone = memo(function TheirPhone({ area, view, screen, tz, tall }) {
  const { x, y, w } = area.body;
  return (
    <div className="easel__phone" style={{ left: x, top: y, width: w, transform: view.z === 1 ? "none" : `translate(${x * (view.z - 1) + view.x}px, ${y * (view.z - 1) + view.y}px) scale(${view.z})` }}>
      <Phone which="lock" screen={screen} tz={tz} tall={tall} style={{ "--clock-at": `${area.clock}px` }}>
        <i className="easel__card" style={{ left: area.ink.x - area.glass.x, top: area.ink.y - area.glass.y, width: area.ink.w, height: area.ink.h }} />
      </Phone>
    </div>
  );
});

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
