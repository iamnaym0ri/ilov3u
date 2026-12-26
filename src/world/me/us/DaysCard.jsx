// Days together, counting up (round 2). The number climbs to today. Under it a piece of their journey: the
// red thread strung over the hills like bunting, with a bead for every small victory and a charm for every
// big one (the last few they have, the next ones as dotted outlines), and the two of them walking under
// it hand in hand, in the season it is. A tap opens the whole journey (ThreadSheet.jsx).
import { useEffect, useMemo, useRef, useState } from "react";
import Roll from "../../../shared/Roll.jsx";
import { phoneDay } from "../../../lib/days.js";
import { localStore } from "../../../lib/deviceUser.js";
import { haptic } from "../../../lib/native.js";
import { phoneZone } from "../../../../shared/timeZone.js";
import { Bead, Charm } from "./charms.jsx";
import { Critter } from "./critters.jsx";
import { Drift, Ground, Pine, Tree } from "./land.jsx";
import { useResting } from "../../../shared/resting.js";
import { dayOfDate, howLong, milestones, nextUp, withOwn } from "./milestones.js";
import { placeOf, seasonOf } from "./sky.js";
import "./critters.css";
import "./days.css";

const W = 370;
const H = 186;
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

/** What the card shows: up to three behind, today, up to three ahead (a big one always). */
export function pieceOf(list, day) {
  const near = list.filter((m) => m.day > day).slice(0, 3);
  const big = list.find((m) => m.big && m.day > day);
  if (big && !near.includes(big)) near.splice(near.length - 1, 1, big);
  return { behind: list.filter((m) => m.day < day).slice(-3), ahead: near };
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

/** The two of them, walking on, hand in hand. */
function Pair({ kinds, x = W / 2, happy = false }) {
  return (
    <span className="days__pair" style={{ left: `${(Math.min(W - 60, Math.max(60, x)) / W) * 100}%` }}>
      <Critter name={kinds[0]} size={50} mood={happy ? "happy" : "awake"} walking={!happy} />
      <Critter name={kinds[1]} size={50} mood={happy ? "happy" : "awake"} walking={!happy} />
      <svg className="days__hands" width="22" height="14" viewBox="0 0 22 14">
        <path d="M1 3q10 9 20 0" fill="none" stroke="#c32344" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    </span>
  );
}

const Hills = ({ season }) => (
  <>
    <path className="days__hill days__hill--far" d={`M0 128C44 108 84 112 128 126s86 10 128-4 78-12 114 0V${H}H0Z`} />
    <Pine season={season} x={34} y={122} s={0.62} i={0} />
    <Pine season={season} x={52} y={124} s={0.46} i={2} />
    <Tree season={season} x={318} y={124} s={0.72} i={1} />
    <Pine season={season} x={344} y={124} s={0.54} i={3} />
    <path className="days__hill" d={`M0 150C62 136 122 156 185 148s128-12 185 2V${H}H0Z`} />
    <g transform="translate(18 172)">
      <Ground season={season} i={1} />
    </g>
    <g transform="translate(350 176) scale(1.1)">
      <Ground season={season} i={4} />
    </g>
  </>
);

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
        <span className="days__scene" data-season={season} aria-hidden="true">
          <svg viewBox={`0 0 ${W} ${H}`}>
            <path d={line(-4, W + 4)} className="days__ahead" />
            <Hills season={season} />
          </svg>
          <Pair kinds={kinds} />
        </span>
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
      <span className="days__scene" data-season={season} aria-hidden="true">
        <svg viewBox={`0 0 ${W} ${H}`}>
          <Hills season={season} />
          <path d={line(-4, W + 4)} className="days__ahead" />
          <path d={line(-4, knot)} className="days__done" pathLength="1" />
        </svg>
        {spots.map((m, i) => (
          <span key={`${m.day}-${m.id ?? ""}`} className="days__spot" data-big={m.big || undefined} data-had={m.had || undefined} style={{ left: `${(m.x / W) * 100}%`, top: `${(bow(m.x) / H) * 100}%`, "--i": i }}>
            <i />
            {m.big ? <Charm name={m.charm} size={42} ghost={!m.had} /> : <Bead name={m.bead} size={24} ghost={!m.had} />}
            <small>{m.short}</small>
          </span>
        ))}
        <span className="days__now" style={{ left: `${(knot / W) * 100}%`, top: `${(bow(knot) / H) * 100}%` }}>
          <Charm name={now?.charm ?? "heart"} size={now?.big ? 48 : 30} />
          <small>{now ? now.short : "today"}</small>
        </span>
        <Pair kinds={kinds} x={knot} happy={Boolean(now)} />
        <svg className="days__front" viewBox={`0 0 ${W} ${H}`}>
          <Drift season={season} from={6} to={W - 6} dark={0} />
        </svg>
      </span>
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
