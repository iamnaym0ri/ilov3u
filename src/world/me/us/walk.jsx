// The two of them on their way, side by side (round 3, on the distance card; round 4, on their days; round 5, through a whole
// country): the land goes by with their steps (places.jsx, useWalk.js) under the real sky over this person now, with the
// season's own ground. The days card shows it, and the whole road that opens out of the card shows the same one at "today"
// (ThreadSheet.jsx): `on` says which of the two is walking, and it goes on from the very step where the other stopped.
import { memo, useId, useLayoutEffect, useMemo, useRef } from "react";
import { useResting } from "../../../shared/resting.js";
import { useWeather } from "../../../lib/weather.js";
import { phoneZone } from "../../../../shared/timeZone.js";
import { wallClock } from "../../../../shared/meetCountdown.js";
import { Bit, Heaven } from "./air.jsx";
import { Blend } from "./blend.jsx";
import { Critter, stepTime } from "./critters.jsx";
import { Strip, lookOf } from "./places.jsx";
import { groundOf, moonAt, moonPhase, placeOf, skyOf, sunAt, tone, wayOf } from "./sky.js";
import { APART, SPEED, useWalk } from "./useWalk.js";
import "./critters.css";
import "./walk.css";

export const W = 370;
export const H = 240;
const FOOT = 27; // the ground under their feet, above the scene's bottom
const WHO = 70;

/** The hour over this person: the sky, the light on the land, the ground. Looked at every two minutes. */
export function useHere(now) {
  const moment = Math.floor(now / 120_000) * 120_000;
  const zone = phoneZone();
  const weather = useWeather().mine;
  return useMemo(() => {
    const place = placeOf(zone, null, moment);
    const sky = skyOf(place, moment);
    const { rise, set, up } = sky.sun;
    const { hour, minute } = wallClock(moment, zone);
    const path = up && rise && set ? Array.from({ length: 13 }, (_, i) => [i / 12, Math.max(0, sunAt(place, rise + ((set - rise) * i) / 12).height)]) : null;
    return {
      place,
      sky: { ...sky, way: wayOf(sky.sun, moment), moon: moonAt(place, moment), phase: moonPhase(moment), path },
      light: Math.round(sky.light * 12) / 12,
      cast: sky.cast[1] ? `${sky.cast[0]} ${Math.round(sky.cast[1] * 25) / 25}` : "",
      ground: groundOf(place, moment, weather),
      hour: hour + minute / 60,
    };
  }, [zone, moment, weather]);
}

/** Their steps as they are at this moment in `from`, for the same two in `to`. */
export function sameSteps(from, to) {
  if (!from?.getAnimations || !to?.getAnimations) return;
  const all = [...from.querySelectorAll(".walk__who *:not([data-worn], [data-worn] *, [data-hung])")];
  const same = [...to.querySelectorAll(".walk__who *:not([data-worn], [data-worn] *, [data-hung])")];
  const at = new Map(from.getAnimations({ subtree: true }).map((a) => [`${all.indexOf(a.effect?.target)} ${a.animationName}`, a.currentTime]));
  for (const a of to.getAnimations({ subtree: true })) {
    const time = a.animationName && at.get(`${same.indexOf(a.effect?.target)} ${a.animationName}`);
    if (time != null) a.currentTime = time;
  }
}

/** The colours of the land in this light: made anew only when anyone could see the difference. */
const coarse = (colour) => `rgb(${colour.match(/[\d.]+/g).slice(0, 3).map((c) => Math.min(255, Math.round(c / 10) * 10)).join(" ")})`;
export function useLook({ ground, light, cast, sky }) {
  const [foot, middle] = [coarse(sky.foot), coarse(sky.middle)];
  return useMemo(() => lookOf({ season: ground, light, cast, foot, middle }), [ground, light, cast, foot, middle]);
}

/** The still part of the sky, which goes over into the next one. (The sun's way over the day is the distance card's.) */
const Sky = memo(function Sky({ id, sky }) {
  const look = useMemo(() => ({ id: `${sky.top}${sky.foot}${sky.way.toFixed(3)}${sky.height.toFixed(1)}`, sky: { ...sky, path: null } }), [sky]);
  return <Blend look={look}>{(now) => <Heaven id={`${id}${now.id.replace(/\W/g, "")}`} sky={now.sky} whole />}</Blend>;
});

export function SkyOnly({ here }) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  return (
    <span className="walk" aria-hidden="true">
      <Sky id={id} sky={here.sky} />
    </span>
  );
}

/** What moves by itself up there, behind the land: a star that glitters, birds in the morning. Little, and seldom. */
const Above = memo(function Above({ height, rising, light }) {
  return (
    <>
      {height < -7 &&
        [[38, 92], [214, 84], [318, 104], [128, 108]].map(([x, y], i) => (
          <Bit key={x} x={x} y={y} w={10} h={10} className="walk__twinkle" style={{ "--i": i }}>
            <path d="M5 0C5.300 3.600 6.400 4.700 10 5 6.400 5.300 5.300 6.400 5 10 4.700 6.400 3.600 5.300 0 5 3.600 4.700 4.700 3.600 5 0Z" fill="#fff" />
          </Bit>
        ))}
      {height < -12 && (
        <Bit x={286} y={70} w={30} h={16} className="walk__falling">
          <path d="M29 1 3 14" stroke="#fff" strokeWidth="1.700" strokeLinecap="round" />
        </Bit>
      )}
      {rising && height > -3 && height < 30 && (
        <Bit x={20} y={92} w={46} h={22} className="walk__birds">
          <path d="M2 8q3.500-4.600 7 0q3.500-4.600 7 0M20 15q3-4 6 0q3-4 6 0M31 5q2.600-3.400 5.200 0q2.600-3.400 5.200 0" fill="none" stroke={tone("#46152a", Math.max(0.4, light), 0.3)} strokeWidth="1.600" strokeLinecap="round" opacity=".7" />
        </Bit>
      )}
    </>
  );
});
/** And before them: a leaf, a petal, the fireflies of a summer night. */
const Before = memo(function Before({ ground, light, hour }) {
  const petals = ground === "autumn" ? ["#e0863a", "#d25a3a", "#e8a94a"] : ground === "spring" && light > 0.3 ? ["#ffffff", "#f9c3cf"] : [];
  const glow = ground === "summer" && light < 0.3 && (hour >= 19 || hour < 2.5);
  return (
    <>
      {petals.map((colour, i) => (
        <Bit key={colour} x={[196, 356, 280][i]} y={-14} w={12} h={12} className="walk__leaf" style={{ "--i": i }}>
          <path d="M6 1C10 2.500 11 7 6 11 1 7 2 2.500 6 1Z" fill={tone(colour, light)} />
          <path d="M6 3v7" stroke="#46152a" strokeWidth=".7" opacity=".35" />
        </Bit>
      ))}
      {glow &&
        [[42, 168], [120, 194], [252, 158], [322, 186], [296, 202]].map(([x, y], i) => (
          <Bit key={x} x={x} y={y} w={10} h={10} className="walk__glow" style={{ "--i": i }}>
            <circle cx="5" cy="5" r="4.600" fill="#ffe98a" opacity=".3" />
            <circle cx="5" cy="5" r="1.700" fill="#fff6b8" />
          </Bit>
        ))}
    </>
  );
});

const poseOf = (what, glad) => ({
  walking: what === "walk",
  sit: what === "sit" || what === "rest",
  mood: what === "happy" || (glad && !["walk", "rest", "wave", "smell"].includes(what)) ? "happy" : "awake",
  wave: what === "wave",
});

/**
 * `here`: useHere()'s; `words`: on the signpost; `day`: today's number, null before it has begun (they wait by the gate);
 * `glad`: today's a day to hop; `on`: this is the one that walks; `name`: which walk it is.
 */
export default function WalkScene({ kinds, here, words, day = null, glad = false, on = true, after = null, name = "days", children }) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const root = useRef(null);
  const { sky, light, ground, hour } = here;
  const { doing, lists } = useWalk(root, name, { day: day ?? 1, stay: day == null, on });
  useResting(root);
  // The other one's last step is this one's first.
  useLayoutEffect(() => {
    if (on && after) sameSteps(after(), root.current);
  }, [on]); // eslint-disable-line react-hooks/exhaustive-deps
  const look = useLook(here);
  const strip = (kind) => <Strip kind={kind} list={lists[kind]} look={look} words={words} height={H} foot={FOOT} />;
  const away = ["walk", "look", "rest"].includes(doing[1]);
  return (
    <span ref={root} className="walk" data-ink={sky.ink} data-begun={day == null ? undefined : ""} aria-hidden="true">
      <Sky id={id} sky={sky} />
      <Above height={sky.height} rising={sky.sun.rising} light={light} />
      {strip("clouds")}
      {strip("far")}
      {strip("hills")}
      {strip("mid")}
      {strip("near")}
      {[0, 1].map((i) => (
        <span key={i} className="walk__who" style={{ left: `${((W / 2 + (i ? APART : -APART) - WHO / 2) / W) * 100}%`, width: `${(WHO / W) * 100}%`, bottom: `${((FOOT - 4) / H) * 100}%` }}>
          <span className="walk__rise">
            <span className="walk__lag">
              <Critter name={kinds[i]} size="100%" sheets step={stepTime(kinds[i], WHO, SPEED)} lead={i * 0.37} {...poseOf(doing[i], glad)} flip={i > 0 && !away} />
            </span>
          </span>
        </span>
      ))}
      {strip("over")}
      <Bit x={W / 2 - 8} y={H - FOOT - 80} w={16} h={15} box="0 0 24 23" className="walk__heart">
        <path d="M12 20.500S3 14.700 3 8.600A4.900 4.900 0 0 1 12 6.200a4.900 4.900 0 0 1 9 2.400c0 6.100-9 11.900-9 11.900Z" fill="#e0405e" stroke="#fff" strokeWidth="2.600" strokeLinejoin="round" style={{ paintOrder: "stroke" }} />
      </Bit>
      {strip("front")}
      <Before ground={ground} light={light} hour={hour} />
      {children}
    </span>
  );
}
