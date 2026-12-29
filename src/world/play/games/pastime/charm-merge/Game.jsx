import { useEffect, useMemo, useRef, useState } from "react";
import { haptic } from "../../../../../lib/native.js";
import { celebrate } from "../../../../../shared/effects.js";
import Solo, { Card, EndCard, Go, Hand, Little, Quiet, Say } from "../../_solo/Solo.jsx";
import { prefersLessMotion, useSize, useTimers } from "../_shared/PastimeShell.jsx";
import { play } from "../_shared/sound.js";
import { load, save } from "../_shared/storage.js";
import { CROWN, LADDER, SIZE, isGame, move, newGame, points } from "./engine.js";
import { CharmArt, TONES } from "./art.jsx";
import "./Game.css";

// Charm ladder: swipe, everything slides, two alike become the next charm up. The whole ladder hangs on
// a red thread under the board, so what comes next is always in sight. The tray leans after the finger
// before it lets go, and one long stroke can turn a corner and count as two.

const GAME = "charm-merge";
const TAKE_BACKS = 3;
const KEYS = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
const WAY = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const STEP = 20; // how far a finger travels before the charms go
const an = (word) => `${/^[aeiou]/.test(word) ? "an" : "a"} ${word}`;

function restore() {
  const saved = load(GAME);
  if (saved && isGame(saved.game)) return saved;
  const fresh = { game: newGame(), undo: null, takeBacks: TAKE_BACKS, best: saved?.best ?? 0, bestTier: saved?.bestTier ?? 1 };
  save(GAME, fresh);
  return fresh;
}

const tilesOf = (game, flags = {}) => game.cells.flatMap((cell, idx) => (cell ? [{ ...cell, idx, state: flags[cell.id] }] : []));

const RULES = (
  <ul>
    <li>swipe any way: every charm slides as far as it can.</li>
    <li>two alike that meet become the next charm on the thread. the last one is a crown.</li>
    <li>keep your biggest in a corner. you can take back three swipes on each board.</li>
  </ul>
);

export default function CharmMerge({ onFinish }) {
  const initial = useMemo(restore, []);
  const [game, setGame] = useState(initial.game);
  const [undo, setUndo] = useState(initial.undo);
  const [takeBacks, setTakeBacks] = useState(initial.takeBacks ?? TAKE_BACKS);
  const [best, setBest] = useState(initial.best ?? 0);
  const [bestTier, setBestTier] = useState(initial.bestTier ?? 1);
  const [view, setView] = useState(() => ({ tiles: tilesOf(initial.game), ghosts: [], pops: [] }));
  const [card, setCard] = useState(initial.game.over ? "over" : null);
  const [note, setNote] = useState(null);
  const [taught, setTaught] = useState(() => Boolean(load("seen-help", {})[GAME]));
  const stage = useRef(null);
  const tray = useRef(null);
  const swipe = useRef(null);
  const timers = useTimers();
  const { width, height } = useSize(stage);
  const calm = prefersLessMotion();
  const slideMs = calm ? 40 : 115;
  const boardPx = Math.max(240, Math.min(440, Math.floor(Math.min(width - 28, height - 26)) || 320));
  const gap = Math.round(boardPx * 0.026);
  const cell = (boardPx - gap * (SIZE + 1)) / SIZE;

  const persist = (next) => save(GAME, { game: next.game, undo: next.undo, takeBacks: next.takeBacks, best: next.best, bestTier: next.bestTier });
  const lean = (x, y) => tray.current && (tray.current.style.transform = x || y ? `translate3d(${x}px, ${y}px, 0)` : "");

  function tell(text) {
    const key = Date.now();
    setNote({ text, key });
    timers.later(() => setNote((old) => (old?.key === key ? null : old)), 1700);
  }

  function go(direction) {
    if (card) return;
    const result = move(game, direction);
    if (!result.moved) {
      play("nope");
      const [x, y] = WAY[direction];
      if (!calm) tray.current?.animate?.([{ transform: "none" }, { transform: `translate(${x * 7}px, ${y * 7}px)` }, { transform: "none" }], { duration: 170, easing: "ease-out" });
      return;
    }
    const next = result.state;
    const flags = {};
    result.merges.forEach((merge) => (flags[merge.id] = "merged"));
    if (next.spawned) flags[next.spawned] = "new";
    const mergedAway = new Set(result.merges.flatMap((merge) => merge.from));
    const ghosts = view.tiles.filter((tile) => mergedAway.has(tile.id)).map((tile) => ({ ...tile, idx: result.slides[tile.id], state: "ghost" }));
    const pops = result.merges.map((merge) => ({ id: merge.id, idx: merge.at, worth: points(merge.tier) }));
    setView((old) => ({ tiles: tilesOf(next, flags), ghosts, pops: [...old.pops.slice(-4), ...pops] }));
    timers.later(() => setView((old) => (old.ghosts === ghosts ? { ...old, ghosts: [] } : old)), slideMs + 30);
    timers.later(() => setView((old) => ({ ...old, pops: old.pops.filter((pop) => !pops.includes(pop)) })), 900);

    const biggest = Math.max(0, ...result.merges.map((merge) => merge.tier));
    if (biggest) {
      // Heard and felt as the two meet, not as the finger moves.
      timers.later(() => {
        play("pop", biggest);
        haptic(biggest >= 6 ? "medium" : "light");
      }, slideMs * 0.7);
      if (!taught) {
        save("seen-help", { ...load("seen-help", {}), [GAME]: Date.now() });
        setTaught(true);
      }
    } else play("tap");
    if (next.top > game.top && next.top > 2) {
      tell(`${an(LADDER[next.top].name)}!`);
      if (next.top < CROWN) timers.later(() => play("chime", next.top), slideMs + 90);
    } else if (result.merges.length > 2) tell(result.merges.length > 3 ? "all at once" : "three at once");

    const nextBest = Math.max(best, next.score);
    const nextBestTier = Math.max(bestTier, next.top);
    setGame(next);
    setUndo(game);
    setBest(nextBest);
    setBestTier(nextBestTier);
    persist({ game: next, undo: game, takeBacks, best: nextBest, bestTier: nextBestTier });

    if (next.crowned && !game.crowned) {
      play("win", 3);
      haptic("success");
      const rect = stage.current?.getBoundingClientRect();
      if (rect) celebrate({ x: (rect.left + rect.width / 2) / window.innerWidth, y: (rect.top + rect.height / 3) / window.innerHeight }, 1);
      onFinish?.({ score: Math.round(next.score), crowned: true });
      timers.later(() => setCard("crown"), calm ? 100 : 900);
    } else if (next.over) {
      onFinish?.({ score: Math.round(next.score), crowned: Boolean(next.crowned) });
      timers.later(() => setCard("over"), calm ? 100 : 900);
    }
  }

  function takeBack() {
    if (!undo || takeBacks <= 0) return;
    const left = takeBacks - 1;
    setGame(undo);
    setView({ tiles: tilesOf(undo), ghosts: [], pops: [] });
    setUndo(null);
    setTakeBacks(left);
    setCard(null);
    setNote(null);
    play("swap");
    haptic("light");
    persist({ game: undo, undo: null, takeBacks: left, best, bestTier });
  }

  function fresh() {
    const next = newGame();
    setGame(next);
    setUndo(null);
    setTakeBacks(TAKE_BACKS);
    setView({ tiles: tilesOf(next, Object.fromEntries(next.cells.filter(Boolean).map((each) => [each.id, "new"]))), ghosts: [], pops: [] });
    setCard(null);
    setNote(null);
    persist({ game: next, undo: null, takeBacks: TAKE_BACKS, best, bestTier });
  }

  // Arrow keys on a keyboard.
  const goRef = useRef(go);
  goRef.current = go;
  useEffect(() => {
    const onKey = (event) => {
      if (!KEYS[event.key] || event.target.closest?.("input, textarea")) return;
      event.preventDefault();
      goRef.current(KEYS[event.key]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // A swipe may start anywhere between the header and the thread. It counts as soon as the finger has
  // gone far enough; the same stroke may then turn and count again.
  function onPointerDown(event) {
    if (swipe.current || event.target.closest("button")) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    swipe.current = { id: event.pointerId, x: event.clientX, y: event.clientY, last: null };
  }
  function onPointerMove(event) {
    const s = swipe.current;
    if (!s || s.id !== event.pointerId) return;
    const dx = event.clientX - s.x, dy = event.clientY - s.y;
    const across = Math.abs(dx) > Math.abs(dy);
    const far = Math.max(Math.abs(dx), Math.abs(dy));
    const direction = across ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
    if (direction === s.last) {
      // Still going the way that already counted: carry the start along, so a turn is felt at once.
      if (across) s.x = event.clientX;
      else s.y = event.clientY;
      return;
    }
    if (far < (s.last ? STEP * 1.7 : STEP)) {
      if (!s.last && !calm) lean(across ? dx * 0.22 : 0, across ? 0 : dy * 0.22);
      return;
    }
    lean(0, 0);
    s.last = direction;
    s.x = event.clientX;
    s.y = event.clientY;
    go(direction);
  }
  function onPointerUp(event) {
    if (swipe.current?.id !== event.pointerId) return;
    swipe.current = null;
    lean(0, 0);
  }

  const pos = (idx) => `translate3d(${gap + (idx % SIZE) * (cell + gap)}px, ${gap + Math.floor(idx / SIZE) * (cell + gap)}px, 0)`;
  const renderTile = (tile) => (
    <div key={tile.id} className="rung" data-state={tile.state} data-crown={tile.tier >= CROWN || undefined} style={{ transform: pos(tile.idx), width: cell, height: cell, "--tone": TONES[tile.tier] }}>
      <div className="rung__face">
        <CharmArt tier={tile.tier} size={Math.round(cell * 0.7)} />
      </div>
    </div>
  );
  const goal = Math.min(LADDER.length - 1, game.top + 1);
  const words = note?.text ?? (taught ? (game.top >= CROWN ? "as high as you like" : `next, ${an(LADDER[goal].name)}`) : "two alike make the next one");
  const record = game.score > 0 && game.score >= best;

  return (
    <Solo
      game={GAME}
      ground="lilac"
      status={
        <>
          <b className="ladder-score" key={game.score}>
            {game.score}
          </b>
          <small>points</small>
        </>
      }
      best={best}
      rules={RULES}
    >
      <div className="solo-col ladder" style={{ "--slide": `${slideMs}ms` }}>
        <div className="ladder-stage" ref={stage} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
          <div className="ladder-tray" ref={tray} style={{ width: boardPx, height: boardPx, "--r": `${Math.round(cell * 0.24)}px` }} role="application" aria-label="the charms. swipe, or use the arrow keys, to slide them.">
            {Array.from({ length: SIZE * SIZE }, (_, idx) => (
              <div key={`s${idx}`} className="ladder-slot" style={{ transform: pos(idx), width: cell, height: cell }} aria-hidden="true" />
            ))}
            {view.ghosts.map(renderTile)}
            {view.tiles.map(renderTile)}
            {view.pops.map((pop) => (
              <span key={`p${pop.id}`} className="ladder-pop" style={{ transform: pos(pop.idx), width: cell, height: cell }} aria-hidden="true">
                <b>+{pop.worth}</b>
              </span>
            ))}
            {!taught && game.moves < 2 && <Hand move="left" x={boardPx * 0.62} y={boardPx * 0.5} />}
          </div>
        </div>
        <div className="ladder-thread" role="img" aria-label={`up to ${an(LADDER[game.top].name)}, next ${an(LADDER[goal].name)}`}>
          <svg viewBox="0 0 360 40" preserveAspectRatio="none" aria-hidden="true">
            <path d="M-6 6C80 24 280 24 366 6" fill="none" stroke="var(--accent-red)" strokeWidth="2.200" vectorEffect="non-scaling-stroke" />
          </svg>
          {LADDER.slice(1, CROWN + 1).map((rung, i) => (
            <span key={rung.name} data-reached={i + 1 <= game.top || undefined} data-next={i + 1 === game.top + 1 || undefined} style={{ "--sag": `${(1 - ((i - 4) / 4.6) ** 2) * 13}px` }}>
              <CharmArt tier={i + 1} size={30} />
            </span>
          ))}
        </div>
        <div className="solo-foot">
          <Little size={72} mood={note ? "happy" : "awake"} sit={!note} />
          <Say at={note?.key ?? words}>{words}</Say>
          <span className="ladder-tools">
            <Quiet icon="again" aria-label="a new board" onClick={() => setCard("restart")} disabled={game.moves === 0} />
            <Quiet icon="undo" onClick={takeBack} disabled={!undo || takeBacks <= 0} aria-label={`take back the last swipe, ${takeBacks} left`}>
              {takeBacks}
            </Quiet>
          </span>
        </div>
      </div>
      <Card
        open={card === "crown"}
        title="a crown!"
        onClose={() => setCard(null)}
        veil="soft"
        className="solo-end"
        top={
          <span className="solo-end__two" aria-hidden="true">
            <Little who="me" size={66} mood="happy" />
            <Little who="them" size={66} mood="happy" flip />
          </span>
        }
      >
        <CharmArt tier={CROWN} size={92} />
        <p className="solo-end__line">the whole thread, from a bead to the top. there are fancier crowns past this one.</p>
        <Go onClick={() => setCard(null)}>keep climbing</Go>
      </Card>
      <EndCard
        open={card === "over"}
        game={GAME}
        count={game.score}
        unit="points"
        line={`you made ${an(LADDER[game.top].name)}`}
        best={record}
        local={best}
        again="a new board"
        onAgain={fresh}
        more={
          undo && takeBacks > 0 ? (
            <Quiet icon="undo" onClick={takeBack}>
              take back that swipe
            </Quiet>
          ) : null
        }
      >
        <CharmArt tier={game.top} size={68} />
      </EndCard>
      <Card open={card === "restart"} title="a new board?" onClose={() => setCard(null)}>
        <p className="solo-end__line">this one goes away. your best stays.</p>
        <Go onClick={() => setCard(null)}>keep this one</Go>
        <div className="solo-row">
          <Quiet icon="again" onClick={fresh}>
            a new board
          </Quiet>
        </div>
      </Card>
    </Solo>
  );
}
