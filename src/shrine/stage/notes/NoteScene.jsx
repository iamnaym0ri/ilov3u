// A note with its thing, up in the middle of the screen (openNote.js says what is shown). Everything that happens on
// the way is one film on one clock (clockwork.js):
//    0 -  500  the thing leaves its place, leans into its way, and stands up in the light
//  390 -  640  a folded paper comes out from behind it
//  530 -  860  its middle opens down, and
//  690 - 1080  its last third
//  900 - 1180  what can be done, under it
// Closing is the same film backwards and quicker: nothing is drawn twice, nothing can come apart. A finger that pulls
// the paper down winds it back by hand. Written notes are the same paper, higher up, clear of the keyboard.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal, flushSync } from "react-dom";
import { haptic } from "../../../lib/native.js";
import { RubyHeart } from "../art.jsx";
import { heartOn, play, still } from "../items/motion.js";
import { reply } from "../items/stories.js";
import "../taps/index.js";
import { perform } from "../taps/perform.js";
import { clockwork, together } from "./clockwork.js";
import { draftOf, dropNote, keepDraft } from "./openNote.js";
import "./note.css";
import { pointOut } from "../../../shared/missing/missing.js";

export const NOTE_MAX = 280;
const TOTAL = 1180;
/** From here on back the paper is behind the thing. */
const PAPER_FROM = 390;
const BACK = -1.55;
const LINE = 30;
const SHEET = 1.25;
const GO = "cubic-bezier(.22, 1, .36, 1)";
const FLY = "cubic-bezier(.5, 0, .14, 1)";
const SWING = "cubic-bezier(.42, 0, .3, 1)";

const clamp = (low, n, high) => Math.max(low, Math.min(high, n));
/** The angle an element is turned by right now, in degrees. */
const turnOf = (node) => {
  const now = node && getComputedStyle(node).transform;
  if (!now || now === "none") return 0;
  const { a, b } = new DOMMatrix(now);
  return (Math.atan2(b, a) * 180) / Math.PI;
};
/** The drawing in a thing's place: what is measured, and what shakes. */
const sheetOf = (node) => node?.querySelector?.(".it") ?? node;

/** Where it stands on the page: the middle of its foot, and how wide it is. */
function placeOf(node, foot) {
  if (!node?.isConnected) return null;
  const box = sheetOf(node).getBoundingClientRect();
  if (!box.width) return null;
  return { x: box.left + box.width / 2, y: box.top + box.height * foot, w: box.width };
}

/** What's on the paper. The three folded parts show the same sheet, each its own third of it. */
function Sheet({ title, words, by, children }) {
  return (
    <div className="thing-sheet">
      <p className="thing-sheet__what">{title}</p>
      {children || <p className="thing-sheet__words">{words}</p>}
      <p className="thing-sheet__by">{by}</p>
    </div>
  );
}

export function NoteScene({ note }) {
  const { node, art, before = null, title, by, said, acts = [], write = null } = note;
  // The shelf's things are drawn on sheets of 96 by 120 and stand a little above the lower edge; anything else is as it is.
  const [ratio] = useState(() => note.ratio ?? (node && !node.querySelector?.(".it") && node.offsetWidth ? node.offsetHeight / node.offsetWidth : SHEET));
  const foot = ratio === SHEET ? 0.933 : 1;
  const [mode, setMode] = useState(write?.now ? "write" : "read");
  const [kept, setKept] = useState(note.words ?? ""); // what is written there
  const [text, setText] = useState(() => (write?.now && draftOf(write.left)) || (note.words ?? "")); // what is being written
  const [flat, setFlat] = useState(false); // open and at rest: the real sheet lies where the folded one was
  const [box, setBox] = useState(null); // where everything is
  const [phase, setPhase] = useState("open");
  const [rolled, setRolled] = useState(0); // how far a long note was scrolled when it folds
  const root = useRef(null);
  const at = useRef({});
  const clock = useRef(null);
  const busy = useRef(false);
  const live = useRef(null);
  const field = useRef(null);
  const from = useRef(null);
  const back = useRef(null);
  const ref = (name) => (el) => (at.current[name] = el);
  const writing = mode === "write";
  const words = writing ? text : kept;
  const drawn = (what) => (typeof what === "function" ? what(kept ? "read" : null) : what);

  // ---------- where everything goes ----------
  const lay = useCallback(
    (how) => {
      const style = getComputedStyle(root.current);
      const top = parseFloat(style.paddingTop) || 0;
      const bottom = parseFloat(style.paddingBottom) || 0;
      const W = root.current.clientWidth;
      const H = window.innerHeight;
      const w = Math.round(Math.min(W - 40, 350) / 2) * 2;
      const low = H < 700;
      // something low and wide (an envelope) may be wider, so it has the same weight as the rest
      const wide = (size) => Math.round(Math.min(size * Math.sqrt(SHEET / ratio), W * 0.6));
      const bare = 30 + 30 + 34 + 14; // the sheet without its words: under the thing, the title, the last line, the edge
      if (how === "write") {
        // The keyboard covers 262 points on an iPhone SE, 346 on the tall ones: all of it stays above.
        const s = wide(low ? 76 : 104);
        const free = H - (low ? 262 : 348) - top - 12 - s * ratio * foot - 64;
        const lines = clamp(2, Math.floor((free - bare) / LINE), 6);
        const h = Math.round((bare + lines * LINE) / 3) * 3;
        const y = top + 8;
        return { s, w, h, lines, x: (W - s) / 2, y, px: (W - w) / 2, py: Math.round(y + s * ratio * foot - 12), W, H };
      }
      const s = wide(clamp(92, Math.round(H * 0.155), 136));
      // the words' own height, measured on the real sheet
      root.current.style.setProperty("--w", `${w}px`);
      const probe = live.current.querySelector(".thing-sheet__words");
      if (probe) probe.style.height = "auto";
      const tall = probe ? probe.offsetHeight : LINE;
      if (probe) probe.style.height = "";
      const most = H - top - bottom - s * ratio * foot - 150;
      const h = Math.round(clamp(bare + 3 * LINE, bare + tall, most) / 3) * 3;
      const all = s * ratio * foot - 12 + h + (acts.length || said ? 60 : 0);
      const y = Math.round(top + Math.max(12, (H - top - bottom - all) * 0.44));
      return { s, w, h, lines: null, x: (W - s) / 2, y, px: (W - w) / 2, py: Math.round(y + s * ratio * foot - 12), W, H };
    },
    [acts.length, foot, ratio, said],
  );

  // ---------- the film ----------
  const film = useCallback(
    (b) => {
      const n = at.current;
      const place = from.current ?? { x: b.W / 2, y: b.y + b.s, w: b.s * 0.7 };
      const dx = place.x - (b.x + b.s / 2);
      const dy = place.y - (b.y + b.s * ratio * foot);
      const small = place.w / b.s;
      const lean = clamp(-9, dx / 16, 9);
      clock.current?.end();
      // two parts, so the paper can fold while the thing stays in the air for somebody to take
      const thing = clockwork(
        [
          [n.scrim, [{ at: 0, opacity: 0, ease: "cubic-bezier(.3, 0, .4, 1)" }, { at: 420, opacity: 1 }]],
          // sideways and up are two parts, each in its own time: together a curve, the way a hand lifts something
          [n.side, [{ at: 40, transform: `translate3d(${dx}px, 0, 0)`, ease: "cubic-bezier(.45, 0, .2, 1)" }, { at: 480, transform: "translate3d(0, 0, 0)" }]],
          [n.lift, [{ at: 0, transform: `translate3d(0, ${dy}px, 0)`, ease: "ease-in-out" }, { at: 70, transform: `translate3d(0, ${dy + 2}px, 0)`, ease: FLY }, { at: 500, transform: "translate3d(0, 0, 0)" }]],
          [
            n.grow,
            [
              { at: 0, transform: `scale(${small})`, ease: "ease-out" },
              { at: 70, transform: `scale(${small * 1.05}, ${small * 0.94})`, ease: "cubic-bezier(.4, 0, .2, 1)" },
              { at: 430, transform: "scale(1.035)", ease: "ease-in-out" },
              { at: 580, transform: "scale(1)" },
            ],
          ],
          [
            n.lean,
            [
              { at: 0, transform: `rotate(${place.turn ?? 0}deg)`, ease: "ease-out" },
              { at: 70, transform: "rotate(0deg)", ease: "ease-in-out" },
              { at: 240, transform: `rotate(${lean}deg)`, ease: "ease-in-out" },
              { at: 450, transform: `rotate(${-lean * 0.32}deg)`, ease: "ease-in-out" },
              { at: 640, transform: "rotate(0deg)" },
            ],
          ],
          [n.glow, [{ at: 160, opacity: 0, transform: "scale(.5)", ease: GO }, { at: 760, opacity: 1, transform: "scale(1)" }]],
          [n.before, [{ at: 60, opacity: 1 }, { at: 230, opacity: 0 }]],
          [n.after, [{ at: 60, opacity: 0 }, { at: 230, opacity: 1 }]],
        ],
        TOTAL,
      );
      const paper = clockwork(
        [
          // its little paper goes behind it: that's the one that opens
          ...[...(n.grow?.querySelectorAll(".it-tag") ?? [])].map((tag) => [tag, [{ at: PAPER_FROM - 80, opacity: 1, transform: "none", ease: "ease-in" }, { at: PAPER_FROM + 10, opacity: 0, transform: "translate(12%, 3%)" }]]),
          // the folded paper: out from behind the thing, then its two folds
          [
            n.packet,
            [
              { at: PAPER_FROM, opacity: 0, transform: `translate3d(0, ${-b.s * 0.2}px, 0) scale(.16, .5)`, ease: "linear" },
              { at: PAPER_FROM + 30, opacity: 1, transform: `translate3d(0, ${-b.s * 0.17}px, 0) scale(.24, .58)`, ease: GO },
              { at: 640, opacity: 1, transform: "translate3d(0, 0, 0) scale(1)" },
            ],
          ],
          [n.middle, [{ at: 530, transform: "rotateX(179deg)", ease: SWING }, { at: 860, transform: "rotateX(0deg)" }]],
          [n.last, [{ at: 690, transform: "rotateX(179deg)", ease: SWING }, { at: 980, transform: "rotateX(-9deg)", ease: "ease-in-out" }, { at: 1090, transform: "rotateX(0deg)" }]],
          [n.dim2, [{ at: 600, opacity: 0.5, ease: "ease-out" }, { at: 860, opacity: 0 }]],
          [n.dim3, [{ at: 780, opacity: 0.5, ease: "ease-out" }, { at: 1000, opacity: 0 }]],
          [n.dim1, [{ at: 530, opacity: 0.32, ease: "ease-out" }, { at: 780, opacity: 0 }]],
          [
            n.shade,
            [
              { at: 530, transform: "scaleY(.3333)", ease: SWING },
              { at: 860, transform: "scaleY(.6667)", ease: SWING },
              { at: 1060, transform: "scaleY(1)" },
            ],
          ],
          [n.foot, [{ at: 900, opacity: 0, transform: "translate3d(0, 12px, 0)", ease: GO }, { at: TOTAL, opacity: 1, transform: "translate3d(0, 0, 0)" }]],
          [n.close, [{ at: 560, opacity: 0 }, { at: 860, opacity: 1 }]],
        ],
        TOTAL,
      );
      clock.current = together(thing, paper);
      return clock.current;
    },
    [foot, ratio],
  );

  const seen = useRef(false); // it lay open at least once
  const opened = useCallback(() => {
    busy.current = false;
    seen.current = true;
    setFlat(true);
  }, []);

  // ---------- up it goes ----------
  useLayoutEffect(() => {
    back.current = document.activeElement;
    if (node) {
      const turn = turnOf(sheetOf(node)); // (it may be in the middle of a shake)
      node.dataset.noteUp = node.querySelector(".it") ? "sheet" : "all";
      const place = placeOf(node, foot);
      from.current = place && { ...place, turn };
    }
    setBox(lay(mode));
    return () => {
      if (node) delete node.dataset.noteUp;
      clock.current?.end();
      back.current?.isConnected && back.current.focus?.({ preventScroll: true });
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Everything has its place: it starts, before anything of it was seen.
  const started = useRef(false);
  useLayoutEffect(() => {
    if (!box || started.current) return;
    started.current = true;
    const run = film(box);
    note.onOpen?.();
    haptic("light");
    // Still inside the tap that opened it, so the keyboard may come: it rises while the paper opens, and nothing has to
    // make room for it (`lay` kept clear of it).
    (write?.now ? field.current : root.current).focus({ preventScroll: true });
    if (still()) {
      run.seek(TOTAL);
      root.current.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 160 });
      opened();
    } else {
      busy.current = true;
      run.go(1).then((there) => there && opened());
      // up here, big, it does its own little show (taps/)
      setTimeout(() => clock.current?.now() > 400 && (perform(at.current.after ?? at.current.grow) ?? reply(at.current.after ?? at.current.grow)), 640);
    }
  }, [box]); // eslint-disable-line react-hooks/exhaustive-deps
  // The page under it stays where it is.
  useEffect(() => {
    const html = document.documentElement;
    const mine = root.current;
    const hold = (event) => !event.target.closest?.(".thing-sheet__words, .thing-sheet__field") && event.cancelable && event.preventDefault();
    html.classList.add("note-is-up");
    mine.addEventListener("touchmove", hold, { passive: false });
    return () => {
      html.classList.remove("note-is-up");
      mine.removeEventListener("touchmove", hold);
    };
  }, []);

  useEffect(() => {
    const again = () => {
      if (busy.current || phase !== "open" || document.activeElement === field.current) return;
      const b = lay(mode);
      if (node) from.current = placeOf(node, foot) ?? from.current;
      setBox(b);
      film(b).seek(TOTAL);
    };
    window.addEventListener("resize", again);
    return () => window.removeEventListener("resize", again);
  }, [film, foot, lay, mode, node, phase]);

  // ---------- and back ----------
  /** The film backwards, from wherever it is: all of it, or only the "paper". Resolves when it's there. */
  const wind = async (what = "all") => {
    busy.current = true;
    const roll = live.current?.querySelector(".thing-sheet__words, .thing-sheet__field")?.scrollTop ?? 0;
    field.current?.blur();
    flushSync(() => {
      setRolled(roll);
      setFlat(false);
    });
    // The page may have moved meanwhile (the keyboard, a new thing on the shelf): it goes back to where its place is now.
    const place = what === "all" && node && placeOf(node, foot);
    if (place && from.current && Math.hypot(place.x - from.current.x, place.y - from.current.y) > 0.5) {
      const now = clock.current.now();
      from.current = place;
      film(box).seek(now);
    } else if (from.current) from.current.turn = 0;
    if (still()) {
      await root.current.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: "forwards" }).finished.catch(() => {});
      return true;
    }
    return what === "paper" ? clock.current.second.go(BACK, PAPER_FROM) : clock.current.go(BACK);
  };
  const gone = () => {
    dropNote(note.id);
    note.onGone?.(seen.current);
  };
  const settle = () => {
    // it's back on its feet: the place takes over from the picture in the air, in the same frame
    if (node) delete node.dataset.noteUp;
    flushSync(gone);
    haptic("light");
    if (node?.isConnected) play(node.querySelector(".it")?.parentElement ?? node, [{ transform: "scale(1.05, .93)" }, { transform: "scale(.985, 1.02)", offset: 0.45 }, { transform: "none" }], { duration: 340, easing: "ease-out" });
    if (note.heart) heartOn(node?.querySelector?.(":is(.ledge-thing__heart, .frame-gift__heart)"));
  };
  const close = async () => {
    if (phase !== "open") return;
    setPhase("back");
    if (writing && text !== kept) keepDraft(write.left, text);
    if (await wind()) settle();
  };
  /** The thing as it is in the air now, for whoever takes it from here. */
  const inAir = () => {
    const now = at.current.grow.getBoundingClientRect();
    return { left: now.left, top: now.top, width: now.width };
  };
  const letGo = async () => {
    // only the dark is left to go
    at.current.hero.style.visibility = "hidden";
    await at.current.scrim.animate([{ opacity: 1 }, { opacity: 0 }], { duration: still() ? 1 : 260, easing: "ease-out", fill: "forwards" }).finished.catch(() => {});
    gone();
  };
  const act = async (one) => {
    if (phase !== "open" || (busy.current && !flat)) return;
    haptic("light");
    if (one.how === "write") return startWriting();
    setPhase("back");
    if (one.how === "land" || !one.how) {
      if (await wind()) settle();
      return one.run();
    }
    await wind("paper");
    if (one.how === "hand") {
      const air = inAir();
      flushSync(() => one.run(air));
      return letGo();
    }
    // "gone": it floats off
    at.current.scrim.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: "ease-in", fill: "forwards" });
    await at.current.hero.animate([{ transform: "none", opacity: 1 }, { transform: "translateY(3px) scale(1.02, .98)", opacity: 1, offset: 0.2 }, { transform: "translateY(-70px) rotate(4deg)", opacity: 0 }], { duration: still() ? 1 : 460, easing: "cubic-bezier(.45, 0, .5, 1)", fill: "forwards" }).finished.catch(() => {});
    one.run();
    // (its place stays empty until the page has let go of it)
    setTimeout(gone, 160);
  };

  // ---------- writing on it ----------
  /** The same thing and the same paper go up to where the keyboard leaves them room; nothing is taken away and put back. */
  const startWriting = () => {
    const old = box;
    const b = lay("write");
    field.current = null;
    flushSync(() => {
      setText(draftOf(write.left) || kept);
      setMode("write");
      setBox(b);
    });
    film(b).seek(TOTAL);
    field.current?.focus({ preventScroll: true });
    const end = field.current?.value.length ?? 0;
    field.current?.setSelectionRange(end, end);
    if (still()) return;
    const move = { duration: 420, easing: GO };
    at.current.hero.animate([{ transform: `translate(${old.x + old.s / 2 - b.x - b.s / 2}px, ${old.y - b.y}px) scale(${old.s / b.s})` }, { transform: "none" }], move);
    at.current.paper.animate([{ transform: `translateY(${old.py - b.py}px)` }, { transform: "none" }], move);
    live.current.querySelector(".thing-sheet__back")?.animate([{ transform: `scaleY(${old.h / b.h})` }, { transform: "none" }], move);
    at.current.foot.animate([{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }], { duration: 420 });
  };
  const same = text.trim() === kept.trim();
  const done = async () => {
    if (phase !== "open") return;
    const said = text.trim();
    if (!said && !kept) return;
    setPhase("back");
    keepDraft(write.left, null);
    flushSync(() => {
      setKept(said);
      setText(said);
    });
    film(box).seek(clock.current.now()); // (its little paper is new, or gone)
    if (write.hand && said) {
      await wind("paper");
      const air = inAir();
      flushSync(() => write.hand(said, air));
      return letGo();
    }
    if (!same) write.save(said);
    if (await wind()) settle();
  };
  const notNow = () => {
    if (write.now || !kept) return close();
    // (it was open to be read before: it's read again)
    const old = box;
    if (!same) keepDraft(write.left, text);
    field.current?.blur();
    flushSync(() => setMode("read"));
    const b = lay("read");
    flushSync(() => setBox(b));
    film(b).seek(TOTAL);
    if (still()) return;
    const move = { duration: 420, easing: GO };
    at.current.hero.animate([{ transform: `translate(${old.x + old.s / 2 - b.x - b.s / 2}px, ${old.y - b.y}px) scale(${old.s / b.s})` }, { transform: "none" }], move);
    at.current.paper.animate([{ transform: `translateY(${old.py - b.py}px)` }, { transform: "none" }], move);
    live.current.querySelector(".thing-sheet__back")?.animate([{ transform: `scaleY(${old.h / b.h})` }, { transform: "none" }], move);
    at.current.foot.animate([{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }], { duration: 420 });
  };

  // ---------- a finger winds it back ----------
  const pull = useRef(null);
  const touch = {
    onPointerDown: (event) => {
      if (writing || phase !== "open" || event.target.closest("button")) return;
      const scroller = event.target.closest(".thing-sheet__words");
      if (scroller && scroller.scrollTop > 0) return;
      pull.current = { y: event.clientY, t: event.timeStamp, last: event.clientY, v: 0, on: false, id: event.pointerId };
    },
    onPointerMove: (event) => {
      const p = pull.current;
      if (!p) return;
      const dy = event.clientY - p.y;
      if (!p.on) {
        if (Math.abs(dy) < 8) return;
        if (dy < 0) return void (pull.current = null);
        p.on = true;
        p.y = event.clientY;
        root.current.setPointerCapture?.(p.id);
        setFlat(false);
        clock.current.hold();
        p.from = clock.current.now();
        return;
      }
      p.v = (event.clientY - p.last) / Math.max(1, event.timeStamp - p.t);
      p.last = event.clientY;
      p.t = event.timeStamp;
      clock.current.seek(p.from - Math.max(0, dy) * 2.6);
    },
    onPointerUp: (event) => {
      const p = pull.current;
      pull.current = null;
      if (!p) return;
      if (!p.on) {
        if (Math.abs(event.clientY - p.y) < 8 && !event.target.closest(".note-up__paper, .note-up__foot")) close();
        return;
      }
      if (p.v > 0.35 || p.from - clock.current.now() > 260) return void close();
      clock.current.go(1.5).then((there) => there && opened());
    },
    onPointerCancel: () => {
      if (pull.current?.on) clock.current.go(1.5).then((there) => there && opened());
      pull.current = null;
    },
  };
  const keys = (event) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      return writing ? notNow() : close();
    }
    if (event.key !== "Tab") return undefined;
    const all = [...root.current.querySelectorAll("button:not([disabled]), textarea")].filter((one) => one.offsetParent);
    const edge = event.shiftKey ? all[0] : all.at(-1);
    if (document.activeElement === edge || document.activeElement === root.current) {
      event.preventDefault();
      (event.shiftKey ? all.at(-1) : all[0])?.focus();
    }
    return undefined;
  };

  const third = box ? box.h / 3 : 0;
  const left = NOTE_MAX - [...text].length;
  const last = writing ? (left <= 40 ? `${left} left` : " ") : (by ?? " ");
  const copy = <Sheet title={title} words={words} by={writing ? " " : (by ?? " ")} />;
  const style = box && {
    "--s": `${box.s}px`, "--x": `${box.x}px`, "--y": `${box.y}px`, "--w": `${box.w}px`, "--h": `${box.h}px`, "--px": `${box.px}px`, "--py": `${box.py}px`,
    "--third": `${third}px`, "--ratio": ratio, "--stand": `${foot * 100}%`, "--rolled": `${-rolled}px`, "--lines": box.lines ?? 0,
  };
  return createPortal(
    <div ref={root} className="note-up" role="dialog" aria-modal="true" aria-label={writing ? title : `${title}. ${words}`} tabIndex={-1} data-mode={mode} data-flat={flat || undefined} data-phase={phase} data-laid={box ? true : undefined} style={style ?? undefined} onKeyDown={keys} {...touch}>
      <div ref={ref("scrim")} className="note-up__scrim" aria-hidden="true" />
      <div ref={ref("paper")} className="note-up__paper">
        <div ref={ref("packet")} className="note-up__packet">
          <i ref={ref("shade")} className="note-up__shade" aria-hidden="true" />
          <div className="thing-fold" aria-hidden="true" inert>
            <div className="thing-fold__part">
              <div className="thing-fold__face">{copy}<i ref={ref("dim1")} className="thing-fold__dim" /></div>
              <div ref={ref("middle")} className="thing-fold__part">
                <div className="thing-fold__face" data-third="2">{copy}<i ref={ref("dim2")} className="thing-fold__dim" /></div>
                <div className="thing-fold__face thing-fold__face--back"><RubyHeart /></div>
                <div ref={ref("last")} className="thing-fold__part">
                  <div className="thing-fold__face" data-third="3">{copy}<i ref={ref("dim3")} className="thing-fold__dim" /></div>
                  <div className="thing-fold__face thing-fold__face--back" />
                </div>
              </div>
            </div>
          </div>
          <form
            ref={live}
            className="note-up__live"
            id={`note-${note.id}`}
            onSubmit={(event) => {
              event.preventDefault();
              if (!text.trim() && !kept && pointOut([{ at: field, say: "a few words" }], { so: write?.label ? "it’s kept" : "it’s folded in" })) return;
              done();
            }}
          >
            <i className="thing-sheet__back" aria-hidden="true" />
            <Sheet title={title} words={words} by={last}>
              {writing && (
                <textarea
                  ref={field}
                  className="thing-sheet__field"
                  value={text}
                  maxLength={NOTE_MAX}
                  readOnly={phase !== "open"}
                  placeholder={write.placeholder}
                  aria-label={title}
                  onChange={(event) => setText(event.target.value)}
                />
              )}
            </Sheet>
          </form>
        </div>
      </div>
      <div ref={ref("hero")} className="note-up__hero" aria-hidden="true">
        <i ref={ref("glow")} className="note-up__glow" />
        <div ref={ref("side")}>
          <div ref={ref("lift")}>
            <div ref={ref("lean")} className="note-up__stand">
              <div ref={ref("grow")} className="note-up__stand note-up__thing">
                {before ? <span ref={ref("before")}>{drawn(before)}</span> : null}
                <span ref={before ? ref("after") : undefined}>{drawn(art)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div ref={ref("foot")} className="note-up__foot">
        {writing ? (
          <>
            <button type="button" className="note-up__pill" onClick={notNow}>
              not now
            </button>
            <button type="submit" form={`note-${note.id}`} className="note-up__pill note-up__pill--first" >
              {text.trim() || !kept ? (write.label ?? "fold it in") : (write.without ?? "take the note off")}
            </button>
          </>
        ) : (
          <>
            {said && (
              <p className="note-up__said">
                <RubyHeart />
                {said}
              </p>
            )}
            {acts.map((one) => (
              <button key={one.label} type="button" className="note-up__pill" onClick={() => act(one)}>
                {one.label}
              </button>
            ))}
          </>
        )}
      </div>
      <button ref={ref("close")} type="button" className="note-up__close" onClick={writing ? notNow : close} aria-label="Close">
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M7 7L17 17M17 7L7 17" />
        </svg>
      </button>
    </div>,
    document.body,
  );
}
