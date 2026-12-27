// The seven inks as the pencils they are: they stand in a cloth pocket at the foot of the canvas, and the chosen one
// comes up. And the rubber, the two pens, by their marks.
import { INKS, INK_NAMES } from "../draw/ink.js";
import "./colours.css";

const Pencil = () => (
  <svg viewBox="0 0 40 120" aria-hidden="true">
    <path d="M20 1.5 25.6 15.5H14.4Z" className="cp-lead" />
    <path d="M14.4 15.5h11.2L33 36c-1.6-2.6-4.4-2.6-6 0-2-3.2-5-3.2-7 0-2-3.2-5-3.2-7 0-1.6-2.6-4.4-2.6-6 0Z" fill="#f3d5a8" />
    <path d="M14.4 15.5h3.9L13 36c-1.6-2.6-4.4-2.6-6 0Z" fill="#fbe6c4" />
    <path d="M7 36c1.6-2.6 4.4-2.6 6 0v84H7Z" className="cp-light" />
    <path d="M13 36c2-3.2 5-3.2 7 0 2-3.2 5-3.2 7 0v84H13Z" className="cp-mid" />
    <path d="M27 36c1.6-2.6 4.4-2.6 6 0v84h-6Z" className="cp-dark" />
  </svg>
);

export function Pencils({ colour, onPick, children }) {
  return (
    <div className="cp">
      <div className="cp__row" role="radiogroup" aria-label="colours">
        {INKS.map((ink, i) => (
          <button key={ink} type="button" role="radio" className="cp__pencil" style={{ "--ink": ink }} aria-checked={colour === ink} aria-label={INK_NAMES[i]} onClick={() => onPick(ink)}>
            <span><Pencil /></span>
          </button>
        ))}
        {children}
      </div>
      <div className="cp__pocket" aria-hidden="true" />
    </div>
  );
}

export const Rubber = () => (
  <svg viewBox="0 0 32 24" aria-hidden="true">
    <g transform="rotate(-16 16 12)">
      <path d="M4 7h14v10H4a2.5 2.5 0 0 1-2.5-2.5v-5A2.5 2.5 0 0 1 4 7Z" fill="#fff6e6" stroke="#b98a74" strokeWidth="1.2" />
      <path d="M14 6.5h13.5A2.5 2.5 0 0 1 30 9v6a2.5 2.5 0 0 1-2.5 2.5H14Z" fill="#d9536a" />
      <path d="M14 6.5h13.5A2.5 2.5 0 0 1 30 9v.8H14Z" fill="#ec8f9d" />
    </g>
  </svg>
);
export const PenMark = ({ soft }) => (
  <svg viewBox="0 0 32 24" aria-hidden="true">
    <path d="M4 15.5c4-8 7-8 9-3s5 6 8 0 5-6 7-3" fill="none" stroke="currentColor" strokeWidth={soft ? 6 : 2.2} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
export const Paintbox = () => (
  <svg viewBox="0 0 40 120" aria-hidden="true">
    <path d="M17 34h6v86h-6z" fill="#c98a5a" /><path d="M17 34h2.4v86H17z" fill="#e2ab7c" />
    <path d="M15 24h10v14H15z" fill="#d9dfe6" /><path d="M15 24h3.5v14H15z" fill="#f5f8fb" />
    <path d="M14.5 25C11.5 18 14 12 20 2c6 10 8.5 16 5.5 23Z" fill="#f0649a" />
    <path d="M14.5 25c-1.2-3-1.5-5.6-.8-8.6 3 2.4 8 2.6 12.6.4.5 2.7.3 5.3-.8 8.2Z" fill="#4fa3ea" />
    <path d="M16.3 11.5C17.2 8.5 18.5 5.5 20 2c1.7 3 3 5.6 4 8-2.4 1.8-5 2.3-7.7 1.5Z" fill="#f7c63e" />
  </svg>
);

// ---------- the canvas's small marks ----------
const line = { fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round" };
export const UndoMark = ({ flip }) => (
  <svg viewBox="0 0 24 24" {...line} style={flip ? { transform: "scaleX(-1)" } : undefined} aria-hidden="true">
    <path d="M9 5 4 10l5 5M4 10h10a5 5 0 0 1 0 10h-3" />
  </svg>
);
export const CloseMark = () => (
  <svg viewBox="0 0 24 24" {...line} aria-hidden="true">
    <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
  </svg>
);
export const MoreMark = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <circle cx="5.5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="18.5" cy="12" r="2" />
  </svg>
);
/** A page with a line on it, and a phone with a heart on it: the two places. */
export const PageMark = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 3h14v12.4L13.4 21H5Z" fill="#fffaf0" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M19 15.4h-5.6V21" fill="#f3e2ca" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M8 11.4c1.4-4 3-4.2 3.5-1.7s1.9 2 3.7-1.5" fill="none" stroke="#db2f51" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);
/** The two screens of a phone: a clock on it, or the squares of its apps. */
export const LockMark = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="5.500" y="1.800" width="13" height="20.400" rx="3.600" fill="none" stroke="currentColor" strokeWidth="1.800" />
    <path d="M9.200 7.600h.8M12 7.600h2.800M9.200 11h5.600" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" />
  </svg>
);
export const HomeMark = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="5.500" y="1.800" width="13" height="20.400" rx="3.600" fill="none" stroke="currentColor" strokeWidth="1.800" />
    <path d="M9.700 7.400h.1M14.200 7.400h.1M9.700 11.900h.1M14.200 11.900h.1M9.700 16.400h.1M14.200 16.400h.1" fill="none" stroke="currentColor" strokeWidth="2.900" strokeLinecap="round" />
  </svg>
);
export const PhoneMark = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="6" y="2" width="12" height="20" rx="3.4" fill="#7a87a9" stroke="currentColor" strokeWidth="1.8" />
    <path d="M12 15.2c-2.2-1.5-3.5-2.7-3.5-4.2a1.8 1.8 0 0 1 3.5-.6 1.8 1.8 0 0 1 3.5.6c0 1.5-1.3 2.7-3.5 4.2Z" fill="#ffd9dd" />
  </svg>
);
