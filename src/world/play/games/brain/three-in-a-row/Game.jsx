import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Solo, { Choice, Go, Hand, Little, Quiet, Say } from "../../_solo/Solo.jsx";
import { feel } from "../../_solo/feel.js";
import { burst, clear, fly, hop, land, nope, squash, stop } from "../../_solo/motion.js";
import { Roll, useShow } from "../../_solo/show.jsx";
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

/** A turned wooden piece: its edge, its painted face, one light on it, and on it a blossom or a sprig. */
const Token = ({ who, tilt }) => (
  <svg viewBox="0 0 100 100" className="ttt-token" data-who={who} style={{ rotate: `${tilt}deg` }} aria-hidden="true">
    <path className="ttt-token__edge" d="M6 50v7c0 22.500 19.700 39 44 39s44-16.500 44-39v-7Z" />
    <circle className="ttt-token__face" cx="50" cy="48" r="44" />
    <path className="ttt-token__light" d="M17 41C20 26 31 16 45 13.500" />
    <g transform="translate(50 48.500) scale(.66) translate(-50 -50)">{who === "you" ? BLOSSOM : SPRIG}</g>
  </svg>
);
const BLOSSOM = (
  <g stroke="#a3234a" strokeWidth="5" strokeLinejoin="round">
    {[0, 72, 144, 216, 288].map((turn, i) => (
      <path key={turn} d="M50 50C36 42 30 25 38 14.500 42 9.800 47.500 11.500 50 16.500 52.500 11.500 58 9.800 62 14.500 70 25 64 42 50 50Z" transform={`rotate(${turn} 50 52)`} fill={i % 2 ? "#f27a9c" : "#f792ae"} />
    ))}
    <path d="M50 38V25M63 47l12-5M58 63l8 11M42 63l-8 11M37 47l-12-5" fill="none" strokeWidth="3" strokeLinecap="round" opacity=".45" />
    <circle cx="50" cy="52" r="10.500" fill="#f9cf62" stroke="#a3681f" strokeWidth="4" />
    <path d="M45.500 50c.8-2.200 2.500-3.500 4.700-3.700" fill="none" stroke="#fff1c4" strokeWidth="2.800" strokeLinecap="round" />
  </g>
);
const SPRIG = (
  <g stroke="#2f6446" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
    <path d="M48 94C49 76 50 56 52 40" fill="none" strokeWidth="5.500" />
    <path d="M52 42C40 32 41 15 54 6 65 16 64 34 52 42Z" fill="#a9dba0" />
    <path d="M50.500 60C34 61 20 51 18 35 35 33 48 43 50.500 60Z" fill="#83c48b" />
    <path d="M51.500 55C53 40 66 30 82 31 82 47 69 57 51.500 55Z" fill="#83c48b" />
    <path d="M49 80C36 84 22 78 16 66 29 61 43 66 49 80Z" fill="#a9dba0" />
    <path d="M49.500 76C54 63 68 57 82 61 79 74 65 82 49.500 76Z" fill="#a9dba0" />
    <path d="M53 34c.5-6 1-11 1-16M44 52c-6-4-11-7-16-10M58 49c6-4 10-7 15-11M42 75c-5-3-10-5-15-6M57 73c5-3 10-6 15-7" fill="none" strokeWidth="2.800" opacity=".4" />
  </g>
);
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
      <svg viewBox="0 0 300 300" className="ttt-grain" aria-hidden="true">
        <path d="M14 101c60-5 118 6 176 1 38-3 66-4 96 1M12 199c44 6 92-4 142-1 54 3 90 5 134-2M20 292c70-4 150 3 262-1M18 10c80 5 170-4 262 1" />
      </svg>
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
            {cell && <Token who={cell} tilt={cell === "you" ? TILTS[i] : -TILTS[i]} />}
            {hand && i === 4 && <Hand x="54%" y="50%" />}
          </button>
        );
      })}
      {line && (
        <svg viewBox="0 0 300 300" className="ttt-thread" aria-hidden="true">
          <path pathLength="1" d={sewn(past(a, b), past(b, a))} />
          <path pathLength="1" d={sewn(past(a, b), past(b, a))} />
        </svg>
      )}
    </div>
  );
}

/** Where they play: a blanket on a meadow. */
const Meadow = () => (
  <svg className="ttt-meadow" viewBox="0 0 414 896" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
    <g className="ttt-clouds">
      <path d="M52 128c-9 0-14-5-14-11s5-10 11-10c1-8 8-13 16-13s14 5 16 11c8-1 14 4 14 11s-6 12-14 12Z" />
      <path d="M322 166c-7 0-11-4-11-8s4-8 9-8c1-6 6-10 12-10s11 4 12 9c6-1 11 3 11 8s-5 9-11 9Z" />
    </g>
    <path className="ttt-far" d="M-10 238C40 194 96 190 142 218c42-46 116-44 156-6 40-26 92-22 126 10v120H-10Z" />
    <path className="ttt-near" d="M-10 260c70-30 150-34 226-18 76 16 140 6 208-12v700H-10Z" />
    <g className="ttt-trees">
      <path d="M20 252c0-20 9-36 21-36s21 16 21 36c0 7-9 10-21 10s-21-3-21-10ZM66 250c0-13 6-23 14-23s14 10 14 23c0 5-6 7-14 7s-14-2-14-7ZM345 236c0-17 7-30 17-30s17 13 17 30c0 6-7 8-17 8s-17-2-17-8Z" />
    </g>
    <g className="ttt-blades">
      <path d="M20 668c1-8 3-12 6-15M26 668c1-6 4-10 8-12M398 660c-1-8-3-12-6-15M392 660c-1-6-4-10-8-12M14 872c1-8 3-12 6-15M20 872c1-6 4-10 8-12M392 880c-1-8-3-12-6-15M386 880c-1-6-4-10-8-12" />
    </g>
    <g className="ttt-daisies">
      {[[374, 634], [48, 638], [206, 872], [96, 880], [322, 874]].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d="M0-7.500a3.200 3.200 0 0 1 2.800 4.200A3.200 3.200 0 0 1 7.500 0a3.200 3.200 0 0 1-4.700 3.300A3.200 3.200 0 0 1 0 7.500a3.200 3.200 0 0 1-2.800-4.200A3.200 3.200 0 0 1-7.500 0a3.200 3.200 0 0 1 4.700-3.300A3.200 3.200 0 0 1 0-7.500Z" />
          <circle r="2.400" />
        </g>
      ))}
    </g>
  </svg>
);
const CHECKS = Array.from({ length: 7 }, (_, i) => 18 + i * 44);
const Blanket = () => (
  <svg className="ttt-blanket" viewBox="0 0 320 320" preserveAspectRatio="none" aria-hidden="true">
    <path className="ttt-fringe" d={Array.from({ length: 26 }, (_, i) => `M${8 + i * 12.200} 12V1M${8 + i * 12.200} 308v11`).join("")} />
    <rect className="ttt-cloth" x="4" y="8" width="312" height="304" rx="9" />
    <g className="ttt-check">
      {CHECKS.map((at) => <rect key={at} x={at} y="8" width="22" height="304" />)}
      {CHECKS.map((at) => <rect key={at} x="4" y={at} width="312" height="22" />)}
    </g>
    <rect className="ttt-hem" x="4" y="8" width="312" height="304" rx="9" />
  </svg>
);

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
