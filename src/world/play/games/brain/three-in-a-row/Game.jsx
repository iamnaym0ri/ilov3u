import { useEffect, useRef, useState } from "react";
import Solo, { Choice, Go, Hand, Little, Quiet, Say } from "../../_solo/Solo.jsx";
import { feel } from "../common/feel.js";
import { readStore, usePageVisible, useReducedMotion, writeStore } from "../common/hooks.js";
import { LEVELS, buddyMove, describeMove, emptyBoard, outcome, winner } from "./logic.js";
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

const Blossom = ({ tilt }) => (
  <svg viewBox="0 0 100 100" className="ttt-piece" style={{ "--tilt": `${tilt}deg` }} aria-hidden="true">
    <g stroke="#a3234a" strokeWidth="4.200" strokeLinejoin="round">
      <path
        d="M50 47C33 38 31 14 44 13 48 12.700 50 17 50 19 50 17 52 12.700 56 13 69 14 67 38 50 47ZM53 48.500C56.500 29.500 78.600 20.200 83.600 32.300 85 36 81.600 39.200 79.700 39.800 81.600 39.200 86.300 39.900 87.200 43.700 90.200 56.400 66.700 61.900 53 48.500ZM52 51.500C71.100 49.200 86.800 67.400 76.900 75.900 73.800 78.300 69.700 76 68.500 74.400 69.700 76 70.500 80.700 67.200 82.700 56.100 89.600 43.700 68.900 52 51.500ZM48 51.500C56.300 68.900 43.900 89.600 32.800 82.700 29.500 80.700 30.300 76 31.500 74.400 30.300 76 26.200 78.300 23.100 75.900 13.200 67.400 28.900 49.200 48 51.500ZM47 48.500C33.300 61.900 9.800 56.400 12.800 43.700 13.700 39.900 18.400 39.200 20.300 39.800 18.400 39.200 15 36 16.400 32.300 21.400 20.200 43.500 29.500 47 48.500Z"
        fill="#f58aa8"
      />
      <path d="M50 40c0-6-1-11-2.500-14M58 45.500c5-3.500 9-5.500 13-6M56 57c4 4 7 8 8 12M44 57c-4 4-7 8-8 12M42 45.500c-5-3.500-9-5.500-13-6" fill="none" strokeWidth="2.600" strokeLinecap="round" opacity=".5" />
      <circle cx="50" cy="51" r="9.500" fill="#f9cf62" stroke="#a3681f" strokeWidth="3.600" />
    </g>
  </svg>
);
const Sprig = ({ tilt }) => (
  <svg viewBox="0 0 100 100" className="ttt-piece" style={{ "--tilt": `${tilt}deg` }} aria-hidden="true">
    <g stroke="#2f6446" strokeWidth="4.200" strokeLinejoin="round" strokeLinecap="round">
      <path d="M48 92C49 74 50 56 52 40" fill="none" strokeWidth="5" />
      <path d="M52 42C40 32 41 15 54 8 65 18 64 34 52 42Z" fill="#a9dba0" />
      <path d="M50.500 60C34 61 20 51 18 35 35 33 48 43 50.500 60Z" fill="#8bca8f" />
      <path d="M51.500 55C53 40 66 30 82 31 82 47 69 57 51.500 55Z" fill="#8bca8f" />
      <path d="M49 80C36 84 22 78 16 66 29 61 43 66 49 80Z" fill="#a9dba0" />
      <path d="M49.500 76C54 63 68 57 82 61 79 74 65 82 49.500 76Z" fill="#a9dba0" />
      <path d="M53 34c.5-6 1-11 1-16M44 52c-6-4-11-7-16-10M58 49c6-4 10-7 15-11M42 75c-5-3-10-5-15-6M57 73c5-3 10-6 15-7" fill="none" strokeWidth="2.400" opacity=".45" />
    </g>
  </svg>
);
const TILTS = [-8, 5, -3, 7, -6, 3, -4, 8, -2];
const centre = (i) => [50 + (i % 3) * 100, 50 + Math.floor(i / 3) * 100];

function Board({ board, onPlay, disabled, won, last, hand }) {
  const line = won?.line;
  const [a, b] = line ? [centre(line[0]), centre(line[2])] : [];
  // The thread runs a little past the two outer pieces.
  const past = (p, q) => p.map((v, k) => v + Math.sign(v - q[k]) * 30);
  return (
    <div className="ttt-board" role="grid" aria-label="the board">
      {Array.from({ length: 9 }, (_, i) => {
        const cell = board[i];
        return (
          <button
            key={i}
            type="button"
            role="gridcell"
            className="ttt-cell"
            data-piece={cell || undefined}
            data-last={last === i || undefined}
            data-in-line={line?.includes(i) || undefined}
            data-out={(line && !line.includes(i)) || undefined}
            style={line?.includes(i) ? { "--at": line.indexOf(i) } : undefined}
            disabled={disabled || Boolean(cell)}
            aria-label={`row ${Math.floor(i / 3) + 1}, column ${(i % 3) + 1}: ${cell === "you" ? "your blossom" : cell === "buddy" ? "a sprig" : "empty"}`}
            onPointerDown={(event) => event.isPrimary && onPlay(i)}
            onClick={(event) => event.detail === 0 && onPlay(i)}
          >
            {cell === "you" && <Blossom tilt={TILTS[i]} />}
            {cell === "buddy" && <Sprig tilt={-TILTS[i]} />}
            {hand && i === 4 && <Hand x="54%" y="50%" />}
          </button>
        );
      })}
      {line && (
        <svg viewBox="0 0 300 300" className="ttt-thread" aria-hidden="true">
          <path pathLength="1" d={`M${past(a, b).join(" ")}L${past(b, a).join(" ")}`} />
        </svg>
      )}
    </div>
  );
}

export default function ThreeInARow({ onFinish }) {
  const [game, setGame] = useState(restore);
  const [taught, setTaught] = useState(() => readStore(HOWTO, false));
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  const { level, board, turn, tally } = game;
  const result = outcome(board);
  const won = winner(board);
  const score = tally[level] ?? blankTally();
  const empty = board.every((cell) => !cell);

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
    if (turn !== "you" || result || board[i]) return;
    if (!taught) {
      writeStore(HOWTO, true);
      setTaught(true);
    }
    const next = [...board];
    next[i] = "you";
    const event = describeMove(board, next, "you");
    const counted = finish(game, next);
    if (counted) {
      setGame({ ...game, board: next, last: i, turn: null, tally: counted, comment: said("over"), talk: game.talk + 1 });
      feel(outcome(next) === "you" ? "win" : "good");
      return;
    }
    feel("place");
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
          if (counted) {
            feel(outcome(next) === "buddy" ? "oops" : "good");
            return { ...state, board: next, last: i, turn: null, tally: counted, comment: said("over"), talk: state.talk + 1 };
          }
          feel("tap");
          return { ...state, board: next, last: i, turn: "you", comment: said(`their-${event}`), talk: state.talk + 1 };
        }),
      reduced ? 450 : 620,
    );
    return () => clearTimeout(timer);
  }, [turn, result, visible, reduced]);

  const again = (nextLevel = level) => {
    feel("tap");
    setGame((state) => newRound(nextLevel, state.games + 1, state.tally));
  };

  const notes = WORDS[game.comment?.text];
  const words = result === "you" ? "three in a row!" : result === "buddy" ? "three for them this time" : result === "draw" ? "nobody’s. a good fight" : turn === "buddy" ? "…" : notes ? notes[game.talk % notes.length] : empty ? "you start" : "your turn";
  return (
    <Solo
      game={GAME}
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
      <div className="solo-col ttt" data-result={result || undefined}>
        <div className="ttt-two" aria-label={`you ${score.you}, them ${score.buddy}, draws ${score.draw}`} role="img">
          <span data-turn={(turn === "you" && !result) || undefined}>
            <Little who="me" size={84} mood={result === "you" ? "happy" : "awake"} sit={result !== "you"} />
            <b>{score.you}</b>
          </span>
          {score.draw > 0 && (
            <small>
              {score.draw} {score.draw === 1 ? "draw" : "draws"}
            </small>
          )}
          <span data-turn={(turn === "buddy" && !result) || undefined}>
            <b>{score.buddy}</b>
            <Little who="them" size={84} mood={result === "buddy" ? "happy" : level === "sleepy" && turn !== "buddy" ? "asleep" : "awake"} sit={result !== "buddy"} flip />
          </span>
        </div>
        <div className="ttt-wall">
          <Board key={game.games} board={board} onPlay={play} disabled={turn !== "you" || Boolean(result)} won={won} last={game.last} hand={!taught && turn === "you"} />
        </div>
        <div className="ttt-foot">
          <Say at={game.talk} tone={turn === "buddy" ? "soft" : undefined}>
            {words}
          </Say>
          {result && (
            <Go className="ttt-again" onClick={() => again()}>
              again
            </Go>
          )}
          {result || empty ? (
            <Choice label="how sharp they are" value={level} options={MOODS} onChange={again} />
          ) : (
            <div className="solo-row">
              <Quiet icon="again" onClick={() => again()}>
                start over
              </Quiet>
            </div>
          )}
        </div>
      </div>
    </Solo>
  );
}
