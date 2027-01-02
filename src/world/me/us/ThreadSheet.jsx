// The whole road (round 4; round 2's "your journey"): it opens out of the days card and closes back into it, one film. In the
// middle the two of them where they are today, walking in their own light: the very scene of the card. Below it the land
// they came through (roadHill.jsx), hill after hill in the season it was and with the feeling of its day, down to day one,
// where two ways became one. Above it what lies ahead (roadAhead.jsx): the next day still being built, the others asleep on
// the clouds. Either of them can add a day of their own. At the very end the little victories.
import { startTransition, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useModal } from "../../../shared/edit/modal.js";
import { still } from "../../../shared/edit/motion.js";
import { phoneDay } from "../../../lib/days.js";
import { haptic } from "../../../lib/native.js";
import { useSession } from "../../../lib/session.js";
import { useMemories } from "../../chat/memories/useMemories.js";
import { viewerOpen } from "../../chat/viewer.js";
import { dayKey } from "../../chat/when.js";
import { together } from "../../mail/flight.js";
import { Party, useOnce } from "./celebrate.jsx";
import { Together, useSlowNow } from "./DaysCard.jsx";
import { landmarkSize, mistPens } from "./landmarks.jsx";
import { aheadOf, builtOf, dayOfDate, victories } from "./milestones.js";
import { moodOf } from "./occasions.js";
import { FarSky, NextUp, Soon, WayAhead, WayDown } from "./roadAhead.jsx";
import { DayOne, Hill } from "./roadHill.jsx";
import { KeptHill } from "./KeptHill.jsx";
import { bedOf } from "./roadBed.jsx";
import { firstOnes, roadParts, useRoadDraw } from "./roadDraw.js";
import { piecesAlong } from "./roadKept.js";
import { useRoadPictures } from "./roadPictures.js";
import { Lights } from "./roadLife.jsx";
import { groundOn, lookOn } from "./roadLight.js";
import { keyOf, rowsOf, sideIn, spotIn, steady } from "./roadRows.js";
import { WIDE, lowOf, placeIn, sizeOf, wayOf } from "./roadWay.js";
import RoadBar from "./RoadBar.jsx";
import RoadSpark from "./RoadSpark.jsx";
import { useOurDays } from "./useOurDays.js";
import VictoryShelf from "./VictoryShelf.jsx";
import WinSheet from "./WinSheet.jsx";
import { WonHill } from "./WonHill.jsx";
import { useFlags } from "./useWins.js";
import { hadWins, useNewFlags } from "./winsKept.js";
import { showRoad, useRoadShown } from "./roadShown.js";
import OwnDaySheet from "./OwnDaySheet.jsx";
import StorySheet from "./StorySheet.jsx";
import { between } from "./sky.js";
import { Blend } from "./blend.jsx";
import WalkScene, { useHere } from "./walk.jsx";
import "./roadPage.css";
import { rest, restBy } from "../../../shared/rest.js";

const number = (n) => n.toLocaleString("en-GB");

// ---------- opening and closing ----------

const OUT = 30; // the clip goes so far past the screen's edges that its round corners are never seen there
/** Everything that moves between the card and the screen, as [node, from, to]. `at`: where "today" is on the page now. */
function filmOf({ whole, foot, footIn, head, headIn, behind }, at, card) {
  const H = whole.offsetHeight;
  const W = whole.offsetWidth;
  const k = card.width / W;
  const y = (v) => `translate3d(0, ${v.toFixed(2)}px, 0)`;
  const [up, down] = [at.top + OUT, at.top + at.height - (H + OUT)];
  return [
    [whole, `translate3d(${card.left.toFixed(2)}px, ${(card.top - at.top * k).toFixed(2)}px, 0) scale(${k.toFixed(5)})`, "translate3d(0px, 0px, 0) scale(1)"],
    [foot, y(down), y(0)],
    [footIn, y(-down), y(0)],
    [head, y(up), y(0)],
    [headIn, y(-up), y(0)],
    // (The first hill lies over the edge of the scene: on the card there's none yet.)
    [behind, y(34 * k), y(0)],
  ];
}
/** What's here of what they kept; `sure`: while more is still to come, everything after this day is complete. */
const keptNow = ({ all, left, until }) => ({ all, sure: left ? (until === null ? "9999" : dayKey(new Date(until).toISOString())) : "" });
const cardScene = () => document.querySelector(".days .walk");
/** What the card says under its scene: it's gone before the land comes over it, so no word is ever cut in two. */
const paper = () => [...(cardScene()?.parentElement.querySelectorAll(".days__paper > *") ?? [])];
const onScreen = (node) => {
  const box = node?.getBoundingClientRect();
  return box && box.width && box.bottom > 90 && box.top < innerHeight - 90 ? box : null;
};

function Road({ open, since, own, story, numbers, times, kinds, onClose, gone }) {
  const id = "road";
  const today = phoneDay();
  const day = dayOfDate(since, today);
  const now = useSlowNow();
  const here = useHere(now);
  const shown = useRoadShown();
  const [draft, setDraft] = useState(null);
  const [telling, setTelling] = useState(false); // "our story", from day one
  const [opened, setOpened] = useState(() => new Set());
  const [ready, setReady] = useState(false); // the film is over: everything may be drawn
  const [away, setAway] = useState(null); // today is out of sight: "up" or "down" there
  // All of them, however long the road is. Those that aren't here yet lie further down: until they are, only the road down to
  // there has its pictures (`sure`). They find their place once it's open, and never under a moving finger.
  const memories = useMemories();
  memories.useMore(true);
  const me = useSession().data?.me?.id ?? null;
  const [kept, setKept] = useState(() => keptNow(memories));
  const moved = useRef(0); // when the road last moved
  const grown = useRef(null); // a stretch about to unfold
  useEffect(() => {
    if (!ready || (memories.left && kept.sure)) return undefined;
    let wait = 0;
    const put = () => {
      if (performance.now() - moved.current < 260) return void (wait = setTimeout(put, 140));
      startTransition(() => setKept((had) => (had.all === memories.all && had.sure === "" ? had : keptNow(memories))));
    };
    put();
    return () => clearTimeout(wait);
  }, [ready, memories.left, memories.all]); // eslint-disable-line react-hooks/exhaustive-deps
  const root = useRef(null), whole = useRef(null), foot = useRef(null), footIn = useRef(null), head = useRef(null), headIn = useRef(null);
  const scroll = useRef(null), stage = useRef(null), band = useRef(null), bar = useRef(null), behind = useRef(null);
  const film = useRef(null);
  const softly = useRef(null); // the bar's colour takes its time (RoadBar.jsx)
  const going = useRef(null); // on the way back to today: how to stop it
  const leaving = useRef(false);
  useModal(root, true, () => viewerOpen() || close()); // (a picture open over it closes first)

  const { list, them } = useOurDays(since, day, own);
  const { light, cast, sky, ground } = here;
  const place = useMemo(() => here.place, [here.place.lat, here.place.lon]); // eslint-disable-line react-hooks/exhaustive-deps

  /** The colours of the land: everything in the light of now, made anew only when it's another light. */
  const look = useMemo(() => {
    const one = lookOn(light, cast, ground);
    return { ...one, mist: mistPens(one.p, one.night) };
  }, [light, cast, ground]);
  // From their sky up into the morning that isn't there yet.
  const above = useMemo(() => {
    const night = light < 0.4;
    const steps = [[0, sky.top], [46, between(sky.top, night ? "#6f62b0" : "#ffffff", night ? 0.42 : 0.4)], [80, between(sky.top, night ? "#d58fa8" : "#ffe6dc", night ? 0.66 : 0.72)], [100, night ? "#f5b9a2" : "#ffeadf"]];
    return { id: `a${sky.top}${night}`, sky: sky.top, steps, paint: `linear-gradient(to top, ${steps.map(([at, colour]) => `${colour} ${at}%`).join(", ")})` };
  }, [light, sky.top]);

  const ahead = useMemo(() => aheadOf(list, day).map((m) => {
    const on = groundOn(place, Date.parse(`${m.date}T12:00:00Z`));
    const row = { ...m, on, season: on.season, mood: moodOf(m), nth: 0 };
    return { ...row, size: sizeOf(row, landmarkSize(row)) };
  }), [list, day, place]);
  const pieces = useMemo(() => piecesAlong(kept.all, me), [kept, me]);
  // The little victories on their days between the places, and the sheet of those somebody tapped.
  const wins = useMemo(() => victories(numbers, hadWins() ?? {}), [numbers]);
  const flags = useFlags({ wins, times });
  const fresh = useNewFlags(flags, ready);
  const [won, setWon] = useState(null);
  const shownWon = useMemo(() => won?.map((one) => flags.find((flag) => flag.name === one.name) ?? { ...one, cheer: null }) ?? null, [won, flags]);
  const had = useRef(null);
  const rows = useMemo(() => steady(rowsOf({ list, day, opened, place, pictures: pieces, sure: kept.sure, sizes: landmarkSize, flags }), had.current), [list, day, opened, pieces, kept, place, flags]);
  had.current = rows;
  // As it opens only what can be seen is drawn (roadDraw.js).
  const [plan] = useState(roadParts);
  const wide = Math.min(innerWidth, 560) / WIDE;
  const nameAhead = (m) => `soon${m.id ?? m.day}`;
  if (!plan.look) {
    plan.look = look;
    if (ahead.length) plan.draw(nameAhead(ahead[0]));
    rows.slice(0, firstOnes(rows, wide, innerHeight)).forEach((row, i) => plan.draw(i === rows.length - 1 ? "first" : keyOf(row)));
  }
  plan.look = look;
  // The road goes from one side to the other; it comes up to them in the middle.
  const spot = (i) => { const { x, h, low, high } = spotIn(rows, i); return `${x} ${h} ${low} ${high}`; };

  /** The first hills, bare, as tall as any phone: what lies behind the whole road (roadBed.jsx). */
  const bed = useMemo(() => {
    let high = 0;
    const few = rows.slice(0, -1).filter((row) => (high += row.h) - row.h < 960);
    return few.length ? bedOf(few.map((row, i) => ({ i, h: row.h, way: wayOf(sideIn(rows, i), row.h, lowOf(row), placeIn(spot(i - 1)), placeIn(spot(i + 1)), spotIn(rows, i).high), land: look.land(row), tone: look.tones(row.season), lines: look.lines }))) : "none";
  }, [rows, look]); // eslint-disable-line react-hooks/exhaustive-deps

  /** What the bar lies over, all the way down (roadBar.js): the morning above them, their sky today, hill after hill, the shelf. */
  const tints = (plain) => {
    const [at, high, k] = [band.current.offsetTop, band.current.offsetHeight, stage.current.offsetWidth / WIDE];
    let top = behind.current.offsetTop;
    const shelf = stage.current.querySelector(".road-end");
    const hills = rows.map((row, i) => {
      const [land, below] = [look.land(row), rows[i + 1] && look.land(rows[i + 1])];
      const one = { top, high: below ? row.h * k : shelf.offsetTop - top, body: land.body, foot: below ? between(land.foot, below.body, 0.4) : land.body };
      top += one.high;
      return one;
    });
    return {
      sky: [...[...above.steps].reverse().map(([much, colour]) => [at * (1 - much / 100), colour]), [at + high * 0.4, sky.middle], [at + high * 0.66, sky.foot], [at + high * 0.9, hills[0].body]],
      hills,
      shelf: { top: shelf.offsetTop, colour: plain(getComputedStyle(shelf).backgroundColor) },
    };
  };

  // ---------- where they are ----------
  const barHigh = () => bar.current.offsetHeight;
  const wanted = () => Math.round(barHigh() + Math.min(250, (scroll.current.offsetHeight - barHigh()) * 0.32));
  const bandAt = () => band.current.offsetTop - scroll.current.scrollTop;
  /**
   * Today far out of sight: the way there is made short. What's seen now stays where it is, what lies in between is left
   * out, and today waits a little over one screen away. Returns how to put it all back.
   */
  const nearer = useCallback(() => {
    const H = scroll.current.offsetHeight;
    const y = bandAt();
    if (Math.abs(y) < H * 1.25) return () => {};
    softly.current?.(520);
    const hop = y - Math.sign(y) * H * 1.1;
    const all = [...stage.current.querySelectorAll("[data-row]")];
    const seen = new Set(all.filter((node) => { const box = node.getBoundingClientRect(); return box.bottom > -40 && box.top < H + 40; }));
    scroll.current.style.overflow = "hidden"; // (a flick still under way stops here)
    scroll.current.scrollTop += hop;
    const before = all.map((node) => node.style.zIndex);
    all.forEach((node, i) => {
      const box = node.getBoundingClientRect();
      if (seen.has(node)) Object.assign(node.style, { transform: `translate3d(0, ${hop}px, 0)`, zIndex: 200 + i });
      else if (node !== band.current && box.bottom > -40 && box.top < H + 40) node.style.visibility = "hidden";
    });
    return () => all.forEach((node, i) => Object.assign(node.style, { transform: "", visibility: "", zIndex: before[i] }));
  }, []);
  /**
   * Scrolls to today. The page itself scrolls: a road that is only moved past isn't drawn by an iPhone until it stands
   * still, and for a second there was no ground under today. Returns where today will be.
   */
  const glide = useCallback((ms, done) => {
    going.current?.();
    const node = scroll.current;
    const from = node.scrollTop;
    node.style.overflow = "hidden"; // (a flick still under way stops here)
    node.scrollTop += bandAt() - wanted();
    const to = node.scrollTop;
    const top = bandAt();
    let frame = 0, began = 0;
    const finish = () => {
      cancelAnimationFrame(frame);
      node.removeEventListener("touchstart", finish);
      going.current = null;
      node.style.overflow = "";
      node.scrollTop = to;
      done?.();
    };
    if (still()) return finish(), top;
    node.scrollTop = from;
    going.current = finish;
    node.addEventListener("touchstart", finish, { passive: true }); // (a finger on it: there at once)
    const step = (at) => {
      began ||= at;
      const t = Math.min(1, (at - began) / ms);
      if (t >= 1) return finish();
      if (t > 0.1) node.style.overflow = "";
      node.scrollTop = from + (to - from) * (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return top;
  }, []);
  useEffect(() => () => going.current?.(), []);
  const toToday = useCallback(() => {
    if (going.current) return;
    haptic("light");
    glide(620, nearer());
  }, [nearer, glide]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- the film ----------
  // (Only their words over the scene need it: said on the whole page it made every shape on the road find its style again.)
  const grow = (card) => band.current.querySelector(".days__top")?.style.setProperty("--grow", String(whole.current.offsetWidth / card.width));
  const parts = () => ({ whole: whole.current, foot: foot.current, footIn: footIn.current, head: head.current, headIn: headIn.current, behind: behind.current });
  const play = (list, ms, easing, extra = [], delay = 0) => together([...list.map(([node, from, to]) => node.animate([{ transform: from }, { transform: to }], { duration: ms, delay, easing, fill: "both" })), ...extra]);
  useLayoutEffect(() => {
    const node = scroll.current;
    node.scrollTop = band.current.offsetTop - wanted();
    // (What's in sight right away comes up with the film.)
    for (const one of stage.current.querySelectorAll(".stop")) if (typeof IntersectionObserver === "undefined" || one.getBoundingClientRect().top < innerHeight) one.dataset.come = "yes";
    showRoad(true, () => band.current);
    haptic("light");
    const card = onScreen(cardScene());
    const chrome = [...root.current.querySelectorAll("[data-chrome]:not(.road-page__on)")];
    if (still() || !card) {
      const fade = whole.current.animate([{ opacity: 0 }, { opacity: 1 }], { duration: still() ? 160 : 240, easing: "ease-out" });
      root.current.dataset.open = "";
      setReady(true);
      return () => fade.cancel();
    }
    grow(card);
    const at = { top: bandAt(), height: band.current.offsetHeight };
    const motion = play(filmOf(parts(), at, card), 640, "cubic-bezier(.5, 0, .16, 1)", [
      ...paper().map((one) => one.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: "ease-out", fill: "both" })),
      // (The way ahead over today joins the one above it: it only comes up.)
      band.current.querySelector(".road-page__on").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 60, easing: "ease-out", fill: "both" }),
      ...chrome.map((one) => one.animate(one.dataset.chrome === "veil" ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: "translate3d(0, -14px, 0)" }, { opacity: 1, transform: "none" }], { duration: 260, delay: 360, easing: "cubic-bezier(.22, 1, .36, 1)", fill: "both" })),
      // The nearest places come up as the way to them opens.
      ...[...stage.current.querySelectorAll(".place:not(.place .place)")].filter((one) => onScreen(one)).map((one) => {
        const far = Math.abs(one.getBoundingClientRect().top - at.top - at.height / 2);
        return one.animate([{ transform: "translate3d(0, 22%, 0) scale(.5)", opacity: 0 }, { transform: "translate3d(0, -4%, 0) scale(1.05)", opacity: 1, offset: 0.62 }, { transform: "none", opacity: 1 }], { duration: 420, delay: 120 + far * 0.55, easing: "cubic-bezier(.3, 0, .3, 1)", fill: "both" });
      }),
    ]);
    film.current = motion;
    motion.finished.then(() => {
      if (leaving.current) return;
      motion.drop();
      film.current = null;
      if (root.current) root.current.dataset.open = "";
      setReady(true);
    }).catch(() => {});
    return () => motion.drop();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const leave = () => {
    showRoad(false, () => band.current);
    gone();
  };
  function close() {
    if (leaving.current) return;
    leaving.current = true;
    onClose();
  }
  useLayoutEffect(() => {
    if (open) return undefined;
    leaving.current = true;
    delete root.current.dataset.open;
    // Not yet all the way open: back the way it came.
    if (film.current) {
      film.current.back(1.35);
      film.current.finished.then(leave).catch(() => {});
      return undefined;
    }
    // (The page behind may have been scrolled by something that opened from here: the card is looked for again.)
    const card = onScreen(cardScene());
    going.current?.();
    let wait = 0, top = bandAt();
    const off = Math.abs(top - wanted()) / scroll.current.offsetHeight;
    if (still() || !card || off > 1.25) {
      // (From far down the road there's no short way back into the card: the whole page goes down, at once.)
      const down = !still() && card;
      const fade = root.current.animate(down ? [{ transform: "translate3d(0, 0, 0)" }, { transform: "translate3d(0, 101%, 0)" }] : [{ opacity: 1 }, { opacity: 0 }], { duration: down ? 300 : still() ? 140 : 200, easing: down ? "cubic-bezier(.45, 0, .8, .6)" : "ease-in", fill: "both" });
      fade.finished.then(leave).catch(() => {});
      return () => fade.cancel();
    }
    grow(card);
    const extra = [...root.current.querySelectorAll("[data-chrome]")].map((one) => one.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 130, easing: "ease-in", fill: "both" }));
    // Somewhere else on the road: back to today first, and closing around it as it arrives.
    if (off > 0.3) {
      top = glide(470);
      wait = 210;
    }
    extra.push(...paper().map((one) => one.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, delay: wait + 330, easing: "ease-out", fill: "both" })));
    const motion = play(filmOf(parts(), { top, height: band.current.offsetHeight }, card).map(([node, from, to]) => [node, to, from]), 500, "cubic-bezier(.6, 0, .2, 1)", extra, wait);
    motion.finished.then(leave).catch(() => {});
    return () => motion.drop();
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // The page under it rests while nobody can see it.
  useEffect(() => {
    if (!ready || !open) return undefined;
    const page = document.querySelector(".us-home");
    rest(page, true);
    return () => rest(page, false);
  }, [ready, open]);

  // ---------- what's on screen ----------
  const { hold, show } = useRoadDraw({ parts: plan, scroll, stage, rows, look, on: open && ready });
  const { watch, open: openKept } = useRoadPictures({ pieces, rows, ready, scroll, bar, behind, draw: show });
  useEffect(() => {
    const node = scroll.current;
    if (typeof IntersectionObserver === "undefined") return undefined;
    const all = [...stage.current.querySelectorAll("[data-row]")];
    // What's out of sight rests, and moves again well before it's seen.
    const eye = new IntersectionObserver(restBy, { root: node, rootMargin: "260px 0px" });
    // The first time a hill is seen, what stands on it comes out of the ground (roadPage.css: `data-come`). Under a fast
    // flick it simply stands there: nothing is ever waited for.
    let last = null;
    const come = new IntersectionObserver((reports) => {
      const [t, y] = [reports[0].time, node.scrollTop];
      const fast = last && Math.abs(y - last[1]) / Math.max(8, t - last[0]) > 1.7;
      last = [t, y];
      for (const { target, isIntersecting } of reports) {
        if (!ready || !isIntersecting || target.dataset.come) continue;
        come.unobserve(target);
        target.dataset.come = fast || still() ? "yes" : "now";
        if (target.dataset.come === "now") setTimeout(() => (target.dataset.come = "yes"), 950);
      }
    }, { root: node, rootMargin: "0px 0px -4% 0px", threshold: 0.28 });
    all.forEach((one) => (eye.observe(one), one.classList.contains("stop") && come.observe(one)));
    const at = new IntersectionObserver((reports) => {
      const one = reports.at(-1);
      setAway(one.isIntersecting ? null : one.boundingClientRect.top < 0 ? "up" : "down");
    }, { root: node, rootMargin: "-90px 0px -60px" });
    at.observe(band.current);
    return () => (eye.disconnect(), come.disconnect(), at.disconnect());
  }, [rows, ready]);

  // ---------- what they kept comes in ----------
  useEffect(() => {
    const node = scroll.current;
    const note = () => (moved.current = performance.now());
    node.addEventListener("scroll", note, { passive: true });
    return () => node.removeEventListener("scroll", note);
  }, []);
  // Hills came in above what's being looked at: it stays where it is.
  const lay = useRef(null);
  useLayoutEffect(() => {
    const k = stage.current.offsetWidth / WIDE;
    let y = 0;
    const tops = new Map(rows.map((row) => { const top = y; y += row.h * k; return [keyOf(row), [top, y]]; }));
    const was = lay.current;
    lay.current = tops;
    if (!was || grown.current) return;
    const from = scroll.current.scrollTop - behind.current.offsetTop + barHigh();
    const seen = [...was].find(([key, [, foot]]) => foot > from && tops.has(key));
    const by = seen && from > 0 ? tops.get(seen[0])[0] - seen[1][0] : 0;
    if (Math.abs(by) > 1) scroll.current.scrollTop += by;
  }, [rows]);

  // ---------- a stretch unfolds ----------
  const unfold = useCallback((row) => {
    const node = stage.current.querySelector(`[data-key="fold${row.fold}"]`);
    grown.current = { fold: row.fold, picture: node?.cloneNode(true), tops: new Map([...stage.current.querySelectorAll("[data-key], .stop--first")].map((one) => [one.dataset.key ?? "first", one.offsetTop])) };
    // (What can be seen of it as it slides out; the rest once it lies there.)
    for (const m of row.items.slice(0, 5)) [String(m.id ?? m.day), `kept${m.day}`].forEach(plan.draw, plan);
    plan.draw(`kept${row.fold}`);
    hold(700);
    setOpened((had) => new Set([...had, row.fold]));
  }, [plan, hold]);
  useLayoutEffect(() => {
    const was = grown.current;
    grown.current = null;
    if (!was || still()) return;
    // Like a fan: they all lie where the tunnel was, one over the other, and slide out as the hills below move on.
    const H = scroll.current.offsetHeight;
    const from = was.tops.get(`fold${was.fold}`);
    // The tunnel itself is seen a moment longer, and melts away over what comes out of it.
    if (was.picture) {
      was.picture.inert = true;
      Object.assign(was.picture.style, { position: "absolute", left: 0, top: `${from}px`, width: "100%", zIndex: 900 });
      was.picture.removeAttribute("data-key");
      was.picture.removeAttribute("data-row");
      behind.current.append(was.picture);
      was.picture.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: "ease-in-out", fill: "both" }).onfinish = () => was.picture.remove();
    }
    let n = 0;
    for (const node of stage.current.querySelectorAll("[data-key], .stop--first")) {
      const had = was.tops.get(node.dataset.key ?? "first");
      if (node.offsetTop - scroll.current.scrollTop > H * 2.4) break;
      const by = (had ?? from) - node.offsetTop;
      if (by) node.animate([{ transform: `translate3d(0, ${by}px, 0)` }, { transform: "none" }], { duration: 560, easing: "cubic-bezier(.65, 0, .35, 1)" });
      if (had == null) {
        for (const one of node.querySelectorAll(".stop__words, .stop__place, .rm-card")) one.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, delay: 220 + Math.min(n, 6) * 40, easing: "ease-out", fill: "backwards" });
        n += 1;
      }
    }
  }, [opened]);

  const reached = list.filter((m) => m.day === day);
  const party = useOnce(band, reached.length ? `road-party:${since}:${day}` : null, ready);
  const add = useCallback(() => (haptic("light"), setDraft({})), []);
  /** (One that comes back every year, or shares its hill with another day, opens as what they wrote.) */
  const openOwn = useCallback((row) => setDraft(row.of ? { ...row.of, label: row.of.title } : row), []);
  const soonest = ahead.length - 1;
  return createPortal(
    <div ref={root} className="road-page" role="dialog" aria-modal="true" aria-label={`your road. ${number(day)} days together.`} tabIndex={-1} style={{ "--k": `calc(min(100vw, 560px) / ${WIDE})` }}>
      <Lights />
      <div ref={whole} className="road-page__whole">
        <div ref={foot} className="road-page__clip">
          <div ref={footIn} className="road-page__in">
            <div ref={head} className="road-page__clip road-page__clip--head">
              <div ref={headIn} className="road-page__in">
                <div ref={scroll} className="road-page__scroll" style={{ backgroundColor: look.land(rows[Math.min(1, rows.length - 1)]).body, "--rd-bed": bed }}>
                  <div ref={stage} className="road-page__stage">
                    <div className="road-page__ahead" data-row="">
                      <Blend look={above}>{(now) => <div className="road-page__paint" style={{ background: now.paint }} />}</Blend>
                      <FarSky look={look} />
                      <Blend look={above} className="road-page__melt">{(now) => <div className="road-page__paint" style={{ background: `linear-gradient(to top, ${now.sky}, transparent)` }} />}</Blend>
                      <p className="road-page__rest" style={look.night ? { color: "#fffaf6" } : undefined}>the rest isn’t written yet ♡</p>
                      <ol reversed>
                        {ahead.length > 0 && <WayAhead n={ahead.length} look={look} />}
                        {[...ahead].reverse().map((m, j) => {
                          const i = soonest - j;
                          const key = m.id ?? m.day;
                          return i ? <Soon key={key} name={nameAhead(m)} parts={plan} m={m} i={i} day={day} built={builtOf(list, m, day)} season={m.season} /> : <NextUp key={key} name={nameAhead(m)} parts={plan} row={m} day={day} built={builtOf(list, m, day)} />;
                        })}
                      </ol>
                    </div>
                    <div ref={band} className="road-page__today" data-row="" aria-label={`today, day ${number(day)}`}>
                      <WalkScene kinds={kinds} here={here} day={day} words={`day ${number(day)}`} glad={reached.length > 0} on={shown.on} after={cardScene}>
                        {reached[0] && <Party m={reached[0]} kinds={kinds} go={party} />}
                        <Together day={day} since={since} today={today} />
                      </WalkScene>
                      <span className="road-page__under" style={{ background: look.land(rows[0]).body }} />
                      <WayDown look={look} />
                    </div>
                    <ol ref={behind} className="road-page__behind" reversed>
                      {rows.map((row, i) => {
                        const key = keyOf(row);
                        const first = i === rows.length - 1;
                        if (row.won) return <WonHill key={key} name={key} id={id} row={row} last={rows[i - 1]} next={rows[i + 1]} i={i} x={sideIn(rows, i)} before={spot(i - 1)} after={spot(i + 1)} look={look} parts={plan} fresh={fresh} onOpen={setWon} />;
                        if (row.along) return <KeptHill key={key} name={key} id={id} row={row} last={rows[i - 1]} next={rows[i + 1]} i={i} x={sideIn(rows, i)} before={spot(i - 1)} after={spot(i + 1)} look={look} parts={plan} watch={watch} onOpen={openKept} />;
                        return first ? (
                          <DayOne key="first" id={id} row={row} last={rows[i - 1]} i={i} before={spot(i - 1)} look={look} parts={plan} story={story} onStory={() => setTelling(true)} />
                        ) : (
                          <Hill key={key} name={key} id={id} row={row} last={rows[i - 1]} next={rows[i + 1]} i={i} x={sideIn(rows, i)} high={spotIn(rows, i).high} before={spot(i - 1)} after={spot(i + 1)} look={look} day={day} parts={plan} watch={watch} onOpen={openOwn} onPicture={openKept} onUnfold={unfold} />
                        );
                      })}
                    </ol>
                    {ready && <RoadSpark rows={rows} on={open} night={look.night} behind={behind} scroll={scroll} />}
                    <VictoryShelf wins={wins} flags={flags} onAdd={add} onOpen={setWon} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <RoadBar bar={bar} scroll={scroll} stage={stage} list={tints} rows={rows} look={look} on={open && ready} soft={softly} onClose={close} onAdd={add} />
      <button type="button" className="road-page__back" data-on={(open && ready && away) || undefined} data-way={away ?? "up"} inert={!away} onClick={toToday} aria-label="back to today">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5M5.500 11.500 12 5l6.500 6.500" /></svg>
      </button>
      <OwnDaySheet draft={draft} since={since} list={list} them={them} onClose={() => setDraft(null)} />
      <WinSheet won={shownWon} onClose={() => setWon(null)} />
      <StorySheet open={telling} onClose={() => setTelling(false)} together={{ since, story }} />
    </div>,
    document.body,
  );
}

export default function ThreadSheet(props) {
  const wants = Boolean(props.open && props.since && props.since <= phoneDay());
  const [here, setHere] = useState(wants);
  if (wants && !here) setHere(true);
  const gone = useCallback(() => setHere(false), []);
  // (The day may be taken away while the road is open: it closes with the one it had.)
  const since = useRef(null);
  if (wants) since.current = props.since;
  return here && since.current ? <Road {...props} since={since.current} open={wants} gone={gone} /> : null;
}
