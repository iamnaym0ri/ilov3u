// The pet on the screen: it lives over the app's five main pages, on the upper edge of the tab bar (in the chat: of the writing
// row), or on a card somebody put it on. One layer for the whole app, mounted once, so it keeps its place across the tabs.
// What it does is live/life.js, how it looks body/draw.js, how it's cared for lib/pet.js. This file is the way between them and
// the fingers: a tap opens the small round choice, a finger over it strokes it, a held finger picks it up.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router";
import { haptic } from "../../lib/native.js";
import { still } from "../../shared/edit/motion.js";
import { watchCover } from "../companions/engine/cover.js";
import { collarOf, stateWords, tagText } from "../../lib/pet.js";
import { breedOf } from "./body/breeds.js";
import { IDLES } from "./live/idle.js";
import { Life } from "./live/life.js";
import { lowered, onLedge } from "./live/places.js";
import { ledgeUnder, measureRoom, writing } from "./live/room.js";
import { View } from "./live/View.js";
import PetMenu from "./PetMenu.jsx";
import { breedWords } from "./words.js";
import { onAsk, openPet, petHere, setPetHere, useCare, usePetHere } from "./usePet.js";
import "./pet.css";

/** The five main pages; on every other one (a letter, the settings, a game, the drawing page) it isn't in the way. */
const PLACES = /^\/world(\/(chat|mail|notes|letters|play|me))?\/?$/;
export const petScale = () => (innerWidth < 380 ? 0.66 : 0.72);

export default function PetLayer({ pet, cares, how, name, collar }) {
  const { pathname } = useLocation();
  const here = usePetHere();
  const care = useCare();
  const shown = PLACES.test(pathname) && !here.basket && how && !how.gone;
  const refs = { layer: useRef(null), back: useRef(null), front: useRef(null), canvas: useRef(null), hit: useRef(null), dot: useRef(null) };
  const kept = useRef(null); // { life, view }
  const [menu, setMenu] = useState(null);
  const [play, setPlay] = useState(null); // "ball" | "laser" | "feather"
  const latest = useRef({});
  latest.current = { pet, cares, how, name, collar, care, menu, play, setMenu, setPlay };

  // ---------- its life begins, and ends with the layer ----------
  useEffect(() => {
    if (!shown) return undefined;
    const scale = petScale();
    const was = petHere();
    const life = new Life(breedOf(pet.breed), { scale, calmly: still(), x: (was.x ?? 0.7) * innerWidth, say: (what, more) => said(what, more) });
    const view = new View({ life, back: refs.back.current, front: refs.front.current, canvas: refs.canvas.current, hit: refs.hit.current, look: { collar: collarOf(collar), tag: tagText(name), font: getComputedStyle(document.body).fontFamily } });
    kept.current = { life, view, page: false, ledge: null, came: performance.now() };
    if (import.meta.env.DEV) window.petLab = { life, view, care, set: setPlay, idles: IDLES };
    life.stays = Boolean(was.stays);
    view.ticker.block("starting");

    /**
     * What's on the page now, and whether it's in the way of it. `why`: "now" a new page, before it's seen; "scroll" one has just
     * come to an end; "content" something on it has changed: for that it doesn't get up again and again.
     */
    const measure = (why = "content") => {
      const one = kept.current;
      if (!one) return;
      const room = measureRoom();
      one.looked = performance.now();
      if (one.ledge) {
        const r = one.ledge.el.isConnected ? one.ledge.el.getBoundingClientRect() : null;
        const same = r && r.width && Math.abs(r.top + scrollY - one.ledge.top) < 3;
        const seen = r && r.top > room.top + 30 && r.top < room.floor - 20;
        if (!same || !seen || room.shut) return void toGround(room, !same || !seen);
        const [x0, x1] = life.room.ledge;
        life.room = onLedge(lowered(room, scrollY), { el: one.ledge.el, y: one.ledge.top, x0, x1 });
      } else life.room = room;
      if (room.shut) life.leave();
      else if (why === "now") {
        view.last = {};
        life.settle();
      } else if (life.job === "idle" && (life.misplaced || (life.aside && !life.bed && life.find()))) {
        const rest = why === "content" && one.looked - one.came > 2500 ? one.moved + 8000 - one.looked : 0;
        if (rest > 0) later(rest);
        else {
          one.moved = one.looked;
          // (A page that has just come may still be filling: until then it's simply put where there's room.)
          if (life.calmly || one.looked - one.came < 400) life.settle();
          else life.next();
        }
      }
      if (why === "scroll") later(1200); // (what has only come with it: a picture, a card that slides in)
      if (!view.ticker.running) view.paint();
    };
    /** From a card back to the ground: it hops down, or, when the card has gone, comes in from the side. */
    const toGround = (room, lost) => {
      life.unmount(room);
      if (lost) {
        const left = life.x < room.width / 2;
        life.x = left ? -60 : room.width + 60;
        life.y = room.floor;
        life.run("come", life.constructor.back(life, left));
      } else life.hopDown();
    };
    const onPage = (on) => {
      kept.current.page = on;
      refs.layer.current.toggleAttribute("data-page", on);
      view.last = {};
    };
    // How it gets onto a card (from there on it belongs to the page and scrolls with it), and off again: by how much what it
    // counts in moves (px), null when that edge isn't where it was any more.
    life.page = {
      on(edge) {
        const one = kept.current;
        const by = one.page ? 0 : scrollY;
        const top = edge.y + by;
        if (!edge.el.isConnected || Math.abs(edge.el.getBoundingClientRect().top + scrollY - top) > 3) return null;
        one.ledge = { el: edge.el, top };
        onPage(true);
        return by;
      },
      off(room = measureRoom()) {
        kept.current.ledge = null;
        onPage(false);
        return { by: scrollY, room };
      },
    };
    /** A new page: looked at before it's first seen, and again when it has settled. */
    let settling = [];
    const arrive = () => {
      settling.forEach(clearTimeout);
      kept.current.came = performance.now();
      measure("now");
      settling = [120, 600, 1400].map((ms) => setTimeout(measure, ms));
    };
    Object.assign(kept.current, { arrive, moved: 0 });
    arrive();
    view.paint();
    view.ticker.block("starting", false);

    // ---------- the page around it ----------
    let timer = 0;
    let content = null;
    const soon = (ms = 560) => {
      clearTimeout(timer);
      timer = setTimeout(measure, ms, "scroll");
    };
    let due = 0;
    const later = (ms) => {
      if (content && due <= performance.now() + ms) return;
      clearTimeout(content);
      due = performance.now() + ms;
      content = setTimeout(() => ((content = null), measure()), ms);
    };
    const scrolled = (event) => {
      if (refs.layer.current?.contains(event.target)) return;
      if (latest.current.menu) setMenu(null);
      soon();
    };
    const typed = () => {
      // (Focus goes from one field to the next: ask again a moment later.)
      if (writing()) life.room.shut || ((life.room = { ...life.room, shut: true }), kept.current.ledge ? measure("scroll") : life.leave());
      soon(320);
    };
    const hidden = () => {
      view.ticker.block("hidden", document.hidden);
      setPetHere({ x: life.x / innerWidth, stays: life.stays });
    };
    const resized = () => soon(180);
    addEventListener("scroll", scrolled, { capture: true, passive: true });
    addEventListener("resize", resized);
    visualViewport?.addEventListener("resize", resized);
    document.addEventListener("focusin", typed);
    document.addEventListener("focusout", typed);
    document.addEventListener("visibilitychange", hidden);
    // (A page that changes all the time is looked at now and then, not all the time.)
    const changes = new MutationObserver(() => later(Math.max(600, kept.current.looked + 4000 - performance.now())));
    const main = document.getElementById("world-main");
    if (main) changes.observe(main, { childList: true, subtree: true });
    const uncover = watchCover((on) => {
      view.ticker.block("covered", on);
      refs.layer.current?.toggleAttribute("data-covered", on);
      if (on) setMenu(null), setPlay(null);
    }, () => refs.layer.current);
    const unasked = onAsk((what, more) => doIt(what, more));
    hidden();
    return () => {
      setPetHere({ x: life.x / innerWidth, stays: life.stays });
      clearTimeout(timer);
      clearTimeout(content);
      settling.forEach(clearTimeout);
      removeEventListener("scroll", scrolled, { capture: true });
      removeEventListener("resize", resized);
      visualViewport?.removeEventListener("resize", resized);
      document.removeEventListener("focusin", typed);
      document.removeEventListener("focusout", typed);
      document.removeEventListener("visibilitychange", hidden);
      changes.disconnect();
      uncover();
      unasked();
      view.stop();
      kept.current = null;
      setMenu(null);
      setPlay(null);
    };
  }, [shown, pet.id, pet.breed]); // eslint-disable-line react-hooks/exhaustive-deps

  const first = useRef(pathname);
  useLayoutEffect(() => {
    if (first.current === pathname) return;
    first.current = pathname;
    const one = kept.current;
    if (!one) return;
    if (one.ledge) one.life.unmount();
    one.arrive();
  }, [pathname]);

  useEffect(() => {
    kept.current?.life.setHow({ ...how, settled: !kept.current.life.how });
  }, [how, shown]);
  useEffect(() => {
    const view = kept.current?.view;
    if (!view) return;
    view.look = { ...view.look, collar: collarOf(collar), tag: tagText(name) };
    view.paint();
  }, [collar, name]);
  useEffect(() => {
    if (kept.current) kept.current.life.menu = Boolean(menu);
  }, [menu]);

  // ---------- what happens to it ----------
  function said(what, more) {
    const { care: save, setPlay: set } = latest.current;
    if (what === "landed" || what === "sat") haptic("light");
    if (what === "purr" || what === "tick") haptic("selection");
    if (what === "stroked" && more.long > 0.8) {
      save("stroked");
      heart();
    }
    if (what === "caught") {
      haptic("light");
      if (more.throws === 1) save("played");
    }
    if (what === "ate") heart();
    if (what === "over") set(null);
  }
  /** One small heart, once. */
  function heart() {
    const one = kept.current;
    if (!one || still()) return;
    const node = document.createElement("i");
    node.className = "pt-heart";
    node.innerHTML = `<svg viewBox="0 0 24 23" width="18" height="17"><path d="M12 20.5S3 14.7 3 8.600A4.900 4.900 0 0 1 12 6.200a4.900 4.900 0 0 1 9 2.400c0 6.100-9 11.900-9 11.900Z"/></svg>`;
    node.style.left = `${one.life.x + one.life.dir * 12}px`;
    node.style.top = `${one.life.y - 74}px`;
    node.addEventListener("animationend", () => node.remove());
    refs.layer.current?.append(node);
  }
  function doIt(what, more) {
    const one = kept.current;
    const { care: save, pet: who } = latest.current;
    if (!one) return;
    const { life } = one;
    setMenu(null);
    life.touched(more?.x ?? life.touchedX);
    if (what === "fed") life.feed(!save("fed"));
    if (what === "water") life.water(!save("water"));
    if (what === "sit") life.sit();
    if (what === "come") life.come(more?.x);
    if (what === "stroke") (life.stroke(life.x + life.dir * 10, life.y - 34), save("stroked"));
    if (what === "play") {
      const toy = who.species === "dog" ? "ball" : "laser";
      if (life.low || life.weak) return void life.tapped(); // it has no strength for that now
      setPlay(toy);
      life.startPlay(toy);
    }
    if (what === "sit" || what === "come") setPetHere({ stays: life.stays });
  }
  function toy(kind) {
    setPlay(kind);
    kept.current?.life.startPlay(kind);
  }
  function endPlay() {
    kept.current?.life.endPlay();
    setPlay(null);
  }

  // ---------- fingers ----------
  const touch = useRef(null);
  const down = (event) => {
    const one = kept.current;
    if (!one || (event.button ?? 0) > 0) return;
    const at = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture?.(event.pointerId);
    clearTimeout(touch.current?.timer);
    touch.current = { at, moved: false, held: false };
    touch.current.timer = setTimeout(() => {
      const t = touch.current;
      if (!t || t.moved) return;
      t.held = true;
      haptic("medium");
      setMenu(null);
      if (latest.current.play) endPlay();
      if (one.page) one.life.unmount(); // from a card into the hand
      one.life.pickUp(at.x, at.y);
      one.view.last = {};
    }, 330);
  };
  const move = (event) => {
    const t = touch.current;
    const one = kept.current;
    if (!t || !one) return;
    const [x, y] = [event.clientX, event.clientY];
    if (t.held) return one.life.carry(x, y);
    if (!t.moved && Math.hypot(x - t.at.x, y - t.at.y) < 4) return undefined;
    t.moved = true;
    clearTimeout(t.timer);
    const py = one.page ? y + scrollY : y;
    if (Math.abs(x - one.life.x) < 62 && Math.abs(py - (one.life.y - 34)) < 62) one.life.stroke(x, py);
    return undefined;
  };
  const up = (event) => {
    const t = touch.current;
    touch.current = t ? { ...t, over: performance.now(), held: false, was: t.held || t.moved } : null;
    clearTimeout(t?.timer);
    const one = kept.current;
    if (!t?.held || !one) return;
    const { life } = one;
    life.touched(event.clientX);
    const ledge = ledgeUnder(life.x, life.y, life.room);
    if (ledge) life.byHand = life.mount(ledge);
    life.putDown(life.room.floor);
    one.view.last = {};
  };
  const tap = () => {
    if (touch.current?.was && performance.now() - touch.current.over < 500) return;
    const one = kept.current;
    if (!one) return;
    haptic("light");
    one.life.touched(one.life.x);
    if (menu || play) return void setMenu(null);
    one.life.tapped();
    setMenu({ x: one.life.x, y: one.life.y - (one.page ? scrollY : 0), stays: one.life.stays });
  };

  // ---------- the ball, the dot, the feather ----------
  const aim = useRef(null);
  const catcher = {
    onPointerDown: (event) => {
      event.currentTarget.setPointerCapture?.(event.pointerId);
      const one = kept.current;
      if (!one) return;
      const [x, y] = [event.clientX, event.clientY];
      const { life } = one;
      aim.current = { x, y, t: performance.now(), path: [[x, y, performance.now()]] };
      if (play === "ball") {
        const b = life.toys.ball;
        if (!b || b.held === "pet" || !b.want) return void (aim.current = null);
        Object.assign(b, { held: "finger", vx: 0, vy: 0 });
      } else if (play === "laser") Object.assign((life.toys.dot ??= {}), { x, y: y - 26, on: true, fast: false });
      else life.toys.feather = { x, y, px: x, py: y + 40, long: 62, vx: 0, vy: 0, spin: 0 };
    },
    onPointerMove: (event) => {
      const a = aim.current;
      const one = kept.current;
      if (!a || !one) return;
      const [x, y, t] = [event.clientX, event.clientY, performance.now()];
      a.path = [...a.path.filter(([, , at]) => t - at < 90), [x, y, t]];
      const { life } = one;
      if (play === "laser" && life.toys.dot) {
        const [ox, oy, ot] = a.path[0];
        Object.assign(life.toys.dot, { x, y: Math.min(y - 26, life.room.floor - 4), fast: Math.hypot(x - ox, y - oy) / Math.max(16, t - ot) > 0.55 });
      } else if (play === "feather" && life.toys.feather) Object.assign(life.toys.feather, { x, y });
      else if (life.toys.ball?.held === "finger") Object.assign(life.toys.ball, { x, y: Math.min(y, life.room.floor - 8) });
    },
    onPointerUp: () => {
      const a = aim.current;
      const one = kept.current;
      aim.current = null;
      if (!a || !one) return;
      const { life } = one;
      if (play === "laser" && life.toys.dot) life.toys.dot.on = life.toys.dot.fast = false;
      if (play === "feather") life.toys.feather = null;
      const b = life.toys.ball;
      if (play === "ball" && b?.held === "finger") {
        const [first, last] = [a.path[0], a.path.at(-1)];
        const ms = Math.max(16, last[2] - first[2]);
        const top = (v, most) => Math.max(-most, Math.min(most, v));
        b.held = null;
        b.vx = top(((last[0] - first[0]) / ms) * 1000 * 0.8, 1100);
        b.vy = top(((last[1] - first[1]) / ms) * 1000 * 0.8, 1100);
        if (Math.hypot(b.vx, b.vy) > 60 || Math.abs(b.x - life.x) > 80) b.thrown = 1;
        haptic("light");
      }
    },
  };
  catcher.onPointerCancel = catcher.onPointerUp;

  if (!shown) return null;
  const words = `${name}, your ${breedWords(pet)}, ${stateWords(how)}`;
  return createPortal(
    <div ref={refs.layer} className="pt-layer" data-companion-stage="" data-play={play ?? undefined}>
      <div ref={refs.back} className="pt-toys" aria-hidden="true" />
      <canvas ref={refs.canvas} className="pt-body" aria-hidden="true" />
      <div ref={refs.front} className="pt-toys" aria-hidden="true" />
      <button ref={refs.hit} type="button" className="pt-hit" aria-label={words} aria-description="double tap to feed it, give it water, stroke it, play, or tell it to sit." aria-haspopup="menu" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClick={tap} />
      {play && (
        <>
          <div className="pt-catch" data-pt-toy={play} aria-hidden="true" {...catcher} />
          <div className="pt-pill" role="group" aria-label="playing">
            {play === "ball" ? <span>flick the ball</span> : ["laser", "feather"].map((kind) => (
              <button key={kind} type="button" aria-pressed={play === kind} onClick={() => play !== kind && toy(kind)}>
                {kind}
              </button>
            ))}
            <button type="button" className="pt-pill__done" onClick={endPlay}>
              done
            </button>
          </div>
        </>
      )}
      {menu && <PetMenu at={menu} pet={pet} how={how} onPick={(what) => (what === "card" ? (setMenu(null), openPet("care")) : doIt(what))} onClose={() => setMenu(null)} />}
    </div>,
    document.body,
  );
}
