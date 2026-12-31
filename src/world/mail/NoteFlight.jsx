import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { lookOfNote } from "./Envelope.jsx";
import EnvelopeScene, { SoftFoot } from "./EnvelopeScene.jsx";
import { NotePaper } from "./Papers.jsx";
import { measured } from "./papers/Fold.jsx";
import { useMailPeople } from "./people.js";
import { noteHandOf } from "./stationery.jsx";
import { holdStill } from "./envelopes/calm.js";
import { useLeaving } from "./Reveal.jsx";
import { again, ajar, atRest, course, gateway, homeOf, lift, putBack, reducedMotion, resting, rollBack, sampled, together } from "./flight.js";

// A little note on its way from the list to the middle of the screen, and home. There's only ever one drawing: the paper in the
// list is this very paper drawn smaller (papers/NoteSmall.jsx), so it sets out exactly as it lay (its place, its size, its lean,
// cut where it was cut) and simply grows. All of that is one state on one soft spring (flight.js glide): closed on its way, or
// hurried, it turns from where it is with the speed it has.
//
// One that hasn't been read comes in its envelope (EnvelopeScene.jsx), and goes home as the paper it is now; one whose reader
// hasn't opened it yet goes back into its envelope.

const OUT = 640;
const HOME = 560;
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
    o: 1,
  };
}
const paperIn = (place) => place?.el?.querySelector(".nt-small") ?? null;

/**
 * `shut`: it lay in its envelope. `waits`: its reader hasn't opened it, so that's where it goes again. `origin`: flight.js rectOf its
 * place in the list, or null to come from below. `onShown`: it's nearly there, what goes under it comes now.
 * `onOpen`: it's there.
 */
export default function NoteFlight({ note, signature, origin = null, shut = false, waits = false, onShown, onOpen }) {
  const calm = useState(reducedMotion)[0];
  const [inside] = useState(shut && !calm);
  const [phase, setPhase] = useState(calm ? "open" : inside ? "inside" : "laid"); // laid → air → open → air (home); inside: the envelope has it
  const people = useMailPeople();
  const card = useRef(null);
  const sight = useRef(null);
  const inner = useRef(null);
  const run = useRef(null);
  const shown = useRef(onShown);
  shown.current = onShown;
  const opened = useRef(onOpen);
  opened.current = onOpen;
  const homing = useRef(false);
  const place = useRef(null); // { rest, most }: where it lies open, and how tall the window over a long one is

  /** Off to `to` from wherever it is now, with the speed it has. Resolves once it's there. */
  const fly = (to, ms, { from = null, thrown = 0 } = {}) => {
    const before = run.current;
    const now = from ? resting(from) : before.now();
    now.y.v += thrown;
    const { is, state } = course(now, to, ms);
    const opts = { duration: ms, fill: "both", easing: "linear" };
    holdStill(ms + 40);
    const go = (node, frame) => node?.animate(sampled(ms, frame, STEP), opts);
    const { most } = place.current;
    const cut = card.current.dataset.air === "cut";
    const all = together([
      go(card.current, (t) => {
        const [x, y, r, k] = ["x", "y", "r", "k"].map((key) => is(key, t));
        return { transform: `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${r.toFixed(3)}deg) scale(${k.toFixed(5)})`, opacity: Math.min(1, Math.max(0, is("o", t))) };
      }),
      // A long one: what shows of it ends further down as it comes (a window that slides, what's in it held still).
      cut && go(sight.current, (t) => ({ transform: `translate3d(0, ${(is("b", t) - most).toFixed(2)}px, 0)` })),
      cut && go(inner.current, (t) => ({ transform: `translate3d(0, ${(most - is("b", t)).toFixed(2)}px, 0)` })),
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
    const open = { x: 0, y: 0, k: 1, r: 0, o: 1, s: 0, b: endOf(small.full, rest.height) };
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
    return measured(note, card.current.offsetWidth, page.offsetHeight);
  };

  // Laid out where it will lie open; then (still unseen) put back to where it lay in the list, and let go.
  useLayoutEffect(() => {
    if (phase === "open") {
      if (run.current) land();
      if (!inside) shown.current?.();
      opened.current?.();
    }
    if (phase !== "laid") return undefined;
    const node = card.current;
    const small = measure();
    const rest = atRest(node);
    const slot = paperIn(again(origin));
    const from = slot ? { ...lying(slot, rest, node.offsetWidth), s: ajar(slot), b: endOf(small.full, small.tall) } : { x: 0, y: innerHeight * 0.42, k: 0.84, r: 0, o: 0, s: 0, b: endOf(small.full, rest.height) };
    const open = takeOff(rest, small);
    if (slot) lift(origin);
    const there = fly(open, OUT, { from });
    const early = setTimeout(() => shown.current?.(), 170);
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
      clearTimeout(early);
      clearTimeout(safety);
    };
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => putBack(origin), []); // eslint-disable-line react-hooks/exhaustive-deps

  // (As long as it's in its envelope, or goes back into it, that one leads the way: EnvelopeScene.jsx. It's asked first.)
  const out = useRef(false);
  // (Closed in the very moment it counts as read, the list still shows its envelope: then it goes back into that.)
  const staysOut = () => !waits && !homeOf(origin, card.current)?.el?.querySelector(".nt-shut");
  useLeaving((pull) => {
    if (homing.current || calm || (inside && (!out.current || !staysOut()))) return 0;
    homing.current = true;
    const node = card.current;
    const small = measure();
    const words = node.querySelector(".page-scroll");
    const read = words.scrollTop;
    // (Under way it's still held where it will lie.)
    const from = run.current ? null : takeOff(atRest(node), small);
    // Pulled down by a finger, it goes home from there, at the speed the finger gave it (the stage stays where it is).
    const rest = { ...place.current.rest, top: place.current.rest.top + (pull?.y ?? 0) };
    const slot = paperIn(homeOf(origin, node));
    const to = slot ? { ...lying(slot, rest, node.offsetWidth), s: ajar(slot), b: endOf(small.full, small.tall) } : { x: 0, y: 70, k: 0.94, r: 0, o: 0, s: 0, b: endOf(small.full, rest.height) };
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

  const paper = (
    <div ref={card} className="reveal-card nt-card" style={{ "--hand": noteHandOf(note.font) }} data-phase={phase} onClick={phase === "air" || phase === "laid" ? () => run.current?.hurry() : undefined}>
      <div ref={sight} className="nt-card__sight">
        <div ref={inner} className="nt-card__in">
          <NotePaper note={note} signature={signature} />
        </div>
      </div>
      {inside && <SoftFoot />}
    </div>
  );
  if (!inside) return paper;
  return (
    <EnvelopeScene
      kind="note"
      paper={note.paper}
      look={lookOfNote(note, people)}
      shut
      origin={origin}
      sheet={card}
      staysOut={staysOut}
      onShown={() => shown.current?.()}
      onOpen={() => {
        out.current = true;
        setPhase("open");
      }}
    >
      {paper}
    </EnvelopeScene>
  );
}
