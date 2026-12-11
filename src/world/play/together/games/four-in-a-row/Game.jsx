import { useEffect, useRef, useState } from "react";
import { COLS, ROWS, landingRow } from "../../../../../../shared/duo/four-in-a-row.js";
import { haptic } from "../../../../../lib/native.js";
import { useDuoSignal } from "../../useDuo.js";
import "./four.css";

// Four in a row. Press on the board, slide to
// aim (a ghost piece follows above the columns, the column's holes light up and a faint piece shows
// where it will land), let go to drop. Partner A's pieces are pink hearts, partner B's are lilac stars, on both
// phones. Pieces fall from the aim row behind the board's front, through its holes. Opening the game
// on your turn, their last piece falls in again so you see what they did. The finish waits for the
// last piece to land: then the four light up one by one and the frame celebrates (duo.reveal).
// While both are here, each sees the other's ghost hovering where they're aiming.

function Piece({ owner }) {
  return (
    <span className="four__piece" data-owner={owner}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {owner === "a" ? (
          <path d="M12 19.5C7.2 16.2 4.5 13.5 4.5 10.3 4.5 8.2 6.1 6.5 8.2 6.5c1.5 0 2.8.8 3.8 2.1 1-1.3 2.3-2.1 3.8-2.1 2.1 0 3.7 1.7 3.7 3.8 0 3.2-2.7 5.9-7.5 9.2z" />
        ) : (
          <path d="M12 4.6l2.1 4.6 5 .5-3.8 3.4 1.1 5-4.4-2.6-4.4 2.6 1.1-5L4.9 9.7l5-.5z" />
        )}
      </svg>
    </span>
  );
}

const pieceName = (owner) => (owner === "a" ? "heart" : "star");

// The board's front, rim included, and its holes as one vector shape in board units (a repeated CSS
// mask drifts a pixel or two across seven columns). The board is 1000 wide and 6/7 as tall, with a
// 24-unit rim (2.4%, the same as the CSS padding the pieces' grid sits in), so holes and pieces line up.
const W = 1000;
const H = (W * 6) / 7;
const RIM = 24;
const CW = (W - 2 * RIM) / COLS;
const CH = (H - 2 * RIM) / ROWS;
const HOLE_R = CW * 0.41;
const HOLES = Array.from({ length: COLS * ROWS }, (_, at) => [RIM + ((at % COLS) + 0.5) * CW, RIM + (Math.floor(at / COLS) + 0.5) * CH]);
const FRONT = `M0 0H${W}V${H}H0Z${HOLES.map(([x, y]) => `M${(x - HOLE_R).toFixed(2)} ${y.toFixed(2)}a${HOLE_R.toFixed(2)} ${HOLE_R.toFixed(2)} 0 1 0 ${(HOLE_R * 2).toFixed(2)} 0a${HOLE_R.toFixed(2)} ${HOLE_R.toFixed(2)} 0 1 0 ${(-HOLE_R * 2).toFixed(2)} 0Z`).join("")}`;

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

  // Their move arriving: a small tap of the phone, and VoiceOver hears where it went.
  const lastSeen = useRef(view?.last ?? null);
  useEffect(() => {
    if (view?.last == null || view.last === lastSeen.current) return;
    lastSeen.current = view.last;
    setTheirAim(null);
    const owner = board[view.last];
    if (owner && owner !== me) {
      haptic("light");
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
    haptic("light");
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
  const showTheirAim = !myTurn && duo.active && duo.here && theirAim != null;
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
            {showTheirAim && (
              <span className="four__ghost" data-theirs style={{ "--col": theirAim }}>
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
          <svg className="four__front" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
            <path d={FRONT} fillRule="evenodd" />
            <g className="four__rims">
              {HOLES.map(([x, y]) => (
                <circle key={`${x},${y}`} cx={x} cy={y} r={HOLE_R} />
              ))}
            </g>
          </svg>
          {/* VoiceOver and keyboards: one button per column (fingers use the board itself). */}
          <div className="four__columns">
            {Array.from({ length: COLS }, (_, col) => (
              <button key={col} type="button" className="four__column" tabIndex={canPlay ? 0 : -1} aria-label={columnLabel(board, col)} aria-disabled={!canPlay || undefined} onClick={() => drop(col)} />
            ))}
          </div>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {said}
      </p>
    </div>
  );
}
