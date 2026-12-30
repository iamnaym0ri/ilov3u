import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Solo, { Choice, Go, Hand, Little, Quiet, Say } from "../../_solo/Solo.jsx";
import { feel } from "../../_solo/feel.js";
import { Painted, Still, usePicture } from "../../_solo/paint.jsx";
import { burst, clear, fly, hop, land, nope, squash, stop } from "../../_solo/motion.js";
import { Roll, useShow } from "../../_solo/show.jsx";
import { readStore, usePageVisible, useReducedMotion, writeStore } from "../common/hooks.js";
import { LEVELS, buddyMove, describeMove, emptyBoard, outcome, winner } from "./logic.js";
import { BLANKET, BOARD, PIECE, blanket, board as plank, meadow, piece, puff } from "./picnic.js";
import "./three-in-a-row.css";

// Three in a row: your little one with the blossoms, theirs with the sprigs, in three moods (sleepy
// makes real mistakes, focused never does). In what is saved the other side is called "buddy".

const GAME = "three-in-a-row";
const SAVE = "ilov3u:brain:three-in-a-row";
const HOWTO = "ilov3u:brain:three-in-a-row:howto";
const MOODS = [
  ["sleepy", "sleepy", "slips up"],
  ["thoughtful", "thoughtful", "a fair match"],
  ["focused", "focused", "never slips"],
];
const blankTally = () => ({ you: 0, buddy: 0, draw: 0 });

function newRound(level, games, tally) {
  const starter = games % 2 === 0 ? "you" : "buddy";
  return { level, board: emptyBoard(), starter, turn: starter, games, tally, comment: said("start"), last: null, talk: games };
}
/** What just happened. It is saved as earlier versions saved their lines ({ text, expression }). */
function said(event) {
  return { text: event, expression: "curious" };
}
const WORDS = {
  threat: ["two together. watch that", "look closely now"],
  block: ["blocked", "just in time"],
  fork: ["two ways at once. clever"],
  "their-threat": ["mind the line", "two of theirs together"],
  "their-block": ["blocked you", "saw that one"],
  "their-fork": ["two ways at once. careful"],
};

function restore() {
  const saved = readStore(SAVE, null);
  if (saved?.board?.length === 9 && LEVELS.includes(saved.level)) return { ...saved, last: null };
  return newRound("thoughtful", 0, Object.fromEntries(LEVELS.map((level) => [level, blankTally()])));
}

const night = () => document.documentElement.dataset.scheme === "dark";
const FREE = { width: undefined, height: undefined };
const face = (who, kind) => ({ svg: piece(who, kind) });
const WIDE = 104; // px a piece is painted for
/** A turned wooden piece, and painted on it a blossom or a sprig. */
const Token = ({ who, tilt, kind }) => (
  <span className="ttt-token" data-who={who} aria-hidden="true">
    <Painted now id={`ttt-${who}${kind}`} box={PIECE} width={WIDE} style={{ ...FREE, rotate: `${tilt}deg` }}>{face(who, kind)}</Painted>
  </span>
);
/** All six are painted before the first one is put down. */
function usePieces() {
  usePicture("ttt-you0", face("you", 0), PIECE, WIDE);
  usePicture("ttt-you1", face("you", 1), PIECE, WIDE);
  usePicture("ttt-you2", face("you", 2), PIECE, WIDE);
  usePicture("ttt-buddy0", face("buddy", 0), PIECE, WIDE);
  usePicture("ttt-buddy1", face("buddy", 1), PIECE, WIDE);
  usePicture("ttt-buddy2", face("buddy", 2), PIECE, WIDE);
}
const TILTS = [-8, 5, -3, 7, -6, 3, -4, 8, -2];
const centre = (i) => [50 + (i % 3) * 100, 50 + Math.floor(i / 3) * 100];

/** Not a ruler's line: a thread that somebody has pulled through. */
const sewn = ([x, y], [u, v]) => `M${x} ${y}Q${(x + u) / 2 + (y - v) * 0.03} ${(y + v) / 2 + (u - x) * 0.03} ${u} ${v}`;

function Board({ board, onPlay, disabled, won, hand, cells }) {
  const line = won?.line;
  const [a, b] = line ? [centre(line[0]), centre(line[2])] : [];
  // The thread runs a little past the two outer pieces.
  const past = (p, q) => p.map((v, k) => v + Math.sign(v - q[k]) * 30);
  return (
    <div className="ttt-board" role="grid" aria-label="the board">
      <Still id={`ttt-board:${night()}`} box={BOARD} width={380} className="ttt-plank" style={FREE}>{{ svg: plank(night()) }}</Still>
      {Array.from({ length: 9 }, (_, i) => {
        const cell = board[i];
        return (
          <button
            key={i}
            ref={(node) => void (cells.current[i] = node)}
            type="button"
            role="gridcell"
            className="ttt-cell"
            data-piece={cell || undefined}
            data-in-line={line?.includes(i) || undefined}
            data-out={(line && !line.includes(i)) || undefined}
            aria-disabled={disabled || Boolean(cell) || undefined}
            aria-label={`row ${Math.floor(i / 3) + 1}, column ${(i % 3) + 1}: ${cell === "you" ? "your blossom" : cell === "buddy" ? "a sprig" : "empty"}`}
            onPointerDown={(event) => event.isPrimary && onPlay(i)}
            onClick={(event) => event.detail === 0 && onPlay(i)}
          >
            {cell && <Token who={cell} tilt={cell === "you" ? TILTS[i] : -TILTS[i]} kind={(i * 2 + Math.floor(i / 3)) % 3} />}
            {hand && i === 4 && <Hand x="54%" y="50%" />}
          </button>
        );
      })}
      {line && (
        <svg viewBox="0 0 300 300" className="ttt-thread" aria-hidden="true">
          <path pathLength="1" d={sewn(past(a, b), past(b, a))} />
          <path pathLength="1" d={sewn(past(a, b), past(b, a))} />
          <path pathLength="60" d={sewn(past(a, b), past(b, a))} />
        </svg>
      )}
    </div>
  );
}

/** Where they play: a blanket on a meadow. */
const Meadow = () => (
  <div className="ttt-meadow" aria-hidden="true">
    <Still id={`ttt-meadow:${night()}`} box={[0, 0, 414, 896]} width={414} className="ttt-field" style={FREE}>{{ svg: meadow(night()) }}</Still>
    {[0, 1].map((i) => <Painted key={i} id={`ttt-cloud${i}:${night()}`} box={[-56, -30, 112, 52]} width={i ? 74 : 96} className="ttt-cloud">{{ svg: puff(night(), i) }}</Painted>)}
  </div>
);
const Blanket = () => <Still id={`ttt-blanket:${night()}`} box={BLANKET} width={430} className="ttt-blanket" style={FREE}>{{ svg: blanket(night()) }}</Still>;

export default function ThreeInARow({ onFinish }) {
  const [game, setGame] = useState(restore);
  const [taught, setTaught] = useState(() => readStore(HOWTO, false));
  const visible = usePageVisible();
  usePieces();
  const reduced = useReducedMotion();
  const { level, board, turn, tally } = game;
  const result = outcome(board);
  const won = winner(board);
  const score = tally[level] ?? blankTally();
  const empty = board.every((cell) => !cell);
  const cells = useRef([]);
  const [mine, theirs, stage] = [useRef(null), useRef(null), useRef(null)];
  const show = useShow();
  const tokens = () => cells.current.map((cell) => cell?.querySelector(".ttt-token"));
  const middle = (node) => {
    const [a, b] = [node.getBoundingClientRect(), stage.current.getBoundingClientRect()];
    return [a.left - b.left + a.width / 2, a.top - b.top + a.height / 2];
  };

  // Every piece put down: yours falls from your finger, theirs is thrown over from where they sit; the board gives way under both.
  const count = board.filter(Boolean).length;
  const before = useRef(count);
  useLayoutEffect(() => {
    const [was, i] = [before.current, game.last];
    before.current = count;
    if (count !== was + 1 || i == null) return;
    const cell = cells.current[i];
    const token = cell?.querySelector(".ttt-token");
    const you = board[i] === "you";
    const hit = () => {
      feel("set", 0, { quiet: false });
      squash(cell.parentElement, { hard: 0.09 });
    };
    if (you) land(token, { high: 40, lean: i % 2 ? 12 : -12, hit });
    else {
      hop(theirs.current, { high: 9 });
      fly(token, theirs.current.getBoundingClientRect(), cell.getBoundingClientRect(), { arc: 54, ms: 330, scale: [0.6, 1], spin: -170, lands: 1, hit });
    }
    if (won)
      show(async (rest) => {
        await rest(you ? 330 : 560);
        for (const [n, at] of won.line.entries()) {
          hop(tokens()[at], { high: 15, lean: n % 2 ? -7 : 7 });
          feel("step", n + 1);
          await rest(105);
        }
        await rest(120);
        const who = (you ? mine : theirs).current;
        if (you) feel("win");
        hop(who, { high: 20 });
        burst(stage.current, ...middle(who), { count: 8, kinds: you ? ["petal", "heart"] : ["petal"], far: 54 });
      });
    else if (result) feel("right");
  }, [count]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => writeStore(SAVE, { ...game, last: null }), [game]);
  // A finished round goes to the server once, whoever made the last move (its stickers: a win
  // against "thoughtful", a draw against "focused").
  const roundKey = `${level}:${game.games}`;
  const reported = useRef(result ? roundKey : null);
  useEffect(() => {
    if (!result || turn !== null || reported.current === roundKey) return;
    reported.current = roundKey;
    onFinish?.({ level, outcome: result === "you" ? "win" : result === "buddy" ? "loss" : "draw" });
  }, [result, turn, roundKey, level, onFinish]);

  function finish(state, next) {
    const ended = outcome(next);
    if (!ended) return null;
    const before = state.tally[state.level] ?? blankTally();
    return { ...state.tally, [state.level]: { ...before, [ended]: (before[ended] ?? 0) + 1 } };
  }

  function play(i) {
    if (result || turn === null) return;
    // (Taken, or not your turn yet: it says so where the finger is.)
    if (board[i]) return void (nope(cells.current[i].querySelector(".ttt-token"), { far: 5 }), feel("nope"));
    if (turn !== "you") return;
    if (!taught) {
      writeStore(HOWTO, true);
      setTaught(true);
    }
    const next = [...board];
    next[i] = "you";
    const event = describeMove(board, next, "you");
    const counted = finish(game, next);
    if (counted) {
      return void setGame({ ...game, board: next, last: i, turn: null, tally: counted, comment: said("over"), talk: game.talk + 1 });
    }
    setGame({ ...game, board: next, last: i, turn: "buddy", comment: said(event), talk: game.talk + 1 });
  }

  // Their turn: a moment to think, and never while the app is in the background.
  useEffect(() => {
    if (turn !== "buddy" || result || !visible) return undefined;
    const timer = setTimeout(
      () =>
        setGame((state) => {
          if (state.turn !== "buddy" || outcome(state.board)) return state;
          const i = buddyMove(state.board, state.level);
          const next = [...state.board];
          next[i] = "buddy";
          const event = describeMove(state.board, next, "buddy");
          const counted = finish(state, next);
          if (counted) return { ...state, board: next, last: i, turn: null, tally: counted, comment: said("over"), talk: state.talk + 1 };
          return { ...state, board: next, last: i, turn: "you", comment: said(`their-${event}`), talk: state.talk + 1 };
        }),
      reduced ? 450 : 760, // (your piece has come to rest, they look at it, then they throw)
    );
    return () => clearTimeout(timer);
  }, [turn, result, visible, reduced]);

  // The pieces are gathered up, each to whose it is, and the next round lies ready.
  const again = (nextLevel = level) => {
    const next = () => setGame((state) => newRound(nextLevel, state.games + 1, state.tally));
    if (empty) return feel("tap"), next();
    feel("gone");
    show(async () => {
      await clear(tokens(), { to: (i, node) => ({ x: node.dataset.who === "you" ? -70 : 70, y: -90, rotate: node.dataset.who === "you" ? -50 : 50, scale: 0.4, opacity: 0 }), step: 24, ms: 230 });
      next();
    });
  };
  useLayoutEffect(() => tokens().forEach((token) => token && stop(token)), [game.games]); // eslint-disable-line react-hooks/exhaustive-deps

  const notes = WORDS[game.comment?.text];
  const words = result === "you" ? "three in a row!" : result === "buddy" ? "three for them this time" : result === "draw" ? "nobody’s. a good fight" : turn === "buddy" ? "…" : notes ? notes[game.talk % notes.length] : empty ? "you start" : "your turn";
  return (
    <Solo
      game={GAME}
      ground="sky"
      bests={false}
      rules={
        <ul>
          <li>
            you have the <b>blossoms</b>. take turns putting one down.
          </li>
          <li>three in a line wins: across, down or corner to corner.</li>
          <li>you take turns going first. choose how sharp they are before a round.</li>
        </ul>
      }
    >
      <Meadow />
      <div ref={stage} className="solo-col ttt" data-result={result || undefined}>
        <div className="ttt-place">
          <div className="ttt-set">
          <Blanket />
          <div className="ttt-two" aria-label={`you ${score.you}, them ${score.buddy}, draws ${score.draw}`} role="img">
            <span data-turn={(turn === "you" && !result) || undefined}>
              <i ref={mine}>
                <Little who="me" size={92} mood={result === "you" ? "happy" : "awake"} sit={result !== "you"} />
              </i>
              <b>
                <Roll value={score.you} />
              </b>
            </span>
            {score.draw > 0 && (
              <small>
                {score.draw} {score.draw === 1 ? "draw" : "draws"}
              </small>
            )}
            <span data-turn={(turn === "buddy" && !result) || undefined}>
              <b>
                <Roll value={score.buddy} />
              </b>
              <i ref={theirs}>
                <Little who="them" size={92} mood={result === "buddy" ? "happy" : level === "sleepy" && turn !== "buddy" ? "asleep" : "awake"} sit={result !== "buddy"} flip />
              </i>
            </span>
          </div>
          <Board board={board} cells={cells} onPlay={play} disabled={turn !== "you" || Boolean(result)} won={won} hand={!taught && turn === "you"} />
          </div>
        </div>
        <div className="ttt-foot">
          <Say at={game.talk} tone={turn === "buddy" ? "soft" : undefined}>
            {words}
          </Say>
          {result || empty ? (
            <Choice label="how sharp they are" value={level} options={MOODS} onChange={again} />
          ) : (
            <div className="solo-row">
              <Quiet icon="again" onClick={() => again()}>
                start over
              </Quiet>
            </div>
          )}
          {result && (
            <Go className="ttt-again" onClick={() => again()}>
              again
            </Go>
          )}
        </div>
      </div>
    </Solo>
  );
}
