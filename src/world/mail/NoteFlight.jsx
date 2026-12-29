import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { NotePaper, noteData } from "./Papers.jsx";
import { NoteBare, NoteFlap, barePaper, foldOf } from "./papers/Fold.jsx";
import { noteHandOf } from "./stationery.jsx";
import { useLeaving } from "./Reveal.jsx";
import { again, ajar, atRest, course, gateway, homeOf, lift, putBack, reducedMotion, resting, rollBack, sampled, together } from "./flight.js";

// A little note on its way from the list to the middle of the screen, and home. There's only ever one drawing: the
// paper in the list is this very paper drawn smaller (papers/NoteSmall.jsx), so it sets out exactly as it lay (its
// place, its size, its lean, folded or not, cut where it was cut) and simply grows. All of that is one state on one
// soft spring (flight.js glide): closed on its way, or hurried, it turns from where it is with the speed it has.

const OUT = 640;
const HOME = 560;
const UNFOLD = 130; // it's off the table before it opens
const STEP = 1000 / 72;
const FADE = 44; // how softly a cut one ends (Reveal.css)

/** Where the soft end of a paper is that's cut at `limit`: below its foot when all of it shows. */
const endOf = (full, limit) => (full > limit + 1 ? limit : full + FADE);

/** Where the paper lies in the list, seen from where it lies open: its top edge's middle, size and lean. */
function lying(slot, rest, card) {
  const own = getComputedStyle(slot);
  const [w, h] = [parseFloat(own.width), parseFloat(own.height)];
  const r = parseFloat(own.getPropertyValue("--nt-r")) || 0;
  const a = (r * Math.PI) / 180;
  const now = slot.getBoundingClientRect();
  // A finger still on it holds it a little smaller: it starts from there.
  const held = now.width / (w * Math.cos(a) + h * Math.abs(Math.sin(a)));
  const up = (h / 2) * held;
  return {
    x: now.left + now.width / 2 + Math.sin(a) * up - (rest.left + rest.width / 2),
    y: now.top + now.height / 2 - Math.cos(a) * up - rest.top,
    k: (held * w) / card,
    r,
    f: slot.dataset.folded === undefined ? 1 : 0,
    o: 1,
  };
}

/**
 * `folded`: it hasn't been read, so it opens on the way. `origin`: flight.js rectOf its place in the list, or null to
 * come from below. `onShown`: it's nearly there, what goes under it comes now.
 */
export default function NoteFlight({ note, signature, origin = null, folded = false, onShown }) {
  const calm = useState(reducedMotion)[0];
  const [phase, setPhase] = useState(calm ? "open" : "laid"); // laid → air → open → air (home)
  const [at, setAt] = useState(null);
  const card = useRef(null);
  const sight = useRef(null);
  const inner = useRef(null);
  const face = useRef(null);
  const back = useRef(null);
  const bare = useRef(null);
  const run = useRef(null);
  const shown = useRef(onShown);
  shown.current = onShown;
  const homing = useRef(false);
  const place = useRef(null); // { rest, most }: where it lies open, and how tall the window over a long one is

  /** Off to `to` from wherever it is now, with the speed it has. Resolves once it's there. */
  const fly = (to, ms, { from = null, wait = 0, thrown = 0 } = {}) => {
    const before = run.current;
    const now = from ? resting(from) : before.now();
    now.y.v += thrown;
    const { is, state } = course(now, to, ms, { f: wait });
    const flat = (t) => Math.min(1, Math.max(0, is("f", t)));
    const opts = { duration: ms, fill: "both", easing: "linear" };
    const go = (node, frame) => node?.animate(sampled(ms, frame, STEP), opts);
    const { most } = place.current;
    const cut = card.current.dataset.air === "cut";
    const all = together([
      go(card.current, (t) => ({ transform: `translate3d(${is("x", t).toFixed(2)}px, ${is("y", t).toFixed(2)}px, 0) rotate(${is("r", t).toFixed(3)}deg) scale(${is("k", t).toFixed(5)})`, opacity: Math.min(1, Math.max(0, is("o", t))) })),
      // A long one: what shows of it ends further down as it comes (a window that slides, what's in it held still).
      cut && go(sight.current, (t) => ({ transform: `translate3d(0, ${(is("b", t) - most).toFixed(2)}px, 0)` })),
      cut && go(inner.current, (t) => ({ transform: `translate3d(0, ${(most - is("b", t)).toFixed(2)}px, 0)` })),
      // Its foot turned up over the words comes down on the crease: its back until it's edge-on, then its face.
      go(back.current, (t) => ({ transform: `perspective(1100px) rotateX(${(-Math.min(90, 180 * flat(t))).toFixed(2)}deg)`, opacity: flat(t) < 0.5 ? 1 : 0 })),
      go(face.current, (t) => ({ transform: `perspective(1100px) rotateX(${Math.max(0, 180 - Math.max(90, 180 * flat(t))).toFixed(2)}deg)`, opacity: flat(t) < 0.5 ? 0 : 1 })),
      go(bare.current, (t) => ({ opacity: 1 - Math.min(1, flat(t) * 2.4) })),
      ...gateway(card.current, ms, (t) => is("s", t), STEP),
    ]);
    if (before || thrown) {
      // (Already moving: a new animation would stand still for its first frame, so it's given that frame.)
      all.goOn();
      before?.all.drop();
    }
    run.current = {
      all,
      now() {
        const { currentTime, playbackRate } = all.all[0];
        return state(Number(currentTime) || 0, playbackRate);
      },
      hurry: () => all.hurry(1.8),
    };
    return all.finished;
  };

  /** Held at the height it has, so nothing under it moves; a long one lies whole under a window. Gives its open state. */
  const takeOff = (rest, small) => {
    const node = card.current;
    const cut = small.full > small.tall + 1 || small.full > rest.height + 1;
    const open = { x: 0, y: 0, k: 1, r: 0, f: 1, o: 1, s: 0, b: endOf(small.full, rest.height) };
    place.current = { rest, most: Math.max(open.b, endOf(small.full, small.tall)) };
    node.style.height = `${rest.height}px`;
    node.style.setProperty("--nt-most", `${place.current.most}px`);
    node.dataset.air = cut ? "cut" : "whole";
    return open;
  };
  const land = () => {
    run.current?.all.drop();
    run.current = null;
    card.current.closest(".nt-gate")?.removeAttribute("data-ajar");
    card.current.style.height = "";
    delete card.current.dataset.air;
  };
  const measure = () => {
    const page = card.current.querySelector(".page-scroll").firstElementChild;
    return foldOf(note, card.current.offsetWidth, page.offsetHeight);
  };

  // Laid out where it will lie open; then (still unseen) put back to where it lay in the list, and let go.
  useLayoutEffect(() => {
    if (phase === "laid") {
      setAt(measure());
      setPhase("air");
    }
    if (phase === "open") {
      if (run.current) land();
      shown.current?.();
    }
    if (phase !== "air" || homing.current) return undefined;
    const node = card.current;
    const rest = atRest(node);
    const slot = again(origin)?.el;
    const from = slot ? { ...lying(slot, rest, node.offsetWidth), s: ajar(slot), b: endOf(at.full, at.tall) } : { x: 0, y: innerHeight * 0.42, k: 0.84, r: 0, f: folded ? 0 : 1, o: 0, s: 0, b: endOf(at.full, rest.height) };
    const open = takeOff(rest, at);
    if (slot) lift(origin);
    const shut = from.f < 1;
    const there = fly(open, shut ? OUT + UNFOLD : OUT, { from, wait: shut ? UNFOLD : 0 });
    const early = setTimeout(() => shown.current?.(), shut ? 330 : 170);
    let alive = true;
    const arrive = () => {
      if (!alive || homing.current) return;
      alive = false;
      setPhase("open");
    };
    there.then(arrive).catch(() => {});
    // Never stuck on its way: if the animations don't report back (a background tab), it's simply there.
    const safety = setTimeout(arrive, 3000);
    return () => {
      alive = false;
      clearTimeout(early);
      clearTimeout(safety);
    };
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => putBack(origin), []); // eslint-disable-line react-hooks/exhaustive-deps

  useLeaving((pull) => {
    if (homing.current || calm) return 0;
    homing.current = true;
    const node = card.current;
    const small = at ?? measure();
    const words = node.querySelector(".page-scroll");
    const read = words.scrollTop;
    // (Under way it's still held where it will lie.)
    const from = run.current ? null : takeOff(atRest(node), small);
    // Pulled down by a finger, it goes home from there, at the speed the finger gave it (the stage stays where it is).
    const rest = { ...place.current.rest, top: place.current.rest.top + (pull?.y ?? 0) };
    const slot = homeOf(origin, node)?.el;
    const to = slot ? { ...lying(slot, rest, node.offsetWidth), s: ajar(slot), b: endOf(small.full, small.tall) } : { x: 0, y: 70, k: 0.94, r: 0, f: run.current ? run.current.now().f.at : 1, o: 0, s: 0, b: endOf(small.full, rest.height) };
    if (read > 0) words.scrollTop = read;
    rollBack(words);
    // There, the one in the list takes over: the same drawing, on the same spot, in the same frame.
    const there = () => {
      node.style.visibility = "hidden";
      putBack(origin);
    };
    fly(to, HOME, { from, thrown: pull?.v }).then(there).catch(() => {});
    return { ms: HOME + 60, clear: [0, 300], held: true };
  });

  const paper = () => <NotePaper note={note} signature={signature} />;
  const turning = phase === "air" && folded && at;
  return (
    <div ref={card} className="reveal-card nt-card" style={{ "--hand": noteHandOf(note.font) }} data-phase={phase} onClick={phase === "air" ? () => run.current?.hurry() : undefined}>
      <div ref={sight} className="nt-card__sight">
        <div ref={inner} className="nt-card__in">
          <div className="nt-card__front" style={turning ? { clipPath: `inset(-60px -60px calc(100% - ${at.fold + 1}px) -60px)` } : undefined}>
            {paper()}
          </div>
          {turning && (
            <div className="nt-card__fold" aria-hidden="true" inert>
              {barePaper(note) && <NoteBare refer={bare} note={note} at={at} />}
              <div ref={face} className="nt-card__face" style={{ transformOrigin: `50% ${at.fold}px` }}>
                <div style={{ clipPath: `inset(${at.fold}px -60px -60px -60px)` }}>{paper()}</div>
              </div>
              <NoteFlap refer={back} note={note} at={at} data={noteData(note)} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
