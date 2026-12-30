import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Solo, { Card, Choice, EndCard, Hand, Icon, Little, Quiet, Say } from "../../_solo/Solo.jsx";
import { feel } from "../../_solo/feel.js";
import { burst, clear, deal, fly, hold as carry, hop, letGo, nope, spring, stop, swell } from "../../_solo/motion.js";
import { useDrag, useShow } from "../../_solo/show.jsx";
import { clock, readStore, usePageVisible, writeStore } from "../common/hooks.js";
import { BOX, TIERS, clashes, generate, isSolved, nextSingle, peers, units } from "./logic.js";
import { Charm, charmName } from "./Charms.jsx";
import "./charm-grid.css";

// Charm grid: a jewellery box on a dressing table, every charm once in each row, column and compartment of its tray. Tap a
// hollow and then a charm, pick a charm up first and set it down wherever it belongs, or carry it there. A row, column or
// compartment that comes out right hops; the two of them look on from the mirror in the lid.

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

/** The room: a wall, and the white table the box stands on. */
const Room = () => (
  <svg className="cg-room" viewBox="0 0 414 896" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
    <path className="cg-stripes" d="M22 0V400M74 0V400M126 0V400M178 0V400M230 0V400M282 0V400M334 0V400M386 0V400" />
    <path className="cg-top" d="M-10 372H424V900H-10Z" />
    <path className="cg-edge" d="M-10 372H424" />
    <path className="cg-grain" d="M-10 420c80 6 160-4 240 2 70 5 130 2 200-3M-10 868c90 5 180-5 260 0 70 4 120 4 180-1" />
  </svg>
);

/** One hollow of the drawer: a heap of the same charm. A finger takes one, by a tap or to carry it over. */
function Heap({ value, held, all, noting, off, onTap, onDrag, children }) {
  const top = useRef(null);
  const drag = useDrag({
    slack: 6,
    tap: () => onTap(value),
    start: ({ event }) => !off && onDrag("start", value, top.current, event),
    move: ({ dx, dy, x, y }) => onDrag("move", value, top.current, { dx, dy, x, y }),
    end: (at) => onDrag("end", value, top.current, at),
  });
  // Picked up: it hangs over its hollow until it's set down.
  const was = useRef(held);
  useLayoutEffect(() => {
    if (was.current === held) return;
    was.current = held;
    spring(top.current, null, held ? { y: -13, scale: 1.2, rotate: -7 } : {}, { kind: held ? "lively" : "set", hold: held });
  }, [held]);
  return (
    <button type="button" className="cg-heap" data-all={all || undefined} data-held={held || undefined} aria-pressed={held} disabled={off} aria-label={`${noting ? "note" : "place"} ${charmName(value)}`} {...drag} onClick={(event) => event.detail === 0 && onTap(value)}>
      <span>
        <Charm value={value} className="cg-under" />
        <i ref={top}>
          <Charm value={value} />
        </i>
      </span>
      {children}
    </button>
  );
}

export default function CharmGrid({ onFinish }) {
  const [state, setState] = useState(restore);
  const [selected, setSelected] = useState(null);
  const [held, setHeld] = useState(0); // the charm picked up first, to be set down in one square after another
  const [noting, setNoting] = useState(false);
  const [history, setHistory] = useState([]);
  const [flash, setFlash] = useState(null); // { cell, kind: "wrong" | "nudge" }
  const [done, setDone] = useState({ cells: new Map(), from: null }); // the row, column or box that just came out right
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
  const [cells, heaps, box, mirror] = [useRef([]), useRef(null), useRef(null), useRef(null)];
  const [over, setOver] = useState(null); // the hollow a carried charm is above
  const show = useShow();
  const charm = (i) => cells.current[i]?.querySelector(".cg-in");
  const heap = (value) => heaps.current?.children[value - 1]?.querySelector("span");
  const from = useRef(null); // where the charm that's set down next comes from: a box on the screen
  /** A charm that's taken out goes back to its heap. */
  const home = (i, value) => {
    const [node, to] = [charm(i), heap(value)];
    if (!node || !to || !box.current) return;
    const [a, b, all] = [node.getBoundingClientRect(), to.getBoundingClientRect(), box.current.getBoundingClientRect()];
    const copy = node.cloneNode(true);
    copy.className = "cg-gone";
    copy.style.cssText = `left:${a.left - all.left}px;top:${a.top - all.top}px;width:${a.width}px;height:${a.height}px`;
    box.current.append(copy);
    fly(copy, a, b, { arc: 26, ms: 260, scale: [1, b.width / a.width], spin: 20 }).then(() => copy.remove());
  };

  // The last charm sends a wave through the board; the card comes after it.
  const [showDone, setShowDone] = useState(solved);
  useEffect(() => {
    if (!solved) return setShowDone(false);
    const timer = setTimeout(() => setShowDone(true), 1900);
    return () => clearTimeout(timer);
  }, [solved, tier]);

  useEffect(() => writeStore(SAVE, state), [state]);

  // A tray that has just been opened: its charms are laid into it, corner to corner.
  const tray = tier + puzzle.join("");
  useLayoutEffect(() => {
    const there = grid.map((v, i) => (v ? i : -1)).filter((i) => i >= 0).sort((a, b) => (a % n) + Math.floor(a / n) - (b % n) - Math.floor(b / n));
    if (!solved) deal(there.map(charm), { from: (k) => ({ y: -34, scale: 1.3, rotate: k % 2 ? 14 : -14, opacity: 0 }), step: 30, most: 300 });
  }, [tray]); // eslint-disable-line react-hooks/exhaustive-deps
  /** The tray is emptied into the drawer, and `next` lies ready. */
  const clearThen = (next) => {
    feel("gone");
    show(async () => {
      await clear(grid.map((v, i) => (v ? charm(i) : null)), { to: (k) => ({ y: 74, rotate: k % 2 ? 40 : -40, scale: 0.55, opacity: 0 }), ms: 190, step: 9, most: 130 });
      next();
    });
  };

  // Whatever is new in a hollow comes from where it was: the heap in the drawer, or the finger that carried it.
  const last = useRef({ tray, entries });
  useLayoutEffect(() => {
    const was = last.current;
    last.current = { tray, entries };
    if (was.tray !== tray || was.entries === entries) return;
    const news = entries.map((v, i) => (v && v !== was.entries[i] ? i : -1)).filter((i) => i >= 0);
    for (const i of news) {
      const [node, a] = [charm(i), (news.length === 1 && from.current) || heap(entries[i])?.getBoundingClientRect()];
      if (!node || !a) continue;
      const b = node.getBoundingClientRect();
      const hit = () => {
        feel("set");
        if (clash.has(i)) {
          for (const k of clash) if (grid[k] === grid[i]) nope(charm(k), { far: 5 });
        }
      };
      const near = Math.hypot(a.left - b.left, a.top - b.top) < 70;
      fly(node, a, b, { arc: near ? 8 : 34, ms: near ? 110 : 230, scale: [a.width / b.width, 1], spin: 0, lands: 0.7, hit });
    }
    from.current = null;
    // A row, column or compartment that has just come out right hops, one charm after another; the last one of all sends it through the tray.
    if (solved) {
      show(async (rest) => {
        await rest(330);
        for (let k = 0; k < 2 * n - 1; k++) {
          grid.forEach((_, i) => Math.floor(i / n) + (i % n) === k && hop(charm(i), { high: 13 }));
          feel("step", k);
          await rest(74);
        }
        await rest(120);
        feel("win");
        const all = [mirror.current.getBoundingClientRect(), box.current.getBoundingClientRect()];
        mirror.current.querySelectorAll(".cr").forEach((one, k) => hop(one, { high: 15, delay: k * 90 }));
        burst(box.current, all[0].left - all[1].left + all[0].width / 2, all[0].top - all[1].top + all[0].height * 0.55, { count: 9, kinds: ["heart", "spark"], far: 78, size: 17 });
      });
    } else if (done.cells.size && done.from === entries) {
      show(async (rest) => {
        await rest(250);
        feel("right", 3);
        const line = [...done.cells].sort((a, b) => a[1] - b[1]);
        for (const [i, k] of line) hop(charm(i), { high: 11, delay: k * 46 });
      });
    }
  }, [tray, entries]); // eslint-disable-line react-hooks/exhaustive-deps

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
      setDone({ cells, from: next.entries });
      return "unit";
    }
    return null;
  };

  const put = (cell, value) => {
    if (solved) return;
    if (puzzle[cell]) return void (nope(charm(cell), { far: 4 }), feel("nope"));
    if (noting) {
      if (entries[cell]) return;
      feel("tap");
      update({ notes: notes.map((bits, i) => (i === cell ? bits ^ (1 << value) : bits)) });
      return;
    }
    const clearing = entries[cell] === value;
    if (entries[cell]) home(cell, entries[cell]);
    const nextEntries = entries.map((v, i) => (i === cell ? (clearing ? 0 : value) : v));
    // Setting a charm down tidies it out of the notes around it.
    const around = new Set(peers(n)[cell]);
    const nextNotes = notes.map((bits, i) => (i === cell ? 0 : !clearing && around.has(i) ? bits & ~(1 << value) : bits));
    update({ entries: nextEntries, notes: nextNotes });
    feel(clearing ? "gone" : "lift", 0, { quiet: !clearing });
  };

  const pickCharm = (value) => {
    if (solved) return;
    if (selected !== null && !puzzle[selected]) return put(selected, value);
    feel(held === value ? "tap" : "lift");
    setSelected(null);
    setHeld(held === value ? 0 : value);
  };
  // Carried over with a finger: it hangs a little above it, leans with it, and the hollow under it opens.
  const lean = useRef(0);
  const under = (x, y) => cells.current.findIndex((cell) => {
    const r = cell?.getBoundingClientRect();
    return r && x >= r.left - 2 && x <= r.right + 2 && y >= r.top - 2 && y <= r.bottom + 2;
  });
  const onDrag = (what, value, node, at) => {
    if (what === "start") {
      if (solved) return false;
      feel("lift");
      setHeld(0);
      setSelected(null);
      node.closest("button").dataset.away = "";
      return true;
    }
    if (what === "move") {
      const big = (cells.current[0].offsetWidth * 0.8) / node.offsetWidth;
      const close = Math.min(1, Math.hypot(at.dx, at.dy) / 60);
      lean.current += (Math.max(-16, Math.min(16, (at.x - (lean.at ?? at.x)) * 1.6)) - lean.current) * 0.3;
      lean.at = at.x;
      carry(node, { x: at.dx, y: at.dy - 40 * close, scale: 1 + (big * 1.08 - 1) * close, rotate: lean.current });
      const i = under(at.x, at.y - 40);
      const free = i >= 0 && !puzzle[i] ? i : null;
      if (free !== over) setOver(free), free !== null && feel("slide", 0, { quiet: true });
      return;
    }
    const i = at.cancelled ? -1 : under(at.x, at.y - 40);
    setOver(null);
    delete node.closest("button").dataset.away;
    lean.at = null;
    if (i >= 0 && !puzzle[i] && !(noting && entries[i]) && entries[i] !== value) {
      from.current = node.getBoundingClientRect();
      Object.assign(node.style, { translate: "", rotate: "", scale: "" });
      stop(node);
      deal([node], { from: { scale: 0.6, opacity: 0 } });
      return void put(i, value);
    }
    if (i >= 0 && puzzle[i]) nope(charm(i), { far: 4 }), feel("nope");
    letGo(node, { kind: "soft" });
  };
  const taking = useRef(null);
  taking.current = onDrag;
  const pickSquare = (i) => {
    if (solved) return;
    if (held && !puzzle[i]) return put(i, held);
    feel("tap");
    if (grid[i]) swell(charm(i), { much: 0.1 });
    setHeld(0);
    setSelected(selected === i && !flash ? null : i);
  };

  const erase = () => {
    if (solved || selected === null || puzzle[selected] || (!entries[selected] && !notes[selected])) return;
    feel("gone");
    if (entries[selected]) home(selected, entries[selected]);
    update({ entries: entries.map((v, i) => (i === selected ? 0 : v)), notes: notes.map((b, i) => (i === selected ? 0 : b)) });
  };
  const undo = () => {
    const last = history.at(-1);
    if (!last || last.tier !== tier || solved) return;
    feel("slide");
    entries.forEach((v, i) => v && v !== last.entries[i] && home(i, v));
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
      feel("nope");
      nope(charm(wrong), { far: 8 });
      return;
    }
    const step = nextSingle(grid, n) ?? { cell: grid.findIndex((v) => !v), value: solution[grid.findIndex((v) => !v)] };
    if (step.cell < 0) return;
    setSelected(step.cell);
    setFlash({ cell: step.cell, kind: "nudge" });
    feel("lift");
    update({ entries: entries.map((v, i) => (i === step.cell ? step.value : v)), notes: notes.map((b, i) => (i === step.cell ? 0 : b)), nudges: game.nudges + 1 });
  };

  const switchTier = (next) => {
    setSelected(null);
    setHeld(0);
    setNoting(false);
    setChoosing(false);
    clearThen(() => setState((s) => ({ ...s, tier: next, games: { ...s.games, [next]: s.games[next] && !s.games[next].solved ? s.games[next] : fresh(next) } })));
  };
  const another = () => {
    setSelected(null);
    setHeld(0);
    setHistory([]);
    setShowDone(false);
    clearThen(() => setState((s) => ({ ...s, games: { ...s.games, [tier]: fresh(tier) } })));
  };

  const sel = selected;
  const boxOf = (i) => Math.floor(Math.floor(i / n) / br) * (n / bc) + Math.floor((i % n) / bc);
  const shown = sel === null ? held : grid[sel];
  const filled = grid.filter(Boolean).length;
  const teach = useMemo(() => (taught ? null : nextSingle(puzzle, n)), [taught, puzzle, n]);
  const words =
    flash?.kind === "wrong"
      ? "this one doesn’t fit yet"
      : solved
        ? "every charm in its place"
        : flash?.kind === "nudge"
          ? "it could only go there"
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
          <span className="cg-clock" role="img" aria-label={`time ${clock(game.seconds)}`}>
            {best[tier] ? <small>best {clock(best[tier])}</small> : null}
            {clock(game.seconds)}
          </span>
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
      <Room />
      <div className="solo-col cg" style={{ "--n": n, "--br": br, "--bc": bc }} data-solved={solved || undefined}>
        <div className="cg-wall">
          <div ref={box} className="cg-box">
            <div className="cg-lid" aria-hidden="true">
              <span ref={mirror} className="cg-mirror">
                <Little who="me" size={74} mood={solved ? "happy" : "awake"} sit={!solved} />
                <Little who="them" size={74} mood={solved ? "happy" : "awake"} sit={!solved} flip />
                <i />
              </span>
            </div>
            <div className="cg-tray">
              <div className="cg-board" data-six={n === 6 || undefined} key={tray} role="grid" aria-label={`${n} by ${n} charm grid`}>
                {/* (the thin walls between the compartments) */}
                {Array.from({ length: n / br - 1 }, (_, k) => (
                  <i key={`h${k}`} className="cg-wall-h" style={{ gridRow: (k + 1) * (br + 1), gridColumn: "1 / -1" }} aria-hidden="true" />
                ))}
                {Array.from({ length: n / bc - 1 }, (_, k) => (
                  <i key={`v${k}`} className="cg-wall-v" style={{ gridColumn: (k + 1) * (bc + 1), gridRow: "1 / -1" }} aria-hidden="true" />
                ))}
                {grid.map((v, i) => {
                  const r = Math.floor(i / n);
                  const c = i % n;
                  const related = sel !== null && sel !== i && (r === Math.floor(sel / n) || c === sel % n || boxOf(i) === boxOf(sel));
                  return (
                    <button
                      key={i}
                      ref={(node) => void (cells.current[i] = node)}
                      type="button"
                      role="gridcell"
                      className="cg-cell"
                      style={{ gridColumn: c + 1 + Math.floor(c / bc), gridRow: r + 1 + Math.floor(r / br) }}
                      data-given={puzzle[i] ? true : undefined}
                      data-selected={sel === i || undefined}
                      data-related={related || undefined}
                      data-same={shown && v === shown ? true : undefined}
                      data-clash={clash.has(i) || undefined}
                      data-over={over === i || undefined}
                      data-flash={flash?.cell === i ? flash.kind : undefined}
                      aria-label={`row ${r + 1}, column ${c + 1}: ${v ? charmName(v) : "empty"}${puzzle[i] ? ", given" : ""}${clash.has(i) ? ", there twice" : ""}`}
                      aria-selected={sel === i}
                      onPointerDown={(event) => event.isPrimary && pickSquare(i)}
                      onClick={(event) => event.detail === 0 && pickSquare(i)}
                    >
                      {v ? (
                        <span key={v} className="cg-in">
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
            <div className="cg-drawer" style={{ "--n": n }}>
              <div ref={heaps} className="cg-heaps" role="group" aria-label={noting ? "a small one, for maybe" : "set a charm down"} data-noting={noting || undefined}>
                {Array.from({ length: n }, (_, k) => {
                  const value = k + 1;
                  return (
                    <Heap key={k} value={value} held={held === value} all={grid.filter((v) => v === value).length === n} noting={noting} off={solved} onTap={pickCharm} onDrag={(...rest) => taking.current(...rest)}>
                      {teach?.value === value && sel === teach.cell && <Hand x="58%" y="56%" />}
                    </Heap>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
        <Say at={words}>{words}</Say>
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
