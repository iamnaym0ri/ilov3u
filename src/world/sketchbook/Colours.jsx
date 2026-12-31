// The canvas's small marks. (Its tools are in tools.jsx, the pencil case in Dock.jsx.)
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
/** A page with a line on it, and a phone with a heart on it: the two places. */
export const PageMark = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 3h14v12.4L13.4 21H5Z" fill="#fffaf0" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M19 15.4h-5.6V21" fill="#f3e2ca" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M8 11.4c1.4-4 3-4.2 3.5-1.7s1.9 2 3.7-1.5" fill="none" stroke="#db2f51" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);
/** The card: a small one lying down, with a heart on it. */
export const CardMark = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="2.6" y="5.6" width="18.8" height="12.8" rx="4" fill="#ffd9dc" stroke="#46152a" strokeWidth="1.9" />
    <path d="M12 15.3c-2.3-1.4-3.7-2.7-3.7-4.2a1.9 1.9 0 0 1 3.7-.7 1.9 1.9 0 0 1 3.7.7c0 1.5-1.4 2.8-3.7 4.2Z" fill="#e8425f" />
  </svg>
);
export const LockMark = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="5.5" y="1.8" width="13" height="20.4" rx="3.6" fill="none" stroke="currentColor" strokeWidth="1.8" />
    <path d="M9.2 7.6h.8M12 7.6h2.8M9.2 11h5.6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);
export const PhoneMark = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="6" y="2" width="12" height="20" rx="3.4" fill="#7a87a9" stroke="currentColor" strokeWidth="1.8" />
    <path d="M12 15.2c-2.2-1.5-3.5-2.7-3.5-4.2a1.8 1.8 0 0 1 3.5-.6 1.8 1.8 0 0 1 3.5.6c0 1.5-1.3 2.7-3.5 4.2Z" fill="#ffd9dd" />
  </svg>
);
