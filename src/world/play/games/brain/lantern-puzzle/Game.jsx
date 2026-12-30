import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Solo, { EndCard, Hand, Little, Quiet, Say } from "../../_solo/Solo.jsx";
import { feel } from "../../_solo/feel.js";
import { burst, clear, fly, hop, spring, stillness, swing } from "../../_solo/motion.js";
import { Roll, useShow } from "../../_solo/show.jsx";
import { readStore, writeStore } from "../common/hooks.js";
import { bestTaps, isLit, neighbours, newCorridor, press, starsFor } from "./logic.js";
import "./lantern-puzzle.css";

// Lantern corridor (id lantern-puzzle): one corridor after another, under the eaves of a house at dusk. A tap turns that lantern
// and its neighbours: it swings away from the finger, and a spark carries the light to each of them, one after the other (or
// brings it back from the ones that go dark). The grid grows from 3×3 to 5×5. Each has a fewest number of taps ("par" in the code);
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

/** The house: tiles along the eaves, two posts that hold the cords, a quiet wall behind, and the porch with their little one. */
const House = () => (
  <div className="lc-house" aria-hidden="true">
    <i className="lc-back" />
    <i className="lc-boards" />
    <i className="lc-post" />
    <i className="lc-post" />
    <svg className="lc-eaves" viewBox="0 0 414 46" preserveAspectRatio="xMidYMin slice">
      <path className="lc-tiles" d={`M-23 8H437V24${Array.from({ length: 20 }, () => "a11.500 13 0 0 1-23 0").join("")}Z`} />
      <path className="lc-joints" d={Array.from({ length: 19 }, (_, i) => `M${i * 23} 10V25`).join("")} />
      <path className="lc-gloss" d={Array.from({ length: 19 }, (_, i) => `M${i * 23 + 5} 14v9`).join("")} />
      <path className="lc-ridge" d="M-10 2H424V11H-10Z" />
    </svg>
  </div>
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
    held.current = setTimeout(() => setShowLit(true), 1750);
    return () => clearTimeout(held.current);
  }, [lit]);
  useEffect(() => writeStore(SAVE, state), [state]);
  const cells = useRef([]);
  const [stage, sparks, glows, friend] = [useRef(null), useRef(null), useRef(null), useRef(null)];
  const show = useShow();
  const lantern = (i) => cells.current[i]?.querySelector(".lc-lantern");
  const waits = (i, ms) => [cells.current[i], glows.current?.children[i]].forEach((node) => node?.style.setProperty("--wait", `${Math.round(ms)}ms`));
  /** How long each lantern waits until the light has come to it, and which way it has to go. */
  const pass = (index, was, side = 0) => {
    const around = neighbours(size, index);
    was.forEach((_, i) => waits(i, 0));
    swing(lantern(index), { far: side || (index % size < size / 2 ? -11 : 11), beat: 0.8, beats: 3.4 });
    around.slice(1).forEach((i, k) => {
      const [cell, spark] = [cells.current[i], sparks.current?.children[k]];
      const wait = 40 + k * 64;
      const dark = was[i]; // (it hands its light back)
      waits(i, dark ? wait : wait + 130);
      swing(lantern(i), { far: ((i % size) - (index % size) || (k % 2 ? 0.8 : -0.8)) * 6, beat: 0.74, delay: wait + (dark ? 0 : 110) });
      if (!spark) return;
      const [a, b] = [cells.current[index], cell].map((node) => node.getBoundingClientRect());
      fly(spark, dark ? b : a, dark ? a : b, { arc: 13, ms: 150, scale: dark ? [1, 0.4] : [0.6, 1.1], delay: wait });
      spark.animate([{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: 160, delay: wait });
    });
  };
  // A corridor that's new: its lanterns are let down on their cords, from the middle outwards, and swing until they rest.
  const opened = useRef(true);
  useLayoutEffect(() => {
    if (opened.current && lit) return void (opened.current = false);
    opened.current = false;
    cells.current.slice(0, size * size).forEach((cell, i) => {
      const [x, y] = [(i % size) - (size - 1) / 2, Math.floor(i / size)];
      const delay = Math.abs(x) * 34 + y * 40;
      spring(cell, { y: -46, opacity: 0 }, {}, { kind: "lively", delay });
      swing(lantern(i), { far: (i % 2 ? 1 : -1) * 6, beat: 0.8, delay: delay + 40 });
    });
  }, [level]); // eslint-disable-line react-hooks/exhaustive-deps
  // A lantern in the wind now and then, while nobody plays.
  useEffect(() => {
    if (lit) return undefined;
    const timer = setInterval(() => {
      const i = Math.floor(Math.random() * size * size);
      if (!document.hidden) for (const [k, at] of [i, i + 1].entries()) if (at < size * size && (k === 0 || at % size)) swing(lantern(at), { far: 3.200, beat: 1.500, beats: 2, delay: k * 240 });
    }, 6400);
    return () => clearInterval(timer);
  }, [lit, size, taps]);
  const setCorridor = (change) => setState((s) => ({ ...s, corridor: { ...s.corridor, ...change(s.corridor) } }));

  const tap = (index) => {
    if (lit) return void swing(lantern(index), { far: 7 });
    if (!taught) {
      writeStore(HOWTO, true);
      setTaught(true);
    }
    const next = press(board, size, index);
    const count = taps + 1;
    pass(index, board);
    if (isLit(next)) {
      const got = starsFor(count, par);
      feel("set");
      // One breath, then the light goes round once more: from the last lantern through the whole corridor.
      show(async (rest) => {
        await rest(430);
        const far = (i) => Math.abs((i % size) - (index % size)) + Math.abs(Math.floor(i / size) - Math.floor(index / size));
        const most = Math.max(...board.map((_, i) => far(i)));
        for (let k = 0; k <= most; k++) {
          board.forEach((_, i) => far(i) === k && hop(lantern(i), { high: 9, lean: i % 2 ? 4 : -4 }));
          feel("step", k);
          await rest(86);
        }
        await rest(90);
        feel("win");
        hop(friend.current, { high: 18 });
        const [f, all] = [friend.current.getBoundingClientRect(), stage.current.getBoundingClientRect()];
        burst(stage.current, f.left - all.left + f.width / 2, f.top - all.top + 14, { count: 8, kinds: ["star", "heart"], far: 60, size: 16 });
      });
      setState((s) => ({
        ...s,
        stars: { ...s.stars, [s.level]: Math.max(s.stars[s.level] ?? 0, got) },
        corridor: { ...s.corridor, board: next, taps: count, history: [...s.corridor.history, index], nudge: null, event: got === 3 ? "perfect" : "lit", talk: s.corridor.talk + 1 },
      }));
      onFinish?.({ level, size, stars: got });
      return;
    }
    feel("set");
    feel("step", board.filter(Boolean).length % 6);
    setCorridor((c) => ({ board: next, taps: count, history: [...c.history, index], nudge: null, event: count > par ? "over" : "tap", talk: c.talk + 1 }));
  };
  const undo = () => {
    if (!corridor.history.length || lit) return;
    feel("slide");
    const last = corridor.history.at(-1);
    pass(last, board, last % size < size / 2 ? 11 : -11);
    setCorridor((c) => ({ board: press(c.board, size, last), taps: Math.max(0, c.taps - 1), history: c.history.slice(0, -1), nudge: null, event: "undo", talk: c.talk + 1 }));
  };
  const restart = () => {
    feel("gone");
    setShowLit(false);
    corridor.start.forEach((on, i) => {
      const wait = ((i % size) + Math.floor(i / size)) * 36;
      waits(i, wait);
      if (on !== board[i]) swing(lantern(i), { far: i % 2 ? 7 : -7, delay: wait });
    });
    setCorridor((c) => ({ board: c.start, taps: 0, history: [], nudge: null, event: "welcome", talk: c.talk + 1 }));
  };
  const nudge = () => {
    if (lit) return;
    const route = bestTaps(board, size);
    if (!route?.length) return;
    feel("lift");
    setCorridor((c) => ({ nudge: route[0], event: "nudge", talk: c.talk + 1 }));
  };
  const next = () => {
    feel("gone");
    setShowLit(false);
    show(async () => {
      glows.current?.animate({ opacity: [1, 0] }, { duration: stillness() ? 1 : 190, fill: "forwards" });
      await clear(cells.current.slice(0, size * size), { to: { y: -64, scale: 0.9, opacity: 0 }, step: 14, most: 170, ms: 210 });
      setState((s) => ({ ...s, level: s.level + 1, corridor: fresh(s.level + 1) }));
    });
  };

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
      <div ref={stage} className="solo-col lc" data-lc-lit={lit || undefined} style={{ "--n": size }}>
        <House />
        <div className="lc-warm" style={{ opacity: board.filter(Boolean).length / board.length }} aria-hidden="true" />
        <div className="lc-wall">
          <div className="lc-board" key={level} role="grid" aria-label={`${size} by ${size} lanterns`}>
            {Array.from({ length: size }, (_, row) => (
              <i key={row} className="lc-cord" style={{ "--row": row }} aria-hidden="true" />
            ))}
            {/* (Their light lies under all of them. Inside the buttons it would catch taps meant for the lantern beside it.) */}
            <span ref={glows} className="lc-glows" aria-hidden="true">
              {board.map((on, i) => (
                <i key={i}>
                  <b data-lc-lit={on || undefined} />
                </i>
              ))}
            </span>
            {board.map((on, i) => (
              <button
                key={i}
                ref={(node) => void (cells.current[i] = node)}
                type="button"
                role="gridcell"
                className="lc-cell"
                data-lc-lit={on || undefined}
                data-nudge={corridor.nudge === i || undefined}
                aria-pressed={on}
                aria-label={`lantern ${Math.floor(i / size) + 1}, ${(i % size) + 1}: ${on ? "lit" : "dark"}${corridor.nudge === i ? ", try this one" : ""}`}
                aria-disabled={lit || undefined}
                onPointerDown={(event) => event.isPrimary && tap(i)}
                onClick={(event) => event.detail === 0 && tap(i)}
              >
                <Lantern />
                {first === i && <Hand x="56%" y="52%" />}
              </button>
            ))}
            <span ref={sparks} className="lc-sparks" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
          </div>
        </div>
        <div className="lc-floor">
          <i ref={friend} className="lc-friend">
            <Little size={82} mood={lit ? "happy" : "awake"} sit={!lit} />
          </i>
          <div>
            <p className="lc-taps">
              <b data-over={taps > par || undefined}>
                <Roll value={taps} />
              </b> {taps === 1 ? "tap" : "taps"}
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
