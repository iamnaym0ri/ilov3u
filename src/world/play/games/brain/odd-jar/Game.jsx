import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Solo, { EndCard, Hand, Hearts, Little, Quiet, Say } from "../../_solo/Solo.jsx";
import { feel } from "../../_solo/feel.js";
import { burst, hop, nope, spring, stillness, swell, swing } from "../../_solo/motion.js";
import { useShow } from "../../_solo/show.jsx";
import { readStore, usePageVisible, writeStore } from "../common/hooks.js";
import Jar from "./Jar.jsx";
import { HEARTS, clue, inspect, newRun, nextShelf } from "./logic.js";
import "./odd-jar.css";

// Odd jar: a cupboard in the kitchen, full of jars that match in every detail but one jar, which differs in exactly one. An
// endless run with three hearts. The one you find pops its cork; then the doors shut and open on the next shelf. They fill up, the details get smaller, and from shelf ten the
// jars stand crooked (which means nothing). A run in progress survives leaving the game.

const GAME = "odd-jar";
const SAVE = "ilov3u:brain:odd-jar";
const BEST = "ilov3u:brain:odd-jar:best";
const HOWTO = "ilov3u:brain:odd-jar:howto";

/** Where to look (the clue), and what it was (once it's found). */
const LOOK = { label: "look at the pictures", liquid: "look at what’s inside", ribbon: "look at the necks", seal: "look at the wax seals", cork: "look at the corks", dots: "count the dots at the bottom", flip: "which way do the leaves point?" };
const WAS = { label: "another picture", liquid: "another colour inside", ribbon: "the ribbon", seal: "the wax seal", cork: "the line on the cork", dots: "the dots", flip: "the way the leaf points" };
/** Where on a jar it was (in its own 80 × 104): the stars come out of there. */
const WHERE = { label: [40, 60], liquid: [40, 84], ribbon: [56, 27], seal: [40, 37], cork: [40, 13], dots: [40, 88], flip: [40, 60] };
const ACROSS = { 4: 2, 6: 3, 9: 3, 12: 4 };

function restore() {
  const saved = readStore(SAVE, null);
  if (saved?.shelf?.base && saved.shelf.phase !== "over" && Number.isInteger(saved.level)) {
    return { ...saved, shelf: { ...saved.shelf, phase: saved.shelf.phase === "found" ? "found" : "look" } };
  }
  return newRun();
}

/** What stands on top of the cupboard, where there's room: a teapot, bowls, a plant that hangs down a little. */
const OnTop = () => (
  <svg className="oj-top" viewBox="0 0 340 62" aria-hidden="true" strokeLinejoin="round" strokeLinecap="round">
    <g stroke="#a65f33" strokeWidth="2.600">
      <path d="M66 30c-16-6-18 14-4 18" fill="none" strokeWidth="6" />
      <path d="M66 30c-16-6-18 14-4 18" fill="none" stroke="#f3b27a" strokeWidth="2.200" />
      <path d="M104 40c10-2 10-14 18-15l3 3c-8 6-6 20-22 24z" fill="#f3b27a" />
      <path d="M62 40c0-13 9-20 22-20s22 7 22 20c0 8-4 15-9 20H71c-5-5-9-12-9-20z" fill="#f3b27a" />
      <path d="M72 23c3-5 7-7 12-7s9 2 12 7z" fill="#e2955b" />
      <circle cx="84" cy="13" r="3.600" fill="#e2955b" />
      <path d="M68 40c0-7 4-12 10-14" fill="none" stroke="#fde0bf" strokeWidth="3.400" />
    </g>
    <g stroke="#4b6d96" strokeWidth="2.600">
      <path d="M148 46h52c-1 8-7 14-14 14h-24c-7 0-13-6-14-14z" fill="#a9c4e4" />
      <path d="M152 33h44c-1 8-6 13-12 13h-20c-6 0-11-5-12-13z" fill="#dbe8f6" />
      <path d="M158 38c1 3 3 5 6 6" fill="none" stroke="#fff" strokeWidth="2.600" />
    </g>
    <g stroke="#3d6b4a" strokeWidth="2.400">
      <path d="M252 38c-16-20-26-14-28-8 8 0 16 4 24 10zM256 36c-6-20 2-32 10-32 4 10 0 22-6 32zM262 38c8-18 22-20 28-12-8 2-16 8-22 14z" fill="#8cc49a" />
      <path d="M238 38h40l-5 22h-30z" fill="#ef9f9a" stroke="#9c4148" />
      <path d="M276 40c12 0 17 6 17 18" fill="none" />
      <path d="M284 44c5-5 10-3 11 0-4 4-8 4-11 0zM293 54c5-3 9 0 9 3-4 2-8 1-9-3z" fill="#8cc49a" strokeWidth="1.800" />
    </g>
  </svg>
);

export default function OddJar({ onFinish }) {
  const [run, setRun] = useState(restore);
  const [best, setBest] = useState(() => readStore(BEST, 0));
  const [taught, setTaught] = useState(() => readStore(HOWTO, false));
  const visible = usePageVisible();
  const [stage, friend, doors] = [useRef(null), useRef(null), useRef(null)];
  const jars = useRef([]);
  const [show, turn] = [useShow(), useShow()];
  const jar = (i) => jars.current[i]?.querySelector(".oj-jar");
  const before = useRef(best);
  const { level, hearts, shelf } = run;
  const across = ACROSS[shelf.count] ?? 3;
  const over = shelf.phase === "over";
  const found = shelf.phase === "found";
  // At the end the jar you were after is shown first; the card comes when you've seen it.
  const [showOver, setShowOver] = useState(over);
  useEffect(() => {
    if (!over) return setShowOver(false);
    const timer = setTimeout(() => setShowOver(true), 1500);
    return () => clearTimeout(timer);
  }, [over]);

  useEffect(() => writeStore(SAVE, run), [run]);

  /** Both doors, "open" or "shut". They hear no finger, so the jars behind them can be tapped at once. */
  const swingDoors = (to, delay = 0) => {
    if (stillness()) return;
    [...doors.current.children].forEach((door, k) => {
      const [shut, open] = ["rotateY(0deg)", `rotateY(${k ? 106 : -106}deg)`];
      if (to === "shut") door.animate([{ transform: open }, { transform: shut }], { duration: 230, easing: "cubic-bezier(0.5, 0, 0.8, 0.5)", fill: "forwards" });
      else door.animate([{ transform: shut, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" }, { transform: `rotateY(${k ? 112 : -112}deg)`, offset: 0.7, easing: "ease-in-out" }, { transform: open }], { duration: 480, delay, fill: "backwards" });
      if (to === "open") door.getAnimations().slice(0, -1).forEach((one) => one.cancel());
    });
  };
  /** The doors shut, what's inside changes, and they open again. */
  const change = (to) =>
    turn(async (rest) => {
      swingDoors("shut");
      feel("slide");
      await rest(stillness() ? 0 : 250);
      setRun(to);
    });
  useLayoutEffect(() => {
    swingDoors("open", 60);
    jars.current.slice(0, shelf.count).forEach((_, i) => swing(jar(i), { far: i % 2 ? 3.400 : -3.400, beat: 0.36, delay: 170 + (i % 4) * 34 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shelf.base, level]);

  // After a find, the next shelf arrives on its own (not while the app is in the background).
  useEffect(() => {
    if (!found || !visible) return undefined;
    const timer = setTimeout(() => change((r) => nextShelf(r)), 1150);
    return () => clearTimeout(timer);
  }, [found, visible]); // eslint-disable-line react-hooks/exhaustive-deps

  const tap = (index) => {
    const next = inspect(run, index);
    if (next === run) return;
    if (!taught) {
      writeStore(HOWTO, true);
      setTaught(true);
    }
    setRun(next);
    if (next.event === "found") {
      feel("lift");
      show(async (rest) => {
        // it comes forward, its neighbours lean out of the way, and its cork pops
        spring(jar(index), { sx: 1.08, sy: 0.88 }, { y: -10, scale: 1.2, rotate: -4 }, { kind: "lively", hold: true });
        clink(index, 5);
        await rest(170);
        feel("right");
        const box = jar(index).getBoundingClientRect();
        const all = stage.current.getBoundingClientRect();
        const [x, y] = WHERE[shelf.kind];
        const cork = jar(index).querySelector(".oj-cork");
        if (!stillness())
          cork.animate(
            [
              { transform: "none", easing: "cubic-bezier(0.1, 0.7, 0.4, 1)" },
              { transform: "translate(13px, -34px) rotate(150deg)", offset: 0.42, easing: "cubic-bezier(0.5, 0, 0.9, 0.6)" },
              { transform: "translate(27px, 6px) rotate(320deg)", opacity: 1, offset: 0.86 },
              { transform: "translate(29px, 14px) rotate(340deg)", opacity: 0 },
            ],
            { duration: 640, fill: "forwards" },
          );
        burst(stage.current, box.left - all.left + (x / 80) * box.width, box.top - all.top + (y / 104) * box.height, { count: 7, kinds: ["star", "heart"], far: 58 });
        hop(friend.current, { high: 16 });
      });
      if (level > best) {
        setBest(level);
        writeStore(BEST, level);
      }
      onFinish?.({ level });
      return;
    }
    // Not that one: it knocks against the jars beside it, and stands back in the shade.
    feel("nope");
    swing(jar(index), { far: index % across < across / 2 ? 9 : -9, beat: 0.3, beats: 3 });
    clink(index, 5.500);
    nope(friend.current, { far: 4 });
    if (next.shelf.phase === "over")
      show(async (rest) => {
        await rest(620);
        feel("step", 1);
        swell(jar(shelf.at), { much: 0.2 });
      });
  };
  /** The jars on the same board, knocked from `index`: the nearer, the harder. */
  const clink = (index, far) =>
    jars.current.slice(0, shelf.count).forEach((_, i) => {
      const off = i - index;
      if (off && Math.floor(i / across) === Math.floor(index / across)) swing(jar(i), { far: (Math.sign(off) * far) / Math.abs(off), beat: 0.32, beats: 2.500, delay: Math.abs(off) * 55 });
    });
  const askClue = () => {
    const next = clue(run);
    if (next === run) return;
    feel("lift");
    setRun(next);
  };
  const again = () => {
    before.current = best;
    setShowOver(false);
    change((r) => ({ ...newRun(), talk: r.talk + 1 }));
  };

  const rows = [];
  for (let at = 0; at < shelf.count; at += across) rows.push(Array.from({ length: Math.min(across, shelf.count - at) }, (_, i) => at + i));
  const cleared = level - 1;
  const words = found ? WAS[shelf.kind] : over ? `it was this one: ${WAS[shelf.kind]}` : run.event === "retry" ? "that one’s like the others" : shelf.hint ? LOOK[shelf.kind] : level === 1 ? "one jar is different" : level === 10 ? "crooked now. that means nothing" : "which one is different?";
  return (
    <Solo
      game={GAME}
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
      <div ref={stage} className="solo-col oj" data-phase={shelf.phase} style={{ "--across": across, "--rows": rows.length }}>
        <div className="oj-kitchen" aria-hidden="true" />
        <div className="oj-cupboard">
          <OnTop />
          <i className="oj-cornice" />
          <div className="oj-inside" key={level} role="group" aria-label={`shelf ${level}: ${shelf.count} jars`}>
            {rows.map((row) => (
              <div key={row[0]} className="oj-shelf">
                {row.map((i) => {
                  const odd = i === shelf.at;
                  return (
                    <button
                      key={i}
                      ref={(node) => void (jars.current[i] = node)}
                      type="button"
                      className="oj-spot"
                      style={{ "--i": i, "--lean": `${shelf.wobble[i] * 0.7}deg` }}
                      data-missed={shelf.missed.includes(i) || undefined}
                      data-found={(odd && found) || undefined}
                      data-shown={(odd && over) || undefined}
                      aria-disabled={shelf.phase !== "look" || shelf.missed.includes(i) || undefined}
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
          <div ref={doors} className="oj-doors" aria-hidden="true">
            <i />
            <i />
          </div>
        </div>
        <div className="solo-foot">
          <i ref={friend} className="oj-friend">
            <Little size={72} mood={found ? "happy" : "awake"} sit={!found} />
          </i>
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
