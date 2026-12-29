import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { haptic } from "../../../../../lib/native.js";
import { celebrate } from "../../../../../shared/effects.js";
import PastimeShell, { PastimeSheet, PausedCard, prefersLessMotion, usePause } from "../_shared/PastimeShell.jsx";
import { play } from "../_shared/sound.js";
import { load, save } from "../_shared/storage.js";
import { scenePicture, svgUrl } from "../spot-difference/scenes.js";
import { SIZES, canSlide, isPuzzle, isSolved, newPuzzle, slide } from "./engine.js";
import { PeekButton, PieceBoard } from "./Pieces.jsx";
import "./Game.css";

const GAME = "slide-us";

// Our own drawn pictures. A photo of the two of you goes as a puzzle for your partner (phase 7b):
// "us, in pieces" in play together (shared/duo/us-in-pieces.js), sealed, caption and all.
const DRAWN = [0, 1, 2, 3].map((i) => {
  const picture = scenePicture(i, 11 + i * 7);
  return { id: picture.id, url: svgUrl(picture.svg), caption: picture.title, drawn: true };
});

// The puzzle explains itself: how to play waits behind the "?" and never opens on its own.
const seen = load("seen-help", {});
if (!seen[GAME]) save("seen-help", { ...seen, [GAME]: 1 });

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
    <p>the picture is cut into squares and mixed up. slide them back home.</p>
    <ul>
      <li>slide or tap a square in line with the gap; the ones between go along.</li>
      <li>hold <b>peek</b> to see the whole picture. <b>123</b> puts a number on every square.</li>
      <li>3×3 is a gentle start, 5×5 takes a while. your puzzle waits for you.</li>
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
  const board = useRef(null);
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

  const best = state.best[`${picture?.id}:${n}`];

  return (
    <PastimeShell game={GAME} kicker={picture?.caption ?? "slide them home"} help={HELP} onHelp={setHelpOpen}>
      <div className="slide">
        <div className="slide-room">
          <div ref={board} className="slide-frame" data-solved={solvedNow || undefined}>
            {puzzle && <PieceBoard src={picture.url} puzzle={puzzle} solved={solvedNow} onSlide={solvedNow || paused ? undefined : tap} numbers={numbers} peek={peek} label={`a sliding puzzle, ${n} by ${n}`} />}
          </div>
        </div>
        <p className="slide-count">
          {puzzle?.moves ?? 0} {puzzle?.moves === 1 ? "move" : "moves"}, {clock(state.seconds)}
          {best && <span>best {best.moves}</span>}
        </p>
        <div className="slide-tools">
          <PeekButton src={picture.url} onPeek={setPeek} />
          <button type="button" className="slide-round" aria-pressed={numbers} aria-label="numbers on the squares" onClick={() => (setNumbers((on) => !on), haptic("light"))}>
            123
          </button>
          <button type="button" className="slide-round" onClick={remix} aria-label="mix them again">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 7h3.5c5 0 5 10 10 10H20M4 17h3.5c1.7 0 2.8-1.1 3.7-2.6M13.4 9.3C14.3 7.9 15.5 7 17.5 7H20M17.5 4.3 20.2 7l-2.7 2.7M17.5 14.3l2.7 2.7-2.7 2.7" />
            </svg>
          </button>
        </div>
        <div className="slide-choose">
          <div className="slide-pictures" role="radiogroup" aria-label="the pictures">
            {pictures.map((each) => (
              <button key={each.id} type="button" role="radio" aria-checked={each.id === picture?.id} className="slide-thumb" onClick={() => choose(each.id)} aria-label={each.caption || "a drawn picture"}>
                <img src={each.url} alt="" draggable="false" />
              </button>
            ))}
          </div>
          <div className="slide-sizes" role="radiogroup" aria-label="how many pieces">
            {SIZES.map((size) => (
              <button key={size} type="button" role="radio" aria-checked={size === n} aria-label={`${size} by ${size}`} onClick={() => choose(picture.id, size)}>
                {size}×{size}
              </button>
            ))}
          </div>
        </div>
        <button type="button" className="slide-send" onClick={() => navigate("/world/play?duo=us-in-pieces")}>
          cut up a photo of us for them ♡
        </button>
      </div>
      {paused && puzzle && !solvedNow && <PausedCard onResume={resume} line="the pieces stayed right where you left them." />}
      <PastimeSheet open={finished} title="all in one piece ♡" closeLabel={null}>
        {picture?.caption && <p className="slide-caption">{picture.caption}</p>}
        <p>{n}×{n} in {puzzle?.moves} moves and {clock(state.seconds)}{best && best.moves < (puzzle?.moves ?? 0) ? `. your best is ${best.moves}.` : best ? ", your best yet." : "."}</p>
        <div className="slide-done-actions">
          <button type="button" className="pastime-button" onClick={() => setFinished(false)}>look at it</button>
          <button type="button" className="pastime-button pastime-button--primary" onClick={() => {
            const i = pictures.findIndex((each) => each.id === picture.id);
            choose(pictures[(i + 1) % pictures.length].id);
          }}>next picture</button>
        </div>
      </PastimeSheet>
    </PastimeShell>
  );
}
