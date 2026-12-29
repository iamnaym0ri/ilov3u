import { useEffect, useRef, useState } from "react";
import Solo, { EndCard, Hand, Hearts, Little, Quiet, Say } from "../../_solo/Solo.jsx";
import { feel } from "../common/feel.js";
import { readStore, usePageVisible, useReducedMotion, writeStore } from "../common/hooks.js";
import { CUE_LEVELS, HEARTS, newRun, shadeTurn } from "./logic.js";
import "./shy-shade.css";

// Shy shade: a grid of one colour, and one patch in it that is a little different. Nothing else on the
// screen has a colour of its own near the patches, so the eye has only them to compare.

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

/** What a found patch turns out to have: a small shy face. */
const Face = () => (
  <svg className="ss-face" viewBox="0 0 60 60" aria-hidden="true">
    <path d="M17 30q4-5 8 0M35 30q4-5 8 0M26.500 36.500q3.500 3.600 7 0" fill="none" stroke="#4a1c30" strokeWidth="3" strokeLinecap="round" />
    <path d="M13 37.500h6M41 37.500h6" stroke="#d9304f" strokeOpacity=".55" strokeWidth="5" strokeLinecap="round" />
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

  // After a find, the next grid arrives on its own (not while the app is in the background).
  useEffect(() => {
    if (!found || !visible) return undefined;
    const timer = setTimeout(() => setRun((state) => shadeTurn(state, { type: "next" })), reduced ? 500 : 760);
    return () => clearTimeout(timer);
  }, [found, visible, reduced]);

  const tap = (index) => {
    const next = shadeTurn(run, { type: "tap", index });
    if (next === run) return;
    if (!taught) {
      writeStore(HOWTO, true);
      setTaught(true);
    }
    setRun(next);
    if (next.event === "found") {
      feel("good");
      if (level > best) {
        setBest(level);
        writeStore(BEST, level);
      }
      onFinish?.({ level });
    } else feel("oops");
  };
  const squint = () => {
    const next = shadeTurn(run, { type: "squint" });
    if (next !== run) {
      feel("tap");
      setRun(next);
    }
  };
  const again = () => {
    feel("tap");
    before.current = best;
    setRun(newRun());
  };

  const cells = round.size * round.size;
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
      <div className="solo-col ss" data-phase={phase}>
        <div className="ss-wall">
          <div key={`${level}-${round.swatch}`} className="ss-grid" style={{ "--n": round.size }} role="grid" aria-label={`${cells} patches, level ${level}`}>
            {Array.from({ length: cells }, (_, i) => {
              const shy = i === round.odd;
              const reveal = shy && (found || over);
              const missed = run.missed.includes(i);
              const dimmed = run.dimmed.includes(i);
              return (
                <button
                  key={i}
                  type="button"
                  role="gridcell"
                  className="ss-swatch"
                  style={{ "--shade": shy ? round.shy : round.swatch }}
                  data-missed={missed || undefined}
                  data-dimmed={dimmed || undefined}
                  data-found={reveal || undefined}
                  disabled={phase !== "play" || missed || dimmed}
                  aria-label={`patch ${i + 1}${missed ? ", not this one" : ""}${reveal ? ", the shy one" : ""}`}
                  onPointerDown={(event) => event.isPrimary && tap(i)}
                  onClick={(event) => event.detail === 0 && tap(i)}
                >
                  <i>{reveal && <Face />}</i>
                  {!taught && level === 1 && shy && <Hand x="66%" y="70%" />}
                </button>
              );
            })}
          </div>
        </div>
        <div className="solo-foot">
          <Little size={72} mood={found ? "happy" : "awake"} sit={!found} />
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
