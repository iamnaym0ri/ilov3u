// The pet to try: the same little life as on the real pages (pet/live), on a small piece of a chat. It walks about, hops onto the
// messages, likes to be stroked, and comes when somebody taps twice. Below, five to choose from. Nobody is adopted here.
import { useCallback, useEffect, useRef, useState } from "react";
import { haptic } from "../../lib/native.js";
import { BREED_NAMES, collarOf } from "../../lib/pet.js";
import { still } from "../../shared/edit/motion.js";
import { breedOf } from "../pet/body/breeds.js";
import { PetPicture } from "../pet/PetStage.jsx";
import { Life } from "../pet/live/life.js";
import { View } from "../pet/live/View.js";
import { Finger, useAwake, useScript, useTried } from "./stage.jsx";
import "../pet/pet.css";
import "./pet.css";

const FIVE = ["corgi", "tabby", "shiba", "tuxedo", "dachshund"];
const nameOf = (breed) => BREED_NAMES.dog[breed] ?? BREED_NAMES.cat[breed];
const SCALE = 0.92;
const TWICE = 380; // ms between the two taps
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Somebody has tapped twice at `x`, `y`: it pricks up its ears and runs there, up onto a message too, and is glad. */
function* called(life, x, y) {
  const on = life.levels(true).filter((one) => x > one.x0 - 24 && x < one.x1 + 24).sort((a, b) => Math.abs(a.y - 30 - y) - Math.abs(b.y - 30 - y))[0] ?? life.levels(true)[0];
  const to = { x: clamp(x, on.x0 + 8, on.x1 - 8), dir: x < life.x ? -1 : 1, want: null, on };
  if (life.calmly) {
    if (on.el && on.el !== life.room.el) life.mount(on);
    else if (!on.el && life.room.ledge) life.unmount();
    life.x = to.x;
    life.y = life.room.floor;
    return void (yield 1200);
  }
  life.rig.notice?.("sound", { ...life.near(x, y), hard: 1 });
  life.watch(x, y);
  yield 180;
  yield* life.goTo(to, { how: "run" });
  life.wag(1);
  life.watchYou();
  life.say("came");
  yield* life.pose("sit");
  life.watchYou();
  life.rig.happy = true;
  yield 2400;
  life.rig.happy = false;
  life.wag(0.3);
  yield 800;
}

export default function Pet({ them, live, onTried }) {
  const root = useRef(null);
  const [back, front, canvas, hit, first, second, ground] = [useRef(null), useRef(null), useRef(null), useRef(null), useRef(null), useRef(null), useRef(null)];
  const kept = useRef(null);
  const awake = useAwake();
  const tried = useTried(onTried);
  const [breed, setBreed] = useState("corgi");
  const [touched, setTouched] = useState(false);
  const [finger, setFinger] = useState({ x: 250, y: 330, on: false });
  const [rings, setRings] = useState([]);
  const [hearts, setHearts] = useState(null);
  const own = useRef(false); // (they called it, not the finger that shows how)

  useEffect(() => {
    const box = root.current;
    const width = box.clientWidth;
    const floor = ground.current.offsetTop + 7;
    const on = (node) => ({ el: node, y: node.offsetTop + 1, x0: node.offsetLeft + 26, x1: node.offsetLeft + node.offsetWidth - 26 });
    const room = { width, height: box.clientHeight, floor, base: floor, tall: floor, top: 0, within: [40, width - 40], ledges: [on(second.current), on(first.current)], busy: [], shut: false, ledge: null, el: null };
    const was = kept.current;
    const life = new Life(breedOf(breed), {
      scale: SCALE, calmly: still(), x: was?.x ?? width * 0.34, hour: () => 15,
      say: (what, more) => {
        if (what === "landed" && own.current) haptic("light");
        if (what === "came" && own.current) (own.current = false), heart(life), tried();
        else if (what === "came") heart(life);
        if (what === "purr" || what === "tick") haptic("selection");
        if (what === "stroked" && more.long > 0.8) heart(life), tried();
      },
    });
    life.room = room;
    life.y = floor;
    if (was && !still()) life.run("come", Life.back(life, Math.random() < 0.5, width / 2));
    else life.settle?.();
    const view = new View({ life, back: back.current, front: front.current, canvas: canvas.current, hit: hit.current, look: { collar: collarOf("ruby"), tag: "pip", font: getComputedStyle(document.body).fontFamily } });
    kept.current = { life, view };
    view.paint();
    if (!still()) life.wag(0.5);
    return () => {
      view.stop();
      kept.current = { x: null };
    };
  }, [breed]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => kept.current?.view?.ticker.block("away", !awake), [awake, breed]);

  /** A heart comes up from it. */
  const heart = useCallback((life) => setHearts({ id: performance.now(), x: life.x, y: life.y - 66 * SCALE }), []);
  const call = (x, y) => {
    const { life, view } = kept.current ?? {};
    if (!life) return;
    const id = performance.now();
    setRings((list) => [...list.slice(-1), { id, x, y }]);
    if (own.current) haptic("medium"); // (never for the hand that shows how)
    life.stays = false;
    life.run("come", called(life, x, y));
    view.wake();
    if (!still()) return;
    // (It's simply there: nothing runs, so nothing says that it came.)
    view.paint();
    if (!own.current) return;
    own.current = false;
    setTimeout(() => (heart(life), tried()), 300);
    setTimeout(() => setHearts(null), 2200);
  };

  // ---------- fingers ----------
  const at = (event) => {
    const r = root.current.getBoundingClientRect();
    return [event.clientX - r.left, event.clientY - r.top];
  };
  const before = useRef(null); // the first of two taps
  const begin = () => {
    if (!live || touched) return;
    setTouched(true);
    setFinger((f) => ({ ...f, on: false }));
  };
  /** A tap on the page: it looks there. Two in the same place: it comes. */
  const tap = (event) => {
    if (!live) return;
    const [x, y] = at(event);
    const now = performance.now();
    const was = before.current;
    before.current = { x, y, now };
    if (was && now - was.now < TWICE && Math.hypot(x - was.x, y - was.y) < 44) {
      before.current = null;
      own.current = true;
      call(x, y);
    } else kept.current?.life?.sees(x, y, true);
  };
  const from = useRef(null);
  const hands = {
    onPointerDown: (event) => {
      event.currentTarget.setPointerCapture?.(event.pointerId);
      from.current = { at: [event.clientX, event.clientY], moved: false };
      kept.current?.life?.touch(...at(event));
      kept.current?.view?.wake();
      haptic("selection");
    },
    onPointerMove: (event) => {
      const f = from.current;
      if (!f?.at || (!f.moved && Math.hypot(event.clientX - f.at[0], event.clientY - f.at[1]) < 4)) return;
      f.moved = true;
      kept.current?.life?.stroke(...at(event));
    },
    onPointerUp: () => {
      kept.current?.life?.untouch();
      from.current = from.current?.moved ? { done: performance.now() } : null;
    },
    onPointerCancel: () => (kept.current?.life?.untouch(), (from.current = null)),
    onClick: (event) => {
      event.stopPropagation();
      if (from.current?.done && performance.now() - from.current.done < 400) return;
      haptic("light");
      kept.current?.life?.tapped();
      // (VoiceOver has only this one: a tap on it is enough there.)
      if (event.detail === 0) tried();
    },
  };

  // ---------- by itself: a finger taps twice on a message, and up it comes ----------
  const turn = useRef(0);
  useScript(
    async ({ wait }) => {
      await wait(live ? 2400 : 1600);
      const node = [first, ground, second][turn.current++ % 3].current;
      // (At the end of a message that has nothing beside it, the hand from there: not over the words.)
      const turn_ = node === second.current ? 84 : -84;
      const x = node === ground.current ? root.current.clientWidth - 96 : node === first.current ? node.offsetLeft + node.offsetWidth - 14 : node.offsetLeft + 14;
      const y = node.offsetTop + (node === ground.current ? -30 : 20);
      setFinger({ x, y, on: true, ms: 600, turn: turn_ });
      await wait(700);
      for (let n = 0; n < 2; n += 1) {
        setFinger({ x, y, on: true, down: true, ms: 0, turn: turn_ });
        await wait(130);
        setFinger({ x, y, on: true, down: false, ms: 0, turn: turn_ });
        await wait(130);
      }
      call(x, y);
      await wait(260);
      setFinger({ x, y, on: false, ms: 0, turn: turn_ });
    },
    awake && !touched,
    { pause: live ? 6500 : 4200 },
  );

  return (
    <div ref={root} className="tr-pet" onPointerDown={begin} onClick={tap}>
      <p className="tr-pet__day" aria-hidden="true">today</p>
      <p ref={first} className="tr-pet__says tr-pet__says--them">who fed our little one?</p>
      <p ref={second} className="tr-pet__says tr-pet__says--me">me. twice, it asked so nicely</p>
      <div ref={back} className="pt-toys tr-pet__over" aria-hidden="true" />
      <canvas ref={canvas} className="pt-body tr-pet__over" aria-hidden="true" />
      <div ref={front} className="pt-toys tr-pet__over" aria-hidden="true" />
      <button ref={hit} type="button" className="pt-hit tr-pet__over tr-pet__hit" tabIndex={live ? undefined : -1} aria-label={`a ${nameOf(breed)}, walking over your chat with ${them.name}. tap it`} {...(live ? hands : {})} />
      {rings.map((one) => (
        <i key={one.id} className="tr-pet__rings" style={{ left: one.x, top: one.y }} aria-hidden="true" />
      ))}
      {hearts && (
        <svg key={hearts.id} className="tr-pet__over tr-pet__heart" viewBox="-7 -6 14 13" style={{ left: hearts.x, top: hearts.y }} aria-hidden="true" focusable="false">
          <path d="M0 5.400C-4.400 2.300-6 .5-6-2A3.300 3.300 0 0 1 0-3.600 3.300 3.300 0 0 1 6-2C6 .5 4.400 2.300 0 5.400Z" />
        </svg>
      )}
      <div ref={ground} className="tr-pet__tray" role="group" aria-label="who moves in" onClick={(event) => event.stopPropagation()}>
        {FIVE.map((one) => (
          <button key={one} type="button" aria-pressed={breed === one} aria-label={nameOf(one)} tabIndex={live ? undefined : -1} onClick={() => (haptic("light"), setBreed(one))}>
            <PetPicture breed={one} width={56} tall={48} scale={0.56} tag="" />
          </button>
        ))}
      </div>
      <Finger {...finger} />
    </div>
  );
}
