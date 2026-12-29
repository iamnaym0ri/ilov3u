import { useRef } from "react";
import { canSlide, gapOf } from "../../../../../../shared/games/slidePuzzle.js";
import "./pieces.css";

// A picture cut into squares in a frame, shared by the puzzle alone and the photo sent to a partner.
// A square follows the finger towards the gap, with every square between; a tap slides it too.

const place = (c, r) => `translate(${c * 100}%, ${r * 100}%)`;

function Tile({ n, tile, at, src, numbers, tag: Tag = "span", ...rest }) {
  return (
    <Tag className="pcs-tile" style={{ width: `${100 / n}%`, height: `${100 / n}%`, transform: place(at % n, Math.floor(at / n)) }} {...rest}>
      <span className="pcs-tile__in">
        <img src={src} alt="" draggable="false" style={{ width: `${n * 100}%`, height: `${n * 100}%`, left: `${-(tile % n) * 100}%`, top: `${-Math.floor(tile / n) * 100}%` }} />
      </span>
      {numbers && <span className="pcs-tile__n">{tile + 1}</span>}
    </Tag>
  );
}

/** The squares lying still: in a box, on a thumbnail. */
export function Pieces({ src, n, tiles, whole = false }) {
  return (
    <span className="pcs-board" data-solved={whole || undefined} style={{ "--n": n }}>
      {tiles.map((tile, at) => (tile === n * n - 1 && !whole ? null : <Tile key={tile} n={n} tile={tile} at={at} src={src} />))}
    </span>
  );
}

/** The one to play with. `onSlide(index)`: the square there goes towards the gap. */
export function PieceBoard({ src, puzzle, solved = false, onSlide, numbers = false, peek = false, label }) {
  const { n, tiles } = puzzle;
  const board = useRef(null);
  const held = useRef(null);
  const hole = gapOf(puzzle);

  function wiggle(node) {
    node?.firstElementChild?.animate([{ transform: "none" }, { transform: "translateX(-3%)" }, { transform: "translateX(3%)" }, { transform: "none" }], { duration: 200, easing: "ease-in-out" });
  }
  function down(event) {
    const node = event.target.closest?.("[data-at]");
    if (!onSlide || !node || held.current) return;
    const at = Number(node.dataset.at);
    if (!canSlide(puzzle, at)) {
      held.current = { id: event.pointerId, stuck: node };
      return;
    }
    const row = Math.floor(at / n) === Math.floor(hole / n);
    const step = (row ? 1 : n) * Math.sign(hole - at);
    const group = [];
    for (let i = at; i !== hole; i += step) group.push({ at: i, node: board.current.querySelector(`[data-at="${i}"]`) });
    held.current = { id: event.pointerId, at, row, sign: Math.sign(hole - at), group, x: event.clientX, y: event.clientY, cell: board.current.getBoundingClientRect().width / n, by: 0, last: 0, time: event.timeStamp, speed: 0 };
    board.current.setPointerCapture?.(event.pointerId);
  }
  function move(event) {
    const now = held.current;
    if (!now || now.id !== event.pointerId || now.stuck) return;
    const by = Math.max(0, Math.min(1, ((now.row ? event.clientX - now.x : event.clientY - now.y) * now.sign) / now.cell));
    now.speed = (by - now.by) / Math.max(1, event.timeStamp - now.time);
    now.time = event.timeStamp;
    now.by = by;
    now.most = Math.max(now.most ?? 0, by);
    if (now.most < 0.04) return;
    board.current.dataset.held = "";
    for (const { at, node } of now.group) node.style.transform = place((at % n) + (now.row ? by * now.sign : 0), Math.floor(at / n) + (now.row ? 0 : by * now.sign));
  }
  function up(event) {
    const now = held.current;
    if (!now || now.id !== event.pointerId) return;
    held.current = null;
    if (now.stuck) return void (event.type === "pointerup" && wiggle(now.stuck));
    delete board.current.dataset.held;
    const tapped = (now.most ?? 0) < 0.04;
    if (event.type === "pointerup" && (tapped || now.by > 0.4 || now.speed > 0.0015)) return void onSlide(now.at);
    for (const { at, node } of now.group) node.style.transform = place(at % n, Math.floor(at / n));
  }

  return (
    <div className="pcs-board" ref={board} data-solved={solved || undefined} data-play={Boolean(onSlide) || undefined} style={{ "--n": n }} role="group" aria-label={label ?? `a picture in ${n} by ${n} pieces`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      {tiles.map((tile, at) =>
        at === hole && !solved ? null : (
          <Tile
            key={tile}
            tag="button"
            type="button"
            n={n}
            tile={tile}
            at={at}
            src={src}
            numbers={numbers && !solved}
            data-at={at}
            data-last={tile === n * n - 1 || undefined}
            disabled={!onSlide}
            tabIndex={onSlide && canSlide(puzzle, at) ? 0 : -1}
            aria-label={`piece ${tile + 1}${canSlide(puzzle, at) ? ", can slide" : ""}`}
            onClick={(event) => event.detail === 0 && canSlide(puzzle, at) && onSlide?.(at)}
          />
        ),
      )}
      <img className="pcs-peek" src={src} alt="" draggable="false" data-on={peek || solved || undefined} />
    </div>
  );
}

/** Held down, it shows the whole picture; let go, the pieces are back. */
export function PeekButton({ src, onPeek }) {
  const stop = () => onPeek(false);
  return (
    <button type="button" className="pcs-peekbutton" onPointerDown={() => onPeek(true)} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onKeyDown={(event) => (event.key === " " || event.key === "Enter") && onPeek(true)} onKeyUp={stop} onBlur={stop} onContextMenu={(event) => event.preventDefault()}>
      <img src={src} alt="" draggable="false" />
      hold to peek
    </button>
  );
}
