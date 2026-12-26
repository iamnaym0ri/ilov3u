// Days together, counting up (round 2). The number climbs to today. Under it a piece of their journey: the
// red thread strung over the hills like bunting, with a bead for every small victory and a charm for every
// big one (the last few they have, the next ones as dotted outlines), and the two of them walking under
// it side by side through the season it is, the land going by with their steps (road.jsx, useWalk.js; round 3). A tap
// opens the whole journey (ThreadSheet.jsx).
import { useEffect, useMemo, useRef, useState } from "react";
import Roll from "../../../shared/Roll.jsx";
import { phoneDay } from "../../../lib/days.js";
import { localStore } from "../../../lib/deviceUser.js";
import { haptic } from "../../../lib/native.js";
import { phoneZone } from "../../../../shared/timeZone.js";
import { Bead, Charm } from "./charms.jsx";
import { Critter, stepTime } from "./critters.jsx";
import { Drift } from "./land.jsx";
import { Strip, World } from "./road.jsx";
import { SPEED, useWalk } from "./useWalk.js";
import { usePageScheme } from "../../../shrine/stage/useScene.js";
import { useResting } from "../../../shared/resting.js";
import { dayOfDate, howLong, milestones, nextUp, withOwn } from "./milestones.js";
import { placeOf, seasonOf } from "./sky.js";
import "./critters.css";
import "./days.css";

const W = 370;
const H = 204;
const FOOT = 23; // the ground, above the scene's bottom
const ZOOM = 0.7; // the land is small here: nothing in it reaches the garland
const WHO = 56;
const number = (n) => n.toLocaleString("en-GB");
export const nice = (date, options = { day: "numeric", month: "short", year: "numeric" }) => new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(Date.parse(`${date}T12:00:00Z`)).toLowerCase().replace(",", "");
export const inDays = (n) => (n === 1 ? "tomorrow" : `in ${number(n)} days`);

/** The thread hangs in soft bows between its knots. */
const bow = (x) => 34 + Math.abs(Math.sin((x / W) * Math.PI * 3)) * 13;
const line = (from, to) => {
  let d = `M${from} ${bow(from).toFixed(1)}`;
  for (let x = from + 5; x < to; x += 5) d += `L${x.toFixed(1)} ${bow(x).toFixed(1)}`;
  return `${d}L${to.toFixed(1)} ${bow(to).toFixed(1)}`;
};

/** What the card shows: up to two behind, today, two ahead (a big one always): room for each one's words. */
export function pieceOf(list, day) {
  const near = list.filter((m) => m.day > day).slice(0, 2);
  const big = list.find((m) => m.big && m.day > day);
  if (big && !near.includes(big)) near.splice(near.length - 1, 1, big);
  return { behind: list.filter((m) => m.day < day).slice(-2), ahead: near };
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

/** What comes next: its bead or its charm, how long until it's theirs, and how far along they are. */
const Next = ({ m, day, from }) => (
  <span className="days__cell">
    {m.big ? <Charm name={m.charm} size={34} ghost /> : <Bead name={m.bead} size={24} ghost />}
    <span>
      <b>{m.big ? m.label : `day ${m.short}`}</b>
      <span>{inDays(m.day - day)}</span>
    </span>
    <i style={{ "--p": Math.max(0.03, (day - from) / (m.day - from)) }} />
  </span>
);

/** The two of them on their way, side by side: a small world of its own that rests out of sight. `glad`: today's a day to hop. */
function Way({ kinds, season, words, glad = false, children }) {
  const root = useRef(null);
  const night = usePageScheme() === "dark";
  const { doing } = useWalk(root, "days", 0, ZOOM);
  const scene = { season, light: night ? 0.2 : 1, height: H, foot: FOOT, zoom: ZOOM };
  const pose = (what) => ({ walking: what === "walk", sit: what === "sit", mood: what !== "walk" && what !== "sit" && (glad || what === "happy") ? "happy" : "awake", wave: what === "wave" });
  return (
    <span ref={root} className="days__scene" data-season={season} aria-hidden="true">
      <World words={words} {...scene} />
      {children}
      {[0, 1].map((i) => (
        <span key={i} className="days__who" style={{ left: `${((W / 2 + (i ? 3 : -3 - WHO)) / W) * 100}%`, width: `${(WHO / W) * 100}%`, bottom: `${((FOOT - 4) / H) * 100}%` }}>
          <Critter name={kinds[i]} size="100%" step={stepTime(kinds[i], WHO, SPEED * ZOOM)} {...pose(doing[i])} flip={i > 0 && doing[1] !== "walk"} />
        </span>
      ))}
      <Strip kind="front" {...scene} />
      <svg className="days__front" viewBox={`0 0 ${W} ${H}`}>
        <Drift season={season} from={6} to={W - 6} dark={night ? 1 : 0} />
      </svg>
    </span>
  );
}

export default function DaysCard({ since, own, kinds, onOpen, onSet }) {
  const today = phoneDay();
  const day = since && since <= today ? dayOfDate(since, today) : null;
  const list = useMemo(() => (day ? withOwn(milestones(since, day + 1100), since, own) : []), [since, day, own]);
  const { today: reached, small, big } = nextUp(list, day ?? 0);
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
  const season = seasonOf(placeOf(phoneZone()), Date.now());

  if (!day)
    return (
      <button type="button" className="profile-card days days--empty" onClick={onSet}>
        <Way kinds={kinds} season={season} words="day one">
          <svg className="days__line" viewBox={`0 0 ${W} ${H}`}>
            <path d={line(-4, W + 4)} className="days__ahead" />
          </svg>
        </Way>
        <b>when did you two begin?</b>
        <span className="days__ask">set your day one, and every day from then on counts.</span>
      </button>
    );

  const { behind, ahead } = pieceOf(list, day);
  // Even places: what's behind on the left, today in its turn, what's ahead on the right.
  const slots = behind.length + ahead.length + 1;
  const place = (i) => 26 + ((i + 0.5) / slots) * (W - 52);
  const spots = [...behind.map((m, i) => ({ ...m, x: place(i), had: true })), ...ahead.map((m, i) => ({ ...m, x: place(behind.length + 1 + i), had: false }))];
  const knot = place(behind.length);
  const room = Math.floor((W - 52) / slots) - 6; // for the words under each: they never touch their neighbour's
  const now = reached.find((m) => m.big) ?? reached[0];
  const lastSmall = behind.at(-1)?.day ?? 1;
  const lastBig = list.filter((m) => m.big && m.day <= day).at(-1)?.day ?? 1;
  return (
    <button ref={card} type="button" className="profile-card days" data-party={party || undefined} data-today={now ? "" : undefined} onClick={onOpen} aria-label={`${number(day)} days together, since ${nice(since)}.${now ? ` today: ${now.label}.` : ""}${small ? ` next: ${small.label}, ${inDays(small.day - day)}.` : ""} open your whole journey.`}>
      <span className="days__top" aria-hidden="true">
        <span className="days__number">
          <Roll value={day} rise="days" group />
        </span>
        <span className="days__words">
          <b>{day === 1 ? "day together" : "days together"}</b>
          <span>{howLong(since, today)}</span>
        </span>
      </span>
      <Way kinds={kinds} season={season} words={`day ${number(day)}`} glad={Boolean(now)}>
        <svg className="days__line" viewBox={`0 0 ${W} ${H}`}>
          <path d={line(-4, W + 4)} className="days__ahead" />
          <path d={line(-4, knot)} className="days__done" pathLength="1" />
        </svg>
        {spots.map((m, i) => (
          <span key={`${m.day}-${m.id ?? ""}`} className="days__spot" data-big={m.big || undefined} data-had={m.had || undefined} style={{ left: `${(m.x / W) * 100}%`, top: `${(bow(m.x) / H) * 100}%`, "--i": i, "--room": `${room}px` }}>
            <i />
            {m.big ? <Charm name={m.charm} size={42} ghost={!m.had} /> : <Bead name={m.bead} size={24} ghost={!m.had} />}
            <small>{m.short}</small>
          </span>
        ))}
        <span className="days__now" style={{ left: `${(knot / W) * 100}%`, top: `${(bow(knot) / H) * 100}%` }}>
          <Charm name={now?.charm ?? "heart"} size={now?.big ? 48 : 30} />
          <small>{now ? now.short : "today"}</small>
        </span>
      </Way>
      {now ? (
        <span className="days__today" aria-hidden="true">
          <b>{now.label}, today</b>
          {small && (
            <span>
              next: {small.big ? small.label : `day ${small.short}`}, {inDays(small.day - day)}
            </span>
          )}
        </span>
      ) : (
        <span className="days__next" aria-hidden="true">
          {small && <Next m={small} day={day} from={lastSmall} />}
          {big && big !== small && <Next m={big} day={day} from={lastBig} />}
        </span>
      )}
      {party && <Confetti />}
    </button>
  );
}
