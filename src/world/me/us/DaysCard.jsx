// Their days together (round 2), and the road they came by (round 4): the two of them walk along it side by side, the land
// going by with their steps under the real sky of this moment (walk.jsx), the number in the sky over them. Under it how it
// began, in their own words, and the red thread from that day over today to what comes next. A tap opens the whole road
// out of this very scene (ThreadSheet.jsx).
//
// Before their day one is chosen it's the same card (round 5): their two ways have just come together before a gate of roses
// with a dotted heart in it, and it asks. As soon as the day is there the heart fills, the number rolls into the sky, the
// paper comes out from under the picture, and through the gate they go: one film, the same two, the same land.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Roll from "../../../shared/Roll.jsx";
import { phoneDay } from "../../../lib/days.js";
import { localStore } from "../../../lib/deviceUser.js";
import { haptic } from "../../../lib/native.js";
import { useResting } from "../../../shared/resting.js";
import { EASE, still } from "../../../shared/edit/motion.js";
import { Bead, Charm } from "./charms.jsx";
import { dayOfDate, howLong, milestones, nextUp, withOwn } from "./milestones.js";
import { useRoadShown } from "./roadShown.js";
import WalkScene, { SkyOnly, useHere } from "./walk.jsx";
import "./days.css";

const number = (n) => n.toLocaleString("en-GB");
export const nice = (date, options = { day: "numeric", month: "short", year: "numeric" }) => new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(Date.parse(`${date}T12:00:00Z`)).toLowerCase().replace(",", "");
export const inDays = (n) => (n === 1 ? "tomorrow" : `in ${number(n)} days`);

/** The light changes slowly: looked at once a minute. */
export function useSlowNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const look = () => !document.hidden && setNow(Date.now());
    const timer = setInterval(look, 60_000);
    document.addEventListener("visibilitychange", look);
    return () => (clearInterval(timer), document.removeEventListener("visibilitychange", look));
  }, []);
  return now;
}

/** "413 days together", in the sky over them: the same on the card and on the whole road. */
export function Together({ day, since, today, rise = null }) {
  return (
    <span className="days__top" aria-hidden="true">
      <span className="days__number">
        <Roll value={day} rise={rise} group />
      </span>
      <span className="days__words">
        <b>{day === 1 ? "day together" : "days together"}</b>
        <span>{day < 32 ? `since ${nice(since, { weekday: "long", day: "numeric", month: "long" })}` : howLong(since, today)}</span>
      </span>
    </span>
  );
}

function Confetti() {
  return (
    <span className="days__confetti" aria-hidden="true">
      {Array.from({ length: 22 }, (_, i) => (
        <i key={i} style={{ "--x": `${((i * 61) % 100) - 50}`, "--r": `${(i * 47) % 360}deg`, "--i": i % 6 }} data-tone={i % 4} />
      ))}
    </span>
  );
}

/** The thread from the day it began, over today, to the next thing: how near it is, is how near today stands to it. */
function Thread({ since, next, day, from }) {
  const far = next ? Math.min(1, Math.max(0, (day - from) / (next.day - from))) : 0;
  return (
    <span className="days__thread" style={{ "--at": 0.3 + far * 0.42 }} aria-hidden="true">
      <i className="days__line" />
      <i className="days__line days__line--had" />
      <span className="days__knot days__knot--first">
        <Charm name="heart" size={34} />
      </span>
      <span className="days__knot days__knot--now">
        <svg width="22" height="21" viewBox="0 0 24 23"><path d="M12 20.500S3 14.700 3 8.600A4.900 4.900 0 0 1 12 6.200a4.900 4.900 0 0 1 9 2.400c0 6.100-9 11.900-9 11.900Z" /></svg>
      </span>
      {next && <span className="days__knot days__knot--next">{next.big ? <Charm name={next.charm} size={38} ghost /> : <Bead name={next.bead} size={26} ghost />}</span>}
      <span className="days__under">
        <b>day one</b>
        {nice(since)}
      </span>
      {next && (
        <span className="days__under days__under--next">
          <b>{next.big || /[a-z]/.test(next.short) ? next.label : `day ${next.short}`}</b>
          {inDays(next.day - day)}
        </span>
      )}
    </span>
  );
}

/** The day the card shows: a new one a moment later, when the sheet it was chosen on has gone and they can be seen. */
function useDayOne(since) {
  const [shown, setShown] = useState(since);
  useEffect(() => {
    if (since === shown) return undefined;
    if (shown || !since || still()) return void setShown(since);
    const timer = setTimeout(() => setShown(since), 640);
    return () => clearTimeout(timer);
  }, [since, shown]);
  return shown;
}

const FILM = 720;
/** The paper comes out from under the picture, and what lies below the card makes room for it. */
function useUnrolling(card, begun) {
  const was = useRef({ begun, tall: 0 });
  const [film, setFilm] = useState(false);
  useLayoutEffect(() => {
    const node = card.current;
    const before = was.current;
    was.current = { begun, tall: node.offsetHeight };
    if (before.begun || !begun || !before.tall || still() || !node.animate) return undefined;
    setFilm(true);
    const more = was.current.tall - before.tall;
    const go = { duration: FILM, delay: 420, easing: EASE.go, fill: "backwards" };
    const moved = [node.querySelector(".days__paper")];
    for (let next = node.nextElementSibling; next; next = next.nextElementSibling) moved.push(next);
    const runs = moved.map((one) => one.animate([{ transform: `translateY(${-more}px)` }, { transform: "none" }], go));
    haptic("success");
    const timer = setTimeout(() => setFilm(false), 1500);
    return () => (clearTimeout(timer), runs.forEach((run) => run.cancel()), setFilm(false));
  }, [card, begun]);
  // (Its height as it was, for when that happens.)
  useLayoutEffect(() => {
    was.current.tall = card.current.offsetHeight;
  });
  return film;
}

/** What the card asks, in the sky and on the paper. */
const Question = ({ leaving = false }) => (
  <span className="days__question" data-leaving={leaving || undefined} aria-hidden="true">
    when did you two begin?
  </span>
);
const Ask = ({ leaving = false }) => (
  <span className="days__ask" data-leaving={leaving || undefined} aria-hidden="true">
    <span>choose your day one, and every day from then on counts.</span>
    <b className="days__choose">choose the day</b>
  </span>
);

/**
 * Until the phone has looked, nobody knows whether there is a day one. Somebody who had one the last time isn't asked for it
 * again: a bit of sky, for as long as that takes. And a day that only comes now because the phone was still looking is
 * no news: nothing is celebrated (`turn`: the card begins anew with it).
 */
const HAD = "days-begun";
export default function DaysCard(props) {
  const here = useHere(useSlowNow());
  const [soon, setSoon] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setSoon(false), 4000);
    return () => clearTimeout(timer);
  }, []);
  const since = props.since ?? null;
  const [was, setWas] = useState({ since, turn: 0 });
  if (was.since !== since) setWas({ since, turn: was.turn + (soon && !was.since ? 1 : 0) });
  useEffect(() => {
    if (since) localStore.setItem(HAD, "1");
    else if (!soon) localStore.removeItem(HAD);
  }, [since, soon]);
  if (soon && !since && localStore.getItem(HAD))
    return (
      <span className="profile-card days" aria-hidden="true">
        <SkyOnly here={here} />
        <span className="days__paper days__paper--blank" />
      </span>
    );
  return <Days key={was.turn} {...props} here={here} onSet={() => (setSoon(false), props.onSet())} />;
}

function Days({ since, own, story = "", kinds, here, onOpen, onSet }) {
  const today = phoneDay();
  const first = useDayOne(since && since <= today ? since : null);
  const begun = Boolean(first);
  const card = useRef(null);
  const film = useUnrolling(card, begun);
  useResting(card);
  const shown = useRoadShown(); // the whole road is open: it's walking there now
  const day = begun ? dayOfDate(first, today) : null;
  const list = useMemo(() => (begun ? withOwn(milestones(first, day + 1100), first, own) : []), [begun, first, day, own]);
  const { today: reached, small } = nextUp(list, day ?? 0);
  // The day itself is celebrated once on each phone, as the card comes into view.
  const [party, setParty] = useState(false);
  useEffect(() => {
    if (!begun || !reached.length || !card.current) return undefined;
    const mark = `days-party:${first}:${day}`;
    if (localStore.getItem(mark)) return undefined;
    const watch = new IntersectionObserver(
      (reports) => {
        const entry = reports.at(-1);
        if (!entry.isIntersecting) return;
        watch.disconnect();
        localStore.setItem(mark, "1");
        setTimeout(() => {
          setParty(true);
          haptic("success");
        }, 900);
      },
      { threshold: 0.6 },
    );
    watch.observe(card.current);
    return () => watch.disconnect();
  }, [day, first, begun, reached.length]);

  const now = reached.find((m) => m.big) ?? reached[0];
  const last = begun ? (list.filter((m) => m.day <= day).at(-1)?.day ?? 1) : 1;
  const says = begun
    ? [`${number(day)} days together, since ${nice(first)}.`, story && `how it began: ${story}.`, now && `today: ${now.label}.`, small && `next: ${small.label}, ${inDays(small.day - day)}.`, "open the whole road."].filter(Boolean).join(" ")
    : "when did you two begin? choose your day one, and every day from then on counts.";
  return (
    <button ref={card} type="button" className="profile-card days" data-party={party || undefined} data-film={film || undefined} onClick={begun ? onOpen : onSet} aria-label={says}>
      <WalkScene kinds={kinds} here={here} day={day} words={begun ? `day ${number(day)}` : ""} glad={Boolean(now)} on={!shown.on} after={shown.scene}>
        {begun && <Together day={day} since={first} today={today} rise={film ? `days:${first}` : "days"} />}
        {(!begun || film) && <Question leaving={begun} />}
      </WalkScene>
      <span className="days__paper" aria-hidden="true">
        {begun && (
          <span className="days__page">
            {now && (
              <span className="days__today">
                <Charm name={now.big ? now.charm : "heart"} size={44} />
                <b>{now.label}, today</b>
              </span>
            )}
            <span className="days__story">
              <small>how it began</small>
              {story ? <q>{story}</q> : <q className="is-day">{nice(first, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</q>}
            </span>
            <Thread since={first} next={small} day={day} from={last} />
            <span className="days__more">
              see the whole road
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5.500 15.500 12 9 18.500" /></svg>
            </span>
          </span>
        )}
        {(!begun || film) && <Ask leaving={begun} />}
      </span>
      {party && <Confetti />}
    </button>
  );
}
