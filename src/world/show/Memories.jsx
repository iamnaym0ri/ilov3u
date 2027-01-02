// Memories to try: one day of theirs as it stands on the shelf (me/us/MemoryGrid.jsx): photos, a film, a letter, a question with both
// answers. Tap one and it comes out of its place, large. The pictures are drawn (the app's own backdrops and its two little ones); a
// made-up day, nothing of theirs, nothing kept.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { haptic } from "../../lib/native.js";
import { clockText } from "../../../shared/phoneUnits.js";
import { still } from "../../shared/edit/motion.js";
import { Scene } from "../../shrine/stage/Scene.jsx";
import { Critter } from "../me/us/critters.jsx";
import { Answers } from "../play/ask/CardFace.jsx";
import { Art, Heart } from "../play/ask/parts.jsx";
import { toned } from "../play/ask/sets.js";
import { Finger, useAwake, useScript, useTried } from "./stage.jsx";
import "../../shrine/stage/scene.css";
import "../../shrine/stage/backdrops.css";
import "../me/us/critters.css";
import "../play/ask/ask.css";
import "./memories.css";


const PHOTOS = {
  camp: { bg: "camp", at: [[138, 8], [196, 6]], size: 82, words: "our tent. it held, barely", when: (name, at) => `from you, ${at(21, 40)}`, alt: "a photo: the two of you by the fire, a tent behind you" },
  snow: { bg: "snow", at: [[84, 16], [146, 12]], size: 86, words: "first snow. nobody else was up", when: (name, at) => `from ${name}, ${at(7, 12)}`, alt: "a photo: the two of you in the snow" },
  film: { bg: "kitchen", at: [[82, 4], [150, 4]], size: 88, words: "you, dancing while the pasta burned", when: (name, at) => `from ${name}, ${at(19, 5)}`, alt: "a video: the two of you in the kitchen", film: "0:12" },
};
const at = (h, m) => clockText(Date.UTC(2026, 11, 5, h, m), { timeZone: "UTC" }); // (as their phone writes the time)
const QUESTION = { set: "us", words: "who said it first?", mine: "me. on the bridge, in the rain", theirs: "you. but i had thought it for weeks" };

function Picture({ of, awake = false }) {
  const photo = PHOTOS[of];
  return (
    <span className="tr-mem__pic" data-awake={awake || undefined} aria-hidden="true">
      <Scene look={{ background: photo.bg }} />
      {["cat", "bunny"].map((kind, i) => (
        <span key={kind} className="tr-mem__who" style={{ left: photo.at[i][0] - photo.size / 2, bottom: photo.at[i][1], width: photo.size, "--i": i }}>
          <Critter name={kind} size="100%" sit={of !== "film"} mood="happy" flip={i > 0} />
        </span>
      ))}
    </span>
  );
}
const Play = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M8.6 5.6v12.8c0 .8.9 1.3 1.6.8l9.2-6.4c.6-.4.6-1.2 0-1.6L10.2 4.8c-.7-.5-1.6 0-1.6.8Z" fill="currentColor" />
  </svg>
);
const Seal = () => (
  <svg className="tr-mem__seal" viewBox="0 0 30 30" aria-hidden="true">
    <path d="M15 1.5c3 0 4 2 6.5 2.5S26 6 26.5 8.5 28.5 12 28.5 15s-1.500 4-2 6.500-3 4-5.500 4.500-3.500 2.500-6 2.500-4-1.500-6.500-2.500-4.500-2-5-4.500-2-3.500-2-6.500S3 11 3.500 8.500s2.500-4 5-4.500S12 1.500 15 1.500Z" fill="var(--mat-ruby)" />
    <path d="M15 20s-5-3-5-6.300A2.700 2.700 0 0 1 15 12.300a2.700 2.700 0 0 1 5 1.400c0 3.300-5 6.300-5 6.300Z" fill="var(--mat-ruby-line)" />
  </svg>
);

export default function Memories({ them, live, onTried }) {
  const root = useRef(null);
  const large = useRef(null);
  const from = useRef(null);
  const leaves = useRef(0);
  const nth = useRef(0);
  const awake = useAwake();
  const tried = useTried(onTried);
  const [open, setOpen] = useState(null);
  const [leaving, setLeaving] = useState(false);
  const [touched, setTouched] = useState(false);
  const [finger, setFinger] = useState({ x: 120, y: 330, on: false });
  const name = them?.name ?? "mochi";
  const tile = (key) => root.current?.querySelector(`[data-key="${key}"]`);

  /** From its place on the shelf to where it's large, or the way back. */
  const wayOf = (key) => {
    const [a, b] = [tile(key)?.getBoundingClientRect(), large.current?.getBoundingClientRect()];
    if (!a || !b?.width) return null;
    return `translate3d(${(a.left + a.width / 2 - b.left - b.width / 2).toFixed(1)}px, ${(a.top + a.height / 2 - b.top - b.height / 2).toFixed(1)}px, 0) scale(${Math.max(a.width / b.width, a.height / b.height).toFixed(3)})`;
  };
  useLayoutEffect(() => {
    if (!open || still()) return;
    const start = wayOf(open);
    large.current.animate([{ transform: start ?? "scale(.8)", opacity: 0.2 }, { opacity: 1, offset: 0.3 }, { transform: "none", opacity: 1 }], { duration: 440, easing: "cubic-bezier(.25, 1.1, .4, 1)" });
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const show = (key) => {
    clearTimeout(leaves.current);
    nth.current += 1; // (each one a new node: nothing of how the last one left is still on it)
    setLeaving(false);
    setOpen(key);
  };
  const shut = () => {
    if (!open || leaving) return;
    const end = still() ? null : wayOf(open);
    setLeaving(true);
    large.current?.animate([{ transform: "none", opacity: 1 }, { opacity: 1, offset: 0.6 }, { transform: end ?? "scale(.9)", opacity: 0 }], { duration: end ? 260 : 120, easing: "cubic-bezier(.5, 0, .4, 1)", fill: "forwards" });
    leaves.current = setTimeout(() => (setOpen(null), setLeaving(false)), end ? 250 : 110);
  };
  const mine = (key) => {
    setTouched(true);
    setFinger((f) => ({ ...f, on: false }));
    from.current = key;
    haptic("light");
    show(key);
    setTimeout(tried, 900);
  };
  useEffect(() => () => clearTimeout(leaves.current), []);
  const back = () => {
    // (Their first tap, on one that the showing hand had opened: now it's theirs, and stays.)
    if (!touched) return leaving ? undefined : mine(open);
    shut();
    tile(from.current)?.focus?.({ preventScroll: true });
  };
  useEffect(() => {
    if (open && touched) root.current.querySelector(".tr-mem__close")?.focus({ preventScroll: true });
  }, [open, touched]);

  useScript(
    async ({ wait }) => {
      for (const key of live ? ["camp", "question"] : ["camp", "letter", "question"]) {
        await wait(1100);
        const [a, b] = [tile(key).getBoundingClientRect(), root.current.getBoundingClientRect()];
        const at = { x: a.left - b.left + a.width * (key === "question" ? 0.82 : 0.5), y: a.top - b.top + a.height * (key === "camp" ? 0.4 : 0.74), turn: key === "letter" ? -14 : -70 };
        setFinger({ ...at, on: true, ms: 480 });
        await wait(560);
        setFinger({ ...at, on: true, down: true, ms: 0 });
        await wait(220);
        setFinger({ ...at, on: false, ms: 0 });
        show(key);
        await wait(2600);
        shut();
        await wait(420);
      }
    },
    awake && !touched,
    { pause: 2400 },
  );

  const photo = PHOTOS[open];
  const tap = (key) => (live ? { onClick: () => mine(key) } : { tabIndex: -1 });
  return (
    <div ref={root} className="tr-mem">
      <div className="tr-mem__shelf" inert={Boolean(open && touched)}>
        <p className="tr-mem__day">
          <b>saturday</b>
          <span>5 december</span>
          <i>day 226</i>
        </p>
        <div className="tr-mem__album">
          {["camp", "snow", "film"].map((key) => (
            <button key={key} type="button" className="tr-mem__tile" data-key={key} data-out={open === key || undefined} aria-label={`${PHOTOS[key].alt}. open it`} {...tap(key)}>
              <Picture of={key} />
              {PHOTOS[key].film && (
                <>
                  <span className="tr-mem__play"><Play size={17} /></span>
                  <small aria-hidden="true">{PHOTOS[key].film}</small>
                </>
              )}
            </button>
          ))}
        </div>
        <div className="tr-mem__row">
          <button type="button" className="tr-mem__letter" data-key="letter" data-out={open === "letter" || undefined} aria-label={`a letter from ${name}: open when you miss me. read it`} {...tap("letter")}>
            <b>open when you miss me</b>
            <small>from {name}</small>
            <Seal />
          </button>
          <button type="button" className="tr-mem__asked" data-key="question" data-out={open === "question" || undefined} style={toned(QUESTION.set)} aria-label={`a question you both answered: ${QUESTION.words} see both answers`} {...tap("question")}>
            <span><Art set={QUESTION.set} width={34} /></span>
            <b>{QUESTION.words}</b>
            <small>both answers</small>
            <i aria-hidden="true"><Heart size={13} /></i>
          </button>
        </div>
      </div>
      {open && (
        <div className="tr-mem__over" data-leaving={leaving || undefined} role={touched ? "group" : undefined} aria-label={photo?.alt ?? (open === "letter" ? "the letter" : "both answers")} onClick={live ? back : undefined} onKeyDown={(event) => event.key === "Escape" && touched && (event.stopPropagation(), back())}>
          <div key={nth.current} ref={large} className="tr-mem__large" data-of={photo ? "photo" : open}>
            {photo ? (
              <>
                <span className="tr-mem__frame">
                  <Picture of={open} awake />
                  {photo.film && <span className="tr-mem__runs" aria-hidden="true"><i /></span>}
                </span>
                <p>
                  <b>{photo.words}</b>
                  <small>{photo.when(name, at)}</small>
                </p>
              </>
            ) : open === "letter" ? (
              <>
                <p>close your eyes for a second. that’s me, holding your hand. the left one, you always forget the left one.</p>
                <small>from {name}, kept by you</small>
                <Seal />
              </>
            ) : (
              <Answers as="h3" card={{ key: "tr", set: QUESTION.set, question: { set: QUESTION.set, words: QUESTION.words }, mine: { text: QUESTION.mine }, theirs: { text: QUESTION.theirs, hearted: true } }} two={{ me: { name: "you", initial: "you" }, them: { name, short: name, initial: name, picture: them?.picture } }} />
            )}
          </div>
          {live && (
            <button type="button" className="tr-mem__close" aria-label="put it back" onClick={(event) => (event.stopPropagation(), back())}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
                <path d="M5 5l14 14M19 5 5 19" />
              </svg>
            </button>
          )}
        </div>
      )}
      <Finger {...finger} />
    </div>
  );
}
