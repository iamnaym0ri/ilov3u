import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Solo, { Card, Choice, Go, Hand, Icon, Little, Quiet, Say } from "../../_solo/Solo.jsx";
import { feel } from "../../_solo/feel.js";
import { burst, clear, hold, hop, land, letGo, nope, spring, stop, swell } from "../../_solo/motion.js";
import { Painted, Still, usePiece } from "../../_solo/paint.jsx";
import { useShow } from "../../_solo/show.jsx";
import { clock, readStore, useBoxSize, usePageVisible, writeStore } from "../common/hooks.js";
import { solveByLines } from "./lineSolver.js";
import { PUZZLES, hintsFor } from "./puzzles.js";
import { ARM, WORK, WORK_NIGHT, armOf, basting, begun, bow, coloured, cross, hoop as hoopArt, hoopBox, linen, little, needle as needleArt, pieceBox, sewn, things } from "./stitchArt.js";
import "./picture-stitch.css";

// Picture stitch: linen in a hoop on a sewing table. The numbers say how many cross stitches sit together in a row or a
// column; the needle follows the finger, and every stitch is pulled through, one arm after the other. Every line right: the
// thread takes its real colours, a dark strand is sewn round it all, and the linen is set anew, the picture in the middle of its hoop.

const GAME = "picture-stitch";
const SAVE = "ilov3u:brain:picture-stitch";
const HOWTO = "ilov3u:brain:picture-stitch:howto";
const MODES = [
  ["stitch", <span key="s" className="ps-mode ps-mode--stitch">stitch</span>],
  ["cross", <span key="c" className="ps-mode ps-mode--cross">leave empty</span>],
];
const byId = Object.fromEntries(PUZZLES.map((p) => [p.id, p]));
const blank = (p) => ({ marks: Array(p.w * p.h).fill(0), seconds: 0, nudges: 0, solved: false });
const sameHints = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

function restore() {
  const saved = readStore(SAVE, null);
  const progress = {};
  for (const p of PUZZLES) {
    const entry = saved?.progress?.[p.id];
    if (entry?.marks?.length === p.w * p.h) progress[p.id] = entry;
  }
  const current = byId[saved?.current] ? saved.current : (PUZZLES.find((p) => !progress[p.id]?.solved) ?? PUZZLES[0]).id;
  return { current, progress };
}

const clueW = (count) => count * 16 + 10;
const clueH = (count) => count * 18 + 6;
const lineOf = (marks, p, kind, k) =>
  kind === "row" ? marks.slice(k * p.w, k * p.w + p.w) : Array.from({ length: p.h }, (_, r) => marks[r * p.w + k]);
const isDone = (marks, p) =>
  p.rows.every((hints, r) => sameHints(hintsFor(lineOf(marks, p, "row", r)), hints)) &&
  p.cols.every((hints, c) => sameHints(hintsFor(lineOf(marks, p, "col", c)), hints));

const isDark = () => document.documentElement.dataset.scheme === "dark";
const css = (piece) => (piece?.url ? `url("${piece.url}")` : "none");
const lit = (night) => (night ? "n" : "d"); // (a picture's name says which light it is drawn for)
/** The colour there is most of: the bow's. */
const chief = (p) => { const n = {}; p.colours.forEach((c) => c && (n[c] = (n[c] ?? 0) + 1)); return Object.keys(n).sort((a, b) => n[b] - n[a])[0]; };

/** A picture in a small hoop, as far as it is. */
function Mini({ puzzle, marks, solved }) {
  const night = isDark(), box = pieceBox(puzzle);
  const art = () => (solved ? [{ svg: coloured(puzzle) }, { svg: sewn(puzzle, night) }] : { svg: begun(puzzle, marks, night ? WORK_NIGHT : WORK) });
  return (
    <span className="ps-mini" aria-hidden="true">
      <Hooplet />
      {marks && <Painted id={`ps-mini:${puzzle.id}:${solved ? "all" : marks.map((m) => (m === 1 ? 1 : 0)).join("")}:${lit(night)}`} box={box} width={48}>{art}</Painted>}
    </span>
  );
}
const Hooplet = () => <Painted id={`ps-hooplet:${lit(isDark())}`} box={[0, 0, 100, 100]} width={76} className="ps-hooplet">{() => ({ svg: little(isDark()) })}</Painted>;

/** What lies about on the table: three reels, a pair of scissors, a strawberry full of pins. */
const Things = () => <Still id="ps-things" box={[0, -8, 380, 94]} width={380} className="ps-things">{() => ({ svg: things() })}</Still>;

/** The finished picture comes corner to corner: a slanting window slides over it while the picture inside stands still. */
const Wipe = ({ url, name, fresh }) => (
  <span className="ps-wipe" data-name={name} data-fresh={fresh || undefined} aria-hidden="true">
    <span>{url && <img src={url} alt="" draggable="false" />}</span>
  </span>
);

const Gallery = ({ progress, current, onPick }) => (
  <div className="ps-gallery">
    {[5, 8, 10].map((size) => {
      const group = PUZZLES.filter((p) => p.w === size);
      return (
        <section key={size}>
          <h3>
            {size} × {group[0].h}
          </h3>
          <div className="ps-gallery__grid">
            {group.map((p) => {
              const entry = progress[p.id];
              const started = entry?.marks?.some((m) => m === 1);
              return (
                <button key={p.id} type="button" data-solved={entry?.solved || undefined} aria-pressed={p.id === current} onClick={() => onPick(p.id)} aria-label={entry?.solved ? p.name : `a ${p.w} by ${p.h} picture${started ? ", still open" : ""}`}>
                  {entry?.solved || started ? <Mini puzzle={p} marks={entry.marks} solved={entry.solved} /> : <span className="ps-mini ps-gallery__new"><Hooplet /><b>?</b></span>}
                </button>
              );
            })}
          </div>
        </section>
      );
    })}
  </div>
);

export default function PictureStitch({ onFinish }) {
  const [state, setState] = useState(restore);
  const [mode, setMode] = useState("stitch");
  const [history, setHistory] = useState([]);
  const [gallery, setGallery] = useState(false);
  const [flash, setFlash] = useState(null);
  const [cursor, setCursor] = useState(0);
  const [taught, setTaught] = useState(() => readStore(HOWTO, false));
  const area = useRef(null);
  const cellsRef = useRef(null);
  const drag = useRef(null);
  const visible = usePageVisible();
  const size = useBoxSize(area);
  const puzzle = byId[state.current];
  const entry = state.progress[puzzle.id] ?? blank(puzzle);
  const { marks, solved } = entry;
  const [hoop, needle, back, count] = [useRef(null), useRef(null), useRef(0), useRef(null)];
  const show = useShow();
  const stitch = (i) => cellsRef.current?.querySelectorAll(".ps-x")[i];
  // The patch is lifted off first; what comes next is offered after it.
  const [finished, setFinished] = useState(solved);
  const lifted = solved && finished;
  const [fresh, setFresh] = useState(false); // (finished just now, not one that is opened again)

  useEffect(() => writeStore(SAVE, state), [state]);

  const save = (change) => setState((s) => ({ ...s, progress: { ...s.progress, [s.current]: { ...(s.progress[s.current] ?? blank(byId[s.current])), ...change } } }));

  // The clock starts with the first stitch and runs only while the puzzle is in front.
  const started = marks.some(Boolean);
  useEffect(() => {
    if (solved || !visible || gallery || !started) return undefined;
    const id = setInterval(
      () =>
        setState((s) => {
          const e = s.progress[s.current];
          return !e || e.solved ? s : { ...s, progress: { ...s.progress, [s.current]: { ...e, seconds: e.seconds + 1 } } };
        }),
      1000,
    );
    return () => clearInterval(id);
  }, [solved, visible, gallery, started, state.current]);

  useEffect(() => {
    if (!flash) return undefined;
    const timer = setTimeout(() => setFlash(null), 1600);
    return () => clearTimeout(timer);
  }, [flash]);

  // Sizing: the clues take what they need, the cells share the rest, measured from the sheet.
  const rowClueChars = Math.max(...puzzle.rows.map((h) => h.length));
  const colClueChars = Math.max(...puzzle.cols.map((h) => h.length));
  const cell = useMemo(() => {
    if (!size.width) return 32;
    const across = (size.width - 34 - clueW(rowClueChars)) / puzzle.w;
    const down = (size.height - 48 - clueH(colClueChars)) / puzzle.h;
    return Math.max(22, Math.min(66, Math.floor(Math.min(across, down))));
  }, [size, rowClueChars, colClueChars, puzzle]);

  const bare = size.height - cell * puzzle.h - clueH(colClueChars) < 122;
  const step = puzzle.w > 5 ? 40 : 62; // (ms from corner to corner of a picture that's done, for every square)

  // The needlework, painted once. (What it looks like when it's done is ready before the last stitch.)
  const night = isDark(), light = lit(night), thread = night ? WORK_NIGHT : WORK, nearly = solved || (size.width && started && marks.filter((v) => v === 1).length > puzzle.solution.filter(Boolean).length * 0.5), frame = pieceBox(puzzle), wide = (cell * frame[2]) / 20;
  const up = usePiece(`ps-arm:u:${light}`, () => ({ svg: armOf(thread, true) }), ARM, cell * 1.5, { soon: true });
  const down = usePiece(`ps-arm:d:${light}`, () => ({ svg: armOf(thread, false) }), ARM, cell * 1.5, { soon: true });
  const weave = usePiece(`ps-linen:${light}`, () => ({ svg: linen(night) }), [0, 0, 60, 60], cell * 3, { soon: true });
  const run = usePiece("ps-run", () => ({ svg: basting() }), [0, 0, 20, 6], cell);
  const pair = usePiece(`ps-cross:${light}`, () => ({ svg: cross(thread) }), [-12, -12, 24, 24], 26);
  const inColour = usePiece(nearly ? `ps-colour:${puzzle.id}` : "", () => ({ svg: coloured(puzzle) }), frame, wide);
  const inLines = usePiece(nearly ? `ps-sewn:${puzzle.id}:${light}` : "", () => ({ svg: sewn(puzzle, night) }), frame, wide);
  const [across, tall] = [clueW(rowClueChars) + cell * puzzle.w, clueH(colClueChars) + cell * puzzle.h];

  const rowDone = puzzle.rows.map((hints, r) => sameHints(hintsFor(lineOf(marks, puzzle, "row", r)), hints));
  const colDone = puzzle.cols.map((hints, c) => sameHints(hintsFor(lineOf(marks, puzzle, "col", c)), hints));

  /** A row or column that has just come out right answers: its stitches hop, one after another. */
  function answer(before, next) {
    const cells = new Map();
    puzzle.rows.forEach((hints, r) => {
      if (sameHints(hintsFor(lineOf(next, puzzle, "row", r)), hints) && !sameHints(hintsFor(lineOf(before, puzzle, "row", r)), hints)) for (let c = 0; c < puzzle.w; c++) cells.set(r * puzzle.w + c, c);
    });
    puzzle.cols.forEach((hints, c) => {
      if (sameHints(hintsFor(lineOf(next, puzzle, "col", c)), hints) && !sameHints(hintsFor(lineOf(before, puzzle, "col", c)), hints)) for (let r = 0; r < puzzle.h; r++) cells.has(r * puzzle.w + c) || cells.set(r * puzzle.w + c, r);
    });
    if (!cells.size) return false;
    for (const [i, k] of cells) if (next[i] === 1) hop(stitch(i), { high: 6, delay: 90 + k * 34 });
    feel("right", Math.min(6, rowDone.filter(Boolean).length));
    return true;
  }
  function learn() {
    if (taught) return;
    writeStore(HOWTO, true);
    setTaught(true);
  }

  function finishIfDone(next, before) {
    if (!isDone(next, puzzle)) return before && answer(before, next);
    save({ marks: next, solved: true });
    // The server counts the different pictures stitched (every one of them earns a sticker).
    onFinish?.({ picture: puzzle.id });
    // Its own colours run through it, corner to corner, and a dark strand after them; then the linen is set anew, the picture in the middle.
    setFresh(true);
    show(async (rest) => {
      away();
      await rest(140);
      const far = puzzle.w + puzzle.h - 2;
      for (let k = 0; k <= far; k++) {
        // (Every other one of a big picture: never more than forty at once.)
        next.forEach((v, i) => v === 1 && Math.floor(i / puzzle.w) + (i % puzzle.w) === k && (puzzle.w < 6 || Math.floor(i / puzzle.w) % 2 === 0) && hop(stitch(i), { high: 7 }));
        if (k % 2 === 0) feel("step", k / 2);
        await rest(step);
      }
      await rest(480);
      feel("win");
      burst(hoop.current, hoop.current.offsetWidth / 2, hoop.current.offsetHeight / 2, { count: 10, kinds: ["heart", "spark", "petal"], far: puzzle.w * cell * 0.62, size: 17, delay: 120 });
      await rest(680);
      setFinished(true);
    });
  }

  // The needle comes to the finger, follows it, and goes back into the linen when there's nothing to do.
  const point = (event) => {
    const [r, node] = [hoop.current.getBoundingClientRect(), needle.current];
    return { x: event.clientX - r.left - node.offsetLeft, y: event.clientY - r.top - node.offsetTop - 6 };
  };
  const away = () => {
    clearTimeout(back.current);
    if (!needle.current) return;
    letGo(needle.current, { kind: "soft" });
    delete needle.current.dataset.on;
  };
  useEffect(() => () => clearTimeout(back.current), []);
  const tell = (n, event) => {
    const node = count.current;
    if (!node) return;
    node.dataset.on = n > 1 ? "" : "no";
    if (n > 1) {
      node.textContent = String(n);
      const r = hoop.current.getBoundingClientRect();
      node.style.translate = `${Math.max(16, Math.min(r.width - 16, event.clientX - r.left))}px ${event.clientY - r.top - 58}px`;
    }
  };

  const cellAt = (event) => {
    const node = cellsRef.current;
    const rect = node.getBoundingClientRect();
    const c = Math.floor((event.clientX - rect.left - node.clientLeft) / cell);
    const r = Math.floor((event.clientY - rect.top - node.clientTop) / cell);
    return c < 0 || r < 0 || c >= puzzle.w || r >= puzzle.h ? null : { r, c };
  };
  const allowed = (value, action, origin) => (action === 0 ? value === origin : value === 0);

  function paint(from, to, base, action, origin) {
    const next = base.slice();
    const [r0, c0, r1, c1] = [from.r, from.c, to.r, to.c];
    for (let r = Math.min(r0, r1); r <= Math.max(r0, r1); r++)
      for (let c = Math.min(c0, c1); c <= Math.max(c0, c1); c++) {
        const i = r * puzzle.w + c;
        if (allowed(base[i], action, origin)) next[i] = action;
      }
    return next;
  }

  const onPointerDown = (event) => {
    if (solved || event.button > 0) return;
    const at = cellAt(event);
    if (!at) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const i = at.r * puzzle.w + at.c;
    const origin = marks[i];
    const action = mode === "stitch" ? (origin === 1 ? 0 : origin === -1 ? -2 : 1) : origin === -1 ? 0 : origin === 1 ? -2 : -1;
    // What's marked empty can't be stitched over (and the other way round): clear it first.
    if (action === -2) return void (nope(event.currentTarget.children[i].firstChild, { far: 3 }), feel("nope"));
    const next = paint(at, at, marks, action, origin);
    drag.current = { start: at, base: marks, action, origin, axis: null, last: i, latest: next };
    setCursor(i);
    feel(action === 0 ? "slide" : "lift");
    save({ marks: next });
    clearTimeout(back.current);
    if (action === 1) needle.current.dataset.on = "", spring(needle.current, null, { ...point(event), rotate: -6 }, { kind: "snap", hold: true });
  };
  const onPointerMove = (event) => {
    const d = drag.current;
    if (!d) return;
    if (d.action === 1) hold(needle.current, { ...point(event), rotate: Math.max(-16, Math.min(10, (event.movementX || 0) * -1.2 - 4)) });
    const at = cellAt(event);
    if (!at) return;
    // A drag sticks to the row or the column it set off along.
    d.axis ??= at.r !== d.start.r || at.c !== d.start.c ? (Math.abs(at.r - d.start.r) > Math.abs(at.c - d.start.c) ? "col" : "row") : null;
    const target = d.axis === "row" ? { r: d.start.r, c: at.c } : d.axis === "col" ? { r: at.r, c: d.start.c } : at;
    const i = target.r * puzzle.w + target.c;
    if (i === d.last) return;
    d.last = i;
    setCursor(i);
    feel("slide");
    d.latest = paint(d.start, target, d.base, d.action, d.origin);
    tell(d.action === 0 ? 0 : 1 + Math.abs(target.r - d.start.r) + Math.abs(target.c - d.start.c), event);
    save({ marks: d.latest });
  };
  const onPointerUp = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    tell(0);
    back.current = setTimeout(away, 700);
    setHistory((h) => [...h.slice(-40), { id: puzzle.id, marks: d.base }]);
    learn();
    finishIfDone(d.latest, d.base);
  };

  const onKeyDown = (event) => {
    if (solved) return;
    const moves = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -puzzle.w, ArrowDown: puzzle.w };
    if (moves[event.key] !== undefined) {
      event.preventDefault();
      setCursor((c) => Math.min(puzzle.w * puzzle.h - 1, Math.max(0, c + moves[event.key])));
    } else if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      const value = marks[cursor];
      const target = mode === "stitch" ? (value === 1 ? 0 : 1) : value === -1 ? 0 : -1;
      const next = marks.map((v, i) => (i === cursor ? target : v));
      setHistory((h) => [...h.slice(-40), { id: puzzle.id, marks }]);
      save({ marks: next });
      finishIfDone(next, marks);
    }
  };

  const undo = () => {
    const last = history.at(-1);
    if (!last || last.id !== puzzle.id || solved) return;
    feel("slide");
    setHistory((h) => h.slice(0, -1));
    save({ marks: last.marks });
  };

  // A hint first points at a stitch that doesn't belong; otherwise it works out one square from the
  // clues and what is right already, and fills it in.
  const nudge = () => {
    if (solved) return;
    const wrong = marks.findIndex((v, i) => (v === 1 && !puzzle.solution[i]) || (v === -1 && puzzle.solution[i]));
    if (wrong !== -1) {
      setFlash({ cell: wrong, kind: "wrong" });
      feel("nope");
      nope(marks[wrong] === 1 ? stitch(wrong) : cellsRef.current.children[wrong], { far: 6 });
      return;
    }
    const { grid } = solveByLines(puzzle.rows, puzzle.cols, marks);
    let i = grid.findIndex((v, k) => v === 1 && marks[k] !== 1);
    if (i === -1) i = puzzle.solution.findIndex((v, k) => v === 1 && marks[k] !== 1);
    if (i === -1) return;
    const next = marks.map((v, k) => (k === i ? 1 : v));
    setFlash({ cell: i, kind: "nudge" });
    feel("lift");
    setHistory((h) => [...h.slice(-40), { id: puzzle.id, marks }]);
    save({ marks: next, nudges: entry.nudges + 1 });
    finishIfDone(next, marks);
  };

  // One hoop is laid aside, the next one put down.
  const open = (id) => {
    setGallery(false);
    if (id === puzzle.id) return;
    setHistory([]);
    feel("gone");
    show(async () => {
      await clear([hoop.current], { to: { x: -150, y: 20, rotate: -9, scale: 0.94, opacity: 0 }, ms: 200 });
      setFinished(Boolean(state.progress[id]?.solved));
      setFresh(false);
      setState((s) => ({ ...s, current: id }));
    });
  };
  const first = useRef(true);
  useLayoutEffect(() => {
    stop(hoop.current);
    if (first.current) land(hoop.current, { high: 26, lean: 2, hard: 0.16 });
    else {
      spring(hoop.current, { x: 170, y: 16, rotate: 9, scale: 0.96, opacity: 0 }, {}, { kind: "soft" });
      setTimeout(() => feel("set"), 120);
    }
    first.current = false;
  }, [puzzle.id]);
  // A number whose line has just come out right swells once, and rests.
  const numbers = useRef({ id: puzzle.id, rowDone, colDone });
  useEffect(() => {
    const was = numbers.current;
    numbers.current = { id: puzzle.id, rowDone, colDone };
    if (was.id !== puzzle.id || solved) return;
    hoop.current.querySelectorAll(".ps-rows > span").forEach((node, r) => rowDone[r] && !was.rowDone[r] && swell(node, { much: 0.3 }));
    hoop.current.querySelectorAll(".ps-cols > span").forEach((node, c) => colDone[c] && !was.colDone[c] && swell(node, { much: 0.3 }));
  });
  const nextPicture = PUZZLES.find((p, k) => k > PUZZLES.indexOf(puzzle) && !state.progress[p.id]?.solved) ?? PUZZLES.find((p) => !state.progress[p.id]?.solved);

  const closeGallery = useCallback(() => setGallery(false), []);
  // The first line to learn on: one that is stitched all the way across.
  const teachRow = taught || started ? -1 : puzzle.rows.findIndex((hints) => hints.length === 1 && hints[0] === puzzle.w);
  const made = PUZZLES.filter((p) => state.progress[p.id]?.solved).length;
  const words =
    flash?.kind === "wrong"
      ? "that one isn’t part of it"
      : flash?.kind === "nudge"
        ? "the numbers say this one"
        : teachRow >= 0
          ? `${puzzle.w} means all ${puzzle.w} together`
          : mode === "cross"
            ? "mark what stays empty"
            : !started
              ? "how many sit together, in order"
              : "a number fades when its line is right";
  return (
    <Solo
      game={GAME}
      ground="apricot"
      bests={false}
      status={
        <>
          <b>{solved ? "stitched" : "what will it be?"}</b>
          <button type="button" className="ps-all" onClick={() => setGallery(true)} aria-label="all the pictures">
            {made} of {PUZZLES.length}
            <Icon name="grid" size={20} />
          </button>
        </>
      }
      rules={
        <ul>
          <li>
            a number says how many stitches sit <b>together</b> in that row or column. two numbers, two groups, with a gap between.
          </li>
          <li>drag along a line to stitch several at once. mark squares you know stay empty.</li>
          <li>looking is always enough. you never have to guess.</li>
        </ul>
      }
    >
      <div className="ps-table" aria-hidden="true" />
      <div className="solo-col ps" data-solved={solved || undefined} data-fresh={fresh || undefined} data-lifted={lifted || undefined} style={{ "--pair": css(pair), "--weave": css(weave) }}>
        <div className="ps-area" ref={area}>
          <div className="ps-set" data-bare={bare || undefined}>
            {!bare && <Things />}
            <div key={puzzle.id} ref={hoop} className="ps-board" style={{ "--cell": `${cell}px`, "--lift": `${560 + (puzzle.w + puzzle.h) * step}ms`, "--wipe": `${Math.round(2.12 * puzzle.w * step)}ms`, "--n": puzzle.w, "--grow": puzzle.w > 5 ? 1.04 : 0.93, "--up": css(up), "--down": css(down), "--weave": css(weave), "--run": css(run), "--cw": `${clueW(rowClueChars) / 2}px`, "--ch": `${clueH(colClueChars) / 2}px`, gridTemplateColumns: `${clueW(rowClueChars)}px ${cell * puzzle.w}px`, gridTemplateRows: `${clueH(colClueChars)}px ${cell * puzzle.h}px` }}>
              <span className="ps-cloth" aria-hidden="true" />
              <span className="ps-well" aria-hidden="true">
                <i className="ps-linen" />
              </span>
              <div className="ps-cols" style={{ gridTemplateColumns: `repeat(${puzzle.w}, ${cell}px)` }} aria-hidden="true">
                {puzzle.cols.map((hints, c) => (
                  <span key={c} data-done={colDone[c] || undefined}>
                    {(hints.length ? hints : [0]).map((h, k) => (
                      <b key={k}>{h}</b>
                    ))}
                  </span>
                ))}
              </div>
              <div className="ps-rows" style={{ gridTemplateRows: `repeat(${puzzle.h}, ${cell}px)` }} aria-hidden="true">
                {puzzle.rows.map((hints, r) => (
                  <span key={r} data-done={rowDone[r] || undefined} data-teach={r === teachRow || undefined}>
                    {(hints.length ? hints : [0]).map((h, k) => (
                      <b key={k}>{h}</b>
                    ))}
                  </span>
                ))}
              </div>
              <div
                ref={cellsRef}
                className="ps-cells"
                data-ready={(solved && inColour?.url) || undefined}
                role="grid"
                tabIndex={0}
                aria-label={`${puzzle.w} by ${puzzle.h} picture. ${mode} mode. arrow keys move, space marks.`}
                style={{ gridTemplateColumns: `repeat(${puzzle.w}, ${cell}px)` }}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                onKeyDown={onKeyDown}
              >
                {marks.map((v, i) => {
                  const r = Math.floor(i / puzzle.w);
                  const c = i % puzzle.w;
                  return (
                    <span
                      key={i}
                      role="gridcell"
                      className="ps-cell"
                      data-mark={v === 1 ? "stitch" : v === -1 ? "cross" : undefined}
                      data-cursor={cursor === i || undefined}
                      data-flash={flash?.cell === i ? flash.kind : undefined}
                      style={solved && fresh ? { "--d": `${500 + (r + c) * step}ms` } : undefined}
                      aria-label={`row ${r + 1}, column ${c + 1}: ${v === 1 ? "stitched" : v === -1 ? "crossed out" : "empty"}`}
                    >
                      <i className="ps-x" />
                    </span>
                  );
                })}
                {puzzle.w > 5 && [5].map((at) => (
                  <span key={at} className="ps-baste" style={{ left: at * cell, top: at * cell }} aria-hidden="true">
                    <i />
                    <i />
                  </span>
                ))}
                {solved && (
                  <>
                    <Wipe url={inColour?.url} name="colour" fresh={fresh} />
                    <Wipe url={inLines?.url} name="lines" fresh={fresh} />
                  </>
                )}
                {teachRow >= 0 && <Hand move="right" x={cell * 0.5} y={(teachRow + 0.5) * cell} />}
              </div>
              <Still id={`ps-hoop:${across}:${tall}:${light}`} box={hoopBox(across, tall)} width={across + 104} className="ps-hoop">{() => ({ svg: hoopArt(across, tall, { night }) })}</Still>
              {lifted && <Painted id={`ps-bow:${chief(puzzle)}`} box={[-40, -16, 80, 64]} width={70} className="ps-bow">{() => ({ svg: bow(chief(puzzle)) })}</Painted>}
              <span ref={needle} className="ps-needle" aria-hidden="true">
                <Painted id={`ps-needle:${light}`} box={[-6, -62, 72, 68]} width={72}>{() => ({ svg: needleArt(thread) })}</Painted>
              </span>
              <b ref={count} className="ps-count" data-on="no" aria-hidden="true" />
            </div>
          </div>
        </div>
        <div className="ps-foot">
          {lifted ? (
            <div className="ps-done">
              <span aria-hidden="true">
                <Little who="me" size={66} mood="happy" />
                <Little who="them" size={66} mood="happy" flip />
              </span>
              <Say at={`done-${puzzle.id}`}>it’s {puzzle.name}</Say>
              <Go onClick={() => (nextPicture ? open(nextPicture.id) : setGallery(true))}>{nextPicture ? "next picture" : "all the pictures"}</Go>
            </div>
          ) : solved ? null : (
            <>
              <Say at={words}>{words}</Say>
              <Choice label="what a tap does" value={mode} options={MODES} onChange={(next) => (feel("tap"), setMode(next))} />
              <div className="solo-row">
                <Quiet icon="undo" onClick={undo} disabled={!history.length || history.at(-1).id !== puzzle.id}>
                  undo
                </Quiet>
                <Quiet icon="hint" onClick={nudge}>
                  hint
                </Quiet>
              </div>
            </>
          )}
        </div>
        <Card open={gallery} title={`${made} of ${PUZZLES.length} stitched`} onClose={closeGallery} className="ps-pictures">
          <Gallery progress={state.progress} current={puzzle.id} onPick={open} />
        </Card>
      </div>
    </Solo>
  );
}
