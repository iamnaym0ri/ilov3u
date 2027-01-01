// The gifts by the frame: six places, three down each long side, half over the mat and half outside, so
// nothing covers the middle of the portrait. Each is really held: a charm hangs on its cord from a small
// brass pin and swings from it, a flower is taped on, a sticker is stuck, a key is tied. What hangs hangs
// straight down, though the frame leans. A tap answers; on one's own shrine it also sends a heart back.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { haptic } from "../../lib/native.js";
import { RubyHeart } from "./art.jsx";
import { Item, heldBy, offsetOf } from "./items/gifts.jsx";
import { giftLabel } from "./items/ItemCard.jsx";
import { ink } from "./items/materials.js";
import { answerHung, hang, heartOn, press } from "./items/motion.js";
import { layFrame, thingKey } from "./items/places.js";
import { Place } from "./items/Placing.jsx";
import { aboutThing, forget, setScene, slotOf, useScene } from "./items/scene.js";
import { live } from "./items/stories.js";
import { hasRead } from "./notes/openNote.js";
import { performing } from "./taps/perform.js";
import { pressed } from "./taps/press.js";

/** How far down the frame each pin sits, in per cent. */
const DOWN = [10, 40, 70];
const at = (n) => ({ "--down": `${DOWN[n % 3]}%` });
const sideOf = (n) => (n < 3 ? "left" : "right");

const Pin = () => (
  <svg className="frame-gift__pin" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
    <circle cx="10" cy="10" r="6.6" fill={ink("gold", 3)} />
    <circle cx="9.2" cy="9.2" r="5.4" fill={ink("gold", 2)} />
    <circle cx="10" cy="10" r="6.6" fill="none" stroke={ink("gold", 4)} strokeWidth="2.4" />
    <circle cx="8" cy="8" r="1.5" fill="var(--it-shine)" />
  </svg>
);

function Gift({ gift, place, own, hidden, onTap }) {
  const ref = useRef(null);
  const before = useRef(gift.accepted);
  useEffect(() => {
    if (gift.accepted && !before.current) heartOn(ref.current?.querySelector(".frame-gift__heart"));
    before.current = gift.accepted;
  }, [gift.accepted]);
  const how = heldBy(gift.offering);
  const key = thingKey(gift);
  const arrive = aboutThing(gift)?.arrive;
  useLayoutEffect(() => {
    if (!arrive) return;
    forget(gift, "arrive");
    setScene((s) => (s.placing?.leaving ? { placing: null } : {}));
    haptic("light");
    if (how === "stick" || how === "tape") press(ref.current);
    else hang(ref.current, place < 3 ? 1 : -1);
  });
  return (
    <button
      type="button"
      className="frame-gift"
      data-side={sideOf(place)}
      data-how={how}
      data-hidden={hidden || undefined}
      data-thing={key}
      data-n={place * 4}
      style={{ ...at(place), "--off": offsetOf(key) }}
      onPointerDown={(event) => event.stopPropagation()}
      onPointerUp={(event) => event.stopPropagation()}
      onClick={(event) => {
        event.stopPropagation();
        if (own && !gift.accepted) onTap?.(gift);
        const node = event.currentTarget;
        if (gift.text) return setScene({ lift: { own, node, thing: { ...gift, kind: "offering", hung: true } } });
        // it swings, and does its own little show (taps/)
        if (!performing(ref.current)) answerHung(ref.current, how);
        pressed({ node: ref.current, home: node, thing: { ...gift, kind: "offering", hung: true }, own });
      }}
      aria-label={`${giftLabel(gift.offering)}${gift.text ? ", with a note" : ""}, by the frame${gift.accepted ? (own ? ", you sent a heart back" : ", a heart came back") : own ? ". send a heart back" : ""}`}
    >
      <span className="frame-gift__act" ref={ref}>
        <span className="frame-gift__sway">
          <Item gift={gift.offering} pose="hang" offset={offsetOf(`${key}.`)} note={gift.text ? (gift.mine || hasRead(key, gift.text) ? "read" : "new") : null} />
        </span>
        {how !== "tape" && how !== "stick" && gift.offering !== "note" && <Pin />}
        {gift.accepted && <RubyHeart className="frame-gift__heart" />}
      </span>
    </button>
  );
}

/**
 * Inside the frame, always mounted: while somebody is choosing a place, the free ones glow here.
 * `gifts`: frameGifts(view.ledge); `own`: one's own shrine; `onTap(gift)`: a gift not yet thanked, there.
 */
export function FrameGifts({ gifts = [], own = false, front = true, onTap }) {
  const root = useRef(null);
  const kept = useRef(new Map());
  const [onScreen, setOnScreen] = useState(false);
  const { placing } = useScene();
  useEffect(() => {
    if (!root.current || typeof IntersectionObserver === "undefined") return setOnScreen(true);
    const watcher = new IntersectionObserver((seen) => setOnScreen(seen.at(-1).isIntersecting), { rootMargin: "240px -2px" });
    watcher.observe(root.current);
    return () => watcher.disconnect();
  }, []);
  // What hangs here has a quieter life than the ledge: a draught, a small story, long rests.
  const awake = onScreen && front && gifts.length > 0 && !placing;
  useEffect(() => {
    if (!awake || !root.current) return undefined;
    return live(() => [...root.current.querySelectorAll(".frame-gift")].map((gift) => ({ node: gift.querySelector(".frame-gift__act"), n: Number(gift.dataset.n) })), { first: 4200, every: [6500, 11000] });
  }, [awake]);
  const around = layFrame(gifts, slotOf, kept.current);
  const moving = placing?.moving ? thingKey(placing.moving) : null;
  const choosing = !own && placing && !placing.leaving && placing.kind !== "candle";
  const free = choosing ? [0, 1, 2, 3, 4, 5].filter((n) => !around.taken.has(n) || thingKey(around.taken.get(n)) === moving) : [];
  return (
    <span className="frame-gifts" ref={root} data-still={!onScreen || undefined}>
      {gifts.map((gift) => {
        const key = thingKey(gift);
        return <Gift key={`${key}:${aboutThing(gift)?.moves ?? 0}`} gift={gift} place={around.at.get(key) ?? 0} own={own} hidden={key === moving} onTap={onTap} />;
      })}
      {free.map((n) => (
        <Place key={`free-${n}`} where="frame" n={n} chosen={placing.spot.where === "frame" && placing.spot.n === n} style={at(n)} />
      ))}
    </span>
  );
}
