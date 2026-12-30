import { useEffect, useLayoutEffect, useRef } from "react";
import { canSlide, gapOf } from "../../../../../../shared/games/slidePuzzle.js";
import { feel } from "../../_solo/feel.js";
import { hold, land, letGo, nope, spring, stillness, stop, swell } from "../../_solo/motion.js";
import "./pieces.css";

// A picture cut into squares in a frame, shared by the puzzle alone and the photo sent to a partner.
// The squares lie in a tray: one hangs on the finger and pushes the ones between it and the gap along; it clicks where it stops.
// Where a square lies is its `left` and `top` (React's, one step at a time); whatever moves it is its `translate` (motion.js), and
// that always runs out to 0.

const FAR = [190, 25]; // (a spring for a long way: it hardly goes too far)
const SEAM = 2.4; // (this far one of them goes before it touches the next, px)
const sticky = (d, most = 7) => Math.sign(d) * most * (1 - Math.exp(-Math.abs(d) / 34));

function Tile({ n, tile, at, src, numbers, tag: Tag = "span", ...rest }) {
  return (
    <Tag className="pcs-tile" style={{ width: `${100 / n}%`, height: `${100 / n}%`, left: `${((at % n) * 100) / n}%`, top: `${(Math.floor(at / n) * 100) / n}%` }} {...rest}>
      <span className="pcs-tile__body">
        <span className="pcs-tile__in">
          <img src={src} alt="" draggable="false" style={{ width: `${n * 100}%`, height: `${n * 100}%`, left: `${-(tile % n) * 100}%`, top: `${-Math.floor(tile / n) * 100}%` }} />
        </span>
        {numbers != null && (
          <span className="pcs-tile__n" data-on={numbers || undefined}>
            {tile + 1}
          </span>
        )}
      </span>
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

/**
 * The one to play with. `onSlide(index)`: the square there goes towards the gap. `opens`: how a new puzzle comes, "whole" (the
 * picture falls apart), "deal" (its squares are laid in: nothing given away) or "lie" (they were there before). `onKnock(x, y)`: something came to a stop, going
 * that way. `peekFrom`: a ref on the small print the whole picture is held up from.
 */
export function PieceBoard({ src, puzzle, solved = false, onSlide, onKnock, numbers = false, peek = false, peekFrom, opens = "deal", label, children }) {
  const { n, tiles } = puzzle;
  const board = useRef(null);
  const print = useRef(null);
  const held = useRef(null);
  const was = useRef(null);
  const pushed = useRef(null); // (what the finger left behind: where each square was, and how fast)
  const knock = useRef(onKnock);
  knock.current = onKnock;
  const hole = gapOf(puzzle);
  const nodeOf = (tile) => board.current.querySelector(`[data-tile="${tile}"]`);

  // Whatever changed its place goes there from where it was: on the finger, in the old mix, or in the whole picture.
  useLayoutEffect(() => {
    const before = was.current;
    was.current = { src, n, tiles, solved };
    const cell = board.current.offsetWidth / n;
    const fresh = !before || before.src !== src || before.n !== n;
    if (fresh) {
      if (solved || opens === "lie" || stillness()) return;
      const whole = opens === "whole" && puzzle.moves === 0;
      tiles.forEach((tile, at) => {
        if (tile === n * n - 1) return;
        const from = whole ? { x: ((tile % n) - (at % n)) * cell, y: (Math.floor(tile / n) - Math.floor(at / n)) * cell } : { y: -16, scale: 0.86, opacity: 0, rotate: at % 2 ? 4 : -4 };
        spring(nodeOf(tile), from, {}, { kind: whole ? FAR : "set", delay: whole ? 320 + Math.floor(at / n) * 24 + (at % n) * 24 : (at * 220) / (n * n) });
      });
      return;
    }
    if (before.tiles === tiles) return;
    const push = pushed.current;
    pushed.current = null;
    const moved = tiles.flatMap((tile, at) => (tile === n * n - 1 || before.tiles[at] === tile ? [] : [[tile, at, before.tiles.indexOf(tile)]]));
    // (A square at a time or a line of them is a move; more is a new mix.)
    const mix = moved.length >= n;
    let hit = 0;
    for (const [tile, at, old] of moved) {
      const node = nodeOf(tile);
      if (!node) continue;
      const [dx, dy] = [(old % n) - (at % n), Math.floor(old / n) - Math.floor(at / n)];
      const by = push?.by.get(tile);
      Object.assign(node.style, { translate: "", rotate: "", scale: "" });
      const from = { x: dx * cell + (by?.x ?? 0), y: dy * cell + (by?.y ?? 0) };
      const far = Math.hypot(from.x, from.y);
      const v = push && far > 1 ? Math.min(26, (push.speed * 1000) / far) : 0;
      spring(node, from, {}, mix ? { kind: FAR, delay: ((at * 7) % (n * n)) * (160 / (n * n)) } : { kind: "snap", v, delay: push ? 0 : (Math.abs(old - before.tiles.indexOf(n * n - 1)) / (Math.abs(dx) ? 1 : n)) * -14 + 14 * (n - 1) });
      if (mix) continue;
      hit = Math.max(hit, 60 + 70 * Math.min(1, far / cell));
      // Home: a light goes over it, once.
      if (tile === at && !solved) {
        const body = node.firstElementChild;
        setTimeout(() => {
          body.dataset.home = "";
          swell(body, { much: 0.035 });
        }, hit);
        setTimeout(() => delete body.dataset.home, hit + 620);
      }
    }
    if (mix || !moved.length) return;
    const [, at, old] = moved[0];
    const way = [Math.sign((at % n) - (old % n)), Math.sign(Math.floor(at / n) - Math.floor(old / n))];
    const homes = tiles.filter((tile, i) => tile === i && i < n * n - 1).length;
    const came = moved.some(([tile, i]) => tile === i);
    setTimeout(() => {
      feel(came ? "step" : "set", Math.min(9, Math.round((homes / (n * n - 1)) * 7)));
      knock.current?.(...way);
    }, stillness() ? 0 : hit);
  }, [tiles, n, src]); // eslint-disable-line react-hooks/exhaustive-deps

  // The last square falls into the last gap.
  const wasSolved = useRef(solved);
  useLayoutEffect(() => {
    const now = solved && !wasSolved.current;
    wasSolved.current = solved;
    if (now) land(nodeOf(n * n - 1), { high: 74, lean: 9, hard: 0.5, delay: 190, hit: () => (feel("set"), knock.current?.(0, 1)) });
  }, [solved]); // eslint-disable-line react-hooks/exhaustive-deps

  // Held up in front of the pieces, from the little print, and put back there.
  const up = useRef(false);
  useLayoutEffect(() => {
    if (peek === up.current) return;
    up.current = peek;
    const node = print.current;
    const small = peekFrom?.current?.getBoundingClientRect();
    const big = board.current.getBoundingClientRect();
    const k = big.width / board.current.offsetWidth; // (the frame may stand further back)
    const there = small ? { x: (small.left + small.width / 2 - big.left - big.width / 2) / k, y: (small.top + small.height / 2 - big.top - big.height / 2) / k, scale: small.width / big.width } : { scale: 0.9 };
    if (peek) {
      const again = node.style.opacity === "1";
      node.style.opacity = "1";
      spring(node, again ? null : there, {}, { kind: [420, 34], hold: true });
    } else spring(node, null, there, { kind: [520, 44], hold: true }).then((done) => done && !up.current && (stop(node), (node.style.opacity = "")));
  }, [peek]); // eslint-disable-line react-hooks/exhaustive-deps

  const offset = (one, by) => (one.row ? { x: by * one.sign } : { y: by * one.sign });
  function down(event) {
    const node = event.target.closest?.("[data-at]");
    if (!onSlide || !node || held.current || !event.isPrimary) return;
    const at = Number(node.dataset.at);
    const wide = board.current.offsetWidth;
    const one = { id: event.pointerId, at, x: event.clientX, y: event.clientY, node, k: board.current.getBoundingClientRect().width / wide, cell: wide / n, by: 0, path: [], stuck: !canSlide(puzzle, at), frame: 0 };
    if (!one.stuck) {
      one.row = Math.floor(at / n) === Math.floor(hole / n);
      one.sign = Math.sign(hole - at);
      one.group = [];
      const step = (one.row ? 1 : n) * one.sign;
      for (let i = at; i !== hole; i += step) one.group.push({ tile: tiles[i], node: nodeOf(tiles[i]), by: 0 });
    }
    held.current = one;
    board.current.setPointerCapture?.(event.pointerId);
  }
  function draw(one) {
    one.frame = 0;
    if (held.current !== one) return;
    if (one.stuck) return void hold(one.node, { x: sticky(one.dx, 5), y: sticky(one.dy, 5) });
    const d = (one.row ? one.dx : one.dy) * one.sign;
    one.by = d < 0 ? sticky(d) : Math.min(one.cell, d);
    one.group.forEach((each, k) => {
      each.by = k ? Math.max(0, one.by - k * SEAM) : one.by;
      hold(each.node, offset(one, each.by));
    });
  }
  function move(event) {
    const one = held.current;
    if (!one || one.id !== event.pointerId) return;
    [one.dx, one.dy] = [(event.clientX - one.x) / one.k, (event.clientY - one.y) / one.k];
    if (!one.on && Math.hypot(one.dx, one.dy) < 3) return;
    if (!one.on) (one.on = true), one.stuck || feel("lift", 0, { quiet: true });
    one.path = [...one.path.filter(([, at]) => event.timeStamp - at < 80), [(one.row ? one.dx : one.dy) * (one.sign ?? 1), event.timeStamp]];
    one.frame ||= requestAnimationFrame(() => draw(one));
  }
  function end(event) {
    const one = held.current;
    if (!one || one.id !== event.pointerId) return;
    cancelAnimationFrame(one.frame);
    if (one.on) draw(one);
    held.current = null;
    const up = event.type === "pointerup";
    if (one.stuck) {
      if (one.on) letGo(one.node, { kind: "lively" });
      else if (up) nope(one.node, { far: 4 });
      if (up) feel("nope");
      return;
    }
    const [first, last] = [one.path[0], one.path.at(-1)];
    const speed = last && last[1] > first[1] && event.timeStamp - last[1] < 60 ? (last[0] - first[0]) / (last[1] - first[1]) : 0; // px a ms, towards the gap
    if (up && (!one.on || (one.by > one.cell * 0.4 && speed > -0.3) || speed > 0.28)) {
      if (one.on) pushed.current = { speed: Math.max(0, speed), by: new Map(one.group.map((each) => [each.tile, offset(one, each.by)])) };
      else feel("slide");
      return void onSlide(one.at);
    }
    if (one.on) one.group.forEach((each) => letGo(each.node, { kind: "set" }));
  }
  useEffect(() => () => cancelAnimationFrame(held.current?.frame), []);

  return (
    <div className="pcs">
      <div className="pcs-board" ref={board} data-solved={solved || undefined} data-play={Boolean(onSlide) || undefined} style={{ "--n": n }} role="group" aria-label={label ?? `a picture in ${n} by ${n} pieces`} onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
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
              data-tile={tile}
              disabled={!onSlide}
              tabIndex={onSlide && canSlide(puzzle, at) ? 0 : -1}
              aria-label={`piece ${tile + 1}${canSlide(puzzle, at) ? ", can slide" : ""}`}
              onClick={(event) => event.detail === 0 && canSlide(puzzle, at) && onSlide?.(at)}
            />
          ),
        )}
      </div>
      <img className="pcs-whole" src={src} alt="" draggable="false" data-on={solved || undefined} />
      {solved && <span className="pcs-gleam" aria-hidden="true" />}
      <img ref={print} className="pcs-peek" src={src} alt="" draggable="false" />
      {children}
    </div>
  );
}

/** The little print beside the puzzle: held down, it's held up in front of the pieces; let go, it stands there again. */
export function PeekButton({ src, onPeek, up = false, from }) {
  const stop = () => onPeek(false);
  const start = () => {
    feel("lift");
    onPeek(true);
  };
  return (
    <button type="button" className="pcs-print" data-up={up || undefined} aria-label="hold to peek" onPointerDown={(event) => event.isPrimary && start()} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onKeyDown={(event) => !event.repeat && (event.key === " " || event.key === "Enter") && start()} onKeyUp={stop} onBlur={() => up && stop()} onContextMenu={(event) => event.preventDefault()}>
      <span ref={from} className="pcs-print__picture">
        <img src={src} alt="" draggable="false" />
      </span>
      <span className="pcs-print__word">peek</span>
    </button>
  );
}
