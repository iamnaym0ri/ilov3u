// The shrine to try: their name, their picture in a real frame, the shelf. Under it a small tray: gifts to drag up (or tap), frames, places.
// The candle is lit with a match when it's tapped. Everything here is the shrine's own (shrine/stage); nothing of it is kept.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { haptic } from "../../lib/native.js";
import { PALETTE_DEFAULT, paletteVars } from "../../lib/palette.js";
import { NameArt } from "../../shrine/stage/NameArt.jsx";
import { NameLine } from "../../shrine/stage/NameLine.jsx";
import { Scene, BackdropThumb, sceneSide } from "../../shrine/stage/Scene.jsx";
import { Burst, FrameThumb, PortraitFrame } from "../../shrine/stage/frames.jsx";
import { usePageScheme } from "../../shrine/stage/useScene.js";
import { Item } from "../../shrine/stage/items/gifts.jsx";
import { Match, Shelf } from "../../shrine/stage/items/Shelf.jsx";
import { wickAt } from "../../shrine/stage/items/candles.jsx";
import { land, press } from "../../shrine/stage/items/motion.js";
import { reply } from "../../shrine/stage/items/stories.js";
import { BACKGROUNDS, OFFERINGS, FRAMES as ALL_FRAMES } from "../../../shared/shrine.js";
import { shrineFree } from "../../../shared/limits.js";
import { still } from "../../shared/edit/motion.js";
import { PlusMark, plusSaid } from "../plus/gate.jsx";
import { Face, Finger, useAwake, useScript, useTried } from "./stage.jsx";
import "../../shrine/stage/scene.css";
import "../../shrine/stage/backdrops.css";
import "../../shrine/stage/portrait.css";
import "../../shrine/stage/frames.css";
import "../../shrine/stage/items.css";
import "../../shrine/stage/nameArt.css";
import "../../shrine/stage/nameLine.css";
import "./shrine.css";

const GIFTS = ["cake", "mochi", "bunny", "lantern", "note"];
const FRAMES = ["ribbon", "cat-nap", "night-train", "koi", "sun-moon"];
const PLACES = ["lilac", "snow", "city", "camp", "cabin"];
const labelIn = (list, key) => list.find((one) => one.key === key)?.label ?? key;
const giftLabel = (key) => labelIn(OFFERINGS, key);
/** Where things stand on the shelf, in hundredths of its width. The candle has the first. */
const SPOTS = [13, 32, 50, 68, 87];
const PALETTE = paletteVars(PALETTE_DEFAULT);
const TABS = [["gifts", "gifts"], ["frames", "frames"], ["places", "places"]];

export default function Shrine({ them, plus, live, onTried }) {
  const root = useRef(null);
  const awake = useAwake();
  const tried = useTried(onTried);
  const [look, setLook] = useState({ frame: "ribbon", background: "lilac" });
  const [tab, setTab] = useState("gifts");
  const [stands, setStands] = useState([{ gift: "tulips", at: 3, id: 0 }]);
  const [fire, setFire] = useState(null); // null, "match", "lit"
  const [held, setHeld] = useState(null); // { gift, x, y, over }
  const [touched, setTouched] = useState(false);
  const [burst, setBurst] = useState(0);
  const [finger, setFinger] = useState({ x: 170, y: 420, on: false });
  const count = useRef(1);
  const timers = useRef(new Set());
  const later = useCallback((ms, fn) => {
    const timer = setTimeout(() => (timers.current.delete(timer), fn()), ms);
    timers.current.add(timer);
  }, []);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const scheme = usePageScheme();
  const side = sceneSide({ look, scheme });

  /** The nearest free place to `x` (hundredths); with none free, the oldest gift makes way. */
  const spotFor = (x, list = stands) => {
    const free = [1, 2, 3, 4].filter((n) => !list.some((one) => one.at === n));
    const open = free.length ? free : [list[0].at];
    return open.sort((a, b) => Math.abs(SPOTS[a] - x) - Math.abs(SPOTS[b] - x))[0];
  };
  const put = (gift, x = 50) => {
    const id = (count.current += 1);
    setStands((list) => {
      const at = spotFor(x, list);
      return [...list.filter((one) => one.at !== at), { gift, at, id, fresh: true }];
    });
    if (touched) haptic("light"); // (never for the hand that shows how)
  };
  const light = () => {
    if (fire) return;
    if (touched) haptic("light");
    setFire("match");
    later(still() ? 0 : 1420, () => setFire("lit"));
  };

  // ---------- a gift in the hand ----------
  const hand = useRef(null);
  const at = (event) => {
    const box = root.current.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top, w: box.width };
  };
  const shelfY = () => root.current.querySelector(".tr-shr__shelf").offsetTop;
  const grab = (gift) => (event) => {
    if (!live) return;
    hand.current = { gift, id: event.pointerId, from: at(event), node: event.currentTarget, moving: false };
  };
  const drag = (event) => {
    const h = hand.current;
    if (!h || h.id !== event.pointerId) return;
    const now = at(event);
    // (Only once the finger really moves: a tap stays a tap.)
    if (!h.moving) {
      if (Math.hypot(now.x - h.from.x, now.y - h.from.y) < 4) return;
      h.moving = true;
      h.node.setPointerCapture?.(h.id);
      haptic("light");
    }
    const over = now.y < shelfY() + 46;
    setHeld({ gift: h.gift, x: now.x, y: now.y, over: over ? spotFor((now.x / now.w) * 100) : null });
  };
  const drop = (event) => {
    const h = hand.current;
    hand.current = null;
    if (!h?.moving) return;
    h.dropped = true;
    justDragged.current = true;
    later(0, () => (justDragged.current = false));
    const now = at(event);
    setHeld(null);
    if (event.type === "pointerup" && now.y < shelfY() + 46) {
      put(h.gift, (now.x / now.w) * 100);
      tried();
    }
  };
  const justDragged = useRef(false);

  // ---------- by itself ----------
  const spot = (selector, dx = 0, dy = 0) => {
    const box = root.current?.getBoundingClientRect();
    const one = root.current?.querySelector(selector)?.getBoundingClientRect();
    return box && one ? { x: one.left - box.left + one.width / 2 + dx, y: one.top - box.top + one.height / 2 + dy } : { x: 170, y: 200 };
  };
  const move = (to, more) => setFinger((f) => ({ ...f, turn: -14, ...to, on: true, ms: 560, down: false, ...more }));
  useScript(
    async ({ wait }) => {
      // (The first or the last of the tray, with the hand from that side: on its way up it never lies over the words.)
      const right = !live && count.current % 2 === 0;
      const gift = right ? "note" : "cake";
      const turn = right ? -84 : 84;
      await wait(live ? 1500 : 900);
      const from = spot(`[data-gift="${gift}"]`, 0, 4);
      move(from, { turn });
      await wait(700);
      move(from, { down: true, ms: 0, turn });
      await wait(260);
      const x = live ? SPOTS[1] : SPOTS[spotFor(right ? 87 : 32)];
      const to = { x: (x / 100) * root.current.offsetWidth, y: shelfY() - 22 };
      setHeld({ gift, ...from, over: spotFor(x), glide: 0 });
      await wait(30);
      setHeld({ gift, ...to, over: spotFor(x), glide: 760 });
      move(to, { down: true, ms: 760, turn });
      await wait(880);
      setHeld(null);
      if (!live) put(gift, x);
      setFinger((f) => ({ ...f, down: false }));
      await wait(500);
      if (live) return void setFinger((f) => ({ ...f, on: false }));
      const candle = spot(".tr-shr__candle");
      move(candle, { turn: -86 });
      await wait(700);
      move(candle, { down: true, ms: 0, turn: -86 });
      light();
      await wait(300);
      setFinger((f) => ({ ...f, on: false }));
      await wait(2600);
      const next = FRAMES[(FRAMES.indexOf(look.frame) + 1) % FRAMES.length];
      setTab("frames");
      await wait(500);
      const thumb = spot(`[data-frame-key="${next}"]`);
      move(thumb);
      await wait(700);
      move(thumb, { down: true, ms: 0 });
      setLook((l) => ({ ...l, frame: next }));
      await wait(1500);
      setFinger((f) => ({ ...f, on: false }));
      setTab("gifts");
      await wait(1200);
      setFire(null);
    },
    awake && !touched,
    { pause: live ? 4200 : 1800 },
  );
  const begin = () => {
    if (!live || touched) return;
    setTouched(true);
    setHeld(null);
    setFinger((f) => ({ ...f, on: false }));
  };

  const wick = wickAt("cream", 1);
  const lit = fire === "lit";
  // (`plus` is only ever "free" behind PLUS_ON.)
  const mark = (what, key) => plus === "free" && !shrineFree(what, key) && <PlusMark />;
  const said = (what, key) => (plus === "free" ? plusSaid(!shrineFree(what, key)) : "");
  const portrait = useRef(null);
  return (
    <div ref={root} className="tr-shr" data-side={side} style={{ ...PALETTE, "--candlelight": lit ? 1 : 0 }} onPointerDown={begin} onPointerMove={drag} onPointerUp={drop} onPointerCancel={drop}>
      <Scene look={look} />
      <div className="tr-shr__name">
        <NameArt text={them.name} size={40} width={250} />
        <NameLine />
      </div>
      <button type="button" className="tr-shr__portrait" tabIndex={live ? undefined : -1} aria-label={`${them.name}’s picture. tap it`} onClick={() => (portrait.current?.nudge(), setBurst((n) => n + 1), haptic("light"))}>
        <PortraitFrame ref={portrait} frame={look.frame} extra={burst > 0 && <Burst key={burst} frame={look.frame} />}>
          <span className="shrine-portrait__window">
            <Face who={them} />
          </span>
        </PortraitFrame>
      </button>
      <div className="tr-shr__shelf">
        <i className="tr-shr__glow" data-on={lit || undefined} aria-hidden="true" />
        <Shelf />
        <button type="button" className="tr-shr__thing tr-shr__candle" style={{ left: `${SPOTS[0]}%` }} tabIndex={live ? undefined : -1} aria-label={lit ? "the candle, burning" : "the candle. light it"} onClick={() => (fire ? reply(root.current.querySelector(".tr-shr__candle")) : (light(), later(still() ? 300 : 1700, tried)))}>
          <span>
            <Item candle="cream" lit={lit} catching={lit} offset="-4s" />
            {fire && !still() && <Match x={wick.x} y={wick.y} />}
          </span>
        </button>
        {[1, 2, 3, 4].map((n) => (held ? !stands.some((one) => one.at === n) || held.over === n : false) && <i key={`o${n}`} className="tr-shr__spot" data-over={held.over === n || undefined} style={{ left: `${SPOTS[n]}%` }} aria-hidden="true" />)}
        {stands.map((one) => (
          <Stands key={one.id} {...one} live={live} warm={lit && one.at === 1} away={held?.over === one.at} />
        ))}
      </div>
      <div className="tr-shr__tray">
        <div className="tr-shr__tabs" role="group" aria-label="what to change">
          {TABS.map(([key, label]) => (
            <button key={key} type="button" aria-pressed={tab === key} tabIndex={live ? undefined : -1} onClick={() => (setTab(key), haptic("light"))}>
              <span>{label}</span>
            </button>
          ))}
        </div>
        <div key={tab} className="tr-shr__row" data-tab={tab}>
          {tab === "gifts" &&
            GIFTS.map((gift) => (
              <button key={gift} type="button" data-gift={gift} data-away={held?.gift === gift || undefined} tabIndex={live ? undefined : -1} aria-label={`${giftLabel(gift)}${said("offering", gift)}. put it on the shelf`} onPointerDown={grab(gift)} onClick={() => justDragged.current || (put(gift, 50), tried())}>
                <span className="tr-shr__gift">
                  <Item gift={gift} offset="-2s" />
                </span>
                {mark("offering", gift)}
              </button>
            ))}
          {tab === "frames" &&
            FRAMES.map((key) => (
              <button key={key} type="button" data-frame-key={key} aria-pressed={look.frame === key} aria-label={`${labelIn(ALL_FRAMES, key)}${said("frame", key)}`} tabIndex={live ? undefined : -1} onClick={() => (setLook((l) => ({ ...l, frame: key })), haptic("light"))}>
                <FrameThumb frame={key} size={44} />
                {mark("frame", key)}
              </button>
            ))}
          {tab === "places" &&
            PLACES.map((key) => (
              <button key={key} type="button" className="tr-shr__place" aria-pressed={look.background === key} aria-label={`${labelIn(BACKGROUNDS, key)}${said("background", key)}`} tabIndex={live ? undefined : -1} onClick={() => (setLook((l) => ({ ...l, background: key })), haptic("light"))}>
                <BackdropThumb bg={key} size={50} ratio={1} />
                {mark("background", key)}
              </button>
            ))}
        </div>
      </div>
      {held && (
        <span className="tr-shr__held" style={{ transform: `translate3d(${held.x}px, ${held.y}px, 0)`, transition: held.glide ? `transform ${held.glide}ms cubic-bezier(.5, .05, .25, 1)` : "none" }} aria-hidden="true">
          <Item gift={held.gift} offset="-2s" />
        </span>
      )}
      <Finger {...finger} />
    </div>
  );
}

/** A gift on the shelf. It's set down softly, and answers a tap the way it does on a real shrine. */
function Stands({ gift, at, fresh, live, warm, away }) {
  const node = useRef(null);
  useLayoutEffect(() => {
    if (fresh) land(node.current, true);
  }, [fresh]);
  return (
    <button type="button" className="tr-shr__thing" data-away={away || undefined} style={{ left: `${SPOTS[at]}%` }} tabIndex={live ? undefined : -1} aria-label={`${giftLabel(gift)}, on the shelf`} onClick={() => (press(node.current), reply(node.current), haptic("light"))}>
      <span ref={node}>
        <Item gift={gift} offset={`-${at}s`} warmLeft={warm ? 0.8 : 0} />
      </span>
    </button>
  );
}
