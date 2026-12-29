import { useEffect, useRef, useState } from "react";
import { ConfettiCanvas, LuckStage, StatusBar } from "../_kit/parts.jsx";
import { haptic, useLuck, useReducedMotion } from "../_kit/hooks.js";
import { play } from "../_kit/sound.js";
import { celebrate } from "../_kit/celebrate.js";
import { keepRound, keptRound } from "../_kit/keep.js";
import { CupTable } from "./Cups.jsx";
import { LIVES, followCharm, planSwaps, roundSettings, swapDuration } from "./logic.js";
import "./cups.css";

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const HELP = {
  game: "cups",
  steps: [
    ["star", "watch which cup the little star hides under"],
    ["swap", "follow that cup while they shuffle, then tap it"],
    ["heart", "three hearts; every round is a little quicker"],
  ],
};
const CHEERS = ["there it is!", "sharp eyes ♡", "you followed it perfectly", "yay, found it!", "nothing gets past you"];
const MISSES = ["so close! it was this one ♡", "sneaky little star. it was here", "almost! it was hiding here"];

function Hearts({ lives }) {
  return (
    <span className="luck-chip cups-hearts" aria-label={`${lives} of ${LIVES} hearts left`}>
      {Array.from({ length: LIVES }, (_, i) => (
        <svg key={i} viewBox="0 0 24 22" width="18" height="17" aria-hidden="true" data-full={i < lives}>
          <path d="M12 20C5 14 1.5 10.5 1.5 6.5 1.5 3.7 3.7 1.5 6.5 1.5c2.2 0 4 1.2 5.5 3 1.5-1.8 3.3-3 5.5-3 2.8 0 5 2.2 5 5 0 4-3.5 7.5-10.5 13.5z" />
        </svg>
      ))}
    </span>
  );
}

export default function CupsGame({ onFinish }) {
  const luck = useLuck();
  const reduced = useReducedMotion();
  const tableRef = useRef(null);
  const confettiRef = useRef(null);
  const alive = useRef(true);

  const [kept] = useState(() => keptRound("cups", (was) => was.round >= 1 && was.lives >= 1 && was.lives <= LIVES && was.slotOf?.length === roundSettings(was.round).cups && was.charmCup < was.slotOf.length));
  const [round, setRound] = useState(kept?.round ?? 1);
  const [lives, setLives] = useState(kept?.lives ?? LIVES);
  const settings = roundSettings(round);
  const [slotOf, setSlotOf] = useState(() => kept?.slotOf ?? Array.from({ length: settings.cups }, (_, i) => i));
  const [charmCup, setCharmCup] = useState(kept?.charmCup ?? 1);
  const [phase, setPhase] = useState("ready"); // ready | hiding | shuffling | pick | lifted | over
  const [lifted, setLifted] = useState([]);
  const [line, setLine] = useState("watch the little star, then follow its cup");
  const [cleared, setCleared] = useState(kept?.cleared ?? 0);
  const best = luck.data?.best?.cups ?? 0;
  const knownBest = useRef(0);
  knownBest.current = Math.max(knownBest.current, best);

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
    setLifted([]);
    setPhase("hiding");
    play("lift");
    await wait(reduced ? 150 : 420);
    setPhase("shuffling");
    const charmSlot = slotOf[charmCup];
    const plan = planSwaps(settings, charmSlot, Math.random);
    let current = [...slotOf];
    for (const [a, b] of plan) {
      if (!alive.current) return;
      play("tick");
      current = (await tableRef.current?.swap(a, b, swapDuration(settings.swapMs, a, b), current)) ?? current;
      await wait(40);
    }
    if (!alive.current) return;
    setSlotOf(current);
    if (followCharm(charmSlot, plan) !== current[charmCup]) console.warn("cups: lost track of the charm");
    setPhase("pick");
    setLine("where's the little star?");
    haptic("light");
  };

  const pick = async (cup) => {
    if (phase !== "pick") return;
    setPhase("lifted");
    setLifted([cup]);
    play("lift");
    if (cup === charmCup) {
      haptic("success");
      play("yay");
      setLine(CHEERS[(round - 1) % CHEERS.length]);
      setCleared(round);
      if (round % 5 === 0) celebrate(confettiRef.current, { y: 0.5, big: round % 10 === 0 });
      knownBest.current = Math.max(knownBest.current, round);
      await wait(1100);
      if (!alive.current) return;
      const next = round + 1;
      const nextCups = roundSettings(next).cups;
      if (nextCups !== cups) {
        // A fourth cup joins: everyone moves over to make room.
        setSlotOf(Array.from({ length: nextCups }, (_, i) => i));
        setCharmCup(Math.floor(nextCups / 2));
      }
      setRound(next);
      setPhase("ready");
      setLine(nextCups !== cups ? "a fourth cup joins the table" : `round ${next}: a little faster`);
    } else {
      haptic("warning");
      play("soft");
      if (lives > 1) keepRound("cups", { round, lives: lives - 1, cleared, slotOf, charmCup });
      await wait(450);
      if (!alive.current) return;
      setLifted([cup, charmCup]);
      setLine(MISSES[(round + lives) % MISSES.length]);
      const left = lives - 1;
      setLives(left);
      await wait(1300);
      if (!alive.current) return;
      if (left <= 0) {
        setPhase("over");
        // A finished game: the server keeps the best round and gives round 5's and 10's stickers.
        if (cleared > 0) onFinish?.({ round: cleared });
        setLine("");
      } else {
        setPhase("ready");
        setLine("same speed again, you've got this");
      }
    }
  };

  const restart = () => {
    setRound(1);
    setLives(LIVES);
    setCleared(0);
    setSlotOf([0, 1, 2]);
    setCharmCup(1);
    setLifted([]);
    setPhase("ready");
    setLine("watch the little star, then follow its cup");
  };

  // Before a shuffle the star's cup is up, so it's plain where the star starts.
  const isLifted = (cup) => phase === "ready" ? cup === charmCup : lifted.includes(cup);

  return (
    <LuckStage className="cups-game" aria-label="teacup shuffle">
      <StatusBar help={HELP}>
        <Hearts lives={lives} />
        <span className="luck-chip">round {round}</span>
        {best > 0 && <span className="luck-chip"><small>BEST</small> {best}</span>}
      </StatusBar>

      <div className="cups-table">
        <CupTable
          ref={tableRef}
          slotOf={slotOf}
          charm={charmCup}
          lifted={slotOf.map((_, cup) => cup).filter(isLifted)}
          onPick={phase === "pick" ? pick : undefined}
        />
      </div>

      <div className="cups-foot" role="status" aria-live="polite">
        {phase === "over" ? (
          <>
            <p className="luck-hand cups-line">
              {cleared ? `you followed the star through ${cleared} ${cleared === 1 ? "round" : "rounds"} ♡` : "the star was extra sneaky today ♡"}
              <small>{cleared >= best && cleared > 0 ? "your best yet!" : `your best: ${Math.max(best, cleared)}`}</small>
            </p>
            <button type="button" className="luck-btn" onClick={restart}>play again</button>
          </>
        ) : (
          <>
            <p className="luck-hand cups-line">{line || " "}</p>
            {phase === "ready" && <button type="button" className="luck-btn" onClick={start}>{round === 1 && lives === LIVES ? "start shuffling" : "shuffle!"}</button>}
          </>
        )}
      </div>
      <ConfettiCanvas ref={confettiRef} />
    </LuckStage>
  );
}
