import { useEffect, useRef, useState } from "react";
import Solo, { EndCard, Hand, Little, Quiet, Say } from "../../_solo/Solo.jsx";
import { feel } from "../common/feel.js";
import { readStore, writeStore } from "../common/hooks.js";
import { bestTaps, isLit, neighbours, newCorridor, press, starsFor } from "./logic.js";
import "./lantern-puzzle.css";

// Lantern corridor (id lantern-puzzle): one corridor after another. A tap turns that lantern and its
// neighbours; the grid grows from 3×3 to 5×5. Each has a fewest number of taps ("par" in the code);
// lighting it in that many earns three stars. The corridor in hand and the stars survive leaving.

const GAME = "lantern-puzzle";
const SAVE = "ilov3u:brain:lantern-puzzle:v2";
const HOWTO = "ilov3u:brain:lantern-puzzle:howto";

function fresh(level) {
  return { ...newCorridor(level), taps: 0, history: [], nudge: null, event: "welcome", talk: 0 };
}
function restore() {
  const saved = readStore(SAVE, null);
  const corridor = saved?.corridor;
  if (Number.isInteger(saved?.level) && corridor?.board?.length && corridor.board.length === corridor.size ** 2) return { stars: {}, ...saved };
  return { level: 1, stars: {}, corridor: fresh(1) };
}

const Lantern = () => (
  <svg viewBox="0 0 64 78" aria-hidden="true" className="lc-lantern">
    <path d="M32 0v8" stroke="var(--lc-cord)" strokeWidth="2.600" />
    <path className="lc-paper" d="M22 14C5 20 5 50 22 56H42C59 50 59 20 42 14Z" />
    <g className="lc-on">
      <path d="M22 14C5 20 5 50 22 56H42C59 50 59 20 42 14Z" fill="#f9b94f" />
      <path d="M26 17C16 24 16 46 26 53H38C48 46 48 24 38 17Z" fill="#fde08f" />
      <path d="M32 27C37 33 38.500 36 38.500 39.500A6.500 6.500 0 0 1 25.500 39.500C25.500 36 28 33.500 32 27Z" fill="#fffbe9" />
      <path d="M22 14C5 20 5 50 22 56H42C59 50 59 20 42 14Z" fill="none" stroke="#b8651f" strokeWidth="2.600" strokeLinejoin="round" />
    </g>
    <path className="lc-ribs" d="M13 24.500C24 28.500 40 28.500 51 24.500M9.800 35.500C22 39 42 39 54.200 35.500M13 46C24 49.500 40 49.500 51 46" fill="none" strokeWidth="1.500" strokeLinecap="round" />
    <path className="lc-caps" d="M21.500 8h21v6.500h-21ZM21.500 55.500h21V62h-21Z" strokeWidth="2.200" strokeLinejoin="round" />
    <path className="lc-tassel" d="M32 62v5M28 67h8l1 9H27Z" strokeWidth="2" strokeLinejoin="round" />
  </svg>
);

const STAR = "M12 2.800l2.700 5.800 6.300.8-4.600 4.400 1.200 6.300L12 17l-5.600 3.100 1.200-6.300L3 9.400l6.300-.8z";
const Stars = ({ count }) => (
  <span className="lc-stars" role="img" aria-label={`${count} of 3 stars`}>
    {[0, 1, 2].map((i) => (
      <svg key={i} viewBox="0 0 24 24" width="38" height="38" aria-hidden="true" data-on={i < count || undefined} style={{ "--i": i }}>
        <path d={STAR} strokeWidth="1.600" strokeLinejoin="round" />
      </svg>
    ))}
  </span>
);

export default function LanternCorridor({ onFinish }) {
  const [state, setState] = useState(restore);
  const [taught, setTaught] = useState(() => readStore(HOWTO, false));
  const [turn, setTurn] = useState({ at: -1, key: 0 });
  const { level, stars, corridor } = state;
  const { size, board, par, taps } = corridor;
  const lit = isLit(board);
  const earned = lit ? starsFor(taps, par) : 0;
  const total = Object.values(stars).reduce((sum, n) => sum + n, 0);
  // The last lantern lights the whole corridor first; the card comes after.
  const [showLit, setShowLit] = useState(lit);
  const held = useRef(null);
  useEffect(() => {
    if (!lit) return setShowLit(false);
    held.current = setTimeout(() => setShowLit(true), 1150);
    return () => clearTimeout(held.current);
  }, [lit]);
  useEffect(() => writeStore(SAVE, state), [state]);
  const setCorridor = (change) => setState((s) => ({ ...s, corridor: { ...s.corridor, ...change(s.corridor) } }));

  const tap = (index) => {
    if (lit) return;
    if (!taught) {
      writeStore(HOWTO, true);
      setTaught(true);
    }
    const next = press(board, size, index);
    const count = taps + 1;
    setTurn({ at: index, key: turn.key + 1 });
    if (isLit(next)) {
      const got = starsFor(count, par);
      feel("win");
      setState((s) => ({
        ...s,
        stars: { ...s.stars, [s.level]: Math.max(s.stars[s.level] ?? 0, got) },
        corridor: { ...s.corridor, board: next, taps: count, history: [...s.corridor.history, index], nudge: null, event: got === 3 ? "perfect" : "lit", talk: s.corridor.talk + 1 },
      }));
      onFinish?.({ level, size, stars: got });
      return;
    }
    feel("place");
    setCorridor((c) => ({ board: next, taps: count, history: [...c.history, index], nudge: null, event: count > par ? "over" : "tap", talk: c.talk + 1 }));
  };
  const undo = () => {
    if (!corridor.history.length || lit) return;
    feel("tap");
    const last = corridor.history.at(-1);
    setTurn({ at: last, key: turn.key + 1 });
    setCorridor((c) => ({ board: press(c.board, size, last), taps: Math.max(0, c.taps - 1), history: c.history.slice(0, -1), nudge: null, event: "undo", talk: c.talk + 1 }));
  };
  const restart = () => {
    feel("tap");
    setCorridor((c) => ({ board: c.start, taps: 0, history: [], nudge: null, event: "welcome", talk: c.talk + 1 }));
  };
  const nudge = () => {
    if (lit) return;
    const route = bestTaps(board, size);
    if (!route?.length) return;
    feel("good");
    setCorridor((c) => ({ nudge: route[0], event: "nudge", talk: c.talk + 1 }));
  };
  const next = () => {
    feel("tap");
    setState((s) => ({ ...s, level: s.level + 1, corridor: fresh(s.level + 1) }));
  };

  const near = new Set(turn.at < 0 ? [] : neighbours(size, turn.at));
  const first = !taught && level === 1 ? bestTaps(board, size)?.[0] : null;
  const words = lit ? "every one lit" : corridor.event === "nudge" ? "that one helps" : taps === 0 ? (level === 1 ? "light them all. each one turns its neighbours too" : "light them all") : taps > par ? "undo, or carry on. they don’t mind" : `${board.filter(Boolean).length} of ${board.length} lit`;
  return (
    <Solo
      game={GAME}
      className="lc-room"
      status={
        <>
          corridor {level}
          {total > 0 && (
            <span className="lc-total" aria-label={`${total} stars`}>
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                <path d={STAR} />
              </svg>
              {total}
            </span>
          )}
        </>
      }
      best={Math.max(0, ...Object.keys(stars).map(Number))}
      rules={
        <ul>
          <li>
            light <b>every lantern</b>.
          </li>
          <li>a tap turns that lantern and the ones beside it: above, below, left and right.</li>
          <li>every corridor has a fewest number of taps. light it in that many for three stars.</li>
        </ul>
      }
    >
      <div className="solo-col lc" data-lit={lit || undefined} style={{ "--n": size }}>
        <div className="lc-night" aria-hidden="true">
          <svg className="lc-hem" viewBox="0 0 400 15" preserveAspectRatio="none">
            <path d="M0 15V6C30-2 70 14 110 7S190-1 235 7 330 13 400 3V15Z" />
          </svg>
        </div>
        <div className="lc-wall">
          <div className="lc-board" key={level} role="grid" aria-label={`${size} by ${size} lanterns`}>
            {Array.from({ length: size }, (_, row) => (
              <i key={row} className="lc-cord" style={{ "--row": row }} aria-hidden="true" />
            ))}
            {board.map((on, i) => (
              <button
                key={i}
                type="button"
                role="gridcell"
                className="lc-cell"
                data-lit={on || undefined}
                data-swing={near.has(i) ? (turn.key % 2 ? "a" : "b") : undefined}
                data-hit={turn.at === i || undefined}
                data-nudge={corridor.nudge === i || undefined}
                style={{ "--i": i, "--d": `${Math.abs(Math.floor(i / size) - Math.floor((size - 1) / 2)) + Math.abs((i % size) - (size - 1) / 2)}` }}
                aria-pressed={on}
                aria-label={`lantern ${Math.floor(i / size) + 1}, ${(i % size) + 1}: ${on ? "lit" : "dark"}${corridor.nudge === i ? ", try this one" : ""}`}
                disabled={lit}
                onPointerDown={(event) => event.isPrimary && tap(i)}
                onClick={(event) => event.detail === 0 && tap(i)}
              >
                <span className="lc-glow" />
                <Lantern />
                {first === i && <Hand x="56%" y="52%" />}
              </button>
            ))}
          </div>
        </div>
        <div className="lc-floor">
          <Little size={82} mood={lit ? "happy" : "awake"} sit={!lit} />
          <div>
            <p className="lc-taps">
              <b data-over={taps > par || undefined}>{taps}</b> {taps === 1 ? "tap" : "taps"}
              <small>it can be done in {par}</small>
            </p>
            <Say at={`${level}-${corridor.event}-${lit}`} tone="soft">
              {words}
            </Say>
          </div>
        </div>
        <div className="solo-row lc-tools">
          <Quiet icon="undo" onClick={undo} disabled={lit || !corridor.history.length}>
            undo
          </Quiet>
          <Quiet icon="again" onClick={restart} disabled={lit || !corridor.history.length}>
            start over
          </Quiet>
          <Quiet icon="hint" onClick={nudge} disabled={lit}>
            hint
          </Quiet>
        </div>
        <EndCard
          open={showLit}
          title={earned === 3 ? "not one tap too many" : "all lit"}
          line={earned === 3 ? `${taps} taps, the fewest there are` : `${taps} taps. it can be done in ${par}`}
          again="next corridor"
          onAgain={next}
          more={
            earned < 3 && (
              <Quiet icon="again" onClick={restart}>
                this one again
              </Quiet>
            )
          }
        >
          <Stars count={earned} />
        </EndCard>
      </div>
    </Solo>
  );
}
