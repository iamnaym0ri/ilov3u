// The gifts by the frame: six places, three down each long side, half over the mat and half outside, so
// nothing covers the middle of the portrait. Each is really held: a charm hangs on its cord from a small
// brass pin and swings from it, a flower is taped on, a sticker is stuck, a key is tied. What hangs hangs
// straight down, though the frame leans. A tap answers; on one's own shrine it also sends a heart back.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { haptic } from "../../lib/native.js";
import { RubyHeart } from "./art.jsx";
import { Item, heldBy, offsetOf } from "./items/gifts.jsx";
import { giftLabel } from "./items/ItemCard.jsx";
import { fx, mat, tone } from "./items/materials.js";
import { answerHung, hang, press } from "./items/motion.js";
import { layFrame, thingKey } from "./items/places.js";
import { Place } from "./items/Placing.jsx";
import { aboutThing, forget, setScene, slotOf, useScene } from "./items/scene.js";

/** How far down the frame each pin sits, in per cent. */
const DOWN = [10, 40, 70];
const at = (n) => ({ "--down": `${DOWN[n % 3]}%` });
const sideOf = (n) => (n < 3 ? "left" : "right");

const Pin = () => (
  <svg className="frame-gift__pin" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
    <ellipse cx="11.6" cy="12.8" rx="8" ry="6.4" fill={fx("contact")} />
    <circle cx="10" cy="10" r="6" fill={tone("gold", 5)} />
    <circle cx="9.8" cy="9.6" r="5.7" fill={mat("gold", "s")} />
    <ellipse cx="8" cy="7.4" rx="2" ry="1.4" transform="rotate(-32 8 7.4)" fill="var(--it-shine)" opacity=".9" />
  </svg>
);

function Gift({ gift, place, own, hidden, onTap }) {
  const ref = useRef(null);
  const before = useRef(gift.accepted);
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
      style={{ ...at(place), "--off": offsetOf(key) }}
      onPointerDown={(event) => event.stopPropagation()}
      onPointerUp={(event) => event.stopPropagation()}
      onClick={(event) => {
        event.stopPropagation();
        answerHung(ref.current, how);
        haptic("light");
        if (own && !gift.accepted) onTap?.(gift);
        const { left, top, width, height, bottom } = ref.current.getBoundingClientRect();
        setScene({ card: { thing: { ...gift, kind: "offering", hung: true }, rect: { left, top, width, height, bottom } } });
      }}
      aria-label={`${giftLabel(gift.offering)}${gift.offering === "note" && gift.text ? `: ${gift.text}` : ""}, by the frame${gift.accepted ? (own ? ", you sent a heart back" : ", a heart came back") : own ? ". send a heart back" : ""}`}
    >
      <span className="frame-gift__act" ref={ref}>
        <span className="frame-gift__sway">
          <Item gift={gift.offering} pose="hang" offset={offsetOf(`${key}.`)} />
        </span>
        {how !== "tape" && how !== "stick" && gift.offering !== "note" && <Pin />}
        {gift.accepted && <RubyHeart className={`frame-gift__heart${before.current ? "" : " is-new"}`} />}
      </span>
    </button>
  );
}

/**
 * Inside the frame, always mounted: while somebody is choosing a place, the free ones glow here.
 * `gifts`: frameGifts(view.ledge); `own`: one's own shrine; `onTap(gift)`: a gift not yet thanked, there.
 */
export function FrameGifts({ gifts = [], own = false, onTap }) {
  const root = useRef(null);
  const kept = useRef(new Map());
  const [onScreen, setOnScreen] = useState(false);
  const { placing } = useScene();
  useEffect(() => {
    if (!root.current || typeof IntersectionObserver === "undefined") return setOnScreen(true);
    const watcher = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), { rootMargin: "40px" });
    watcher.observe(root.current);
    return () => watcher.disconnect();
  }, []);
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
