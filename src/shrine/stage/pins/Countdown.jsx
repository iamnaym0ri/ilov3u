// "counting down" (round 3): a tear-off calendar. A big number of days, "days until", and what for. The page tears off
// when the number isn't the one this phone last saw; the day itself has flags and a heart on it, and after it the
// calendar says how long ago it was.
import { useEffect, useRef, useState } from "react";
import { haptic } from "../../../lib/native.js";
import { play, still } from "../items/motion.js";
import { calendar } from "../taps/board.js";
import { RubyHeart } from "../art.jsx";
import { recall, remember } from "./memory.js";
import { useStir } from "./stir.js";
import { dayOf, dayWords, daysTo, someDay } from "./words.js";

/** Today (YYYY-MM-DD), also after midnight with the app open, or when it comes back the next morning. */
export function useToday() {
  const [today, setToday] = useState(() => dayOf(Date.now()));
  useEffect(() => {
    let timer = 0;
    const look = () => {
      clearTimeout(timer);
      setToday(dayOf(Date.now()));
      const night = new Date();
      night.setHours(24, 0, 2, 0);
      timer = setTimeout(look, night.getTime() - Date.now());
    };
    look();
    document.addEventListener("visibilitychange", look);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", look);
    };
  }, []);
  return today;
}

const FLAGS = ["red", "gold", "dusk", "lilac", "leaf", "red", "gold"];
/** Paper flags on a thread, for the day itself. */
const Flags = () => (
  <svg className="pin-cal__flags" viewBox="0 0 168 34" aria-hidden="true" focusable="false">
    <path className="pin-cal__thread" d="M-6 3Q84 27 174 3" />
    {FLAGS.map((tone, i) => {
      const x = 12 + i * 24;
      const y = 3 + 12 * (1 - ((x - 84) / 90) ** 2);
      return <path key={i} className="pin-cal__flag" style={{ "--n": i }} fill={`var(--i-${tone}-2)`} stroke={`var(--i-${tone}-4)`} d={`M${x - 8} ${y - 0.6}h16l-8 14.5Z`} />;
    })}
  </svg>
);

/** One page: what's on it for `days` to go. */
function Page({ days, what, date, today }) {
  const n = Math.abs(days).toLocaleString("en-GB");
  const say = days > 0 ? (days === 1 ? "day until" : "days until") : days === -1 ? "day since" : "days since";
  return (
    <>
      {days === 0 ? (
        <>
          <Flags />
          <span className="pin-cal__today">
            today
            <RubyHeart className="pin-cal__heart" />
          </span>
        </>
      ) : (
        <>
          <span className="pin-cal__days" data-long={n.length > 3 || undefined}>
            {n}
          </span>
          <span className="pin-cal__say">{say}</span>
        </>
      )}
      <span className="pin-cal__what">{what || someDay(date)}</span>
    </>
  );
}

export function Countdown({ pin, spot, editing, front }) {
  const today = useToday();
  const root = useRef(null);
  const page = useRef(null);
  const [old, setOld] = useState(null); // the page that comes off: how many days it said
  const date = pin.date ?? today;
  const days = daysTo(date, today);
  const what = pin.items[0] ?? "";

  // Once it's really in sight: yesterday's page is torn off, once.
  useEffect(() => {
    if (editing || !front || !root.current || typeof IntersectionObserver === "undefined") return undefined;
    const last = recall("days", pin.id);
    if (last === days) return undefined;
    if (typeof last !== "number" || still()) return void remember("days", pin.id, days);
    setOld(last);
    let timer = 0;
    const eye = new IntersectionObserver(
      ([entry]) => {
        clearTimeout(timer);
        if (entry.isIntersecting)
          timer = setTimeout(() => {
            eye.disconnect();
            remember("days", pin.id, days);
            tear();
          }, 700);
      },
      { threshold: 0.8 },
    );
    eye.observe(root.current);
    return () => {
      clearTimeout(timer);
      eye.disconnect();
    };
  }, [pin.id, days, editing, front]);

  /** It gives along the binding from one side to the other, hangs by a corner for a moment, and is gone. */
  const tear = () => {
    const sheet = root.current?.querySelector(".pin-cal__old");
    if (!sheet) return setOld(null);
    haptic("light");
    play(
      sheet,
      [
        { transform: "none", opacity: 1, easing: "cubic-bezier(.45, 0, .4, 1)" },
        { transform: "translateY(3px) rotate(1.4deg)", offset: 0.16, easing: "cubic-bezier(.45, 0, .4, 1)" },
        { transform: "translateY(10px) rotate(7deg)", offset: 0.4, easing: "cubic-bezier(.5, 0, .9, .6)" },
        { transform: "translate(8px, 54px) rotate(13deg)", opacity: 1, offset: 0.72, easing: "linear" },
        { transform: "translate(18px, 124px) rotate(19deg)", opacity: 0 },
      ],
      { duration: 980, fill: "forwards" },
    ).then(() => {
      setOld(null);
      if (days === 0) party();
    });
  };
  const party = () => root.current?.querySelectorAll(".pin-cal__flag").forEach((flag, i) => play(flag, [0, 16, -12, 8, -4, 0].map((deg) => ({ transform: `rotate(${deg}deg)` })), { duration: 1100, delay: i * 45 }));
  /** Its pages stir: the front one lifts and falls back. (Pressed, they run on to the day itself: taps/board.js.) */
  const riffle = (by = 1) => {
    play(page.current, [{ transform: "none" }, { transform: `scaleY(${1 - 0.1 * by}) skewX(${-2.4 * by}deg)`, offset: 0.32 }, { transform: `scaleY(${1 + 0.012 * by}) skewX(${0.7 * by}deg)`, offset: 0.66 }, { transform: "none" }], { duration: 620 });
    if (days === 0) party();
  };
  useStir(root, () => (days === 0 ? party() : riffle(0.55)));
  const said = days > 0 ? `${days} ${days === 1 ? "day" : "days"} until ${what || dayWords(date)}` : days === 0 ? `today: ${what || "the day"}` : `${-days} ${days === -1 ? "day" : "days"} since ${what || dayWords(date)}`;
  return (
    <section ref={root} className="shrine-pin shrine-pin--countdown" {...spot} data-lively="own" data-day={days > 0 ? "coming" : days < 0 ? "past" : "today"} onClick={() => (days === 0 ? (haptic("light"), riffle()) : calendar(root.current, page.current, days))}>
      <span className="sr-only">{`counting down. ${said}, ${dayWords(date, { today })}`}</span>
      <span className="pin-cal__pages" aria-hidden="true" />
      <span className="pin-cal__head" aria-hidden="true">
        <i />
        {dayWords(date, { today })}
        <i />
      </span>
      <span ref={page} className="pin-cal__page" aria-hidden="true">
        <Page days={days} what={what} date={date} today={today} />
      </span>
      {old !== null && (
        <span className="pin-cal__page pin-cal__old" aria-hidden="true">
          <Page days={old} what={what} date={date} today={today} />
        </span>
      )}
    </section>
  );
}
