// The road to try: the very land of the days card (me/us/places.jsx), with the two little ones on it. A finger pushes it along; the days
// count up, the seasons go by, and the big days stand by the way, each its own place (landmarks.jsx). Made-up days, nothing of theirs.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { haptic } from "../../lib/native.js";
import { still } from "../../shared/edit/motion.js";
import { zonedToInstant } from "../../../shared/meetCountdown.js";
import { Critter, stepTime } from "../me/us/critters.jsx";
import { Landmark, landmarkSize } from "../me/us/landmarks.jsx";
import { LAP, STRIPS, Strip, VIEW, piecesAt, rise } from "../me/us/places.jsx";
import { moonAt, moonPhase, placeOf, skyOf, wayOf } from "../me/us/sky.js";
import { APART, SPEED } from "../me/us/useWalk.js";
import { SkyOnly, useLook } from "../me/us/walk.jsx";
import { FIRST, LAST, MIDDLE, SEASONS, SHORT, SINCE, STOPS, dayAt, nearest } from "./roadDays.js";
import { Finger, useAwake, useScript, useTried } from "./stage.jsx";
import "../me/us/critters.css";
import "../me/us/walk.css";
import "../me/us/stops.css";
import "./road.css";

const FOOT = 27;
const WHO = 70;
const TWO = ["cat", "bunny"];
const KINDS = Object.keys(STRIPS);

const listsAt = (far, was) => Object.fromEntries(KINDS.map((kind) => {
  const list = piecesAt(kind, far, 20);
  return [kind, was && String(was[kind]) === String(list) ? was[kind] : list];
}));
const whenOf = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const dateOf = (day) => whenOf.format(Date.parse(`${SINCE}T12:00:00Z`) + (day - 1) * 86_400_000).toLowerCase();

/** A clear day by the sea, always the same; an evening when the phone is dark. */
function hereOf(dark) {
  const zone = "Europe/Lisbon";
  const now = zonedToInstant({ year: 2026, month: 4, day: 24, hour: dark ? 21 : 12, minute: 10 }, zone);
  const place = placeOf(zone, null, now), sky = skyOf(place, now);
  return { sky: { ...sky, way: wayOf(sky.sun, now), moon: moonAt(place, now), phase: moonPhase(now), path: null }, light: Math.round(sky.light * 12) / 12, cast: sky.cast[1] ? `${sky.cast[0]} ${Math.round(sky.cast[1] * 25) / 25}` : "" };
}

export default function Road({ live, onTried }) {
  const root = useRef(null);
  const land = useRef(null);
  const number = useRef(null);
  const date = useRef(null);
  const dot = useRef(null);
  const awake = useAwake();
  const tried = useTried(onTried);
  const dark = document.documentElement.dataset.scheme === "dark";
  const here = useMemo(() => hereOf(dark), [dark]);
  const [season, setSeason] = useState("spring");
  const look = useLook({ ...here, ground: season });
  const [high, setHigh] = useState(300);
  const [lists, setLists] = useState(() => listsAt(FIRST));
  const [reached, setReached] = useState(0); // the one they stand in front of, or -1
  const [stands, setStands] = useState(true);
  const [back, setBack] = useState(false);
  const [touched, setTouched] = useState(false);
  const [finger, setFinger] = useState({ x: 250, y: 250, on: false });
  const s = useRef({ far: FIRST, v: 0, held: null, to: null, legs: [], at: 0, unit: 1, rests: 1400, pushed: false }).current;

  useLayoutEffect(() => {
    const box = land.current;
    s.unit = box.clientWidth / VIEW;
    setHigh(Math.round(box.clientHeight / s.unit));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /** Puts everything where it belongs for `far`. */
  const draw = useCallback(() => {
    const { far, unit } = s;
    for (const node of land.current.querySelectorAll("[data-strip]")) node.style.transform = `translate3d(${(-far * STRIPS[node.dataset.strip].k * unit).toFixed(2)}px, 0, 0)`;
    land.current.querySelectorAll(".walk__rise").forEach((node, i) => {
      const x = far + MIDDLE + (i ? APART : -APART);
      node.style.transform = `translateY(${(-rise(x) * unit).toFixed(2)}px)`;
    });
    const day = dayAt(far);
    if (day !== s.day) {
      s.day = day;
      number.current.textContent = day.toLocaleString("en-GB");
      date.current.textContent = dateOf(day);
    }
    const i = Math.max(0, Math.min(STOPS.length - 2, STOPS.findLastIndex((one) => far + MIDDLE >= one.x)));
    const t = Math.max(0, Math.min(1, (far + MIDDLE - STOPS[i].x) / (STOPS[i + 1].x - STOPS[i].x)));
    dot.current.style.transform = `translate3d(${(((i + t + 0.5) / STOPS.length) * dot.current.parentElement.clientWidth).toFixed(1)}px, 0, 0)`;
    const near = nearest(far);
    const there = Math.abs(STOPS[near].x - MIDDLE - far) < 62 ? near : -1;
    if (there !== s.there) {
      if (there >= 0 && s.there !== undefined) {
        if (s.pushed) haptic("medium"); // (never while it goes by itself)
        if (s.pushed && there !== s.from) setTimeout(tried, 700);
      }
      s.there = there;
      setReached(there);
    }
    // (The ground changes half way between two of them, where nothing stands.)
    setSeason(SEASONS[near]);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    setLists((was) => listsAt(s.far, was));
    draw();
  }, [high, draw]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- the walk ----------
  useEffect(() => {
    if (!awake || still()) return undefined;
    let frame = 0;
    let last = 0;
    let beat = 0;
    const step = (now) => {
      frame = requestAnimationFrame(step);
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      if (!dt) return;
      if (s.held) {
        const goal = s.held.far - (s.held.x - s.held.from) / s.unit;
        const was = s.far;
        s.far = Math.max(FIRST - 30, Math.min(LAST + 30, goal));
        s.v += ((s.far - was) / dt - s.v) * Math.min(1, dt * 18);
      } else if (s.to !== null) {
        const left = s.to - s.far;
        s.v += (Math.max(-900, Math.min(900, left * 3.4)) - s.v) * Math.min(1, dt * 9);
        s.far += s.v * dt;
        if (Math.abs(left) < 2) (s.far = s.to), (s.to = null), (s.v = 0), (s.seen = nearest(s.far)), (s.rests = 2600);
      } else {
        // Let go: it runs out, and they stroll on; in front of a big day they stay for a moment.
        s.rests = Math.max(0, s.rests - dt * 1000);
        const calm = s.rests > 0 || s.far >= LAST - 1 ? 0 : SPEED;
        s.v += (calm - s.v) * Math.min(1, dt * (Math.abs(s.v) > 60 ? 2.1 : 5));
        s.far += s.v * dt;
      }
      if (!s.held) {
        if (s.far < FIRST) (s.far += (FIRST - s.far) * Math.min(1, dt * 9)), (s.v = Math.max(0, s.v));
        if (s.far > LAST) (s.far += (LAST - s.far) * Math.min(1, dt * 9)), (s.v = Math.min(0, s.v));
      }
      // (Walked up to it by themselves: they look at it for a while.)
      const near = nearest(s.far);
      if (!s.held && s.to === null && Math.abs(s.v) < 40 && near !== s.seen && Math.abs(STOPS[near].x - MIDDLE - s.far) < 6) (s.seen = near), (s.rests = 2400);
      const walks = Math.abs(s.v) > 7;
      if (walks !== s.walks) {
        s.walks = walks;
        setStands(!walks);
        s.legs = null;
      }
      const turned = s.v < -30 ? true : s.v > 10 ? false : s.turned;
      if (turned !== s.turned) setBack((s.turned = Boolean(turned)));
      if (now - beat > 260) {
        beat = now;
        s.legs = walks ? land.current.querySelector(".tr-road__two").getAnimations({ subtree: true }).filter((one) => /^(cw|c\w+-w)-/.test(one.animationName ?? "")) : null;
        setLists((was) => {
          const next = listsAt(s.far, was);
          return KINDS.every((kind) => next[kind] === was[kind]) ? was : next;
        });
      }
      for (const leg of s.legs ?? []) leg.playbackRate = Math.max(0.3, Math.min(2.8, Math.abs(s.v) / SPEED));
      draw();
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [awake, draw]); // eslint-disable-line react-hooks/exhaustive-deps

  /** To one of them, from the row below (and for VoiceOver). */
  const goTo = (i) => {
    haptic("light");
    s.pushed = true;
    s.from = null;
    s.seen = i;
    if (!still()) return void ((s.to = STOPS[i].x - MIDDLE), (s.rests = 0));
    s.far = STOPS[i].x - MIDDLE;
    setLists((was) => listsAt(s.far, was));
    draw();
    setTimeout(tried, 500);
  };
  const hands = {
    onPointerDown: (event) => {
      begin();
      s.held = { id: event.pointerId, from: event.clientX, x: event.clientX, far: s.far, moved: false };
      s.to = null;
      s.from = s.there;
    },
    onPointerMove: (event) => {
      if (s.held?.id !== event.pointerId) return;
      s.held.x = event.clientX;
      if (!s.held.moved && Math.abs(s.held.x - s.held.from) > 5) {
        s.held.moved = s.pushed = true;
        event.currentTarget.setPointerCapture?.(event.pointerId);
      }
      if (still() && s.held.moved) (s.far = Math.max(FIRST, Math.min(LAST, s.held.far - (s.held.x - s.held.from) / s.unit))), setLists((was) => listsAt(s.far, was)), draw();
    },
    onPointerUp: () => {
      if (!s.held) return;
      // A good push always brings them as far as the next big day, a strong one further.
      if (s.held.moved && Math.abs(s.v) > 190) {
        s.v = Math.max(-1200, Math.min(1200, s.v));
        const way = Math.sign(s.v);
        const ahead = STOPS.map((one) => one.x - MIDDLE).filter((x) => (x - s.far) * way > 40);
        const runs = s.far + s.v * 0.55;
        if (ahead.length) s.to = ahead.reduce((best, x) => (Math.abs(x - runs) < Math.abs(best - runs) ? x : best));
      }
      s.held = null;
      s.rests = 0;
      s.seen = s.there;
    },
    onPointerCancel: () => (s.held = null),
  };
  const begin = () => {
    if (!live || touched) return;
    setTouched(true);
    setFinger((f) => ({ ...f, on: false }));
  };

  useScript(
    async ({ wait }) => {
      await wait(live ? 2000 : 1500);
      const w = root.current.clientWidth;
      const y = land.current.clientHeight - 74;
      setFinger({ x: w - 60, y, on: true, ms: 400, turn: -52 });
      await wait(460);
      setFinger({ x: w - 60, y, on: true, down: true, ms: 0, turn: -52 });
      await wait(160);
      if (s.far > LAST - 40) s.to = FIRST;
      else s.v = live ? 560 : 1100;
      s.rests = 0;
      setFinger({ x: 76, y, on: true, down: true, ms: 420, turn: -52 });
      await wait(430);
      setFinger({ x: 76, y, on: false, ms: 0, turn: -52 });
    },
    awake && !touched,
    { pause: live ? 5200 : 3000 },
  );

  const strip = (kind) => <Strip kind={kind} list={lists[kind]} look={look} words="our road" height={high} foot={FOOT} />;
  const pct = (v, of) => `${(v / of) * 100}%`;
  return (
    <div ref={root} className="tr-road">
      <div ref={land} className="walk tr-road__land" data-ink={here.sky.ink} data-begun="" aria-hidden="true" {...(live ? hands : {})}>
        <SkyOnly here={here} />
        {strip("clouds")}
        {strip("far")}
        {strip("hills")}
        {strip("mid")}
        {strip("near")}
        <div className="land__strip tr-road__days" data-strip="near">
          {STOPS.map((m, i) => {
            const size = landmarkSize(m);
            const much = Math.max(1.1, Math.min(1.5, 156 / size.h));
            return (
              <span key={m.day} className="tr-road__place" data-here={reached === i || undefined} style={{ left: pct(m.x - (size.w * much) / 2, VIEW), width: pct(size.w * much, VIEW), bottom: pct(FOOT + 13 - size.foot * much, high) }}>
                <span className="tr-road__hop">
                  <Landmark m={m} p={look.p} season={season === "bare" ? "summer" : season} />
                </span>
              </span>
            );
          })}
        </div>
        <span className="tr-road__two">
          {TWO.map((kind, i) => (
            <span key={kind} className="walk__who" style={{ left: pct(MIDDLE + (i ? APART : -APART) - WHO / 2, VIEW), width: pct(WHO, VIEW), bottom: pct(FOOT - 4, high) }}>
              <span className="walk__rise">
                <span className="walk__lag">
                  <Critter name={kind} size="100%" sheets step={stepTime(kind, WHO, SPEED)} lead={i * 0.37} walking={!stands} mood={stands && reached >= 0 ? "happy" : "awake"} flip={stands ? i > 0 : back} />
                </span>
              </span>
            </span>
          ))}
        </span>
        {strip("over")}
        {strip("front")}
      </div>
      {reached >= 0 && (
        <p key={reached} className="tr-road__sign" aria-hidden="true">
          {STOPS[reached].label}
        </p>
      )}
      <div className="tr-road__foot" onPointerDown={begin}>
        <p className="tr-road__count">
          <b>
            day <span ref={number}>1</span>
          </b>
          <small ref={date}>{dateOf(1)}</small>
        </p>
        <div className="tr-road__row" role="group" aria-label="the big days">
          <i className="tr-road__line" aria-hidden="true" />
          {STOPS.map((m, i) => (
            <button key={m.day} type="button" aria-label={m.label} aria-pressed={reached === i} tabIndex={live ? undefined : -1} onClick={() => goTo(i)}>
              <i aria-hidden="true" />
              <span>{SHORT[i]}</span>
            </button>
          ))}
          <span ref={dot} className="tr-road__now" aria-hidden="true">
            <svg viewBox="-8 -7 16 15" focusable="false">
              <path d="M0 5.400C-4.400 2.300-6 .5-6-2A3.300 3.300 0 0 1 0-3.600 3.300 3.300 0 0 1 6-2C6 .5 4.400 2.300 0 5.400Z" />
            </svg>
          </span>
        </div>
      </div>
      <Finger {...finger} />
    </div>
  );
}
