import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { haptic } from "../../../../../lib/native.js";
import { celebrate } from "../../../../../shared/effects.js";
import PastimeShell, { PastimeSheet, PausedCard, prefersLessMotion, usePause, useSize } from "../_shared/PastimeShell.jsx";
import { play } from "../_shared/sound.js";
import { load, save } from "../_shared/storage.js";
import { scenePicture, svgUrl } from "../spot-difference/scenes.js";
import { SIZES, canSlide, gapOf, isPuzzle, isSolved, newPuzzle, slide } from "./engine.js";
import "./Game.css";

const GAME = "slide-us";

// Our own drawn pictures. A photo of the two of you goes as a puzzle for your partner (phase 7b):
// "us, in pieces" in play together (shared/duo/us-in-pieces.js), sealed, caption and all.
const DRAWN = [0, 1, 2, 3].map((i) => {
  const picture = scenePicture(i, 11 + i * 7);
  return { id: picture.id, url: svgUrl(picture.svg), caption: picture.title, drawn: true };
});

const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

function restore() {
  const saved = load(GAME) ?? {};
  return {
    pictureId: saved.pictureId ?? null,
    n: SIZES.includes(saved.n) ? saved.n : 3,
    puzzle: isPuzzle(saved.puzzle) ? saved.puzzle : null,
    seconds: Number.isInteger(saved.seconds) ? saved.seconds : 0,
    solved: saved.solved ?? 0,
    best: saved.best ?? {},
  };
}

const HELP = (
  <>
    <p>The picture is cut into squares and mixed up. Slide them back home.</p>
    <ul>
      <li>Tap a square in line with the gap to slide it along (and any squares in between).</li>
      <li>Hold <b>peek</b> to see the whole picture; <b>numbers</b> shows where each square goes.</li>
      <li>3×3 is a gentle start; 5×5 takes a while. Your puzzle waits for you.</li>
    </ul>
  </>
);

export default function SlideUs({ onFinish }) {
  const initial = useMemo(restore, []);
  const pictures = DRAWN;
  const navigate = useNavigate();
  const [state, setState] = useState(initial);
  const [peek, setPeek] = useState(false);
  const [numbers, setNumbers] = useState(false);
  const [finished, setFinished] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const { paused, resume } = usePause();
  const stage = useRef(null);
  const board = useRef(null);
  const { width, height } = useSize(stage);
  const calm = prefersLessMotion();

  const picture = pictures.find((each) => each.id === state.pictureId) ?? pictures[0];
  const n = state.n;
  const puzzle = state.puzzle && state.puzzle.n === n && state.pictureId === picture.id ? state.puzzle : null;
  const solvedNow = puzzle ? isSolved(puzzle) : false;

  // A fresh mix when the picture or size changes (or nothing was saved).
  useEffect(() => {
    if (!picture || puzzle) return;
    setState((old) => ({ ...old, pictureId: picture.id, puzzle: newPuzzle(old.n), seconds: 0 }));
  }, [picture?.id, n]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => save(GAME, state), [state]);

  // The clock runs only while partner A is playing.
  useEffect(() => {
    if (paused || helpOpen || !puzzle || solvedNow || peek) return undefined;
    const id = setInterval(() => setState((old) => ({ ...old, seconds: old.seconds + 1 })), 1000);
    return () => clearInterval(id);
  }, [paused, helpOpen, puzzle, solvedNow, peek]);

  function choose(id, size = n) {
    if (id === picture.id && size === n) return;
    play("tap");
    setFinished(false);
    setState((old) => ({ ...old, pictureId: id, n: size, puzzle: newPuzzle(size), seconds: 0 }));
  }
  function remix() {
    setFinished(false);
    setState((old) => ({ ...old, puzzle: newPuzzle(old.n), seconds: 0 }));
    play("swap");
  }

  function tap(index) {
    if (!puzzle || solvedNow || paused) return;
    if (!canSlide(puzzle, index)) {
      play("nope");
      return;
    }
    const next = slide(puzzle, index);
    play("tap");
    haptic("light");
    setState((old) => ({ ...old, puzzle: next }));
    if (isSolved(next)) {
      const key = `${picture.id}:${n}`;
      setState((old) => {
        const best = old.best[key];
        const record = !best || next.moves < best.moves ? { moves: next.moves, seconds: old.seconds } : best;
        return { ...old, puzzle: next, solved: old.solved + 1, best: { ...old.best, [key]: record } };
      });
      play("win", 3);
      haptic("success");
      setTimeout(() => {
        const rect = board.current?.getBoundingClientRect();
        if (rect) celebrate({ x: (rect.left + rect.width / 2) / window.innerWidth, y: (rect.top + rect.height / 2) / window.innerHeight }, 0.9);
        setFinished(true);
      }, calm ? 100 : 650);
      // The server gives the stickers (the first picture, a first five by five) from the report.
      onFinish?.({ size: n });
    }
  }

  const boardPx = Math.max(240, Math.floor(Math.min(width, height)) || 320);
  const gap = solvedNow ? 0 : Math.max(2, Math.round(boardPx / 120));
  const cell = (boardPx - gap * (n - 1)) / n;
  const gapIndex = puzzle ? gapOf(puzzle) : -1;
  const best = state.best[`${picture?.id}:${n}`];

  return (
    <PastimeShell game={GAME} kicker="us, in pieces · slide them home" help={HELP} onHelp={setHelpOpen}>
      <div className="slide">
        <div className="slide-pictures" role="listbox" aria-label="Pictures">
          {pictures.map((each) => (
            <button key={each.id} type="button" role="option" aria-selected={each.id === picture?.id} className="slide-thumb"
              onClick={() => choose(each.id)} aria-label={each.caption || "a drawn picture"}>
              <img src={each.url} alt="" draggable="false" />
            </button>
          ))}
          <button type="button" className="pastime-button pastime-button--small slide-send" onClick={() => navigate("/world/play?duo=us-in-pieces")}>
            send a photo puzzle ♡
          </button>
        </div>
        <div className="slide-bar">
          <div className="slide-sizes" role="radiogroup" aria-label="How many pieces">
            {SIZES.map((size) => (
              <button key={size} type="button" role="radio" aria-checked={size === n} onClick={() => choose(picture.id, size)}>
                {size}×{size}
              </button>
            ))}
          </div>
          <span className="slide-count">{puzzle?.moves ?? 0} move{puzzle?.moves === 1 ? "" : "s"} · {clock(state.seconds)}</span>
        </div>
        <div className="slide-stage" ref={stage}>
          <div ref={board} className="slide-board" data-solved={solvedNow || undefined} style={{ width: boardPx, height: boardPx }}
            role="grid" aria-label={`Sliding puzzle, ${n} by ${n}`}>
            {puzzle && puzzle.tiles.map((tile, at) => {
              const home = { r: Math.floor(tile / n), c: tile % n };
              const isGap = at === gapIndex;
              if (isGap && !solvedNow) return null;
              const r = Math.floor(at / n), c = at % n;
              return (
                <button key={tile} type="button" className="slide-tile" data-gap={isGap || undefined}
                  style={{ width: cell, height: cell, transform: `translate3d(${c * (cell + gap)}px, ${r * (cell + gap)}px, 0)` }}
                  onClick={() => tap(at)} aria-label={`piece ${tile + 1}${canSlide(puzzle, at) ? ", can slide" : ""}`} tabIndex={canSlide(puzzle, at) ? 0 : -1}>
                  <img src={picture.url} alt="" draggable="false"
                    style={{ width: boardPx, height: boardPx, transform: `translate3d(${-home.c * (cell + gap)}px, ${-home.r * (cell + gap)}px, 0)` }} />
                  {numbers && !solvedNow && <span className="slide-tile__n">{tile + 1}</span>}
                </button>
              );
            })}
            {peek && <img className="slide-peek" src={picture.url} alt="" draggable="false" />}
          </div>
        </div>
        <div className="slide-foot">
          <button type="button" className="pastime-button pastime-button--small slide-peek-button"
            onPointerDown={() => setPeek(true)} onPointerUp={() => setPeek(false)} onPointerLeave={() => setPeek(false)} onPointerCancel={() => setPeek(false)}
            onKeyDown={(event) => (event.key === " " || event.key === "Enter") && setPeek(true)} onKeyUp={() => setPeek(false)}>
            peek 👀
          </button>
          <button type="button" className="pastime-button pastime-button--small" aria-pressed={numbers} onClick={() => setNumbers((on) => !on)}>
            numbers {numbers ? "on" : "off"}
          </button>
          <button type="button" className="pastime-button pastime-button--small" onClick={remix}>mix ↺</button>
        </div>
      </div>
      {paused && puzzle && !solvedNow && <PausedCard onResume={resume} line="the pieces stayed right where you left them." />}
      <PastimeSheet open={finished} title="all in one piece ♡" closeLabel={null}>
        {picture?.caption && <p className="slide-caption">{picture.caption}</p>}
        <p>{n}×{n} in {puzzle?.moves} moves and {clock(state.seconds)}{best && best.moves < (puzzle?.moves ?? 0) ? ` (best: ${best.moves} moves)` : best ? ", your best yet." : "."}</p>
        <div className="slide-done-actions">
          <button type="button" className="pastime-button" onClick={() => setFinished(false)}>look at it</button>
          <button type="button" className="pastime-button pastime-button--primary" onClick={() => {
            const i = pictures.findIndex((each) => each.id === picture.id);
            choose(pictures[(i + 1) % pictures.length].id);
          }}>next picture →</button>
        </div>
      </PastimeSheet>
    </PastimeShell>
  );
}
