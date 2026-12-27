// How far apart, and when you meet (round 2; the source app's meet card, grown up). One card, two skies: the left half
// is over this person, the right half over the partner, each by the real sun and moon there (sky.js), its own season and,
// lightly, its own weather (air.jsx, lib/weather.js). Round 4: the two of them stay where they are, each in their own
// place (sides.jsx), sitting or standing as each likes best (`stance` in their card), and what's between them is their
// real distance: side by side on one bench in the same town, at either edge with the sea between them an ocean apart. When
// it changes they walk over, once. The hour is what one sees first; the walking is on the road of their days (DaysCard.jsx).
// Never a map of real places (M6): the distance is the same rounded number as before.
import { memo, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFirstTime } from "../../../shared/firstTime.js";
import { useResting } from "../../../shared/resting.js";
import { still as calm } from "../../../shared/edit/motion.js";
import Roll from "../../../shared/Roll.jsx";
import { countdown, progress, wallClock } from "../../../../shared/meetCountdown.js";
import { OWN_REGION_TEXT, PARTNER_REGION_TEXT, roundDistance } from "../../../../shared/distance.js";
import { clockText, milesHere } from "../../../../shared/phoneUnits.js";
import { phoneZone } from "../../../../shared/timeZone.js";
import { newClientId, useSendMessage } from "../../../lib/chat.js";
import { localStore } from "../../../lib/deviceUser.js";
import { haptic } from "../../../lib/native.js";
import { phoneDay, useDistanceSwitch } from "../../../lib/days.js";
import { usePartnerPresence } from "../../../lib/presence.js";
import { useSession } from "../../../lib/session.js";
import { degrees, feltAs, tellWords, useWeather, useWeatherMark } from "../../../lib/weather.js";
import { Air, Boat, Heaven, Mist } from "./air.jsx";
import { critterOf, stepTime, stanceOf } from "./critters.jsx";
import { GROUND, H, SEAT, Sides, W, betweenOf } from "./sides.jsx";
import { groundOf, moonAt, moonPhase, placeOf, skyOf, sunAt, wayOf } from "./sky.js";
import { Dressed, Umbrella } from "./wear.jsx";
import "./critters.css";
import "./apart.css";

const WHO = 70; // how wide each of them is drawn
const TOGETHER = 47; // between their middles when they're side by side
/**
 * What's between the two of them, from their real distance: touching in the same place, a little apart in the same town,
 * then farther and farther, at either edge an ocean apart. No distance shared: a calm middle place that says nothing.
 */
export function gapOf(km, joined = false) {
  if (joined || (km != null && km < 5)) return TOGETHER;
  if (km == null) return 156;
  const far = roundDistance(km)?.value ?? km; // (the same rounded number as the words under it)
  return 92 + Math.min(1, Math.log10(far / 5) / Math.log10(15_000 / 5)) ** 0.9 * 172;
}
export const standsOf = (km, joined) => {
  const gap = gapOf(km, joined);
  return [W / 2 - gap / 2, W / 2 + gap / 2];
};

/** The thread between them: from hand to hand, a wide arc over what lies between; nearby it hangs in a small bow. */
const threadOf = ([a, b], ups) => {
  const from = [a + 13, GROUND - 25 - ups[0]], to = [b - 13, GROUND - 25 - ups[1]];
  const wide = to[0] - from[0];
  const middle = (from[1] + to[1]) / 2;
  if (wide < 48) return { from: [a + 4, middle], to: [b - 4, middle], mid: [W / 2, middle], close: true };
  return { from, to, mid: [W / 2, wide < 100 ? middle - 46 : middle - Math.min(136, 40 + wide * 0.46)] };
};
const at = ({ from, to, mid }, t) => [0, 1].map((k) => (1 - t) ** 2 * from[k] + 2 * (1 - t) * t * mid[k] + t * t * to[k]);
const seconds = (n) => n * 1000;

/** The heart on the thread, and a light that runs along it now and then; `sent` (a new number) sends the heart over to them. */
const Thread = memo(function Thread({ stands, ups, sent }) {
  const thread = useMemo(() => threadOf(stands, ups), [stands, ups]);
  const spark = useRef(null);
  const heart = useRef(null);
  const steps = useMemo(() => Array.from({ length: 25 }, (_, i) => i / 24), []);
  const put = useCallback((t) => { const [x, y] = at(thread, t); return `translate(${((x / W) * 100).toFixed(2)}%, ${((y / H) * 100).toFixed(2)}%)`; }, [thread]);
  useEffect(() => {
    const node = spark.current;
    if (thread.close || !node?.animate || calm()) return undefined;
    const frame = (t, offset) => ({ transform: put(t), offset, easing: "linear" });
    const run = node.animate([...steps.map((t) => frame(t, t * 0.2)), frame(1, 0.49), ...steps.map((t) => frame(1 - t, 0.5 + t * 0.2)), frame(0, 1)], { duration: seconds(14), iterations: Infinity });
    const show = node.firstChild.animate([0, 0.03, 0.17, 0.2, 0.5, 0.53, 0.67, 0.7, 1].map((offset, i) => ({ offset, opacity: [0, 1, 1, 0, 0, 1, 1, 0, 0][i] })), { duration: seconds(14), iterations: Infinity });
    return () => (run.cancel(), show.cancel());
  }, [thread, put, steps]);
  useEffect(() => {
    if (!sent || thread.close || calm()) return undefined;
    // Off to them, and a new one grows in its place.
    const run = heart.current?.animate?.([...steps.slice(12).map((t) => ({ transform: put(t), offset: ((t - 0.5) / 0.5) * 0.62, easing: "linear" })), { transform: put(1), offset: 0.63 }, { transform: put(0.5), offset: 0.64 }, { transform: put(0.5), offset: 1 }], { duration: 1500, easing: "cubic-bezier(.5, 0, .3, 1)" });
    const grow = heart.current?.firstChild.animate?.([{ transform: "none", offset: 0 }, { transform: "scale(1.25)", offset: 0.1 }, { transform: "none", offset: 0.55 }, { transform: "scale(0)", offset: 0.64 }, { transform: "scale(0)", offset: 0.68 }, { transform: "scale(1.18)", offset: 0.88 }, { transform: "none", offset: 1 }], { duration: 1500 });
    return () => (run?.cancel(), grow?.cancel());
  }, [sent]); // eslint-disable-line react-hooks/exhaustive-deps
  const d = `M${thread.from.join(" ")}Q${thread.mid.join(" ")} ${thread.to.join(" ")}`;
  // Side by side there's no thread to see: the heart hovers over the two of them.
  const heartAt = thread.close ? `translate(50%, ${((GROUND - 74 - Math.max(...ups)) / H) * 100}%)` : put(0.5);
  return (
    <div className="apart__thread" aria-hidden="true">
      {!thread.close && (
        <svg className="apart__art" viewBox={`0 0 ${W} ${H}`}>
          <path d={d} fill="none" stroke="#fff" strokeWidth="4.6" strokeLinecap="round" opacity=".5" />
          <path d={d} fill="none" stroke="#c32344" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      )}
      <span ref={spark} className="apart__on">
        <i className="apart__spark" />
      </span>
      <span ref={heart} className="apart__on" style={{ transform: heartAt }}>
        <span className="apart__grow">
          <svg className="apart__heart" viewBox="-13 -12 26 24">
            <path d="M0 9S-9 3.200-9-2.800A4.800 4.800 0 0 1 0-4.900 4.800 4.800 0 0 1 9-2.800C9 3.200 0 9 0 9Z" fill="#c32344" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
          </svg>
        </span>
      </span>
    </div>
  );
});

/** Now, looked at every fifteen seconds. */
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const look = () => document.visibilityState === "visible" && setNow(Date.now());
    const timer = setInterval(look, 15_000);
    document.addEventListener("visibilitychange", look);
    return () => (clearInterval(timer), document.removeEventListener("visibilitychange", look));
  }, []);
  return now;
}

/** "sunset 5:31 pm": what the light does next on a side. */
function lightNext(sun, now, zone) {
  const { rise, set } = sun;
  if (!rise || !set) return sun.up ? "sun all day" : "night all day";
  if (now < rise) return `sunrise ${clockText(rise, { timeZone: zone })}`;
  if (now < set) return `sunset ${clockText(set, { timeZone: zone })}`;
  return `sunrise ${clockText(rise + 86_400_000, { timeZone: zone })}`;
}

/** Everything drawn of one side at that moment. Looked at every two minutes: the light isn't seen to change faster. */
function sideOf(place, zone, weather, moment) {
  const sky = skyOf(place, moment, weather);
  const { hour, minute } = wallClock(moment, zone);
  const { rise, set, up } = sky.sun;
  const path = up && rise && set ? Array.from({ length: 13 }, (_, i) => [i / 12, Math.max(0, sunAt(place, rise + ((set - rise) * i) / 12).height)]) : null;
  const ground = groundOf(place, moment, weather);
  return {
    sky: { ...sky, way: wayOf(sky.sun, moment), moon: moonAt(place, moment), phase: moonPhase(moment), path },
    land: { light: Math.round(sky.light * 25) / 25, cast: sky.cast[1] ? sky.cast.join(" ") : "", ground, hour: Math.round((hour + minute / 60) * 5) / 5, wet: ["rain", "storm", "sleet"].includes(weather?.sky) },
    hour: hour + minute / 60,
  };
}
const useSide = (place, zone, weather, moment) => useMemo(() => sideOf(place, zone, weather, moment), [place.lat, place.lon, zone, weather, moment]); // eslint-disable-line react-hooks/exhaustive-deps
/** The same object for as long as it says the same: the land is drawn again only when it looks different. */
function useLand(a, b) {
  const kept = useRef([]);
  const next = [a, b];
  if (kept.current.length !== 2 || next.some((side, i) => Object.keys(side).some((key) => side[key] !== kept.current[i][key]))) kept.current = next;
  return kept.current;
}

/** What the two of them do while they wait: now and then one of them waves, and the other waves back. */
function useWaiting(root, { asleep, glad }) {
  const [doing, setDoing] = useState(["", ""]);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (calm() || typeof IntersectionObserver === "undefined") return undefined;
    let on = false;
    const look = () => setSeen(on && !document.hidden);
    const eye = new IntersectionObserver((reports) => ((on = reports.at(-1).isIntersecting), look()), { threshold: 0.3 });
    eye.observe(root.current);
    document.addEventListener("visibilitychange", look);
    return () => (eye.disconnect(), document.removeEventListener("visibilitychange", look));
  }, [root]);
  const timer = useRef(0);
  const [turn, setTurn] = useState(0);
  const play = useCallback((list, then) => {
    clearTimeout(timer.current);
    const [first, ...rest] = list;
    if (!first) return void then?.();
    setDoing([first[0], first[1]]);
    timer.current = setTimeout(() => play(rest, then), first[2]);
  }, []);
  useEffect(() => {
    if (!seen) return void (clearTimeout(timer.current), setDoing(["", ""]));
    const act = glad ? "happy" : "wave";
    const list = asleep ? [[act, "", 2300], ["", "", 100]] : turn % 2 ? [["", act, 2300], [act, act, 700], [act, "", 1700], ["", "", 100]] : [[act, "", 2300], [act, act, 700], ["", act, 1700], ["", "", 100]];
    timer.current = setTimeout(() => play(list, () => setTurn((n) => n + 1)), turn ? 11_000 + (turn % 3) * 2600 : 3200);
    return () => clearTimeout(timer.current);
  }, [seen, turn, asleep, glad, play]);
  return { doing, seen, hop: (i) => play([[i ? "" : "happy", i ? "happy" : "", 1650], ["", "", 100]], () => setTurn((n) => n + 1)) };
}

/** Where they stood when this phone last looked: when their distance has changed, they walk over from there, once. */
function useMoving(root, stands, seen, water) {
  const key = "apart-stands";
  const nodes = useRef([]);
  const [moving, setMoving] = useState(0); // how many ms they take
  const from = useRef(null);
  from.current ??= (() => {
    // (Nobody walks on the sea: with water between them they come up from the shore.)
    const was = Math.min(Number(localStore.getItem(key)), water ? 104 : W);
    return was > 0 && !calm() ? [was, W - was] : stands;
  })();
  const goes = Math.abs(from.current[0] - stands[0]);
  const ms = goes > 4 ? Math.round(700 + goes * 26) : 0;
  useLayoutEffect(() => {
    if (!ms || !seen || !root.current) return undefined;
    const scale = root.current.offsetWidth / W;
    const runs = nodes.current.map((node, i) => node?.animate?.([{ transform: `translateX(${((from.current[i] - stands[i]) * scale).toFixed(1)}px)` }, { transform: "none" }], { duration: ms, easing: "linear" }));
    setMoving(ms);
    localStore.setItem(key, stands[0].toFixed(1));
    const done = setTimeout(() => ((from.current = stands), setMoving(0)), ms);
    return () => (clearTimeout(done), runs.forEach((run) => run?.cancel()), setMoving(0));
  }, [stands[0], seen]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!ms) localStore.setItem(key, stands[0].toFixed(1));
  }, [stands[0]]); // eslint-disable-line react-hooks/exhaustive-deps
  // Not seen yet: they're still where they were.
  const waiting = ms && !moving ? from.current : null;
  return { nodes, moving, waiting, speed: ms ? (goes / ms) * 1000 : 0, away: stands[0] < from.current[0] };
}

const STAND = Object.freeze(["stand", "stand"]);
/**
 * The two skies, the land and the two of them. `km`: their distance (null: not shared); `weathers`: { mine, theirs };
 * `stances`: "sit" or anything else for each; `still`: only the picture (lists of them in the lab).
 */
export function Skies({ kinds, names, km = null, joined = false, zones, places, now, place = null, soon = false, awake = false, weathers = null, stances = STAND, sent = 0, onMine, onTheirs }) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const root = useRef(null);
  const moment = Math.floor(now / 120_000) * 120_000;
  const mine = useSide(places[0], zones[0], weathers?.mine ?? null, moment);
  const theirs = useSide(places[1], zones[1], weathers?.theirs ?? null, moment);
  const land = useLand(mine.land, theirs.land);
  const between = betweenOf(km, zones, joined);
  const gap = gapOf(km, joined);
  const stands = useMemo(() => [W / 2 - gap / 2, W / 2 + gap / 2], [gap]);
  const one = between === "one";
  const asleep = !joined && !awake && (theirs.hour >= 23 || theirs.hour < 7);
  const glad = joined || soon;
  const { doing, seen, hop } = useWaiting(root, { asleep, glad });
  const { nodes, moving, waiting, speed, away } = useMoving(root, stands, seen, between === "sea");
  // What was sent to them arrives.
  useEffect(() => {
    if (!sent || asleep) return undefined;
    const timer = setTimeout(() => hop(1), calm() ? 0 : 880);
    return () => clearTimeout(timer);
  }, [sent]); // eslint-disable-line react-hooks/exhaustive-deps
  const sits = stances.map((stance) => stance === "sit");
  const ups = useMemo(() => sits.map((sit) => (sit ? SEAT : 0)), [sits[0], sits[1]]); // eslint-disable-line react-hooks/exhaustive-deps
  const seats = useMemo(() => {
    if (one && sits[0] && sits[1]) return [{ key: "both", kind: "bench", x: W / 2, wide: 118 }];
    return [sits[0] && { key: "mine", kind: "bench", x: stands[0], wide: 64 }, sits[1] && { key: "theirs", kind: one ? "bench" : "log", x: stands[1], wide: 60, right: true }].filter(Boolean);
  }, [one, sits[0], sits[1], stands]); // eslint-disable-line react-hooks/exhaustive-deps
  const dressed = [weathers?.mine, weathers?.theirs].map((w, i) => {
    const felt = feltAs(w);
    const wet = ["rain", "storm", "sleet", "drizzle"].includes(w?.sky);
    return felt || wet ? { cold: felt === "cold", hot: felt === "hot", wet, wind: w.wind, night: [mine, theirs][i].sky.light < 0.35 } : null;
  });
  const shared = one && dressed[0]?.wet && dressed[1]?.wet;
  const chimney = (side, w) => (side.land.light < 0.95 || side.land.ground === "winter" || side.land.ground === "bare" || (w && w.temp < 9)) && !["rain", "storm"].includes(w?.sky);
  return (
    <div ref={root} className="apart__sky" data-ink-mine={mine.sky.ink} data-ink-theirs={theirs.sky.ink} data-moving={moving ? "" : undefined}>
      <Heaven id={`${id}b`} sky={theirs.sky} right />
      <Heaven id={`${id}a`} sky={mine.sky} />
      <Air sky={mine.sky} weather={weathers?.mine ?? null} ground={mine.land.ground} hour={mine.hour} />
      <Air sky={theirs.sky} weather={weathers?.theirs ?? null} ground={theirs.land.ground} hour={theirs.hour} right />
      <Sides id={id} sides={land} between={between} km={km} words={joined ? (place ?? "together") : place} stands={stands} seats={seats} />
      <Home side={mine} between={between} stand={stands[0]} smoke={chimney(mine, weathers?.mine)} wind={weathers?.mine?.wind ?? 0} />
      {between === "sea" && <Boat light={(land[0].light + land[1].light) / 2} cast={mine.sky.cast} />}
      {weathers?.mine?.sky === "fog" && <Mist light={land[0].light} />}
      {weathers?.theirs?.sky === "fog" && <Mist light={land[1].light} right />}
      <Thread stands={stands} ups={ups} sent={sent} />
      {shared && (
        <span className="apart__shared" aria-hidden="true">
          <Umbrella i={0} wide={1.500} />
        </span>
      )}
      {[0, 1].map((i) => {
        const sleeping = i > 0 && asleep;
        const act = moving ? "" : doing[i];
        return (
          <button
            key={i}
            ref={(node) => void (nodes.current[i] = node)}
            type="button"
            className="apart__who"
            data-side={i ? "theirs" : "mine"}
            aria-label={i ? `${names[1]}${sleeping ? ", asleep" : sits[1] ? ", sitting" : ""}` : `you${sits[0] ? ", sitting" : ""}. choose who you are in the picture, and whether you sit`}
            style={{ left: `${(((waiting ?? stands)[i] - WHO / 2) / W) * 100}%`, width: `${(WHO / W) * 100}%`, bottom: `${((H - GROUND - 4) / H) * 100}%`, "--up": `${(-(moving ? 0 : ups[i]) / (WHO * 0.92)) * 100}%` }}
            onClick={() => {
              haptic("light");
              if (i) {
                if (!asleep) hop(1);
                onTheirs?.();
              } else onMine?.();
            }}
          >
            <span className="apart__shade" aria-hidden="true" data-up={ups[i] && !moving ? "" : undefined} style={{ "--lean": shadeOf([mine, theirs][i].sky, i) }} />
            <span className="apart__seat">
              <Dressed
                i={i}
                name={kinds[i]}
                size="100%"
                air={dressed[i]}
                umbrella={!shared}
                mood={sleeping && !moving ? "asleep" : act === "happy" ? "happy" : "awake"}
                walking={moving > 0}
                step={moving ? stepTime(kinds[i], WHO, speed) : null}
                sit={sits[i]}
                wave={act === "wave"}
                flip={moving ? (i ? !away : away) : i > 0}
              />
            </span>
          </button>
        );
      })}
      <Air sky={mine.sky} weather={weathers?.mine ?? null} ground={mine.land.ground} hour={mine.hour} front />
      <Air sky={theirs.sky} weather={weathers?.theirs ?? null} ground={theirs.land.ground} hour={theirs.hour} right front />
      {weathers?.mine?.sky === "fog" && <Mist light={land[0].light} front />}
      {weathers?.theirs?.sky === "fog" && <Mist light={land[1].light} right front />}
      {[0, 1].map((i) => {
        const w = [weathers?.mine, weathers?.theirs][i];
        return (
          <p key={i} className="apart__time" data-side={i ? "theirs" : "mine"}>
            <span>{i ? names[1] : "you"}</span>
            <b>
              {clockText(now, { timeZone: zones[i] })}
              {w && <em>{degrees(w.temp)}</em>}
            </b>
            <span>{lightNext([mine, theirs][i].sky.sun, now, zones[i])}</span>
          </p>
        );
      })}
    </div>
  );
}

/** Their shadow falls away from the sun, long when it's low. */
function shadeOf(sky, i) {
  if (sky.light < 0.4 || sky.cover > 0.6) return "0%";
  const from = (sky.south ? 1 - sky.way : sky.way) - 0.5; // left of them in the morning, right of them in the evening
  return `${(-from * (i ? 1 : 1) * 46 * Math.max(0.25, 1 - sky.height / 40)).toFixed(0)}%`;
}

/** Smoke over the chimney of this person's home (the partner's has none). */
const Home = memo(function Home({ side, between, stand, smoke, wind }) {
  if (!smoke) return null;
  const [x, y] = between === "one" ? [75, 139] : stand < 84 ? [38, 132] : [43, 139];
  const light = side.sky.light;
  return (
    <svg className="air air__smoke" viewBox="0 0 18 26" style={{ left: `${((x - 9) / W) * 100}%`, top: `${((y - 26) / H) * 100}%`, width: `${(18 / W) * 100}%`, height: `${(26 / H) * 100}%`, "--wind": wind }} aria-hidden="true">
      <circle cx="9" cy="20" r="4.200" fill={light > 0.4 ? "#fff" : "#a6aed0"} />
    </svg>
  );
});

const UNITS = [["days", "day", "days"], ["hours", "hour", "hours"], ["minutes", "min", "min"], ["seconds", "sec", "sec"]];

/** One strip for the whole wait: days, hours, minutes, seconds, and under them the thread of it, filled so far. */
function Countdown({ target, zone, share, onDone }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    let timer = 0;
    const tick = () => {
      setNow(Date.now());
      timer = setTimeout(tick, 1000 - (Date.now() % 1000) + 8);
    };
    timer = setTimeout(tick, 1000 - (Date.now() % 1000) + 8);
    return () => clearTimeout(timer);
  }, []);
  const done = countdown(now, target, zone).done;
  useEffect(() => {
    if (done) onDone();
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  const ms = Math.max(0, target - now);
  const parts = { days: Math.floor(ms / 86_400_000), hours: Math.floor(ms / 3_600_000) % 24, minutes: Math.floor(ms / 60_000) % 60, seconds: Math.floor(ms / 1000) % 60 };
  const first = useFirstTime("apart-strip");
  const [drawn, setDrawn] = useState(first ? 0 : share);
  useEffect(() => {
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setDrawn(share)));
    return () => cancelAnimationFrame(frame);
  }, [share]);
  return (
    <div className="strip" role="timer" aria-live="off" aria-label={`${parts.days} days, ${parts.hours} hours and ${parts.minutes} minutes. ${Math.round(share * 100)} percent of the wait is behind you.`}>
      <div className="strip__row" aria-hidden="true">
        {UNITS.map(([key, one, many]) => (
          <span key={key} className="strip__unit">
            <Roll value={parts[key]} pad={key === "days" ? 1 : 2} rise={key === "days" ? "apart-days" : null} />
            <small>{parts[key] === 1 ? one : many}</small>
          </span>
        ))}
      </div>
      <div className="strip__thread" aria-hidden="true" style={{ "--p": drawn }}>
        <i />
        <span>
          <svg width="20" height="19" viewBox="0 0 24 23"><path d="M12 20.5S3 14.7 3 8.6A4.9 4.9 0 0 1 12 6.2a4.9 4.9 0 0 1 9 2.4c0 6.1-9 11.9-9 11.9Z" /></svg>
        </span>
      </div>
    </div>
  );
}

const Pencil = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M14.5 5.5l4 4L9 19H5v-4zM12.5 7.5l4 4" />
  </svg>
);

/** The words for the distance, or the quiet question while it's off (the same words as before). */
function Far({ state, close }) {
  const toggle = useDistanceSwitch();
  const weatherToo = Boolean(useWeatherMark()); // (only an app that can ask Apple says so)
  if (state?.allowed === false) return <p className="apart__quiet">{OWN_REGION_TEXT}</p>;
  if (state?.theirsRegionOff) return <p className="apart__quiet">{PARTNER_REGION_TEXT}</p>;
  const words = state?.km != null ? roundDistance(state.km, { miles: milesHere() }) : null;
  if (words && !words.close)
    return (
      <p className="apart__far" aria-label={`${words.text} apart`}>
        <span aria-hidden="true">
          <b>
            <Roll value={words.value} rise="apart-far" group />
          </b>{" "}
          {words.unit}
          <small>between you, give or take</small>
        </span>
      </p>
    );
  if (words?.close || close)
    return (
      <p className="apart__far">
        <span>
          <b>close by</b>
          <small>near enough to walk over</small>
        </span>
      </p>
    );
  return (
    <div className="apart__ask">
      <p className="apart__quiet">{state?.mine && !state.theirs ? "distance shows once they turn it on too" : state?.mine ? "finding where you both are…" : state?.theirs ? "they’d like to see how far apart you are" : "see how far apart you are?"}</p>
      {!state?.mine && (
        <button
          type="button"
          className="apart__soft"
          disabled={toggle.isPending || !state}
          onClick={() => {
            haptic("light");
            toggle.mutate(true);
          }}
        >
          show it
        </button>
      )}
      {!state?.mine && <p className="apart__fine">only roughly, only while the app is open, and only once you both say yes. {weatherToo ? "the weather where you are comes along with it. " : ""}your place is gone after a day.</p>}
      {toggle.error && <p className="apart__fine" role="alert">{toggle.error.message}</p>}
    </div>
  );
}

const TOLD = "weather-told"; // on this phone: the day the kind word went, so it's offered once a day
const Snug = ({ felt }) => (
  <svg width="26" height="26" viewBox="0 0 26 26" fill="none" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {felt === "cold" ? (
      <>
        <path d="M14.5 12.500 17 22l2.200-1 1.800 1.300-1-9.800Z" fill="var(--mat-ruby)" stroke="var(--mat-ruby-line)" />
        <path d="M4 8.500C4 4.500 22 4.500 22 8.500 22 14.500 4 14.500 4 8.500Z" fill="var(--mat-ruby)" stroke="var(--mat-ruby-line)" />
        <path d="M9 6.500 8 11.800M14 6l.4 6.300M18.800 7l1 4" stroke="var(--mat-ruby-ink)" />
      </>
    ) : (
      <>
        <path d="M13 15.500 14.500 23" stroke="var(--mat-kraft-line)" strokeWidth="2.400" />
        <path d="M3.500 10.500C3 5 7.500 2.500 12.500 2.500S22.500 5.500 22 11 17 17 13 16.500 4 15.500 3.500 10.500Z" fill="var(--mat-butter)" stroke="var(--mat-gold-line)" />
        <path d="M13 14S8.500 11.300 8.700 8.600A2.300 2.300 0 0 1 12.900 7.500 2.300 2.300 0 0 1 17.100 8.500C17.300 11.300 13 14 13 14Z" fill="var(--mat-ruby)" />
      </>
    )}
  </svg>
);

/**
 * "it's 2° where mochi is", and one tap that says so in the chat, the way any message goes (lib/chat.js). Once it's sent
 * the line says it is, and it rests for the day.
 */
function KindWord({ weather, name, onSent }) {
  const felt = feltAs(weather);
  const me = useSession().data?.me?.id ?? null;
  const send = useSendMessage(me);
  const day = phoneDay();
  const [before] = useState(() => localStore.getItem(TOLD) === day); // told already today, before this page was opened
  const [told, setTold] = useState(false);
  if (!felt || before || !me) return null;
  const tell = () => {
    haptic("success");
    localStore.setItem(TOLD, day);
    setTold(true);
    onSent();
    send.mutate({ clientId: newClientId(), kind: "text", body: tellWords(felt) });
  };
  const wish = `stay ${felt === "cold" ? "warm" : "cool"}`;
  return (
    <div className="apart__kind" data-felt={felt} data-told={told || undefined}>
      <Snug felt={felt} />
      <p aria-live="polite">
        <span aria-hidden={told}>
          it’s {degrees(weather.temp)} where {name} is
        </span>
        <span aria-hidden={!told}>you told {name} to {wish} ♡</span>
      </p>
      <button type="button" onClick={tell} disabled={told} aria-label={`tell ${name} to ${wish}, in the chat`}>
        tell them to {wish}
      </button>
    </div>
  );
}

/**
 * Apple asks for its mark and this link wherever its weather is shown. It stands in the card's corner, on the line of
 * "until …" while there's room beside the words, else right under them.
 */
function Source({ from, beside }) {
  const link = useRef(null);
  const [fits, setFits] = useState(false);
  useLayoutEffect(() => {
    const words = beside?.current;
    if (!words) return setFits(false);
    const look = () => {
      const lines = words.getClientRects().length; // (the words are one inline piece: a rect for each line)
      const mark = link.current.firstElementChild.getBoundingClientRect();
      setFits(lines === 1 && mark.width > 0 && words.getBoundingClientRect().right + 8 <= mark.left);
    };
    look();
    const watch = new ResizeObserver(look);
    for (const each of [words.parentElement, link.current]) watch.observe(each); // (the mark's picture comes later)
    return () => watch.disconnect();
  });
  return (
    <a ref={link} className="apart__source" data-beside={fits || undefined} href={from.legal} target="_blank" rel="noreferrer" aria-label="weather from Apple Weather. its legal page">
      <span data-weather-mark="">{["light", "dark"].map((scheme) => <img key={scheme} src={from.mark[scheme]} data-for={scheme} alt="" height="10" />)}</span>
    </a>
  );
}

/** `meeting`: the space's `meeting` item or null; `distance`: useDistance()'s data; `onEdit`, `onPick` open their sheets. */
export default function ApartCard({ paired, me, partner, names, meeting, distance, partnerZone, onEdit, onPick }) {
  const now = useNow();
  const root = useRef(null);
  const until = useRef(null);
  useResting(root);
  const presence = usePartnerPresence();
  const weathers = useWeather();
  const mark = useWeatherMark();
  const [sent, setSent] = useState(0);
  const zone = phoneZone();
  const zones = [zone, paired ? (partnerZone ?? zone) : zone];
  const places = [placeOf(zones[0], distance?.sky?.mine, now), placeOf(zones[1], distance?.sky?.theirs, now)];
  const target = meeting ? Date.parse(meeting.at) : NaN;
  const [done, setDone] = useState(false);
  useLayoutEffect(() => setDone(false), [target]);
  const set = Number.isFinite(target);
  // The day they meet, and the day after: together. Later, the card asks for the next one.
  const joined = set && (done || now >= target) && now - target < 36 * 3_600_000;
  const ahead = set && !joined && target > now;
  const start = meeting ? Date.parse(meeting.since ?? meeting.start ?? "") || (meeting.setAt ? meeting.setAt * 1000 : target) : 0;
  const share = ahead ? progress(now, start, target) / 100 : 0;
  const shown = distance?.allowed !== false && !distance?.theirsRegionOff;
  const km = shown && distance?.km != null ? distance.km : null;
  const close = km != null && km < 5;
  // Only what they both share, and never without Apple's mark: an app from before (1.0 (22)) has none, and shows no weather.
  const seen = shown && paired && mark ? weathers : null;
  const when = useMemo(
    () => (ahead ? `${new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: zone }).format(target).toLowerCase().replace(",", "")}, ${clockText(target, { timeZone: zone })}` : ""),
    [ahead, target, zone],
  );
  return (
    <section ref={root} className="profile-card apart" aria-label="how far apart, and when you meet">
      <Skies
        kinds={[critterOf(me, partner), critterOf(partner, me, "bunny", "cat")]}
        names={names}
        stances={[stanceOf(me), stanceOf(partner)]}
        km={km}
        joined={joined}
        zones={zones}
        places={places}
        weathers={seen}
        now={now}
        place={ahead || joined ? (meeting?.place ?? (ahead ? "here" : null)) : null}
        soon={ahead && target - now < 36 * 3_600_000}
        awake={presence === "active" || presence === "typing"}
        sent={sent}
        onMine={onPick}
      />
      <div className="apart__paper">
        {seen?.theirs && <KindWord weather={seen.theirs} name={names[1]} onSent={() => setSent((n) => n + 1)} />}
        <div className="apart__row">
          {joined ? (
            <p className="apart__far">
              <span>
                <b>together</b>
                <small>the countdown rests while you are</small>
              </span>
            </p>
          ) : (
            <Far state={distance} close={close} />
          )}
          {ahead && (
            <p className="apart__share">
              <b>
                <Roll value={Math.floor(share * 100)} rise="apart-share" />%
              </b>
              <small>of the wait is over</small>
            </p>
          )}
        </div>
        {ahead ? (
          <>
            <Countdown target={target} zone={meeting.zone || zone} share={share} onDone={() => setDone(true)} />
            <button type="button" className="apart__when" onClick={onEdit} aria-label={`until ${when}${meeting.place ? `, ${meeting.place}` : ""}. change it`}>
              <span ref={until}>
                until {when}
                {meeting.place ? `, ${meeting.place}` : ""}
                {"\u00a0"}
                <Pencil />
              </span>
            </button>
          </>
        ) : (
          <button type="button" className="apart__set" onClick={onEdit}>
            {joined ? "set the next one" : "when do you see each other next?"}
          </button>
        )}
        {(seen?.mine || seen?.theirs) && <Source from={mark} beside={ahead ? until : null} />}
      </div>
    </section>
  );
}
