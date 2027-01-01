// The two answers of a day: one card folded shut in the middle, this person's flap on the left and the partner's on the right,
// held by a heart in two halves. Each half fills as its person has answered. With both there the halves close, the heart beats
// once, and both flaps swing open: the two answers lie inside, one over the other, and the heart stays on the join.
// Until then nothing here knows what the partner wrote (question.js bookOf leaves it out).
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { EASE, still } from "../../../../shared/edit/motion.js";
import { haptic } from "../../../../lib/native.js";
import { questionWords, seeDays, seenDays } from "../../../../lib/dayQuestion.js";
import { Photo } from "../Photo.jsx";
import { Go, Heart, Pencil, Reply, Seal } from "./art.jsx";
import KeepDay from "./KeepDay.jsx";

/** The film, in ms (the rest of it is question.css): the halves have met; what lies below makes room; it's over. */
const MET = 380;
const GROW = 640;
const OVER = 1900;

/**
 * "shut": not both yet. "ready": both, and nobody has looked on this phone. "opening": the film. "open": as it stays.
 * `quiet`: what's open already is simply open (the book).
 */
function usePhase(node, day, open, quiet) {
  const [phase, setPhase] = useState(() => (!open ? "shut" : quiet || still() || seenDays()?.includes(day) ? "open" : "ready"));
  if (open && phase === "shut") setPhase(still() ? "open" : "ready");
  // (An answer that couldn't be saved is taken back.)
  if (!open && phase !== "shut") setPhase("shut");
  useEffect(() => {
    if (phase === "opening" || (phase === "open" && !quiet)) seeDays([day]);
    if (phase === "opening") {
      const met = setTimeout(() => haptic("success"), MET);
      const over = setTimeout(() => setPhase("open"), OVER);
      return () => (clearTimeout(met), clearTimeout(over));
    }
    if (phase !== "ready" || !node.current) return undefined;
    let timer = 0;
    const eye = new IntersectionObserver(
      (reports) => {
        clearTimeout(timer);
        // (Seen and at rest for a moment: a sheet that's still going down over it has gone by then.)
        if (reports.at(-1).isIntersecting && !document.hidden) timer = setTimeout(() => setPhase("opening"), 620);
      },
      { threshold: 0.9 },
    );
    eye.observe(node.current.firstElementChild);
    return () => (eye.disconnect(), clearTimeout(timer));
  }, [phase, day, node]);
  return phase;
}

/**
 * What lies below makes room while the card opens: everything is at its new place at once and glides there from the old one.
 * `below` is given how much taller it became, and says what moves with it, and how: `[node, from]` pairs.
 */
function useRoom({ pair, foot, inside, stage }, phase, below) {
  const tall = useRef(0);
  // (A step later than the phase: only then the long answers have been cut, and everything has its final height.)
  const [go, setGo] = useState(false);
  useLayoutEffect(() => setGo(phase === "opening"), [phase]);
  useLayoutEffect(() => {
    const before = tall.current;
    const more = pair.current.offsetHeight - before;
    if (!go || !before || Math.abs(more) < 1 || still() || !foot.current.animate) return undefined;
    const under = below(more);
    if (!under) return undefined;
    // (The lower answer starts out hidden behind the flaps, however long the two are.)
    const lower = inside.current.children[1];
    const hangs = Math.max(0, lower.offsetTop + lower.offsetHeight - stage.current.firstElementChild.offsetHeight);
    const runs = [[lower, `translate3d(0, ${-hangs}px, 0)`], [foot.current, `translate3d(0, ${-more}px, 0)`], ...under].map(([one, from]) => one.animate([{ transform: from }, { transform: "none" }], { duration: 760, delay: GROW, easing: EASE.go, fill: "backwards" }));
    return () => runs.forEach((run) => run.cancel());
  }, [go]); // eslint-disable-line react-hooks/exhaustive-deps
  // (Its height as it was, for when that happens.)
  useLayoutEffect(() => {
    if (phase !== "opening") tall.current = pair.current.offsetHeight;
  });
}

/** One of the two answers, inside. */
function Paper({ side, name, face, said, onRead }) {
  const words = useRef(null);
  const [cut, setCut] = useState(false);
  useLayoutEffect(() => {
    if (onRead) setCut(words.current.scrollHeight > words.current.clientHeight + 4);
  }, [said.text, onRead]);
  return (
    <div className={`dq-paper dq-paper--${side}`}>
      <span className="dq-paper__face">
        <Photo picture={face} name={name} size={30} />
      </span>
      <div className="dq-paper__words">
        <span className="sr-only">{side === "mine" ? "you wrote:" : `${name} wrote:`}</span>
        {said.asked && questionWords(said.asked) && <small>to “{questionWords(said.asked)}”</small>}
        <p ref={words} data-short={onRead ? "" : undefined}>
          {said.text}
        </p>
        {cut && (
          <button type="button" className="dq-paper__on" aria-haspopup="dialog" onClick={onRead}>
            read on
            <Go />
          </button>
        )}
      </div>
      {side === "mine" && said.hearted && (
        <span className="dq-paper__heart" role="img" aria-label={`${name} hearted it`}>
          <Heart size={17} />
        </span>
      )}
    </div>
  );
}

const firstOf = (name) => name.split(" ")[0];

/**
 * `it`: a day (question.js dayOf). `quiet`: it's no news. `plain`: without its two buttons and the small motions (the book).
 * `onRead`: long answers are cut here, and this opens the whole of them. `below`: what else moves as it opens (useRoom). `children`: what stands under it.
 */
export default function Pair({ it, name, me, partner, quiet = false, plain = false, below = () => [], onRead, onWrite, onHeart, onReply, children }) {
  const stage = useRef(null);
  const pair = useRef(null);
  const foot = useRef(null);
  const inside = useRef(null);
  const phase = usePhase(stage, it.day, it.open, quiet);
  useRoom({ pair, foot, inside, stage }, phase, below);
  const opened = phase === "opening" || phase === "open";
  // Where the two answers meet: the heart lies there.
  useLayoutEffect(() => {
    if (!opened) return undefined;
    const paper = inside.current.firstElementChild;
    const measure = () => stage.current?.style.setProperty("--dq-seam", `${paper.offsetTop + paper.offsetHeight + 3}px`);
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const watch = new ResizeObserver(measure);
    watch.observe(paper);
    return () => watch.disconnect();
  }, [opened]);
  const short1 = firstOf(name);
  const { mine, theirs } = it;
  return (
    <div ref={pair} className="dq-pair" data-phase={phase} data-plain={plain || undefined}>
      <div ref={stage} className="dq-stage">
        {phase !== "open" && (
          <div className="dq-gate" inert={opened}>
            <button type="button" className="dq-flap dq-flap--mine" onClick={it.open ? undefined : onWrite} aria-label={mine ? `your answer: ${mine.text}. ${it.open ? "" : "tap to change it."}` : "write your answer"}>
              {mine ? (
                <span className="dq-flap__said">{mine.text}</span>
              ) : (
                <span className="dq-flap__line" aria-hidden="true">
                  <span>your answer</span>
                  <Pencil />
                </span>
              )}
            </button>
            <div className="dq-flap dq-flap--theirs" data-waits={(!theirs && mine) || undefined}>
              <Photo picture={partner?.picture} name={name} size={46} />
              <span className="dq-flap__says">
                {theirs ? (
                  <>
                    <b>{short1} answered</b>
                    {!mine && <span>yours opens both</span>}
                  </>
                ) : mine ? (
                  <span>waiting for {short1}</span>
                ) : (
                  <span>{short1}’s answer</span>
                )}
              </span>
            </div>
          </div>
        )}
        <Seal mine={Boolean(mine)} theirs={Boolean(theirs)} />
      </div>
      <div className="dq-under">
        {opened ? (
          <div ref={inside} className="dq-in">
            <Paper side="mine" name={me?.name ?? "you"} face={me?.picture} said={mine} onRead={onRead} />
            <Paper side="theirs" name={name} face={partner?.picture} said={theirs} onRead={onRead} />
            {!plain && <div className="dq-does">
              <button type="button" className="dq-does__heart" aria-pressed={theirs.hearted} aria-label={`heart ${short1}’s answer`} onClick={() => (haptic("light"), onHeart(it, !theirs.hearted))}>
                <Heart />
              </button>
              <button type="button" className="dq-does__reply" onClick={() => (haptic("light"), onReply(it))}>
                <Reply />
                reply in the chat
              </button>
              <KeepDay it={it} />
            </div>}
          </div>
        ) : (
          <div className="dq-room" />
        )}
        <div ref={foot}>{children}</div>
      </div>
      <p className="sr-only" aria-live="polite">{opened ? "both answers are open" : ""}</p>
    </div>
  );
}
