import PhoneScreen from "../draw/PhoneScreen.jsx";
import { PAGE, SCREEN_TALL } from "../draw/ink.js";
import "./phone.css";

/** How much of a phone's width is its edge, at one side; its picture sits inside (phone.css, and the canvas over it). */
export const EDGE = 0.036;
/** A whole phone's height for one as wide as 1. */
export const phoneTall = (tall = SCREEN_TALL) => ((1 - EDGE * 2) * tall) / PAGE + EDGE * 2;

/**
 * Somebody's iPhone, small and drawn: its frame, what's on its lock or home screen (`screen`: their real wallpaper if they
 * gave it, lib/drawnScreens.js), and whatever lies on the glass (`children`). As wide as its box; everything in it goes by
 * that width. `bare`: nothing on the glass but the picture.
 */
export default function Phone({ ref, which = "lock", screen = null, tz, tall = SCREEN_TALL, bare = false, className = "", style, children }) {
  return (
    <span ref={ref} className={`phone ${className}`} style={{ aspectRatio: `1 / ${phoneTall(tall)}`, ...style }}>
      <span className="phone__body" aria-hidden="true" />
      <span className="phone__glass">
        <PhoneScreen which={which} screen={screen} tz={tz} bare={bare} />
        {children}
        {tall > 1900 && <span className="phone__island" aria-hidden="true" />}
      </span>
    </span>
  );
}
