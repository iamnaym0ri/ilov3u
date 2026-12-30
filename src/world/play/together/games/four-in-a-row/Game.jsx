import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { COLS, ROWS, landingRow } from "../../../../../../shared/duo/four-in-a-row.js";
import { haptic } from "../../../../../lib/native.js";
import { feel } from "../../../games/_solo/feel.js";
import { hop, nope, spring, stillness } from "../../../games/_solo/motion.js";
import { Painted } from "../../../games/_solo/paint.jsx";
import { useShow } from "../../../games/_solo/show.jsx";
import { useDuoSignal } from "../../useDuo.js";
import { night } from "../_tables/parts.jsx";
import { Back, Front, Lit, Piece } from "./Board.jsx";
import { FootArt } from "./fair.jsx";
import { fall } from "./fall.js";

// Four in a row. Take your piece (or press on the board) and slide: it hangs on the finger over the
// columns, the column's holes light up and a faint piece shows where it will land; let go and it
// falls. Partner A's pieces are red hearts, partner B's are lavender stars, on both phones. Pieces fall
// from over the board behind its front, through its holes, with their weight (fall.js), and the board
// feels it. Opening the game on your turn, their last piece falls in again so you see what they did.
// The finish waits for the last piece to land: then the four come forward one by one, a ribbon runs
// through them and the frame celebrates (duo.reveal). While both are here, each sees the other's
// piece hovering where they're aiming, and it falls from there.

const pieceName = (owner) => (owner === "a" ? "heart" : "star");

function columnLabel(board, col) {
  let hearts = 0;
  let stars = 0;
  for (let row = 0; row < ROWS; row += 1) {
    const owner = board[row * COLS + col];
    if (owner === "a") hearts += 1;
    if (owner === "b") stars += 1;
  }
  const room = ROWS - hearts - stars;
  const parts = [hearts && `${hearts} ${hearts === 1 ? "heart" : "hearts"}`, stars && `${stars} ${stars === 1 ? "star" : "stars"}`].filter(Boolean);
  return `column ${col + 1}${parts.length ? `, ${parts.join(", ")}` : ", empty"}${room ? `, room for ${room}` : ", full"}`;
}

/** Where the thread runs: from the middle of the first of the four to the middle of the last, in cells. */
function threadOf(line) {
  const [from, to] = [Math.min(...line), Math.max(...line)];
  const [x, y] = [from % COLS, Math.floor(from / COLS)];
  const [dx, dy] = [(to % COLS) - x, Math.floor(to / COLS) - y];
  return { "--x": x + 0.5, "--y": y + 0.5, "--long": Math.hypot(dx, dy), "--turn": `${Math.atan2(dy, dx)}rad` };
}

export default function Game({ duo }) {
  const { view, me, them, myTurn, pending, names } = duo;
  const board = view?.board ?? [];
  const gridRef = useRef(null);
  const boardRef = useRef(null);
  const [aim, setAim] = useState(null);
  const [off, setOff] = useState(false);
  const [theirAim, setTheirAim] = useState(null);
  const [air, setAir] = useState(0); // pieces still falling
  const pointer = useRef(null);
  const [ghost, stand] = [useRef(null), useRef(null)];
  const hand = useRef({ x: null, to: 0, frame: 0 }); // where my piece hangs, in px from the first column
  const show = useShow();
  // Pieces already on the board when it first showed don't fall in again, except their last move
  // when it's now your turn (so you see what they did while you were away).
  const known = useRef(null);
  const replay = useRef(null);
  if (known.current === null && board.length) {
    known.current = new Set(board.map((owner, at) => (owner ? at : -1)).filter((at) => at >= 0));
    if (duo.active && myTurn && view?.last != null && board[view.last] && board[view.last] !== me) {
      known.current.delete(view.last);
      replay.current = view.last;
    }
  }
  const [dropping, setDropping] = useState(null);
  const [said, setSaid] = useState("");
  const revealed = duo.revealed !== false;
  const line = revealed ? (view?.line ?? []) : [];
  const quiet = useRef(line.length > 0); // (over long ago: it just lies there)
  const winOrder = new Map(line.map((at, i) => [at, i]));
  const canPlay = duo.active && myTurn && !pending && dropping == null;

  // What the falling pieces need is always the latest: they land in a later render.
  const latest = useRef({});
  latest.current = { duo, view, theirAim };

  // Every piece that's new falls in, from where it hung: mine from the finger, theirs from where they held it.
  const falling = useRef(new Set());
  useLayoutEffect(() => {
    if (!known.current) return;
    // (A move that didn't go through is taken back.)
    for (const at of [...known.current, ...falling.current]) if (!board[at]) known.current.delete(at), falling.current.delete(at);
    board.forEach((owner, at) => {
      if (!owner || known.current.has(at) || falling.current.has(at)) return;
      const node = gridRef.current?.querySelector(`[data-at="${at}"] .four__fall`);
      const [col, row] = [at % COLS, Math.floor(at / COLS)];
      const again = at === replay.current;
      const landed = () => {
        falling.current.delete(at);
        known.current.add(at);
        // Their move, replayed on open: VoiceOver hears it too.
        if (again) setSaid(`${names[owner]} dropped a ${pieceName(owner)} in column ${col + 1}`);
        finishOnLanding(at);
      };
      if (!node || stillness()) {
        haptic(owner === me ? "medium" : "light");
        return void landed();
      }
      const [grid, board0] = [gridRef.current.getBoundingClientRect(), boardRef.current.getBoundingClientRect()];
      const [cw, ch] = [grid.width / COLS, grid.height / ROWS];
      const high = grid.top - board0.top + (row + 0.5) * ch + 6 + cw / 2;
      const from = again ? col : owner === me ? (hand.current.x ?? col * cw) / cw : (latest.current.theirAim ?? 3);
      const way = fall({ high, dx: (from - col) * cw, turn: ((at * 37) % 19) - 9 });
      falling.current.add(at);
      setAir((many) => many + 1);
      hand.current.x = null;
      const wait = again ? 420 : 0; // (after the sheet has risen)
      way.hits.forEach((ms, i) =>
        setTimeout(() => {
          if (!node.isConnected) return;
          if (i) return haptic("light");
          feel("set");
          const hard = 0.45 + 0.55 * Math.min(1, high / (grid.height + cw));
          spring(stand.current, { y: 3.4 * hard, rotate: (col - 3) * 0.16 * hard }, {}, { kind: "lively" });
        }, wait + ms),
      );
      node.animate(way.frames, { duration: way.ms, delay: wait, fill: "backwards" }).finished.then(() => {
        setAir((many) => many - 1);
        landed();
      }, () => {});
    });
  }, [board]); // eslint-disable-line react-hooks/exhaustive-deps

  // Their move arriving: VoiceOver hears where it went (the phone taps as it lands).
  const lastSeen = useRef(view?.last ?? null);
  useEffect(() => {
    if (view?.last == null || view.last === lastSeen.current) return;
    lastSeen.current = view.last;
    setTheirAim(null);
    const owner = board[view.last];
    if (owner && owner !== me) {
      setSaid(`${names[owner]} dropped a ${pieceName(owner)} in column ${(view.last % COLS) + 1}${view.line ? " and made four in a row" : ""}`);
    }
  }, [view?.last]); // eslint-disable-line react-hooks/exhaustive-deps

  // The finish: once the last piece has landed (or at once, if it isn't falling), light the four and
  // let the frame celebrate from the middle of the line.
  function finishOnLanding(at) {
    const { duo, view } = latest.current;
    if (!duo.done || at !== view?.last) return;
    setTimeout(() => {
      const cells = gridRef.current?.querySelectorAll(".four__cell");
      const middle = view?.line?.length ? view.line[Math.floor(view.line.length / 2)] : at;
      const box = cells?.[middle]?.getBoundingClientRect?.();
      latest.current.duo.reveal?.(box ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : null);
    }, 120);
  }
  useEffect(() => {
    if (!duo.done || revealed) return;
    // The last piece is already in place, or nothing animates (reduced motion): reveal straight away.
    if (stillness() || known.current?.has(view?.last)) finishOnLanding(view.last);
  }, [duo.done]); // eslint-disable-line react-hooks/exhaustive-deps

  // The four come forward, one after the other, and once more when the ribbon is through.
  useEffect(() => {
    if (!line.length || quiet.current) return;
    show(async (rest) => {
      const four = line.map((at) => gridRef.current?.querySelector(`[data-at="${at}"] .four__fall`)).filter(Boolean);
      for (const [i, node] of four.entries()) {
        hop(node, { high: 13, lean: i % 2 ? 9 : -9 });
        feel("step", i + 1);
        await rest(100);
      }
      await rest(1000);
      four.forEach((node, i) => hop(node, { high: 9, delay: i * 75 }));
    });
  }, [line.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // While both are here: where the other one is aiming.
  useDuoSignal(duo, "aim", (col) => setTheirAim(Number.isInteger(col) ? col : null));
  const sendAim = (col) => duo.signal("aim", col);

  // The column under the finger, measured from the cells themselves (not the board's rim).
  const columnAt = (clientX) => {
    const box = gridRef.current?.getBoundingClientRect();
    if (!box) return null;
    const col = Math.floor(((clientX - box.left) / box.width) * COLS);
    return Math.min(COLS - 1, Math.max(0, col));
  };
  // My piece hangs on the finger: over the columns, a breath behind, leaning the way it's pulled.
  const carry = (clientX) => {
    const box = gridRef.current?.getBoundingClientRect();
    if (!box) return;
    const [cw, h] = [box.width / COLS, hand.current];
    h.to = Math.max(0, Math.min(box.width - cw, clientX - box.left - cw / 2));
    h.x ??= 3 * cw;
    if (h.frame) return;
    let before = performance.now();
    const follow = (time) => {
      const dt = Math.min(0.05, Math.max(0, time - before) / 1000);
      before = time;
      h.x += (h.to - h.x) * (stillness() ? 1 : 1 - Math.exp(-30 * dt));
      const lean = Math.max(-15, Math.min(15, (h.to - h.x) * 0.5));
      if (ghost.current) Object.assign(ghost.current.style, { translate: `${h.x.toFixed(1)}px`, rotate: `${lean.toFixed(1)}deg` });
      h.frame = pointer.current != null ? requestAnimationFrame(follow) : 0;
    };
    h.frame = requestAnimationFrame(follow);
  };
  // Not this time: it glides back over the middle, where it waits.
  const rest = () => {
    const [node, from] = [ghost.current, hand.current.x];
    cancelAnimationFrame(hand.current.frame);
    Object.assign(hand.current, { frame: 0, x: null });
    if (!node) return;
    Object.assign(node.style, { translate: "", rotate: "" });
    if (from != null && !stillness()) node.animate([{ translate: `${from}px` }, { translate: `${node.offsetWidth * 3}px` }], { duration: 300, easing: "cubic-bezier(.22, 1, .36, 1)" });
  };
  useEffect(() => () => cancelAnimationFrame(hand.current.frame), []);

  // Let go well below or beside the board: no drop (a way to change your mind).
  const outsideAt = (event) => {
    const box = boardRef.current?.getBoundingClientRect();
    if (!box) return false;
    return event.clientX < box.left - 24 || event.clientX > box.right + 24 || event.clientY > box.bottom + 40;
  };
  const drop = async (col) => {
    if (!canPlay || col == null) return;
    if (landingRow(board, col) < 0) {
      duo.showError("that column is full ♡");
      rest();
      gridRef.current?.querySelectorAll(`[data-col="${col}"] .four__fall`).forEach((node) => nope(node, { far: 4 }));
      feel("nope");
      return;
    }
    setDropping(col);
    await duo.move({ col });
    setDropping(null);
    rest();
  };
  const onPointerDown = (event) => {
    if (!canPlay || pointer.current != null) return;
    pointer.current = event.pointerId;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const col = columnAt(event.clientX);
    setAim(col);
    setOff(false);
    sendAim(col);
    carry(event.clientX);
    feel("lift");
  };
  const onPointerMove = (event) => {
    if (pointer.current !== event.pointerId) return;
    const col = columnAt(event.clientX);
    const nowOff = outsideAt(event);
    carry(event.clientX);
    if (nowOff !== off) setOff(nowOff);
    if (col !== aim) {
      setAim(col);
      sendAim(col);
      haptic("light");
    }
  };
  const onPointerUp = (event) => {
    if (pointer.current !== event.pointerId) return;
    pointer.current = null;
    const col = aim;
    const cancelled = outsideAt(event);
    setAim(null);
    setOff(false);
    if (cancelled) sendAim(null), rest();
    else drop(col);
  };
  const onPointerCancel = () => {
    pointer.current = null;
    setAim(null);
    setOff(false);
    sendAim(null);
    rest();
  };

  const full = aim != null && landingRow(board, aim) < 0;
  // On your turn, before you touch: your piece waits over the middle, so it's clear where to press. (Not while one still falls.)
  const idle = canPlay && aim == null && dropping == null && !air;
  const ghostCol = aim ?? dropping ?? (idle ? 3 : null);
  const mineOut = ghostCol != null && !(dropping != null && air);
  const previewAt = aim != null && canPlay && !off && !full ? landingRow(board, aim) * COLS + aim : -1;
  const glowCol = canPlay && aim != null && !off ? aim : null;
  // Their move: their piece waits over the board, wherever they're aiming while they're here.
  const theirs = duo.active && !myTurn && dropping == null && !air;
  return (
    <div className="four" data-can-play={canPlay || undefined}>
      <div ref={stand} className="four__frame" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerCancel}>
        <div className="four__aim" aria-hidden="true">
          <div className="four__track">
            {mineOut && (
              <span ref={ghost} className="four__ghost" data-idle={idle || undefined} data-off={off || full || undefined} style={{ "--col": ghostCol }}>
                <Piece owner={me} />
              </span>
            )}
            {theirs && (
              <span className="four__ghost" data-theirs={theirAim != null && duo.here ? "aiming" : duo.here ? "here" : "away"} style={{ "--col": duo.here ? (theirAim ?? 3) : 3 }}>
                <Piece owner={them} />
              </span>
            )}
          </div>
        </div>
        <div ref={boardRef} className="four__board" role="group" aria-label={`board. you are ${pieceName(me)}s`}>
          <Back />
          <div ref={gridRef} className="four__grid" aria-hidden="true">
            {glowCol != null && <span className="four__glow" data-owner={me} style={{ "--col": glowCol }} />}
            {Array.from({ length: COLS * ROWS }, (_, at) => {
              const owner = board[at];
              return (
                <span key={at} className="four__cell" data-at={at} data-col={at % COLS}>
                  {owner ? (
                    <span className="four__fall" data-win={winOrder.has(at) || undefined} data-last={view?.last === at || undefined} style={{ "--i": winOrder.get(at) ?? 0, "--n": at % COLS }}>
                      <Piece owner={owner} ring={winOrder.has(at) || view?.last === at} />
                    </span>
                  ) : (
                    at === previewAt && (
                      <span className="four__fall" data-preview>
                        <Piece owner={me} />
                      </span>
                    )
                  )}
                </span>
              );
            })}
          </div>
          <Front />
          {/* The ribbon through the four that won, and the lamps round them all. */}
          {line.length > 1 && <Lit quiet={quiet.current} />}
          {line.length > 1 && <Lit odd quiet={quiet.current} />}
          {line.length > 1 && <span className="four__thread" data-owner={view.board[line[0]]} style={threadOf(line)} aria-hidden="true" />}
          {/* VoiceOver and keyboards: one button per column (fingers use the board itself). */}
          <div className="four__columns">
            {Array.from({ length: COLS }, (_, col) => (
              <button key={col} type="button" className="four__column" tabIndex={canPlay ? 0 : -1} aria-label={columnLabel(board, col)} aria-disabled={!canPlay || undefined} onClick={() => drop(col)} />
            ))}
          </div>
        </div>
        <div className="four__feet" aria-hidden="true">
          {[0, 1].map((i) => <Painted key={i} id={`four:foot:${night()}`} box={[-4, 0, 80, 26]} width={80} style={{ width: null, height: null }}><FootArt dark={night()} /></Painted>)}
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {said}
      </p>
    </div>
  );
}
