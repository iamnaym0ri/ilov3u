import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Solo, { EndCard, Hand, Hearts, Little, Quiet, Say } from "../../_solo/Solo.jsx";
import { Painted } from "../../_solo/paint.jsx";
import { Bunch } from "../../pastime/herb-match/herbs.jsx";
import { WickerBack, WickerFront } from "../../pastime/herb-match/wicker.jsx";
import { feel } from "../../_solo/feel.js";
import { burst, clear, fly, hop, nope, spring, squash, stillness, stop, swing } from "../../_solo/motion.js";
import { useShow } from "../../_solo/show.jsx";
import { send } from "../common/air.js";
import { readStore, usePageVisible, writeStore } from "../common/hooks.js";
import "./herb-sequence.css";

// Herb sequence: a few herbs hang on a line in the greenhouse to dry. Learn them for as long as you like, then hang them up again
// in the same order: with the first one you pick, the others drop into their baskets. Each line you get right is one herb longer
// (three to start; six kinds from six on), and comes along on its pulleys. Three hearts for a run, one more look a line.

const GAME = "herb-sequence";
const SAVE = "ilov3u:brain:herb-sequence";
const BEST = "ilov3u:brain:herb-sequence:best"; // the longest line, in herbs
const HOWTO = "ilov3u:brain:herb-sequence:howto";
const HEARTS = 3;
const FOUR = ["leaf", "flower", "mushroom", "bottle"];
const SIX = [...FOUR, "scroll", "cup"];
// (The names a line is saved with are older than the herbs that hang there now.)
const HERBS = { leaf: "mint", flower: "chamomile", mushroom: "lavender", bottle: "rose", scroll: "borage", cup: "marigold" };
const NAMES = { ...HERBS, bottle: "rosebuds" };
const FILL = { width: "100%", height: "100%" };
/** A bunch of one herb: upright in its basket, head down (`down`) on the line. */
const Tied = ({ kind, down = false }) => <Painted id={`hs:${kind}:${down}`} box={[0, 0, 64, 64]} width={down ? 124 : 68} style={FILL}><Bunch kind={HERBS[kind]} down={down} /></Painted>;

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

/** Behind it all: the panes of a greenhouse, green things outside, and the boards below the glass. */
const Greenhouse = () => (
  <div className="hs-house" aria-hidden="true">
    <svg viewBox="0 0 414 560" preserveAspectRatio="xMidYMax slice">
      <path className="hs-far" d="M-40 560V392c22-26 52-22 66-2 10-34 58-40 76-6 16-24 48-22 60 2 14-40 66-42 84-4 14-26 50-24 62 2 16-30 56-30 72 0 12-16 40-20 74 6v170Z" />
      <path className="hs-near" d="M-40 560V470c18-20 40-18 52-2 8-26 44-30 58-4 18-18 40-10 48 8 16-26 50-26 64-2 12-18 40-18 52 0 14-28 54-30 68-2 14-18 42-16 52 4 16-26 56-26 100 2v86Z" />
      <path className="hs-shine" d="M22 560 150-20h34L56 560ZM250 560 378-20h16L266 560Z" />
    </svg>
    <i className="hs-bars" />
    <i className="hs-boards" />
  </div>
);

const Wheel = ({ side }) => (
  <svg className="hs-wheel" data-side={side} viewBox="0 0 34 34" aria-hidden="true">
    <circle cx="17" cy="17" r="13.500" fill="#e9b14a" stroke="#7d4c17" strokeWidth="2.400" />
    <circle cx="17" cy="17" r="8.500" fill="#f8d78a" stroke="#7d4c17" strokeWidth="1.800" />
    <path d="M17 9v16M9 17h16" stroke="#7d4c17" strokeWidth="2.200" strokeLinecap="round" />
  </svg>
);

const WOVEN = { l: 4, r: 88, t: 11, b: 46, taper: 0.17, sag: 6, rows: 6, cols: 11, deep: 6.500, rim: 4.200 };
/** A basket, in two halves: what's in it stands between them. */
const Basket = ({ back }) => (
  <Painted id={back ? "hs:back" : "hs:front"} box={[0, 0, 92, 50]} width={88} className={back ? "hs-basket__back" : "hs-basket__front"} style={{ width: null, height: null }}>
    {back ? <WickerBack {...WOVEN} /> : <WickerFront {...WOVEN} />}
  </Painted>
);

export default function HerbSequence({ onFinish }) {
  const [run, setRun] = useState(restore);
  const [best, setBest] = useState(() => readStore(BEST, 0));
  const [taught, setTaught] = useState(() => readStore(HOWTO, false));
  const visible = usePageVisible();
  const [stage, friend, garden] = [useRef(null), useRef(null), useRef(null)];
  const baskets = useRef({});
  const [show, turn] = [useShow(), useShow()];
  const kept = useRef(0); // how many hung there right before the last look
  const fromStudy = useRef(false); // the slip was with the very first one, while they all still hung there
  const peg = (i) => stage.current?.querySelectorAll(".hs-peg")[i];
  const herb = (i) => peg(i)?.querySelector(".hs-herb");
  const basket = (kind) => baskets.current[kind]?.querySelector(".hs-basket__in");
  const before = useRef(best); // the best this run set out to beat
  const { level, hearts, note } = run;
  const { pattern, entered, phase } = note;
  const { across, rows } = lines(pattern.length);
  const over = phase === "over";
  const cleared = level - 1;

  useEffect(() => writeStore(SAVE, run), [run]);

  // A line hung right makes way for the next one on its own (not while the app is in the background).
  useEffect(() => {
    if (phase !== "copied" || !visible) return undefined;
    const timer = setTimeout(() => pull((r) => ({ ...r, level: r.level + 1, note: newNote(r.level + 1), event: "study", talk: r.talk + 1 })), 1250 + Math.min(pattern.length, 10) * 42);
    return () => clearTimeout(timer);
  }, [phase, visible]); // eslint-disable-line react-hooks/exhaustive-deps
  // At the end the slip is seen on the line first; the card comes after it.
  const [showOver, setShowOver] = useState(over);
  useEffect(() => {
    if (!over) return setShowOver(false);
    const timer = setTimeout(() => setShowOver(true), 1700);
    return () => clearTimeout(timer);
  }, [over]);

  /** The lines are pulled along on their wheels: the old one out to the left, the next one in from the right. */
  const wheels = () => !stillness() && stage.current.querySelectorAll(".hs-wheel").forEach((wheel) => wheel.animate([{ transform: "rotate(0)" }, { transform: "rotate(-400deg)" }], { duration: 700, easing: "cubic-bezier(0.4, 0, 0.3, 1)" }));
  const pull = (to) =>
    turn(async () => {
      feel("slide");
      wheels();
      await clear(garden.current.querySelectorAll(".hs-line__in > ol"), { to: { x: -garden.current.clientWidth * 1.05, opacity: 1 }, step: 30, ms: 230 });
      setRun(to);
    });
  /** Off the line and into its basket, which gives a little. */
  const letFall = (i, delay = 0) => {
    const from = herb(i)?.firstElementChild;
    const kind = entered[i] && phase === "recall" ? entered[i] : pattern[i];
    const to = basket(kind);
    if (from && to) send(stage.current, from, from.getBoundingClientRect(), to.getBoundingClientRect(), { arc: 18, ms: 330, delay, spin: i % 2 ? 180 : -180, lands: 0.01, hit: () => squash(baskets.current[kind]) });
  };
  /** Out of its basket and up to peg `i`. */
  const goUp = (i, kind, delay = 0) => {
    const [node, from] = [herb(i), basket(kind)];
    if (!node || !from) return;
    // (it stood in the basket and hangs head down: it turns over on the way)
    if (!stillness()) node.firstElementChild?.animate([{ transform: `rotate(${i % 2 ? 180 : -180}deg)` }, { transform: "none" }], { duration: 250, delay, fill: "backwards", easing: "ease-in-out" });
    fly(node, from.getBoundingClientRect(), node.getBoundingClientRect(), {
      arc: 26,
      ms: 250,
      delay,
      scale: [from.getBoundingClientRect().width / node.offsetWidth, 1],
      hit: () => {
        squash(peg(i)?.querySelector(".hs-peg__clip"));
        spring(peg(i)?.closest(".hs-line__in"), { y: 5 }, {}, { kind: "lively" });
      },
    }).then((done) => done && swing(node, { far: i % 2 ? 9 : -9, beat: 0.62, beats: 2.500 }));
  };
  // What has just happened, shown on the line (the game is already further).
  useLayoutEffect(() => {
    const last = entered.length - 1;
    if (run.event === "study") {
      if (phase !== "study") return;
      const wide = garden.current.clientWidth;
      wheels();
      garden.current.querySelectorAll(".hs-line__in > ol").forEach((line, k) => spring(line, { x: wide * 1.05 }, {}, { kind: "soft", delay: k * 40 }));
      pattern.forEach((_, i) => swing(herb(i), { far: 15, beat: 0.66, beats: 2.500, delay: 40 + (i % across) * 26 }));
    } else if (run.event === "pick" || run.event === "copied") {
      if (last > 0) {
        goUp(last, entered[last]);
        spring(basket(entered[last]), { y: 16, scale: 0.6 }, {}, { delay: 150 });
      } else swing(herb(0), { far: 10, beat: 0.6 });
      if (run.event === "copied")
        show(async (rest) => {
          await rest(420);
          for (let i = 0; i < pattern.length; i++) {
            hop(herb(i), { high: 10, lean: i % 2 ? 6 : -6 });
            feel("step", i);
            await rest(Math.min(84, 700 / pattern.length));
          }
          feel("win");
          hop(friend.current, { high: 18 });
          const [f, all] = [friend.current, stage.current].map((node) => node.getBoundingClientRect());
          burst(stage.current, f.left - all.left + f.width / 2, f.top - all.top + 10, { count: 8, kinds: ["petal", "heart"], far: 60 });
        });
    } else if (run.event === "peek") pattern.forEach((kind, i) => i >= kept.current && goUp(i, kind, (i - kept.current) * 45));
    else if (run.event === "wrong" || run.event === "over") {
      // it goes up all the same, the peg won't have it, and it drops back; then the line is as it was, to learn it again
      const [from, at] = [basket(entered[last]), herb(last)?.getBoundingClientRect()];
      if (!from || !at || stillness()) return;
      send(stage.current, from.firstElementChild, from.getBoundingClientRect(), at, { arc: 26, ms: 250 }, async (node) => {
        await nope(node.firstChild, { far: 9 });
        const up = node.getBoundingClientRect();
        stop(node);
        await fly(node, up, basket(entered[last]).getBoundingClientRect(), { arc: 12, ms: 260, scale: [at.width / from.offsetWidth, 1], hold: true });
        node.remove();
      });
      if (!fromStudy.current) pattern.forEach((kind, i) => i >= last && goUp(i, kind, 620 + (i - last) * 45));
      spring(peg(last)?.querySelector(".hs-slip"), { scale: 0, opacity: 0 }, {}, { kind: "lively", delay: 900 });
      setTimeout(() => friend.current && nope(friend.current, { far: 4 }), 260);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run.talk]);

  const set = (change, event) => setRun((r) => ({ ...r, ...change(r), event, talk: r.talk + 1 }));

  const again = () => {
    before.current = best;
    setShowOver(false);
    pull((r) => ({ ...newRun(), talk: r.talk + 1 }));
  };
  const look = () => {
    if (note.peeked || phase !== "recall") return;
    feel("lift");
    kept.current = entered.length;
    set((r) => ({ note: { ...r.note, phase: "study", entered: [], peeked: true } }), "peek");
  };
  const undo = () => {
    if (phase !== "recall" || !entered.length) return;
    feel("slide");
    letFall(entered.length - 1);
    set((r) => ({ note: { ...r.note, entered: r.note.entered.slice(0, -1) } }), "undo");
  };

  const choose = (kind) => {
    if (phase === "copied" || over) return;
    // With the first pick the others leave the line (also after a slip, when the herbs hang there to learn again).
    const starting = phase !== "recall";
    fromStudy.current = starting;
    if (!taught) {
      writeStore(HOWTO, true);
      setTaught(true);
    }
    const held = starting ? [] : entered;
    const at = held.length;
    const next = [...held, kind];
    if (pattern[at] !== kind) {
      const left = hearts - 1;
      feel("nope");
      set((r) => ({ hearts: left, note: { ...r.note, entered: next, phase: left <= 0 ? "over" : "wrong", wrongAt: at } }), left <= 0 ? "over" : "wrong");
      return;
    }
    feel(starting ? "gone" : "set");
    feel("step", at);
    if (starting) for (let i = 1; i < pattern.length; i++) letFall(i, 30 + Math.min(i, 8) * 28);
    if (next.length === pattern.length) {
      if (next.length > best) {
        setBest(next.length);
        writeStore(BEST, next.length);
      }
      onFinish?.({ level });
      set((r) => ({ note: { ...r.note, entered: next, phase: "copied", wrongAt: null } }), "copied");
      return;
    }
    set((r) => ({ note: { ...r.note, entered: next, phase: "recall", wrongAt: null } }), "pick");
  };

  const hanging = phase !== "recall" && phase !== "copied";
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
      <div ref={stage} className="solo-col hs" data-phase={phase}>
        <Greenhouse />
        <ol ref={garden} className="hs-lines" style={{ "--across": across, "--rows": rows.length }}>
          {rows.map(([from, count]) => (
            <li key={from} className="hs-line">
              <Wheel side="left" />
              <Wheel side="right" />
              <div className="hs-line__in">
                <svg className="hs-line__string" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M-2 .6C24 9.400 76 9.400 102 .6" vectorEffect="non-scaling-stroke" />
                </svg>
                <ol style={{ "--count": count }}>
                  {pattern.slice(from, from + count).map((kind, n) => {
                    const i = from + n;
                    const x = (n + 0.5) / count;
                    const mine = entered[i];
                    const here = hanging ? kind : mine;
                    const slipped = hanging && note.wrongAt === i && mine;
                    return (
                      <li key={`${level}-${i}`} className="hs-peg" style={{ "--n": i, "--sag": (4 * x * (1 - x)).toFixed(3) }} data-next={phase === "recall" && i === entered.length ? "" : undefined} aria-label={`${i + 1}: ${here ? NAMES[here] : "empty"}`} onPointerDown={() => here && swing(herb(i), { far: 9, beat: 0.6 })}>
                        {slipped && <i className="hs-ring" aria-hidden="true" />}
                        {here && (
                          <span className="hs-herb">
                            <Tied kind={here} down />
                          </span>
                        )}
                        {slipped && (
                          <span className="hs-slip" aria-label={`you picked: ${NAMES[mine]}`}>
                            <Tied kind={mine} />
                          </span>
                        )}
                        <i className="hs-peg__clip" aria-hidden="true" />
                      </li>
                    );
                  })}
                </ol>
              </div>
            </li>
          ))}
        </ol>
        <div className="hs-say">
          <Say at={`${level}-${phase}-${note.peeked}`} tone={phase === "recall" ? "soft" : undefined}>
            {words[phase]}
          </Say>
          <span ref={friend} className="hs-friend" aria-hidden="true">
            <Little size={72} mood={phase === "copied" ? "happy" : "awake"} sit={phase !== "copied"} flip />
          </span>
        </div>
        <div className="solo-table hs-table">
          <div className="hs-keys" data-six={note.kinds.length === 6 || undefined} role="group" aria-label="pick the next herb">
            {note.kinds.map((kind) => (
              <button key={kind} ref={(node) => void (baskets.current[kind] = node)} type="button" className="hs-basket" aria-disabled={phase === "copied" || over || undefined} onPointerDown={(event) => event.isPrimary && choose(kind)} onClick={(event) => event.detail === 0 && choose(kind)} aria-label={NAMES[kind]}>
                <Basket back />
                <span className="hs-basket__in">
                  <Tied kind={kind} />
                </span>
                <Basket />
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
          open={showOver}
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
