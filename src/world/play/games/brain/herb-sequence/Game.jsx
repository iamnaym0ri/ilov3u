import { useEffect, useRef, useState } from "react";
import Solo, { EndCard, Hand, Hearts, Little, Quiet, Say } from "../../_solo/Solo.jsx";
import { THING_NAMES, Thing } from "../../_solo/things.jsx";
import { feel } from "../common/feel.js";
import { readStore, usePageVisible, useReducedMotion, writeStore } from "../common/hooks.js";
import "./herb-sequence.css";

// Herb sequence: a few herbs hang on a line to dry. Learn them for as long as you like, then hang them
// up again in the same order: the first one you pick lets the others fall. Each line you get right is
// one herb longer (three to start; six kinds from six on). Three hearts for a run, one more look a line.

const GAME = "herb-sequence";
const SAVE = "ilov3u:brain:herb-sequence";
const BEST = "ilov3u:brain:herb-sequence:best"; // the longest line, in herbs
const HOWTO = "ilov3u:brain:herb-sequence:howto";
const HEARTS = 3;
const FALL_MS = 460;
const FOUR = ["leaf", "flower", "mushroom", "bottle"];
const SIX = [...FOUR, "scroll", "cup"];

function newNote(level, random = Math.random) {
  const length = 2 + level;
  const kinds = length >= 6 ? SIX : FOUR;
  const pattern = [];
  for (let i = 0; i < length; i++) {
    // No herb twice in a row on the short lines; the long ones may repeat (that's the trick).
    const choices = length >= 5 ? kinds : kinds.filter((k) => k !== pattern.at(-1));
    pattern.push(choices[Math.floor(random() * choices.length)]);
  }
  return { level, pattern, kinds, entered: [], phase: "study", peeked: false, wrongAt: null };
}
const newRun = () => ({ level: 1, hearts: HEARTS, note: newNote(1), event: "study", talk: 0 });

function restore() {
  const saved = readStore(SAVE, null);
  if (saved?.note?.pattern?.length && saved.note.phase !== "over" && Number.isInteger(saved.level)) {
    // Coming back in the middle shows the herbs again: it's only fair after time away.
    const phase = saved.note.phase === "copied" ? "copied" : "study";
    return { ...saved, note: { ...saved.note, phase, entered: phase === "study" ? [] : saved.note.entered, wrongAt: null }, event: "study" };
  }
  return newRun();
}

/** How the herbs share the lines: never more than five on one, the longer lines first. */
function lines(length) {
  const across = length <= 4 ? length : length <= 6 ? 3 : length <= 12 ? 4 : 5;
  const rows = [];
  for (let at = 0; at < length; at += across) rows.push([at, Math.min(across, length - at)]);
  return { across, rows };
}

export default function HerbSequence({ onFinish }) {
  const [run, setRun] = useState(restore);
  const [best, setBest] = useState(() => readStore(BEST, 0));
  const [falling, setFalling] = useState(false);
  const [taught, setTaught] = useState(() => readStore(HOWTO, false));
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  const before = useRef(best); // the best this run set out to beat
  const { level, hearts, note } = run;
  const { pattern, entered, phase } = note;
  const over = phase === "over";
  const cleared = level - 1;

  useEffect(() => writeStore(SAVE, run), [run]);

  // A line hung right makes way for the next one on its own (not while the app is in the background).
  useEffect(() => {
    if (phase !== "copied" || !visible) return undefined;
    const timer = setTimeout(() => setRun((r) => ({ ...r, level: r.level + 1, note: newNote(r.level + 1), event: "study", talk: r.talk + 1 })), reduced ? 900 : 1250);
    return () => clearTimeout(timer);
  }, [phase, visible, reduced]);
  useEffect(() => {
    if (!falling) return undefined;
    const timer = setTimeout(() => setFalling(false), FALL_MS);
    return () => clearTimeout(timer);
  }, [falling]);

  const set = (change, event) => setRun((r) => ({ ...r, ...change(r), event, talk: r.talk + 1 }));

  const again = () => {
    before.current = best;
    setRun((r) => ({ ...newRun(), talk: r.talk + 1 }));
  };
  const look = () => {
    if (note.peeked || phase !== "recall") return;
    feel("tap");
    set((r) => ({ note: { ...r.note, phase: "study", entered: [], peeked: true } }), "peek");
  };
  const undo = () => {
    if (phase !== "recall" || !entered.length) return;
    feel("tap");
    set((r) => ({ note: { ...r.note, entered: r.note.entered.slice(0, -1) } }), "undo");
  };

  const choose = (kind) => {
    if (phase === "copied" || over) return;
    // The first pick lets the line go (also after a slip, when the herbs hang there to learn again).
    const starting = phase !== "recall";
    if (starting) setFalling(true);
    if (!taught) {
      writeStore(HOWTO, true);
      setTaught(true);
    }
    const held = starting ? [] : entered;
    const at = held.length;
    const next = [...held, kind];
    if (pattern[at] !== kind) {
      const left = hearts - 1;
      feel("oops");
      setFalling(false);
      set((r) => ({ hearts: left, note: { ...r.note, entered: next, phase: left <= 0 ? "over" : "wrong", wrongAt: at } }), left <= 0 ? "over" : "wrong");
      return;
    }
    if (next.length === pattern.length) {
      feel("win");
      if (next.length > best) {
        setBest(next.length);
        writeStore(BEST, next.length);
      }
      onFinish?.({ level });
      set((r) => ({ note: { ...r.note, entered: next, phase: "copied", wrongAt: null } }), "copied");
      return;
    }
    feel("place");
    set((r) => ({ note: { ...r.note, entered: next, phase: "recall", wrongAt: null } }), "pick");
  };

  const hanging = phase !== "recall" && phase !== "copied";
  const { across, rows } = lines(pattern.length);
  const words = {
    study: note.peeked ? "one more look" : level === 1 ? "learn them, then hang them up in the same order" : "one more this time",
    recall: `${pattern.length - entered.length} to go`,
    wrong: "that one goes elsewhere. have another look",
    copied: ["just so", "every one in its place", "lovely"][level % 3],
    over: "",
  };
  return (
    <Solo
      game={GAME}
      ground="mint"
      status={
        <>
          line {level}
          <Hearts left={hearts} of={HEARTS} />
        </>
      }
      best={Math.max(0, best - 2)}
      rules={
        <ul>
          <li>
            learn the herbs on the line, then tap them <b>in the same order</b>. the first tap lets them fall.
          </li>
          <li>every line you get right is one herb longer.</li>
          <li>a slip costs a heart. you can look once more on every line.</li>
        </ul>
      }
    >
      <div className="solo-col hs" data-phase={phase}>
        <span className="solo-light" aria-hidden="true" />
        <ol className="hs-lines" style={{ "--across": across, "--rows": rows.length }}>
          {rows.map(([from, count]) => (
            <li key={from} className="hs-line">
              <svg className="hs-line__string" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
                <path d="M-2 .6C24 9.400 76 9.400 102 .6" vectorEffect="non-scaling-stroke" />
              </svg>
              <ol style={{ "--count": count }}>
                {pattern.slice(from, from + count).map((kind, n) => {
                  const i = from + n;
                  const x = (n + 0.5) / count;
                  const mine = hanging && i !== note.wrongAt ? null : entered[i];
                  return (
                    <li key={`${level}-${i}`} className="hs-peg" style={{ "--n": i, "--sag": (4 * x * (1 - x)).toFixed(3) }} data-next={phase === "recall" && i === entered.length ? "" : undefined} aria-label={`${i + 1}: ${hanging ? THING_NAMES[kind] : mine ? THING_NAMES[mine] : "empty"}`}>
                      {(hanging || falling) && (
                        <span className="hs-herb" data-fall={!hanging || undefined} data-slip={note.wrongAt === i || undefined}>
                          <Thing kind={kind} />
                        </span>
                      )}
                      {!hanging && mine && (
                        <span key="mine" className="hs-herb hs-herb--mine">
                          <Thing kind={mine} />
                        </span>
                      )}
                      {hanging && note.wrongAt === i && mine && (
                        <span className="hs-slip" aria-label={`you picked: ${THING_NAMES[mine]}`}>
                          <Thing kind={mine} />
                        </span>
                      )}
                      <i className="hs-peg__clip" aria-hidden="true" />
                    </li>
                  );
                })}
              </ol>
            </li>
          ))}
        </ol>
        <div className="hs-say">
          <Say at={`${level}-${phase}-${note.peeked}`} tone={phase === "recall" ? "soft" : undefined}>
            {words[phase]}
          </Say>
          <span className="hs-friend" aria-hidden="true">
            <Little size={72} mood={phase === "copied" ? "happy" : "awake"} sit={phase !== "copied"} flip />
          </span>
        </div>
        <div className="solo-table hs-table">
          <div className="hs-keys" data-six={note.kinds.length === 6 || undefined} role="group" aria-label="pick the next herb">
            {note.kinds.map((kind) => (
              <button key={kind} type="button" className="solo-key" disabled={phase === "copied" || over} onClick={() => choose(kind)} aria-label={THING_NAMES[kind]}>
                <Thing kind={kind} />
                {!taught && phase === "study" && kind === pattern[0] && <Hand x="58%" y="52%" />}
              </button>
            ))}
          </div>
          <div className="solo-row hs-tools">
            <Quiet icon="undo" onClick={undo} disabled={phase !== "recall" || !entered.length}>
              undo
            </Quiet>
            <Quiet icon="hint" onClick={look} disabled={phase !== "recall" || note.peeked}>
              look again
            </Quiet>
          </div>
        </div>
        <EndCard
          open={over}
          game={GAME}
          local={Math.max(0, best - 2)}
          count={cleared}
          unit={cleared === 1 ? "line" : "lines"}
          best={cleared > 1 && best > before.current}
          line={cleared ? "the slip is marked on the line" : "a tricky first one"}
          again="hang a new line"
          onAgain={again}
        />
      </div>
    </Solo>
  );
}
