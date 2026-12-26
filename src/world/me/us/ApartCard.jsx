// How far apart, and when you meet (round 2; the source app's meet card, grown up). One card, two skies: the
// left half is over this person, the right half over the partner, each by the real height of the sun there,
// the true moon and its own season (sky.js), blending in the middle. Round 3: their two little ones (critters.jsx)
// walk through it together, a thread between them, and the land goes by with their steps (road.jsx, useWalk.js): out
// of one person's evening into the other one's morning. The nearer they are to meeting, the closer they walk; when
// it's the middle of the night over there and nobody's up, the partner sleeps on a small cloud and is brought along.
// Never a map of real places (M6): the distance is the same rounded number as before.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFirstTime } from "../../../shared/firstTime.js";
import { useResting } from "../../../shared/resting.js";
import Roll from "../../../shared/Roll.jsx";
import { countdown, progress, wallClock } from "../../../../shared/meetCountdown.js";
import { OWN_REGION_TEXT, PARTNER_REGION_TEXT, roundDistance } from "../../../../shared/distance.js";
import { clockText, milesHere } from "../../../../shared/phoneUnits.js";
import { phoneZone } from "../../../../shared/timeZone.js";
import { haptic } from "../../../lib/native.js";
import { useDistanceSwitch } from "../../../lib/days.js";
import { usePartnerPresence } from "../../../lib/presence.js";
import { Critter, critterOf, stepTime } from "./critters.jsx";
import { Drift } from "./land.jsx";
import { Strip, World } from "./road.jsx";
import { moonPath, moonPhase, placeOf, skyOf, wayOf } from "./sky.js";
import { SPEED, useWalk } from "./useWalk.js";
import "./critters.css";
import "./apart.css";

const W = 370;
const H = 240;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.littleMotion === "off";

const FOOT = 27; // the ground under their feet, above the scene's bottom
const GROUND = H - FOOT;
const WHO = 66; // how wide each of them is drawn
const HOME = 54;
const SIDE = 36; // half of what's between them when they're side by side
/** Where the two walk: at either end of the scene at first, side by side when the wait is over. */
export const spots = (share) => {
  const s = Math.min(1, Math.max(0, share));
  const x = HOME + (W / 2 - SIDE - HOME) * s;
  return [x, W - x];
};
/** The thread between them, tied round each one's middle and hanging as deep as there's room. `up`: how much higher the partner is (asleep on the cloud). */
const threadOf = ([a, b], up) => {
  const from = [a + 8, GROUND - 24], to = [b - 8, GROUND - 24 - up];
  return { from, to, mid: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + Math.min(30, (to[0] - from[0]) * 0.22)] };
};
const at = ({ from, to, mid }, t) => [0, 1].map((k) => (1 - t) ** 2 * from[k] + 2 * (1 - t) * t * mid[k] + t * t * to[k]);

/** A light that runs along the thread now and then, from one to the other and back. */
function Spark({ thread }) {
  const ref = useRef(null);
  const key = thread.from[0].toFixed(0);
  useEffect(() => {
    const node = ref.current;
    if (!node?.animate || calm()) return undefined;
    const steps = Array.from({ length: 25 }, (_, i) => i / 24);
    const frame = (t, offset) => ({ transform: `translate(${at(thread, t).map((v) => v.toFixed(1)).join("px, ")}px)`, offset, easing: "linear" });
    const run = node.animate([...steps.map((t) => frame(t, t * 0.22)), frame(1, 0.49), ...steps.map((t) => frame(1 - t, 0.5 + t * 0.22)), frame(0, 1)], { duration: 12_000, iterations: Infinity });
    const show = node.animate([0, 0.03, 0.19, 0.23, 0.5, 0.53, 0.69, 0.73, 1].map((offset, i) => ({ offset, opacity: [0, 1, 1, 0, 0, 1, 1, 0, 0][i] })), { duration: 12_000, iterations: Infinity });
    return () => (run.cancel(), show.cancel());
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <g ref={ref} opacity="0">
      <circle r="6.5" fill="#fff" opacity=".35" />
      <circle r="2.7" fill="#fff" />
    </g>
  );
}

// (Clear of the words in the upper corner: 12 to 135 across, down to 66.)
const STARS = [[24, 84, 1.3], [58, 96, 0.9], [151, 62, 1.1], [112, 78, 1.5], [168, 40, 0.9], [160, 16, 1.2], [18, 112, 0.8], [76, 118, 1], [168, 72, 0.8], [122, 100, 0.9], [150, 116, 1.1], [44, 128, 0.8]];

/** One side of the sky: the sun or the moon where it stands, stars, a cloud, now and then a bird or a falling star. */
function Side({ sky, now, right }) {
  const way = wayOf(sky.sun, now);
  // A low winter sun stays low; and neither climbs into the words at the top.
  const top = sky.sun.up ? 90 + (1 - Math.min(1, Math.max(0.15, sky.sun.noon / 70))) * 34 : 98;
  const x = (right ? W / 2 + 32 : 28) + way * (W / 2 - 60);
  const y = 160 - Math.sin(Math.PI * way) * (160 - top);
  const flip = right ? `translate(${W} 0) scale(-1 1)` : undefined;
  const phase = moonPhase(now);
  return (
    <g clipPath={right ? "url(#apart-r)" : "url(#apart-l)"}>
      {sky.stars > 0.02 && (
        <g opacity={sky.stars} transform={flip}>
          {STARS.map(([sx, sy, r], i) => (
            <circle key={i} className="apart__star" style={{ "--i": i }} cx={sx} cy={sy} r={r} fill="#fff" />
          ))}
          {sky.stars > 0.7 && <path className="apart__falling" d="M150 26l-26 13" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />}
        </g>
      )}
      <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
        {sky.sun.up ? (
          <>
            <circle className="apart__halo" r="25" fill="#fff6d2" opacity=".28" />
            <circle className="apart__halo" r="18" fill="#fff3c4" opacity=".45" style={{ animationDelay: "-1.2s" }} />
            <circle r="12" fill={sky.sun.height < 8 ? "#ffb257" : "#ffd25e"} />
            <path d="M-6-6.5a9 9 0 0 1 5-2.3" fill="none" stroke="#fff7dc" strokeWidth="1.8" strokeLinecap="round" />
          </>
        ) : (
          <g className="apart__moon" transform={sky.south ? "scale(-1 1)" : undefined}>
            <circle r="19" fill="#fff6d8" opacity=".12" />
            <circle r="12" fill="#5b648f" opacity=".55" />
            <path d={moonPath(phase, 12)} fill="#fff2cf" />
            {phase > 0.3 && phase < 0.7 && <path d="M-4-4h.01M3 3h.01M5-5h.01" stroke="#ecd9a8" strokeWidth="3.2" strokeLinecap="round" />}
          </g>
        )}
      </g>
      <g className="apart__cloud" style={{ "--w": right ? "-34px" : "34px" }} opacity={0.35 + sky.light * 0.5}>
        <path transform={`translate(${right ? 262 : 58} ${right ? 96 : 104})`} d="M7 15a7.5 7.5 0 0 1 1-15A10 10 0 0 1 27-2a8 8 0 0 1 11 9 4.5 4.5 0 0 1-1 8Z" fill="#fff" />
      </g>
      {sky.light > 0.8 && (
        <g className="apart__birds" fill="none" stroke="#46152a" strokeWidth="1.5" strokeLinecap="round" opacity=".55" transform={right ? "translate(210 70)" : "translate(30 88)"}>
          <path d="M0 0q3-4 6 0q3-4 6 0" />
          <path d="M16 7q2.5-3 5 0q2.5-3 5 0" />
        </g>
      )}
    </g>
  );
}

function useMinute() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => document.visibilityState === "visible" && setNow(Date.now()), 15_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/** "sunset 5:31 pm": what the light does next on a side. */
function lightNext(sky, now, zone) {
  const { rise, set } = sky.sun;
  if (!rise || !set) return sky.sun.up ? "sun all day" : "night all day";
  if (now < rise) return `sunrise ${clockText(rise, { timeZone: zone })}`;
  if (now < set) return `sunset ${clockText(set, { timeZone: zone })}`;
  return `sunrise ${clockText(rise + 86_400_000, { timeZone: zone })}`;
}

/** The light in ten steps: the land is drawn again only when it can be seen. */
const lightOf = (sky) => Math.round(sky.light * 10) / 10;

/** The two skies, the land and the two of them. `share`: how much of the wait is over (0 to 1). */
export function Skies({ kinds, names, share, joined, zones, places, now, place, soon, awake, onMine, onTheirs }) {
  const [mine, theirs] = [0, 1].map((i) => skyOf(places[i], now));
  const [light, theirLight] = [lightOf(mine), lightOf(theirs)];
  // One land is enough while both see the same one.
  const two = mine.season !== theirs.season || Math.abs(light - theirLight) >= 0.2;
  const root = useRef(null);
  const { doing, interrupt } = useWalk(root, "apart", two);
  const stand = spots(joined ? 1 : share);
  const hour = wallClock(now, zones[1]).hour;
  const asleep = !joined && !awake && (hour >= 23 || hour < 7);
  const thread = threadOf(stand, asleep ? 36 : 0);
  const d = `M${thread.from.join(" ")}Q${thread.mid.join(" ")} ${thread.to.join(" ")}`;
  const heart = at(thread, 0.5);
  const words = place || (joined ? "together" : "here");
  const glad = joined || soon;
  /** What one of them is up to: together, or nearly, a wave is a hop of joy. */
  const does = (what) => ({ walking: what === "walk", sit: what === "sit", wave: what === "wave" && !glad, mood: what === "happy" || (what === "wave" && glad) ? "happy" : "awake" });
  const facing = doing[1] !== "walk" && !asleep;
  return (
    <div ref={root} className="apart__sky" data-ink-mine={mine.ink} data-ink-theirs={theirs.ink} style={{ "--mt": mine.top, "--mm": mine.middle, "--mf": mine.foot, "--tt": theirs.top, "--tm": theirs.middle, "--tf": theirs.foot }}>
      <span className="apart__half" aria-hidden="true" />
      <svg className="apart__art" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs>
          <clipPath id="apart-l"><rect width={W / 2} height={H} /></clipPath>
          <clipPath id="apart-r"><rect x={W / 2} width={W / 2} height={H} /></clipPath>
        </defs>
        <Side sky={mine} now={now} />
        <Side sky={theirs} now={now} right />
      </svg>
      <World key="mine" season={mine.season} light={light} words={words} height={H} foot={FOOT} />
      {two && <World key="theirs" className="road__world--theirs" season={theirs.season} light={theirLight} words={words} height={H} foot={FOOT} />}
      <svg className="apart__art apart__thread" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
          <path d={d} fill="none" stroke="#fff" strokeWidth="4.4" strokeLinecap="round" opacity=".5" />
          <path d={d} fill="none" stroke="#c32344" strokeWidth="2.2" strokeLinecap="round" />
          <Spark thread={thread} />
          <g transform={`translate(${heart[0].toFixed(1)} ${(heart[1] + 1).toFixed(1)}) scale(${thread.to[0] - thread.from[0] < 70 ? 0.72 : 1})`}>
            <path className="apart__heart" d="M0 9S-9 3.2-9-2.8A4.8 4.8 0 0 1 0-4.9 4.8 4.8 0 0 1 9-2.8C9 3.2 0 9 0 9Z" fill="#c32344" stroke="#fff" strokeWidth="1.9" strokeLinejoin="round" />
          </g>
      </svg>
      {[0, 1].map((i) => (
        <button
          key={i}
          type="button"
          className="apart__who"
          data-cloud={(i && asleep) || undefined}
          aria-label={i ? `${names[1]}${asleep ? ", asleep" : ""}` : "you. choose who you are on the map"}
          style={{ left: `${((stand[i] - WHO / 2) / W) * 100}%`, width: `${(WHO / W) * 100}%`, bottom: `${((FOOT - 4) / H) * 100}%` }}
          onClick={() => {
            haptic("light");
            if (i) {
              if (!asleep) interrupt([["stand", "happy", 1700], ["stand", "stand", 300]]);
              onTheirs?.();
            } else onMine();
          }}
        >
          <span className="apart__shade" aria-hidden="true" />
          {i > 0 && asleep ? (
            <span className="apart__cloudbed" aria-hidden="true">
              <Critter name={kinds[1]} size="100%" mood="asleep" />
              <svg viewBox="0 0 100 40">
                <path d="M17 34C5 35-1 24 6 16.5 8 8 20 6 26 12 33 3 49 2 56 10 64 4 77 6 80 14 92 11 101 20 96 28 93 35 86 35 80 34Z" fill="#fff" />
                <path d="M12 29C22 33 74 33 88 28" fill="none" stroke="#d9e4f2" strokeWidth="3" strokeLinecap="round" />
              </svg>
            </span>
          ) : (
            <Critter name={kinds[i]} size="100%" {...does(doing[i])} step={stepTime(kinds[i], WHO, SPEED)} flip={i > 0 && facing} />
          )}
        </button>
      ))}
      <Strip kind="front" season={mine.season} light={(light + theirLight) / 2} height={H} foot={FOOT} />
      <svg className="apart__art apart__art--front" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <Drift season={mine.season} from={4} to={W / 2 - 8} dark={1 - mine.light} />
        <Drift season={theirs.season} from={W / 2 + 8} to={W - 4} dark={1 - theirs.light} own={1} />
      </svg>
      {[0, 1].map((i) => (
        <p key={i} className="apart__time" data-side={i ? "theirs" : "mine"}>
          <span>{i ? names[1] : "you"}</span>
          <b>{clockText(now, { timeZone: zones[i] })}</b>
          <span>{lightNext([mine, theirs][i], now, zones[i])}</span>
        </p>
      ))}
    </div>
  );
}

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
      {!state?.mine && <p className="apart__fine">only roughly, only while the app is open, and only once you both say yes. it’s gone after a day.</p>}
      {toggle.error && <p className="apart__fine" role="alert">{toggle.error.message}</p>}
    </div>
  );
}

/** `meeting`: the space's `meeting` item or null; `distance`: useDistance()'s data; `onEdit`, `onPick` open their sheets. */
export default function ApartCard({ paired, me, partner, names, meeting, distance, partnerZone, onEdit, onPick }) {
  const now = useMinute();
  const root = useRef(null);
  useResting(root);
  const presence = usePartnerPresence();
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
  const close = distance?.km != null && distance.km < 5;
  const when = useMemo(
    () => (ahead ? `${new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: zone }).format(target).toLowerCase().replace(",", "")}, ${clockText(target, { timeZone: zone })}` : ""),
    [ahead, target, zone],
  );
  return (
    <section ref={root} className="profile-card apart" aria-label="how far apart, and when you meet">
      <Skies
        kinds={[critterOf(me, partner), critterOf(partner, me, "bunny", "cat")]}
        names={names}
        share={close ? 0.9 : share}
        joined={joined}
        zones={zones}
        places={places}
        now={now}
        place={meeting?.place}
        soon={ahead && target - now < 36 * 3_600_000}
        awake={presence === "active" || presence === "typing"}
        onMine={onPick}
      />
      <div className="apart__paper">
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
              until {when}
              {meeting.place ? `, ${meeting.place}` : ""}
              <Pencil />
            </button>
          </>
        ) : (
          <button type="button" className="apart__set" onClick={onEdit}>
            {joined ? "set the next one" : "when do you see each other next?"}
          </button>
        )}
      </div>
    </section>
  );
}
