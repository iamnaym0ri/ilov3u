// What can be stuck on a letter: quiet, real things out of a writing desk's drawer. Stamps and postmarks, what was
// pressed in a book, ribbon and lace, keepsakes. Each is drawn round 0,0 in a square of 64. They are objects, so
// they keep their colours in the dark; each lies on the paper with one thin shade under it.

const R = (n) => Math.round(n * 10) / 10;
const range = (n) => Array.from({ length: n }, (_, i) => i);
const HEART = "M0 8.4C-7.6 3.4-9.6-1.4-7.7-4.6-5.7-7.7-1.6-6.9 0-3.7 1.6-6.9 5.7-7.7 7.7-4.6 9.6-1.4 7.6 3.4 0 8.4Z";
const line = (stroke, strokeWidth = 1.4) => ({ fill: "none", stroke, strokeWidth, strokeLinecap: "round", strokeLinejoin: "round" });
const SHADE = "#4a2a1c2b";

/** A stamp's edge: small bites all the way round. */
function perforated(w, h) {
  const side = (length, dx, dy) => {
    const n = Math.round(length / 5);
    const step = length / n;
    const flat = (step - 3) / 2;
    return range(n).map(() => `l${R(dx * flat)} ${R(dy * flat)}a1.5 1.5 0 0 0 ${R(dx * 3)} ${R(dy * 3)}l${R(dx * flat)} ${R(dy * flat)}`).join("");
  };
  return `M${-w / 2} ${-h / 2}${side(w, 1, 0)}${side(h, 0, 1)}${side(w, -1, 0)}${side(h, 0, -1)}Z`;
}
function Stamp({ w = 44, h = 54, ground, children, id, ink = "#4a2a1c" }) {
  const d = perforated(w, h);
  const [iw, ih] = [w - 9, h - 9];
  return (
    <>
      <path d={d} transform="translate(.8 1.6)" fill={SHADE} />
      <path d={d} fill="#fffaf0" stroke="#d8c0a0" strokeWidth=".7" />
      <clipPath id={id}>
        <rect x={-iw / 2} y={-ih / 2} width={iw} height={ih} rx="1" />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <rect x={-iw / 2} y={-ih / 2} width={iw} height={ih} fill={ground} />
        {children}
      </g>
      <rect x={-iw / 2} y={-ih / 2} width={iw} height={ih} rx="1" fill="none" stroke="#4a2a1c" strokeWidth=".6" opacity=".35" />
      <text x={iw / 2 - 3} y={-ih / 2 + 10.5} textAnchor="end" className="stamp-price" fill={ink}>3</text>
    </>
  );
}
const Leaf = ({ x = 0, y = 0, r = 0, k = 1, fill, vein }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${k})`}>
    <path d="M0 0C-6-4-6-13 0-19 6-13 6-4 0 0Z" fill={fill} />
    {vein && <path d="M0-1V-15" stroke={vein} strokeWidth="1" strokeLinecap="round" />}
  </g>
);
/** The slip of paper tape a pressed thing is held by. */
const Strip = ({ x = 0, y = 0, r = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`}>
    <rect x="-10" y="-3.5" width="20" height="7" fill="#f3e3bd" opacity=".93" />
    <path d="M-10-3.5v7M10-3.5v7" stroke="#d6bd85" strokeWidth="1" strokeDasharray="1.2 1.2" />
  </g>
);

export const LETTER_ART = {
  // ---------- stamps ----------
  "stamp-boat": ({ id }) => (
    <Stamp id={id} ground="#f7d9a8">
      <circle cx="-7" cy="-7" r="7.5" fill="#ef8a6a" />
      <path d="M-20 8q5-4 10 0t10 0 10 0 10 0V26H-20Z" fill="#3f7d92" />
      <path d="M-20 14q5-4 10 0t10 0 10 0 10 0" {...line("#8fc3cf", 1.5)} />
      <path d="M3-14V6H-9Z" fill="#fffaf0" />
      <path d="M5.5-11V6H14Z" fill="#fbe3cf" />
      <path d="M-10 7.5H15L11 13H-6Z" fill="#c23a4c" />
    </Stamp>
  ),
  "stamp-bird": ({ id }) => (
    <Stamp id={id} ground="#cfe5d6">
      <path d="M-20 17q14-5 40-1V26H-20Z" fill="#7fae86" />
      <path d="M-4 15v5M2 15v5" {...line("#7a4a24", 1.5)} />
      <path d="M-13 1C-16-1-17 3-15 6L-9 10C-6 17 6 18 10 10 13 4 11-3 9-6 7-12-3-12-5-6-6-2-9 0-13 1Z" fill="#6d5140" />
      <path d="M10 4C10 13 0 17-3 12-5 7 1-1 8-3Z" fill="#e2653f" />
      <circle cx="4.5" cy="-6.5" r="1.6" fill="#2a1a14" />
      <path d="M9.5-7l5 1.5-5 2Z" fill="#e9a83c" />
      <g transform="translate(13 0) rotate(12)">
        <path d="M-5-3H5V4H-5Z" fill="#fffaf0" stroke="#8a5a44" strokeWidth=".8" />
        <path d="M-5-3 0 1 5-3" {...line("#8a5a44", 0.8)} />
      </g>
    </Stamp>
  ),
  "stamp-hills": ({ id }) => (
    <Stamp id={id} w={56} h={44} ground="#bcd9ea">
      <circle cx="-13" cy="-5" r="6.5" fill="#fdf0b8" />
      <path d="M-26 10C-14-6-4-4 4 6L28 2V22H-26Z" fill="#8fb67a" />
      <path d="M-26 14C-10 4 4 14 28 6V22H-26Z" fill="#5f9160" />
      <path d="M8 9v-9" {...line("#6b4a2d", 2)} />
      <path d="M8-14c6 0 8 5 6 9 3 3 0 8-6 7-6 1-9-4-6-7-2-4 0-9 6-9Z" fill="#c25b3c" />
      <path d="M-14 12h7v-5l-3.5-3.5-3.5 3.5Z" fill="#fffaf0" />
      <path d="M-15.5 7.5-10.5 2.5-5.5 7.5" {...line("#c23a4c", 1.6)} />
    </Stamp>
  ),
  "stamp-tulip": ({ id }) => (
    <Stamp id={id} ground="#fdf0df">
      <path d="M0 20V-2" {...line("#4f8a54", 2.4)} />
      <path d="M0 19C-10 17-14 8-13 1-6 4-1 10 0 19ZM0 15C8 13 12 6 12 0 5 3 1 8 0 15Z" fill="#6ba36a" />
      <path d="M-9-14C-10-4-7 1 0 1S10-4 9-14L4.5-9 0-16-4.5-9Z" fill="#d8344f" />
      <path d="M0-16C-4-10-4-3 0 1 4-3 4-10 0-16Z" fill="#ee6b7c" />
    </Stamp>
  ),
  "stamp-moon": ({ id }) => (
    <Stamp id={id} ground="#33416f" ink="#fff3d0">
      <path d="M2-13A11.5 11.5 0 1 0 12 5 10 10 0 0 1 2-13Z" fill="#f8dc93" />
      <path d="M11-13c.6 2.4 1.2 3 3.6 3.6-2.4.6-3 1.2-3.6 3.6-.6-2.4-1.2-3-3.6-3.6 2.4-.6 3-1.2 3.6-3.6Z" fill="#fff3d0" />
      <circle cx="-12" cy="-14" r="1.3" fill="#fff3d0" />
      <circle cx="13" cy="10" r="1.2" fill="#fff3d0" />
      <path d="M-20 26V18Q-8 11 2 17T20 15V26Z" fill="#202b50" />
      <path d="M-8 18v-4l3-3 3 3v4Z" fill="#0f1836" />
      <path d="M-6.2 14.5h2.4v2h-2.4Z" fill="#f8dc93" />
    </Stamp>
  ),
  postmark: () => (
    <g {...line("#7b3148", 1.7)} opacity=".88" transform="rotate(-8)">
      <circle cx="-11" r="18" />
      <circle cx="-11" r="12.5" strokeWidth="1.1" />
      <path d="M9-9q4-4 8 0t8 0 6 0M10-3q4-4 8 0t8 0 5 0M10 3q4-4 8 0t8 0 5 0M9 9q4-4 8 0t8 0 6 0" strokeWidth="1.8" />
      <path d={HEART} transform="translate(-11 .5) scale(.78)" fill="#7b3148" stroke="none" />
      <path d={range(12).map((i) => { const a = (i * Math.PI) / 6; return `M${R(-11 + Math.cos(a) * 14.6)} ${R(Math.sin(a) * 14.6)}L${R(-11 + Math.cos(a) * 16)} ${R(Math.sin(a) * 16)}`; }).join("")} strokeWidth="1.3" />
    </g>
  ),
  airmail: () => (
    <g transform="rotate(-5)">
      <rect x="-30" y="-13" width="60" height="28" rx="2.5" fill={SHADE} />
      <rect x="-30.5" y="-14.5" width="60" height="28" rx="2.5" fill="#2f5da8" />
      <rect x="-28" y="-12" width="55" height="23" rx="1.3" fill="none" stroke="#fff" strokeWidth="1" />
      <text y=".6" x="-11.5" className="label-words label-words--small" fill="#fff">par avion</text>
      <path d="M-11 5.8h33" stroke="#ef6a72" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M-25.5-1l10.5-5.5-2.3 11.5-3-4-3.4 3 .8-4.2Z" fill="#fff" />
    </g>
  ),
  express: () => (
    <g transform="rotate(4)">
      <path d="M-27-13H27l4 14-4 14H-27l-4-14Z" fill={SHADE} />
      <path d="M-27-14.5H27L31-.5 27 13.5H-27L-31-.5Z" fill="#fff7ea" stroke="#c0304a" strokeWidth="1.8" strokeLinejoin="round" />
      <text y="-2" textAnchor="middle" className="label-words" fill="#c0304a">handle</text>
      <text y="9" textAnchor="middle" className="label-words" fill="#c0304a">with love</text>
      <path d={HEART} transform="translate(-23.5 -.5) scale(.34)" fill="#c0304a" />
      <path d={HEART} transform="translate(23.5 -.5) scale(.34)" fill="#c0304a" />
    </g>
  ),

  // ---------- pressed ----------
  clover: () => (
    <g>
      <path d="M1 0C2 9 0 17-6 26" {...line("#5f8a4c", 2)} />
      {[40, 130, 220, 310].map((r, i) => (
        <g key={r} transform={`rotate(${r}) translate(0 -11.5)`}>
          <path d="M0 11C-9 5-13-1-10.5-6-8-10-2-9 0-4.5 2-9 8-10 10.5-6 13-1 9 5 0 11Z" fill={i % 2 ? "#7fae62" : "#6d9d53"} />
          <path d="M-6.5-2.5Q0 3 6.5-2.5" {...line("#bcd9a0", 1.7)} />
          <path d="M0 9V1" {...line("#5a8743", 0.9)} />
        </g>
      ))}
      <Strip x={-3.5} y={20} r={-14} />
    </g>
  ),
  lavender: () => (
    <g>
      {[[-9, -13], [0, 0], [9, 12]].map(([x, r], k) => (
        <g key={x} transform={`translate(${x * 0.3} 27) rotate(${r})`}>
          <path d="M0 0V-34" {...line("#7f9b6a", 1.6)} />
          {range(6).map((i) => (
            <g key={i} fill={(i + k) % 2 ? "#8f77bd" : "#a78fd2"}>
              <ellipse cx="-2.8" cy={-25 - i * 4.7} rx="2.7" ry="3.3" transform={`rotate(-28 -2.8 ${-25 - i * 4.7})`} />
              <ellipse cx="2.8" cy={-26.5 - i * 4.7} rx="2.7" ry="3.3" transform={`rotate(28 2.8 ${-26.5 - i * 4.7})`} />
            </g>
          ))}
          <ellipse cy="-54" rx="2.2" ry="3.2" fill="#8f77bd" />
        </g>
      ))}
      <path d="M-5 17q5 2.5 10 0M-5 19.5q5 2.5 10 0" {...line("#c23a4c", 1.5)} />
      <path d="M5 18.5q6-2 6 3M5 18.5q4 3 2 7" {...line("#c23a4c", 1.3)} />
    </g>
  ),
  daisy: () => (
    <g>
      <path d="M2-4C5 6 4 16-1 28" {...line("#6b9155", 2)} />
      <path d="M3 13C10 10 14 5 15 1 8 2 4 7 3 13ZM2 19C-5 17-10 13-12 8-5 8 0 12 2 19Z" fill="#86aa69" />
      <g transform="translate(1 -11)">
        {range(13).map((i) => (
          <path key={i} d="M0-4C-3.5-8-3-15 0-17.5 3-15 3.5-8 0-4Z" transform={`rotate(${i * 27.7})`} fill={i % 2 ? "#fffdf6" : "#f1ebdd"} stroke="#d8cdb6" strokeWidth=".7" />
        ))}
        <circle r="5.6" fill="#e8ae3e" />
        <path d="M-2.5-1.5h.1M1.5-2.5h.1M2 1.5h.1M-1 2h.1" stroke="#b8791d" strokeWidth="1.5" strokeLinecap="round" />
      </g>
    </g>
  ),
  ginkgo: () => (
    <g>
      <g transform="translate(-6 24) rotate(-16)">
        <path d="M0 0V-15" {...line("#b98a2e", 1.7)} />
        <path d="M0-14C-8-20-21-24-24-31-16-43-5-43-1-37L0-28 1.5-37C6-43 17-42 24-30 20-23 8-20 0-14Z" fill="#edc04f" />
        <path d="M0-15-15-33M0-15-7-37M0-15 8-37M0-15 16-32M0-15-21-29M0-15 21-28" {...line("#cf9a2f", 0.9)} />
      </g>
      <g transform="translate(9 26) rotate(28) scale(.62)">
        <path d="M0 0V-15" {...line("#a9862f", 2.4)} />
        <path d="M0-14C-8-20-21-24-24-31-16-43-5-43-1-37L0-28 1.5-37C6-43 17-42 24-30 20-23 8-20 0-14Z" fill="#c9c25f" />
        <path d="M0-15-15-33M0-15-7-37M0-15 8-37M0-15 16-32" {...line("#a39b3d", 1.3)} />
      </g>
    </g>
  ),
  violet: () => (
    <g>
      <path d="M1 0C3 10-1 18-7 27M0 13C6 14 11 18 13 24" {...line("#6f9159", 1.8)} />
      <g transform="translate(14 17) rotate(24) scale(.92)">
        <path d={HEART} transform="rotate(180) scale(1.15)" fill="#7fa566" />
        <path d="M0 9V-6" {...line("#5f8449", 1)} />
      </g>
      <g transform="translate(0 -9)">
        <path d="M-2-2C-10-1-17-7-14-14-9-20-1-14 0-5ZM2-2C10-1 17-7 14-14 9-20 1-14 0-5Z" fill="#7d62b5" />
        <path d="M-2 0C-9-1-15 3-13 9-8 14-2 8 0 2ZM2 0C9-1 15 3 13 9 8 14 2 8 0 2Z" fill="#9479cb" />
        <path d="M0 0C-6 3-7 12 0 15 7 12 6 3 0 0Z" fill="#a78fd8" />
        <path d="M0 3v7M-2.5 4l-1.5 5M2.5 4l1.5 5" {...line("#5d4391", 0.9)} />
        <circle r="2.5" fill="#f3c64f" />
      </g>
    </g>
  ),
  "fern-tip": () => (
    <g>
      <path d="M-8 29C-1 14 1 2-2-9-5-20-19-19-19-9-19-2-9-1-9-8" {...line("#5a7f4b", 2.4)} />
      {range(8).map((i) => {
        const t = i / 7;
        const [x, y] = [-7 + 8.5 * Math.sin(t * 2), 26 - t * 32];
        const s = 1 - t * 0.5;
        return (
          <g key={i} transform={`translate(${R(x)} ${R(y)}) scale(${R(s * 10) / 10})`} fill={i % 2 ? "#6d9559" : "#86ab6e"}>
            <path d="M0 0C5-5 12-6 17-4 13 1 6 3 0 0Z" />
            <path d="M0 0C-4-6-10-9-16-8-13-2-6 2 0 0Z" />
          </g>
        );
      })}
    </g>
  ),
  poppy: () => (
    <g>
      <path d="M0 4C4 12 2 20-3 28M1 15C8 13 11 8 11 3" {...line("#6b9155", 1.9)} />
      <path d="M11 4C7 2 8-4 11-5 14-4 15 2 11 4Z" fill="#86aa69" />
      <g transform="translate(-2 -9)">
        <path d="M-3 3C-15 9-23 0-19-9-15-16-6-13-2-5ZM3 3C15 9 23 0 19-9 15-16 6-13 2-5Z" fill="#cf3b3f" />
        <path d="M0 0C-12-3-14-16-6-19-2-21 2-21 6-19 14-16 12-3 0 0Z" fill="#e0554c" />
        <path d="M0-1C-10 2-13 12-6 15-2 17 2 17 6 15 13 12 10 2 0-1Z" fill="#e0554c" />
        <path d="M-10-5q4 0 6 3M10-5q-4 0-6 3M-1-15q-2 5 0 9M4-13q0 4-2 7" {...line("#b52c36", 0.9)} />
        <circle r="4.5" fill="#33302a" />
        <circle r="7" fill="none" stroke="#33302a" strokeWidth="1.6" strokeDasharray=".4 2.7" strokeLinecap="round" />
      </g>
    </g>
  ),
  olive: () => (
    <g transform="rotate(38)">
      <path d="M0 29C-2 12 2-8 0-27" {...line("#7a7146", 1.8)} />
      {[[24, 58], [15, -62], [6, 54], [-3, -56], [-12, 48], [-20, -44]].map(([y, r], i) => (
        <g key={y} transform={`translate(0 ${y}) rotate(${r})`}>
          <path d="M0 0C-5-5-5-15 0-21 5-15 5-5 0 0Z" fill={i % 2 ? "#8d9c68" : "#73865a"} />
          <path d="M0-2V-17" {...line("#b9c496", 1)} />
        </g>
      ))}
      <Leaf y={-25} fill="#8d9c68" k={0.7} />
      <path d="M0 2l7 3M-1-7l-6 4" {...line("#7a7146", 1.2)} />
      <ellipse cx="9.5" cy="8" rx="4" ry="5.2" fill="#5c4a63" transform="rotate(-18 9.5 8)" />
      <ellipse cx="-9.5" cy="0" rx="3.8" ry="5" fill="#6d5a75" transform="rotate(20 -9.5 0)" />
      <path d="M8.5 5.5q-1.5 1-1.5 2.5M-10.5-2.5q-1.5 1-1.5 2.5" {...line("#b7a4bf", 1.2)} />
    </g>
  ),

  // ---------- ribbon & lace ----------
  bow: () => (
    <g>
      <path d="M-3 0C-8 11-16 19-22 27L-14 25.5-11 31C-5 21-1 11 1 2ZM3 0C8 11 14 18 21 24L14 24.5 12.5 31C5 22 1 12-1 2Z" fill="#a81f3b" />
      <path d="M0-1C-8-15-28-20-30-9-31 3-13 8 0 2 13 8 31 3 30-9 28-20 8-15 0-1Z" fill="#c9304c" />
      <path d="M-1 0C-9-8-22-13-27-8-26-1-12 3-1 1ZM1 0C9-8 22-13 27-8 26-1 12 3 1 1Z" fill="#a81f3b" />
      <path d="M-24-14Q-14-15-5-6M24-14Q14-15 5-6" {...line("#ee7488", 1.6)} />
      <path d="M-5-4.5Q0-7 5-4.5 6.5 1 5 5 0 7-5 5-6.5 1-5-4.5Z" fill="#d9415b" stroke="#8c1731" strokeWidth=".9" />
    </g>
  ),
  doily: ({ id }) => {
    const d = `${range(16).map((i) => { const a = (i / 16) * Math.PI * 2; return `M${R(Math.cos(a) * 24 + 5.5)} ${R(Math.sin(a) * 24)}a5.5 5.5 0 1 1-11 0 5.5 5.5 0 1 1 11 0Z`; }).join("")}M25 0A25 25 0 1 1-25 0 25 25 0 1 1 25 0Z`;
    return (
      <g>
        <path d={d} transform="translate(.7 1.5)" fill={SHADE} />
        <path d={d} fill="#fffdf8" />
        <mask id={id}>
          <rect x="-32" y="-32" width="64" height="64" fill="#fff" />
        </mask>
        <g fill="#e9d5cd">
          {range(16).map((i) => (
            <circle key={i} cx={R(Math.cos((i / 16) * Math.PI * 2) * 25)} cy={R(Math.sin((i / 16) * Math.PI * 2) * 25)} r="1.9" />
          ))}
          {range(8).map((i) => (
            <path key={i} transform={`rotate(${i * 45}) translate(0 -17) scale(.42)`} d={HEART} />
          ))}
        </g>
        <circle r="11" fill="none" stroke="#e9d5cd" strokeWidth="1.4" strokeDasharray="1.5 2.3" strokeLinecap="round" />
        <circle r="28.2" fill="none" stroke="#e4cfc6" strokeWidth=".7" opacity=".8" />
      </g>
    );
  },
  corner: () => (
    <g transform="translate(-4 -4)">
      <path d="M-20-20H26L-20 26Z" transform="translate(1 1.8)" fill={SHADE} />
      <path d="M-20-20H26L-20 26Z" fill="#3a2e36" />
      <path d="M-16-16H16.5L-16 16.5Z" {...line("#d9b061", 1.2)} />
      <path d="M-13-13C-3-13 3-9 4-5-2-6-6-6-13-13ZM-13-13C-13-3-9 3-5 4-6-2-6-6-13-13Z" fill="#d9b061" />
      <path d="M20-20 26-20-20 26V20Z" fill="#251b23" />
    </g>
  ),
  "photo-tape": () => (
    <g transform="rotate(-7)">
      <path d="M-31-8l2.5 2.7-2.5 2.7 2.5 2.7-2.5 2.7 2.5 2.6L-31 8H31l-2.5-2.6 2.5-2.6L28.5 0 31-2.7l-2.5-2.7L31-8Z" fill="#e3c79b" opacity=".93" />
      <path d="M-28-4.5H28M-28 4.5H28" stroke="#cfa972" strokeWidth=".9" opacity=".8" />
      {[-18, 0, 18].map((x) => (
        <path key={x} transform={`translate(${x} 0) scale(.42)`} d={HEART} fill="#b5563f" />
      ))}
    </g>
  ),
  tag: () => (
    <g transform="rotate(-14)">
      <path d="M-16-4C-26-9-29-19-22-27M-16-4C-24-3-30-6-31-13" {...line("#c23a4c", 1.5)} />
      <path d="M-20 0-10-12H26a3 3 0 0 1 3 3V9a3 3 0 0 1-3 3H-10Z" transform="translate(.8 1.7)" fill={SHADE} />
      <path d="M-20 0-10-12H26a3 3 0 0 1 3 3V9a3 3 0 0 1-3 3H-10Z" fill="#ecd3ac" stroke="#b78a55" strokeWidth="1.2" strokeLinejoin="round" />
      <circle cx="-12" r="3" fill="#fff8f0" stroke="#b78a55" strokeWidth="1.2" />
      <text x="10" y="4" textAnchor="middle" className="label-script" fill="#6f3d22">for you</text>
    </g>
  ),
  clip: () => (
    <g transform="rotate(12)" {...line("#c79a3f", 3)}>
      <path d="M0 24C-13 12-24 1-22-11-20-23-6-25 0-13 6-25 20-23 22-11 24 1 13 10 4 19" />
      <path d="M0 15C-8 7-14 0-13-8-11.5-14.5-3.5-14 0-5 3.5-14 11.5-14.5 13-8 13.7-3 10 2 5 7" />
      <path d="M-18-12C-17-18-11-20-6.5-17M5-19C10-20 16-18 17.5-12" stroke="#f7e1a4" strokeWidth="1.2" />
    </g>
  ),

  // ---------- keepsakes ----------
  swans: () => (
    <g>
      {[1, -1].map((s) => (
        <g key={s} transform={`scale(${s} 1)`}>
          <path d="M2.5-9C1-16 5-22 11-20.5 17-18.5 17-11 13-6 9-1 10 4 14 5 21 6 27 1 29-4 31 9 23 17 12 17 3 17-1 9 3 1 6-5 11-9 10-14 9.5-16.5 6.5-16 6.5-13Z" fill="#fffdf8" stroke="#b9a8ad" strokeWidth="1.1" strokeLinejoin="round" />
          <path d="M14 11Q22 11 26 4" {...line("#d9ccd0", 1.5)} />
          <path d="M6.5-14.5 1-9.5 6-10.5Z" fill="#e8894a" />
          <circle cx="8.7" cy="-16.3" r=".95" fill="#3a2830" />
        </g>
      ))}
      <path d="M-29 21q7-3.5 14.5 0t14.5 0 14.5 0 14.5 0" {...line("#8fb4c6", 1.6)} />
      <path d="M-16 26q5-2.5 10 0t10 0 10 0" {...line("#8fb4c6", 1.3)} opacity=".7" />
    </g>
  ),
  teacup: () => (
    <g>
      <path d="M0-26C-7-21-9-27-5-29-2-30 0-28 0-26 0-28 2-30 5-29 9-27 7-21 0-15" {...line("#b9a2a8", 1.7)} />
      <ellipse cx="0" cy="24" rx="25" ry="4.5" fill="#dfeaf3" stroke="#6c8db4" strokeWidth="1.3" />
      <path d="M18-4C29-7 30 9 15 11" {...line("#6c8db4", 3.6)} />
      <path d="M18-4C29-7 30 9 15 11" {...line("#fbfdff", 1.3)} />
      <path d="M-20-9H20C20 8 14 20 0 20S-20 8-20-9Z" fill="#fbfdff" stroke="#6c8db4" strokeWidth="1.3" />
      <ellipse cy="-9" rx="20" ry="4" fill="#b9693f" stroke="#6c8db4" strokeWidth="1.3" />
      <path d="M-18.5 1Q0 6 18.5 1" {...line("#6c8db4", 1.2)} />
      <path transform="translate(0 11) scale(.5)" d={HEART} fill="#c23a4c" />
      <path d="M-11 9q3-3 6 1M11 9q-3-3-6 1" {...line("#7ba06a", 1.5)} />
    </g>
  ),
  locket: () => (
    <g>
      <path d="M-2-14C-10-24-22-24-29-17M-2-14C6-26 20-26 29-20" fill="none" stroke="#c79a3f" strokeWidth="2" strokeDasharray="2.6 1.7" />
      <circle cx="-2" cy="-13" r="3" {...line("#c79a3f", 1.7)} />
      <g transform="translate(-2 8)">
        <path d={HEART} transform="translate(.6 1.4) scale(2.5)" fill={SHADE} />
        <path d={HEART} transform="scale(2.5)" fill="#e6bd62" />
        <path d={HEART} transform="scale(2)" fill="none" stroke="#a87a28" strokeWidth=".6" />
        <path d="M-14-7C-14-12-10-14.5-6-13.5" {...line("#fff2c8", 2)} />
        <path d="M0 9C-5 5-7 1-5-2-3-4-1-3 0-1 1-3 3-4 5-2 7 1 5 5 0 9ZM0-3V-8M-3-6.5q3-3 6 0" {...line("#a87a28", 1.2)} />
      </g>
    </g>
  ),
  candle: () => (
    <g>
      <circle cy="-20" r="11" fill="#ffe7a8" opacity=".55" />
      <path d="M0-30C5-24 6-20 4-17-1.5-13-5.5-17-4-21-3-25-1-26 0-30Z" fill="#f4a63f" />
      <path d="M0-24C2.5-21 3-19 2-17.5-1-15.5-3-18-2-20Z" fill="#fff3c9" />
      <path d="M0-15v5" {...line("#5a3a2a", 1.4)} />
      <path d="M-7-9.5Q0-12.5 7-9.5V15H-7Z" fill="#fdf3e0" stroke="#cbb08a" strokeWidth="1.1" />
      <path d="M-7-9.5Q0-6 7-9.5M4-8V0a1.7 1.7 0 0 0 3.3 0" fill="#fffaf0" stroke="#cbb08a" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M-15 14H15C15 21 10 24 0 24S-15 21-15 14Z" fill="#c79a3f" stroke="#94691f" strokeWidth="1.1" />
      <path d="M14.5 16C24 12 25 23 12 21.5" {...line("#94691f", 2.2)} />
      <path d="M-11 17.5h8" {...line("#f2d48b", 1.5)} />
    </g>
  ),
  moth: () => (
    <g>
      <path d="M-2-2C-8-17-24-22-30-15-29-5-17 4-3 3ZM2-2C8-17 24-22 30-15 29-5 17 4 3 3Z" fill="#a9c79a" stroke="#6f9465" strokeWidth="1.1" strokeLinejoin="round" />
      <path d="M-3 2C-14 3-20 10-15 15-12 18-10 21-14 28-6 25-1 15-1 5ZM3 2C14 3 20 10 15 15 12 18 10 21 14 28 6 25 1 15 1 5Z" fill="#c6dcb4" stroke="#6f9465" strokeWidth="1.1" strokeLinejoin="round" />
      <path d="M-30-15Q-16-20-3-3M30-15Q16-20 3-3" {...line("#8c5a7a", 1.7)} />
      {[[-17, -9], [17, -9], [-9.5, 10], [9.5, 10]].map(([x, y]) => (
        <g key={`${x}${y}`}>
          <circle cx={x} cy={y} r="3" fill="#f3dc92" stroke="#8c5a7a" strokeWidth="1" />
          <circle cx={x} cy={y} r="1.1" fill="#5a3a50" />
        </g>
      ))}
      <path d="M0-7C3-7 3.5-3 3 2 2.5 7 1.5 10 0 12-1.5 10-2.5 7-3 2-3.5-3-3-7 0-7Z" fill="#fdf6e6" stroke="#6f9465" strokeWidth="1" />
      <path d="M-1-7C-3-12-6-14-9-14M1-7C3-12 6-14 9-14" {...line("#6f9465", 1.3)} />
    </g>
  ),
  "gold-stars": () => (
    <g>
      {[[-9, 5, 1.55, -8], [14, -10, 1.05, 12], [15, 16, 0.72, -14]].map(([x, y, k, r]) => (
        <g key={y} transform={`translate(${x} ${y}) rotate(${r}) scale(${k})`} strokeLinejoin="round">
          <path d="M0-12 3.5-4.2 12-3.4 5.6 2.3 7.5 10.7 0 6.3-7.5 10.7-5.6 2.3-12-3.4-3.5-4.2Z" transform="translate(.5 1.1)" fill={SHADE} />
          <path d="M0-12 3.5-4.2 12-3.4 5.6 2.3 7.5 10.7 0 6.3-7.5 10.7-5.6 2.3-12-3.4-3.5-4.2Z" fill="#e6b84f" stroke="#b98524" strokeWidth=".9" />
          <path d="M0-12V0L-3.5-4.2ZM12-3.4 0 0 3.5-4.2ZM7.5 10.7 0 0 5.6 2.3ZM-7.5 10.7 0 0 0 6.3ZM-12-3.4 0 0-5.6 2.3Z" fill="#f6da90" />
        </g>
      ))}
    </g>
  ),
  "pocket-watch": () => (
    <g>
      <path d="M0-21C-9-31-22-27-28-19" fill="none" stroke="#a87a28" strokeWidth="2" strokeDasharray="3 1.7" />
      <path d="M-3-20h6v5h-6Z" fill="#c79a3f" />
      <circle cy="-21" r="4" {...line("#a87a28", 1.7)} />
      <circle cx=".7" cy="7" r="21" fill={SHADE} />
      <circle cy="5.5" r="21" fill="#dcb055" stroke="#a87a28" strokeWidth="1.2" />
      <circle cy="5.5" r="16.5" fill="#fffaf0" stroke="#a87a28" strokeWidth="1" />
      <path d={range(12).map((i) => { const a = (i * Math.PI) / 6; const k = i % 3 ? 13.8 : 12.3; return `M${R(Math.sin(a) * k)} ${R(5.5 - Math.cos(a) * k)}L${R(Math.sin(a) * 15)} ${R(5.5 - Math.cos(a) * 15)}`; }).join("")} stroke="#5a3a2a" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M0 5.5-6-1M0 5.5 7.5 1.5" {...line("#5a3a2a", 1.9)} />
      <path transform="translate(0 12.5) scale(.32)" d={HEART} fill="#c23a4c" />
      <circle cy="5.5" r="1.6" fill="#c23a4c" />
      <path d="M-18.5 2A18.8 18.8 0 0 1-8-10.5" {...line("#fbe9b8", 1.8)} />
    </g>
  ),
};
