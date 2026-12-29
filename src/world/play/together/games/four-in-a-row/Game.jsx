import { useEffect, useRef, useState } from "react";
import { COLS, ROWS, landingRow } from "../../../../../../shared/duo/four-in-a-row.js";
import { haptic } from "../../../../../lib/native.js";
import { useDuoSignal } from "../../useDuo.js";
import { Front, Piece } from "./Board.jsx";

// Four in a row. Press on the board, slide to
// aim (a ghost piece follows above the columns, the column's holes light up and a faint piece shows
// where it will land), let go to drop. Partner A's pieces are red hearts, partner B's are lavender stars, on both
// phones. Pieces fall from the aim row behind the board's front, through its holes. Opening the game
// on your turn, their last piece falls in again so you see what they did. The finish waits for the
// last piece to land: then the four light up one by one and the frame celebrates (duo.reveal).
// While both are here, each sees the other's ghost hovering where they're aiming.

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
  const [shake, setShake] = useState(null);
  const pointer = useRef(null);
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
  const winOrder = new Map(line.map((at, i) => [at, i]));
  const canPlay = duo.active && myTurn && !pending && dropping == null;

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
  const finishOnLanding = (at) => {
    if (!duo.done || at !== view?.last) return;
    setTimeout(() => {
      const cells = gridRef.current?.querySelectorAll(".four__cell");
      const middle = view?.line?.length ? view.line[Math.floor(view.line.length / 2)] : at;
      const box = cells?.[middle]?.getBoundingClientRect?.();
      duo.reveal?.(box ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : null);
    }, 120);
  };
  useEffect(() => {
    if (!duo.done || revealed) return;
    // The last piece is already in place, or nothing animates (reduced motion): reveal straight away.
    const still = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still || known.current?.has(view?.last)) finishOnLanding(view.last);
  }, [duo.done]); // eslint-disable-line react-hooks/exhaustive-deps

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
      setShake(col);
      setTimeout(() => setShake(null), 400);
      haptic("warning");
      return;
    }
    setDropping(col);
    await duo.move({ col });
    setDropping(null);
  };
  const onPointerDown = (event) => {
    if (!canPlay || pointer.current != null) return;
    pointer.current = event.pointerId;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const col = columnAt(event.clientX);
    setAim(col);
    setOff(false);
    sendAim(col);
  };
  const onPointerMove = (event) => {
    if (pointer.current !== event.pointerId) return;
    const col = columnAt(event.clientX);
    const nowOff = outsideAt(event);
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
    if (cancelled) sendAim(null);
    else drop(col);
  };
  const onPointerCancel = () => {
    pointer.current = null;
    setAim(null);
    setOff(false);
    sendAim(null);
  };

  const full = aim != null && landingRow(board, aim) < 0;
  // On your turn, before you touch: a ghost resting over the middle, so it's clear where to press.
  const idle = canPlay && aim == null && dropping == null;
  const ghostCol = aim ?? dropping ?? (idle ? 3 : null);
  const previewAt = aim != null && canPlay && !off && !full ? landingRow(board, aim) * COLS + aim : -1;
  const glowCol = canPlay && aim != null && !off ? aim : null;
  // Their move: their piece waits over the board, wherever they're aiming while they're here.
  const theirs = duo.active && !myTurn && dropping == null;
  return (
    <div className="four" data-can-play={canPlay || undefined}>
      <div className="four__frame">
        <div className="four__aim" aria-hidden="true">
          <div className="four__track">
            {ghostCol != null && (
              <span className="four__ghost" data-idle={idle || undefined} data-off={off || full || undefined} style={{ "--col": ghostCol }}>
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
        <div
          ref={boardRef}
          className="four__board"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
          role="group"
          aria-label={`board. you are ${pieceName(me)}s`}
        >
          <div ref={gridRef} className="four__grid" aria-hidden="true">
            {glowCol != null && <span className="four__glow" data-owner={me} style={{ "--col": glowCol }} />}
            {Array.from({ length: COLS * ROWS }, (_, at) => {
              const owner = board[at];
              const row = Math.floor(at / COLS);
              const fresh = owner && known.current && !known.current.has(at);
              return (
                <span key={at} className="four__cell" data-shake={(at % COLS === shake) || undefined}>
                  {owner ? (
                    <span
                      className="four__fall"
                      data-fresh={fresh || undefined}
                      data-replay={(fresh && at === replay.current) || undefined}
                      data-win={winOrder.has(at) || undefined}
                      data-last={view?.last === at || undefined}
                      style={{ "--row": row, "--i": winOrder.get(at) ?? 0 }}
                      onAnimationEnd={(event) => {
                        // It hits the bottom: felt on both phones, there and then.
                        if (event.animationName === "four-drop") haptic(owner === me ? "medium" : "light");
                        if (event.animationName !== "four-bounce") return;
                        known.current?.add(at);
                        // Their move, replayed on open: VoiceOver hears it too.
                        if (at === replay.current) setSaid(`${names[owner]} dropped a ${pieceName(owner)} in column ${(at % COLS) + 1}`);
                        finishOnLanding(at);
                      }}
                    >
                      <Piece owner={owner} />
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
          {/* The thread through the four that won. */}
          {line.length > 1 && <span className="four__thread" data-owner={view.board[line[0]]} style={threadOf(line)} aria-hidden="true" />}
          {/* VoiceOver and keyboards: one button per column (fingers use the board itself). */}
          <div className="four__columns">
            {Array.from({ length: COLS }, (_, col) => (
              <button key={col} type="button" className="four__column" tabIndex={canPlay ? 0 : -1} aria-label={columnLabel(board, col)} aria-disabled={!canPlay || undefined} onClick={() => drop(col)} />
            ))}
          </div>
        </div>
        <div className="four__feet" aria-hidden="true">
          <i />
          <i />
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {said}
      </p>
    </div>
  );
}
