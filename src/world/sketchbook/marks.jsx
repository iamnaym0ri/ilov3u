// Small things more than one of the sketchbook's pages uses.
import { dayOf } from "./pieces.js";

// Saying a date is slow, and in the album the same day stands under many drawings: it's worked out once for each day.
const days = new Map();
let today = "";
export function dayWords(at) {
  const now = new Date().toDateString();
  if (now !== today) days.clear();
  today = now;
  const date = new Date(at);
  const key = (date.getFullYear() * 12 + date.getMonth()) * 31 + date.getDate();
  if (!days.has(key)) days.set(key, dayOf(at));
  return days.get(key);
}

/** Who and when, under a drawing: a long name gives way, never the day. */
export const By = ({ who, at }) => (
  <span className="by">
    <span>{who}</span>, {dayWords(at)}
  </span>
);
export const PencilMark = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="pencil-mark">
    <path d="M5 19l1.2-4.4L15.6 5.2a1.9 1.9 0 0 1 2.7 0l.5.5a1.9 1.9 0 0 1 0 2.7L9.4 17.8z" />
    <path d="M13.8 7l3.2 3.2" />
  </svg>
);
export const HeartArt = ({ empty = false }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 20.6C7.6 17.4 3 13.9 3 9.2 3 6.3 5.2 4.2 7.9 4.2c1.7 0 3.2.9 4.1 2.3.9-1.4 2.4-2.3 4.1-2.3C18.8 4.2 21 6.3 21 9.2c0 4.7-4.6 8.2-9 11.4Z" fill={empty ? "none" : "#db2f51"} stroke={empty ? "currentColor" : "none"} strokeWidth="2" strokeLinejoin="round" />
    {!empty && <path d="M6 8.6c.2-1.2 1-2 2.1-2.1" fill="none" stroke="#ffd9dd" strokeWidth="1.8" strokeLinecap="round" />}
  </svg>
);
