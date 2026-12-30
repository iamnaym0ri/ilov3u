import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Solo, { EndCard, Hand, Hearts, Little, Quiet, Say } from "../../_solo/Solo.jsx";
import { feel } from "../../_solo/feel.js";
import { burst, clear, fly, hop, land, nope, now, spring, stop } from "../../_solo/motion.js";
import { Painted, Still } from "../../_solo/paint.jsx";
import { useShow } from "../../_solo/show.jsx";
import { readStore, usePageVisible, useReducedMotion, writeStore } from "../common/hooks.js";
import { BODY, FOOT, HEAD, PILLOWS, SHEET, foot, head, mat, pillows, plump, room, sheet } from "./bed.js";
import { fromHex, oklabToRgb, rgbToOklab, toHex } from "./colour.js";
import { CUE_LEVELS, HEARTS, newRun, shadeTurn } from "./logic.js";
import "./shy-shade.css";

// Shy shade: a bed full of cushions of one colour, and one among them that is a little different. Nothing else on the
// screen has a colour of its own near them, so the eye has only them to compare. The shy one is carried up to their little one,
// the others are swept off the bed, and the next lot is thrown on.

/** Pushed a little to one side by something that jumps up beside it, and back. */
const nudge = (node, x, y, wide) => spring(node, { x: x * wide * 0.07, y: y * wide * 0.07, scale: 0.96 }, {}, { kind: "lively" });

const GAME = "shy-shade";
const SAVE = "ilov3u:brain:shy-shade";
const BEST = "ilov3u:brain:shy-shade:best";
const HOWTO = "ilov3u:brain:shy-shade:howto";

const CHEERS = ["there you are", "found you", "good eyes", "only a little different", "hello, shy one", "sharp"];
const HINT = { lighter: "one is a little lighter", darker: "one is a little darker", different: "one is a little different" };

function restore() {
  const saved = readStore(SAVE, null);
  return saved?.round?.swatch && saved.phase !== "over" ? { ...saved, phase: saved.phase === "found" ? "found" : "play", event: null } : newRun();
}

/** The seams of a level's cushions: its own colour, deeper. The shy one has the same, so only its shade gives it away. */
const deep = (hex) => {
  const [L, a, b] = rgbToOklab(fromHex(hex));
  return toHex(oklabToRgb([L * 0.6, a * 0.95, b * 0.95]));
};

const night = () => document.documentElement.dataset.scheme === "dark";
const FREE = { width: undefined, height: undefined };
const PLUMP = { svg: plump() };
/**
 * A plump cushion: its tone, flat, and over it what makes it plump, one picture for all of them (`wide`: px it's painted for). What's
 * under a finger opens its eyes: the shy one blushes, any other only shakes its head.
 */
const Cushion = ({ face, wide }) => (
  <span className="ss-cushion" aria-hidden="true">
    <svg viewBox="0 0 100 100">
      <path className="ss-under" d="M9 20C14 40 14 66 9 92 8 100 11 102 17 100 40 96 64 96 87 100 93 102 96 100 95 92 90 66 90 40 95 20Z" />
      <path className="ss-under" d="M7 15C13 38 13 66 7 91 6 98 9 100 15 98 38 94 62 94 85 98 91 100 94 98 93 91 87 66 87 38 93 15Z" />
      <path className="ss-body" d={BODY} />
    </svg>
    <Painted now id="ss-plump" box={[0, 0, 100, 100]} width={wide} style={FREE}>
      {PLUMP}
    </Painted>
    {face && (
      <svg viewBox="0 0 100 100">
        <g className="ss-face" data-face={face}>
          {face === "shy" ? <path d="M28 47q6-7 12 0M60 47q6-7 12 0M45 59q5 5 10 0" /> : <path d="M34 44v5M66 44v5M45 62q5-3.5 10 0" />}
          {face === "shy" && <path className="ss-blush" d="M22 57h9M69 57h9" />}
        </g>
      </svg>
    )}
  </span>
);

/** Where they lie: a big bed in a quiet room, two pillows, a white sheet. No colour of its own, so the eye has only the cushions. */
const Part = ({ name, box, draw, wide = box[2] }) => (
  <Still id={`ss-${name}:${night()}`} box={box} width={wide} className={`ss-part ss-${name}`} style={FREE}>
    {{ svg: draw(night()) }}
  </Still>
);
const Room = () => (
  <div className="ss-room" aria-hidden="true">
    <Part name="walls" box={[0, 0, 414, 896]} draw={room} />
  </div>
);
const Mat = () => (
  <Painted id={`ss-mat:${night()}`} box={[0, 0, 380, 64]} width={382} className="ss-mat" style={FREE}>
    {{ svg: mat(night()) }}
  </Painted>
);

export default function ShyShade({ onFinish }) {
  const [run, setRun] = useState(restore);
  const [best, setBest] = useState(() => readStore(BEST, 0));
  const [taught, setTaught] = useState(() => readStore(HOWTO, false));
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  const before = useRef(best);
  const { round, level, hearts, phase } = run;
  const over = phase === "over";
  const found = phase === "found";
  // At the end the patch you were after shows itself first; the card comes after.
  const [showOver, setShowOver] = useState(over);
  useEffect(() => {
    if (!over) return setShowOver(false);
    const timer = setTimeout(() => setShowOver(true), 1100);
    return () => clearTimeout(timer);
  }, [over]);

  useEffect(() => writeStore(SAVE, run), [run]);

  const n = round.size;
  const [cells, rows] = [useRef([]), useRef([])];
  const [wall, friend] = [useRef(null), useRef(null)];
  const show = useShow();
  const cushion = (i) => cells.current[i]?.querySelector(".ss-cushion");
  // (A bed of 49 moves row by row: never more than forty things at once.)
  const lot = (without = -1) => {
    if (n < 7) return Array.from({ length: n * n }, (_, i) => i).filter((i) => i !== without).map((i) => [cushion(i), i % n, Math.floor(i / n)]);
    return Array.from({ length: n }, (_, row) => row).flatMap((row) => (Math.floor(without / n) === row && without >= 0 ? Array.from({ length: n }, (_, k) => row * n + k).filter((i) => i !== without).map((i) => [cushion(i), i % n, row]) : [[rows.current[row], row % 2 ? 0 : n, row]]));
  };

  // A new lot is thrown onto the bed, from the foot up, and gives way where it lands.
  const bed = `${level}-${round.swatch}`;
  useLayoutEffect(() => {
    if (found || over) return;
    const all = lot();
    all.forEach(([node], k) => {
      stop(node);
      land(node, { high: 64 + ((k * 37) % 5) * 9, lean: ((k * 53) % 7) * 5 - 15, hard: n < 4 ? 0.8 : 0.6, delay: (all.length - 1 - k) * Math.min(38, 210 / all.length) });
    });
    if (level > 1) feel("set");
  }, [bed]); // eslint-disable-line react-hooks/exhaustive-deps

  // After a find it's carried to their little one, the rest is swept off, and the next lot comes on its own (not while the app is
  // in the background).
  useEffect(() => {
    if (!found || !visible) return undefined;
    let on = true;
    show(async (rest) => {
      await rest(reduced ? 380 : 470);
      if (!on) return;
      const shy = cells.current[round.odd];
      const all = lot(round.odd);
      clear(all.map(([node]) => node), { ms: 210, step: 5, most: 60, to: (k) => { const [, x, y] = all[k]; const side = x + 0.5 < n / 2 ? -1 : 1; return { x: side * (120 + ((k * 31) % 60)), y: 70 + y * 6, rotate: side * (30 + ((k * 17) % 40)), scale: 0.8, opacity: 0 }; } });
      feel("gone");
      fly(cushion(round.odd), shy.getBoundingClientRect(), friend.current.getBoundingClientRect(), { arc: 34, ms: 280, scale: [1.06, Math.min(0.44, 0.15 * n)], spin: -14, hold: true });
      await rest(230);
      hop(friend.current, { high: 13 });
      spring(cushion(round.odd), null, { ...now(cushion(round.odd)), scale: 0.08, opacity: 0 }, { kind: "snap", hold: true });
      await rest(70);
      if (on) setRun((state) => shadeTurn(state, { type: "next" }));
    });
    return () => void (on = false);
  }, [found, visible, reduced]); // eslint-disable-line react-hooks/exhaustive-deps

  const tap = (index) => {
    const next = shadeTurn(run, { type: "tap", index });
    // (Already looked at, or put aside: it only stirs.)
    if (next === run) return void (phase === "play" && (nope(cushion(index), { far: 3 }), feel("nope", 0, { quiet: true })));
    if (!taught) {
      writeStore(HOWTO, true);
      setTaught(true);
    }
    setRun(next);
    if (next.event === "found") {
      feel("right", Math.min(7, Math.floor(level / 3)));
      hop(cushion(index), { high: n < 4 ? 26 : 20, lean: 5 });
      const [at, all] = [cells.current[index].getBoundingClientRect(), wall.current.getBoundingClientRect()];
      burst(wall.current, at.left - all.left + at.width / 2, at.top - all.top + at.height * 0.4, { count: 6, kinds: ["heart", "spark"], far: 34 + at.width * 0.35, size: 14 });
      // The ones beside it make room.
      if (n > 1) cells.current.slice(0, n * n).forEach((_, i) => {
        const [x, y] = [(i % n) - (index % n), Math.floor(i / n) - Math.floor(index / n)];
        const far = Math.hypot(x, y);
        if (i !== index && far < 1.6 && !run.missed.includes(i) && !run.dimmed.includes(i)) nudge(cushion(i), x / far, y / far, at.width);
      });
      if (level > best) {
        setBest(level);
        writeStore(BEST, level);
      }
      onFinish?.({ level });
    } else {
      feel("nope");
      nope(cushion(index), { far: n < 4 ? 8 : 6 });
    }
  };
  const squint = () => {
    const next = shadeTurn(run, { type: "squint" });
    if (next !== run) {
      feel("slide");
      setRun(next);
    }
  };
  const again = () => {
    before.current = best;
    feel("gone");
    setShowOver(false);
    show(async () => {
      await clear(lot().map(([node]) => node), { ms: 190, most: 70, to: (k) => ({ x: k % 2 ? 130 : -130, y: 60, rotate: k % 2 ? 40 : -40, scale: 0.8, opacity: 0 }) });
      setRun(newRun());
    });
  };

  const count = n * n;
  const seam = useMemo(() => deep(round.swatch), [round.swatch]);
  const cleared = level - 1;
  const words = found ? CHEERS[level % CHEERS.length] : over ? "it was this one" : run.missed.length ? "not that one" : level <= CUE_LEVELS ? HINT[round.kind] : HINT.different;
  return (
    <Solo
      game={GAME}
      ground="plain"
      status={
        <>
          level {level}
          <Hearts left={hearts} of={HEARTS} />
        </>
      }
      best={best}
      rules={
        <ul>
          <li>
            one patch is <b>a little different</b>. tap it.
          </li>
          <li>a wrong tap costs a heart. you have three.</li>
          <li>squint takes half of them away. you get one, and another every ten levels.</li>
        </ul>
      }
    >
      <Room />
      <div className="solo-col ss" data-phase={phase}>
        <div className="ss-wall">
          <div ref={wall} className="ss-bed" style={{ "--n": n }}>
            <Part name="head" box={HEAD} draw={head} />
            <Part name="pillows" box={PILLOWS} draw={pillows} />
            <i ref={friend} className="ss-friend">
              <Little size={78} mood={found ? "happy" : "awake"} sit={!found} flip />
            </i>
            <Part name="sheet" box={SHEET} draw={sheet} />
            <div key={bed} className="ss-grid" style={{ "--shade": round.swatch, "--seam": seam }} role="grid" aria-label={`${count} patches, level ${level}`}>
              {Array.from({ length: n }, (_, row) => (
                <div key={row} ref={(node) => void (rows.current[row] = node)} className="ss-row" role="row">
                  {Array.from({ length: n }, (_, column) => {
                    const i = row * n + column;
                    const shy = i === round.odd;
                    const reveal = shy && (found || over);
                    const missed = run.missed.includes(i);
                    const dimmed = run.dimmed.includes(i);
                    return (
                      <button
                        key={i}
                        ref={(node) => void (cells.current[i] = node)}
                        type="button"
                        role="gridcell"
                        className="ss-swatch"
                        style={shy ? { "--shade": round.shy } : undefined}
                        data-missed={missed || undefined}
                        data-dimmed={dimmed || undefined}
                        data-found={reveal || undefined}
                        aria-disabled={phase !== "play" || missed || dimmed || undefined}
                        aria-label={`patch ${i + 1}${missed ? ", not this one" : ""}${reveal ? ", the shy one" : ""}`}
                        onPointerDown={(event) => event.isPrimary && tap(i)}
                        onClick={(event) => event.detail === 0 && tap(i)}
                      >
                        <i className="ss-lies" style={dimmed ? { transitionDelay: `${(run.dimmed.indexOf(i) * 220) / run.dimmed.length}ms` } : undefined}>
                          <Cushion face={reveal ? "shy" : missed ? "no" : null} wide={n < 4 ? 180 : n < 6 ? 96 : 66} />
                        </i>
                        {!taught && level === 1 && shy && <Hand x="62%" y="62%" />}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
            <Part name="foot" box={FOOT} draw={foot} />
          </div>
        </div>
        <div className="solo-foot">
          <Mat />
          <Say at={`${level}-${phase}-${run.missed.length}`}>{words}</Say>
          <Quiet icon="hint" onClick={squint} disabled={phase !== "play" || run.squints < 1 || run.dimmed.length > 0} aria-label={`squint: takes half of them away (${run.squints} left)`}>
            squint{run.squints > 1 ? ` ${run.squints}` : ""}
          </Quiet>
        </div>
        <EndCard
          open={showOver}
          game={GAME}
          local={best}
          count={cleared}
          unit={cleared === 1 ? "level" : "levels"}
          best={cleared > 1 && best > before.current}
          line="the shy one got away this time"
          onAgain={again}
        />
      </div>
    </Solo>
  );
}
