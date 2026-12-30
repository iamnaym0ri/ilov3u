// Hours one can see (round 10): the clock's hands at the real time of the chosen zone, and the quiet hours as a stretch of night.
import { useEffect, useState } from "react";
import { hourText } from "../../../shared/phoneUnits.js";

/** Hours and minutes in `zone`, now. (A zone this phone doesn't know: its own.) */
function timeIn(zone) {
  const parts = (timeZone) => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone }).formatToParts(new Date());
  let found;
  try {
    found = parts(zone);
  } catch {
    found = parts(undefined);
  }
  const of = (type) => Number(found.find((part) => part.type === type)?.value ?? 0);
  return [of("hour"), of("minute")];
}

/** The hands of the clock on the shelf (drawn/pieces.jsx draws the clock; its middle is at 66 66). */
export function Hands({ zone }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => tick((n) => n + 1), 20_000);
    return () => clearInterval(timer);
  }, []);
  const [h, m] = timeIn(zone);
  return (
    <svg className="set-hands" viewBox="0 0 132 146" focusable="false">
      <g style={{ transform: `rotate(${(h % 12) * 30 + m / 2}deg)` }}>
        <path d="M64.700 72 64.200 52C62.500 50.500 62.700 48 66 44.500 69.300 48 69.500 50.500 67.800 52L67.300 72Z" fill="#5a2331" stroke="#3a1322" strokeWidth=".6" strokeLinejoin="round" />
      </g>
      <g style={{ transform: `rotate(${m * 6}deg)` }}>
        <path d="M65 74 65 40 66 35.500 67 40 67 74Z" fill="#5a2331" stroke="#3a1322" strokeWidth=".6" strokeLinejoin="round" />
      </g>
      <circle cx="66" cy="66" r="3.400" fill="#eab257" stroke="#8a4d1c" strokeWidth=".9" />
      <circle cx="65" cy="65" r="1" fill="#fff6d8" />
    </svg>
  );
}

const W = 320; // a day, from noon to noon
const at = (time) => {
  const [h, m] = time.split(":").map(Number);
  return (((h * 60 + m - 720 + 1440) % 1440) / 1440) * W;
};
const STARS = [[8, 9, 1], [19, 27, 0.8], [31, 13, 1.2], [44, 33, 0.8], [57, 8, 0.9], [68, 25, 1.1], [81, 14, 0.8], [92, 32, 1]];

/** One day from noon to noon, and in it the hours that are quiet. The words beside it say the same. */
export function NightBand({ start, end }) {
  const [a, b] = [at(start), at(end)];
  const spans = a < b ? [[a, b]] : [[a, W], [0, b]];
  const longest = spans.reduce((best, one) => (one[1] - one[0] > best[1] - best[0] ? one : best));
  const wide = longest[1] - longest[0];
  const moon = longest[0] + wide / 2;
  return (
    <svg className="set-night" viewBox="0 0 320 60" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="set-day" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#cfe3f7" />
          <stop offset=".22" stopColor="#ffe0b0" />
          <stop offset=".31" stopColor="#f3a9a4" />
          <stop offset=".42" stopColor="#8f7cc0" />
          <stop offset=".62" stopColor="#8f7cc0" />
          <stop offset=".75" stopColor="#f6b9ae" />
          <stop offset=".83" stopColor="#ffe6b8" />
          <stop offset="1" stopColor="#cfe3f7" />
        </linearGradient>
        <linearGradient id="set-dusk" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#2f2f66" />
          <stop offset="1" stopColor="#5a4d96" />
        </linearGradient>
        <clipPath id="set-sky">
          <rect x="1" y="1" width="318" height="38" rx="11" />
        </clipPath>
      </defs>
      <g clipPath="url(#set-sky)">
        <rect width="320" height="40" fill="url(#set-day)" />
        <circle cx="25" cy="17" r="8" fill="#fff3c4" />
        <circle cx="25" cy="17" r="6" fill="#ffd66e" />
        <path d="M276 27c0-4 6-5 8-2 1-6 10-6 11 0 4-2 8 0 8 4Z" fill="#fff" opacity=".85" />
        {spans.map(([from, to]) => (
          <g key={from}>
            <rect x={from} y="0" width={Math.max(2, to - from)} height="40" fill="url(#set-dusk)" />
            {STARS.map(([x, y, r]) => (to - from > 40 ? <circle key={x} cx={from + ((to - from) * x) / 100} cy={y} r={r} fill="#ffeec2" /> : null))}
          </g>
        ))}
        {wide > 26 && (
          <g transform={`translate(${moon} 20)`}>
            <path d="M-2.500-11.500A11.500 11.500 0 1 0 10.800 5.500 9.600 9.600 0 0 1-2.500-11.500Z" fill="#ffe7a6" stroke="#d9a24a" strokeWidth=".8" />
            <path d="M-8.500 3A9 9 0 0 1-5-6.500" fill="none" stroke="#fff" strokeOpacity=".85" strokeWidth="1.300" strokeLinecap="round" />
          </g>
        )}
        <path d="M0 2.500H320" stroke="#2b1634" strokeOpacity=".28" strokeWidth="4" />
      </g>
      <rect x="1" y="1" width="318" height="38" rx="11" className="set-night__rim" />
      {[a, b].map((x, i) => (
        <path key={i} d={`M${Math.min(317, Math.max(3, x))} 0V40`} className="set-night__edge" />
      ))}
      {[18, 0, 6].map((h, i) => (
        <text key={h} x={(i + 1) * 80} y="55" textAnchor="middle" className="set-night__hour">
          {h ? hourText(h) : "midnight"}
        </text>
      ))}
    </svg>
  );
}
