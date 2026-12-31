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
import { phoneZone } from "../../../../shared/timeZone.js";
import { localDay } from "../../../../shared/time.js";
import { sortOf, useMemories } from "../../chat/memories/useMemories.js";
import { together } from "../../mail/flight.js";
import { Party, useOnce } from "./celebrate.jsx";
import { Together, useSlowNow } from "./DaysCard.jsx";
import { landmarkSize, mistPens } from "./landmarks.jsx";
import { aheadOf, builtOf, dayOfDate } from "./milestones.js";
import { moodOf } from "./occasions.js";
import { FarSky, NextUp, Soon, WayAhead, WayDown } from "./roadAhead.jsx";
import { DayOne, Hill } from "./roadHill.jsx";
import { Lights } from "./roadLife.jsx";
import { groundOn, lookOn } from "./roadLight.js";
import { rowsOf, sideIn, spotIn } from "./roadRows.js";
import { WIDE, sizeOf } from "./roadWay.js";
import RoadSpark from "./RoadSpark.jsx";
import { useOurDays } from "./useOurDays.js";
import VictoryShelf from "./VictoryShelf.jsx";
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
const cardScene = () => document.querySelector(".days .walk");
/** What the card says under its scene: it's gone before the land comes over it, so no word is ever cut in two. */
const paper = () => [...(cardScene()?.parentElement.querySelectorAll(".days__paper > *") ?? [])];
const onScreen = (node) => {
  const box = node?.getBoundingClientRect();
  return box && box.width && box.bottom > 90 && box.top < innerHeight - 90 ? box : null;
};

function Road({ open, since, own, story, numbers, kinds, onClose, onPicture, gone }) {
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
  // (All of them, however long the road is; those that come while it opens find their place once it's open.)
  const memories = useMemories();
  memories.useMore(true);
  const [kept, setKept] = useState(memories.all);
  useEffect(() => {
    if (ready && !memories.left) startTransition(() => setKept(memories.all));
  }, [ready, memories.left, memories.all]);
  const root = useRef(null), whole = useRef(null), foot = useRef(null), footIn = useRef(null), head = useRef(null), headIn = useRef(null);
  const scroll = useRef(null), stage = useRef(null), band = useRef(null), bar = useRef(null), behind = useRef(null);
  const film = useRef(null);
  const going = useRef(null); // on the way back to today: how to stop it
  const leaving = useRef(false);
  useModal(root, true, () => close());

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
    return {
      id: `a${sky.top}${night}`,
      sky: sky.top,
      paint: `linear-gradient(to top, ${sky.top}, ${between(sky.top, night ? "#6f62b0" : "#ffffff", night ? 0.42 : 0.4)} 46%, ${between(sky.top, night ? "#d58fa8" : "#ffe6dc", night ? 0.66 : 0.72)} 80%, ${night ? "#f5b9a2" : "#ffeadf"})`,
    };
  }, [light, sky.top]);

  const ahead = useMemo(() => aheadOf(list, day).map((m) => {
    const on = groundOn(place, Date.parse(`${m.date}T12:00:00Z`));
    const row = { ...m, on, season: on.season, mood: moodOf(m), nth: 0 };
    return { ...row, size: sizeOf(row, landmarkSize(row)) };
  }), [list, day, place]);
  const rows = useMemo(() => {
    const pictures = kept
      .filter((memory) => ["photo", "video"].includes(sortOf(memory)))
      .map((memory) => ({ memory, on: localDay(new Date(memory.snapshot.at ?? memory.createdAt), phoneZone()) }));
    return rowsOf({ list, day, opened, place, pictures, sizes: landmarkSize });
  }, [list, day, opened, kept, place]);
  // The road goes from one side to the other; it comes up to them in the middle.
  const spot = (i) => { const { x, h, low, high } = spotIn(rows, i); return `${x} ${h} ${low} ${high}`; };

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
    root.current.style.setProperty("--grow", String(whole.current.offsetWidth / card.width));
    const at = { top: bandAt(), height: band.current.offsetHeight };
    const motion = play(filmOf(parts(), at, card), 640, "cubic-bezier(.5, 0, .16, 1)", [
      ...paper().map((one) => one.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: "ease-out", fill: "both" })),
      // (The way ahead over today joins the one above it: it only comes up.)
      band.current.querySelector(".road-page__on").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 60, easing: "ease-out", fill: "both" }),
      ...chrome.map((one) => one.animate([{ opacity: 0, transform: "translate3d(0, -14px, 0)" }, { opacity: 1, transform: "none" }], { duration: 260, delay: 360, easing: "cubic-bezier(.22, 1, .36, 1)", fill: "both" })),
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
    root.current.style.setProperty("--grow", String(whole.current.offsetWidth / card.width));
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
  const [near, setNear] = useState(() => new Set());
  useEffect(() => {
    const node = scroll.current;
    if (typeof IntersectionObserver === "undefined") return undefined;
    const all = [...stage.current.querySelectorAll("[data-row]")];
    // Drawn a screen before they come into sight (once the film is over), and never undone; what's out of sight doesn't move.
    const soon = new IntersectionObserver((reports) => {
      const keys = reports.filter((one) => one.isIntersecting).map((one) => one.target.dataset.key).filter(Boolean);
      // (In small steps, between two frames: never while the finger waits.)
      if (ready && keys.length) startTransition(() => setNear((had) => (keys.every((key) => had.has(key)) ? had : new Set([...had, ...keys]))));
    }, { root: node, rootMargin: "1600px 0px" });
    // The rest of the road, one hill after another from today on, while nobody waits for it: however fast somebody flicks
    // down to day one, it's one road without a gap.
    const names = all.map((one) => one.dataset.key).filter(Boolean);
    let left = ready ? names.length : 0;
    let rest = left && setTimeout(function one() {
      startTransition(() => setNear((had) => {
        const key = names.find((name) => !had.has(name));
        return key ? new Set([...had, key]) : had;
      }));
      if (--left > 0) rest = setTimeout(one, 90);
    }, 500);
    const eye = new IntersectionObserver(restBy, { root: node, rootMargin: "-48px 0px" }); // (a sliver at the edge rests too)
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
    all.forEach((one) => (soon.observe(one), eye.observe(one), one.classList.contains("stop") && come.observe(one)));
    const at = new IntersectionObserver((reports) => {
      const one = reports.at(-1);
      setAway(one.isIntersecting ? null : one.boundingClientRect.top < 0 ? "up" : "down");
    }, { root: node, rootMargin: "-90px 0px -60px" });
    at.observe(band.current);
    return () => (clearTimeout(rest), soon.disconnect(), eye.disconnect(), come.disconnect(), at.disconnect());
  }, [rows, ready]);

  // ---------- a stretch unfolds ----------
  const grown = useRef(null);
  const unfold = useCallback((row) => {
    const node = stage.current.querySelector(`[data-key="fold${row.fold}"]`);
    grown.current = { fold: row.fold, picture: node?.cloneNode(true), tops: new Map([...stage.current.querySelectorAll("[data-key], .stop--first")].map((one) => [one.dataset.key ?? "first", one.offsetTop])) };
    setNear((had) => new Set([...had, ...row.items.map((m) => String(m.id ?? m.day))]));
    setOpened((had) => new Set([...had, row.fold]));
  }, []);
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
        for (const one of node.querySelectorAll(".stop__words, .stop__place, .stop__kept")) one.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, delay: 220 + Math.min(n, 6) * 40, easing: "ease-out", fill: "backwards" });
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
                <div ref={scroll} className="road-page__scroll" style={{ backgroundColor: look.land(rows[Math.min(1, rows.length - 1)]).body }}>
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
                          return i ? <Soon key={key} m={m} i={i} day={day} built={builtOf(list, m, day)} look={look} season={m.season} /> : <NextUp key={key} row={m} day={day} built={builtOf(list, m, day)} look={look} />;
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
                        const key = row.fold ? `fold${row.fold}` : String(row.id ?? row.day);
                        const first = i === rows.length - 1;
                        return first ? (
                          <DayOne key="first" id={id} row={row} last={rows[i - 1]} i={i} before={spot(i - 1)} look={look} story={story} onStory={() => setTelling(true)} />
                        ) : (
                          <Hill key={key} name={key} id={id} row={row} last={rows[i - 1]} next={rows[i + 1]} i={i} x={sideIn(rows, i)} high={spotIn(rows, i).high} before={spot(i - 1)} after={spot(i + 1)} look={look} day={day} drawn={near.has(key) || i < 4} onOpen={openOwn} onPicture={onPicture} onUnfold={unfold} />
                        );
                      })}
                    </ol>
                    {ready && <RoadSpark rows={rows} on={open} night={look.night} behind={behind} scroll={scroll} />}
                    <VictoryShelf numbers={numbers} onAdd={add} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <header ref={bar} className="road-page__bar" data-chrome="">
        <button type="button" onClick={close} aria-label="close">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
        <h2>our road</h2>
        <button type="button" onClick={add} aria-label="add a day of your own">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        </button>
      </header>
      <button type="button" className="road-page__back" data-on={(open && ready && away) || undefined} data-way={away ?? "up"} inert={!away} onClick={toToday} aria-label="back to today">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5M5.500 11.500 12 5l6.500 6.500" /></svg>
      </button>
      <OwnDaySheet draft={draft} since={since} list={list} them={them} onClose={() => setDraft(null)} />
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
