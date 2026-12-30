// The quiet place for the thumb: a small lace card for two prints, their two little ones sitting on it, and a velvet heart under it. A thumb anywhere on the screen
// counts (the pad only says where it's nice to put it): its print comes up on the card and glows. When both hold, the two
// prints go to each other, lean together into a heart, and touch at the very moment both phones buzz (src/lib/thumb.js);
// then they beat for as long as both hold. Nothing here is kept: the card is blank the next time.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useQueryClient } from "@tanstack/react-query";
import { BEAT_MS } from "../../../../../shared/thumbs.js";
import { haptic, isNativeApp } from "../../../../lib/native.js";
import { usePartnerPresence } from "../../../../lib/presence.js";
import { callThem, clearThumb, mayCall, onThumbBeat, thumbDown, thumbUp, useThumb, useThumbLive } from "../../../../lib/thumb.js";
import { useModal } from "../../../../shared/edit/modal.js";
import { EASE, still } from "../../../../shared/edit/motion.js";
import { Critter } from "../critters.jsx";
import { Print, Spot } from "./Prints.jsx";
import { Bits, Bow, Lace, Pad } from "./placeArt.jsx";
import { wordsFor } from "./words.js";
import "./thumb.css";

const IN_MS = 480;
const OUT_MS = 240;
/** Alone for this long, and calling them is offered. */
const LONELY_MS = 7000;

/** An iPad or a browser has nothing to buzz with: there the beat fills the screen. */
const cantBuzz = () => !isNativeApp() || /iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

/** How far the card is from what was tapped, to grow out of it. */
function wayFrom(node, card) {
  const there = node?.isConnected ? node.getBoundingClientRect() : null;
  if (!there?.width) return null;
  const here = card.getBoundingClientRect();
  return `translate3d(${there.left + there.width / 2 - here.left - here.width / 2}px, ${there.top + there.height / 2 - here.top - here.height / 2}px, 0) scale(${there.width / here.width})`;
}

/** Little hearts go up from where the two touch: a handful the first time, then two with every beat. */
function fly(node, n) {
  const bits = [...node.querySelectorAll(".tk-bit")];
  const some = n === 0 ? bits : [bits[(n * 2) % bits.length], bits[(n * 2 + 1) % bits.length]];
  some.forEach((bit, i) => {
    const side = i % 2 ? 1 : -1;
    const out = side * (14 + Math.random() * (n === 0 ? 120 : 62));
    const up = -(n === 0 ? 70 + Math.random() * 110 : 90 + Math.random() * 60);
    const big = 0.7 + Math.random() * 0.8;
    const turn = side * (8 + Math.random() * 22);
    bit.animate(
      [
        { transform: `translate3d(${out * 0.2}px, -8px, 0) rotate(0deg) scale(.2)`, opacity: 0, easing: "cubic-bezier(.2, .7, .4, 1)" },
        { transform: `translate3d(${out * 0.75}px, ${up * 0.6}px, 0) rotate(${turn}deg) scale(${big})`, opacity: 1, offset: 0.35, easing: "cubic-bezier(.3, 0, .6, 1)" },
        { transform: `translate3d(${out}px, ${up * 1.25}px, 0) rotate(${turn * -0.5}deg) scale(${big * 0.8})`, opacity: 0 },
      ],
      { duration: 1300 + Math.random() * 700, delay: n === 0 ? i * 26 : i * 160, fill: "backwards" },
    );
  });
}

/** `kinds`: their two little ones, this person's first. */
export default function ThumbPlace({ from, onClose, me = "whorl", name, kinds = ["cat", "bunny"] }) {
  const queryClient = useQueryClient();
  const thumb = useThumb();
  const live = useThumbLive();
  const presence = usePartnerPresence();
  const here = presence === "active" || presence === "typing";
  const root = useRef(null);
  const card = useRef(null);
  const ring = useRef(null);
  const [leaving, setLeaving] = useState(false);
  const [lonely, setLonely] = useState(false);
  const [called, setCalled] = useState(() => !mayCall());
  const [unheard, setUnheard] = useState(false); // the call didn't get out
  const [latched, setLatched] = useState(false); // held by the switch (VoiceOver, a keyboard)
  const fingers = useRef(new Set());
  const { phase, holding, theirs, touchAt } = thumb;
  const calm = still();

  const close = useCallback(() => {
    fingers.current.clear();
    thumbUp();
    setLeaving(true);
  }, []);
  useModal(root, true, close);

  // ---------- coming and going ----------
  useLayoutEffect(() => {
    clearThumb();
    if (still()) return;
    const start = wayFrom(from, card.current);
    card.current.animate([{ transform: start ?? "translate3d(0, 26px, 0)", opacity: start ? 1 : 0 }, { transform: "none", opacity: 1 }], { duration: IN_MS, easing: EASE.go });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!leaving) return undefined;
    const end = still() ? null : wayFrom(from, card.current);
    if (end) card.current.animate([{ transform: "none" }, { transform: end }], { duration: OUT_MS, easing: "cubic-bezier(.5, 0, .4, 1)", fill: "forwards" });
    const gone = setTimeout(() => {
      clearThumb();
      onClose();
    }, OUT_MS);
    return () => clearTimeout(gone);
  }, [leaving]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => thumbUp(), []);

  // ---------- the thumb ----------
  useEffect(() => {
    const node = root.current;
    const free = (event) => event.target.closest("button");
    const at = (event) => ring.current.style.setProperty("transform", `translate3d(${event.clientX}px, ${event.clientY}px, 0)`);
    const down = (event) => {
      if (free(event) || (event.pointerType === "mouse" && event.button !== 0)) return;
      if (!fingers.current.size) at(event);
      fingers.current.add(event.pointerId);
      setLatched(false);
      haptic("light");
      thumbDown();
    };
    const up = (event) => {
      if (fingers.current.delete(event.pointerId) && !fingers.current.size) thumbUp();
    };
    // A long press is the whole point here: no magnifier, no menu, no selecting.
    const quiet = (event) => !free(event) && event.cancelable && event.preventDefault();
    node.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    node.addEventListener("touchstart", quiet, { passive: false });
    node.addEventListener("contextmenu", quiet);
    return () => {
      node.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      node.removeEventListener("touchstart", quiet);
      node.removeEventListener("contextmenu", quiet);
    };
  }, []);
  // (The app went to the back, or it was held to the end: the switch is off again.)
  useEffect(() => {
    if (!holding) setLatched(false);
  }, [holding]);
  const latch = () => {
    if (latched) {
      setLatched(false);
      thumbUp();
      return;
    }
    const pad = root.current.querySelector(".tk-pad").getBoundingClientRect();
    ring.current.style.setProperty("transform", `translate3d(${pad.left + pad.width / 2}px, ${pad.top + pad.height * 0.46}px, 0)`);
    haptic("light");
    // (Held to the end before: it's put down anew.)
    thumbUp();
    thumbDown();
    setLatched(true);
  };

  // ---------- together ----------
  // They set off as soon as the moment is known, and are there when it comes: as slow as there's time for.
  const joined = phase !== "idle";
  const way = phase === "coming" ? Math.max(260, touchAt - performance.now()) : phase === "kiss" ? 260 : 420;
  useEffect(
    () =>
      onThumbBeat((n) => {
        const node = root.current;
        if (!node) return;
        const play = (which, frames, options) => node.querySelectorAll(which).forEach((one) => one.animate(frames, options));
        const first = n === 0;
        if (!still()) {
          // Pressed together, then a beat and its softer half.
          const k = first ? 1.7 : 1;
          play(
            ".tk-print__beat",
            [
              { transform: "none", easing: "cubic-bezier(.3, 0, .3, 1)" },
              { transform: `scale(${1 - 0.05 * k}, ${1 + 0.045 * k})`, offset: 0.1, easing: "cubic-bezier(.3, 0, .3, 1)" },
              { transform: `scale(${1 + 0.035 * k}, ${1 - 0.01 * k})`, offset: 0.24, easing: "cubic-bezier(.3, 0, .3, 1)" },
              { transform: `scale(${1 - 0.022 * k}, ${1 + 0.022 * k})`, offset: 0.38, easing: "cubic-bezier(.3, 0, .3, 1)" },
              { transform: "none" },
            ],
            { duration: 720 },
          );
          play(".tk-wave--a", [{ transform: "scale(.9)", opacity: first ? 1 : 0.7 }, { transform: `scale(${first ? 1.75 : 1.42})`, opacity: 0 }], { duration: first ? 1150 : 900, easing: "cubic-bezier(.2, .6, .4, 1)" });
          play(".tk-wave--b", [{ transform: "scale(.9)", opacity: 0 }, { transform: "scale(.95)", opacity: 0.6, offset: 0.01 }, { transform: `scale(${first ? 1.45 : 1.24})`, opacity: 0 }], { duration: 760, delay: 170, easing: "cubic-bezier(.2, .6, .4, 1)" });
          fly(node, n);
          play(".tk-ring__beat", [{ transform: "none" }, { transform: "scale(1.16)", offset: 0.16 }, { transform: "scale(1)", offset: 0.34 }, { transform: "scale(1.08)", offset: 0.46 }, { transform: "none" }], { duration: 720, easing: "ease-out" });
        } else play(".tk-print__glow", [{ opacity: 0.35 }, { opacity: 1, offset: 0.2 }, { opacity: 0.35 }], { duration: BEAT_MS * 0.9 });
        play(".tk-wash", [{ opacity: 0 }, { opacity: first ? 0.95 : 0.7, offset: 0.12 }, { opacity: 0.25, offset: 0.24 }, { opacity: 0.5, offset: 0.34 }, { opacity: 0 }], { duration: 860, easing: "ease-out" });
      }),
    [],
  );

  // ---------- words ----------
  useEffect(() => {
    setLonely(false);
    if (!holding || theirs || joined) return undefined;
    const timer = setTimeout(() => setLonely(true), LONELY_MS);
    return () => clearTimeout(timer);
  }, [holding, theirs, joined]);
  const down = thumb.trouble || (!live && !theirs && !joined);
  const words = wordsFor({ ...thumb, name, here, down, called });
  // The call stays once it was offered, until they're here with a thumb of their own.
  const [offered, setOffered] = useState(false);
  const wanted = down || !here || lonely || called;
  useEffect(() => {
    if (theirs || joined) setOffered(false);
    else if (wanted) setOffered(true);
  }, [wanted, theirs, joined]);
  const call = () => {
    if (called) return;
    haptic("success", { always: true });
    setCalled(true);
    callThem(queryClient, () => {
      if (!root.current) return false;
      setCalled(false);
      setUnheard(true);
      return true;
    });
  };

  const [mineKind, theirsKind] = me === "loop" ? ["loop", "whorl"] : ["whorl", "loop"];
  const mineShown = joined || holding;
  const theirsShown = joined || theirs;
  return createPortal(
    <div
      ref={root}
      className="tk"
      role="dialog"
      aria-modal="true"
      aria-label={`thumb kiss with ${name}`}
      tabIndex={-1}
      data-phase={phase}
      data-holding={holding || undefined}
      data-leaving={leaving || undefined}
      data-plain={from && !calm ? undefined : ""}
      data-calm={calm || undefined}
    >
      <span className="tk-warm" aria-hidden="true" />
      {cantBuzz() && <span className="tk-wash" aria-hidden="true" />}
      <button type="button" className="tk-close" aria-label="close" onClick={close}>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>

      <div className="tk-mid">
        <div ref={card} className="tk-card" aria-hidden="true">
          {/* The other little one sleeps while they aren't in the app, and wakes when they come. */}
          <span className="tk-pal tk-pal--mine"><Critter name={kinds[0]} size="100%" sit mood={phase === "kiss" ? "happy" : "awake"} wave={holding && !joined} still={calm} /></span>
          <span className="tk-pal tk-pal--theirs"><Critter name={kinds[1]} size="100%" sit flip mood={phase === "kiss" ? "happy" : here || theirs || joined ? "awake" : "asleep"} wave={theirs && !joined} still={calm} lead={1} /></span>
          <Lace />
          <Bow />
          <span className="tk-heart">
            <span className="tk-wave tk-wave--a"><i /><i /></span>
            <span className="tk-wave tk-wave--b"><i /><i /></span>
          </span>
          <span className="tk-home tk-home--mine" data-taken={mineShown || undefined}><Spot /></span>
          <span className="tk-home tk-home--theirs" data-taken={theirsShown || undefined}><Spot /></span>
          <span className="tk-print tk-print--mine" data-shown={mineShown || undefined} data-joined={joined || undefined} style={{ "--tk-way": `${way}ms` }}>
            <span className="tk-print__glow" />
            <span className="tk-print__beat"><Print kind={mineKind} turned /></span>
          </span>
          <span className="tk-print tk-print--theirs" data-shown={theirsShown || undefined} data-down={theirs || undefined} data-joined={joined || undefined} style={{ "--tk-way": `${way}ms` }}>
            <span className="tk-print__glow" />
            <span className="tk-print__beat"><Print kind={theirsKind} /></span>
          </span>
          <Bits />
          <span className="tk-name tk-name--mine"><i>you</i></span>
          <span className="tk-name tk-name--theirs"><i>{name}</i></span>
        </div>

        <p className="tk-words" role="status">
          <b key={words.title}>{words.title}</b>
          <span key={words.more}>{words.more || " "}</span>
        </p>

        <div className="tk-pad">
          <Pad />
          <span className="tk-pad__spot" aria-hidden="true"><Spot /></span>
          {/* For VoiceOver and a keyboard: on holds the thumb, off lifts it. A finger goes through it. */}
          <button type="button" className="tk-switch" role="switch" aria-checked={latched} onClick={latch}>
            hold thumb
          </button>
        </div>
      </div>

      <div className="tk-foot">
        <button type="button" className="tk-call" data-shown={offered || undefined} inert={!offered} disabled={called} onClick={call}>
          {called ? "a kiss is on its way ♡" : unheard ? "that didn’t get out. once more?" : down ? "send a kiss instead" : `call ${name}`}
        </button>
      </div>

      <span ref={ring} className="tk-ring" aria-hidden="true">
        <span className="tk-ring__beat"><i /></span>
      </span>
    </div>,
    document.body,
  );
}
