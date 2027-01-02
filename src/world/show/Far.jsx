// Near and far to try: the sky over each of them, the land between (as on the days page: me/us/heavens, sides, passing), how far it is,
// and the thumb kiss under it: hold the heart, the other thumb is there already, and it beats on both sides. Made-up places, one fixed
// hour, nobody's real weather; nothing goes out and nothing is kept.
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { haptic } from "../../lib/native.js";
import { still } from "../../shared/edit/motion.js";
import { roundDistance } from "../../../shared/distance.js";
import { zonedToInstant } from "../../../shared/meetCountdown.js";
import { clockText, milesHere } from "../../../shared/phoneUnits.js";
import { degrees } from "../../lib/weather.js";
import { Heavens, moonShown, moonSpot, sunSpot } from "../me/us/heavens.jsx";
import { Afar, Aloft, Around, Clouds, Corner, Falls } from "../me/us/passing.jsx";
import { Back, GROUND, H, Near, W, layoutOf } from "../me/us/sides.jsx";
import { COVER, columnAt, cssOf, groundOf, moonAt, moonPhase, placeOf, skiesAcross, skyOf, wayOf } from "../me/us/sky.js";
import { Dressed } from "../me/us/wear.jsx";
import { Bits, Bow, Lace } from "../me/us/thumb/placeArt.jsx";
import { Print, Spot } from "../me/us/thumb/Prints.jsx";
import { Finger, useAwake, useScript, useTried } from "./stage.jsx";
import "../me/us/critters.css";
import "../me/us/apart.css";
import "../me/us/thumb/thumb.css";
import "./far.css";

const ZONES = ["Europe/Lisbon", "Asia/Tokyo"];
const KM = 11_150;
const NOW = zonedToInstant({ year: 2026, month: 4, day: 24, hour: 13, minute: 10 }, ZONES[0]);
const AIRS = [{ sky: "partly", temp: 21, wind: 1 }, { sky: "rain", temp: 14, wind: 1 }];
const KINDS = ["cat", "bunny"];
const STANDS = [W / 2 - 128, W / 2 + 128];
const WHO = 70;
const BEAT_MS = 1000;

/** The whole picture, worked out once: it's always the same moment. */
function pictureOf() {
  const places = ZONES.map((zone) => placeOf(zone, null, NOW));
  const sides = places.map((place, i) => {
    const sky = skyOf(place, NOW, AIRS[i]);
    return { ...sky, way: wayOf(sky.sun, NOW), moon: moonAt(place, NOW), phase: moonPhase(NOW), path: null, ground: groundOf(place, NOW, AIRS[i]), hour: i ? 21.17 : 13.17 };
  });
  const across = skiesAcross(places, NOW, AIRS.map((air) => COVER[air.sky]));
  const suns = sides.map((side, i) => ({ x: Math.round(sunSpot(side, false, i > 0)[0]), up: side.sun.height > -1.5, low: Math.max(0, 1 - Math.max(0, side.sun.height) / 32), soft: side.cover }));
  const land = sides.map((side, i) => ({ light: side.light, cast: side.cast, ground: side.ground, hour: side.hour, moonX: !suns[i].up && moonShown(side) && side.light < 0.4 ? Math.round(moonSpot(side, false, i > 0)[0]) : null, soft: side.cover }));
  const layout = { ...layoutOf({ between: "sea", km: KM, stands: STANDS }), stands: STANDS };
  return { sides, across, suns, land, layout, lights: sides.map((side) => side.light), inks: across.words.map((word) => word.ink), clocks: ZONES.map((zone) => clockText(NOW, { timeZone: zone })) };
}

const FROM = [STANDS[0] + 13, GROUND - 25];
const TO = [STANDS[1] - 13, GROUND - 25];
const MID = [W / 2, GROUND - 25 - 150];
const THREAD = `M${FROM.join(" ")}Q${MID.join(" ")} ${TO.join(" ")}`;
const onThread = (t) => [0, 1].map((k) => (1 - t) ** 2 * FROM[k] + 2 * (1 - t) * t * MID[k] + t * t * TO[k]);
const put = (t) => `translate(${((onThread(t)[0] / W) * 100).toFixed(2)}%, ${((onThread(t)[1] / H) * 100).toFixed(2)}%)`;
const STEPS = Array.from({ length: 17 }, (_, i) => i / 16);

/** Hearts go up from where the two touch: all of them the first time, two with every beat after. */
function fly(node, n) {
  const bits = [...node.querySelectorAll(".tk-bit")];
  const some = n ? [bits[(n * 2) % bits.length], bits[(n * 2 + 1) % bits.length]] : bits;
  some.forEach((bit, i) => {
    const side = i % 2 ? 1 : -1;
    const out = side * (12 + ((i * 37) % 70));
    const up = -(54 + ((i * 53) % 60));
    bit.animate(
      [
        { transform: `translate3d(${out * 0.2}px, -6px, 0) scale(.2)`, opacity: 0, easing: "cubic-bezier(.2, .7, .4, 1)" },
        { transform: `translate3d(${out * 0.75}px, ${up * 0.6}px, 0) rotate(${side * 16}deg) scale(.9)`, opacity: 1, offset: 0.35, easing: "cubic-bezier(.3, 0, .6, 1)" },
        { transform: `translate3d(${out}px, ${up * 1.25}px, 0) rotate(${side * -8}deg) scale(.7)`, opacity: 0 },
      ],
      { duration: 1400 + i * 50, delay: n ? i * 160 : i * 26, fill: "backwards" },
    );
  });
}

export default function Far({ them, live, onTried }) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const root = useRef(null);
  const heart = useRef(null);
  const hands = useRef(new Set());
  const mine = useRef(false); // (their own thumb, not the showing hand's)
  const awake = useAwake();
  const tried = useTried(onTried);
  const pic = useMemo(pictureOf, []);
  const calm = still();
  const [holding, setHolding] = useState(calm && !live);
  const [joined, setJoined] = useState(calm && !live);
  const [latched, setLatched] = useState(false);
  const [touched, setTouched] = useState(false);
  const [finger, setFinger] = useState({ x: 120, y: 330, on: false });
  const far = roundDistance(KM, { miles: milesHere() });
  const name = them?.name ?? "mochi";

  // Mine is down: a moment later the two lean together, and then it beats for as long as it's held.
  useEffect(() => {
    if (!holding) {
      const timer = setTimeout(() => setJoined(false), calm ? 0 : 420);
      return () => clearTimeout(timer);
    }
    const timer = setTimeout(() => setJoined(true), 420);
    return () => clearTimeout(timer);
  }, [holding]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!joined || !awake || (calm && !live)) return undefined;
    let n = 0;
    const beat = () => {
      const node = root.current;
      if (!node) return;
      if (mine.current) haptic(n ? "light" : "heavy"); // (never for the hand that shows how)
      if (!calm) {
        const k = n ? 1 : 1.7;
        for (const one of node.querySelectorAll(".tk-print__beat")) one.animate([{ transform: "none" }, { transform: `scale(${1 - 0.05 * k}, ${1 + 0.045 * k})`, offset: 0.1 }, { transform: `scale(${1 + 0.035 * k}, ${1 - 0.01 * k})`, offset: 0.24 }, { transform: `scale(${1 - 0.022 * k}, ${1 + 0.022 * k})`, offset: 0.38 }, { transform: "none" }], { duration: 720, easing: "ease-in-out" });
        for (const one of node.querySelectorAll(".tk-wave")) one.animate([{ transform: "scale(.9)", opacity: 0.8 }, { transform: `scale(${n ? 1.35 : 1.6})`, opacity: 0 }], { duration: n ? 900 : 1150, easing: "cubic-bezier(.2, .6, .4, 1)" });
        // (The same beat up there: the heart runs over the thread, there and back.)
        const way = n % 2 ? STEPS.map((t) => put(1 - t)) : STEPS.map(put);
        heart.current?.animate(way.map((transform) => ({ transform })), { duration: BEAT_MS, easing: "cubic-bezier(.45, 0, .4, 1)" });
        fly(node, n);
      }
      n += 1;
      if (n === 2 && mine.current) tried();
    };
    const first = setTimeout(beat, 260);
    const timer = setInterval(beat, BEAT_MS);
    return () => (clearTimeout(first), clearInterval(timer));
  }, [joined, awake]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!live) return undefined;
    const up = (event) => {
      if (hands.current.delete(event.pointerId) && !hands.current.size) setHolding(false);
    };
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => (window.removeEventListener("pointerup", up), window.removeEventListener("pointercancel", up));
  }, [live]);
  // (A long press is the point of it: no magnifier, no menu.)
  useEffect(() => {
    const node = root.current.querySelector(".tr-far__hold");
    const quiet = (event) => event.cancelable && event.preventDefault();
    node.addEventListener("touchstart", quiet, { passive: false });
    node.addEventListener("contextmenu", quiet);
    return () => (node.removeEventListener("touchstart", quiet), node.removeEventListener("contextmenu", quiet));
  }, []);
  const down = (event) => {
    if (!live || (event.pointerType === "mouse" && event.button)) return;
    hands.current.add(event.pointerId);
    mine.current = true;
    haptic("light");
    setLatched(false);
    setTouched(true);
    setFinger((f) => ({ ...f, on: false }));
    setHolding(true);
  };

  useScript(
    async ({ wait }) => {
      await wait(live ? 1500 : 900);
      const node = root.current.querySelector(".tk-home--mine");
      const [a, b] = [node.getBoundingClientRect(), root.current.getBoundingClientRect()];
      const at = { x: a.left - b.left + a.width * 0.5, y: a.top - b.top + a.height * 0.55, turn: 80 };
      setFinger({ ...at, on: true, ms: 420 });
      await wait(520);
      setFinger({ ...at, on: true, down: true, ms: 0 });
      setHolding(true);
      await wait(live ? 2600 : 3600);
      setHolding(false);
      setFinger({ ...at, on: false, ms: 0 });
      await wait(500);
    },
    awake && !touched,
    { pause: live ? 3800 : 2200 },
  );

  const mood = joined ? "happy" : "awake";
  const words = joined ? "that’s a kiss ♡" : holding ? "here it comes" : `${name}’s thumb is here`;
  const picture = { id, sides: pic.land, across: pic.across, suns: pic.suns, layout: pic.layout };
  return (
    <div ref={root} className="tr-far" data-joined={joined || undefined}>
      <div className="apart__sky tr-far__sky" data-ink-mine={pic.inks[0]} data-ink-theirs={pic.inks[1]} role="img" aria-label={`you: ${pic.clocks[0]}, sunny, ${degrees(AIRS[0].temp)}. ${name}: ${pic.clocks[1]}, rain, ${degrees(AIRS[1].temp)}. ${far.text} apart.`}>
        <Heavens across={pic.across} sides={pic.sides} one={false} together={false} />
        <Aloft across={pic.across} sides={pic.sides} weathers={AIRS} one={false} km={KM} between="sea" />
        <Clouds across={pic.across} weathers={AIRS} one={false} hour={13} />
        <Falls weathers={AIRS} lights={pic.lights} one={false} />
        <div className="apart__art">
          <Back {...picture} />
        </div>
        <Afar layout={pic.layout} sides={pic.sides} weathers={AIRS} across={pic.across} km={KM} between="sea" day={2} />
        <div className="apart__art">
          <Near {...picture} words={null} />
        </div>
        <div className="apart__thread" aria-hidden="true">
          <svg className="apart__art" viewBox={`0 0 ${W} ${H}`}>
            <path d={THREAD} fill="none" stroke="#fff" strokeWidth="4.600" strokeLinecap="round" opacity=".5" />
            <path d={THREAD} fill="none" stroke="#c32344" strokeWidth="2.200" strokeLinecap="round" />
          </svg>
          <span ref={heart} className="apart__on" style={{ transform: put(0.5) }}>
            <span className="apart__grow">
              <svg className="apart__heart" viewBox="-13 -12 26 24">
                <path d="M0 9S-9 3.200-9-2.800A4.800 4.800 0 0 1 0-4.900 4.800 4.800 0 0 1 9-2.800C9 3.200 0 9 0 9Z" fill="#c32344" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
              </svg>
            </span>
          </span>
        </div>
        {KINDS.map((kind, i) => (
          <span key={kind} className="apart__who" aria-hidden="true" style={{ left: `${((STANDS[i] - WHO / 2) / W) * 100}%`, width: `${(WHO / W) * 100}%`, bottom: `${((H - GROUND - 4) / H) * 100}%`, "--up": "0%" }}>
            <span className="apart__seat">
              <span className="tr-far__hop">
                <Dressed sheets i={i} name={kind} size="100%" air={i ? { wet: true, wind: 1, night: true } : null} mood={mood} wave={holding && !joined} flip={i > 0} />
              </span>
            </span>
          </span>
        ))}
        {[0, 1].map((i) => (
          <div key={i} className="apart__art apart__corner">
            <Corner side={pic.land[i]} foot={cssOf(columnAt(pic.across, i).rows[2])} right={i > 0} />
          </div>
        ))}
        <Around layout={pic.layout} sides={pic.sides} weathers={AIRS} one={false} />
        <Falls weathers={AIRS} lights={pic.lights} one={false} front />
        {[0, 1].map((i) => (
          <p key={i} className="apart__time" data-side={i ? "theirs" : "mine"} aria-hidden="true">
            <span>{i ? name : "you"}</span>
            <b>
              {pic.clocks[i]}
              <em>{degrees(AIRS[i].temp)}</em>
            </b>
          </p>
        ))}
        <p className="tr-far__km" aria-hidden="true">
          <b>{far.value.toLocaleString("en-GB")}</b> {far.unit}
        </p>
      </div>
      <div className="tr-far__hold" onPointerDown={down}>
        <div className="tk-card tr-far__card" aria-hidden="true">
          <Lace />
          <Bow />
          <span className="tk-heart">
            <span className="tk-wave"><i /><i /></span>
          </span>
          <span className="tk-home tk-home--mine" data-taken={holding || joined || undefined}><Spot /></span>
          <span className="tk-home tk-home--theirs" data-taken=""><Spot /></span>
          <span className="tk-print tk-print--mine" data-shown={holding || joined || undefined} data-joined={joined || undefined} style={{ "--tk-way": "420ms" }}>
            <span className="tk-print__glow" />
            <span className="tk-print__beat"><Print kind="whorl" turned /></span>
          </span>
          <span className="tk-print tk-print--theirs" data-shown="" data-joined={joined || undefined} style={{ "--tk-way": "420ms" }}>
            <span className="tk-print__glow" />
            <span className="tk-print__beat"><Print kind="loop" /></span>
          </span>
          <Bits />
        </div>
        <p className="tr-far__words" role={live ? "status" : undefined}>
          <b key={words}>{words}</b>
        </p>
        {/* For VoiceOver and a keyboard: on holds the thumb, off lifts it. A finger goes through it. */}
        {live && (
          <button type="button" className="tk-switch" role="switch" aria-checked={latched} onClick={() => ((mine.current = true), setTouched(true), setFinger((f) => ({ ...f, on: false })), setLatched(!latched), setHolding(!latched))}>
            hold your thumb on the heart
          </button>
        )}
      </div>
      <Finger {...finger} />
    </div>
  );
}
