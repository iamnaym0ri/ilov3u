import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { haptic } from "../../lib/native.js";
import { BOX, Back, FlapIn, FlapOut, Front, LEAN, PEEK, Pocket, Tag, WIDE, sealAt } from "./Envelope.jsx";
import { CARRY, GO, LEAVE, MOVE, ajar, atRest, bezier, during, gateway, homeOf, lift, mix, putBack, reducedMotion, rollBack, sampled, thrown, together } from "./flight.js";
import { WaxMark, useArtId } from "./stationery.jsx";
import { useLeaving, wayHere } from "./Reveal.jsx";

// Opening a letter, one motion from the list to their hands: the envelope comes up from where it lay, the
// wax gives, the flap lifts, the letter rises out of the pocket as it grows to its full size while the
// envelope slips away beneath it, and the words settle on the page. Closing is the same thing the other
// way: the letter slides back into its pocket, and the envelope goes home, open now.
//
// It's all one timeline of transforms and opacity (flight.js), so a tap hurries it along and closing in
// the middle turns it round. The envelope's parts are the list's own (Envelope.jsx), each its own layer:
// back and lining, [the letter], pocket, flap, seal. The letter shows only as far down as the
// envelope's bottom edge while it's in there: a still clip on a window that moves along.

const UNIT = 200; // the envelope's own box is 200 × 150
const TUCKED = 40; // where the letter's top edge is in a sealed envelope, under the flap

const POP = bezier(0.34, 1.45, 0.64, 1);
const LIFT = bezier(0.45, 0, 0.12, 1);

/** Whether the envelope lies closed in the list (Envelope.jsx EnvelopeArt), or open with its letter in it. */
const shutAt = (place) => Boolean(place?.el?.querySelector(".envelope-art"));

const Layer = ({ refer, className, children }) => (
  <svg ref={refer} className={`letter-scene__part ${className}`} viewBox={BOX} aria-hidden="true" focusable="false">
    {children}
  </svg>
);

// …and sending one: the same parts the other way round. The letter comes up from the sheet it was written on,
// slips into its envelope, the flap comes down, the wax is pressed (a tap in the hand), and it's off.

/**
 * `look`: Envelope.jsx lookOf(letter). `sealed`: this is the first time it's opened, so the wax and the flap
 * come first. `paper()` draws the letter; its parts to settle one by one carry `data-settle`.
 * `send`: it's written and goes off instead; `onSent` says when it's gone. `reaction`: what the reader stuck on it.
 */
export default function LetterScene({ look, sealed = false, origin = null, paper, onShown, send = false, onSent, reaction = null }) {
  const pair = look.pair?.split("|") ?? null;
  const id = useArtId();
  const [shut, setShut] = useState(sealed || send); // its flap is down and its wax on, at one end of the way or the other
  const [phase, setPhase] = useState(() => (send ? "sending" : reducedMotion() ? "open" : "opening"));
  const scene = useRef(null);
  const windowed = useRef(null);
  const sheet = useRef(null);
  const env = useRef(null);
  const front = useRef(null);
  const flapOut = useRef(null);
  const flapIn = useRef(null);
  const waxL = useRef(null);
  const waxR = useRef(null);
  const tag = useRef(null);
  const turned = useRef(false); // closed on its way: it's going back, and must never arrive
  const moving = useRef(null);
  const out = useRef(false); // the letter is out: from now on it only goes home the whole way
  const shown = useRef(onShown);
  shown.current = onShown;
  const gone = useRef(onSent);
  gone.current = onSent;

  /** The numbers of this letter and this screen: everything below is worked out from them. */
  const measure = () => {
    const s = scene.current;
    const card = sheet.current;
    const u = env.current.offsetWidth / UNIT;
    const envTop = env.current.offsetTop;
    const k = (WIDE * u) / card.offsetWidth;
    // The window lies over the scene's own box, so these are measured from its top.
    const rest = card.offsetTop;
    return { s, u, k, rest, tucked: envTop + TUCKED * u, peek: envTop + PEEK * u, bottom: envTop + 146 * u, below: innerHeight - s.getBoundingClientRect().top - envTop + 20 };
  };

  /**
   * One timeline. `way(t)`: how far from home the whole scene is (0 there, 1 here); `out(t)`: the letter,
   * in its pocket (0) or at rest (1), `grown(t)` its size; `gone(t)`: how far the envelope has slipped away;
   * the rest are the envelope's own small parts.
   */
  const play = (ms, m, from, { here, out, grown, gone, flap, lean, wax, pocketTop, fade, whole }) => {
    const opts = { duration: ms, fill: "both", easing: "linear" };
    const go = (node, frame) => node?.animate(sampled(ms, frame), opts);
    const drop = (t) => gone(t) * m.below;
    const still = thrown(from.v);
    const w = windowed.current;
    w.style.clipPath = `inset(-1600px -200px ${(w.offsetHeight - m.bottom).toFixed(1)}px -200px)`;
    const parts = [
      go(scene.current, (t) => {
        if (whole) return whole(t);
        const p = here(t);
        const up = from.far ? 0 : Math.sin(Math.PI * p) * Math.min(54, Math.abs(from.dy) * 0.12 + 16);
        return {
          transform: `translate3d(${(from.dx * (1 - p)).toFixed(2)}px, ${(from.dy * (1 - p) - up + still(t)).toFixed(2)}px, 0) scale(${mix(from.k, 1, p).toFixed(4)}) rotate(${(from.far ? 0 : Math.sin(Math.PI * p) * -4).toFixed(2)}deg)`,
          opacity: fade(t),
        };
      }),
      go(w, (t) => ({ transform: `translate3d(0, ${drop(t).toFixed(2)}px, 0)` })),
      go(sheet.current, (t) => {
        const y = mix(pocketTop - m.rest, 0, out(t)) - drop(t);
        return { transform: `translate3d(0, ${y.toFixed(2)}px, 0) scale(${mix(m.k, 1, grown(t)).toFixed(4)})` };
      }),
      ...[env.current, front.current].map((node) => go(node, (t) => ({ transform: `translate3d(0, ${drop(t).toFixed(2)}px, 0) scale(${(1 - gone(t) * 0.06).toFixed(4)})`, opacity: 1 - during(gone(t), 0.25, 0.9) }))),
      go(flapIn.current, (t) => ({ transform: `scaleY(${(Math.max(0, flap(t) * 2 - 1) * mix(1, LEAN, lean(t))).toFixed(4)})` })),
    ];
    if (from.s) parts.push(...gateway(scene.current, ms, (t) => from.s * (1 - here(t))));
    if (flapOut.current)
      parts.push(
        go(flapOut.current, (t) => ({ transform: `perspective(700px) rotateX(${Math.min(90, flap(t) * 180).toFixed(2)}deg)`, opacity: flap(t) < 0.5 ? 1 : 0 })),
        go(waxL.current, (t) => ({ transform: `translate3d(${(-13 * wax(t)).toFixed(2)}%, ${(16 * wax(t) ** 2).toFixed(2)}%, 0) rotate(${(-26 * wax(t)).toFixed(2)}deg) scale(${wax.press(t).toFixed(4)})`, opacity: wax.there?.(t) ?? 1 - during(wax(t), 0.45, 1) })),
        go(waxR.current, (t) => ({ transform: `translate3d(${(12 * wax(t)).toFixed(2)}%, ${(21 * wax(t) ** 2).toFixed(2)}%, 0) rotate(${(34 * wax(t)).toFixed(2)}deg) scale(${wax.press(t).toFixed(4)})`, opacity: wax.there?.(t) ?? 1 - during(wax(t), 0.45, 1) })),
        go(tag.current, (t) => ({ transform: `translate3d(${(4 * wax(t)).toFixed(2)}%, ${(26 * wax(t) ** 2).toFixed(2)}%, 0) rotate(${(12 * wax(t)).toFixed(2)}deg)`, opacity: wax.there?.(t) ?? 1 - during(wax(t), 0.35, 0.95) })),
      );
    return parts;
  };

  useLayoutEffect(() => {
    if (phase !== "opening") {
      if (phase === "open") shown.current?.();
      return undefined;
    }
    const m = measure();
    const from = { ...wayHere(atRest(env.current), origin), s: origin?.el ? ajar(origin.el) : 0 };
    lift(origin);
    // When each thing begins, in ms. They all overlap: nothing waits for the last one to stop.
    const at = sealed ? { fly: 430, wax: 400, flap: 520, rise: 760, ms: 1700 } : { fly: 380, wax: 0, flap: 0, rise: 210, ms: 1010 };
    const end = at.rise + (sealed ? 900 : 760);
    const wax = (t) => (sealed ? during(t, at.wax + 110, at.wax + 430, bezier(0.3, 0, 0.7, 0.8)) : 0);
    // The thumb on the wax: in a little, out a little more, and it gives.
    wax.press = (t) => 1 - 0.1 * Math.sin(Math.PI * during(t, at.wax - 60, at.wax + 70)) + 0.08 * Math.sin(Math.PI * during(t, at.wax + 60, at.wax + 180));
    const animations = play(at.ms, m, from, {
      here: (t) => during(t, 0, at.fly, CARRY),
      out: (t) => during(t, at.rise, end, LIFT),
      grown: (t) => during(t, at.rise + 90, end, LIFT),
      gone: (t) => during(t, at.rise + 230, at.rise + 700, bezier(0.5, 0, 0.8, 0.6)),
      flap: (t) => (sealed ? mix(during(t, at.flap, at.flap + 190, bezier(0.45, 0, 0.9, 0.6)) * 0.5, 1, during(t, at.flap + 190, at.flap + 470, POP)) : 1),
      lean: (t) => (sealed ? 0 : 1 - during(t, 60, 420, GO)),
      wax,
      pocketTop: sealed ? m.tucked : m.peek,
      fade: (t) => (from.far ? during(t, 0, 200) : 1),
    });
    // The words: a line at a time while the page comes to rest, six at most, then the rest together.
    const words = [...sheet.current.querySelectorAll("[data-settle]")];
    if (sealed)
      words.forEach((node, i) => {
        const begin = at.rise + 420 + Math.min(i, 6) * 64;
        animations.push(node.animate([{ opacity: 0, transform: "translate3d(0, 9px, 0)" }, { opacity: 1, transform: "none" }], { duration: 420, delay: begin, fill: "both", easing: "cubic-bezier(0.22, 1, 0.36, 1)" }));
      });
    const run = together(animations);
    moving.current = run;
    const crack = sealed ? setTimeout(() => haptic("medium"), at.wax + 90) : 0;
    const early = setTimeout(() => {
      out.current = true;
      shown.current?.();
    }, at.rise + (sealed ? 760 : 520));
    let alive = true;
    const settle = () => {
      if (!alive || turned.current) return;
      alive = false;
      setPhase("open");
    };
    run.finished.then(settle).catch(() => {});
    // Never stuck closed: if the animations don't report back (a background tab), open anyway.
    const safety = setTimeout(settle, at.ms + 2600);
    return () => {
      alive = false;
      clearTimeout(crack);
      clearTimeout(early);
      clearTimeout(safety);
    };
  }, [phase === "opening"]); // eslint-disable-line react-hooks/exhaustive-deps

  // Open: everything lies where the layout puts it, and the envelope is gone.
  useLayoutEffect(() => {
    if (phase !== "open") return;
    moving.current?.drop();
    moving.current = null;
    if (windowed.current) windowed.current.style.clipPath = "";
  }, [phase]);
  useEffect(() => () => putBack(origin), []); // eslint-disable-line react-hooks/exhaustive-deps

  // Off it goes.
  useLayoutEffect(() => {
    if (phase !== "sending") return undefined;
    const m = measure();
    const at = { in: 230, flap: 700, press: 1010, go: 1300, ms: 1840 };
    const wax = () => 0;
    // It comes down from a little above, lands, and is pressed home.
    wax.press = (t) => mix(1.9, 1, during(t, at.press - 110, at.press + 60, bezier(0.4, 0, 0.7, 1))) - 0.09 * Math.sin(Math.PI * during(t, at.press + 50, at.press + 190));
    wax.there = (t) => during(t, at.press - 110, at.press - 10);
    const up = (t) => during(t, 0, 420, GO);
    const off = (t) => during(t, at.go + 60, at.ms, bezier(0.55, 0, 0.75, 0.4));
    const run = together(
      play(at.ms, m, { far: true }, {
        out: (t) => 1 - during(t, at.in, at.in + 460, bezier(0.5, 0, 0.3, 1)),
        grown: (t) => 1 - during(t, at.in - 90, at.in + 250, bezier(0.5, 0, 0.3, 1)),
        gone: (t) => 1 - during(t, at.in - 40, at.in + 330, bezier(0.3, 0, 0.2, 1)),
        flap: (t) => 1 - mix(during(t, at.flap, at.flap + 170, bezier(0.5, 0, 0.9, 0.6)) * 0.5, 1, during(t, at.flap + 170, at.flap + 330, bezier(0.12, 0.5, 0.3, 1))),
        lean: () => 0,
        wax,
        pocketTop: m.tucked,
        // A breath in, then up and away over the edge of the screen.
        whole: (t) => {
          const p = off(t);
          const dip = Math.sin(Math.PI * during(t, at.go - 40, at.go + 200)) * 16;
          const thump = Math.sin(Math.PI * during(t, at.press + 40, at.press + 190)) * 5;
          return {
            transform: `translate3d(${(innerWidth * 0.34 * p * p).toFixed(2)}px, ${((1 - up(t)) * innerHeight * 0.42 + dip + thump - innerHeight * 0.86 * p).toFixed(2)}px, 0) scale(${(mix(0.94, 1, up(t)) * mix(1, 0.5, p)).toFixed(4)}) rotate(${(-4 * Math.sin(Math.PI * during(t, at.go - 40, at.go + 260)) + 14 * p).toFixed(2)}deg)`,
            opacity: Math.min(during(t, 0, 160), 1 - during(p, 0.86, 1)),
          };
        },
      }),
    );
    moving.current = run;
    const thump = setTimeout(() => haptic("medium"), at.press + 50);
    const done = setTimeout(() => gone.current?.(), at.ms);
    return () => {
      clearTimeout(thump);
      clearTimeout(done);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Home: the letter slides back into its pocket, and the envelope goes back to its place, open now; or, where it lies
  // closed (it's the writer's, and hasn't been read), its flap comes down and its wax is on again when it's there.
  const [homeward, setHomeward] = useState(null);
  useLeaving((pull) => {
    if (phase === "home") return 0;
    if (phase === "opening" && moving.current && !out.current) {
      turned.current = true;
      const ms = moving.current.back(1.8);
      setTimeout(() => putBack(origin), Math.max(0, ms - 30));
      return ms + 40;
    }
    turned.current = true;
    const to = homeOf(origin, scene.current);
    const ms = shutAt(to) ? 880 : 640;
    rollBack(sheet.current.querySelector(".reveal-scroll"), 260);
    setShut(shutAt(to));
    setHomeward({ to, ms, v: pull?.v });
    setPhase("home");
    return { ms: ms + 50, clear: [ms * 0.3, ms * 0.6], held: true };
  });
  useLayoutEffect(() => {
    if (!homeward) return undefined;
    const { to, ms, v } = homeward;
    moving.current?.drop();
    const m = measure();
    // (From where a finger may have pulled it: the stage stays there.)
    const from = { ...wayHere(env.current.getBoundingClientRect(), to), v, s: to?.el ? ajar(to.el) : 0 };
    if (from.far) from.dy = innerHeight * 0.34;
    const wax = () => 0;
    const pressed = 610;
    wax.press = (t) => (shut ? mix(1.7, 1, during(t, pressed - 110, pressed + 50, bezier(0.4, 0, 0.7, 1))) : 1);
    wax.there = (t) => (shut ? during(t, pressed - 110, pressed - 20) : 1);
    const run = together(
      play(ms, m, from, {
        here: (t) => 1 - during(t, shut ? 380 : 230, ms, from.far ? LEAVE : MOVE),
        out: (t) => 1 - during(t, 0, 400, bezier(0.5, 0, 0.3, 1)),
        grown: (t) => 1 - during(t, 0, 290, bezier(0.5, 0, 0.3, 1)),
        gone: (t) => 1 - during(t, 20, 330, bezier(0.3, 0, 0.2, 1)),
        flap: (t) => (shut ? 1 - mix(during(t, 330, 430, bezier(0.5, 0, 0.9, 0.6)) * 0.5, 1, during(t, 430, 540, bezier(0.12, 0.5, 0.3, 1))) : 1),
        lean: (t) => (shut ? 0 : during(t, 260, 600, GO)),
        wax,
        pocketTop: shut ? m.tucked : m.peek,
        fade: (t) => (from.far ? 1 - during(t, ms - 220, ms) : 1),
      }),
    );
    if (v) run.goOn();
    // There, the one in the list takes over: the same drawing, on the same spot, in the same frame.
    run.finished.then(() => {
      if (scene.current) scene.current.style.visibility = "hidden";
      putBack(origin);
    }).catch(() => {});
    return () => run.drop();
  }, [homeward]); // eslint-disable-line react-hooks/exhaustive-deps

  const showsEnvelope = phase !== "open";
  // Closed, its stickers are on the outside; opened, they're on the letter.
  const closed = shut && phase !== "open";
  return (
    <div ref={scene} className="letter-scene stationery" data-paper={look.stock} data-phase={phase} onClick={phase === "opening" ? () => moving.current?.hurry(2.6) : undefined}>
      {/* Always laid out (the way home is measured from it), only seen while it's needed. */}
      <div ref={env} className="letter-scene__env" data-gone={!showsEnvelope || undefined}>
        <Layer refer={flapIn} className="letter-scene__flap-in">
          <FlapIn stock={look.stock} />
        </Layer>
        <Layer className="">
          <Back />
        </Layer>
      </div>
      <div ref={windowed} className="letter-scene__window">
        <div ref={sheet} className="reveal-card letter-scene__sheet">
          {paper()}
        </div>
      </div>
      {showsEnvelope && (
        <div ref={front} className="letter-scene__env letter-scene__env--front">
          <Layer className="">
            <Pocket stock={look.stock} id={id} />
            {!closed && <Front look={look} id={`${id}-f`} reaction={reaction} />}
          </Layer>
          {closed && (
            <>
              <Layer refer={flapOut} className="letter-scene__flap-out">
                <FlapOut stock={look.stock} font={look.font} />
              </Layer>
              <Layer className="">
                <Front look={look} id={`${id}-f`} outside />
              </Layer>
              {look.topic && (
                <Layer refer={tag} className="letter-scene__tag">
                  <Tag topic={look.topic} />
                </Layer>
              )}
              {[waxL, waxR].map((half, i) => (
                <Layer key={i} refer={half} className={`letter-scene__wax letter-scene__wax--${i ? "r" : "l"}`}>
                  <g transform={sealAt(look.date)}>
                    <WaxMark seal={look.seal} initial={look.initial} pair={pair} date={look.date} />
                  </g>
                </Layer>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}
