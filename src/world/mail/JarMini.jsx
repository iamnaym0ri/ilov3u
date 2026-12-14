import { useId } from "react";

// The note jar for its island in the notes & letters section (and, tiny, on "another one"): the same
// glass, gingham lid, <3 label and folded notes as the big jar (today/NoteJar.jsx), with the red heart when there
// are new notes from the partner. The island bounces it and pops its lid on every pull (MailHome.jsx).
export default function JarMini({ fresh = 0 }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg className="jar-mini" viewBox="0 0 120 128" aria-hidden="true" data-fresh={fresh > 0 || undefined}>
      <defs>
        <linearGradient id={`${id}-glass`} x1="0" x2="1" y2="1">
          <stop stopColor="#fffbfc" stopOpacity=".95" />
          <stop offset=".5" stopColor="#f8d9e3" stopOpacity=".45" />
          <stop offset="1" stopColor="#f3c6d4" stopOpacity=".8" />
        </linearGradient>
        {/* the lid's gingham: rosy checks on cream, as a cloth tied over the jar */}
        <pattern id={`${id}-lid`} width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="6" fill="#fffaf1" />
          <rect width="3" height="6" fill="#e0607a" opacity=".38" />
          <rect width="6" height="3" fill="#e0607a" opacity=".38" />
        </pattern>
        <clipPath id={`${id}-in`}>
          <path d="M37 36h46v7c0 8 10 9 10 21v40q0 10-10 10H37q-10 0-10-10V64c0-12 10-13 10-21Z" />
        </clipPath>
      </defs>
      <ellipse cx="60" cy="120" rx="40" ry="4.5" fill="#be2e4d" opacity=".14" />
      <g className="jar-mini__vessel">
        <path d="M37 36h46v7c0 8 10 9 10 21v40q0 10-10 10H37q-10 0-10-10V64c0-12 10-13 10-21Z" fill={`url(#${id}-glass)`} stroke="#e3a9b9" strokeWidth="1.6" />
        <g clipPath={`url(#${id}-in)`}>
          {[
            [36, 96, -18, "#f5c2d4"],
            [72, 100, 14, "#fcf2c6"],
            [54, 108, -6, "#fdf3e1"],
            [44, 82, 15, "#f6e4d3"],
            [72, 80, -16, "#f9dde5"],
            [56, 92, 8, "#fffcf8"],
          ].map(([x, y, angle, color], i) => (
            <g key={i} transform={`translate(${x} ${y}) rotate(${angle})`}>
              <rect x="-9" y="-6" width="20" height="12" rx="1.5" fill={color} stroke="#dcc3a2" strokeWidth=".8" />
              <path d="m-8-5 10 6 9-6" fill="none" stroke="#e3c9b0" strokeWidth=".7" />
            </g>
          ))}
        </g>
        <path d="M35 58q-5 4-5 11v24" fill="none" stroke="#fffbfc" strokeWidth="3" strokeLinecap="round" opacity=".85" />
        <g className="jar-mini__label" transform="translate(60 72) rotate(-3)">
          <rect x="-15" y="-9" width="30" height="18" rx="4" fill="#fffaf1" stroke="#dcc3a2" strokeWidth="1" />
          <text y="4.2" textAnchor="middle" className="jar-mini__label-mark" fill="#be2e4d">{"<3"}</text>
        </g>
      </g>
      <g className="jar-mini__lid">
        <g className="jar-mini__lid-pop">
          <ellipse cx="60" cy="33" rx="29" ry="6" fill="#ecd6c4" stroke="#dcc3a2" strokeWidth="1.3" />
          <path d="M27 31q33-12 66 0l1 9q-4 3-6.5 0-3.3 3-6.6 0-3.3 3-6.6 0-3.3 3-6.6 0-3.3 3-6.6 0-3.3 3-6.6 0-3.3 3-6.6 0-3.3 3-6.6 0-3.3 3-6.6 0-3 3-6.4 0Z" fill={`url(#${id}-lid)`} stroke="#e3a9b9" strokeWidth="1.1" strokeLinejoin="round" />
          <path d="M30 40.5q30 5 60 0" fill="none" stroke="#be2e4d" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      </g>
      {fresh > 0 && (
        <g className="jar-mini__heart" transform="translate(92 26)">
          <path d="M0 10C-15-1-16-13-8-17-3-19 0-15 0-12 0-15 3-19 8-17 16-13 15-1 0 10Z" fill="#be2e4d" stroke="#8f1c36" strokeWidth="1.6" strokeLinejoin="round" />
          <text y="0" textAnchor="middle" className="jar-mini__count">{fresh > 9 ? "9+" : fresh}</text>
        </g>
      )}
    </svg>
  );
}
