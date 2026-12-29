// How far apart, and when you meet (round 2; the source app's meet card, grown up). One picture over both of them: at the left
// edge the sky over this person, at the right the partner's, each by the real sun and moon there (sky.js), its own season
// and, lightly, its own weather, and between them the sky of the places between (heavens.jsx). They stay where they are,
// each in their own garden (sides.jsx), sitting or standing as each likes best (`stance` in their card), and what's between
// them is their real distance. In the same place it's one sky, one garden and one clock (round 5). When the distance
// changes they walk over, once. The hour is what one sees first; the walking is on the road of their days (DaysCard.jsx).
// Nothing in the picture is ever swapped at once: the light, the weather and the land go over into the next (Fade.jsx).
// Never a map of real places (M6): the distance is the same rounded number as before.
import { memo, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFirstTime } from "../../../shared/firstTime.js";
import { useResting } from "../../../shared/resting.js";
import { still as calm } from "../../../shared/edit/motion.js";
import { celebrate } from "../../../shared/effects.js";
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
import { critterOf, stepTime, stanceOf } from "./critters.jsx";
import Count from "./counts/Count.jsx";
import { countOf } from "./counts/list.js";
import Fade from "./Fade.jsx";
import { Crown } from "./garden.jsx";
import { Heavens, moonShown, moonSpot, sunSpot } from "./heavens.jsx";
import { Afar, Aloft, Around, Clouds, Corner, Falls, Fog, Storm } from "./passing.jsx";
import { Back, GROUND, H, Near, SEAT, Seats, W, betweenOf, layoutOf } from "./sides.jsx";
import { COVER, columnAt, cssOf, groundOf, moonAt, moonPhase, placeOf, skiesAcross, skyOf, sunAt, wayOf } from "./sky.js";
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

/**
 * The thread between them: from hand to hand, a wide arc over what lies between; nearby it hangs in a small bow. In their one
 * garden it's tied from the tree to the lamp (`hang`), and the heart hangs from it over the two of them.
 */
const threadOf = ([a, b], ups, hang) => {
  if (hang) {
    const sag = 13;
    return { from: hang.from, to: hang.to, mid: [(hang.from[0] + hang.to[0]) / 2, (hang.from[1] + hang.to[1]) / 2 + sag], close: true };
  }
  const from = [a + 13, GROUND - 25 - ups[0]], to = [b - 13, GROUND - 25 - ups[1]];
  const wide = to[0] - from[0];
  const middle = (from[1] + to[1]) / 2;
  return { from, to, mid: [W / 2, wide < 100 ? middle - 46 : middle - Math.min(136, 40 + wide * 0.46)] };
};
const at = ({ from, to, mid }, t) => [0, 1].map((k) => (1 - t) ** 2 * from[k] + 2 * (1 - t) * t * mid[k] + t * t * to[k]);
const seconds = (n) => n * 1000;

/**
 * The heart on the thread. `spark`: { n, to }: a light runs over to the partner (to 1) or to this person (to 0) as one of
 * them waves; `sent` (a new number) sends the heart itself over. `lit`: how dark it is, for the small lights in the garden.
 */
const Thread = memo(function Thread({ stands, ups, hang, sent, spark, lit }) {
  const thread = useMemo(() => threadOf(stands, ups, hang), [stands, ups, hang]);
  const light = useRef(null);
  const heart = useRef(null);
  const steps = useMemo(() => Array.from({ length: 25 }, (_, i) => i / 24), []);
  const put = useCallback((t) => { const [x, y] = at(thread, t); return `translate(${((x / W) * 100).toFixed(2)}%, ${((y / H) * 100).toFixed(2)}%)`; }, [thread]);
  useEffect(() => {
    const node = light.current;
    if (!spark?.n || thread.close || !node?.animate || calm()) return undefined;
    const run = node.animate(steps.map((t) => ({ transform: put(spark.to ? t : 1 - t), offset: t })), { duration: 1500, easing: "cubic-bezier(.45, 0, .3, 1)" });
    const show = node.firstChild.animate([{ opacity: 0 }, { opacity: 1, offset: 0.14 }, { opacity: 1, offset: 0.84 }, { opacity: 0 }], { duration: 1500 });
    return () => (run.cancel(), show.cancel());
  }, [spark?.n]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!sent || calm()) return undefined;
    const hops = thread.close ? [{ transform: "none" }, { transform: "scale(1.5)", offset: 0.22 }, { transform: "scale(.9)", offset: 0.42 }, { transform: "scale(1.16)", offset: 0.62 }, { transform: "none" }] : [{ transform: "none", offset: 0 }, { transform: "scale(1.25)", offset: 0.1 }, { transform: "none", offset: 0.55 }, { transform: "scale(0)", offset: 0.64 }, { transform: "scale(0)", offset: 0.68 }, { transform: "scale(1.18)", offset: 0.88 }, { transform: "none", offset: 1 }];
    // Off to them, and a new one grows in its place.
    const run = thread.close ? null : heart.current?.animate?.([...steps.slice(12).map((t) => ({ transform: put(t), offset: ((t - 0.5) / 0.5) * 0.62, easing: "linear" })), { transform: put(1), offset: 0.63 }, { transform: put(0.5), offset: 0.64 }, { transform: put(0.5), offset: 1 }], { duration: 1500, easing: "cubic-bezier(.5, 0, .3, 1)" });
    const grow = heart.current?.firstChild.animate?.(hops, { duration: 1500 });
    return () => (run?.cancel(), grow?.cancel());
  }, [sent]); // eslint-disable-line react-hooks/exhaustive-deps
  const d = `M${thread.from.join(" ")}Q${thread.mid.join(" ")} ${thread.to.join(" ")}`;
  const bulbs = hang ? [0.09, 0.19, 0.29, 0.395, 0.605, 0.71, 0.81, 0.91].map((t) => at(thread, t)) : [];
  return (
    <div className="apart__thread" aria-hidden="true">
      <svg className="apart__art" viewBox={`0 0 ${W} ${H}`}>
        <path d={d} fill="none" stroke="#fff" strokeWidth={hang ? 3.4 : 4.6} strokeLinecap="round" opacity={hang ? 0.35 : 0.5} />
        <path d={d} fill="none" stroke="#c32344" strokeWidth={hang ? 1.7 : 2.2} strokeLinecap="round" />
        {bulbs.map(([x, y], i) => (
          <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
            {lit > 0.3 && <circle cy="5.400" r="8.500" fill={i % 2 ? "#ffd1a0" : "#ffe7a2"} opacity={(lit * 0.34).toFixed(2)} />}
            <path d="M0 .4V2.400" stroke="#7d2a40" strokeWidth="1.800" strokeLinecap="round" />
            <path d="M0 2C2.900 2.600 3.200 6.800 0 9.200-3.200 6.800-2.900 2.600 0 2Z" fill={lit > 0.3 ? (i % 2 ? "#ffd9ae" : "#fff0bd") : i % 2 ? "#f9c9bd" : "#fdeec4"} stroke="#a85a4e" strokeWidth=".8" />
          </g>
        ))}
      </svg>
      <span ref={light} className="apart__on">
        <i className="apart__spark" />
      </span>
      <span ref={heart} className="apart__on" style={{ transform: put(0.5) }}>
        <span className="apart__grow">
          <svg className="apart__heart" viewBox={hang ? "-13 -8 26 24" : "-13 -12 26 24"} data-hung={hang ? "" : undefined}>
            {hang && <path d="M0 0V2" stroke="#c32344" strokeWidth="1.700" />}
            <path transform={hang ? "translate(0 5)" : undefined} d="M0 9S-9 3.200-9-2.800A4.800 4.800 0 0 1 0-4.900 4.800 4.800 0 0 1 9-2.800C9 3.200 0 9 0 9Z" fill="#c32344" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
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

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const inSteps = (v, n) => Math.round(v * n) / n;

/** Everything of one side at that moment. Looked at every two minutes: the light isn't seen to change faster. */
function sideOf(place, zone, weather, moment) {
  const sky = skyOf(place, moment, weather);
  const { hour, minute } = wallClock(moment, zone);
  const { rise, set, up } = sky.sun;
  const path = up && rise && set ? Array.from({ length: 13 }, (_, i) => [i / 12, Math.max(0, sunAt(place, rise + ((set - rise) * i) / 12).height)]) : null;
  return { ...sky, way: wayOf(sky.sun, moment), moon: moonAt(place, moment), phase: moonPhase(moment), path, ground: groundOf(place, moment, weather), hour: hour + minute / 60 };
}
const useSide = (place, zone, weather, moment) => useMemo(() => sideOf(place, zone, weather, moment), [place.lat, place.lon, zone, weather?.sky, weather?.temp, moment]); // eslint-disable-line react-hooks/exhaustive-deps

/** Whether one sun shines on both: the same place, or a drive apart under the same hour. */
function shareSky(between, places, zones, now) {
  if (between === "one") return true;
  if (between === "sea") return false;
  const [a, b] = places.map((place) => sunAt(place, now).turn);
  return Math.abs(((a - b + 540) % 360) - 180) < 11 && Math.abs(places[0].lat - places[1].lat) < 9 && zones.every((zone) => clockText(now, { timeZone: zone }) === clockText(now, { timeZone: zones[0] }));
}

/** The land's own light, in steps, so it's drawn again only when it looks different; the same object as long as it does. */
function useScene(sides, across, layout, one, words) {
  const suns = sides.map((side, i) => {
    const [x] = sunSpot(side, one, i > 0);
    const up = side.sun.height > -1.5;
    return { x: Math.round(x / 6) * 6, up, low: inSteps(clamp(1 - Math.max(0, side.sun.height) / 32), 12), soft: side.cover };
  });
  const land = sides.map((side, i) => ({
    light: inSteps(side.light, 24), cast: side.cast, ground: side.ground, hour: side.hour,
    moonX: !suns[i].up && moonShown(side) && side.light < 0.4 ? Math.round(moonSpot(side, one, i > 0)[0] / 6) * 6 : null, soft: side.cover,
  }));
  const lamps = land.map(({ hour, light }) => [hour >= 14 || hour < 1, hour >= 23.2, hour >= 22.2, hour >= 5.6, hour >= 6.6, hour >= 17 || hour < 0.7, light].join());
  const look = across.columns.filter((_, i) => i % 6 === 0).map((c) => c.rows.slice(1).map((row) => row.map((v) => Math.round(v / 9)).join(",")).join(";")).join("|");
  const by = JSON.stringify([layout.between, layout.stands, layout.peaks, layout.rock, layout.town, one, words, lamps, land.map((l) => [l.light, l.cast, l.ground, l.moonX, l.soft]), suns.map((s) => (s.up ? s : 0)), look]);
  const kept = useRef(null);
  if (kept.current?.by !== by) kept.current = { by, n: (kept.current?.n ?? 0) + 1, shape: `${layout.between}${layout.stands[0].toFixed(0)}`, sides: land, across, suns, layout, words };
  return kept.current;
}

/** Whether something can be seen: nothing in it happens while it can't. */
function useSeen(root, much = 0.3) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return undefined;
    let on = false;
    const look = () => setSeen(on && !document.hidden);
    const eye = new IntersectionObserver((reports) => ((on = reports.at(-1).isIntersecting), look()), { threshold: much });
    eye.observe(root.current);
    document.addEventListener("visibilitychange", look);
    return () => (eye.disconnect(), document.removeEventListener("visibilitychange", look), setSeen(false));
  }, [root, much]);
  return seen;
}

const REST = ["", ""];
/**
 * What the two of them do while they wait, with long rests between: apart, one waves, a light runs over the thread, and the
 * other waves back as it arrives; side by side they lean on each other, or one nudges the other with a small hop.
 */
function useWaiting(seen, { asleep, glad, close }) {
  const [doing, setDoing] = useState(REST);
  const [spark, setSpark] = useState(null);
  const timer = useRef(0);
  const [turn, setTurn] = useState(0);
  const play = useCallback((list, then) => {
    clearTimeout(timer.current);
    const [first, ...rest] = list;
    if (!first) return void then?.();
    setDoing([first[0], first[1]]);
    if (first[3] != null) setSpark((was) => ({ n: (was?.n ?? 0) + 1, to: first[3] }));
    timer.current = setTimeout(() => play(rest, then), first[2]);
  }, []);
  useEffect(() => {
    if (!seen || calm()) return void (clearTimeout(timer.current), setDoing(REST));
    const act = glad ? "happy" : "wave";
    const end = ["", "", 100];
    const [i, o] = turn % 2 ? [1, 0] : [0, 1];
    const pair = (a, b) => (i ? [b, a] : [a, b]);
    const list = asleep
      ? close ? [["lean", "", 4200], end] : [[act, "", 700], [act, "", 1700, 1], end]
      : close
        ? [[["lean", "lean", 5200], end], [[...pair(act, ""), 1500], [...pair("", act), 1500], end], [["lean", "lean", 2600], [...pair("happy", "lean"), 1500], end]][turn % 3]
        : [[...pair(act, ""), 600], [...pair(act, ""), 1350, o], [...pair("", act), 1100], [...pair("", act), 1200, i], end];
    timer.current = setTimeout(() => play(list, () => setTurn((n) => n + 1)), turn ? 11_000 + (turn % 3) * 3100 : 3200);
    return () => clearTimeout(timer.current);
  }, [seen, turn, asleep, glad, close, play]);
  return { doing, spark, hop: (i) => play([[i ? "" : "happy", i ? "happy" : "", 1650], ["", "", 100]], () => setTurn((n) => n + 1)) };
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
    const runs = nodes.current.map((node, i) => node?.animate?.([{ transform: `translateX(${((from.current[i] - stands[i]) * scale).toFixed(1)}px)` }, { transform: "none" }], { duration: ms, easing: "cubic-bezier(.36, .16, .56, .92)" }));
    setMoving(ms);
    localStore.setItem(key, stands[0].toFixed(1));
    const done = setTimeout(() => ((from.current = stands), setMoving(0)), ms);
    return () => {
      clearTimeout(done);
      // (Stopped on the way: from there they go on.)
      if (from.current !== stands) from.current = nodes.current.map((node, i) => stands[i] + (node ? new DOMMatrix(getComputedStyle(node).transform).m41 / scale : 0));
      runs.forEach((run) => run?.cancel());
      setMoving(0);
    };
  }, [stands[0], seen]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!ms) localStore.setItem(key, stands[0].toFixed(1));
  }, [stands[0]]); // eslint-disable-line react-hooks/exhaustive-deps
  // Not seen yet: they're still where they were.
  const waiting = ms && !moving ? from.current : null;
  return { nodes, moving, waiting, speed: ms ? (goes / ms) * 1000 : 0, away: stands[0] < from.current[0] };
}

const STAND = Object.freeze(["stand", "stand"]);
const NO_WEATHER = Object.freeze({ mine: null, theirs: null });
/**
 * The two skies, the land and the two of them. `km`: their distance (null: not shared); `weathers`: { mine, theirs };
 * `stances`: "sit" or anything else for each.
 */
export function Skies({ kinds, names, km = null, joined = false, zones, places, now, place = null, soon = false, awake = false, weathers = null, stances = STAND, sent = 0, onMine, onTheirs }) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const root = useRef(null);
  const moment = Math.floor(now / 120_000) * 120_000;
  const between = betweenOf(km, zones, joined);
  const same = between === "one";
  const one = shareSky(between, places, zones, moment);
  // In one place there's one weather over them, whoever's phone knows it.
  const over = weathers ?? NO_WEATHER;
  const [w0, w1] = same ? [over.mine ?? over.theirs, over.mine ?? over.theirs] : [over.mine, over.theirs];
  const airs = useMemo(() => [w0, w1], [w0, w1]);
  const [here, there] = [places[0], same ? places[0] : places[1]];
  const [zoneHere, zoneThere] = [zones[0], same ? zones[0] : zones[1]];
  const mine = useSide(here, zoneHere, w0, moment);
  const theirs = useSide(there, zoneThere, w1, moment);
  const sides = useMemo(() => [mine, theirs], [mine, theirs]);
  const across = useMemo(() => skiesAcross([here, one ? here : there], moment, [COVER[w0?.sky] ?? 0, COVER[w1?.sky] ?? 0]), [here.lat, here.lon, there.lat, there.lon, one, moment, w0?.sky, w1?.sky]); // eslint-disable-line react-hooks/exhaustive-deps
  const sits = stances.map((stance) => stance === "sit");
  // (One up on the bench, one down before it: a little more room, so neither hides the other.)
  const gap = gapOf(km, joined) + (same && sits[0] !== sits[1] ? 13 : 0);
  const stands = useMemo(() => [W / 2 - gap / 2, W / 2 + gap / 2], [gap]);
  const words = joined ? (place ?? "together") : place;
  const layout = useMemo(() => ({ ...layoutOf({ between, km, stands, words }), stands }), [between, km, stands, words]);
  const asleep = !joined && !awake && (theirs.hour >= 23 || theirs.hour < 7);
  const glad = joined || soon;
  const seen = useSeen(root);
  const { doing, spark, hop } = useWaiting(seen, { asleep, glad, close: same });
  const { nodes, moving, waiting, speed, away } = useMoving(root, stands, seen, between === "sea");
  // What was sent to them arrives.
  useEffect(() => {
    if (!sent || asleep) return undefined;
    const timer = setTimeout(() => hop(1), calm() ? 0 : 880);
    return () => clearTimeout(timer);
  }, [sent]); // eslint-disable-line react-hooks/exhaustive-deps
  const ups = useMemo(() => sits.map((sit) => (sit ? SEAT : 0)), [sits[0], sits[1]]); // eslint-disable-line react-hooks/exhaustive-deps
  const seats = useMemo(() => {
    if (same) return sits[0] || sits[1] ? [{ key: "both", kind: "bench", x: W / 2, wide: 120 }] : [];
    return [sits[0] && { key: "mine", kind: "bench", x: stands[0], wide: 64 }, sits[1] && { key: "theirs", kind: "log", x: stands[1], wide: 62, right: true }].filter(Boolean);
  }, [same, sits[0], sits[1], stands]); // eslint-disable-line react-hooks/exhaustive-deps
  const seatKey = seats.map((seat) => `${seat.key}${seat.x.toFixed(0)}`).join();
  const satOn = useRef(seatKey);
  useEffect(() => void (satOn.current = seatKey), [seatKey]);
  const scene = useScene(sides, across, layout, one, words);
  const dressed = airs.map((w, i) => {
    const felt = feltAs(w);
    const wet = ["rain", "storm", "sleet", "drizzle"].includes(w?.sky);
    return felt || wet ? { cold: felt === "cold", hot: felt === "hot", wet, wind: w.wind, night: sides[i].light < 0.35 } : null;
  });
  const shared = same && dressed[0]?.wet;
  const lights = useMemo(() => [mine.light, theirs.light], [mine.light, theirs.light]);
  const clocks = zones.map((zone) => clockText(now, { timeZone: zone }));
  const next = [0, 1].map((i) => lightNext(sides[i].sun, now, zones[i]));
  const together = same && clocks[0] === clocks[1];
  const inks = across.words.map((w) => w.ink);
  const leafy = layout.tree && !["winter", "bare"].includes(mine.ground);
  const shades = [0, 1].map((i) => shadeOf(sides[i], scene.suns[i], stands[i]));
  const picture = { id: `${id}${scene.n}`, sides: scene.sides, across: scene.across, suns: scene.suns, layout: scene.layout };
  return (
    <div ref={root} className="apart__sky" data-ink-mine={inks[0]} data-ink-theirs={inks[1]} data-moving={moving ? "" : undefined}>
      <Heavens across={across} sides={sides} one={one} together={together} />
      <Aloft across={across} sides={sides} weathers={airs} one={one} km={km} between={between} />
      <Clouds across={across} weathers={airs} one={one} hour={Math.floor(now / 3_600_000)} />
      <Falls weathers={airs} lights={lights} one={one} />
      <Storm weathers={airs} />
      <Fade by={scene.by} shape={scene.shape} ms={1700}>
        <Back {...picture} />
      </Fade>
      <Afar layout={layout} sides={sides} weathers={airs} across={across} km={km} between={between} day={Math.floor(now / 86_400_000)} />
      <Fog weathers={airs} lights={lights} />
      <Fade by={scene.by} shape={scene.shape} ms={1700}>
        <Near {...picture} words={scene.words} />
      </Fade>
      <Fade by={seats.length ? `${seatKey}|${scene.by}` : null} shape={seatKey} ms={seatKey === satOn.current ? 1700 : 460}>
        <Seats id={picture.id} sides={scene.sides} across={scene.across} suns={scene.suns} seats={seats} />
      </Fade>
      <Fade by={leafy ? scene.by : null} ms={1700}>
        {leafy && <Crown tree={layout.tree} side={scene.sides[0]} sun={scene.suns[0]} foot={cssOf(columnAt(across, 0.12).rows[2])} wind={w0?.wind ?? 0} />}
      </Fade>
      <Thread stands={stands} ups={ups} hang={layout.hang ?? null} sent={sent} spark={spark} lit={Math.max(0, 1 - mine.light)} />
      <Fade by={shared ? "shared" : null} cross first ms={500} className="apart__under">
        <span className="apart__shared" aria-hidden="true" style={{ "--up": sits[0] && sits[1] ? "-9%" : "0%" }}>
          <Umbrella i={0} wide={1.500} shaft="M16-30C14-52 12-76 8-104" />
        </span>
      </Fade>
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
            data-lean={act === "lean" && !sleeping ? "" : undefined}
            data-sleeps={sleeping && same ? "" : undefined}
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
            <span className="apart__shade" aria-hidden="true" data-up={ups[i] && !moving ? "" : undefined} style={shades[i]} />
            <span className="apart__seat">
              <i className="apart__touch" aria-hidden="true" data-on={ups[i] && !moving ? "" : undefined} />
              <span className="apart__tilt">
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
            </span>
          </button>
        );
      })}
      {[0, 1].map((i) => (
        <Fade key={i} by={`${scene.sides[i].ground}${scene.sides[i].light}${scene.sides[i].cast}`} shape={scene.sides[i].ground} ms={1700} className="apart__corner">
          <Corner side={scene.sides[i]} foot={cssOf(columnAt(across, i).rows[2])} right={i > 0} />
        </Fade>
      ))}
      <Around layout={layout} sides={sides} weathers={airs} one={one} />
      <Falls weathers={airs} lights={lights} one={one} front />
      <Fog weathers={airs} lights={lights} front />
      <Fade by={together ? "one" : "two"} cross ms={700} className="apart__times">
        {together ? (
          <p className="apart__time" data-side="both">
            <span>you and {names[1]}</span>
            <b>
              {clocks[0]}
              {w0 && <em>{degrees(w0.temp)}</em>}
            </b>
            <span>{next[0]}</span>
          </p>
        ) : (
          [0, 1].map((i) => (
            <p key={i} className="apart__time" data-side={i ? "theirs" : "mine"}>
              <span>{i ? names[1] : "you"}</span>
              <b>
                {clocks[i]}
                {over[i ? "theirs" : "mine"] && <em>{degrees(over[i ? "theirs" : "mine"].temp)}</em>}
              </b>
              <span>{next[i]}</span>
            </p>
          ))
        )}
      </Fade>
    </div>
  );
}

/** Their shadow on the ground falls towards us, away from the sun: long when it's low, soft when it's behind clouds. */
function shadeOf(side, sun, x) {
  if (!sun.up || sun.soft > 0.6 || side.light < 0.4) return { "--aside": "0deg", "--long": 1, "--dark": 0.85 };
  const aside = clamp((x - sun.x) / 95, -1.5, 1.5) * (0.35 + sun.low);
  return { "--aside": `${(aside * 34).toFixed(0)}deg`, "--long": (1.1 + sun.low * 1.9).toFixed(2), "--dark": (1 - sun.soft * 0.4).toFixed(2) };
}

const UNITS = [["days", "day", "days"], ["hours", "hour", "hours"], ["minutes", "min", "min"], ["seconds", "sec", "sec"]];

/**
 * A rolling number that may get shorter (10 days, 9 days; 1,000 km, 990 km): what stands beside the digit that's gone glides
 * to its new place. `middle`: the number stands in the middle of its room; otherwise `children` follow it.
 */
function Settled({ value, middle = false, children = null, ...rest }) {
  const number = useRef(null);
  const after = useRef(null);
  const wide = useRef(0);
  const digits = String(value).length;
  useLayoutEffect(() => {
    const was = wide.current;
    wide.current = number.current.offsetWidth;
    const by = (was - wide.current) / (middle ? 2 : 1);
    const node = middle ? number.current : after.current;
    if (!was || Math.abs(by) < 1 || calm() || !node?.animate) return undefined;
    const run = node.animate([{ transform: `translateX(${by.toFixed(1)}px)` }, { transform: "none" }], { duration: 620, easing: "cubic-bezier(.3, 0, .15, 1)" });
    return () => run.cancel();
  }, [digits, middle]);
  return (
    <>
      <span ref={number} className="apart__number">
        <Roll value={value} {...rest} />
      </span>
      {children && <span ref={after} className="apart__after">{children}</span>}
    </>
  );
}

/**
 * One strip for the whole wait: days, hours, minutes, seconds, and under them the thread of it, filled so far; or whichever of
 * the designs the two of them picked (counts/Count.jsx). A tap on it opens them
 * (`onLooks`; without it, it's the one in their sheet).
 */
export function Countdown({ target, zone, share, design, onDone, onLooks }) {
  const [now, setNow] = useState(() => Date.now());
  const strip = useRef(null);
  const seen = useSeen(strip, 0);
  useEffect(() => {
    if (!seen) return undefined;
    setNow(Date.now());
    let timer = 0;
    const tick = () => {
      setNow(Date.now());
      timer = setTimeout(tick, 1000 - (Date.now() % 1000) + 8);
    };
    timer = setTimeout(tick, 1000 - (Date.now() % 1000) + 8);
    return () => clearTimeout(timer);
  }, [seen]);
  const done = countdown(now, target, zone).done;
  useEffect(() => {
    if (done) onDone?.();
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  const ms = Math.max(0, target - now);
  const parts = { days: Math.floor(ms / 86_400_000), hours: Math.floor(ms / 3_600_000) % 24, minutes: Math.floor(ms / 60_000) % 60, seconds: Math.floor(ms / 1000) % 60 };
  const first = useFirstTime("apart-strip");
  const [drawn, setDrawn] = useState(first ? 0 : share);
  useEffect(() => {
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setDrawn(share)));
    return () => cancelAnimationFrame(frame);
  }, [share]);
  const drawnAs = countOf(design);
  return (
    <div ref={strip} className="apart__count" role="timer" aria-live="off" aria-label={`${parts.days} days, ${parts.hours} hours and ${parts.minutes} minutes. ${Math.round(share * 100)} percent of the wait is behind you.`}>
      {drawnAs ? <Count design={drawnAs} left={parts} share={drawn} soon={ms < 86_400_000} /> : <Strip parts={parts} drawn={drawn} />}
      {onLooks && <button type="button" className="apart__looks" aria-label="how the countdown looks, for both of you" aria-haspopup="dialog" onClick={() => (haptic("light"), onLooks({ target, zone, share }))}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.100" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M19.800 4.200c-1-1-2.500-.7-3.700.4l-6.300 6.600 3 3 6.600-6.300c1.100-1.200 1.400-2.700.4-3.700Z" />
          <path d="M9.600 11.400c-2.500-.1-4.100 1.300-4.300 3.500-.1 1.700-.7 2.700-2 3.400 1.400 1.500 3.400 2.100 5.400 1.800 2.500-.4 4.200-2.300 4-5.600" />
        </svg>
      </button>}
    </div>
  );
}

/** The one they start with: the red thread. */
export function Strip({ parts, drawn }) {
  return (
    <div className="strip">
      <div className="strip__row" aria-hidden="true">
        {UNITS.map(([key, one, many]) => (
          <span key={key} className="strip__unit">
            <Settled value={parts[key]} pad={key === "days" ? 1 : 2} rise={key === "days" ? "apart-days" : null} middle />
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
            <Settled value={words.value} rise="apart-far" group>
              {"\u00a0"}
              {words.unit}
            </Settled>
          </b>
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

/** The scene waits for their distance, so it arrives as one and nothing jumps; after a moment it goes without it. */
function useKnown(there) {
  const [late, setLate] = useState(!there);
  const [enough, setEnough] = useState(false);
  useEffect(() => {
    if (there) return undefined;
    const timer = setTimeout(() => setEnough(true), 900);
    return () => clearTimeout(timer);
  }, [there]);
  useEffect(() => {
    if (!late || !(there || enough)) return undefined;
    const timer = setTimeout(() => setLate(false), 700);
    return () => clearTimeout(timer);
  }, [late, there, enough]);
  return { now: there || enough, late };
}

/** `meeting`: the space's `meeting` item or null; `distance`: useDistance()'s data; `onEdit`, `onPick`, `onLooks` open their sheets; `design`: how the countdown is drawn. */
export default function ApartCard({ paired, me, partner, names, meeting, distance, partnerZone, design = null, onEdit, onPick, onLooks }) {
  const now = useNow();
  const root = useRef(null);
  const until = useRef(null);
  useResting(root);
  const known = useKnown(!paired || distance != null);
  const presence = usePartnerPresence();
  const weathers = useWeather();
  const mark = useWeatherMark();
  const [sent, setSent] = useState(0);
  const zone = phoneZone();
  const zones = [zone, paired ? (partnerZone ?? zone) : zone];
  const places = [placeOf(zones[0], distance?.sky?.mine, now), placeOf(zones[1], distance?.sky?.theirs, now)];
  const mySky = skyOf(places[0], now, null); // (the colours that are there before the picture is)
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
      <div className="apart__scene" data-arrives={known.late || undefined} style={{ "--top": mySky.top, "--middle": mySky.middle, "--foot": mySky.foot }}>
        {known.now && <Skies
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
      />}
      </div>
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
            <Countdown target={target} zone={meeting.zone || zone} share={share} design={design} onDone={() => (setDone(true), haptic("success"), celebrate({ x: 0.5, y: 0.6 }))} onLooks={onLooks} />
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
