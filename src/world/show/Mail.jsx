// The show "mail": a letter on a desk. Choose its paper and its seal (the app's own, mail/papers, mail/stationery.jsx), seal it, and it goes
// into its envelope and over to them; their hands hold it, the wax breaks, and there are your words. Nothing of it is kept or sent.
import { memo, useEffect, useRef, useState } from "react";
import { haptic } from "../../lib/native.js";
import { still } from "../../shared/edit/motion.js";
import { PAPERS, SEALS } from "../../../shared/letters.js";
import { Back, FlapIn, FlapOut, Pocket, WaxHalf } from "../mail/Envelope.jsx";
import { LetterGround, SHEET, padOf } from "../mail/papers/letterPapers.jsx";
import { WaxMark, useArtId } from "../mail/stationery.jsx";
import { Star } from "./phones.jsx";
import { Finger, useAwake, useScript, useTried } from "./stage.jsx";
import "./mail.css";

const SIX = ["cream", "grid", "petals", "airmail", "starry", "sea"], FIVE = ["heart", "initial", "flower", "birds", "star"];
const TALL = 520; // of 382 wide
const labelOf = (list, key) => list.find((one) => one.key === key).label;
const freeOf = (list, key) => Boolean(list.find((one) => one.key === key).free);
const LETTER = ["i", "still", "keep", "the", "train", "ticket", "from", "the", "day", "we", "met."];

const Paper = memo(function Paper({ paper, h = TALL, pair }) {
  const id = useArtId();
  return <svg viewBox={`0 0 ${SHEET} ${h}`} aria-hidden="true" focusable="false"><LetterGround paper={paper} h={h} id={id} pair={pair} /></svg>;
});
const Wax = memo(function Wax({ seal, initial, pair, half }) {
  const id = useArtId();
  return <svg className={half ? `in-m__wax in-m__wax--${half}` : undefined} viewBox="-30 -30 60 60" aria-hidden="true" focusable="false"><WaxHalf half={half} id={id}><WaxMark seal={seal} initial={initial} pair={pair} /></WaxHalf></svg>;
});
const Layer = ({ name, children }) => <svg className={`in-m__layer in-m__layer--${name}`} viewBox="0 0 200 150" aria-hidden="true" focusable="false">{children}</svg>;
const Front = memo(function Front({ paper }) {
  const id = useArtId();
  return <Layer name="pocket"><Pocket stock={paper} id={id} /></Layer>;
});

/** Their two hands: what's behind the envelope, and the thumbs before it. */
const Hands = ({ front }) => (
  <svg className={`in-m__hands in-m__hands--${front ? "front" : "back"}`} viewBox="0 0 343 260" aria-hidden="true" focusable="false">
    {[0, 1].map((side) => (
      <g key={side} transform={side ? "translate(343 0) scale(-1 1)" : undefined} strokeLinejoin="round" strokeLinecap="round">
        {front ? (
          <>
            <path className="in-m__skin" d="M33 163C40 143 52 126 68 119 79 114 92 115 95 124 97 133 89 138 80 141 70 145 67 158 64 172Z" />
            <path className="in-m__nail" d="M83 121c5-1 8 1 8.500 4s-3 5.500-7.500 6.500c-3-3-3.500-7.500-1-10.500Z" />
          </>
        ) : (
          <>
            <path className="in-m__sleeve" d="M-30 270V196C-14 168 6 152 24 148L74 186C72 214 62 246 46 270Z" />
            <path className="in-m__cuff" d="M14 150C18 144 26 142 31 145L77 178C81 182 81 190 77 194 55 184 33 168 14 150Z" />
            <path className="in-m__skin" d="M26 148C28 122 44 100 66 92L108 96V150C100 168 88 178 74 182Z" />
          </>
        )}
      </g>
    ))}
  </svg>
);

const AFTER = [["close", 1020], ["wax", 380], ["fly", 760], ["theirs", 560]];

export default function Mail({ me, them, plus, live, onTried }) {
  const awake = useAwake();
  const tried = useTried(onTried);
  const [paper, setPaper] = useState("cream");
  const [seal, setSeal] = useState("heart");
  const [taken, setTaken] = useState(false); // (the first sheet lies there already)
  const [step, setStep] = useState(() => (still() && !live ? "open" : "write"));
  const [finger, setFinger] = useState({ x: 290, y: 420, down: false });
  const timers = useRef(new Set());
  const later = (ms, fn) => {
    const id = setTimeout(() => (timers.current.delete(id), fn()), still() ? 0 : ms);
    timers.current.add(id);
  };
  const stop = () => (timers.current.forEach(clearTimeout), timers.current.clear());
  useEffect(() => stop, []);

  const open = () => {
    stop();
    setStep("open");
    if (live) haptic("light");
  };
  const close = () => {
    if (step !== "write") return;
    if (live) haptic("light");
    setStep("fold");
    let at = 0;
    for (const [next, ms] of AFTER) later((at += ms), () => (setStep(next), live && next === "wax" && setTimeout(() => haptic("medium"), 150)));
    later(at + (live ? 4200 : 1500), open);
    later(at + 300, () => live && tried());
  };
  const again = () => (stop(), live && haptic("light"), setTaken(true), setStep("write"));
  const choose = (set, key) => (live && haptic("selection"), setTaken(true), set(key));

  useScript(
    async ({ wait }) => {
      const tap = async (x, y, act) => {
        setFinger({ x, y, down: false });
        await wait(600);
        setFinger({ x, y, down: true });
        act();
        await wait(260);
        setFinger({ x, y, down: false });
      };
      setStep("write");
      setPaper("cream");
      setSeal("heart");
      await wait(700);
      await tap(252, 146, () => (setTaken(true), setPaper("petals")));
      await wait(900);
      await tap(120, 346, () => setSeal("flower"));
      await wait(500);
      await tap(290, 346, () => closeNow.current());
      setFinger({ x: 290, y: 420, down: false });
      await wait(8200);
    },
    !live && awake,
    { pause: 800 },
  );
  const closeNow = useRef(close);
  closeNow.current = close;
  // (Taken in hand while it was playing: a fresh start, unless it's just being read.)
  const was = useRef(live);
  useEffect(() => {
    if (was.current === live) return;
    was.current = live;
    if (live && step !== "write" && step !== "open") again();
  }, [live]); // eslint-disable-line react-hooks/exhaustive-deps

  const initial = [...me.name][0], pair = [initial, [...them.name][0]];
  const [top, right, , left] = padOf(paper);
  const writing = step === "write";
  return (
    <div className="in-m" data-step={step} data-taken={taken || undefined}>
      <div className="in-m__desk" aria-hidden="true"><svg viewBox="0 0 480 380" preserveAspectRatio="xMidYMid slice" focusable="false"><path d={WOOD} /></svg></div>
      <div className="in-m__theirs" aria-hidden="true">
        <p>{them.name} has it now</p>
      </div>
      <div className="in-m__env stationery" data-paper={paper}>
        <Hands />
        <Layer name="back"><Back /></Layer>
        <Layer name="in"><FlapIn stock={paper} /></Layer>
        <div className="in-m__clip">
          <div key={paper} className="in-m__letter" style={{ "--pad": `${top * 0.5026}px ${right * 0.5026}px 0 ${left * 0.5026}px` }}>
            <Paper paper={paper} pair={pair} />
            <div className="in-m__words">
              <p>{them.name},</p>
              <p>{LETTER.map((word, i) => <span key={i} style={{ "--i": i }}>{word} </span>)}</p>
              <p className="in-m__sign">{me.name} ♡</p>
            </div>
          </div>
        </div>
        <Front paper={paper} />
        <Layer name="out"><FlapOut stock={paper} /></Layer>
        <span className="in-m__seal">{["half-a", "half-b"].map((half) => <Wax key={half} half={half} seal={seal} initial={initial} pair={pair} />)}</span>
        <Hands front />
        {step === "theirs" && <button type="button" className="in-m__break" aria-label={`break the seal, as ${them.name} would`} onClick={open} />}
      </div>

      <div className="in-m__papers" role="group" aria-label="paper" inert={!writing}>
        {SIX.map((key) => (
          <button key={key} type="button" className="stationery" data-paper={key} aria-pressed={paper === key} aria-label={labelOf(PAPERS, key)} onClick={() => choose(setPaper, key)}>
            <Paper paper={key} h={450} pair={pair} />
            <Star on={plus === "free" && !freeOf(PAPERS, key)} />
          </button>
        ))}
      </div>
      <div className="in-m__row" inert={!writing}>
        <div className="in-m__seals" role="group" aria-label="seal">
          {FIVE.map((key) => (
            <button key={key} type="button" aria-pressed={seal === key} aria-label={labelOf(SEALS, key)} onClick={() => choose(setSeal, key)}>
              <Wax seal={key} initial={initial} pair={pair} />
              <Star on={plus === "free" && !freeOf(SEALS, key)} />
            </button>
          ))}
        </div>
        <button type="button" className="in-m__go" onClick={close}>seal it</button>
      </div>
      {step === "open" && live && <button type="button" className="in-m__go in-m__again" onClick={again}>write another</button>}
      <Finger {...finger} on={!live && writing} />
    </div>
  );
}

// The desk's own grain.
const WOOD = [34, 92, 151, 214, 268, 331].map((y, i) => `M0 ${y}C${90 + i * 14} ${y - 7} ${170 + i * 9} ${y + 8} 250 ${y + 1}S${400 - i * 11} ${y - 6} 480 ${y + 3}`).join("");
