import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Solo, { Card, Choice, Go, Hand, Icon, Little, Quiet, Say } from "../../_solo/Solo.jsx";
import { feel } from "../common/feel.js";
import { clock, readStore, useBoxSize, usePageVisible, writeStore } from "../common/hooks.js";
import { solveByLines } from "./lineSolver.js";
import { PUZZLES, hintsFor } from "./puzzles.js";
import "./picture-stitch.css";

// Picture stitch: the numbers say how many stitches sit together in a row or a column. Every line
// right, and the thread takes its real colours. Linen in a frame, one finger, no clock to beat.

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

function Mini({ puzzle, marks, solved }) {
  return (
    <span className="ps-mini" style={{ "--w": puzzle.w }} aria-hidden="true">
      {puzzle.solution.map((v, i) => (
        <i key={i} style={solved ? { background: puzzle.colours[i] ?? "transparent" } : marks?.[i] === 1 ? { background: "var(--ps-thread)" } : undefined} />
      ))}
    </span>
  );
}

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
              const begun = entry?.marks?.some((m) => m === 1);
              return (
                <button key={p.id} type="button" data-solved={entry?.solved || undefined} aria-pressed={p.id === current} onClick={() => onPick(p.id)} aria-label={entry?.solved ? p.name : `a ${p.w} by ${p.h} picture${begun ? ", still open" : ""}`}>
                  {entry?.solved || begun ? <Mini puzzle={p} marks={entry.marks} solved={entry.solved} /> : <span className="ps-gallery__new">?</span>}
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
  const [right, setRight] = useState({ cells: new Map(), key: 0 }); // the line that just came out right
  const area = useRef(null);
  const cellsRef = useRef(null);
  const drag = useRef(null);
  const visible = usePageVisible();
  const size = useBoxSize(area);
  const puzzle = byId[state.current];
  const entry = state.progress[puzzle.id] ?? blank(puzzle);
  const { marks, solved } = entry;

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
    const across = (size.width - 22 - clueW(rowClueChars)) / puzzle.w;
    const down = (size.height - 12 - clueH(colClueChars)) / puzzle.h;
    return Math.max(22, Math.min(70, Math.floor(Math.min(across, down))));
  }, [size, rowClueChars, colClueChars, puzzle]);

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
    if (!cells.size) return;
    setRight((was) => ({ cells, key: was.key + 1 }));
    feel("good");
  }
  function learn() {
    if (taught) return;
    writeStore(HOWTO, true);
    setTaught(true);
  }

  function finishIfDone(next, before) {
    if (!isDone(next, puzzle)) return before && answer(before, next);
    save({ marks: next, solved: true });
    feel("win");
    // The server counts the different pictures stitched (every one of them earns a sticker).
    onFinish?.({ picture: puzzle.id });
  }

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
    if (action === -2) return; // a cross can't be stitched over (and the other way round): clear it first
    const next = paint(at, at, marks, action, origin);
    drag.current = { start: at, base: marks, action, origin, axis: null, last: i, latest: next };
    setCursor(i);
    feel(action === 0 ? "tap" : "place");
    save({ marks: next });
  };
  const onPointerMove = (event) => {
    const d = drag.current;
    if (!d) return;
    const at = cellAt(event);
    if (!at) return;
    // A drag sticks to the row or the column it set off along.
    d.axis ??= at.r !== d.start.r || at.c !== d.start.c ? (Math.abs(at.r - d.start.r) > Math.abs(at.c - d.start.c) ? "col" : "row") : null;
    const target = d.axis === "row" ? { r: d.start.r, c: at.c } : d.axis === "col" ? { r: at.r, c: d.start.c } : at;
    const i = target.r * puzzle.w + target.c;
    if (i === d.last) return;
    d.last = i;
    setCursor(i);
    feel("tap");
    d.latest = paint(d.start, target, d.base, d.action, d.origin);
    save({ marks: d.latest });
  };
  const onPointerUp = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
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
    feel("tap");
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
      feel("oops");
      return;
    }
    const { grid } = solveByLines(puzzle.rows, puzzle.cols, marks);
    let i = grid.findIndex((v, k) => v === 1 && marks[k] !== 1);
    if (i === -1) i = puzzle.solution.findIndex((v, k) => v === 1 && marks[k] !== 1);
    if (i === -1) return;
    const next = marks.map((v, k) => (k === i ? 1 : v));
    setFlash({ cell: i, kind: "nudge" });
    feel("good");
    setHistory((h) => [...h.slice(-40), { id: puzzle.id, marks }]);
    save({ marks: next, nudges: entry.nudges + 1 });
    finishIfDone(next, marks);
  };

  const open = (id) => {
    feel("tap");
    setGallery(false);
    setHistory([]);
    setState((s) => ({ ...s, current: id }));
  };
  const nextPicture = PUZZLES.find((p, k) => k > PUZZLES.indexOf(puzzle) && !state.progress[p.id]?.solved) ?? PUZZLES.find((p) => !state.progress[p.id]?.solved);

  const closeGallery = useCallback(() => setGallery(false), []);
  // The first line to learn on: one that is stitched all the way across.
  const teachRow = taught || started ? -1 : puzzle.rows.findIndex((hints) => hints.length === 1 && hints[0] === puzzle.w);
  const count = PUZZLES.filter((p) => state.progress[p.id]?.solved).length;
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
            {count} of {PUZZLES.length}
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
      <div className="solo-col ps" data-solved={solved || undefined}>
        <div className="ps-area" ref={area}>
          <div className="ps-board" key={puzzle.id} style={{ "--cell": `${cell}px`, "--cw": `${clueW(rowClueChars) / 2}px`, "--ch": `${clueH(colClueChars) / 2}px`, gridTemplateColumns: `${clueW(rowClueChars)}px ${cell * puzzle.w}px`, gridTemplateRows: `${clueH(colClueChars)}px ${cell * puzzle.h}px` }}>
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
            <span className="ps-frame" aria-hidden="true" />
            <div
              ref={cellsRef}
              className="ps-cells"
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
                    data-five-right={(c + 1) % 5 === 0 && c < puzzle.w - 1 ? true : undefined}
                    data-five-bottom={(r + 1) % 5 === 0 && r < puzzle.h - 1 ? true : undefined}
                    data-right={right.cells.has(i) ? (right.key % 2 ? "a" : "b") : undefined}
                    style={solved && puzzle.colours[i] ? { "--thread": puzzle.colours[i], "--d": `${(r + c) * 35}ms` } : { "--k": right.cells.get(i) ?? 0 }}
                    aria-label={`row ${r + 1}, column ${c + 1}: ${v === 1 ? "stitched" : v === -1 ? "crossed out" : "empty"}`}
                  />
                );
              })}
              {teachRow >= 0 && <Hand move="right" x={cell * 0.5} y={(teachRow + 0.5) * cell} />}
            </div>
          </div>
        </div>
        <div className="ps-foot">
          {solved ? (
            <div className="ps-done">
              <span aria-hidden="true">
                <Little who="me" size={66} mood="happy" />
                <Little who="them" size={66} mood="happy" flip />
              </span>
              <Say at={`done-${puzzle.id}`}>it’s {puzzle.name}</Say>
              <Go onClick={() => (nextPicture ? open(nextPicture.id) : setGallery(true))}>{nextPicture ? "next picture" : "all the pictures"}</Go>
            </div>
          ) : (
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
        <Card open={gallery} title={`${count} of ${PUZZLES.length} stitched`} onClose={closeGallery} className="ps-pictures">
          <Gallery progress={state.progress} current={puzzle.id} onPick={open} />
        </Card>
      </div>
    </Solo>
  );
}
