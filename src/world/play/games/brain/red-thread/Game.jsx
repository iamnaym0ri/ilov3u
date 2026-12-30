import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { haptic } from "../../../../../lib/native.js";
import { prefersLessMotion } from "../../../../../shared/effects.js";
import Solo, { EndCard, Hand, Quiet, Say } from "../../_solo/Solo.jsx";
import { feel } from "../../_solo/feel.js";
import { burst, clear, deal, squash, swing } from "../../_solo/motion.js";
import { useShow } from "../../_solo/show.jsx";
import { readStore, useBoxSize, writeStore } from "../common/hooks.js";
import Loom from "./Loom.jsx";
import { noteFor, pluck, wakeStrings } from "./harp.js";
import { allTied, bare, endAt, fits, grab, isDone, isTied, lay, makeBoard, newBoard, nextHint, noThreads, towards } from "./logic.js";
import { PAIRS } from "./pairs.jsx";
import { PaintedIn } from "../../_solo/paint.jsx";
import { WoolArt } from "./wool.jsx";
import "./red-thread.css";

// Red thread: pull a thread from each thing to the one it belongs with. Threads never share a pin and no
// pin stays bare; the red one always ties the two of us. One board after another, 5 x 5 up to 8 x 8. The
// board in hand survives leaving, thread by thread.

const GAME = "red-thread";
const SAVE = "ilov3u:brain:red-thread";
const LAST = 1000; // the server's range

const boards = new Map();
const boardOf = (level) => {
  if (!boards.has(level)) boards.set(level, newBoard(level));
  return boards.get(level);
};
/** The next board, made while this one is played: one short try at a time, never while a finger pulls. */
function makeAhead(level, busy) {
  let turn = 0, timer = 0;
  const go = () => {
    if (boards.has(level)) return;
    if (!busy()) {
      const board = makeBoard(level, turn++);
      if (board) return void boards.set(level, board);
    }
    timer = setTimeout(go, 220);
  };
  timer = setTimeout(go, 1500);
  return () => clearTimeout(timer);
}

const fresh = (board) => ({ threads: noThreads(board), pulls: 0, hints: 0, done: false });
function restore() {
  const saved = readStore(SAVE, null);
  const level = Number.isInteger(saved?.level) && saved.level > 0 ? saved.level : 1;
  const board = boardOf(level);
  const game = fits(board, saved?.game?.threads) ? { ...fresh(board), ...saved.game } : fresh(board);
  return { level, best: saved?.best ?? 0, bows: Array.isArray(saved?.bows) ? saved.bows : [], game: { ...game, done: isDone(board, game.threads) } };
}

const Bow = ({ size = 22 }) => (
  <svg viewBox="0 0 40 32" width={size} height={size * 0.8} aria-hidden="true" className="rth-bow" strokeLinejoin="round" strokeLinecap="round">
    <path d="M17 16c-3 4-7 9-9.500 13.500l5-1 1.500 3c3-4.500 5.500-9.500 6-14M23 16c3 4 7 9 9.500 13.500l-5-1-1.500 3c-3-4.500-5.500-9.500-6-14" fill="#c81f3e" />
    <path d="M18 12.500C13 6 6.500 2.500 3.500 4.500c-3 2-2.500 13.500.5 15.500s9.500-1 14-5ZM22 12.500C27 6 33.500 2.500 36.500 4.500c3 2 2.500 13.500-.5 15.500s-9.500-1-14-5Z" fill="#ee3f5c" />
    <path d="M7.500 8c2.500.5 5 2 7 4M32.500 8c-2.500.5-5 2-7 4" fill="none" stroke="#ffb3bd" />
    <path d="M20 9.500c2.800 0 4 1.500 4 4s-1.200 4.300-4 4.300-4-1.800-4-4.300 1.200-4 4-4Z" fill="#ee3f5c" />
  </svg>
);

/** A pair's ball of yarn. It holds exactly as much as its thread needs, so it's empty when that's laid. */
function Ball({ pair, whole, used, longest, tied, onTap }) {
  const left = Math.max(0, 1 - Math.max(0, used - 1) / (whole - 1));
  const big = 0.56 + 0.44 * Math.sqrt(whole / longest);
  const { colour, ink, ply, names } = pair;
  return (
    <button type="button" className="rth-ball" data-tied={tied || undefined} style={{ "--big": big, "--left": left > 0 ? 0.34 + 0.66 * Math.sqrt(left) : 0, "--turn": `${used * -46}deg` }} onClick={onTap} aria-label={`yarn for ${names.join(" and ")}: ${tied ? "tied" : left === 1 ? "a full ball" : left > 0 ? "some left" : "used up"}`}>
      <svg viewBox="0 0 44 44" aria-hidden="true" strokeLinejoin="round" strokeLinecap="round">
        <g className="rth-ball__size">
          <path d="M15.500 41.500h13l-1.600-3V29l1.600-3h-13l1.600 3v9.500Z" fill="#ecc38d" stroke="#7a4d2b" strokeWidth="1.300" />
          <path d="M18.500 29.500v8.500" fill="none" stroke="#fff0d2" strokeWidth="1.300" />
          <g className="rth-ball__left">
            <g className="rth-ball__turn">
              <PaintedIn id={`wool:${pair.id}`} box={[0, 0, 40, 40]} x={2} y={4} width={40} height={40} scale={1.4}>
                <WoolArt colour={colour} ink={ink} ply={ply} />
              </PaintedIn>
            </g>
            <circle cx="22" cy="24" r="17.500" fill="url(#rth-round)" />
          </g>
          <g className="rth-ball__bow">
            <path d="M22 29c-3-4.500-7.500-6.500-9.500-5s-1.500 8 .5 9.500 6-.5 9-4.500c3 4 7 6 9 4.500s2.500-8 .5-9.500-6.500.5-9.500 5Z" fill={colour} stroke={ink} strokeWidth="1.300" />
            <path d="M20 26.500c-2-2-4.500-3-6-2.500M24 26.500c2-2 4.500-3 6-2.500" fill="none" stroke={ply} strokeWidth="1.300" />
            <circle cx="22" cy="29" r="2.700" fill={colour} stroke={ink} strokeWidth="1.200" />
          </g>
        </g>
      </svg>
    </button>
  );
}

export default function RedThread({ onFinish }) {
  const [state, setState] = useState(restore);
  const { level, game, bows, best } = state;
  const board = useMemo(() => boardOf(level), [level]);
  const { size, paths, kinds } = board;
  const [hand, setHand] = useState(null); // { pair, path } while a finger pulls
  const [picked, setPicked] = useState(null); // an end or a loose thread that was tapped: the next tap says where to
  const [hint, setHint] = useState(null);
  const [hops, setHops] = useState({});
  const [glad, setGlad] = useState(false);
  const [said, setSaid] = useState({ key: 0, text: "" });
  const [showDone, setShowDone] = useState(game.done);
  const loom = useRef(null);
  const wall = useRef(null);
  const [stage, shelf] = [useRef(null), useRef(null)];
  const show = useShow();
  const room = useBoxSize(wall);
  const timers = useRef([]);
  const threads = useMemo(() => (hand && hand.path.length > (hand.moved ? 0 : 1) ? lay(board, game.threads, hand) : game.threads), [board, game.threads, hand]);

  // What a finger does happens between two renders too: these are always the latest.
  const now = useRef({});
  now.current = { ...now.current, board, game, state };
  const holding = useRef(null);

  useEffect(() => writeStore(SAVE, state), [state]);
  useEffect(() => (level < LAST ? makeAhead(level + 1, () => Boolean(holding.current)) : undefined), [level]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (ms, go) => timers.current.push(setTimeout(go, ms));

  const say = useCallback((text) => setSaid((old) => ({ key: old.key + 1, text })), []);
  const hop = useCallback((pair) => setHops((old) => ({ ...old, [pair]: (old[pair] ?? 0) + 1 })), []);
  const setGame = (change) => setState((s) => ({ ...s, game: { ...s.game, ...change } }));

  /** The last thread is in place: every string is played once, ours at the end. */
  const finale = (laid, at) => {
    const calm = prefersLessMotion();
    const order = laid.map((_, p) => p).slice(1).sort((a, b) => laid[b].length - laid[a].length);
    const each = 125, begin = 420;
    order.forEach((p, i) => {
      later(begin + i * each, () => {
        loom.current?.ring(p, 0, 0.9);
        hop(p);
        pluck(noteFor(laid[p].length), { volume: 0.2 });
      });
    });
    const ours = begin + order.length * each + 60;
    later(ours, () => {
      loom.current?.ring(0, 0, 1.15);
      loom.current?.heart();
      [0, 4, 7].forEach((step, i) => pluck(noteFor(laid[0].length) + step - 1, { volume: 0.18, later: i * 0.09 }));
      haptic("light");
    });
    later(ours + (calm ? 0 : 820), () => {
      setGlad(true);
      hop(0);
      feel("win");
      // (the heart has come to the other one of us)
      const [end, all] = [stage.current?.querySelectorAll(".rth-end[data-us]")[1], stage.current].map((node) => node?.getBoundingClientRect());
      if (end) burst(stage.current, end.left - all.left, end.top - all.top - 8, { count: 9, kinds: ["heart"], far: 64 });
      [...shelf.current.children].forEach((ball, i) => squash(ball, { hard: 1.3, delay: i * 60 }));
    });
    later(calm ? 700 : ours + 1750, () => setShowDone(true));
    return at;
  };

  const commit = (held) => {
    const { board: b, game: g, state: s } = now.current;
    const laid = lay(b, g.threads, held);
    const changed = laid.some((path, p) => path !== g.threads[p] && path.join() !== g.threads[p].join());
    if (!changed) return laid;
    const pulls = g.pulls + (held.again ? 0 : 1);
    if (isDone(b, laid)) {
      const inOne = pulls <= b.paths.length && !g.hints;
      setState({ ...s, best: Math.max(s.best, s.level), bows: inOne && !s.bows.includes(s.level) ? [...s.bows, s.level] : s.bows, game: { ...g, threads: laid, pulls, done: true } });
      say("not a pin left bare");
      setPicked(null);
      setHint(null);
      finale(laid);
      onFinish?.({ level: Math.min(LAST, s.level), size: b.size, pulls: Math.min(999, pulls) });
      return laid;
    }
    now.current.game = { ...g, threads: laid, pulls };
    setGame({ threads: laid, pulls });
    if (allTied(b, laid)) {
      const left = bare(b, laid).length;
      say(`all tied! but ${left === 1 ? "one pin is" : `${left} pins are`} still bare`);
    }
    return laid;
  };

  /** A thread went from `before` to `after`: what that sounds and feels like. */
  const felt = (before, after) => {
    const { board: b, game: g } = now.current;
    if (isTied(b, after.pair, after.path)) {
      const laid = lay(b, g.threads, after);
      pluck(noteFor(after.path.length));
      haptic("medium");
      loom.current?.ring(after.pair);
      hop(after.pair);
      if (hint?.pair === after.pair) setHint(null);
      if (!isDone(b, laid) && !allTied(b, laid)) say(PAIRS[b.kinds[after.pair]].line);
      if (after.pair === 0) {
        setGlad(true);
        later(1700, () => !now.current.game.done && setGlad(false));
      }
      return;
    }
    // A soft tick on every pin, a step higher as the thread grows.
    if (after.path.length > before.path.length) pluck(8 + ((after.path.length - 1) % 6), { volume: 0.055 });
    const t = performance.now();
    if (t - (now.current.ticked ?? 0) > 45) {
      now.current.ticked = t;
      haptic("light");
    }
  };
  /** Threads that the hand just ran over come loose. */
  const loosen = (before, after) => {
    const { board: b, game: g } = now.current;
    const was = lay(b, g.threads, before), is = lay(b, g.threads, after);
    was.forEach((path, p) => {
      if (p === after.pair || is[p].length >= path.length) return;
      const kept = new Set([...is[p], ...after.path]);
      loom.current?.drop(p, path.filter((cell) => !kept.has(cell)));
      say("that one came loose");
    });
  };

  const down = (cell) => {
    const { board: b, game: g } = now.current;
    if (g.done) return false;
    let got = grab(b, g.threads, cell);
    // One was tapped before: carry on with that one, up to where it belongs.
    if (picked && (!got || got.pair === picked.pair)) {
      const on = towards(b, picked, cell);
      if (on !== picked && on.path.at(-1) === cell) {
        holding.current = { ...picked, tapped: true };
        move(cell);
        return true;
      }
    }
    if (!got) {
      holding.current = null;
      return false;
    }
    const laid = g.threads[got.pair];
    // Taking a loose thread up again where it was let go isn't pulling it anew.
    got = { ...got, again: laid.length > 1 && !isTied(b, got.pair, laid) && laid.at(-1) === cell && endAt(b, cell) === -1 };
    holding.current = got;
    setHand(got);
    haptic("light");
    pluck(7, { volume: 0.05 });
    return true;
  };
  function move(cell) {
    const held = holding.current;
    if (!held || now.current.game.done) return;
    const next = towards(now.current.board, held, cell);
    if (next === held || next.path === held.path) return;
    const moved = { ...held, ...next, moved: true };
    felt(held, moved);
    loosen(held, moved);
    holding.current = moved;
    setHand(moved);
    if (isDone(now.current.board, lay(now.current.board, now.current.game.threads, moved))) up();
  }
  function up(cancelled = false) {
    wakeStrings();
    const held = holding.current;
    holding.current = null;
    setHand(null);
    if (!held) return;
    const { board: b } = now.current;
    if (!held.moved) {
      // Only a tap: this one is in the hand now, the next tap says where to.
      if (!cancelled) setPicked(picked && picked.pair === held.pair && picked.path.at(-1) === held.path.at(-1) ? null : { pair: held.pair, path: held.path, again: held.again });
      return;
    }
    commit(held);
    setPicked(!held.tapped || isTied(b, held.pair, held.path) ? null : { pair: held.pair, path: held.path, again: true });
  }
  /** The same with taps alone (VoiceOver, a keyboard): an end, then where the thread should go. */
  const tap = (cell) => {
    if (game.done) return;
    if (picked) {
      const on = towards(board, picked, cell);
      if (on !== picked) {
        holding.current = { ...picked, tapped: true };
        move(cell);
        if (holding.current) up();
        return;
      }
    }
    if (down(cell)) up();
  };

  const wind = () => {
    feel("gone");
    setPicked(null);
    setHint(null);
    game.threads.forEach((path, p) => loom.current?.drop(p, path));
    setGame({ threads: noThreads(board), pulls: 0 });
    say("");
  };
  const pointOut = () => {
    const next = nextHint(board, game.threads);
    if (!next) return;
    feel("lift");
    setPicked(null);
    setHint({ ...next, key: (hint?.key ?? 0) + 1 });
    setGame({ hints: game.hints + 1 });
    hop(next.pair);
    const [one, other] = PAIRS[kinds[next.pair]].names;
    say(next.pair === 0 ? (next.wrong ? "we go another way" : "this is our way") : next.wrong ? `${one} and ${other} go another way` : `this way, ${one}`);
  };
  const go = (to) => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    feel("gone");
    setShowDone(false);
    // The board comes off its nail and goes, and the next one is hung up.
    show(async () => {
      const hung = wall.current.querySelector(".rth-hang");
      await Promise.all([clear([hung], { to: { x: -wall.current.clientWidth, y: -26, rotate: -9, opacity: 1 }, ms: 260 }), clear(shelf.current.children, { to: { y: 6, scale: 0.5, opacity: 0 }, step: 18, ms: 150 })]);
      setGlad(false);
      setHops({});
      setHint(null);
      setPicked(null);
      say("");
      setState((s) => ({ ...s, level: to, game: fresh(boardOf(to)) }));
    });
  };
  // A new board swings on its nail until it hangs still, and its yarn comes rolling along the shelf.
  const ready = room.width > 0;
  useLayoutEffect(() => {
    if (!ready) return;
    swing(wall.current.querySelector(".rth-hang"), { far: 2.600, beat: 0.9, beats: 2.500 });
    deal(shelf.current.children, { from: { x: 60, rotate: 200, opacity: 0 }, step: 40, delay: 60 });
  }, [level, ready]); // eslint-disable-line react-hooks/exhaustive-deps

  // As big as the wall allows: a frame round it, and a nail with its cord above.
  const cell = Math.floor(Math.min((room.width - 44) / (size + 0.24), (room.height - 62) / (size + 0.24), 84));
  const cord = Math.round(Math.min(74, Math.max(20, room.height - (size + 0.24) * cell - 34)));
  const longest = Math.max(...paths.map((path) => path.length));
  const touched = threads.some((path) => path.length > 1);
  // The first board shows the first move: the pair whose thread sets off straightest.
  const first = useMemo(() => {
    let found = null;
    paths.forEach((path) =>
      [path, [...path].reverse()].forEach((way) => {
        let straight = 1;
        while (straight + 1 < way.length && way[straight + 1] - way[straight] === way[1] - way[0]) straight++;
        if (!found || straight / way.length > found.score) found = { score: straight / way.length, cell: way[0], by: way[1] - way[0] };
      }),
    );
    return { ...found, move: found.by === 1 ? "right" : found.by === -1 ? "left" : found.by > 0 ? "down" : "up" };
  }, [paths]);
  const inOne = game.done && game.pulls <= paths.length && !game.hints;
  const words = said.text || (level === 1 ? "tie each one to its other half" : touched ? "every pin needs a thread" : "who belongs with whom?");

  return (
    <Solo
      game={GAME}
      className="rth-room"
      best={best}
      status={
        <>
          <span>board {level}</span>
          {bows.length > 0 && (
            <span className="rth-bows" role="img" aria-label={`${bows.length} ${bows.length === 1 ? "bow" : "bows"}`}>
              <Bow size={23} />
              <b>{bows.length}</b>
            </span>
          )}
        </>
      }
      rules={
        <ul>
          <li>
            pull a thread from each thing to <b>the one it belongs with</b>.
          </li>
          <li>
            threads never share a pin, and <b>no pin stays bare</b>.
          </li>
          <li>each ball of yarn holds just enough for its thread.</li>
        </ul>
      }
    >
      <div ref={stage} className="solo-col rth" data-done={game.done || undefined}>
        <div className="rth-den" aria-hidden="true" />
        <div className="rth-wall" ref={wall}>
          {room.width > 0 && (
            <div className="rth-hang" key={level} style={{ "--cord": `${cord}px` }}>
              <svg className="rth-cord" viewBox={`0 0 200 ${cord + 10}`} width="200" height={cord + 10} aria-hidden="true">
                <path d={`M14 ${cord + 6}L100 9l86 ${cord - 3}`} fill="none" stroke="var(--rth-twine-edge)" strokeWidth="5" strokeLinejoin="round" />
                <path d={`M14 ${cord + 6}L100 9l86 ${cord - 3}`} fill="none" stroke="var(--rth-twine)" strokeWidth="2.400" strokeLinejoin="round" />
                <circle cx="100" cy="9" r="6.500" fill="#d9a441" stroke="#6a3a10" strokeWidth="1.300" />
                <path d="M104.500 10.500c-.6 2-2 3.300-4 3.700" fill="none" stroke="#8a5312" strokeWidth="1.500" strokeLinecap="round" />
                <path d="M97.200 7.600c.6-1.200 1.500-1.900 2.600-2" fill="none" stroke="#fff3cd" strokeWidth="1.900" strokeLinecap="round" />
              </svg>
              <div className="rth-frame">
                <Loom ref={loom} board={board} threads={threads} hand={hand} cell={cell} picked={picked?.pair} hops={hops} glad={glad} hint={hint} done={game.done} label={`board ${level}, ${size} by ${size} pins`} onDown={down} onMove={move} onUp={up} onTap={tap}>
                  {(at) => level === 1 && !touched && !hand && !picked && <Hand move={first.move} x={at(first.cell)[0] + 6} y={at(first.cell)[1] + 8} />}
                </Loom>
              </div>
            </div>
          )}
        </div>
        <Say at={`${level}-${said.key}`}>{words}</Say>
        <div ref={shelf} className="rth-shelf" style={{ "--count": paths.length }}>
          <svg className="rth-light" width="0" height="0" aria-hidden="true">
            <radialGradient id="rth-round" cx=".34" cy=".26" r=".82">
              <stop offset="0" stopColor="#fff" stopOpacity=".5" />
              <stop offset=".34" stopColor="#fff" stopOpacity="0" />
              <stop offset=".62" stopColor="#2a0d24" stopOpacity="0" />
              <stop offset="1" stopColor="#2a0d24" stopOpacity=".42" />
            </radialGradient>
          </svg>
          {paths.map((path, p) => (
            <Ball key={p} pair={PAIRS[kinds[p]]} whole={path.length} used={threads[p].length} longest={longest} tied={isTied(board, p, threads[p])} onTap={() => (feel("tap"), hop(p))} />
          ))}
        </div>
        <div className="solo-row rth-tools">
          <Quiet icon="again" onClick={wind} disabled={game.done || !touched}>
            start over
          </Quiet>
          <Quiet icon="hint" onClick={pointOut} disabled={game.done}>
            hint
          </Quiet>
        </div>
        <EndCard
          open={showDone}
          title={inOne ? "all in one go" : "all tied up"}
          line={inOne ? "not one thread pulled twice. that’s a bow" : game.hints ? `with ${game.hints} ${game.hints === 1 ? "hint" : "hints"}, and not a pin left bare` : `${game.pulls} pulls for ${paths.length} threads`}
          again="next board"
          onAgain={() => go(Math.min(LAST, level + 1))}
          more={
            !inOne && (
              <Quiet icon="again" onClick={() => go(level)}>
                this one again
              </Quiet>
            )
          }
        >
          {inOne && (
            <span className="rth-prize">
              <Bow size={92} />
            </span>
          )}
        </EndCard>
      </div>
    </Solo>
  );
}
