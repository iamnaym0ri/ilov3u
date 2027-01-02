// The pet on the screen: it lives over the app's five main pages, on the upper edge of the tab bar (in the chat: of the writing
// row), or on a card somebody put it on. One layer for the whole app, mounted once, so it keeps its place across the tabs.
// What it does is live/life.js, how it looks body/draw.js, how it's cared for lib/pet.js. This file is the way between them and
// the fingers: a tap opens the small round choice, a finger over it strokes it, a held finger picks it up.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router";
import { APP_TABS, tabOf } from "../../lib/appLinks.js";
import { haptic } from "../../lib/native.js";
import { still } from "../../shared/edit/motion.js";
import { gliding } from "../../shared/glide.js";
import { watchCover } from "../companions/engine/cover.js";
import { collarOf, stateWords, tagText } from "../../lib/pet.js";
import { shine } from "./glint.js";
import { heartUp } from "./hearts.js";
import { breedOf } from "./body/breeds.js";
import { IDLES } from "./live/idle.js";
import { Life } from "./live/life.js";
import { lowered, onLedge } from "./live/places.js";
import { isTap, lie, press, thingAt } from "./live/page.js";
import { listenForCalls } from "./live/callTap.js";
import { takeBack } from "./live/takeBack.js";
import { landsOn } from "./live/going.js";
import { measureRoom, writing } from "./live/room.js";
import { View } from "./live/View.js";
import PetMenu from "./PetMenu.jsx";
import { breedWords } from "./words.js";
import { CallBubble, Lost, Shout, TwoTaps } from "./CallBubble.jsx";
import { onPetTwo, usePetTwo } from "../../lib/usePetTwo.js";
import { useNames } from "../../lib/account.js";
import { onAsk, openPet, petHere, setPetHere, tellPetAway, useCare, usePetHere } from "./usePet.js";
import "./pet.css";

/** The five main pages; on every other one (a letter, the settings, a game, the drawing page) it isn't in the way. */
const PLACES = /^\/world(\/(chat|mail|notes|letters|play|me))?\/?$/;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const placeOf = (path) => APP_TABS.findIndex((one) => one.key === tabOf(path));
/** The page under it has changed, not the ground it stands on: so long (ms) it goes on with what it's doing before it minds. */
const MINDS = 1900;
/** A finger that has rested on it so long (ms) means it, whichever way it moves then; before that, up or down is a scroll. */
const RESTS = 170;
/** The bubble stays at least so long (ms): a name has to be read. And a call of mine counts so long for where it comes to. */
const CALLED = 1700;
const MINE = 6000;
/** Called while something lies over the page: so long it still comes when that's closed. And so often it's said what two taps are. */
const AFTER = 60_000;
const TAUGHT = 3;
const mine = (t, x, y) => performance.now() - t.since > RESTS || Math.abs(x - t.at.x) > Math.abs(y - t.at.y) * 0.9;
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
  // One pet for two: with whom it is now, and who's calling it (lib/usePetTwo.js). Alone in the app it's always here.
  const two = usePetTwo({ pet, cares, on: Boolean(how && !how.gone) });
  const partner = useNames().data?.partner ?? "your partner";
  const [cry, setCry] = useState(null); // the bubble: { at, way, top, leaves }
  const [shout, setShout] = useState(null); // its name from under a finger: { x, y, way, n, partner }
  const [hint, setHint] = useState(null); // what two taps are: { x, y, n }
  latest.current = { pet, cares, how, name, collar, care, menu, play, setMenu, setPlay, two, partner };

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
     * come to an end, or the page has changed its height, or a sheet has gone; "content" something on it has changed: for that it
     * doesn't get up again and again.
     */
    const measure = (why = "content") => {
      const one = kept.current;
      if (!one) return;
      const room = measureRoom();
      one.looked = performance.now();
      if (life.elsewhere) return void (life.room = room);
      if (one.ledge) {
        const { ledge } = one;
        const r = ledge.el.isConnected ? ledge.el.getBoundingClientRect() : null;
        const y = r?.width ? r.top + ledge.off : ledge.top - scrollY;
        const there = y > room.top + 30 && y < room.floor - 20;
        if (!there || room.shut || !r?.width || life.x < r.left + 4 || life.x > r.right - 4) return void toGround(room, !there);
        // (A card that has moved takes it along: softly, or with a hop.)
        const by = y + scrollY - ledge.top;
        ledge.top += by;
        ledge.left = r.left;
        const edge = room.ledges.find((it) => it.el === ledge.el);
        const [x0, x1] = edge ? [edge.x0, edge.x1] : life.room.ledge;
        life.room = onLedge(lowered(room, scrollY), { el: ledge.el, y: ledge.top, x0, x1 });
        if (Math.abs(by) > 14 && !life.air && !life.calmly) life.hopAlong();
      } else life.room = room;
      if (room.shut) life.leave();
      else if (why === "now") {
        view.last = {};
        life.settle();
      } else if (life.job === "idle" && ((life.misplaced && (life.careful || life.visit == null)) || life.peeksBadly || (life.aside && !life.bed && life.find()))) {
        const rest = Math.max(why === "content" && one.looked - one.came > 2500 ? one.moved + 3000 - one.looked : 0, (one.minds ?? 0) - one.looked);
        if (rest > 0) later(rest);
        else {
          one.moved = one.looked;
          // (A page that has just come may still be filling: until then it's simply put where there's room.)
          if (life.calmly || one.looked - one.came < 400) life.settle();
          else life.next();
        }
      }
      stand();
      if (why === "scroll") later(1200); // (what has only come with it: a picture, a card that slides in)
      if (!view.ticker.running) view.paint();
    };
    /** From a card back to the ground: it hops down, or, when the card has gone, comes in from the side. */
    const toGround = (room, lost) => {
      life.unmount(room);
      if (lost) life.comeIn();
      else life.hopDown();
    };
    const onPage = (on) => {
      kept.current.page = on;
      refs.layer.current?.toggleAttribute("data-page", on);
      view.last = {};
    };
    // How it gets onto a card (from there on it belongs to the page and scrolls with it), and off again: by how much what it
    // counts in moves (px), null when that edge isn't where it was any more.
    life.page = {
      on(edge) {
        const one = kept.current;
        const by = one.page ? 0 : scrollY;
        const top = edge.y + by;
        if (!edge.el.isConnected || Math.abs(edge.el.getBoundingClientRect().top + edge.off + scrollY - top) > 3) return null;
        one.ledge = { el: edge.el, top, off: edge.off, left: edge.el.getBoundingClientRect().left };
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
    /**
     * Another section came in over the same bar. On the bar it stays as it is, in the middle of whatever it does; in the chat the
     * writing row lifts it up, softly (life.js). A card has gone with its page, and it with the card: it comes back along the bar,
     * from the side they went to. `way`: 1 when the new page came from the right.
     */
    const cross = (way) => {
      const one = kept.current;
      if (life.elsewhere) return void arrive();
      if (life.calmly && one.ledge) {
        life.unmount();
        return arrive();
      }
      settling.forEach(clearTimeout);
      clearTimeout(timer);
      clearTimeout(content);
      content = null;
      moved = false;
      from = [scrollY, 0];
      one.came = performance.now();
      one.minds = one.came + MINDS;
      const room = measureRoom();
      if (one.ledge) {
        life.unmount(room);
        if (!room.shut) life.comeIn(way);
      } else life.room = room;
      if (room.shut) life.leave();
      settling = [350, 1000, MINDS + 100].map((ms) => setTimeout(measure, ms));
      return undefined;
    };
    // ---------- with the other one, or here (live/visit.js) ----------
    const shows = (on) => {
      refs.layer.current?.toggleAttribute("data-elsewhere", !on);
      view.ticker.block("elsewhere", !on);
      view.last = {};
      if (on) view.wake();
    };
    let over = 0;
    /** It is where it's said to be: else it sets off. (Never while a section comes in, and never out of somebody's hand.) */
    const stand = (again = 20) => {
      clearTimeout(over);
      const one = kept.current;
      if (!one) return;
      const { two: now } = latest.current;
      // (Whatever else it still does, a stroke, a bowl, a landing: after that it goes.)
      life.off = now.here ? null : { way: now.way };
      const away = life.elsewhere || life.job === "over";
      if (now.here !== away) return;
      if (life.held || (gliding() && again)) return void (over = setTimeout(stand, 120, again - 1));
      // (Somebody writes: there's no room for it now. As soon as there is, it comes.)
      if (now.here && life.elsewhere && writing()) return;
      if (!now.here) {
        setMenu(null);
        setPlay(null);
        const by = one.theirs && performance.now() - one.theirs.t < 3000 ? one.theirs : null;
        life.goesOver(now.way || by?.way || 0, Boolean(by));
        view.wake();
        return;
      }
      const at = one.mine && performance.now() - one.mine.t < MINE ? one.mine : null;
      one.mine = null;
      if (life.elsewhere) life.room = measureRoom();
      shows(true);
      const told = now.both && one.told && performance.now() - one.told.t < 3000 ? one.told.x : null;
      life.comesBack(now.way || at?.way || 0, at && { x: at.x, y: at.y }, told);
      if (at?.then) setTimeout(() => kept.current === one && at.then(), life.low ? 2600 : 1500);
      view.wake();
    };
    Object.assign(kept.current, { arrive, cross, stand, shows, moved: 0 });
    if (!latest.current.two.here) (life.room = measureRoom()), life.isElsewhere(), shows(false);
    arrive();
    view.paint();
    view.ticker.block("starting", false);

    // ---------- the page around it ----------
    let timer = 0;
    let content = null;
    const soon = (ms = 400) => {
      clearTimeout(timer);
      timer = setTimeout(quiet, ms);
    };
    /** Not while the cards are still on their way: twice in the same place, then it looks. */
    let lay = "";
    let moved = false; // the page itself, not a list in it
    const quiet = (again = 8) => {
      const now = lie();
      if (now === lay || !again) return void (moved && life.leafed(), (moved = false), (timer = 0), measure("scroll"));
      lay = now;
      timer = setTimeout(quiet, 160, again - 1);
    };
    let due = 0;
    const later = (ms) => {
      if (content && due <= performance.now() + ms) return;
      clearTimeout(content);
      due = performance.now() + ms;
      content = setTimeout(() => ((content = null), measure()), ms);
    };
    // ---------- two taps anywhere: it's called (live/callTap.js, live/call.js) ----------
    /** It's on this screen, and nothing keeps it from coming. */
    const able = () => {
      const one = kept.current;
      return Boolean(one && latest.current.two.here && !one.covered && !life.held && !life.room.shut && life.job !== "away" && !latest.current.menu && !latest.current.play);
    };
    let bell = 0;
    const summon = ({ x, y }, again = 12) => {
      clearTimeout(bell);
      if (!able()) return;
      // (A page that's still on its way in isn't asked where anything is. And has it moved since it was looked at, it's looked at now.)
      if (gliding() && again) return void (bell = setTimeout(summon, 90, { x, y }, again - 1));
      const come = () => {
        if (!able() || life.elsewhere) return;
        life.call(x, y + (kept.current.page ? scrollY : 0));
        view.wake();
      };
      if (!timer && !moved) return come();
      life.rig.notice?.("call");
      view.wake();
      clearTimeout(timer);
      timer = 0;
      bell = setTimeout(() => (moved = false, measure("scroll"), come()), 40);
    };
    const comesAfter = () => {
      const { after } = kept.current ?? {};
      if (!after || kept.current.covered) return;
      kept.current.after = null;
      if (performance.now() - after.t < AFTER) summon(after);
    };
    const calls = listenForCalls({
      here: able,
      call: (at, { card, opened, stays, step }) => {
        const one = kept.current;
        if (!one || (one.covered && !opened)) return;
        const { two: now } = latest.current;
        haptic("light");
        now.call({ x: at.x / innerWidth, y: at.y / innerHeight });
        const taught = petHere().seen?.twice ?? 0;
        if (card && !stays && taught < TAUGHT) {
          setPetHere({ seen: { ...petHere().seen, twice: taught + 1 } });
          setHint({ ...at, n: Date.now() });
        }
        if (now.here && opened) {
          // (What its first tap has opened goes again, or, if it stays, the pet comes as soon as that's closed.)
          one.after = { ...at, t: performance.now() };
          return stays ? undefined : takeBack(() => refs.layer.current, step, (gone) => setTimeout(comesAfter, gone ? 60 : 0));
        }
        if (now.here) return summon(at);
        // (It's over there: its name goes out to that side, and it comes to where this finger was.)
        one.mine = { ...at, way: now.way, t: performance.now() };
        return setShout({ ...at, way: now.way, n: Date.now() });
      },
    });
    // Wherever a finger comes down on the page, it looks there, and a moment longer. (A scroll is a finger, too.)
    let glanced = 0;
    const sees = (event) => {
      const first = event.type === "pointerdown";
      if (refs.layer.current?.contains(event.target) || (!first && event.timeStamp - glanced < 60)) return;
      glanced = event.timeStamp;
      const at = event.touches?.[0] ?? event;
      life.sees(at.clientX, at.clientY + (kept.current.page ? scrollY : 0), first, calls.again);
      if (first) view.wake();
    };
    addEventListener("pointerdown", sees, { capture: true, passive: true });
    addEventListener("touchmove", sees, { capture: true, passive: true });
    let from = [scrollY, 0];
    const scrolled = (event) => {
      if (refs.layer.current?.contains(event.target)) return;
      const one = kept.current;
      if (event.target === document) {
        // (The page goes past it, or it rides along on a card: its ears and its tail notice.)
        const speed = clamp(((scrollY - from[0]) / Math.max(8, event.timeStamp - from[1])) * 1000, -2400, 2400);
        if (performance.now() < one.came + 700) return; // (a page that goes to where it was left: nobody scrolls)
        if (Math.abs(speed) > 300 && event.timeStamp - from[1] < 200 && !life.calmly) life.rig.notice?.("scroll", { x: 0, y: speed / 2400, hard: Math.abs(speed) / 2400, rides: one.page });
        from = [scrollY, event.timeStamp];
      }
      if (latest.current.menu) setMenu(null);
      // A list of its own that somebody moves (the chat, a row of photos): the ground goes from under it.
      const { ledge } = one;
      if (ledge && event.target !== document && event.target.contains(ledge.el)) {
        const r = ledge.el.getBoundingClientRect();
        if (Math.abs(r.top + ledge.off + scrollY - ledge.top) + Math.abs(r.left - ledge.left) > 12) {
          const room = lowered(life.room, -scrollY);
          life.unmount({ ...room, floor: room.base, ledge: null, el: null });
          life.hopDown();
        }
      }
      moved ||= event.target === document;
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
    // Something to read has come, or gone: like after a scroll. (What changes all the time, a second, a spark, is looked at now and
    // then, not all the time.)
    const says = (node) => node.textContent.length > 4 || (node.nodeType === 1 && Boolean(node.matches("img, button") || node.querySelector("img, button")));
    const changes = new MutationObserver((all) => {
      if (all.some((one) => (one.type === "characterData" ? says(one.target) : [...one.addedNodes, ...one.removedNodes].some(says)))) soon();
      later(Math.max(600, kept.current.looked + 4000 - performance.now()));
    });
    const main = document.getElementById("world-main");
    if (main) changes.observe(main, { childList: true, characterData: true, subtree: true });
    // A card that grows, a new one, one that goes: that moves what lies below it, like a scroll.
    let tall = main?.offsetHeight ?? 0;
    const grown = main && typeof ResizeObserver === "function" ? new ResizeObserver(() => {
      if (Math.abs(main.offsetHeight - tall) < 2) return;
      tall = main.offsetHeight;
      soon();
    }) : null;
    grown?.observe(main);
    // (Once it's in the hand, or being stroked, the page stays where it is.)
    const hit = refs.hit.current;
    const keeps = (event) => {
      const t = touch.current;
      if (t && !t.over && event.cancelable && (t.held || (t.moved ? !t.scrolls : performance.now() - t.since > RESTS))) event.preventDefault();
    };
    hit.addEventListener("touchmove", keeps, { passive: false });
    const uncover = watchCover((on) => {
      view.ticker.block("covered", on);
      refs.layer.current?.toggleAttribute("data-covered", on);
      if (on) setMenu(null), setPlay(null);
      else if (kept.current.covered) soon(120); // (what's under it may have changed)
      kept.current.covered = on;
      if (!on) comesAfter();
    }, () => refs.layer.current);
    const unasked = onAsk((what, more) => doIt(what, more));
    // Both look at the same page: it does the same on both phones.
    const untold = onPetTwo((what) => {
      const one = kept.current;
      if (one && what.did === "goes") one.told = { x: what.x * innerWidth, t: performance.now() };
      if (!one || one.covered || gliding()) return;
      if (what.did === "goes" && latest.current.two.both) (life.follows(what.x * innerWidth, what.act), view.wake());
      if (what.did === "called" && latest.current.two.both) {
        const at = { x: what.x * innerWidth, y: what.y * innerHeight };
        setShout({ ...at, way: 0, n: Date.now(), partner: latest.current.partner });
        summon(at);
      }
    });
    hidden();
    return () => {
      setPetHere({ x: life.x / innerWidth, stays: life.stays });
      clearTimeout(timer);
      clearTimeout(content);
      clearTimeout(bell);
      calls.stop();
      settling.forEach(clearTimeout);
      removeEventListener("scroll", scrolled, { capture: true });
      removeEventListener("pointerdown", sees, { capture: true });
      removeEventListener("touchmove", sees, { capture: true });
      hit.removeEventListener("touchmove", keeps);
      removeEventListener("resize", resized);
      visualViewport?.removeEventListener("resize", resized);
      document.removeEventListener("focusin", typed);
      document.removeEventListener("focusout", typed);
      document.removeEventListener("visibilitychange", hidden);
      changes.disconnect();
      grown?.disconnect();
      clearTimeout(over);
      uncover();
      unasked();
      untold();
      view.stop();
      kept.current = null;
      setMenu(null);
      setPlay(null);
    };
  }, [shown, pet.id, pet.breed]); // eslint-disable-line react-hooks/exhaustive-deps

  const first = useRef(pathname);
  useLayoutEffect(() => {
    if (first.current === pathname) return;
    const way = Math.sign(placeOf(pathname) - placeOf(first.current));
    first.current = pathname;
    const one = kept.current;
    // (On to a page it doesn't live on, a game: its layer has just gone, and the effect above tidies up after it.)
    if (!one || !refs.layer.current) return;
    // (On a card it goes with its page, at once. On the bar it looks round on the new page a moment later: that's work, the page is just
    // beginning to glide in, and when they only leaf through the sections nobody needs it.)
    if (one.ledge) return void one.cross(way || 1);
    const bell = setTimeout(() => kept.current === one && one.cross(way || 1), 90);
    return () => clearTimeout(bell);
  }, [pathname]);

  // ---------- the other one ----------
  useEffect(() => void kept.current?.stand(), [two.here, shown]);
  useEffect(() => {
    const life = kept.current?.life;
    if (!life) return;
    life.two = two.both;
    life.led = two.both && !two.leads;
    const { told } = kept.current;
    const lately = told && performance.now() - told.t < 3000;
    life.told = lately && !life.led && life.job === "come" ? { x: told.x, done: true } : null;
    if (!two.both || life.elsewhere || life.job === "over") return;
    // (Whoever has it with them says where it is: there it comes in on the other screen. Not whoever is only just getting it: there it's
    // still outside, and theirs would run to the edge.)
    if (life.job !== "come" && life.x >= 0 && life.x <= innerWidth) two.went({ x: life.x / innerWidth, act: "sit", now: true });
    // (Theirs may have said so already, a moment before this phone knew that they both look.)
    if (life.led && lately) life.follows(told.x, "sit");
    life.meets();
  }, [two.both, two.leads, shown]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => tellPetAway(!two.here), [two.here]); // (for its card: usePetWhere)
  useEffect(() => () => tellPetAway(false), []);
  const calls = two.called && !two.both ? two.called : null;
  useEffect(() => {
    const one = kept.current;
    if (!calls || !one || one.covered) return;
    const { life, view } = one;
    const way = calls.way || (life.x > innerWidth / 2 ? 1 : -1);
    const y = life.y - (one.page ? scrollY : 0);
    const top = Math.round(clamp(y - 178, 130, innerHeight - 250));
    one.theirs = { way, t: performance.now() };
    setCry({ at: calls.at, way, top });
    haptic("selection");
    life.hearsFrom({ x: way > 0 ? innerWidth - 56 : 56, y: top + 24 + (one.page ? scrollY : 0) }, { goes: calls.goes, dear: two.favourite === "them" });
    view.wake();
  }, [calls?.at]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!cry) return undefined;
    const timer = setTimeout(() => setCry((was) => (was?.leaves ? null : was && { ...was, leaves: true })), cry.leaves ? 300 : CALLED);
    return () => clearTimeout(timer);
  }, [cry]);
  useEffect(() => {
    if (!shout) return undefined;
    const timer = setTimeout(setShout, 1400, null);
    return () => clearTimeout(timer);
  }, [shout]);
  useEffect(() => {
    if (!hint) return undefined;
    const timer = setTimeout(setHint, 3400, null);
    return () => clearTimeout(timer);
  }, [hint]);

  useEffect(() => {
    kept.current?.life.setHow({ ...how, settled: !kept.current.life.how });
  }, [how, shown]);
  const shines = Boolean(shown && how.shines);
  useEffect(() => (shines ? shine(() => kept.current?.life, () => refs.layer.current, { first: 2600 }) : undefined), [shines]);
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
    const { care: save, setPlay: set, two: now } = latest.current;
    const mirrors = kept.current?.life.same; // (that's the other one's hand, or the bowl they gave it)
    if (what === "goes") now.went({ x: more.x / innerWidth, act: more.act });
    if (what === "crossed") {
      // (Once its script has let go of it.)
      const one = kept.current;
      queueMicrotask(() => kept.current === one && one && (one.life.isElsewhere(), one.shows(false), one.stand()));
    }
    if (!mirrors && ((what === "stroked" && more.long > 0.4) || what === "caught" || what === "ate")) now.stay();
    if (what === "heart" && !mirrors && now.both) now.went({ x: kept.current.life.x / innerWidth, act: "stroke" });
    if (what === "landed" || what === "sat") haptic("light");
    if (what === "purr" || what === "tick") haptic("selection");
    if (what === "heart") {
      heartUp(refs.layer.current, more);
      if (!mirrors) haptic("selection");
    }
    if (what === "stroked" && !mirrors && more.long > 0.8) save("stroked");
    if (what === "caught") {
      haptic("light");
      if (more.throws === 1) save("played");
    }
    if (what === "ate") heartUp(refs.layer.current, { x: kept.current.life.x + kept.current.life.dir * 12, y: kept.current.life.y - 62 });
    if (what === "over") set(null);
  }
  function doIt(what, more) {
    const one = kept.current;
    const { care: save, pet: who } = latest.current;
    if (!one) return;
    const { life, view } = one;
    if (what === "cheer") {
      // (Only if it's here and somebody can see it. It never comes for that, and nothing else changes.)
      if (one.covered || gliding() || !latest.current.two.here) return;
      const x = more?.x == null ? null : more.x <= 1 ? more.x * innerWidth : more.x;
      if (life.cheer(x)) view.wake();
      return;
    }
    setMenu(null);
    if (life.elsewhere || !latest.current.two.here) return void fromAfar(what, more);
    life.touched(more?.x ?? life.touchedX);
    for (const [did, act, does] of [["fed", "eat", "feed"], ["water", "drink", "water"]])
      if (what === did) {
        const has = save(did);
        life[does](!has);
        if (has && latest.current.two.both) latest.current.two.went({ x: life.x / innerWidth, act, now: true });
      }
    if (what === "sit") life.sit();
    if (what === "come") life.come(more?.x);
    if (what === "stroke") (life.caress(), save("stroked"));
    if (what === "play") {
      const toy = who.species === "dog" ? "ball" : "laser";
      if (life.low || life.weak) return void life.tapped(); // it has no strength for that now
      setPlay(toy);
      life.startPlay(toy);
    }
    if (what === "sit" || what === "come") setPetHere({ stays: life.stays });
  }
  /** It's with the other one, and somebody cares for it here (its card): that counts, and it comes to have it. */
  function fromAfar(what, more) {
    const one = kept.current;
    const { care: save, two: now } = latest.current;
    const { life } = one;
    const at = { x: more?.x ?? innerWidth / 2, y: innerHeight - 120, way: now.way, t: performance.now() };
    const has = { fed: () => save("fed"), water: () => save("water"), stroke: () => save("stroked") }[what]?.();
    if (what === "fed") at.then = () => life.elsewhere || life.feed(!has);
    if (what === "water") at.then = () => life.elsewhere || life.water(!has);
    if (!["fed", "water", "come", "play"].includes(what)) return;
    if (what === "play") at.then = () => life.elsewhere || doIt("play", more);
    one.mine = at;
    now.call({ x: at.x / innerWidth, y: at.y / innerHeight });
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
    touch.current = { at, since: performance.now(), moved: false, held: false };
    // It feels it at once, long before anybody knows whether that's a tap, a stroke or a hold.
    one.life.touch(at.x, one.page ? at.y + scrollY : at.y);
    one.view.wake();
    haptic("selection");
    touch.current.timer = setTimeout(() => {
      const t = touch.current;
      if (!t || t.moved) return;
      t.held = true;
      haptic("medium");
      setMenu(null);
      if (latest.current.play) endPlay();
      if (one.page) one.life.unmount(); // from a card into the hand
      one.life.pickUp(t.now?.x ?? at.x, t.now?.y ?? at.y);
      one.view.last = {};
    }, 330);
  };
  const move = (event) => {
    const t = touch.current;
    const one = kept.current;
    if (!t || !one || t.over) return;
    const [x, y] = [event.clientX, event.clientY];
    t.now = { x, y };
    if (t.held) return one.life.carry(x, y);
    if (!t.moved && Math.hypot(x - t.at.x, y - t.at.y) < 4) return undefined;
    if (!t.moved) {
      t.moved = true;
      clearTimeout(t.timer);
      // Up or down, and at once: that's for the page (`pan-y`), it only felt it going over.
      t.scrolls = !mine(t, x, y);
    }
    if (t.scrolls) return undefined;
    const py = one.page ? y + scrollY : y;
    if (Math.abs(x - one.life.x) < 62 && Math.abs(py - (one.life.y - 34)) < 62) one.life.stroke(x, py);
    return undefined;
  };
  const up = (event) => {
    const t = touch.current;
    touch.current = t ? { ...t, over: performance.now(), held: false, was: !isTap(t, event.clientX, event.clientY, performance.now()) } : null;
    clearTimeout(t?.timer);
    // (It can leap away from under the finger; then the browser gives the tap to nobody. It counts all the same.)
    if (t && event.type === "pointerup" && !touch.current.was) touch.current.timer = setTimeout(tap, 90);
    const one = kept.current;
    if (!one) return;
    const { life } = one;
    life.untouch();
    if (!t?.held || !life.held) return;
    life.touched(event.clientX);
    // Down onto whatever lies under it, or where its swing takes it.
    const room = measureRoom();
    const { vx, vy } = life.swing;
    const ledge = landsOn(life, vx, vy, room.ledges, room.base);
    if (ledge) life.mount(ledge);
    life.putDown(life.room.floor);
    one.view.last = {};
  };
  const tap = () => {
    const t = touch.current && performance.now() - touch.current.over < 500 ? touch.current : null;
    if (t?.was) return;
    if (t) (clearTimeout(t.timer), (t.was = true)); // (once)
    const one = kept.current;
    if (!one) return;
    // What it sits on can be pressed all the same, at the first tap. (Without a finger, VoiceOver or a key, it's always the pet.)
    const thing = t && !menu && !play ? thingAt(t.at.x, t.at.y) : null;
    if (thing) {
      press(thing, t.at.x, t.at.y);
      const by = one.page ? scrollY : 0;
      const [a, b, c, d] = thing.box;
      if (kept.current === one) one.life.hopAside([a - 8, b - 6 + by, c + 8, d + 6 + by]);
      return;
    }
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
    <>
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
    </div>
    {cry && <CallBubble key={cry.at} {...{ name, partner }} way={cry.way} top={cry.top} leaves={cry.leaves} />}
    {two.lost && !kept.current?.covered && <Lost name={name} way={two.way} />}
    {shout && <Shout key={shout.n} name={name} {...shout} />}
    {hint && <TwoTaps key={hint.n} name={name} x={hint.x} y={hint.y} />}
    </>,
    document.body,
  );
}
