import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { haptic } from "../../lib/native.js";
import { ajar, atRest, gateway, homeOf, lift, putBack, reducedMotion, rollBack } from "./flight.js";
import { EnvelopeLayers } from "./envelopes/Parts.jsx";
import { coloursOf, envelopeOf, hold, picturesOf } from "./envelopes/paint.js";
import { ROOM } from "./envelopes/kit.jsx";
import { deep, endOf } from "./envelopes/play.js";
import { homeOpen, homeShut, opening, paperFrame, partFrame, reopening, run, sceneFrame, sendingOff, stagingOf } from "./envelopes/ways.js";
import { useLeaving } from "./Reveal.jsx";

// An envelope with its letter or note in it, in the middle of the screen: it comes up from where it lay in the list, opens by its own
// act (envelopes/), the paper rises out of it and grows to its full size while the envelope falls away; home, or off to the other
// phone, the other way round. One movement, worked out in envelopes/ways.js. A tap on the way hurries it, closing turns it round.
//
// The paper itself (`children`, in `sheet`) is laid out once, where it will lie open, and only moved from there: nothing is laid out
// anew on the way. The window it's seen through ends at the envelope's foot, so a long paper doesn't hang out of it below.

/** Lies over the foot of the paper in it (its last child). */
export const SoftFoot = () => <i className="nv-soft" aria-hidden="true" />;

const UNITS = 200;
const BASE = [8, 192]; // how wide an envelope is at its foot, unless it says so
const shadeOf = ([a, b] = BASE) => ({ left: `${Math.min(a, 46) / 2}%`, right: `${100 - Math.max(b, 154) / 2}%` });

/** Where an envelope lies in the list, seen from the middle of `rest`, with `wide` its width up here. */
function lying(el, rest, wide) {
  const own = getComputedStyle(el);
  const [w, h] = [parseFloat(own.width), parseFloat(own.height)];
  const r = parseFloat(own.getPropertyValue("--nt-r")) || 0;
  const a = (r * Math.PI) / 180;
  const now = el.getBoundingClientRect();
  // A finger still on it holds it a little smaller: it starts from there.
  const held = now.width / (w * Math.cos(a) + h * Math.abs(Math.sin(a)));
  return { x: now.left + now.width / 2 - rest.x, y: now.top + now.height / 2 - rest.y, k: (held * w) / wide, r };
}
const drawingIn = (place) => place?.el?.querySelector(".nv-art, .nt-letter") ?? null;
/** Whether it lies closed there. */
const shutIn = (place) => Boolean(place?.el?.querySelector(".nv-art"));

/**
 * `kind`, `paper`: which envelope. `shut`: it's closed (else it lay open in the list). `sheet`: the ref of the paper in it. `send`:
 * it was just written and goes; `onSent` says when it's gone. `onShown`: the envelope is gone, what lies under the paper may come. `onOpen`: it's there; closed any
 * sooner, it goes back in. `staysOut()`: the
 * paper goes home on its own (NoteFlight.jsx), not in the envelope.
 */
export default function EnvelopeScene({ kind, paper, look, shut = false, origin = null, sheet, onShown, onOpen, send = false, onSent, staysOut = null, reaction = null, children }) {
  const calm = useState(reducedMotion)[0];
  const [phase, setPhase] = useState(send ? "sending" : calm ? "open" : "opening");
  const made = useMemo(() => envelopeOf(kind, paper), [kind, paper]);
  const settled = endOf(made.act);
  const scene = useRef(null);
  const sight = useRef(null);
  const going = useRef(null);
  const g = useRef(null);
  const out = useRef(calm);
  const bells = useRef({ timers: [], todo: [] });
  const gates = useRef([]);
  const landing = useRef(null);
  const said = useRef({});
  said.current = { onShown, onOpen, onSent };
  const wax = kind === "letter";
  // (Its pictures stay as long as it's up, also once the one in the list is another.)
  const [pictures] = useState(() => picturesOf(kind, paper));
  useEffect(() => hold(kind, paper), [kind, paper]);

  /** `todo`: [[a moment of the way, what to do then], …]; asked again whenever its speed changes. */
  const ring = (todo) => {
    bells.current.timers.forEach(clearTimeout);
    bells.current = { todo, timers: todo.map((one) => setTimeout(() => { one.done = true; one[1](); }, going.current.until(one[0]))) };
  };
  const again = () => ring(bells.current.todo.filter((one) => !one.done));
  const hush = () => ring([]);

  /** Where the window the paper is seen through ends, below the top of its place: at the pocket's foot, or far below if it comes out to the front. */
  const footOf = (h, u, peeks) => {
    if (made.act.way === "front" && !peeks) return h + innerHeight * 1.2;
    const [, y, , high] = made.env.room ?? ROOM;
    return h / 2 + (y + high + 2 - 75) * u;
  };
  /** Held as it was laid out, and measured (`peeks`: the paper stands in it, as in the list): `rest` is the middle of the paper's place on the screen. */
  const takeOff = (peeks = false) => {
    const [s, w, p] = [scene.current, sight.current, sheet.current];
    const box = atRest(s);
    const words = p.querySelector(".reveal-scroll");
    const cut = Boolean(words) && words.scrollHeight > words.clientHeight + 2;
    const u = s.querySelector(".nv-env").offsetWidth / UNITS;
    const [side, over] = [innerWidth, innerHeight * 1.2];
    Object.assign(s.style, { flex: "none", width: `${box.width}px`, height: `${box.height}px` });
    Object.assign(w.style, { position: "absolute", left: `${-side}px`, top: `${-over}px`, width: `${box.width + 2 * side}px`, height: `${over + footOf(box.height, u, peeks)}px`, overflow: "hidden" });
    Object.assign(p.style, { position: "absolute", left: `${side}px`, top: `${over}px`, width: `${box.width}px`, height: `${box.height}px` });
    return { u, cut, w: box.width, h: box.height, act: made.act, rest: { x: box.left + box.width / 2, y: box.top + box.height / 2 }, room: made.env.room ?? ROOM, below: innerHeight - (box.top + box.height / 2) + 122 * u };
  };
  const land = () => {
    hush();
    going.current?.drop();
    going.current = null;
    for (const [node, keys] of [[scene, ["flex", "width", "height"]], [sight, ["position", "left", "top", "width", "height", "overflow"]], [sheet, ["position", "left", "top", "width", "height"]]]) for (const key of keys) if (node.current) node.current.style[key] = "";
    gates.current.splice(0).forEach((one) => one.cancel());
    scene.current?.closest(".nt-gate")?.removeAttribute("data-ajar");
  };
  /** Everything that moves. The paper is before it all once it's lifted out of an envelope that opens towards you. */
  const nodes = () => {
    const s = scene.current;
    const front = made.act.way === "front";
    const list = [
      [s, sceneFrame],
      [sheet.current, paperFrame(g.current.h)],
      ...[...s.querySelectorAll("[data-part]")].map((node) => [node, waxFrame(node.dataset.part) ?? partFrame(made.act, node.dataset.part, g.current.u, (made.parts.find((one) => one.name === node.dataset.part)?.pivot[1] ?? 0) - made.env.hinge[1])]),
    ];
    if (front) list.push([sight.current, (_, q) => ({ zIndex: deep(q.rise > 0 && !q.peek ? 7 : 3), opacity: 1 })]);
    // Where a long one is cut, its foot is softened once the envelope is out from behind it (a mask would have to be moved along).
    const soft = sheet.current.querySelector(".nv-soft");
    const { u, h } = g.current;
    if (soft) soft.hidden = !g.current.cut;
    if (soft && g.current.cut) list.push([soft, ({ scene: at, P }) => ({ opacity: +Math.min(1, Math.max(0, (at.y - 104 * u * at.k - P.y - (h * P.k) / 2) / 70 + 0.4)).toFixed(3) })]);
    const shade = s.querySelector(".nv-shade");
    if (shade) list.push([shade, (_, q) => ({ opacity: +(Math.min(1, q.fly) * (1 - q.fall * 0.6)).toFixed(3), transform: `translate3d(0, ${(q.fly * 14).toFixed(2)}px, 0) scale(${(0.94 + q.fly * 0.06).toFixed(4)}, 1)` })]);
    return list;
  };
  /** The wax is one piece until it breaks, then two halves; the tag hangs from the right one. Pressed on anew (`q.press`), it comes down whole. */
  const waxFrame = (name) => {
    if (name !== "tag" && name !== "wax" && !name.startsWith("half-")) return null;
    const own = partFrame(made.act, name === "tag" ? "half-b" : name === "wax" ? "half-a" : name, g.current.u);
    const breaks = made.act.parts["half-a"]?.x?.[0][0] ?? 0;
    return (poses, q) => {
      const whole = q.act <= breaks || q.press < 1;
      if (name !== "tag" && whole !== (name === "wax")) return { ...own(poses, q), opacity: 0 };
      if (q.press >= 1) return own(poses, q);
      const p = q.press;
      return { transform: `translate3d(0, 0, 0) rotate(0deg) scale(${(1.75 - 0.75 * p * p).toFixed(4)})`, opacity: Math.min(1, p * 2.4) };
    };
  };
  const gate = (ms, at) => gateway(scene.current, ms, at, 14);

  // Off the table (or up from below), and open.
  useLayoutEffect(() => {
    if (phase !== "opening") return undefined;
    const m = takeOff(!shut);
    const el = drawingIn(origin);
    const from = el ? lying(el, m.rest, m.u * UNITS) : null;
    g.current = { ...stagingOf({ ...m, from: from ?? { x: 0, y: innerHeight * 0.46, k: 0.86, r: 0 }, far: !from }), rest: m.rest };
    const s = el ? ajar(el) : 0;
    lift(origin);
    const way = shut ? opening(g.current) : reopening(g.current, { settled });
    // A letter's words come to rest line by line on the page as it grows (those that can be seen; `data-settle`).
    const words = shut && wax ? [...sheet.current.querySelectorAll("[data-settle]")].filter((node) => node.offsetTop < m.h) : [];
    const begin = way.free - 130;
    const extra = words.map((node, i) => [node, (_, q) => {
      const p = Math.min(1, Math.max(0, (q.act * 1000 - begin - Math.min(i, 6) * 46) / 340));
      const e = 1 - (1 - p) ** 3;
      return { opacity: +e.toFixed(3), transform: `translate3d(0, ${((1 - e) * 9).toFixed(2)}px, 0)` };
    }]);
    going.current = run(g.current, [...nodes(), ...extra], way);
    gates.current = gate(440, (t) => s * (1 - Math.min(1, t / 440) ** 0.6));
    let alive = true;
    const arrive = () => {
      if (!alive || leaving.current) return;
      alive = false;
      setPhase("open");
    };
    landing.current = (it) => it.finished.then(() => going.current === it && arrive()).catch(() => {});
    landing.current(going.current);
    const shown = () => said.current.onShown?.();
    ring([...(shut ? [[wax ? 110 : 150, () => haptic(wax ? "medium" : "light")]] : []), [way.gone, shown]]);
    // Never stuck on its way (a background tab): it's simply there.
    const safety = setTimeout(() => { shown(); arrive(); }, way.ms + 2600);
    return () => {
      alive = false;
      clearTimeout(safety);
    };
  }, [phase === "opening"]); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    if (phase !== "open") return;
    land();
    out.current = true;
    said.current.onShown?.();
    said.current.onOpen?.();
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => {
    bells.current.timers.forEach(clearTimeout);
    putBack(origin);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Off it goes.
  useLayoutEffect(() => {
    if (phase !== "sending") return undefined;
    const m = takeOff();
    g.current = { ...stagingOf({ ...m }), rest: m.rest };
    const way = sendingOff(g.current, { wax });
    going.current = run(g.current, nodes(), way);
    ring([[way.pressed, () => haptic(wax ? "medium" : "light")], [way.ms, () => said.current.onSent?.()]]);
    return undefined;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Home.
  const leaving = useRef(false);
  const [homeward, setHomeward] = useState(null);
  const [closed, setClosed] = useState(shut || send); // how it's dressed: closed, its stickers are on the outside
  useLeaving((pull) => {
    if (leaving.current || calm) return 0;
    const to = homeOf(origin, scene.current);
    const el = drawingIn(to);
    const pulled = pull?.y ?? 0;
    if (!out.current && going.current) {
      // Not out yet: back into the envelope the way it came, from where it is.
      leaving.current = true;
      const [was, now] = [g.current.from, going.current.now().q];
      const from = el ? lying(el, { ...g.current.rest, y: g.current.rest.y + pulled }, g.current.u * UNITS) : { ...was, y: was.y - pulled };
      g.current.from = from;
      // (The end of an opening is all softness: the way back through it is quicker, or nothing would seem to happen.)
      going.current = going.current.turn(going.current.at().t > going.current.way.gone ? 3 : 1.75, { back: true, slip: (was.y - from.y) * (1 - now.fly), thrown: pull?.v ?? 0 });
      hush();
      const s = el ? ajar(el) : 0;
      if (s) gates.current.push(...gate(going.current.way.ms, (t) => s * Math.min(1, t / going.current.way.ms) ** 2));
      going.current.finished.then(arrived).catch(() => {});
      return { ms: going.current.way.ms + 40, clear: [0, Math.max(200, going.current.way.ms * 0.8)], held: true };
    }
    if (staysOut?.()) return 0;
    leaving.current = true;
    const back = shutIn(to);
    const ground = takeOff(!back);
    g.current = { ...stagingOf(ground), rest: ground.rest };
    const from = el ? lying(el, { ...g.current.rest, y: g.current.rest.y + pulled }, g.current.u * UNITS) : null;
    Object.assign(g.current, { from: from ?? { x: 0, y: innerHeight * 0.34, k: 0.9, r: 0 }, far: !from });
    rollBack(sheet.current.querySelector(".reveal-scroll"), 260);
    const way = back ? homeShut(g.current, { wax }) : homeOpen(g.current, { settled });
    setClosed(back);
    setHomeward({ way, pull, s: el ? ajar(el) : 0 });
    setPhase("home");
    return { ms: way.ms + 50, clear: [way.ms * 0.3, way.ms * 0.6], held: true };
  });
  /** There, the one in the list takes over: the same drawing, on the same spot, in the same frame. */
  const arrived = () => {
    if (scene.current) scene.current.style.visibility = "hidden";
    putBack(origin);
  };
  useLayoutEffect(() => {
    if (!homeward) return undefined;
    const { way, pull, s } = homeward;
    going.current = run(g.current, nodes(), way, { thrown: pull?.v ?? 0 });
    if (pull?.v) going.current.goOn();
    if (s) gates.current.push(...gate(way.ms, (t) => s * Math.min(1, t / way.ms) ** 3));
    ring(way.pressed ? [[way.pressed, () => haptic("light")]] : []);
    going.current.finished.then(arrived).catch(() => {});
    return undefined;
  }, [homeward]); // eslint-disable-line react-hooks/exhaustive-deps

  const flying = phase !== "open";
  const { className, ...colours } = coloursOf(kind, paper);
  const hurry = () => {
    if (leaving.current || !going.current) return;
    going.current = going.current.turn(2.5);
    landing.current?.(going.current);
    again();
  };
  return (
    <div ref={scene} className="nv-scene" data-phase={phase} data-air={flying || undefined} data-kind={kind} onClick={phase === "opening" ? hurry : undefined}>
      <div className={`nv-env ${className}`} {...colours} aria-hidden="true">
        {flying && (
          <>
            <span className="nv-shade" style={shadeOf(made.env.base)} />
            <EnvelopeLayers made={made} look={look} pictures={pictures} sealed={wax && closed} outside={closed} reaction={reaction} />
          </>
        )}
      </div>
      <div ref={sight} className="nv-sight">
        {children}
      </div>
    </div>
  );
}
