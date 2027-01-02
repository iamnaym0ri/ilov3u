// The show "widgets": your home screen with the three widgets that are really there (me/widgets, the iPhone's own numbers), and behind it
// their phone, asleep. One tap on a signal and it's on their lock screen; the jar gives a note; "latest" draws itself again.
import { useEffect, useRef, useState } from "react";
import { haptic } from "../../lib/native.js";
import { still } from "../../shared/edit/motion.js";
import { namedTap, tapByKey } from "../../../shared/taps.js";
import { SignalGlyph } from "../chat/signalArt.jsx";
import { LatestFace, SampleSheet } from "../me/widgets/LatestFace.jsx";
import { JarFace, SignalsFace } from "../me/widgets/WidgetFaces.jsx";
import { HEART_AT, onThread, signalPlaces } from "../me/widgets/widgetSizes.js";
import { FREE_SIGNALS, LockScreen, Phone, Star, useFlight } from "./phones.jsx";
import { Face, Finger, useAwake, useScript, useTried } from "./stage.jsx";
import "./widgets.css";

/** Four of the seven, and two the couple made themselves. */
const OWN = {
  noodles: namedTap("noodles", { name: "noodles tonight?", emoji: "🍜", sound: "morning", colour: "#e08a3c" }),
  nap: namedTap("nap", { name: "a nap", emoji: "🧸", sound: "night", colour: "#7f9ad6" }),
};
const SIX = ["thinking", "love", "hug", { id: "noodles", word: "noodles?", emoji: "🍜", colour: "#e08a3c" }, "miss", { id: "nap", word: "nap time", emoji: "🧸", colour: "#7f9ad6" }];
const KEYS = SIX.map((one) => one.id ?? one);
const TAP = Object.fromEntries(KEYS.map((key) => [key, tapByKey[key] ?? OWN[key]]));
const NOTES = [
  { text: "you hum when you cook", paper: "blush" },
  { text: "i kept your side warm", paper: "butter" },
  { text: "look up. same moon", paper: "sky" },
];
const W = 236, H = 110; // the wide widget; the two small ones are as high
const PLACES = signalPlaces(W, H, 6);
const dark = () => document.documentElement.dataset.scheme === "dark";
const NONE = {};

export default function Widgets({ me, them, plus, live, onTried }) {
  const root = useRef(null), lands = useRef(null), tiles = useRef([]), bits = useRef([]), jar = useRef(null), heart = useRef(null);
  const awake = useAwake();
  const tried = useTried(onTried);
  const [flights, fly] = useFlight(root);
  const [states, setStates] = useState(NONE);
  const [news, setNews] = useState(() => (still() ? [{ id: 0, tap: TAP.thinking }] : []));
  const [note, setNote] = useState(null); // null, "pulling", or one of NOTES
  const [drawn, setDrawn] = useState(0);
  const [finger, setFinger] = useState({ x: 262, y: 322, down: false });
  const count = useRef(0), pulled = useRef(0), timers = useRef(new Set());
  const later = (ms, fn) => {
    const id = setTimeout(() => (timers.current.delete(id), fn()), ms);
    timers.current.add(id);
  };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const send = (key) => {
    if (states[key]) return;
    const i = KEYS.indexOf(key);
    if (live) haptic("light");
    setStates((was) => ({ ...was, [key]: "sending" }));
    const there = () => {
      count.current += 1;
      setNews((was) => [{ id: count.current, tap: TAP[key] }, ...was].slice(0, 2));
      setStates((was) => ({ ...was, [key]: "sent" }));
      later(2600, () => setStates(({ [key]: _, ...rest }) => rest)); // eslint-disable-line no-unused-vars
      if (!live) return;
      haptic("medium");
      tried();
    };
    if (still()) return there();
    later(110, () => fly(bits.current[i].firstChild, tiles.current[i], lands.current).then(there));
  };
  const pull = () => {
    if (note === "pulling") return;
    if (live) haptic("light");
    if (note) return setNote(null);
    setNote("pulling");
    later(still() ? 0 : 520, () => setNote({ ...NOTES[pulled.current++ % NOTES.length], from: them.name }));
  };
  const again = () => (live && haptic("light"), setDrawn((n) => n + 1));

  // The heart on the widget's thread goes over to their bird, and back.
  const sent = KEYS.some((key) => states[key] === "sent");
  const was = useRef(sent);
  useEffect(() => {
    if (was.current === sent) return;
    was.current = sent;
    if (still()) return;
    const from = onThread(PLACES.thread, HEART_AT[sent ? "idle" : "sent"]), to = onThread(PLACES.thread, HEART_AT[sent ? "sent" : "idle"]);
    const node = heart.current?.querySelector(".wg-thread + .wg-pic");
    node?.animate([{ transform: `translate(${from.x - to.x}px, ${from.y - to.y}px)` }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.34, 1.3, .64, 1)" });
  }, [sent]);

  // By itself: a heart, one they made themselves, a note out of the jar.
  const spot = (i) => ({ x: 15 + 18 + PLACES.tiles[i].x + PLACES.tiles[i].w * 0.56, y: 117 + 26 + PLACES.tiles[i].y + PLACES.tiles[i].h * 0.62 });
  useScript(
    async ({ wait }) => {
      const tap = async (at, act) => {
        setFinger({ ...at, down: false });
        await wait(620);
        setFinger({ ...at, down: true });
        act();
        await wait(240);
        setFinger({ ...at, down: false });
      };
      setNote(null);
      await wait(300);
      await tap(spot(0), () => send("thinking"));
      await wait(2300);
      await tap(spot(3), () => send("noodles"));
      await wait(2300);
      await tap({ x: 92, y: 311 }, pull);
      await wait(2600);
      setFinger({ x: 262, y: 322, down: false });
    },
    !live && awake,
    { pause: 1500 },
  );

  const night = dark(), name = them.name;
  return (
    <div ref={root} className="in-w">
      <svg className="in-w__cloth" viewBox="0 0 343 380" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
        <path className="in-w__far" d="M0 0H343V380H0Z" />
        <path className="in-w__near" d="M0 96Q92 62 150 118T343 204V380H0Z" />
        <path className="in-w__seam" d="M0 103Q92 69 149 125T343 211" />
      </svg>
      <span className="in-w__tag" aria-hidden="true"><i><Face who={them} /></i><span><b>{name}’s</b> phone</span></span>
      <Phone className="in-w__theirs">
        <LockScreen me={me} news={news} to={lands} />
      </Phone>
      <Phone className="in-w__mine">
        <span className="in-w__home">
          <span ref={heart} className="in-w__widget" style={{ left: 13, top: 21, width: W, height: H }}>
            <SignalsFace w={W} h={H} signals={SIX} states={states} line={sent ? `sent to ${name}` : `to ${name}`} heart={sent ? "sent" : "idle"} dark={night} />
            {PLACES.tiles.map((p, i) => (
              <button key={KEYS[i]} ref={(node) => void (tiles.current[i] = node)} type="button" className="in-w__tile" data-sent={states[KEYS[i]] === "sent" || undefined} style={{ left: p.x - 3, top: p.y - 3, width: p.w + 6, height: p.h + 6 }} aria-label={`send ${name} “${TAP[KEYS[i]].label}”`} onClick={() => send(KEYS[i])}>
                <Star on={plus === "free" && !FREE_SIGNALS.includes(KEYS[i])} />
              </button>
            ))}
          </span>
          <button ref={jar} type="button" className="in-w__widget in-w__jar" data-out={note ? "" : undefined} style={{ left: 13, top: 21 + H + 9, width: H, height: H }} aria-label={note?.text ? `a note from ${name}: ${note.text}. put it back` : "pull a note out of the jar"} onClick={pull}>
            <JarFace w={H} h={H} total={9} fresh={note ? 0 : 2} pulling={note === "pulling"} note={note?.text ? note : null} calm={Boolean(note?.text)} line={note?.text ? `from ${name}` : note ? "…" : "pull a note"} dark={night} />
          </button>
          <button type="button" className="in-w__widget in-w__latest" style={{ left: 13 + W - H, top: 21 + H + 9, width: H, height: H }} aria-label={`the latest from ${name}: a drawing. see it drawn again`} onClick={again}>
            <LatestFace w={H} h={H} thing="sheet" line={`${name} drew this`} dark={night}>{() => <span key={drawn} className="in-w__sheet" data-draws={drawn ? "" : undefined}><SampleSheet /></span>}</LatestFace>
          </button>
        </span>
      </Phone>
      <span className="in-bits" aria-hidden="true">
        {KEYS.map((key, i) => <i key={key} ref={(node) => void (bits.current[i] = node)}><SignalGlyph tap={TAP[key]} size={24} /></i>)}
      </span>
      {flights}
      <Finger x={finger.x} y={finger.y} down={finger.down} on={!live} />
    </div>
  );
}
