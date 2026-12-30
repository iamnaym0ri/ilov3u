import { useEffect, useRef, useState } from "react";
import { EndCard, Go, Hearts, Little, Say, useBests } from "../../_solo/Solo.jsx";
import { feel } from "../../_solo/feel.js";
import { burst, hop, nope, squash, stillness } from "../../_solo/motion.js";
import { Roll } from "../../_solo/show.jsx";
import { LuckGame } from "../_kit/parts.jsx";
import { useLuck } from "../_kit/hooks.js";
import { play } from "../_kit/sound.js";
import { keepRound, keptRound } from "../_kit/keep.js";
import { CupTable } from "./Cups.jsx";
import { TeaThings, TeaWindow } from "./Place.jsx";
import { LIVES, followCharm, planSwaps, roundSettings, swapDuration } from "./logic.js";
import "./cups.css";

// Teacup shuffle: tea at the window, the two of them on the sill. The star is shown, its cup comes down over it, the cups go round
// each other on the tray; the lift is the moment.

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, stillness() ? Math.min(ms, 500) : ms));
const STEPS = ["watch which cup the little star hides under.", "follow that cup while they change places, then tap it.", "three hearts. every round is a little quicker, and from the sixth there are four cups."];
const CHEERS = ["there it is!", "sharp eyes", "you followed it perfectly", "found it!", "nothing gets past you"];
const MISSES = ["so close, it was this one", "sneaky little star", "almost! it was hiding here"];
const FIRST = "keep an eye on the star";

export default function CupsGame({ onFinish }) {
  const luck = useLuck();
  const table = useRef(null);
  const stage = useRef(null);
  const me = useRef(null);
  const them = useRef(null);
  const alive = useRef(true);

  const [kept] = useState(() => keptRound("cups", (was) => was.round >= 1 && was.lives >= 1 && was.lives <= LIVES && was.slotOf?.length === roundSettings(was.round).cups && was.charmCup < was.slotOf.length));
  const [round, setRound] = useState(kept?.round ?? 1);
  const [lives, setLives] = useState(kept?.lives ?? LIVES);
  const settings = roundSettings(round);
  const [slotOf, setSlotOf] = useState(() => kept?.slotOf ?? Array.from({ length: settings.cups }, (_, i) => i));
  const [charmCup, setCharmCup] = useState(kept?.charmCup ?? 1);
  const [phase, setPhase] = useState("ready"); // ready | hiding | shuffling | pick | lifted | over
  const [lifted, setLifted] = useState([]);
  const [line, setLine] = useState(FIRST);
  const [glad, setGlad] = useState(false);
  const [cleared, setCleared] = useState(kept?.cleared ?? 0);
  const [record, setRecord] = useState(false);
  const { mine } = useBests("cups");
  const best = Math.max(luck.data?.best?.cups ?? 0, mine ?? 0);
  // The best before this game, so its end can say whether it's a new one.
  const before = useRef(0);
  if (cleared === 0 || before.current === 0) before.current = Math.max(before.current, best);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // The table as it stands between shuffles, kept on the phone: closed in the middle of one, the same
  // round starts again from here. A wrong cup counts from the moment it's lifted.
  useEffect(() => {
    if (phase === "ready") keepRound("cups", { round, lives, cleared, slotOf, charmCup });
    if (phase === "over") keepRound("cups", null);
  }, [phase, round, lives, cleared, slotOf, charmCup]);

  const cups = slotOf.length;

  const start = async () => {
    if (phase !== "ready") return;
    setLine("");
    setGlad(false);
    setLifted([]);
    setPhase("hiding");
    feel("tap");
    await wait(330);
    if (!alive.current) return;
    // The cup is down over the star.
    play("clink");
    feel("set", 0, { quiet: true });
    squash(table.current?.cup(charmCup), { hard: 0.5 });
    await wait(300);
    if (!alive.current) return;
    setPhase("shuffling");
    const charmSlot = slotOf[charmCup];
    const plan = planSwaps(settings, charmSlot, Math.random);
    let current = [...slotOf];
    for (const [a, b] of plan) {
      if (!alive.current) return;
      feel("slide", 0, { quiet: true });
      play("tick");
      current = (await table.current?.swap(a, b, swapDuration(settings.swapMs, a, b), current)) ?? current;
      if (!alive.current) return;
      play("clink");
      await wait(40);
    }
    if (!alive.current) return;
    setSlotOf(current);
    if (followCharm(charmSlot, plan) !== current[charmCup]) console.warn("cups: lost track of the charm");
    setPhase("pick");
    setLine("where’s the little star?");
    feel("lift");
  };

  const pick = async (cup) => {
    if (phase !== "pick") return;
    const right = cup === charmCup;
    setPhase("lifted");
    if (!right && lives > 1) keepRound("cups", { round, lives: lives - 1, cleared, slotOf, charmCup });
    // One breath: it rattles under the finger, then it's up.
    feel("tap", 0, { quiet: true });
    play("clack");
    nope(table.current?.cup(cup), { far: 3 });
    await wait(210);
    if (!alive.current) return;
    setLifted([cup]);
    play("lift");
    if (right) {
      setLine(CHEERS[(round - 1) % CHEERS.length]);
      setCleared(round);
      setGlad(true);
      await wait(120);
      if (!alive.current) return;
      feel(round % 5 === 0 ? "win" : "right", Math.min(6, round - 1));
      const big = round % 5 === 0;
      const [a, b] = [table.current.cup(cup).closest("button").getBoundingClientRect(), stage.current.getBoundingClientRect()];
      burst(stage.current, a.left - b.left + a.width * 0.47, a.bottom - b.top - a.height * 0.2, { count: big ? 12 : 6, kinds: big ? ["star", "heart"] : ["spark"], far: big ? 104 : 62, size: big ? 20 : 14 });
      hop(me.current, { high: big ? 24 : 14 });
      hop(them.current, { high: big ? 24 : 14, delay: 90 });
      await wait(1000);
      if (!alive.current) return;
      const next = round + 1;
      const nextCups = roundSettings(next).cups;
      if (nextCups !== cups) {
        // A fourth cup joins: everyone moves over to make room.
        setSlotOf(Array.from({ length: nextCups }, (_, i) => i));
        setCharmCup(Math.floor(nextCups / 2));
        setLifted([]);
        play("roll");
      }
      setRound(next);
      setPhase("ready");
      setLine(nextCups !== cups ? "a fourth cup joins the table" : "again, a little faster");
    } else {
      feel("nope");
      await wait(520);
      if (!alive.current) return;
      // The star's own cup gives itself away.
      nope(table.current?.cup(charmCup), { far: 4 });
      await wait(230);
      if (!alive.current) return;
      setLifted([cup, charmCup]);
      play("lift");
      setLine(MISSES[(round + lives) % MISSES.length]);
      const left = lives - 1;
      setLives(left);
      await wait(1250);
      if (!alive.current) return;
      if (left <= 0) {
        setPhase("over");
        // A finished game: the server keeps the best round and gives round 5's and 10's stickers.
        if (cleared > 0) onFinish?.({ round: cleared });
        setRecord(cleared > before.current);
        if (cleared > before.current) feel("win");
        setLine("");
      } else {
        setPhase("ready");
        setLine("the same speed again");
      }
    }
  };

  const restart = () => {
    feel("gone");
    before.current = Math.max(before.current, cleared, best);
    setRound(1);
    setLives(LIVES);
    setCleared(0);
    setSlotOf([0, 1, 2]);
    setCharmCup(1);
    setLifted([]);
    setGlad(false);
    setPhase("ready");
    setLine(FIRST);
  };

  // Before a shuffle the star's cup is up, so it's plain where the star starts.
  const isLifted = (cup) => (phase === "ready" ? cup === charmCup : lifted.includes(cup));
  const mood = glad ? "happy" : "awake";

  return (
    <LuckGame
      game="cups"
      ground="butter"
      aria-label="teacup shuffle"
      steps={STEPS}
      best={Math.max(best, cleared)}
      say={(n) => `round ${n}`}
      status={
        <>
          <Hearts left={lives} of={LIVES} />
          <span className="cups-round">
            <small>round</small>
            <b>
              <Roll value={round} />
            </b>
          </span>
        </>
      }
    >
      <div ref={stage} className="solo-col cups">
        <div className="cups-sill" aria-hidden="true">
          <TeaWindow />
          <i ref={me}>
            <Little who="me" size={76} mood={mood} sit />
          </i>
          <i ref={them}>
            <Little who="them" size={76} mood={mood} sit flip />
          </i>
        </div>
        <div className="cups-table">
          <TeaThings />
          <div className="cups-tray">
            <CupTable ref={table} slotOf={slotOf} charm={charmCup} lifted={slotOf.map((_, cup) => cup).filter(isLifted)} onPick={phase === "pick" ? pick : undefined} />
          </div>
          <div className="cups-foot">
            <Say at={`${round} ${line}`}>{line}</Say>
            {phase === "ready" && <Go onClick={start}>shuffle</Go>}
          </div>
        </div>
      </div>
      <EndCard open={phase === "over"} game="cups" count={cleared} unit={cleared === 1 ? "round" : "rounds"} best={record} local={Math.max(best, cleared)} say={(n) => `round ${n}`} line={cleared ? undefined : "the star was extra sneaky today"} onAgain={restart} />
    </LuckGame>
  );
}
