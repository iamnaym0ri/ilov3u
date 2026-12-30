import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Solo, { EndCard, Hand, Hearts, Little, Quiet, Say } from "../../_solo/Solo.jsx";
import { feel } from "../../_solo/feel.js";
import { burst, clear, fly, hop, land, nope, now, spring, stop } from "../../_solo/motion.js";
import { useShow } from "../../_solo/show.jsx";
import { readStore, usePageVisible, useReducedMotion, writeStore } from "../common/hooks.js";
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

/** A plump cushion. What's under a finger opens its eyes: the shy one blushes, any other only shakes its head. */
const Cushion = ({ face }) => (
  <svg className="ss-cushion" viewBox="0 0 100 100" aria-hidden="true">
    <path className="ss-under" d="M7 15C13 38 13 66 7 91 6 98 9 100 15 98 38 94 62 94 85 98 91 100 94 98 93 91 87 66 87 38 93 15Z" />
    <path className="ss-body" d="M7 14C5 7 7 5 14 7 37 11 63 11 86 7 93 5 95 7 93 14 89 37 89 63 93 86 95 93 93 95 86 93 63 89 37 89 14 93 7 95 5 93 7 86 11 63 11 37 7 14Z" />
    <path className="ss-seam" d="M13 13.500 21 22M87 13.500 79 22M13 86.500 21 78M87 86.500 79 78" />
    {face && (
      <g className="ss-face" data-face={face}>
        {face === "shy" ? <path d="M28 47q6-7 12 0M60 47q6-7 12 0M45 57q5 5 10 0" /> : <path d="M34 44v5M66 44v5M45 60q5-3.500 10 0" />}
        {face === "shy" && <path className="ss-blush" d="M22 57h9M69 57h9" />}
      </g>
    )}
  </svg>
);

/** Where they lie: a big bed in a quiet room, two pillows, a white sheet. No colour of its own, so the eye has only the cushions. */
const Room = () => (
  <svg className="ss-room" viewBox="0 0 414 896" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
    <path className="ss-floor" d="M-10 330H424V900H-10Z" />
    <path className="ss-boards" d="M-10 400H424M-10 478H424M-10 566H424M-10 664H424M-10 772H424M190 400V478M390 478V566M30 478V566M250 566V664M110 664V772M340 664V772" />
    <path className="ss-skirting" d="M-10 316H424V331H-10Z" />
  </svg>
);
const Head = () => (
  <svg className="ss-head" viewBox="0 0 400 150" aria-hidden="true">
    <path className="ss-wood" d="M20 146V62C20 45 58 42 92 33 150 17 250 17 308 33 342 42 380 45 380 62V146Z" />
    <path className="ss-carved" d="M42 146V76C42 66 72 62 104 53 158 39 242 39 296 53 328 62 358 66 358 76V146" />
    <path className="ss-shine" d="M34 60C48 51 74 48 98 40 140 28 186 25 214 26" />
    <path className="ss-heart" d="M200 82C189 74 185 69 185 63.500 185 56.500 195 54.500 200 61.500 205 54.500 215 56.500 215 63.500 215 69 211 74 200 82Z" />
    <path className="ss-wood" d="M7 150V48C7 42 11 39 17 39S27 42 27 48V150ZM373 150V48C373 42 377 39 383 39S393 42 393 48V150Z" />
    <path className="ss-wood" d="M17 21C24 21 28 26 28 31S24 41 17 41 6 36 6 31 10 21 17 21ZM383 21C390 21 394 26 394 31S390 41 383 41 372 36 372 31 376 21 383 21Z" />
  </svg>
);
const Pillows = () => (
  <svg className="ss-pillows" viewBox="0 0 400 74" aria-hidden="true">
    <path d="M30 16C26 8 32 5 42 8 80 13 134 13 172 8 182 5 188 8 184 16 180 34 180 48 186 74H28C34 48 34 34 30 16Z" />
    <path d="M216 16C212 8 218 5 228 8 266 13 320 13 358 8 368 5 374 8 370 16 366 34 366 48 372 74H214C220 48 220 34 216 16Z" />
    <path className="ss-crease" d="M42 14c5 6 9 9 15 11M172 14c-5 6-9 9-15 11M228 14c5 6 9 9 15 11M358 14c-5 6-9 9-15 11" />
  </svg>
);
const Foot = () => (
  <svg className="ss-foot" viewBox="0 0 400 62" aria-hidden="true">
    <path className="ss-wood" d="M20 48V22C60 13 140 9 200 9S340 13 380 22V48C330 43 260 41 200 41S70 43 20 48Z" />
    <path className="ss-shine" d="M34 26C80 18 140 15 196 15" />
    <path className="ss-wood" d="M7 60V16C7 10 11 7 17 7S27 10 27 16V60C27 62 7 62 7 60ZM373 60V16C373 10 377 7 383 7S393 10 393 16V60C393 62 373 62 373 60Z" />
  </svg>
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
            <Head />
            <Pillows />
            <i ref={friend} className="ss-friend">
              <Little size={78} mood={found ? "happy" : "awake"} sit={!found} flip />
            </i>
            <div className="ss-sheet" aria-hidden="true" />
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
                          <Cushion face={reveal ? "shy" : missed ? "no" : null} />
                        </i>
                        {!taught && level === 1 && shy && <Hand x="62%" y="62%" />}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
            <Foot />
          </div>
        </div>
        <div className="solo-foot">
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
