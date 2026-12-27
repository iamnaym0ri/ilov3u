// The two of them on their way, side by side (round 3, on the distance card; round 4, on their days): the land goes by with
// their steps (road.jsx, useWalk.js) under the real sky over this person now, with the season's own ground. The days
// card shows it, and the whole road that opens out of the card shows the same one at "today" (ThreadSheet.jsx): `on` says
// which of the two is walking, and it goes on from the very step where the other stopped.
import { useId, useLayoutEffect, useMemo, useRef } from "react";
import { useResting } from "../../../shared/resting.js";
import { useWeather } from "../../../lib/weather.js";
import { phoneZone } from "../../../../shared/timeZone.js";
import { wallClock } from "../../../../shared/meetCountdown.js";
import { Air, Heaven } from "./air.jsx";
import { Critter, stepTime } from "./critters.jsx";
import { Strip, World } from "./road.jsx";
import { groundOf, moonAt, moonPhase, placeOf, skyOf, sunAt, wayOf } from "./sky.js";
import { SPEED, useWalk } from "./useWalk.js";
import "./critters.css";
import "./walk.css";

export const W = 370;
export const H = 240;
const FOOT = 27; // the ground under their feet, above the scene's bottom
const WHO = 70;
const APART = 33; // half of what's between their middles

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
  const all = [...from.querySelectorAll(".walk__who *")];
  const same = [...to.querySelectorAll(".walk__who *")];
  const at = new Map(from.getAnimations({ subtree: true }).map((a) => [`${all.indexOf(a.effect?.target)} ${a.animationName}`, a.currentTime]));
  for (const a of to.getAnimations({ subtree: true })) {
    const time = at.get(`${same.indexOf(a.effect?.target)} ${a.animationName}`);
    if (time != null) a.currentTime = time;
  }
}

/** `here`: useHere()'s; `words`: on the signpost; `glad`: today's a day to hop; `on`: this is the one that walks. */
export default function WalkScene({ kinds, here, words, glad = false, on = true, after = null, children }) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const root = useRef(null);
  const { sky, light, cast, ground, hour } = here;
  const { doing } = useWalk(root, "days", 0, 1, on);
  useResting(root);
  // The other one's last step is this one's first.
  useLayoutEffect(() => {
    if (on && after) sameSteps(after(), root.current);
  }, [on]); // eslint-disable-line react-hooks/exhaustive-deps
  const scene = { season: ground, light, cast, height: H, foot: FOOT };
  const pose = (what) => ({ walking: what === "walk", sit: what === "sit", mood: what !== "walk" && what !== "sit" && (glad || what === "happy") ? "happy" : "awake", wave: what === "wave" });
  return (
    <span ref={root} className="walk" data-ink={sky.ink} aria-hidden="true">
      <Heaven id={id} sky={sky} whole />
      <Air sky={sky} ground={ground} hour={hour} />
      <Air sky={sky} ground={ground} hour={hour} right />
      <World words={words} {...scene} />
      {[0, 1].map((i) => (
        <span key={i} className="walk__who" style={{ left: `${((W / 2 + (i ? APART : -APART) - WHO / 2) / W) * 100}%`, width: `${(WHO / W) * 100}%`, bottom: `${((FOOT - 4) / H) * 100}%` }}>
          <Critter name={kinds[i]} size="100%" step={stepTime(kinds[i], WHO, SPEED)} {...pose(doing[i])} flip={i > 0 && doing[1] !== "walk"} />
        </span>
      ))}
      <Strip kind="front" {...scene} />
      <Air sky={sky} ground={ground} hour={hour} front />
      <Air sky={sky} ground={ground} hour={hour} right front />
      {children}
    </span>
  );
}
