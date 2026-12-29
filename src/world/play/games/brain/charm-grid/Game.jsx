import { useEffect, useMemo, useRef, useState } from "react";
import Solo, { Card, Choice, EndCard, Hand, Icon, Quiet, Say } from "../../_solo/Solo.jsx";
import { feel } from "../common/feel.js";
import { clock, readStore, usePageVisible, writeStore } from "../common/hooks.js";
import { BOX, TIERS, clashes, generate, isSolved, nextSingle, peers, units } from "./logic.js";
import { Charm, charmName } from "./Charms.jsx";
import "./charm-grid.css";

// Charm grid: every charm once in each row, column and box. Tap a square and then a charm, or pick a
// charm up first and set it down wherever it belongs. A row, column or box that comes out right hops.

const GAME = "charm-grid";
const SAVE = "ilov3u:brain:charm-grid";
const HOWTO = "ilov3u:brain:charm-grid:howto";
const SIZES = { cosy: "4 × 4", gentle: "6 × 6", tricky: "6 × 6, fewer charms" };

const fresh = (tier) => {
  const p = generate(tier);
  return { ...p, entries: Array(p.n * p.n).fill(0), notes: Array(p.n * p.n).fill(0), seconds: 0, nudges: 0, solved: false };
};

function restore() {
  const saved = readStore(SAVE, null);
  const games = {};
  for (const tier of Object.keys(TIERS)) {
    const game = saved?.games?.[tier];
    games[tier] = game?.puzzle?.length === TIERS[tier].n ** 2 ? game : null;
  }
  const tier = TIERS[saved?.tier] ? saved.tier : "cosy";
  games[tier] ??= fresh(tier);
  return { tier, games, best: saved?.best ?? {} };
}

const filledRight = (grid, solution, unit) => unit.every((i) => grid[i] === solution[i]);

export default function CharmGrid({ onFinish }) {
  const [state, setState] = useState(restore);
  const [selected, setSelected] = useState(null);
  const [held, setHeld] = useState(0); // the charm picked up first, to be set down in one square after another
  const [noting, setNoting] = useState(false);
  const [history, setHistory] = useState([]);
  const [flash, setFlash] = useState(null); // { cell, kind: "wrong" | "nudge" }
  const [done, setDone] = useState({ cells: new Map(), key: 0 }); // the row, column or box that just came out right
  const [choosing, setChoosing] = useState(false);
  const [taught, setTaught] = useState(() => readStore(HOWTO, false));
  const visible = usePageVisible();
  const { tier, games, best } = state;
  const game = games[tier];
  const { n, puzzle, solution, entries, notes, solved } = game;
  const grid = useMemo(() => puzzle.map((v, i) => v || entries[i]), [puzzle, entries]);
  const clash = useMemo(() => clashes(grid, n), [grid, n]);
  const [br, bc] = BOX[n];
  const before = useRef(best[tier] ?? null);

  // The last charm sends a wave through the board; the card comes after it.
  const [showDone, setShowDone] = useState(solved);
  useEffect(() => {
    if (!solved) return setShowDone(false);
    const timer = setTimeout(() => setShowDone(true), 1300);
    return () => clearTimeout(timer);
  }, [solved, tier]);

  useEffect(() => writeStore(SAVE, state), [state]);

  // The clock starts with the first charm and runs only while the game is in front.
  const started = entries.some(Boolean) || notes.some(Boolean);
  useEffect(() => {
    if (solved || !visible || !started || choosing) return undefined;
    const id = setInterval(() => {
      setState((s) => ({ ...s, games: { ...s.games, [s.tier]: { ...s.games[s.tier], seconds: s.games[s.tier].seconds + 1 } } }));
    }, 1000);
    return () => clearInterval(id);
  }, [solved, visible, started, tier, choosing]);

  useEffect(() => {
    if (!flash) return undefined;
    const timer = setTimeout(() => setFlash(null), 1800);
    return () => clearTimeout(timer);
  }, [flash]);

  const update = (change) => {
    if (!taught && change.entries) {
      writeStore(HOWTO, true);
      setTaught(true);
    }
    setHistory((h) => [...h.slice(-40), { tier, entries, notes }]);
    const next = { ...game, ...change };
    const now = next.puzzle.map((v, i) => v || next.entries[i]);
    if (!game.solved && isSolved(now, next.solution)) {
      next.solved = true;
      feel("win");
      const previous = best[tier];
      before.current = previous ?? null;
      setState((s) => ({ ...s, games: { ...s.games, [tier]: next }, best: { ...s.best, [tier]: previous ? Math.min(previous, next.seconds) : next.seconds } }));
      onFinish?.({ size: n, tier });
      setSelected(null);
      setHeld(0);
      return "win";
    }
    setState((s) => ({ ...s, games: { ...s.games, [tier]: next } }));
    // A row, column or box that has just come out right hops, one charm after another.
    const cells = new Map();
    for (const unit of units(n)) if (filledRight(now, solution, unit) && !filledRight(grid, solution, unit)) unit.forEach((i, k) => cells.has(i) || cells.set(i, k));
    if (cells.size) {
      setDone((d) => ({ cells, key: d.key + 1 }));
      return "unit";
    }
    return null;
  };

  const put = (cell, value) => {
    if (solved || puzzle[cell]) return;
    if (noting) {
      if (entries[cell]) return;
      feel("tap");
      update({ notes: notes.map((bits, i) => (i === cell ? bits ^ (1 << value) : bits)) });
      return;
    }
    const clearing = entries[cell] === value;
    const nextEntries = entries.map((v, i) => (i === cell ? (clearing ? 0 : value) : v));
    // Setting a charm down tidies it out of the notes around it.
    const around = new Set(peers(n)[cell]);
    const nextNotes = notes.map((bits, i) => (i === cell ? 0 : !clearing && around.has(i) ? bits & ~(1 << value) : bits));
    const result = update({ entries: nextEntries, notes: nextNotes });
    if (result !== "win") feel(result === "unit" ? "good" : clearing ? "tap" : "place");
  };

  const pickCharm = (value) => {
    if (solved) return;
    if (selected !== null && !puzzle[selected]) return put(selected, value);
    feel("tap");
    setSelected(null);
    setHeld(held === value ? 0 : value);
  };
  const pickSquare = (i) => {
    if (solved) return;
    if (held && !puzzle[i]) return put(i, held);
    feel("tap");
    setHeld(0);
    setSelected(selected === i && !flash ? null : i);
  };

  const erase = () => {
    if (solved || selected === null || puzzle[selected] || (!entries[selected] && !notes[selected])) return;
    feel("tap");
    update({ entries: entries.map((v, i) => (i === selected ? 0 : v)), notes: notes.map((b, i) => (i === selected ? 0 : b)) });
  };
  const undo = () => {
    const last = history.at(-1);
    if (!last || last.tier !== tier || solved) return;
    feel("tap");
    setHistory((h) => h.slice(0, -1));
    setState((s) => ({ ...s, games: { ...s.games, [tier]: { ...s.games[tier], entries: last.entries, notes: last.notes } } }));
  };

  // A hint points at a charm that doesn't belong first; otherwise it fills one square that can be
  // worked out by looking.
  const hint = () => {
    if (solved) return;
    setHeld(0);
    const wrong = entries.findIndex((v, i) => v && v !== solution[i]);
    if (wrong !== -1) {
      setSelected(wrong);
      setFlash({ cell: wrong, kind: "wrong" });
      feel("oops");
      return;
    }
    const step = nextSingle(grid, n) ?? { cell: grid.findIndex((v) => !v), value: solution[grid.findIndex((v) => !v)] };
    if (step.cell < 0) return;
    setSelected(step.cell);
    setFlash({ cell: step.cell, kind: "nudge" });
    feel("good");
    update({ entries: entries.map((v, i) => (i === step.cell ? step.value : v)), notes: notes.map((b, i) => (i === step.cell ? 0 : b)), nudges: game.nudges + 1 });
  };

  const switchTier = (next) => {
    feel("tap");
    setSelected(null);
    setHeld(0);
    setNoting(false);
    setChoosing(false);
    setState((s) => ({ ...s, tier: next, games: { ...s.games, [next]: s.games[next] && !s.games[next].solved ? s.games[next] : fresh(next) } }));
  };
  const another = () => {
    feel("tap");
    setSelected(null);
    setHeld(0);
    setHistory([]);
    setState((s) => ({ ...s, games: { ...s.games, [tier]: fresh(tier) } }));
  };

  const sel = selected;
  const boxOf = (i) => Math.floor(Math.floor(i / n) / br) * (n / bc) + Math.floor((i % n) / bc);
  const shown = sel === null ? held : grid[sel];
  const filled = grid.filter(Boolean).length;
  const teach = useMemo(() => (taught ? null : nextSingle(puzzle, n)), [taught, puzzle, n]);
  const words =
    flash?.kind === "wrong"
      ? "this one doesn’t fit yet"
      : flash?.kind === "nudge"
        ? "it could only go there"
        : solved
          ? "every charm in its place"
          : noting
            ? "small ones, for maybe"
            : held
              ? "now tap where it goes"
              : filled === n * n
                ? "full, but some are there twice"
                : clash.size
                  ? "twice in one line, or one box"
                  : "one of each in every line and box";
  const tiers = Object.keys(TIERS).map((id) => [id, TIERS[id].label, id === "cosy" ? "4 × 4" : id === "gentle" ? "6 × 6" : "fewer to start"]);
  return (
    <Solo
      game={GAME}
      ground="sky"
      bests={false}
      status={
        <>
          <button type="button" className="cg-size" onClick={() => setChoosing(true)}>
            {TIERS[tier].label}
            <svg viewBox="0 0 12 8" width="11" height="8" aria-hidden="true">
              <path d="m1.500 1.500 4.500 4.500 4.500-4.500" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </>
      }
      rules={
        <ul>
          <li>
            every <b>row</b>, <b>column</b> and <b>box</b> has each charm once.
          </li>
          <li>tap a square, then a charm. or pick up a charm and set it down in one square after another.</li>
          <li>there is one answer, and looking is always enough.</li>
        </ul>
      }
    >
      <div className="solo-col cg" style={{ "--n": n, "--br": br, "--bc": bc }} data-solved={solved || undefined}>
        <p className="cg-clock" aria-label={`time ${clock(game.seconds)}`}>
          {clock(game.seconds)}
          {best[tier] ? <small>best {clock(best[tier])}</small> : null}
        </p>
        <div className="cg-wall">
          <div className="cg-board" data-six={n === 6 || undefined} key={tier + puzzle.join("")} role="grid" aria-label={`${n} by ${n} charm grid`}>
            {grid.map((v, i) => {
              const r = Math.floor(i / n);
              const c = i % n;
              const related = sel !== null && sel !== i && (r === Math.floor(sel / n) || c === sel % n || boxOf(i) === boxOf(sel));
              return (
                <button
                  key={i}
                  type="button"
                  role="gridcell"
                  className="cg-cell"
                  style={{ gridColumn: c + 1 + Math.floor(c / bc), gridRow: r + 1 + Math.floor(r / br), "--i": r + c }}
                  data-given={puzzle[i] ? true : undefined}
                  data-selected={sel === i || undefined}
                  data-related={related || undefined}
                  data-same={shown && v === shown ? true : undefined}
                  data-clash={clash.has(i) || undefined}
                  data-flash={flash?.cell === i ? flash.kind : undefined}
                  aria-label={`row ${r + 1}, column ${c + 1}: ${v ? charmName(v) : "empty"}${puzzle[i] ? ", given" : ""}${clash.has(i) ? ", there twice" : ""}`}
                  aria-selected={sel === i}
                  onPointerDown={(event) => event.isPrimary && pickSquare(i)}
                  onClick={(event) => event.detail === 0 && pickSquare(i)}
                >
                  {v ? (
                    <span key={`${v}-${done.cells.has(i) ? done.key : ""}`} className="cg-in" data-hop={done.cells.has(i) || undefined} style={{ "--k": done.cells.get(i) ?? 0 }}>
                      <Charm value={v} />
                    </span>
                  ) : notes[i] ? (
                    <span className="cg-notes" aria-hidden="true">
                      {Array.from({ length: n }, (_, k) => (
                        <span key={k}>{notes[i] & (1 << (k + 1)) ? <Charm value={k + 1} /> : null}</span>
                      ))}
                    </span>
                  ) : null}
                  {teach?.cell === i && sel !== i && !held && <Hand x="56%" y="54%" />}
                </button>
              );
            })}
          </div>
        </div>
        <Say at={words}>{words}</Say>
        <div className="cg-keys" role="group" aria-label={noting ? "a small one, for maybe" : "set a charm down"} data-noting={noting || undefined}>
          {Array.from({ length: n }, (_, k) => {
            const value = k + 1;
            const all = grid.filter((v) => v === value).length === n;
            return (
              <button key={k} type="button" className="solo-key" data-all={all || undefined} data-held={held === value || undefined} aria-pressed={held === value} disabled={solved} onClick={() => pickCharm(value)} aria-label={`${noting ? "note" : "place"} ${charmName(value)}`}>
                <Charm value={value} />
                {teach?.value === value && sel === teach.cell && <Hand x="58%" y="56%" />}
              </button>
            );
          })}
        </div>
        <div className="solo-row cg-tools">
          <Quiet icon="undo" onClick={undo} disabled={solved || !history.length || history.at(-1).tier !== tier}>
            undo
          </Quiet>
          <Quiet icon="rub" onClick={erase} disabled={solved || sel === null || Boolean(puzzle[sel]) || (!entries[sel] && !notes[sel])}>
            clear
          </Quiet>
          <Quiet icon="pencil" aria-pressed={noting} disabled={solved} onClick={() => setNoting((v) => !v)}>
            maybe
          </Quiet>
          <Quiet icon="hint" onClick={hint} disabled={solved}>
            hint
          </Quiet>
        </div>
        <Card open={choosing} title="which grid?" onClose={() => setChoosing(false)}>
          <div className="cg-sizes">
            {Object.keys(TIERS).map((id) => {
              const other = games[id];
              const open = other && !other.solved && (other.entries.some(Boolean) || other.notes.some(Boolean));
              return (
                <button key={id} type="button" aria-pressed={id === tier} onClick={() => (id === tier ? setChoosing(false) : switchTier(id))}>
                  <Icon name="grid" />
                  <b>{TIERS[id].label}</b>
                  <small>
                    {SIZES[id]}
                    {open ? ". still open" : best[id] ? `. best ${clock(best[id])}` : ""}
                  </small>
                </button>
              );
            })}
          </div>
        </Card>
        <EndCard
          open={showDone}
          title="every charm in its place"
          line={`${clock(game.seconds)}${game.nudges ? `, with ${game.nudges} ${game.nudges === 1 ? "hint" : "hints"}` : ""}`}
          best={solved && before.current !== null && game.seconds < before.current}
          again="another grid"
          onAgain={another}
        >
          <Choice label="how big" value={tier} options={tiers} onChange={switchTier} />
        </EndCard>
      </div>
    </Solo>
  );
}
