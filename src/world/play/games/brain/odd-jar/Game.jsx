import { useEffect, useRef, useState } from "react";
import Solo, { EndCard, Hand, Hearts, Little, Quiet, Say } from "../../_solo/Solo.jsx";
import { feel } from "../common/feel.js";
import { readStore, usePageVisible, useReducedMotion, writeStore } from "../common/hooks.js";
import Jar from "./Jar.jsx";
import { HEARTS, clue, inspect, newRun, nextShelf } from "./logic.js";
import "./odd-jar.css";

// Odd jar: shelves of jars that match in every detail but one jar, which differs in exactly one. An
// endless run with three hearts; the shelves fill up, the details get smaller, and from shelf ten the
// jars stand crooked (which means nothing). A run in progress survives leaving the game.

const GAME = "odd-jar";
const SAVE = "ilov3u:brain:odd-jar";
const BEST = "ilov3u:brain:odd-jar:best";
const HOWTO = "ilov3u:brain:odd-jar:howto";

/** Where to look (the clue), and what it was (once it's found). */
const LOOK = { label: "look at the pictures", liquid: "look at what’s inside", ribbon: "look at the necks", seal: "look at the wax seals", cork: "look at the corks", dots: "count the dots at the bottom", flip: "which way do the leaves point?" };
const WAS = { label: "another picture", liquid: "another colour inside", ribbon: "the ribbon", seal: "the wax seal", cork: "the line on the cork", dots: "the dots", flip: "the leaf points the other way" };
const ACROSS = { 4: 2, 6: 3, 9: 3, 12: 4 };

function restore() {
  const saved = readStore(SAVE, null);
  if (saved?.shelf?.base && saved.shelf.phase !== "over" && Number.isInteger(saved.level)) {
    return { ...saved, shelf: { ...saved.shelf, phase: saved.shelf.phase === "found" ? "found" : "look" } };
  }
  return newRun();
}

export default function OddJar({ onFinish }) {
  const [run, setRun] = useState(restore);
  const [best, setBest] = useState(() => readStore(BEST, 0));
  const [taught, setTaught] = useState(() => readStore(HOWTO, false));
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  const before = useRef(best);
  const { level, hearts, shelf } = run;
  const over = shelf.phase === "over";
  const found = shelf.phase === "found";
  // At the end the jar you were after is shown first; the card comes when you've seen it.
  const [showOver, setShowOver] = useState(over);
  useEffect(() => {
    if (!over) return setShowOver(false);
    const timer = setTimeout(() => setShowOver(true), 1000);
    return () => clearTimeout(timer);
  }, [over]);

  useEffect(() => writeStore(SAVE, run), [run]);

  // After a find, the next shelf arrives on its own (not while the app is in the background).
  useEffect(() => {
    if (!found || !visible) return undefined;
    const timer = setTimeout(() => setRun((r) => nextShelf(r)), reduced ? 800 : 1150);
    return () => clearTimeout(timer);
  }, [found, visible, reduced]);

  const tap = (index) => {
    const next = inspect(run, index);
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
  const askClue = () => {
    const next = clue(run);
    if (next === run) return;
    feel("tap");
    setRun(next);
  };
  const again = () => {
    feel("tap");
    before.current = best;
    setRun((r) => ({ ...newRun(), talk: r.talk + 1 }));
  };

  const across = ACROSS[shelf.count] ?? 3;
  const rows = [];
  for (let at = 0; at < shelf.count; at += across) rows.push(Array.from({ length: Math.min(across, shelf.count - at) }, (_, i) => at + i));
  const cleared = level - 1;
  const words = found ? WAS[shelf.kind] : over ? `it was this one: ${WAS[shelf.kind]}` : run.event === "retry" ? "that one’s like the others" : shelf.hint ? LOOK[shelf.kind] : level === 1 ? "one jar is different" : level === 10 ? "crooked now. that means nothing" : "which one is different?";
  return (
    <Solo
      game={GAME}
      ground="butter"
      status={
        <>
          shelf {level}
          <Hearts left={hearts} of={HEARTS} />
        </>
      }
      best={best}
      rules={
        <ul>
          <li>
            all the jars match but <b>one</b>. tap it.
          </li>
          <li>the difference gets smaller: the label, what’s inside, a ribbon, the wax seal, the cork, the dots.</li>
          <li>three hearts for a run. a clue tells you where to look, once a shelf.</li>
        </ul>
      }
    >
      <div className="solo-col oj" data-phase={shelf.phase} style={{ "--across": across, "--rows": rows.length }}>
        <div className="oj-cupboard" key={`${run.talk > 0 ? "" : "first"}${level}`} role="group" aria-label={`shelf ${level}: ${shelf.count} jars`}>
          {rows.map((row) => (
            <div key={row[0]} className="oj-shelf">
              {row.map((i) => {
                const odd = i === shelf.at;
                return (
                  <button
                    key={i}
                    type="button"
                    className="oj-spot"
                    style={{ "--i": i, "--lean": `${shelf.wobble[i] * 0.7}deg` }}
                    data-missed={shelf.missed.includes(i) || undefined}
                    data-found={(odd && found) || undefined}
                    data-shown={(odd && over) || undefined}
                    disabled={shelf.phase !== "look" || shelf.missed.includes(i)}
                    onPointerDown={(event) => event.isPrimary && tap(i)}
                    onClick={(event) => event.detail === 0 && tap(i)}
                    aria-label={`jar ${i + 1}`}
                  >
                    <span className="oj-glow" aria-hidden="true" />
                    <span className="oj-stand">
                      <Jar d={odd ? shelf.odd : shelf.base} />
                    </span>
                    {!taught && level === 1 && odd && <Hand x="70%" y="84%" />}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <div className="solo-foot">
          <Little size={72} mood={found ? "happy" : "awake"} sit={!found} />
          <Say at={`${run.talk}-${shelf.phase}`}>{words}</Say>
          <Quiet icon="hint" onClick={askClue} disabled={shelf.hint || shelf.phase !== "look"}>
            clue
          </Quiet>
        </div>
        <EndCard
          open={showOver}
          game={GAME}
          local={best}
          count={cleared}
          unit={cleared === 1 ? "shelf" : "shelves"}
          best={cleared > 1 && best > before.current}
          line={`it was ${WAS[shelf.kind]}`}
          onAgain={again}
        />
      </div>
    </Solo>
  );
}
