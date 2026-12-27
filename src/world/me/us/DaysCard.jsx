// Their days together (round 2), and the road they came by (round 4): the two of them walk along it side by side, the land
// going by with their steps under the real sky of this moment (walk.jsx), the number in the sky over them. Under it how it
// began, in their own words, and the red thread from that day over today to what comes next. A tap opens the whole road
// out of this very scene (ThreadSheet.jsx).
import { useEffect, useMemo, useRef, useState } from "react";
import Roll from "../../../shared/Roll.jsx";
import { phoneDay } from "../../../lib/days.js";
import { localStore } from "../../../lib/deviceUser.js";
import { haptic } from "../../../lib/native.js";
import { useResting } from "../../../shared/resting.js";
import { Bead, Charm } from "./charms.jsx";
import { dayOfDate, howLong, milestones, nextUp, withOwn } from "./milestones.js";
import { useRoadShown } from "./roadShown.js";
import WalkScene, { useHere } from "./walk.jsx";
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

/** No day one yet: the two of them are on their way already, and the card asks when it began. */
function NotYet({ kinds, onSet }) {
  const here = useHere(useSlowNow());
  return (
    <button type="button" className="profile-card days days--empty" onClick={onSet}>
      <WalkScene kinds={kinds} here={here} words="day one" />
      <span className="days__paper">
        <b className="days__title">when did you two begin?</b>
        <span className="days__ask">set your day one, and every day from then on counts.</span>
      </span>
    </button>
  );
}

export default function DaysCard({ since, own, story, kinds, onOpen, onSet }) {
  const today = phoneDay();
  if (!since || since > today) return <NotYet kinds={kinds} onSet={onSet} />;
  return <Days since={since} today={today} own={own} story={story} kinds={kinds} onOpen={onOpen} />;
}

function Days({ since, today, own, story = "", kinds, onOpen }) {
  const here = useHere(useSlowNow());
  const shown = useRoadShown(); // the whole road is open: it's walking there now
  const day = dayOfDate(since, today);
  const list = useMemo(() => withOwn(milestones(since, day + 1100), since, own), [since, day, own]);
  const { today: reached, small } = nextUp(list, day);
  // The day itself is celebrated once on each phone, as the card comes into view.
  const [party, setParty] = useState(false);
  const card = useRef(null);
  useResting(card);
  useEffect(() => {
    if (!reached.length || !card.current) return undefined;
    const mark = `days-party:${since}:${day}`;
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
  }, [day, since, reached.length]);


  const now = reached.find((m) => m.big) ?? reached[0];
  const last = list.filter((m) => m.day <= day).at(-1)?.day ?? 1;
  const says = [`${number(day)} days together, since ${nice(since)}.`, story && `how it began: ${story}.`, now && `today: ${now.label}.`, small && `next: ${small.label}, ${inDays(small.day - day)}.`, "open the whole road."].filter(Boolean).join(" ");
  return (
    <button ref={card} type="button" className="profile-card days" data-party={party || undefined} onClick={onOpen} aria-label={says}>
      <WalkScene kinds={kinds} here={here} words={`day ${number(day)}`} glad={Boolean(now)} on={!shown.on} after={shown.scene}>
        <Together day={day} since={since} today={today} rise="days" />
      </WalkScene>
      <span className="days__paper" aria-hidden="true">
        {now && (
          <span className="days__today">
            <Charm name={now.big ? now.charm : "heart"} size={44} />
            <b>{now.label}, today</b>
          </span>
        )}
        <span className="days__story">
          <small>how it began</small>
          {story ? <q>{story}</q> : <q className="is-day">{nice(since, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</q>}
        </span>
        <Thread since={since} next={small} day={day} from={last} />
        <span className="days__more">
          see the whole road
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5.500 15.500 12 9 18.500" /></svg>
        </span>
      </span>
      {party && <Confetti />}
    </button>
  );
}
