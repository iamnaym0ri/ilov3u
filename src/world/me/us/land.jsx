// What stands on the hills of their map and along their thread (round 2): trees, homes, a signpost, small
// things on the ground and in the air, each for its season and its hour. Flat, the same wine line as the
// little ones, two or three tones. Every piece stands on 0 0.
const INK = "#46152a";
const line = { stroke: INK, strokeWidth: 1.4, strokeLinecap: "round", strokeLinejoin: "round" };
const thin = { ...line, strokeWidth: 1.1 };

const CROWN = { spring: ["#f9c3cf", "#f29fb2"], summer: ["#7cbf78", "#5c9f68"], autumn: ["#eda04c", "#d2752f"], winter: ["#dfe9f2", "#c2d3e2"] };
export function Tree({ season, s = 1, x = 0, y = 0, i = 0 }) {
  const [a, b] = CROWN[season];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-2 0c.8-6 .6-10 0-15h4c-.6 5-.8 9 0 15Z" fill="#8a5d44" {...thin} />
      <g className="land__sway" style={{ "--i": i }}>
        {season === "winter" ? (
          <>
            <path d="M0-13c0-6-1-9-1-14M0-17c3-3 6-4 7-8M-.5-20c-3-2-5-4-6-8" fill="none" stroke="#8a5d44" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M-8-28c1.5-2.5 4-2 4.5 0M4-26c1-2.5 4.5-2.5 5 0M-3-28c.8-3 4-3 4.5 0" fill={a} stroke={b} strokeWidth="1.2" />
          </>
        ) : (
          <>
            <path d="M0-39c6 0 9 4 9 8 4 1 5 6 2 9 0 5-5 7-11 7s-11-2-11-7c-3-3-2-8 2-9 0-4 3-8 9-8Z" fill={a} {...line} />
            <path d="M-8-19c3 3 11 3.5 16 0" fill="none" stroke={b} strokeWidth="2.2" strokeLinecap="round" />
            <path d="M-4-32h.01M3.5-28h.01M-5-25h.01" stroke={b} strokeWidth="3" strokeLinecap="round" />
          </>
        )}
      </g>
    </g>
  );
}
export function Pine({ season, s = 1, x = 0, y = 0, i = 0 }) {
  const snow = season === "winter";
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-1.8 0v-6h3.6v6Z" fill="#8a5d44" {...thin} />
      <g className="land__sway" style={{ "--i": i }}>
        <path d="M0-36 7-25H4l6 9H6l6 10h-24l6-10h-4l6-9h-3Z" fill={snow ? "#6f9c94" : "#4f8a68"} {...line} />
        {snow && <path d="M0-36 4.5-29c-2 1.5-3-.5-4.5.5s-3 .5-4.5-.5ZM-6.5-21.5c2 1.5 4 0 6 1s4 0 6.5-1l2 3c-3 1-5 0-8 1s-5-.5-8-1Z" fill="#f7fbfd" />}
      </g>
    </g>
  );
}
/** A home. `lit`: how dark it is (0 day, 1 night): the windows glow. */
export function Home({ x = 0, y = 0, s = 1, wall = "#fff3dc", roof = "#d6304f", door = "#8f1c36", lit = 0, season, flip = false }) {
  const snow = season === "winter";
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <path d="M10-29v-9h6v14Z" fill="#b98a72" {...line} />
      <g className="land__smoke" fill="#fff" opacity=".8">
        <circle cx="13" cy="-42" r="2.6" /><circle cx="14" cy="-46" r="3.2" /><circle cx="13" cy="-51" r="2.4" />
      </g>
      <path d="M-15 0v-20h30V0Z" fill={wall} {...line} />
      <path d="M-20-19 0-37l20 18c-1 2-3 2-5 1L0-31l-15 13c-2 1-4 1-5-1Z" fill={roof} {...line} />
      {snow && <path d="M-19-20 0-37l19 17c-2 2-4-1-6 .5s-4-2-6-1-4-3-7-4.5c-3 1.5-4 4-7 4.5s-3 2-6 1-4 .5-6 .5Z" fill="#f7fbfd" />}
      <path d="M-4 0v-8a4 4 0 0 1 8 0v8Z" fill={door} {...thin} />
      {[-10.5, 10.500].map((wx) => (
        <g key={wx}>
          <rect x={wx - 3} y="-15.5" width="6" height="6.5" rx="1" fill="#9cc7de" />
          <circle className="land__window" cx={wx} cy="-12" r="8" fill="#ffd36b" opacity={lit * 0.28} />
          <rect className="land__window" x={wx - 3} y="-15.5" width="6" height="6.5" rx="1" fill="#ffd36b" opacity={lit} />
          <path d={`M${wx - 3}-12.3h6M${wx}-15.5v6.5`} {...thin} strokeWidth=".9" />
          <rect x={wx - 3} y="-15.5" width="6" height="6.5" rx="1" fill="none" {...thin} />
        </g>
      ))}
      <path d="M0-26.5c-1.5-1.6-4 .3-2.3 2.3L0-22l2.3-2.2c1.7-2-.8-3.9-2.3-2.3Z" fill={roof} />
    </g>
  );
}
/** The place they'll meet: a signpost with its name, and a small flag of the thread's red on top. `tall`: how much higher it stands, so the two in front of it don't hide it. */
export function Sign({ x, y, words, near = false, tall = 0 }) {
  const text = words.length > 15 ? `${words.slice(0, 14).trimEnd()}…` : words;
  const w = Math.max(34, text.length * 5.3 + 16);
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="0" cy="0" rx="13" ry="2.6" fill={INK} opacity=".16" />
      <path d={`M-1.7 0V${-32 - tall}h3.4V0Z`} fill="#b07d4f" {...thin} />
      <g transform={`translate(0 ${-tall})`}>
        <g className="land__flag">
          <path d="M0-32v-14c4-2 6 2 11 0-2 3-2 5 0 8-5 2-7-2-11 0" fill="#c32344" {...thin} />
        </g>
        <rect x={-w / 2} y="-29" width={w} height="15" rx="4" fill="#fff3dc" {...line} />
        <text x="0" y="-18.3" textAnchor="middle" fill={INK} className="land__words">
          {text}
        </text>
        {near && <path className="land__glow" d="M-14-46l-5-3M-10-53l-3-5M16-50l5-3" fill="none" stroke="#ffd36b" strokeWidth="2.2" strokeLinecap="round" />}
      </g>
    </g>
  );
}
/** Small things on the ground of one side, for its season. */
export function Ground({ season, x = 0, y = 0, i = 0 }) {
  const at = { transform: `translate(${x} ${y})` };
  if (season === "winter")
    return (
      <g {...at}>
        <circle cx="0" cy="-4.5" r="5" fill="#fbfdfe" {...thin} /><circle cx="0" cy="-12" r="3.6" fill="#fbfdfe" {...thin} />
        <path d="M-1.2-12.6h.01M1.2-12.6h.01" stroke={INK} strokeWidth="1.3" strokeLinecap="round" /><path d="M0-11.6l3 .7-3 .6Z" fill="#f0903a" />
        <path d="M-3.3-9.6c2 1.2 4.6 1.2 6.6 0l.5 1.5c-2.4 1.3-5.2 1.3-7.6 0Z" fill="#c32344" />
      </g>
    );
  if (season === "autumn")
    return (
      <g {...at}>
        <path d="M-2 0c.4-2 .4-3 0-5h4c-.4 2-.4 3 0 5Z" fill="#fff0d9" {...thin} /><path d="M0-11c4 0 6 3 6 5 0 1.5-3 2-6 2s-6-.5-6-2c0-2 2-5 6-5Z" fill="#c65a3a" {...thin} />
        <path d="M-2-8h.01M2-7h.01" stroke="#fff8f3" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M9 0c-1-3 1-5 4-5 0 3-1 5-4 5Z" fill="#eda04c" {...thin} />
      </g>
    );
  const petal = season === "spring" ? "#f29fb2" : "#fff8f3";
  return (
    <g {...at} className="land__sway" style={{ "--i": i, transform: undefined }}>
      {[[0, -9], [7, -6], [-6, -5]].map(([fx, fy], k) => (
        <g key={k}>
          <path d={`M${fx} 0Q${fx + 1} ${fy / 2} ${fx} ${fy}`} fill="none" stroke="#4d7d52" strokeWidth="1.3" strokeLinecap="round" />
          <circle cx={fx} cy={fy} r="2.7" fill={k === 1 && season === "summer" ? "#ffd36b" : petal} {...thin} strokeWidth=".9" /><circle cx={fx} cy={fy} r="1" fill={k === 1 && season === "summer" ? "#c96a2b" : "#ffd36b"} />
        </g>
      ))}
    </g>
  );
}
/** What drifts through the air of one side: snow, leaves, petals; on summer nights fireflies, by day a butterfly. */
export function Drift({ season, from, to, dark }) {
  const wide = to - from;
  const n = season === "summer" ? (dark > 0.6 ? 5 : 1) : 4;
  return (
    <g className="land__drift" data-kind={season === "summer" ? (dark > 0.6 ? "firefly" : "butterfly") : season}>
      {Array.from({ length: n }, (_, i) => {
        const x = from + ((i * 0.618 + 0.14) % 1) * wide;
        const y = season === "summer" ? 120 + ((i * 37) % 62) : -8;
        return (
          <g key={i} transform={`translate(${x.toFixed(1)} ${y})`}>
            <g style={{ "--i": i }}>
              {season === "winter" && <circle r={1.3 + (i % 3) * 0.500} fill="#fff" />}
              {season === "autumn" && <path d="M0-3.5c3 1 4 4 0 7-4-3-3-6 0-7Z" fill={i % 2 ? "#e0863a" : "#d25a3a"} />}
              {season === "spring" && <path d="M0-2.6c2.6.6 3 3.2 0 5.2-3-2-2.6-4.6 0-5.2Z" fill={i % 2 ? "#f9c3cf" : "#fff"} />}
              {season === "summer" && dark > 0.6 && (<><circle r="4" fill="#ffe98a" opacity=".3" /><circle r="1.4" fill="#fff3a8" /></>)}
              {season === "summer" && dark <= 0.6 && (<g className="land__wings"><path d="M0 0c-5-6-8-2-5 1-3 2 1 5 5 0 4 5 8 2 5 0 3-3 0-7-5-1Z" fill="#f59ab0" {...thin} strokeWidth=".9" /></g>)}
            </g>
          </g>
        );
      })}
    </g>
  );
}
