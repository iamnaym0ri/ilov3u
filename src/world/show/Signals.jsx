// The show "signals": their phone, and your row of signals under it (chat/SignalPicker.jsx, smaller). One tap and it lands on their lock
// screen in the words the iPhone really shows. "create" turns the row over: an emoji, a colour, and it's one only the two know.
import { useEffect, useRef, useState } from "react";
import { haptic } from "../../lib/native.js";
import { still } from "../../shared/edit/motion.js";
import { SIGNALS, namedTap } from "../../../shared/taps.js";
import { HEART, SIGNAL_LOOK, SignalGlyph, SignalPicture, colourOf, pictureOf } from "../chat/signalArt.jsx";
import { FREE_SIGNALS, LockScreen, Phone, Star, useFlight } from "./phones.jsx";
import { Face, Finger, useAwake, useScript, useTried } from "./stage.jsx";
import "./signals.css";

/** What a new one can be here: its emoji, what it says, how it moves (chat/SignalMaker.jsx has these and any other). */
const IDEAS = [
  ["🫶", "proud of you", "hug", "red"], ["☕️", "coffee?", "miss", "yellow"], ["🏡", "come home", "hug", "green"], ["🎬", "movie night", "night", "violet"],
  ["📞", "call me", "kiss", "aqua"], ["🔥", "looking good", "thinking", "red"], ["🌸", "just because", "night", "pink"],
];
const COLOURS = { red: "#ff4d64", yellow: "#f0b02e", green: "#4fb477", aqua: "#2fb5c9", blue: "#5b8def", violet: "#9a78f0", pink: "#ff5cb0" };
const make = (id, [emoji, name, sound, tone]) => namedTap(id, { name, emoji, sound, colour: COLOURS[tone] });
const OURS = [namedTap("o1", { name: "noodles?", emoji: "🍜", sound: "water", colour: "#ff7d4a" }), namedTap("o2", { name: "on my way", emoji: "🚗", sound: "morning", colour: COLOURS.blue })];
const wordOf = (tap) => (tap.named ? tap.label : SIGNAL_LOOK[tap.key].word);

export default function Signals({ me, them, plus, live, onTried }) {
  const root = useRef(null), lands = useRef(null), tiles = useRef(new Map()), bits = useRef(new Map()), parts = useRef({});
  const awake = useAwake();
  const tried = useTried(onTried);
  const [flights, fly] = useFlight(root);
  const [news, setNews] = useState(() => (still() ? [{ id: 0, tap: SIGNALS[2] }] : []));
  const [ours, setOurs] = useState(OURS);
  const [making, setMaking] = useState(false);
  const [draft, setDraft] = useState([0, "red"]);
  const [sent, setSent] = useState(null);
  const [fresh, setFresh] = useState(null);
  const [finger, setFinger] = useState({ x: 172, y: 400, down: false });
  const count = useRef(0), calm = useRef(0);
  useEffect(() => () => clearTimeout(calm.current), []);

  const send = (tap) => {
    if (live) haptic("light");
    setSent(tap.key);
    setFresh(null);
    const there = () => {
      count.current += 1;
      setNews((was) => [{ id: count.current, tap }, ...was].slice(0, 2));
      clearTimeout(calm.current);
      calm.current = setTimeout(() => setSent(null), 1400);
      if (!live) return;
      haptic("medium");
      tried();
    };
    if (still()) return there();
    fly(bits.current.get(tap.key).firstChild, tiles.current.get(tap.key), lands.current).then(there);
  };
  const idea = IDEAS[draft[0]];
  const keep = () => {
    const key = `n${(count.current += 1)}`;
    setOurs((was) => [make(key, [idea[0], idea[1], idea[2], draft[1]]), ...was].slice(0, 4));
    setFresh(key);
    setMaking(false);
    if (live) haptic("success");
    return key;
  };
  const ownNow = useRef(ours);
  ownNow.current = ours;

  useScript(
    async ({ wait }) => {
      const at = (node) => {
        const box = root.current.getBoundingClientRect(), b = node.getBoundingClientRect(), k = box.width / root.current.offsetWidth || 1;
        return { x: (b.left + b.width * 0.55 - box.left) / k, y: (b.top + b.height * 0.5 - box.top) / k };
      };
      const tap = async (node, act) => {
        if (!node) return;
        const spot = at(node);
        setFinger({ ...spot, down: false });
        await wait(600);
        setFinger({ ...spot, down: true });
        act();
        await wait(260);
        setFinger({ ...spot, down: false });
      };
      setOurs(OURS);
      setMaking(false);
      await wait(200);
      await tap(tiles.current.get("hug"), () => send(SIGNALS[2]));
      await wait(2400);
      await tap(parts.current.create, () => setMaking(true));
      await wait(700);
      await tap(parts.current.idea3, () => setDraft([3, "violet"]));
      await wait(500);
      await tap(parts.current.blue, () => setDraft([3, "blue"]));
      await wait(600);
      await tap(parts.current.keep, keep);
      await wait(800);
      const mine = ownNow.current[0];
      await tap(tiles.current.get(mine.key), () => send(mine));
      await wait(2600);
      setFinger({ x: 172, y: 400, down: false });
    },
    !live && awake,
    { pause: 1300 },
  );

  const tile = (tap, i) => (
    <button key={tap.key} type="button" className="in-s__tile" data-sent={sent === tap.key || undefined} data-fresh={fresh === tap.key || undefined} style={{ "--sig": colourOf(tap) }} aria-label={`send ${them.name} “${tap.label}”`} onClick={() => send(tap)}>
      <span ref={(node) => void (node ? tiles.current.set(tap.key, node) : tiles.current.delete(tap.key))} className="in-s__pic">
        <SignalPicture {...pictureOf(tap)} life="still" i={i} />
        <Star on={plus === "free" && !FREE_SIGNALS.includes(tap.key)} />
      </span>
      <span className="in-s__word">{sent === tap.key ? "sent ♡" : wordOf(tap)}</span>
    </button>
  );
  return (
    <div ref={root} className="in-s">
      <svg className="in-s__hills" viewBox="0 0 343 380" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
        <path d="M0 0H343V380H0Z" /><path d="M0 118Q80 84 172 112T343 92V380H0Z" />
      </svg>
      <span className="in-s__tag" aria-hidden="true"><i><Face who={them} /></i><b>{them.name}</b></span>
      <Phone className="in-s__theirs"><LockScreen me={me} news={news} to={lands} /></Phone>
      <div className="in-s__sheet">
        <div className="in-s__side" data-away={making || undefined} inert={making}>
          <p className="in-s__head">
            <span>to {them.name}</span>
            <button ref={(node) => void (parts.current.create = node)} type="button" className="in-s__create" onClick={() => (live && haptic("light"), setMaking(true))}>
              <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d={HEART} fill="currentColor" /><path d="M12 9v6.400M8.800 12.200h6.400" stroke="var(--primary)" strokeWidth="2" strokeLinecap="round" /></svg>
              create
            </button>
          </p>
          <div className="in-s__row">{SIGNALS.map(tile)}</div>
          <p className="in-s__ours">only you two know these</p>
          <div className="in-s__row in-s__row--ours">{ours.map(tile)}</div>
        </div>
        <div className="in-s__side in-s__side--make" data-away={!making || undefined} inert={!making}>
          <p className="in-s__new">
            <span className="in-s__big"><SignalPicture key={draft[0]} signal="own" emoji={idea[0]} sound={idea[2]} colour={COLOURS[draft[1]]} life={making && awake && !still() ? "full" : "still"} /></span>
            <span className="in-s__says"><b>{idea[1]}</b><small>yours alone</small></span>
            <button ref={(node) => void (parts.current.keep = node)} type="button" className="in-s__keep" onClick={keep}>keep it ♡</button>
          </p>
          <div className="in-s__pick" role="group" aria-label="its emoji">
            {IDEAS.map(([emoji, words, , tone], i) => (
              <button key={emoji} ref={(node) => void (parts.current[`idea${i}`] = node)} type="button" aria-pressed={draft[0] === i} aria-label={words} onClick={() => (live && haptic("selection"), setDraft([i, tone]))}><span>{emoji}</span></button>
            ))}
          </div>
          <div className="in-s__pick in-s__pick--tone" role="group" aria-label="its colour">
            {Object.entries(COLOURS).map(([tone, hex]) => (
              <button key={tone} ref={(node) => void (parts.current[tone] = node)} type="button" aria-pressed={draft[1] === tone} aria-label={tone} style={{ "--c": hex }} onClick={() => (live && haptic("selection"), setDraft([draft[0], tone]))}><span /></button>
            ))}
          </div>
        </div>
      </div>
      <span className="in-bits" aria-hidden="true">
        {[...SIGNALS, ...ours].map((tap) => <i key={tap.key} ref={(node) => void (node ? bits.current.set(tap.key, node) : bits.current.delete(tap.key))}><SignalGlyph tap={tap} size={24} /></i>)}
      </span>
      {flights}
      <Finger x={finger.x} y={finger.y} down={finger.down} on={!live} />
    </div>
  );
}
