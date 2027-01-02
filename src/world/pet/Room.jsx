// The room a pet stands in on its sheets: papered with little hearts, a window with the sky as it is right now, a picture on the wall,
// a plant, and a rug in its collar's colour. Only still pictures; whoever lives in it moves in front.
import { collarOf } from "../../lib/petWear.js";
import Window, { skyNow } from "./home/Window.jsx";

export { skyNow };

const INK = "#46152a";
const Picture = () => (
  <svg className="pt-pict" viewBox="0 0 46 42" width="46" height="42">
    <path d="M23 2.500 11 11.500M23 2.500l12 9" fill="none" stroke="#e0475b" strokeWidth="1.600" strokeLinecap="round" />
    <circle cx="23" cy="2.800" r="2" fill="#f7ca75" stroke={INK} strokeWidth="1.300" />
    <rect x="3" y="10" width="40" height="30" rx="5" fill="var(--pt-wood)" stroke={INK} strokeWidth="2" />
    <path d="M7 12.200h31" stroke="#fff" strokeWidth="1.100" strokeLinecap="round" opacity=".45" />
    <rect x="7.500" y="14.500" width="31" height="21" rx="2.500" fill="var(--pt-paper)" stroke={INK} strokeWidth="1.300" />
    <path d="M17.500 31s-5.600-3.300-5.600-7a3 3 0 0 1 5.600-1.500A3 3 0 0 1 23 24c0 3.700-5.500 7-5.500 7Z" fill="#e0475b" />
    <path d="M28.500 31s-5.600-3.300-5.600-7a3 3 0 0 1 5.600-1.500A3 3 0 0 1 34 24c0 3.700-5.500 7-5.500 7Z" fill="#b9a1ea" />
    <path d="M14 23.600c.1-.9.700-1.500 1.500-1.600M25 23.600c.1-.9.700-1.500 1.500-1.600" fill="none" stroke="#fff" strokeWidth="1.100" strokeLinecap="round" opacity=".8" />
  </svg>
);
const Plant = () => (
  <svg className="pt-plant" viewBox="0 0 44 70" width="44" height="70">
    <path d="M22 50C20 34 12 26 5 25c0 11 6 20 17 25ZM22 48c0-17 6-29 14-33 4 13-2 27-14 33ZM21 46C17 31 18 14 23 5c6 10 6 28-2 41Z" fill="var(--pt-leaf)" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
    <path d="M21.500 44c-.5-12 0-22 1.300-30M24 44c2-9 5-16 9-22M20 46c-3-7-7-12-11-16" fill="none" stroke="var(--pt-leaf-deep)" strokeWidth="1.600" strokeLinecap="round" />
    <path d="M10 48h24l-3 18a3 3 0 0 1-3 2.500H16a3 3 0 0 1-3-2.500Z" fill="#e58a72" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
    <path d="M10.500 48h23l-1 6h-21Z" fill="#f3a78f" />
    <path d="M22 63.500s-3.600-2-3.600-4.300a1.900 1.900 0 0 1 3.600-1 1.900 1.900 0 0 1 3.600 1c0 2.300-3.600 4.300-3.600 4.300Z" fill="#fff1ec" />
  </svg>
);

/** `collar`: what the pet wears (petWear.js): the rug goes with it. */
export default function Room({ collar, className = "", children, ...more }) {
  const { band, light, deep } = collarOf(collar);
  return (
    <div className={`pt-room pt-room--full ${className}`.trim()} style={{ "--pt-rug-a": band, "--pt-rug-b": light, "--pt-rug-c": deep }} {...more}>
      <span className="pt-room__back" aria-hidden="true">
        <Window sky={skyNow()} />
        <Picture />
        <i className="pt-room__board" />
        <Plant />
        <svg className="pt-mat" viewBox="0 0 250 34" width="250" height="34">
          <path d="M9 17H1M12 22.500l-7 2.500M12 11.500 5 9M241 17h8M238 22.500l7 2.500M238 11.500l7-2.500" stroke="var(--pt-rug-b)" strokeWidth="2.400" strokeLinecap="round" />
          <ellipse cx="125" cy="17" rx="118" ry="15.500" fill="var(--pt-rug-c)" />
          <ellipse cx="125" cy="16" rx="118" ry="14.500" fill="var(--pt-rug-a)" />
          <ellipse cx="125" cy="16" rx="103" ry="11.600" fill="none" stroke="var(--pt-rug-b)" strokeWidth="2.200" strokeDasharray="7 5" />
          <ellipse cx="125" cy="16" rx="84" ry="8.600" fill="var(--pt-rug-b)" opacity=".5" />
        </svg>
      </span>
      {children}
    </div>
  );
}
