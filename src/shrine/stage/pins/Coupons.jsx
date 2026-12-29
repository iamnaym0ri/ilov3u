// "love coupons" (round 3): a little book, its spine on the left, a coupon to a line. The person in the frame holds
// one until it has torn along its dots; from then on it's stamped with the day, on both phones. Who made the book
// sees what's used and can't tear any.
import { useEffect, useRef, useState } from "react";
import { haptic } from "../../../lib/native.js";
import { play, still, turns } from "../items/motion.js";
import { coupon, stamped } from "../taps/board.js";
import { useStir } from "./stir.js";
import { dayOf, dayWords } from "./words.js";

export const HOLD_MS = 600;

function Coupon({ text, at, canUse, onUse }) {
  const node = useRef(null);
  const hold = useRef(null);
  const [torn, setTorn] = useState(null); // torn here, just now (ms), before the space knows
  const used = at ?? torn;
  const day = used ? dayOf(used) : null;
  const letGo = () => {
    clearTimeout(hold.current?.timer);
    hold.current = null;
    node.current?.removeAttribute("data-held");
  };
  useEffect(() => letGo, []);
  useEffect(() => {
    if (at) setTorn(null); // (the space knows now: if it's undone, it's whole again)
  }, [at]);
  const tear = () => {
    letGo();
    haptic("success");
    setTorn(Date.now());
    onUse();
    if (still()) return;
    requestAnimationFrame(() => {
      const leaf = node.current?.querySelector(".pin-coupon__leaf");
      play(leaf, [{ transform: "rotate(1.6deg)" }, { transform: "translate(15px, -7px) rotate(7deg)", offset: 0.3, easing: "cubic-bezier(.45, 0, .4, 1)" }, { transform: "translate(5px, 2px) rotate(-.6deg)", offset: 0.66 }, { transform: "translate(6px, 1px) rotate(1.4deg)" }], { duration: 720 });
      play(node.current?.querySelector(".pin-coupon__stamp"), [{ opacity: 0, transform: "scale(1.9) rotate(-14deg)" }, { opacity: 0, transform: "scale(1.9) rotate(-14deg)", offset: 0.55, easing: "cubic-bezier(.5, 0, 1, .7)" }, { opacity: 1, transform: "scale(.94) rotate(-6deg)", offset: 0.8 }, { opacity: 1, transform: "rotate(-6deg)" }], { duration: 900, easing: "linear" });
      setTimeout(() => haptic("medium"), 720);
    });
  };
  // Only pressed, not held: scissors come and go; a used one is stamped once more, as proof.
  const tap = (event) => {
    if (torn && Date.now() - torn < 1400) return;
    (used ? stamped : coupon)(event.currentTarget);
  };
  const press = (event) => {
    if (used || hold.current || (event.pointerType === "mouse" && event.button !== 0)) return;
    haptic("light");
    node.current.dataset.held = "";
    hold.current = { x: event.clientX, y: event.clientY, timer: setTimeout(tear, HOLD_MS) };
  };
  const inside = (
    <>
      <span className="pin-coupon__leaf">
        <i className="pin-coupon__fill" aria-hidden="true" />
        <span className="pin-coupon__text">{text}</span>
      </span>
      <span className="pin-coupon__stamp" aria-hidden="true">
        used
        <small>{day && dayWords(day, { short: true })}</small>
      </span>
    </>
  );
  const said = used ? `${text}, used on ${dayWords(day)}` : text;
  return (
    <li ref={node} onClick={tap} className="pin-coupon" data-used={used ? "" : undefined} data-short={[...text].length < 18 || undefined}>
      {canUse && !used ? (
        <button
          type="button"
          aria-label={`${said}. Hold to use it`}
          onPointerDown={press}
          onPointerMove={(event) => hold.current && Math.hypot(event.clientX - hold.current.x, event.clientY - hold.current.y) > 10 && letGo()}
          onPointerUp={letGo}
          onPointerCancel={letGo}
          onPointerLeave={letGo}
          onContextMenu={(event) => event.preventDefault()}
          // (A keyboard has nothing to hold on to: return, and it's used.)
          onKeyDown={(event) => event.key === "Enter" && !event.repeat && tear()}
        >
          {inside}
        </button>
      ) : (
        <span role="text" aria-label={said}>
          {inside}
        </span>
      )}
    </li>
  );
}

export function Coupons({ pin, own, actions, spot }) {
  const root = useRef(null);
  const used = pin.used ?? {};
  const left = pin.items.filter((_, i) => used[i] === undefined).length;
  // A breath of air goes down the book.
  useStir(root, () => root.current.querySelectorAll(".pin-coupon:not([data-used]) .pin-coupon__leaf").forEach((leaf, i) => play(leaf, turns([0, 1.3, -0.5, 0.3, 0]), { duration: 1300, delay: i * 130 })));
  return (
    <section ref={root} className="shrine-pin shrine-pin--coupons" {...spot} data-lively="own" aria-label="love coupons">
      <h3>love coupons</h3>
      <div className="pin-book">
        <span className="pin-book__spine" aria-hidden="true">
          <i />
          {pin.items.length > 1 && <i />}
        </span>
        <ol>
          {pin.items.map((text, i) => (
            <Coupon key={`${i} ${text}`} text={text} at={used[i]} canUse={own} onUse={() => actions.useCoupon(pin.id, i)} />
          ))}
        </ol>
      </div>
      <p className="pin-book__foot">{left === 0 ? "all used up" : own ? "hold one to use it" : left === pin.items.length ? "none used yet" : `${left} left`}</p>
    </section>
  );
}
