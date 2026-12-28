// The one canvas (round 3). A page of our book and the partner's phone are the same drawing seen in two places: draw
// first and decide after, or draw right on the glass. It opens out of what was tapped (the open book's page, the
// little phone), takes ink from its first frame, keeps what's half drawn, and goes back into the place it's for.
// Their lock screen fills the canvas at its real size, and one draws in the card itself (request 574, draw/lockFrame.js);
// or on all of it, when their phone puts drawings on its wallpaper (request 577): then the bar and the tools float over it.
// Their home screen, only when our widget is on it, is the little phone.
// On the phone lies their real wallpaper when they gave it (round 4), else paper with one tap to ask for it; under it one
// line says where the drawing will really land (world/draw/doors.js landing).
//
// Used by the play page (PlaySection: ?sketchbook=1, ?paint=) and as a page of its own, before anything else of the app
// (world/draw/DrawPage.jsx: a widget, the Control, the chat's "draw"): so nothing heavy is imported here.
import { Suspense, lazy, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { haptic, setBarText } from "../../lib/native.js";
import { prefersLessMotion } from "../../shared/effects.js";
import { INKS, PAGE, PAPERS as NOTE_PAPERS, SCREEN_TALL, paintPaper, paintStrokes } from "../draw/ink.js";
import { PAPERS, isShape, renderPaper } from "../studio/drawingTools.js";
import { decodeStroke } from "../../../shared/duo/drawing.js";
import { drawHere, landing } from "../draw/doors.js";
import { LOCK_CARD, inkGate, isFull, lockFrame, underInCard, underOnWhole, wholePage } from "../draw/lockFrame.js";
import { BOOK_PAGE, NOTE_PAGE, PENS, WIDE, cardWindow, fitStrokes, intoCard, nearestInk, noteWindow, pageWindow, phoneWindow, toInk, visible } from "./strokes.js";
import { paintPlane } from "./plane.js";
import { createPen } from "./pen.js";
import InkCanvas from "./InkCanvas.jsx";
import { readDraft, writeDraft } from "./draft.js";
import { LEAVE, MOVE, glide, onto, place as put, spotOf } from "./glide.js";
import { CloseMark, HomeMark, LockMark, MoreMark, PageMark, Paintbox, PenMark, Pencils, PhoneMark, Rubber, UndoMark } from "./Colours.jsx";
import PhoneScreen from "../draw/PhoneScreen.jsx";
import Phone, { EDGE, phoneTall } from "./Phone.jsx";
import "./easel.css";

// Fetched while the first lines are being drawn, so they're there when they're asked for.
const boxCode = () => import("./ArtBox.jsx");
const whereCode = () => import("./Where.jsx");
const ArtBox = lazy(boxCode);
const Where = lazy(whereCode);

const BRUSH = new Set(["ink", "pen", "pencil", "marker", "crayon"]);
const FIRST = { tool: "ink", size: PENS[1], brush: "ink", opacity: 1, mirror: false, fill: true, custom: [] };
/** The love note's paper that comes nearest to a page of the book's. */
const NOTE_OF = { dots: "dots", white: "cream", cream: "cream", lavender: "blush", ruled: "lined", night: "night" };
const CREAM = INKS[6];
const lightInk = (colour) => nearestInk(colour).ink === 6;

/** A drawing that was sent or kept, back under the pencils: its compact strokes on the plane. */
function onPlane({ strokes, h, on }, aspect, tall) {
  const k = WIDE / PAGE;
  const down = on ? phoneWindow(aspect, tall).y + ((tall - h) / 2) * k : 0;
  return strokes.map((stroke) => {
    const { ink, size, gap, points } = decodeStroke(stroke);
    return { tool: "ink", color: INKS[ink] ?? INKS[0], size: PENS[size], opacity: 1, points: points.map(([x, y]) => [x * k, y * k + down, 0.5]), t: points.map(([, , cs]) => cs * 10), gap: gap * 10, done: true };
  });
}

/** A node's inside size, kept current. */
function useRoom(ref) {
  const [room, setRoom] = useState(null);
  useLayoutEffect(() => {
    const node = ref.current;
    // (Hidden for a moment, it has no size: what it had stays.)
    const measure = () => {
      const [w, h] = [node.clientWidth, node.clientHeight];
      // `all`: the whole canvas around it, behind the bar and the tools, from this one's corner.
      const all = { x: -node.offsetLeft, y: -node.offsetTop, w: node.offsetParent?.clientWidth ?? w, h: node.offsetParent?.clientHeight ?? h };
      if (w > 120 && h > 120) setRoom((old) => (old && old.w === w && old.h === h && old.all.h === all.h && old.all.y === all.y ? old : { w, h, all }));
    };
    measure();
    const watcher = new ResizeObserver(measure);
    watcher.observe(node);
    return () => watcher.disconnect();
  }, [ref]);
  return room;
}

/** Their lock screen at its real size, edge to edge: the card low, where the finger works, the clock above it; the rest of it goes on behind the bar and the tools. */
function lockOut(room, tall) {
  const w = Math.min(room.w, 560, (room.h - 40) / 0.76);
  const k = w / PAGE;
  const frame = lockFrame(tall);
  const under = Math.min(64, Math.max(16, (room.h - w * 0.76) * 0.22));
  const x = (room.w - w) / 2;
  const y = room.h - under - (tall - LOCK_CARD.below) * k;
  const edge = (w / (1 - EDGE * 2)) * EDGE;
  const body = { x: x - edge, y: y - edge, w: w + edge * 2 };
  body.h = body.w * phoneTall(tall);
  return { body, card: { x: x + frame.x * k, y: y + frame.y * k, w: frame.w * k, h: frame.h * k }, clock: Math.max(0.114 * tall * k, 18 - y) };
}

/** All of their lock screen, over everything the canvas has. */
function wholeOut(room, tall) {
  const page = wholePage(room.all, tall);
  const edge = (page.w / (1 - EDGE * 2)) * EDGE;
  return { body: { x: page.x + room.all.x - edge, y: page.y + room.all.y - edge, w: page.w + edge * 2, h: page.h + edge * 2 }, edges: page.edges };
}

const LINE = 40; // the room under their phone for where it lands
/** Where the page, the phone and the ink over both lie in the stage, and the moves between the two. */
function layOut(room, aspect, tall, on, full) {
  const w = Math.floor(Math.min(room.w - 32, (room.h - 14) / aspect, 560));
  const page = { w, h: Math.round(w * aspect) };
  page.x = Math.round((room.w - page.w) / 2);
  page.y = Math.round((room.h - page.h) / 2);
  const win = phoneWindow(aspect, tall);
  const lock = on === "lock" ? (full ? wholeOut : lockOut)(room, tall) : null;
  // (At its side there's room for which screen.)
  const body = lock?.body ?? { w: Math.min(Math.min(room.h - 6 - LINE, 780) / phoneTall(tall), room.w - 136) };
  if (!lock) {
    body.h = body.w * phoneTall(tall);
    body.x = (room.w - body.w) / 2;
    body.y = (room.h - LINE - body.h) / 2;
  }
  const edge = body.w * EDGE;
  const glass = { x: body.x + edge, y: body.y + edge, w: body.w - edge * 2, h: body.h - edge * 2 };
  const k = page.w / WIDE;
  // The ink's canvas always covers their whole screen's piece of the plane, at the page's size: small on the phone.
  const ink = { x: page.x, y: page.y + win.y * k, w: page.w, h: win.h * k };
  const small = glass.w / page.w;
  // The whole screen has no phone around it.
  const bare = Boolean(lock && full);
  const [shell, rim] = bare ? [glass, 0] : [body, edge];
  return {
    page,
    body,
    shell,
    edges: Boolean(lock?.edges),
    glass,
    win,
    ink,
    small,
    card: lock?.card ?? null,
    clock: lock?.clock ?? null,
    inkOnPhone: `translate(${glass.x - ink.x}px, ${glass.y - ink.y}px) scale(${small})`,
    pageOnPhone: `translate(${glass.x - page.x}px, ${glass.y - win.y * k * small - page.y}px) scale(${small})`,
    phoneOnPage: `translate(${ink.x - shell.x - rim / small}px, ${ink.y - shell.y - rim / small}px) scale(${1 / small})`,
  };
}

/**
 * `slot`: "book" (our sketchbook), "note" (a love note for the chat) or "back" (the answer to `answer`: { id, mine,
 * drawing }) or "again" (`again`: { strokes, h, on }, one that's drawn already, onto their phone). `start`: { place: "page" | "phone", on }. `from`: the element it opens out of. `spots`: where it goes
 * back into, asked when it does: { page(), phone(), book() } (elements, or null). `phone`: theirs, { name, tz, screens, doors
 * (which are open there), quiet (their quiet hours, now) }. `askWallpaper()`: the wish (lib/screenWish.js), a promise of whether it went.
 * `paints`: colours that came with the address. `bookInside`: what lies in the open book already (Where.jsx). `send(strokes, how)`: puts it on its way: { id, sent }, or { error }.
 * `keep(page)`: into our book: { id }. `onAway(place, done)`: which one is in the air as it closes. `onClose(done)`: it's closed; `done` says what became of the drawing, or null.
 */
export default function Easel({ ref, slot = "book", start = {}, answer = null, again = null, from = null, spots = {}, phone, paints = null, onPaints, bookInside = null, send, keep, askWallpaper = null, onAway, onClose, onReady, afterStroke }) {
  const { name, tz, screens, doors = null, quiet = false } = phone;
  const root = useRef(null);
  const stageRef = useRef(null);
  const flyer = useRef(null);
  const paperRef = useRef(null);
  const paperCanvas = useRef(null);
  const phoneRef = useRef(null);
  const inkRef = useRef(null);
  const ground = useRef(null);
  const bar = useRef(null);
  const dock = useRef(null);
  const where = useRef(null); // Where.jsx, while it asks

  // ---------- what's drawn, and with what: as it was left ----------
  const first = useMemo(() => (again ? null : readDraft(slot, answer?.id ?? null)), []); // eslint-disable-line react-hooks/exhaustive-deps
  const going = first && !first.kept && visible(first.drawing.strokes).length > 0 ? first : null;
  const aspect = going?.aspect ?? (again && !again.on ? again.h / PAGE : slot === "book" || again ? BOOK_PAGE : NOTE_PAGE);
  const [at, setAt] = useState(() => start.place ?? going?.place ?? "page");
  // Their home screen is there to draw on only with our widget on it (their phone says so, perhaps a moment later).
  const homeOpen = Boolean(doors?.widget);
  const wish = useRef(start.on ?? going?.on ?? "lock");
  const [on, setOn] = useState(() => (homeOpen ? wish.current : "lock"));
  const [papers, setPapers] = useState(() => ({
    book: PAPERS[going?.paper] ? going.paper : "dots",
    note: [going?.notePaper, answer?.drawing?.paper].find((key) => NOTE_PAPERS[key]) ?? "cream",
  }));
  const [kit, setKit] = useState(() => {
    const kept = { ...FIRST, ...(first ?? {}) };
    const begin = INKS[(start.place ?? "page") === "phone" || answer?.drawing?.paper === "night" ? 6 : 0];
    // A page just begun starts with the love pen; one that goes on keeps what was in the hand.
    if (!going) return { ...FIRST, size: PENS[first && kept.size <= 13 && first.brush ? 0 : 1], custom: kept.custom ?? [], color: begin };
    return { tool: kept.tool, size: kept.size, brush: BRUSH.has(kept.brush) ? kept.brush : BRUSH.has(kept.tool) ? kept.tool : "ink", opacity: kept.opacity ?? 1, mirror: Boolean(kept.mirror), fill: kept.fill !== false, custom: kept.custom ?? [], color: kept.ink ?? begin };
  });
  const heard = useRef(null);
  const given = screens?.theirs ?? {};
  const [touched, setTouched] = useState(false); // the first touch takes the hint away
  // Their phone decides: all of their lock screen, or the card. What it is when it opens it stays; what their phone says
  // may only come a moment later (a cold start), then the first touch settles it.
  const [full, setFull] = useState(() => isFull(doors));
  const settled = useRef(Boolean(doors));
  const [tucked, setTucked] = useState(false); // the bar and the tools put away, for ink where they lie
  // How tall their screen is may come a moment later; under ink it stays what it was.
  const shape = useRef(null);
  if (!shape.current || (!touched && !going && !again)) {
    const real = (given[on] ?? given.lock ?? given.home)?.tall ?? going?.tall ?? SCREEN_TALL;
    // (The same phone, measured a hair differently: what's half drawn stays where it was.)
    shape.current = going?.tall && Math.abs(going.tall - real) < 30 ? going.tall : real;
  }
  const tall = shape.current;
  const whole = useRef(null); // what was fitted into the card, as it was before: { before, after }
  const fitCard = (hand) => {
    const before = hand.strokes;
    const next = intoCard(before, cardWindow(phoneWindow(aspect, tall), tall));
    if (next === before) return;
    hand.replace(next);
    whole.current = { before, after: hand.strokes };
  };
  const pen = useMemo(() => {
    const made = createPen({ strokes: again ? onPlane(again, aspect, tall) : going?.drawing.strokes, undone: going?.drawing.undone, onChange: (next) => heard.current?.(next) });
    if (at === "phone" && on === "lock" && !full) fitCard(made);
    return made;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  /** Out of the card again with nothing drawn since: as large as it was. */
  const unfitCard = () => {
    if (whole.current && pen.strokes === whole.current.after) pen.replace(whole.current.before);
    whole.current = null;
  };
  const turnTo = (next) => {
    if (at === "phone") next === "lock" && !full ? fitCard(pen) : unfitCard();
    setOn(next);
  };
  const [history, setHistory] = useState(() => pen.history());
  useEffect(() => {
    if (!homeOpen && on === "home") turnTo("lock");
    else if (homeOpen && on === "lock" && wish.current === "home" && !pen.busy && (!pen.strokes.length || pen.strokes === whole.current?.after)) turnTo("home");
  }, [homeOpen]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (settled.current || !doors) return;
    settled.current = true;
    if (!isFull(doors) || touched || pen.busy) return;
    unfitCard();
    setFull(true);
  }, [Boolean(doors)]); // eslint-disable-line react-hooks/exhaustive-deps
  const [box, setBox] = useState(null); // the art box: null, "all" or "paints"
  const [boxed, setBoxed] = useState(false); // it has been open: from then on it shuts itself
  useEffect(() => {
    if (box) setBoxed(true);
  }, [box]);
  const [step, setStep] = useState("draw"); // "draw" → "where" → "leaving"
  const [asked, setAsked] = useState(false); // Where.jsx is up; it stays while everything leaves
  const [say, setSay] = useState("");
  const [busy, setBusy] = useState(false);

  const onPhone = at === "phone";
  const inCard = onPhone && on === "lock" && !full;
  const onWhole = onPhone && on === "lock" && full;
  // An answer on their lock screen lies on what it answers.
  const below = useMemo(() => (answer && (inCard || onWhole) ? (inCard ? underInCard : underOnWhole)(answer.drawing, tall) : null), [answer, inCard, onWhole, tall]);
  const rich = slot === "book" && !onPhone;
  const paperOf = slot === "book" ? "book" : "note";
  const paper = papers[paperOf];

  const room = useRoom(stageRef);
  const lay = useMemo(() => (room?.w ? layOut(room, aspect, tall, on, full) : null), [room, aspect, tall, on, full]);
  const live = useRef({});
  live.current = { ...live.current, kit, lay, at: live.current.moving ?? at, on, papers };

  // ---------- painting ----------
  const sharp = Math.min(window.devicePixelRatio || 1, 2.5);
  const look = useCallback(
    (clip) => {
      const { lay: now } = live.current;
      const canvas = inkRef.current;
      if (!now || !canvas) return;
      const fine = sharp * Math.max(1, now.small);
      const [width, height] = [Math.round(now.ink.w * fine), Math.round(now.ink.h * fine)];
      if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
      pen.look({ win: now.win, k: width / WIDE, clip: clip ? pageWindow(aspect) : null, edge: live.current.at === "phone" });
    },
    [pen, aspect, sharp],
  );
  useEffect(() => () => pen.gone(), [pen]);
  const paintGround = useCallback(
    (canvas, key, width) => {
      const height = Math.round(width * aspect);
      Object.assign(canvas, { width, height });
      const ctx = canvas.getContext("2d");
      if (slot === "book") return renderPaper(ctx, key, width, height);
      paintPaper(ctx, key, width, height);
      if (answer && !answer.drawing.on) paintStrokes(ctx, [...answer.drawing.under, ...answer.drawing.strokes], width);
      return undefined;
    },
    [aspect, slot, answer],
  );
  useLayoutEffect(() => {
    if (lay) paintGround(paperCanvas.current, paper, Math.round(lay.page.w * sharp));
  }, [lay?.page.w, paper, paintGround, sharp]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- the way in, and from one place to the other ----------
  /** The page or the phone as it lies on the screen when nothing moves. */
  const restOf = (which) => {
    const area = which === "phone" ? live.current.lay.body : live.current.lay.page;
    const base = stageRef.current.getBoundingClientRect();
    return { x: base.left + area.x + area.w / 2, y: base.top + area.y + area.h / 2, w: area.w, h: area.h };
  };
  const settle = (which, ms = 0) => {
    const now = live.current.lay;
    const inPhone = which === "phone";
    const how = { ms, ease: MOVE };
    // One is always whole while the other comes or goes: the page lies on the glass and dissolves into it, and back.
    const [early, late] = [[ms * 0.3, 0], [ms * 0.42, ms * 0.5]];
    return Promise.all([
      glide(inkRef.current, { transform: inPhone ? now.inkOnPhone : "none" }, how),
      glide(paperRef.current, { transform: inPhone ? now.pageOnPhone : "none", opacity: inPhone ? "0" : "1" }, { ...how, fade: inPhone ? late : early }),
      glide(phoneRef.current, { transform: inPhone ? "none" : now.phoneOnPage, opacity: inPhone ? "1" : "0" }, { ...how, fade: inPhone ? early : late }),
    ]);
  };
  const opened = useRef(false);
  useLayoutEffect(() => {
    if (!lay) return;
    const which = live.current.at;
    pen.mount(inkRef.current);
    look(which === "page");
    settle(which);
    if (opened.current) return;
    opened.current = true;
    onReady?.();
    const spot = prefersLessMotion() ? null : spotOf(from);
    put(ground.current, { opacity: "0" });
    put(bar.current, { opacity: "0", transform: "translateY(-14px)" });
    put(dock.current, { transform: "translateY(104%)" });
    put(flyer.current, spot ? { transform: onto(spot, restOf(which)), opacity: from.dataset.blank === undefined ? "1" : "0" } : { transform: "translateY(26px) scale(.96)", opacity: "0" });
    glide(ground.current, {}, { ms: 180, ease: "linear" });
    glide(bar.current, {}, { ms: 380, delay: 110 });
    glide(dock.current, {}, { ms: 460, delay: 30 });
    glide(flyer.current, {}, { ms: 480, fade: [80, 0] });
  }, [lay]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- the draft ----------
  const wrote = useRef(0);
  const done = useRef(false); // this drawing has gone where it was going: the next page is a fresh one
  const save = useCallback(
    (tell = false) => {
      clearTimeout(wrote.current);
      if (again) return;
      const { kit: held, at: which, on: screen, papers: under, lay: now } = live.current;
      if (done.current || !visible(pen.strokes).length) {
        if (readDraft(slot, answer?.id ?? null)) writeDraft(slot, { ...first, drawing: { strokes: [], undone: [] }, kept: true, custom: held.custom, size: held.size, aspect }, tell);
        return;
      }
      writeDraft(slot, { ...going, drawing: { strokes: pen.strokes, undone: pen.undone }, aspect, place: which, on: screen, tall: now ? Math.round((now.win.h * PAGE) / WIDE) : SCREEN_TALL, paper: under.book, notePaper: under.note, ink: held.color, tool: held.tool, size: held.size, brush: held.brush, custom: held.custom, opacity: held.opacity, mirror: held.mirror, fill: held.fill, kept: false, ...(answer ? { back: answer.id } : {}) }, tell);
    },
    [pen, slot, aspect], // eslint-disable-line react-hooks/exhaustive-deps
  );
  heard.current = (next) => {
    setHistory(next);
    clearTimeout(wrote.current);
    wrote.current = setTimeout(save, 1200);
  };
  useEffect(() => {
    const now = () => save();
    const hidden = () => document.visibilityState === "hidden" && save();
    window.addEventListener("pagehide", now);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener("pagehide", now);
      document.removeEventListener("visibilitychange", hidden);
      clearTimeout(wrote.current);
    };
  }, [save]);

  // ---------- the way out ----------
  /** Everything goes back into the page's or the phone's place, then `onClose(result)`. `fly(how)`: Where.jsx moves its own. */
  const leave = async (target, result = null, fly = null) => {
    if (live.current.leaving) return;
    live.current.leaving = true;
    setStep("leaving");
    setBox(null);
    onAway?.(target, result);
    save(true);
    // The page beneath draws what's there now, so what flies lands on its like.
    await new Promise((go) => requestAnimationFrame(() => requestAnimationFrame(go)));
    const spot = prefersLessMotion() ? null : spotOf(spots[target]?.(result));
    const how = { ms: 440, ease: MOVE };
    glide(bar.current, { opacity: "0", transform: "translateY(-14px)" }, { ms: 200, ease: LEAVE });
    glide(dock.current, { transform: "translateY(104%)" }, { ms: 280, ease: LEAVE });
    glide(ground.current, { opacity: "0" }, { ms: 300, ease: "linear", delay: spot ? 120 : 0 });
    if (fly) await fly(spot, how);
    else if (spot) await glide(flyer.current, { transform: onto(spot, restOf(live.current.at)) }, how);
    else await glide(flyer.current, { transform: "translateY(30px) scale(.96)", opacity: "0" }, { ms: 260, ease: LEAVE });
    onClose(result);
  };
  const close = () => leave(live.current.at);
  useImperativeHandle(ref, () => ({ close }));

  useEffect(() => {
    const timer = setTimeout(() => (boxCode(), slot === "book" && whereCode()), 600);
    return () => clearTimeout(timer);
  }, [slot]);

  // Their wallpaper is behind this iPhone's own clock then: it stays readable.
  const tone = onWhole ? (given.lock?.tone ?? "dark") : null;
  useEffect(() => {
    if (!tone) return undefined;
    setBarText(tone === "light" ? "light" : "dark");
    return () => setBarText(document.documentElement.dataset.scheme === "dark" ? "dark" : "light");
  }, [tone]);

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
    const { kit: held, lay: now, at: which } = live.current;
    if (finger.current || busy || step !== "draw" || !now || (event.pointerType === "mouse" && event.button !== 0)) return;
    const area = which === "phone" ? now.glass : now.page;
    const base = stageRef.current.getBoundingClientRect();
    const rect = { left: base.left + area.x, top: base.top + area.y, width: area.w, height: area.h };
    const win = which === "phone" ? now.win : pageWindow(aspect);
    const point = unit(event, rect, win);
    // In the card a line stops at its edge (half a line's width inside it; the rubber may go right up to it).
    let gate = null;
    if (which === "phone" && now.card) {
      const box = cardWindow(win, tall);
      const half = held.tool === "eraser" ? 0 : Math.min(held.size, PENS[1]) / 2;
      gate = inkGate({ x: box.x + half, y: box.y + half, w: box.w - half * 2, h: box.h - half * 2 }, { begin: (first) => pen.begin(first, first[2], held), move: pen.move, end: pen.end });
      gate.begin(point);
    } else if (!pen.begin(point, point[2], held)) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    finger.current = { id: event.pointerId, rect, win, gate };
    // (Straight on the node: nothing waits for a render while the finger draws.)
    root.current.dataset.drawing = "";
    if (!touched) setTouched(true);
    if (box) setBox(null);
  };
  const move = (event) => {
    if (finger.current?.id !== event.pointerId) return;
    const { rect, win, gate } = finger.current;
    const seen = event.nativeEvent.getCoalescedEvents?.() ?? [];
    const next = event.nativeEvent.getPredictedEvents?.() ?? [];
    (gate ?? pen).move((seen.length ? seen : [event.nativeEvent]).map((each) => unit(each, rect, win)), next.slice(0, 2).map((each) => unit(each, rect, win)));
  };
  const up = (event) => {
    if (finger.current?.id !== event.pointerId) return;
    const { gate } = finger.current;
    finger.current = null;
    delete root.current.dataset.drawing;
    (gate ?? pen).end(event.timeStamp || performance.now());
    afterStroke?.(pen);
  };
  const cancel = (event) => {
    if (finger.current?.id !== event.pointerId) return;
    finger.current = null;
    delete root.current.dataset.drawing;
    pen.cancel();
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
    setKit((held) => ({ ...held, ...change }));
    haptic("selection");
  };
  const usePaper = (key) => setPapers((old) => ({ ...old, [paperOf]: key }));
  const paint = (color) => {
    // Cream on a light page wouldn't show: the night paper comes under it, if there's nothing on the page yet.
    if (color === CREAM && !onPhone && !history.count && !answer) usePaper("night");
    hold({ color, ...(kit.tool === "eraser" ? { tool: kit.brush } : {}) });
  };
  const thick = Math.abs(kit.size - PENS[1]) < Math.abs(kit.size - PENS[0]) ? 1 : 0;
  const rubbing = kit.tool === "eraser";
  const go = async (next) => {
    if (next === at || step !== "draw" || pen.busy) return;
    haptic("light");
    setBox(null);
    if (next === "page") {
      unfitCard();
      pen.replace(fitStrokes(pen.strokes, pageWindow(aspect)));
      // Light ink from the glass needs a dark page.
      const drawn = visible(pen.strokes).filter((stroke) => stroke.tool !== "eraser");
      if (kit.color === CREAM && (!drawn.length || drawn.some((stroke) => lightInk(stroke.color)))) usePaper("night");
    } else if (!["ink", "eraser"].includes(kit.tool) || !nearestInk(kit.color).exact) {
      // A phone knows the love pen and its seven inks.
      setKit((held) => ({ ...held, tool: "ink", brush: "ink", opacity: 1, mirror: false, size: PENS[thick], color: INKS[nearestInk(held.color).ink] }));
    }
    if (next === "phone" && on === "lock" && !full) fitCard(pen);
    live.current.at = live.current.moving = next;
    setAt(next);
    look(false);
    const there = await settle(next, 440);
    if (there.every(Boolean)) {
      live.current.moving = undefined;
      look(next === "page");
    }
  };
  const fresh = () => {
    pen.clear();
    setBox(null);
    tell("a fresh page. undo brings the other one back");
  };
  useEffect(() => {
    if (!paints?.length) return;
    setKit((held) => ({ ...held, custom: [...new Set([...paints, ...held.custom])].slice(0, 18), color: paints[0], tool: held.tool === "eraser" ? held.brush : held.tool }));
    tell("your colour-club paints are here ♡");
    onPaints?.();
  }, [paints?.join()]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- where it goes ----------
  const strokesFor = (target) => {
    const win = target === "phone" ? phoneWindow(aspect, tall) : noteWindow(aspect);
    return toInk(target === "phone" && inCard ? intoCard(pen.strokes, cardWindow(win, tall)) : pen.strokes, win).strokes;
  };
  /** `target`: "phone", or "note" for the chat. */
  async function sendTo(target, fly) {
    if (busy) return;
    const strokes = strokesFor(target);
    if (!strokes.length) return tell("draw something first ♡");
    setBusy(true);
    const under = answer && !answer.drawing.on ? [...answer.drawing.under, ...answer.drawing.strokes] : below;
    const sheet = slot === "book" ? NOTE_OF[papers.book] : papers.note;
    const gone = await send(strokes, { ...(target === "phone" ? { on, h: tall, under } : { paper: sheet, under }), back: answer?.id ?? null }).catch((error) => ({ error: error?.message || "that didn’t go. try again?" }));
    if (gone.error) {
      setBusy(false);
      return tell(gone.error);
    }
    haptic("success");
    done.current = true;
    return leave(target === "phone" ? "phone" : "page", { kind: target, id: gone.id, sent: gone.sent, paper: sheet, under: under ?? [], on: target === "phone" ? on : null, strokes, tall }, fly);
  }
  async function keepIt(fly) {
    if (busy) return undefined;
    setBusy(true);
    try {
      const canvas = document.createElement("canvas");
      paintGround(canvas, papers.book, 1600);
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
      const { id } = await keep({ file: new File([blob], `ilov3u-doodle-${Date.now()}.png`, { type: "image/png" }), width, height, ink: { h: Math.round(PAGE * aspect), paper: papers.book, strokes, plain: !simpler } });
      haptic("success");
      done.current = true;
      return leave("page", { kind: "book", id, page: { drawing: { strokes: pen.strokes }, aspect, paper: papers.book, place: "page" } }, fly);
    } catch (error) {
      setBusy(false);
      return tell(error?.message || "that didn’t keep. try again?");
    }
  }
  const finish = () => {
    if (!visible(pen.strokes).length) return tell("draw something first ♡");
    if (onPhone) return sendTo("phone");
    if (slot !== "book") return sendTo("note");
    haptic("light");
    setBox(null);
    setAsked(true);
    return setStep("where");
  };
  const keys = (event) => {
    if (event.key === "Escape") return step === "where" ? (where.current ? where.current.back() : (setAsked(false), setStep("draw"))) : box ? setBox(null) : close();
    if (step === "draw" && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
      event.preventDefault();
      if (event.shiftKey) pen.redo();
      else pen.undo();
    }
    return undefined;
  };

  const area = lay && (onPhone ? lay.glass : lay.page);
  const special = rich && (isShape(kit.tool) || !["ink", "eraser"].includes(kit.tool) || kit.mirror);
  const card = inCard ? lay?.card : null;
  const blank = !touched && !history.count;
  const pickScreen = (key) => {
    if (key === on || pen.busy) return;
    wish.current = key;
    turnTo(key);
    haptic("selection");
  };
  const screensPick = homeOpen && (
    <div className="easel__screens" role="radiogroup" aria-label="which screen">
      {[["lock", LockMark], ["home", HomeMark]].map(([key, Mark]) => (
        <button key={key} type="button" role="radio" aria-checked={on === key} aria-label={`${key} screen`} onClick={() => pickScreen(key)}>
          <Mark />
          <span aria-hidden="true">{key}</span>
        </button>
      ))}
    </div>
  );
  const spot = area && { left: area.x, top: area.y, width: area.w, height: area.h };
  return createPortal(
    <div ref={root} className="easel" data-slot={slot} data-place={at} data-card={inCard ? "" : undefined} data-whole={onWhole ? "" : undefined} data-tucked={onWhole && tucked && step === "draw" ? "" : undefined} data-step={step} role="dialog" aria-modal="true" aria-label={answer ? `draw back to ${name}` : "a page to draw on"} tabIndex={-1} onKeyDown={keys}>
      <div ref={ground} className="easel__ground" aria-hidden="true" />
      {asked && (
        <Suspense fallback={null}>
          <Where ref={where} name={name} screen={given.lock ?? null} lands={landing({ on: "lock", doors, name, quiet })} tz={tz} tall={tall} strokes={strokesFor} inside={bookInside} flyer={flyer} rest={() => restOf(live.current.at)} bar={bar} dock={dock} spots={spots} open={step === "where"} busy={busy} onBack={() => (setAsked(false), setStep("draw"))} onBook={keepIt} onPhone={(fly) => sendTo("phone", fly)} onChat={(fly) => sendTo("note", fly)} />
        </Suspense>
      )}
      <header ref={bar} className="easel__bar" inert={step !== "draw"}>
        <button type="button" className="easel__round" aria-label="Close" onClick={close}>
          <CloseMark />
        </button>
        {answer || again ? (
          <h1 className="easel__title">{answer ? "draw back" : `${name}’s phone`}</h1>
        ) : (
          <div className="easel__places" role="radiogroup" aria-label="where to draw" data-at={at}>
            <button type="button" role="radio" aria-checked={!onPhone} onClick={() => go("page")}>
              <PageMark />
              <span>{slot === "book" ? "a page" : "a note"}</span>
            </button>
            <button type="button" role="radio" aria-checked={onPhone} onClick={() => go("phone")}>
              <PhoneMark />
              <span>{name}</span>
              <b>’s phone</b>
            </button>
          </div>
        )}
        <button type="button" className="easel__done" aria-busy={busy} disabled={busy || !history.count} onClick={finish}>
          {onPhone || slot !== "book" ? "send" : "done"}
        </button>
      </header>

      <div ref={stageRef} className="easel__stage">
        {lay && (
          <>
            <div ref={flyer} className="easel__flyer" style={{ transformOrigin: onPhone ? `${lay.body.x + lay.body.w / 2}px ${lay.body.y + lay.body.h / 2}px` : `${lay.page.x + lay.page.w / 2}px ${lay.page.y + lay.page.h / 2}px` }}>
              <div ref={phoneRef} className="easel__phone" style={{ left: lay.shell.x, top: lay.shell.y, width: lay.shell.w }}>
                {full && on === "lock" ? (
                  <span className="easel__page" data-edges={lay.edges ? "" : undefined} style={{ height: lay.shell.h }}>
                    <PhoneScreen which="lock" screen={given.lock} tz={tz} />
                    {below?.length > 0 && <InkCanvas strokes={below} h={tall} edge />}
                  </span>
                ) : (
                <Phone which={on} screen={given[on]} tz={tz} tall={tall} style={lay.clock ? { "--clock-at": `${lay.clock}px` } : undefined}>
                  {inCard && <i className="easel__card" style={{ left: lay.card.x - lay.glass.x, top: lay.card.y - lay.glass.y, width: lay.card.w, height: lay.card.h }} />}
                  {below?.length > 0 && <InkCanvas strokes={below} h={tall} edge />}
                </Phone>
                )}
              </div>
              <div ref={paperRef} className="easel__paper" style={{ left: lay.page.x, top: lay.page.y, width: lay.page.w, height: lay.page.h }}>
                <canvas ref={paperCanvas} aria-hidden="true" />
                {slot !== "book" && !again && <span className="easel__washi" data-by={answer ? "them" : "me"} aria-hidden="true" />}
              </div>
              <canvas ref={inkRef} className="easel__ink" style={{ left: lay.ink.x, top: lay.ink.y, width: lay.ink.w, height: lay.ink.h }} aria-hidden="true" />
              <p className="easel__hint" data-gone={touched || history.count > 0 || (answer && !(onPhone && on === "home")) || again || (onPhone && on === "home" && !given[on]) ? "" : undefined} data-low={onPhone && on === "home" ? "" : undefined} data-dark={onPhone ? (given[on]?.tone === "light" ? undefined : "") : paper === "night" ? "" : undefined} style={onPhone && on === "home" ? { ...spot, paddingBottom: area.h * 0.193 - 12 } : card ? { left: card.x, top: card.y, width: card.w, height: card.h } : spot} aria-hidden="true">
                {onPhone ? (on === "home" ? "between the apps" : drawHere({ doors, name, quiet, full })) : slot === "book" ? "a flower? a tiny cat?" : "draw them something"}
              </p>
            </div>
            <div className="easel__where" data-there={onPhone && on === "home" && step === "draw" ? "" : undefined} inert={!onPhone || on !== "home" || step !== "draw"} style={{ "--side": `${lay.body.x + lay.body.w}px`, "--mid": `${lay.body.y + lay.body.h / 2}px`, "--under": `${lay.body.y + lay.body.h}px` }}>
              {on === "home" && screensPick}
              <p className="easel__lands" role="status">{landing({ on, doors, name, quiet }).words}</p>
            </div>
            <div className="easel__touch" style={spot} role="img" aria-label={onPhone ? `${name}’s ${on} screen: draw with your finger` : "your page: draw with your finger"} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel} onLostPointerCapture={up} onContextMenu={(event) => event.preventDefault()} />
            {askWallpaper && on === "home" && <AskWallpaper name={name} spot={spot} there={onPhone && !given[on] && blank && step === "draw"} ask={askWallpaper} />}
            {card && step === "draw" && (
              <div className="easel__above" style={{ left: card.x, width: card.w, bottom: room.h - card.y }}>
                {askWallpaper && !given.lock && <AskWallpaper name={name} small there={blank} ask={askWallpaper} />}
                {screensPick}
              </div>
            )}
          </>
        )}
      </div>

      <div ref={dock} className="easel__dock" inert={step !== "draw"}>
        {onWhole && (
          <div className="easel__float">
            {!tucked && screensPick}
            {!tucked && askWallpaper && !given.lock && <AskWallpaper name={name} small there={blank} ask={askWallpaper} />}
            <button type="button" className="easel__tuck" aria-label={tucked ? "bring the pencils back" : "put the pencils away"} aria-expanded={!tucked} onClick={() => (setTucked(!tucked), setBox(null), haptic("light"))}>
              {tucked ? <PenMark soft /> : <TuckMark />}
            </button>
          </div>
        )}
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
        {(box || boxed) && <ArtBox open={box} rich={rich} onPhone={onPhone} note={slot !== "book"} kit={kit} paper={paper} canClear={history.count > 0} onKit={hold} onPaint={paint} onPaper={(key) => (usePaper(key), haptic("light"))} onFresh={fresh} onTell={tell} onClose={() => setBox(null)} />}
      </Suspense>
      <p className="easel__say" role="status" data-shown={say ? "" : undefined}>
        {say}
      </p>
    </div>,
    document.body,
  );
}

const TuckMark = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5.500 9.200c2 2.400 4.100 4.500 6.500 6.300 2.400-1.800 4.500-3.900 6.500-6.300" />
  </svg>
);

/** On the plain paper of a phone nobody has seen: may I have your wallpaper? One tap, and the wish is with them. The canvas never waits for it: it goes as soon as they draw. */
function AskWallpaper({ name, spot, there, ask, small = false }) {
  const [asked, setAsked] = useState(false);
  const go = async () => {
    haptic("light");
    setAsked("going");
    setAsked((await ask()) ? "asked" : false);
  };
  if (small)
    return (
      <button type="button" className="easel__may" data-there={there ? "" : undefined} inert={!there} disabled={Boolean(asked)} onClick={go}>
        <span role="status">{asked === "asked" ? "asked ♡" : `ask for ${name}’s wallpaper`}</span>
      </button>
    );
  return (
    <div className="easel__ask" data-there={there ? "" : undefined} inert={!there} style={spot}>
      <p role="status">
        {asked === "asked" ? (
          <>
            asked ♡<br />it comes here once {name} gives it
          </>
        ) : (
          `${name}’s own wallpaper could be here`
        )}
      </p>
      {asked !== "asked" && (
        <button type="button" disabled={asked === "going"} onClick={go}>
          ask {name} for it
        </button>
      )}
    </div>
  );
}
