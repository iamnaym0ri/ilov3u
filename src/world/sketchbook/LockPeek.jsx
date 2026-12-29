// The partner's lock screen, close up: the top of their phone with the clock, and the card right under it, as large as the
// desk is wide. That's where a drawing goes, so that's what is shown; the rest of the phone is below the edge of the desk.
import { PAGE, SCREEN_TALL } from "../draw/ink.js";
import { LOCK_CARD, lockFrame, underInCard } from "../draw/lockFrame.js";
import PhoneScreen from "../draw/PhoneScreen.jsx";
import InkCanvas from "./InkCanvas.jsx";
import { EDGE, phoneTall } from "./Phone.jsx";
import { moveInk } from "./strokes.js";
import "./phone.css";
import "./lockPeek.css";

const CARD_AT = 36; // from the phone's top to its card, in hundredths of its width (lockPeek.css has the same)
const GLASS = 100 * (1 - EDGE * 2);
const BIG = PAGE / LOCK_CARD.w;

/** A drawing ({ strokes, under, h }) as it lies in the card on a screen `tall` high. */
export const cardInk = (drawing, tall = SCREEN_TALL) => {
  const { x, y } = lockFrame(tall);
  return moveInk(underInCard(drawing, tall), { k: BIG, dx: -x * BIG, dy: -y * BIG });
};
/** The card's ink, as wide as its box. */
export const CardInk = ({ strokes }) => <InkCanvas strokes={strokes} h={Math.round(LOCK_CARD.h * BIG)} edge />;

/**
 * `refTo`: the place the canvas opens out of and goes back into (Easel.jsx): a whole phone, not seen, lying so that its
 * card is exactly this one. `ink`: what's on the card. `children`: over it.
 */
export default function LockPeek({ refTo, screen = null, tz, tall = SCREEN_TALL, ink = null, children }) {
  const top = CARD_AT - EDGE * 100 - ((tall - LOCK_CARD.below - LOCK_CARD.h) / PAGE) * GLASS;
  return (
    <span className="lkp">
      <span className="lkp__phone">
        <span className="phone__body" aria-hidden="true" />
        <span className="lkp__glass">
          <span className="lkp__screen" style={{ height: `${(tall / PAGE) * GLASS}cqw` }}><PhoneScreen which="lock" screen={screen} tz={tz} /></span>
          {tall > 1900 && <span className="phone__island" aria-hidden="true" />}
        </span>
        <span className="lkp__card" aria-hidden="true">{ink}</span>
        <i ref={refTo} className="lkp__whole" data-melt="" style={{ top: `${top}cqw`, height: `${phoneTall(tall) * 100}cqw` }} aria-hidden="true" />
      </span>
      {children}
    </span>
  );
}
