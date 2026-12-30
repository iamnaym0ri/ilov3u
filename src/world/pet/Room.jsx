// The room a pet stands in on its sheets: papered with little hearts, a window with the sky as it is right now, a picture on the wall,
// a plant, and a rug in its collar's colour. Only still pictures; whoever lives in it moves in front.
import { collarOf } from "../../lib/petWear.js";

/** "day", "dusk" or "night" by this phone's clock. */
export const skyNow = (hour = new Date().getHours()) => (hour >= 7 && hour < 17 ? "day" : (hour >= 17 && hour < 20) || hour === 6 ? "dusk" : "night");

const INK = "#46152a";
const Window = ({ sky }) => (
  <svg className="pt-win" viewBox="0 0 74 82" width="74" height="82">
    <rect x="7" y="6" width="60" height="62" rx="9" className={`pt-sky pt-sky--${sky}`} />
    {sky === "day" && (
      <>
        <circle cx="53" cy="21" r="7.500" fill="#ffd66e" />
        <path d="M12 47c1-6 9-8 12-3 5-4 12-1 12 5 5-1 8 3 7 7H12Z" fill="#fff" />
        <path d="M44 34c1-3.500 6-4 7.500-1 3.500-1 6 1 6 3.500H44Z" fill="#fff" opacity=".85" />
      </>
    )}
    {sky === "dusk" && (
      <>
        <circle cx="37" cy="52" r="11" fill="#ffcf7a" />
        <path d="M7 50c14-5 24 3 36-1s18-2 24 0v14a5 5 0 0 1-5 5H16a9 9 0 0 1-9-9Z" fill="#c9739b" />
        <path d="M12 25h16M38 18h18M30 32h20" stroke="#fff3df" strokeWidth="2.600" strokeLinecap="round" opacity=".7" />
      </>
    )}
    {sky === "night" && (
      <>
        <path d="M52 14a10 10 0 1 0 7 15 8.500 8.500 0 0 1-7-15Z" fill="#ffe9a8" />
        <path d="M20 17l1.200 3 3 1.200-3 1.200-1.200 3-1.200-3-3-1.200 3-1.200ZM28 42l.9 2.200 2.200.9-2.200.9-.9 2.200-.9-2.200-2.200-.9 2.200-.9ZM57 50l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8Z" fill="#fff6da" />
        <circle cx="16" cy="36" r="1.200" fill="#fff6da" />
        <circle cx="40" cy="22" r="1.200" fill="#fff6da" />
      </>
    )}
    <path d="M37 6v62M7 37h60" stroke="var(--pt-wood)" strokeWidth="4" />
    <rect x="7" y="6" width="60" height="62" rx="9" fill="none" stroke="var(--pt-wood)" strokeWidth="5" />
    <rect x="2" y="67" width="70" height="8" rx="4" fill="var(--pt-wood)" />
    <path d="M6 4c-1 20 0 35-3 52 8-2 15-13 17-27S24 9 25 4ZM68 4c1 20 0 35 3 52-8-2-15-13-17-27S50 9 49 4Z" fill="var(--pt-cloth)" opacity=".94" />
    <rect x="0" y="1" width="74" height="6" rx="3" fill="var(--pt-wood-deep)" />
  </svg>
);
const Picture = () => (
  <svg className="pt-pict" viewBox="0 0 46 40" width="46" height="40">
    <path d="M23 1 12 9M23 1l11 8" stroke="var(--pt-wood-deep)" strokeWidth="1.600" />
    <rect x="3" y="8" width="40" height="30" rx="5" fill="var(--pt-wood)" />
    <rect x="7" y="12" width="32" height="22" rx="2.500" fill="var(--pt-paper)" />
    <path d="M17 29s-6-3.600-6-7.600a3.200 3.200 0 0 1 6-1.600 3.200 3.200 0 0 1 6 1.600c0 4-6 7.600-6 7.600Z" fill="#e0475b" />
    <path d="M29 29s-6-3.600-6-7.600a3.200 3.200 0 0 1 6-1.600 3.200 3.200 0 0 1 6 1.600c0 4-6 7.600-6 7.600Z" fill="#b9a1ea" />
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
