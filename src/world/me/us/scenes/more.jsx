// Ten more scenes for behind the two of them (round 6). Each is a small idea with its own way of moving (moreMoves.css),
// made of a few drawn things. Heights count from under the clock (`y`), so they fall in the gaps the page leaves: over
// the faces, between them, beside them. Without motion each thing rests where `rest` puts it.
const svg = (box, inner, className) => (
  <svg viewBox={box} className={className} focusable="false">
    {inner}
  </svg>
);
const HEART = "M12 20.4C5.6 16 2.8 12.7 2.8 9.1 2.8 6.3 4.9 4.3 7.5 4.3c1.8 0 3.5 1 4.5 2.7 1-1.7 2.7-2.7 4.5-2.7 2.6 0 4.7 2 4.7 4.8 0 3.6-2.8 6.9-9.2 11.3Z";
const SmallHeart = () => svg("0 0 24 24", <path fill="var(--us-sc-red)" d={HEART} />);

/** One thing. `x`: from the left (or any CSS length), `y`: from under the clock, `w`: how wide; `go`: how it moves. */
const It = ({ x = 0, y = 0, w, go, rest, tone, way = false, className = "", children }) => (
  <i
    className={`us-sc-it${way ? " us-sc-way" : ""} ${className}`.trim()}
    data-tone={tone}
    style={{ left: way ? 0 : typeof x === "number" ? `${x}%` : x, top: `calc(var(--app-safe-top, 0px) + ${y}px)`, width: way ? "100%" : w, ...(way ? { "--us-sc-w": `${w}px` } : {}), ...(rest ? { transform: rest } : {}), ...(go ? { animation: go } : {}) }}
  >
    {children}
  </i>
);
const run = (name, seconds, late = 0, ease = "linear") => `us-sc-${name} ${seconds}s ${ease} -${late}s infinite`;

// ---------- what they're drawn with ----------
const Cloud = () => svg("0 0 64 26", <path fill="var(--c1)" d="M10 25C4.5 25 1 21.8 1 17.8 1 13.8 4 10.8 8 10.4 9.4 4.9 14.2 1.6 19.8 1.6c5.4 0 9.6 3 11.6 7.4 1.6-1 3.4-1.4 5.2-1.4 5 0 8.8 3.4 9.5 7.9 4.2-.6 7.9 1.4 7.9 4.9 0 2.7-2.3 4.6-5.6 4.6Z" />);

const Plane = ({ trail = true }) =>
  svg("0 0 44 30", (
    <>
      {trail && <path className="us-sc-dash" d="M10 16C-2 21-14 18-26 22s-22 2-32 8" />}
      <g strokeLinejoin="round" strokeWidth=".9">
        <path fill="var(--us-sc-p2)" stroke="var(--us-sc-p2)" d="M43 4 19.6 17.8 30.4 24.6Z" />
        <path fill="var(--us-sc-p3)" stroke="var(--us-sc-p3)" d="M43 4 14 15.6 16.4 27 19.8 18Z" />
        <path fill="var(--us-sc-p1)" stroke="var(--us-sc-p1)" d="M43 4 1.4 10.8 14 15.8Z" />
      </g>
      <path fill="var(--us-sc-red)" transform="translate(15.4 6.2) rotate(-10) scale(.3)" d={HEART} />
    </>
  ));

const Koi = ({ spots }) => (
  <>
    {svg("0 0 64 34", <path fill="var(--us-sc-deep)" d="M62 23C60 17.6 52 15.4 43 16 33.6 16.6 25 19.6 17 22.4 12 18 6 14.6 1 14.4 3 17.4 4 20 4 23s-1 5.6-3 8.6c5-.2 11-3.6 16-8 8 2.8 16.6 5.8 26 6.4C52 30.6 60 28.4 62 23Z" />, "us-sc-koi__under")}
    <b className="us-sc-koi__tail">{svg("0 0 20 18", <path fill="var(--us-sc-fin)" d="M19 9C13 4 7 .8 1.4.6 3.6 3.6 5 6 5 9s-1.4 5.4-3.6 8.4C7 17.2 13 14 19 9Z" />)}</b>
    {svg("0 0 64 30", (
      <>
        <path fill="var(--us-sc-fin)" d="M49 9C46.4 3.6 41 .6 35.6 1.6c.4 4 4.4 7.6 9.6 8.4ZM49 21c-2.6 5.4-8 8.4-13.4 7.4.4-4 4.4-7.6 9.6-8.4ZM30 10.6c-2-3-5-4.4-8.2-4 .4 2.6 2.6 4.6 5.6 5.2ZM30 19.4c-2 3-5 4.4-8.2 4 .4-2.6 2.6-4.6 5.6-5.2Z" />
        <path fill="var(--c1)" d="M62 15C60 9.6 52 7.4 43 8 33.6 8.6 25 11.6 15 14.2v1.6C25 18.4 33.6 21.4 43 22 52 22.6 60 20.4 62 15Z" />
        <path fill="var(--c2)" d={spots} />
        <path fill="none" stroke="var(--us-sc-fin)" strokeWidth="1.4" strokeLinecap="round" d="M44 15H27" />
        <circle cx="57" cy="11.4" r="1.1" fill="#3a2430" />
        <circle cx="57" cy="18.6" r="1.1" fill="#3a2430" />
      </>
    ))}
  </>
);
const SPOTS = ["M60 13.4C57 9.6 51.6 8 48.6 9.4c-2.8 1.4-1.6 4.4-.6 6.6 1.2 2.4 5 3 7.4 1.4 1.8-1.2 3.4-1.8 4.6-4ZM41 8.2c-4.8.2-8.6 1.4-10 2.6-1.2 3 1.6 5.4 5 5.2 3.8-.2 6.6-3.6 5-7.8ZM27.6 17.6c-2.6-1.2-6.6-1.6-9-.8l9.8 2.8c.4-.8.2-1.6-.8-2Z", "M55.6 9.2c-3-1.2-5.8-1.4-8-1.2-1.4 3.8 1 7.2 4.4 7.4 3 .2 5.4-3 3.6-6.2ZM40 21.8c2-2.6.6-6.2-3-6.6-3.4-.4-6.6 1.6-6.8 4.6 3 .9 6.4 1.7 9.8 2ZM27 11.4c-2.8.6-5.6 1.4-8 2.2 1.6 2 5 2.4 7 1.2 1.4-.8 1.8-2.2 1-3.4Z", "M46.6 8c-6-.2-13 1.4-19 3.4 1 3 4.4 3.2 7.4 2.6 3.2-.6 4.4 1.4 7 2.6 3.4 1.4 7.2-.4 7.4-3.4.2-2.2-1.2-4.2-2.8-5.2Z"];

const Pad = ({ lotus = false }) =>
  svg("0 0 48 34", (
    <>
      <path fill="var(--us-sc-pad)" d="M24 15.6 41.4 6.2C45.2 9 47 12.6 47 16.6 47 26 36.8 33 24 33S1 26 1 16.8C1 8 10.6 1.4 22.4 1.2c4.4 0 8.4.8 11.6 2.2Z" />
      <path fill="none" stroke="var(--us-sc-vein)" strokeWidth="1.3" strokeLinecap="round" d="M22 17.6 9.4 9.4M21 19.4 7.4 21.6M23.6 20.4 19 29M26.6 20 36.4 25.6" />
      {lotus && (
        <g transform="translate(13 -9)">
          <path fill="var(--us-sc-lotus2)" d="M3 13c3.4-1.6 7.4-.6 11 6.4 3.6-7 7.6-8 11-6.4-1 6-5.4 9.6-11 9.6S4 19 3 13Z" />
          <path fill="var(--us-sc-lotus)" d="M6.4 7.6C11 8.4 13.4 12 14 20c.6-8 3-11.6 7.6-12.4C23 14.4 20 20.6 14 22.4 8 20.6 5 14.4 6.4 7.6Z" />
          <path fill="var(--us-sc-lotus3)" d="M14 4c3.6 4.4 4.4 12 0 18.4C9.6 16 10.4 8.4 14 4Z" />
        </g>
      )}
    </>
  ));

const Lantern = ({ tag = false }) =>
  svg("0 0 30 40", (
    <>
      <path fill="var(--c1)" d="M3.6 9.4C3.6 4 8 1 15 1s11.4 3 11.4 8.4L23.4 34c-.2 1.4-1.2 2-2.6 2H9.2c-1.4 0-2.4-.6-2.6-2Z" />
      <path fill="var(--c2)" d="M6.3 31.4C7.6 23 10 18.4 15 18.4s7.4 4.6 8.7 13L23.4 34c-.2 1.4-1.2 2-2.6 2H9.2c-1.4 0-2.4-.6-2.6-2Z" />
      <path fill="none" stroke="var(--us-sc-rib)" strokeWidth="1" d="M10.6 2C9 10 9.2 24 11 36M19.4 2c1.6 8 1.4 22-.4 34" />
      <path fill="var(--us-sc-c3)" d="M15 24.6c2.6 3.2 3.4 5 3.4 6.8a3.4 3.4 0 0 1-6.8 0c0-1.8.8-3.6 3.4-6.8Z" />
      <path fill="var(--rim)" d="M6.4 33.4h17.2l-.3 1.9c-.2 1.1-1 1.7-2.3 1.7H9c-1.3 0-2.1-.6-2.3-1.7Z" />
      {tag && <path fill="var(--us-sc-red)" transform="translate(9.2 6) scale(.48)" d={HEART} />}
    </>
  ));

const Clock = ({ bald = false }) => {
  const round = Array.from({ length: 16 }, (_, i) => (i * 360) / 16).filter((turn) => !bald || turn < 20 || turn > 130);
  return svg("0 0 40 74", (
    <>
      <path fill="none" stroke="var(--us-sc-stem)" strokeWidth="1.9" strokeLinecap="round" d="M20 21C21 38 17.6 54 20.4 74" />
      {!bald && <circle cx="20" cy="20" r="17.6" fill="var(--us-sc-puff)" />}
      {round.map((turn) => (
        <g key={turn} transform={`rotate(${turn} 20 20)`} fill="none" stroke="var(--c1)" strokeWidth=".9" strokeLinecap="round">
          <path d="M20 17V6.4M20 6.4 16.8 3.2M20 6.4V2.2M20 6.4l3.2-3.2" />
        </g>
      ))}
      <circle cx="20" cy="20" r="3.2" fill="var(--us-sc-seed)" />
    </>
  ));
};
const Seed = () =>
  svg("0 0 24 30", (
    <>
      <path fill="var(--us-sc-puff)" d="M12 13.6C8 12.4 3.6 9 1.8 5.2 8 .4 16 .4 22.2 5.2 20.4 9 16 12.4 12 13.6Z" />
      <path fill="none" stroke="var(--c1)" strokeWidth="1.2" strokeLinecap="round" d="M12 25V13.4M12 13.4 2 6M12 13.4 6.6 3M12 13.4V1.6M12 13.4 17.4 3M12 13.4 22 6" />
      <path fill="var(--us-sc-seed)" d="M12 22.4c1.3 1.6 1.5 4.2 0 6.6-1.5-2.4-1.3-5 0-6.6Z" />
    </>
  ));

/** A small bird, looking right. Two wings: one that beats while it flies, one that lies folded while it sits. */
const Bird = ({ life }) => (
  <>
    {svg("0 0 32 27", (
      <>
        <path fill="none" stroke="var(--us-sc-leg)" strokeWidth="1.3" strokeLinecap="round" d="M14.4 21.6v4.6M18 21.6v4.6" />
        <path fill="var(--us-sc-b2)" d="M7.4 16.4-.6 12.6l1.4 4.6-1 2.6 8.6 1.2Z" />
        <path fill="var(--us-sc-b1)" d="M4.6 15.6C5 8.8 10.4 3.4 17.2 3.4c5 0 9 3.2 9.2 8.2.2 6.6-4.8 11.4-11.6 11.4-6 0-10.4-2.8-10.2-7.4Z" />
        <path fill="var(--us-sc-b3)" d="M25.9 9.2c2.2 6.4-2.6 13.8-11.1 13.8-2.4 0-4.5-.4-6.2-1.3 6.6.3 11.7-3.3 13.3-8.2.7-2.2 2-3.8 4-4.3Z" />
        <path fill="var(--us-sc-beak)" d="M25.8 8.6 31 11l-4.8 1.6Z" />
        <circle cx="21.2" cy="9.2" r="1.25" fill="#33202c" />
      </>
    ))}
    <b className="us-sc-bird__fold" style={{ animation: life?.fold }}>{svg("0 0 14 10", <path fill="var(--us-sc-b2)" d="M13.6 2.2C9.4-.4 4 .4.6 4c2.2 3.8 8 6.2 11.6 3.6 1.8-1.3 2.2-3.7 1.4-5.4Z" />)}</b>
    <b className="us-sc-bird__beat" style={{ animation: life?.beat }}>
      <u>{svg("0 0 14 18", <path fill="var(--us-sc-b2)" d="M13 17.4C6.4 16 .8 9.4.6.8 7 1.8 13.4 6.8 14 13.4Z" />)}</u>
    </b>
  </>
);

const Paw = () =>
  svg("0 0 24 24", (
    <g fill="var(--c1)">
      <path d="M12 21.6c-3 0-6.2-1-6.2-4 0-3 3.2-6.4 6.2-6.4s6.2 3.4 6.2 6.4c0 3-3.2 4-6.2 4Z" />
      <ellipse cx="4.3" cy="11.4" rx="2.2" ry="2.9" transform="rotate(-24 4.3 11.4)" />
      <ellipse cx="9" cy="5.8" rx="2.3" ry="3.2" transform="rotate(-8 9 5.8)" />
      <ellipse cx="15" cy="5.8" rx="2.3" ry="3.2" transform="rotate(8 15 5.8)" />
      <ellipse cx="19.7" cy="11.4" rx="2.2" ry="2.9" transform="rotate(24 19.7 11.4)" />
    </g>
  ));
/** Two cats seen from behind, sitting close; each tail is a piece of its own. */
const TwoCats = () => (
  <>
    <b className="us-sc-cat__tail" data-side="left">{svg("0 0 16 26", <path fill="none" stroke="var(--us-sc-k1)" strokeWidth="4.2" strokeLinecap="round" d="M12.5 23.5C3 22.5 1.6 14 6 9.5 9 6.5 8.5 3.5 5.5 3" />)}</b>
    <b className="us-sc-cat__tail" data-side="right">{svg("0 0 16 26", <path fill="none" stroke="var(--us-sc-k3)" strokeWidth="4.2" strokeLinecap="round" d="M3.5 23.5C13 22.5 14.4 14 10 9.5 7 6.5 7.5 3.5 10.5 3" />)}</b>
    {svg("0 0 52 36", (
      <>
        <path fill="var(--us-sc-k1)" d="M12 36C8.4 26.6 10.4 18.6 14.2 15.2 11.8 11.2 11.6 5.4 12.6 1l4.6 3.4c1.9-.6 4.3-.6 6.2 0L28 1c1 4.4.8 10.2-1.6 14.2C29.6 18.6 30.6 27 28.6 36Z" />
        <path fill="none" stroke="var(--us-sc-k2)" strokeWidth="1.7" strokeLinecap="round" d="M20.3 5.6v3.2M17.2 6.6l.5 2.6M23.4 6.6l-.5 2.6M12.8 24.4l3.8.6M12.5 28.8l3.4.3" />
        <path fill="var(--us-sc-k3)" d="M27.6 36c-2-9-.4-16.4 3-19.4-2.3-3.6-2.5-8.8-1.7-12.8l4.2 3c1.8-.5 3.9-.5 5.7 0l4.2-3c.8 4 .6 9.2-1.7 12.8 3.6 3 5.4 11 2.1 19.4Z" />
        <path fill="none" stroke="var(--us-sc-k4)" strokeWidth="1.5" strokeLinecap="round" d="M30.8 6.8l2 1.5M41 6.8l-2 1.5" />
      </>
    ))}
  </>
);

const Ringed = () => (
  <>
    {svg("0 0 92 60", <path fill="none" stroke="var(--us-sc-ring)" strokeWidth="5" d="M5 40C9 26 33 14 56 11.6c17-1.8 29 1.6 31 8.4" />)}
    <b className="us-sc-ball">
      <u>{svg("0 0 96 48", (
        <>
          <path fill="var(--c1)" d="M0 0h96v48H0Z" />
          <path fill="var(--c2)" d="M0 9c8-3 14 2 24 0s14-3 24 0 14 2 24 0 14-3 24 0v6c-10-3-14 2-24 0s-14-3-24 0-14 2-24 0-16-3-24 0ZM0 27c8-2 14 3 24 1s14-4 24-1 14 3 24 1 14-4 24-1v9c-10-3-14 3-24 1s-14-4-24-1-14 3-24 1-16-4-24-1Z" />
          <path fill="var(--us-sc-c3)" d="M10 20.5h9a1.5 1.5 0 0 1 0 3h-9a1.5 1.5 0 0 1 0-3ZM58 20.5h9a1.5 1.5 0 0 1 0 3h-9a1.5 1.5 0 0 1 0-3ZM30 41h7a1.3 1.3 0 0 1 0 2.6h-7a1.3 1.3 0 0 1 0-2.6ZM78 41h7a1.3 1.3 0 0 1 0 2.6h-7a1.3 1.3 0 0 1 0-2.6Z" />
        </>
      ))}</u>
    </b>
    {svg("0 0 92 60", <path fill="none" stroke="var(--us-sc-ring)" strokeWidth="5" strokeLinecap="round" d="M5 40c2.6 7 16 9.6 33 7.4C62 44 85 32 87 20" />)}
  </>
);
const Little = () => (
  <b className="us-sc-ball">
    <u>{svg("0 0 96 48", (
      <>
        <path fill="var(--c1)" d="M0 0h96v48H0Z" />
        <g fill="var(--c2)">
          {[0, 48].map((x) => (
            <path key={x} transform={`translate(${x} 0)`} d="M8 8c6-3 13 0 12 5s-9 7-13 4-3-7 1-9ZM30 20c5-1 9 2 8 6s-7 6-11 3-2-8 3-9ZM10 31c4-1 7 1 6 4s-6 4-8 2-1-5 2-6ZM36 6a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7Z" />
          ))}
        </g>
      </>
    ))}</u>
  </b>
);
const Star = () => svg("0 0 24 24", <path fill="var(--us-sc-spark)" d="M12 1.6c.9 6.3 4.1 9.5 10.4 10.4-6.3.9-9.5 4.1-10.4 10.4C11.1 16.1 7.9 12.9 1.6 12 7.9 11.1 11.1 7.9 12 1.6Z" />);
const Rocket = () =>
  svg("0 0 26 40", (
    <>
      <path fill="var(--us-sc-red)" d="M6.6 20 1.4 27.6V36l6.2-4.2ZM19.4 20l5.2 7.6V36l-6.2-4.2Z" />
      <path fill="var(--us-sc-hull)" d="M13 1c5.2 4.6 7.4 10.6 7.4 17.4 0 5.2-1 10-2.6 14.2H8.2C6.6 28.4 5.6 23.6 5.6 18.4 5.6 11.6 7.8 5.6 13 1Z" />
      <path fill="var(--us-sc-red)" d="M13 1c2.7 2.4 4.6 5.2 5.8 8.4H7.2C8.4 6.2 10.3 3.4 13 1Z" />
      <path fill="var(--us-sc-hull2)" d="M17 5.6c2.3 3.7 3.4 8 3.4 12.8 0 5.2-1 10-2.6 14.2h-3.6c3-8 4.3-17.8 2.8-27Z" opacity=".55" />
      <circle cx="13" cy="17" r="4" fill="var(--us-sc-ring)" />
      <path fill="#fff" opacity=".85" transform="translate(9.8 13.7) scale(.27)" d={HEART} />
      <path fill="var(--us-sc-fin)" d="M8.6 33h8.8l1 3.6H7.6Z" />
      <path fill="none" stroke="var(--us-sc-fin)" strokeWidth="1.6" strokeLinecap="round" d="M9 37v2.4M17 37v2.4" />
    </>
  ));

/** A jellyfish: its bell draws in, its arms follow a moment later. */
const Jelly = ({ pulse }) => (
  <b className="us-sc-jelly" style={{ animation: pulse && `us-sc-bob ${pulse}s ease-in-out infinite` }}>
    <u className="us-sc-jelly__arms" style={{ animation: pulse && `us-sc-arms ${pulse}s ease-in-out .18s infinite backwards` }}>
      {svg("0 0 40 40", (
        <g fill="none" stroke="var(--c2)" strokeWidth="2.2" strokeLinecap="round">
          <path d="M9 1c-3 6 3 10 0 17s1.5 8-.5 12" />
          <path d="M16.4 1c-3 8 3 13 0 21s2 9 0 15" />
          <path d="M23.6 1c3 8-3 13 0 21s-2 9 0 15" />
          <path d="M31 1c3 6-3 10 0 17s-1.5 8 .5 12" />
        </g>
      ))}
    </u>
    <u className="us-sc-jelly__bell" style={{ animation: pulse && `us-sc-bell ${pulse}s ease-in-out infinite` }}>
      {svg("0 0 40 27", (
        <>
          <path fill="var(--c1)" d="M20 1C30.6 1 38 8.6 38.6 21c.1 2-1.5 3.2-3.1 2.6-2-.8-3.4-.8-5 .4-1.8 1.4-3.8 1.4-5.5.2-1.7-1.3-3.3-1.5-5-1.5s-3.3.2-5 1.5c-1.7 1.2-3.7 1.2-5.5-.2-1.6-1.2-3-1.2-5-.4-1.6.6-3.2-.6-3.1-2.6C2 8.6 9.4 1 20 1Z" />
          <path fill="var(--us-sc-c3)" d="M9.4 11.6C10.8 7.4 14 5 17.4 4.4c1.6-.2 1.8 1.8.4 2.3-2.8 1-4.7 2.8-5.8 5.8-.6 1.6-3.2.8-2.6-.9Z" />
          <circle cx="14.2" cy="16" r="1.4" fill="var(--us-sc-eye)" />
          <circle cx="25.8" cy="16" r="1.4" fill="var(--us-sc-eye)" />
          <path fill="none" stroke="var(--us-sc-eye)" strokeWidth="1.2" strokeLinecap="round" d="M18.2 17c.9 1.2 2.7 1.2 3.6 0" />
        </>
      ))}
    </u>
  </b>
);
const Starfish = () =>
  svg("0 0 30 28", (
    <>
      <path fill="var(--c1)" d="M15 1.4c1.7 0 2.5 1.6 3.2 4 .6 2.2 1.4 3.7 3.6 3.9 3.7.3 6.8.2 7.1 2.2.3 1.9-2.3 3.3-4.4 4.9-1.8 1.4-2 2.7-1.3 5 .8 2.5 1.7 4.8.1 5.9-1.7 1.1-3.5-.7-5.3-2.1-1.9-1.5-4.1-1.5-6 0-1.8 1.4-3.6 3.2-5.3 2.1-1.6-1.1-.7-3.4.1-5.9.7-2.3.5-3.6-1.3-5C3.4 14.8.8 13.4 1.1 11.5c.3-2 3.4-1.9 7.1-2.2 2.2-.2 3-1.7 3.6-3.9.7-2.4 1.5-4 3.2-4Z" />
      <path fill="none" stroke="var(--us-sc-c3)" strokeWidth="1.5" strokeLinecap="round" strokeDasharray=".1 3" d="M15 5v6M25.4 12l-5 1.6M22 23.6l-3-4.4M8 23.6l3-4.4M4.6 12l5 1.6" />
      <circle cx="12.8" cy="13.8" r="1.1" fill="var(--us-sc-eye)" />
      <circle cx="17.2" cy="13.8" r="1.1" fill="var(--us-sc-eye)" />
      <path fill="none" stroke="var(--us-sc-eye)" strokeWidth="1" strokeLinecap="round" d="M13.9 16c.6.7 1.6.7 2.2 0" />
    </>
  ));

/** A small ghost. `shy`: its hands are over its eyes. */
const Ghost = ({ shy = false, look }) => (
  <>
    {svg("0 0 40 46", (
      <>
        <path fill="var(--c1)" d="M20 1.4c9 0 15 6.4 15 15.6 0 3 .2 5.4.8 8 .7 3 1.6 5.6 2 9.6.4 4.2.6 8.6-2.2 9.2-2.6.6-3.6-2.6-5.8-2.6s-2.8 3.2-5.2 3.2c-2.3 0-2.6-3-4.6-3s-2.3 3-4.6 3c-2.4 0-3-3.2-5.2-3.2s-3.2 3.2-5.8 2.6C1.6 43.2 1.8 38.8 2.2 34.6c.4-4 1.3-6.6 2-9.6.6-2.6.8-5 .8-8C5 7.8 11 1.4 20 1.4Z" />
        <path fill="var(--c2)" d="M29.6 4.8C33 7.6 35 11.8 35 17c0 3 .2 5.4.8 8 .7 3 1.6 5.6 2 9.6.3 3 .5 6.2-.5 8C36.6 36 34.8 31 33.6 25 32.4 19 33.4 11 29.6 4.8Z" />
        <circle cx="10.6" cy="22.6" r="2.5" fill="var(--us-sc-blush)" />
        <circle cx="27.4" cy="22.6" r="2.5" fill="var(--us-sc-blush)" />
        <path fill="var(--us-sc-eye)" d="M19 21.6c1.5 0 2.4 1 2.4 2.3 0 1.6-1 2.7-2.4 2.7s-2.4-1.1-2.4-2.7c0-1.3.9-2.3 2.4-2.3Z" />
        {shy && (
          <g fill="var(--c1)" stroke="var(--c2)" strokeWidth="1.3" strokeLinejoin="round">
            <path d="M4.8 26.6C3.6 21 6.6 15 11.6 13.6c2.6-.7 5.2 1 5 3.6-.2 2.4-2.2 3.6-4.2 4.4-2.4 1-3.4 2.8-3.8 5.4" />
            <path d="M33.8 26.6c1.2-5.6-1.8-11.6-6.8-13-2.6-.7-5.2 1-5 3.6.2 2.4 2.2 3.6 4.2 4.4 2.4 1 3.4 2.8 3.8 5.4" />
          </g>
        )}
      </>
    ))}
    {!shy && (
      <b className="us-sc-ghost__eyes" style={{ animation: look }}>
        {svg("0 0 14 6", (
          <>
            <ellipse cx="2.2" cy="3" rx="1.7" ry="2.5" fill="var(--us-sc-eye)" />
            <ellipse cx="11.8" cy="3" rx="1.7" ry="2.5" fill="var(--us-sc-eye)" />
          </>
        ))}
      </b>
    )}
  </>
);

const Umbrella = () =>
  svg("0 0 56 50", (
    <>
      <path fill="none" stroke="var(--us-sc-stick)" strokeWidth="2.2" strokeLinecap="round" d="M28 4v38c0 6.4 8.6 6.4 8.6.6" />
      <path fill="var(--us-sc-red)" d="M28 4C14 4 3.4 13.4 2 26.6c3-3.4 7.6-3.6 11-.4 3.4-4 8.4-4.4 11 0 1-1.4 2.3-2.2 4-2.2s3 .8 4 2.2c2.6-4.4 7.6-4 11 0 3.4-3.2 8-3 11 .4C52.6 13.4 42 4 28 4Z" />
      <path fill="var(--us-sc-c3)" d="M28 4c-8.6 3.2-14 11-15 22.2 3.4-4 8.4-4.4 11 0C24 16 25.4 8.8 28 4ZM28 4c8.6 3.2 14 11 15 22.2-3.4-4-8.4-4.4-11 0C32 16 30.6 8.8 28 4Z" />
      <path fill="none" stroke="var(--us-sc-stick)" strokeWidth="2.2" strokeLinecap="round" d="M28 4V1.6" />
    </>
  ));
/** Two pairs of boots, one beside the other. */
const Boots = () =>
  svg("0 0 46 18", (
    <>
      <path fill="var(--us-sc-boot1)" d="M4 1h6v8.6c2.8.6 5 1.6 5 4.4v2.6H4ZM11.6 1h6v8.6c2.8.6 5 1.6 5 4.4v2.6h-6.4V14c0-1.8-2-3.3-4.6-4Z" />
      <path fill="var(--us-sc-boot2)" d="M26.6 5h5v5.2c2.4.5 4.2 1.4 4.2 3.8v2.6h-9.2ZM33.2 5h5v5.2c2.4.5 4.2 1.4 4.2 3.8v2.6h-5.4V14c0-1.6-1.6-2.8-3.8-3.4Z" />
      <path fill="#fff" opacity=".5" d="M4 3.4h6v1.8H4ZM11.6 3.4h6v1.8h-6ZM26.6 7h5v1.5h-5ZM33.2 7h5v1.5h-5Z" />
    </>
  ));

// ---------- the scenes ----------
const LAND = [[7, 262, 0], [48, 146, 1.9], [93, 210, .7], [46, 298, 3.1], [4, 128, 2.4], [54, 236, 4.2], [95, 312, 1.3], [51, 62, 3.6]];
const FAR = [[14, 1.5, 0], [31, 1.9, .8], [66, 1.7, .4], [82, 1.6, 1.2], [58, 1.8, .1]];
const STEPS = Array.from({ length: 11 }, (_, i) => i);
/** Where the steps of one of the two cats fall: along the top, round the corner, and down between the two faces. */
const step = (i, side) => {
  const t = i / 10;
  const x = t < 0.5 ? -190 + 340 * t : -20 + 4 * Math.sin((t - 0.5) * 9);
  const y = t < 0.36 ? 60 + 6 * Math.sin(t * 9) : 66 + ((t - 0.36) / 0.64) ** 1.25 * 222;
  const next = t < 0.3 ? 84 : t < 0.5 ? 118 : 180;
  const off = i % 2 ? 5 : -5;
  const turn = ((next - 0) * Math.PI) / 180;
  return { x: side * (x + off * Math.cos(turn)), y: y + off * Math.sin(turn), turn: side * next };
};

export const MORE = {
  planes: (
    <>
      <It x={8} y={26} w={58} tone="cloud" go={run("float", 21, 4, "ease-in-out")}><Cloud /></It>
      <It x={78} y={150} w={74} tone="cloud" go={run("float", 27, 15, "ease-in-out")}><Cloud /></It>
      <It x={-6} y={222} w={66} tone="cloud" go={run("float", 24, 9, "ease-in-out")}><Cloud /></It>
      <It way y={0} w={38} rest="translate3d(46%, 54px, 0) rotate(-9deg)" go={run("plane-a", 21, 1)}><Plane /></It>
      <It way y={0} w={27} rest="translate3d(-30%, 0, 0)" go={run("plane-b", 21, 1)} className="us-sc-back"><Plane /></It>
    </>
  ),
  koi: (
    <>
      {[[90, 92, 64, 0], [47, 306, 40, 3], [4, 196, 48, 5]].map(([x, y, w, late]) => (
        <It key={x} x={x} y={y} w={w} className="us-sc-ring" go={run("ring", 8, late, "ease-out")} />
      ))}
      <It x={-3} y={58} w={48} go={run("bask", 11, 2, "ease-in-out")}><Pad /></It>
      <It x={89} y={272} w={54} go={run("bask", 13, 7, "ease-in-out")}><Pad lotus /></It>
      {[[56, 0, 2, 0], [48, 1, 3.9, 0], [40, 2, 22, 1]].map(([w, tone, late, way]) => (
        <It key={tone} way w={w} tone={tone} className="us-sc-koi" rest={["translate3d(41%, 96px, 0) rotate(52deg)", "translate3d(16%, 66px, 0) rotate(2deg)", "translate3d(74%, 58px, 0) rotate(172deg)"][tone]} go={run(`koi-${way}`, way ? 34 : 30, late)}>
          <Koi spots={SPOTS[tone]} />
        </It>
      ))}
    </>
  ),
  lanterns: (
    <>
      {[[8, 15, 31, 4, 0.7, 250], [90, 17, 33, 21, 0.75, 120], [30, 13, 36, 15, 0.6, 300], [66, 14, 35, 30, 0.65, 290], [96, 22, 28, 9, 0.9, 235], [2, 24, 27, 16, 0.95, 90], [47, 18, 30, 1, 0.8, 288]].map(([x, w, seconds, late, seen, up], i) => (
        <It key={x} x={x} y={330} w={w} tone={i % 3} className="us-sc-lit" rest={`translate3d(0, -${up}px, 0)`} go={run(`lift-${i % 2}`, seconds, late)}>
          <b style={{ opacity: seen }}><Lantern /></b>
        </It>
      ))}
      {/* Two that go up together, on one thread. */}
      <It x="calc(50% - 31px)" y={330} w={62} className="us-sc-two" rest="translate3d(0, -238px, 0)" go={run("lift-0", 34, 20)}>
        {svg("0 0 62 60", <path fill="none" stroke="var(--us-sc-red)" strokeWidth="1.3" strokeLinecap="round" d="M13 36C16 60 40 66 48 46" />)}
        <b className="us-sc-lit" data-tone="0"><Lantern tag /></b>
        <b className="us-sc-lit" data-tone="1"><Lantern tag /></b>
      </It>
    </>
  ),
  rain: (
    <>
      <It x={-5} y={6} w={92} tone="cloud" go={run("float", 26, 3, "ease-in-out")}><Cloud /></It>
      <It x={74} y={-16} w={118} tone="cloud" go={run("float", 31, 18, "ease-in-out")}><Cloud /></It>
      {FAR.map(([x, seconds, late], i) => (
        <It key={x} x={x} y={40 + i * 31} w={1.5} tone="far" className="us-sc-drop" go={run("fall", seconds, late)} />
      ))}
      {LAND.map(([x, y, late], i) => {
        const seconds = 3.2 + (i % 3) * 0.7;
        return (
          <It key={y} x={x} y={y} w={26} className="us-sc-land">
            <b style={{ animation: run("drop", seconds, late) }} />
            <u style={{ animation: run("ripple", seconds, late) }} />
          </It>
        );
      })}
    </>
  ),
  dandelion: (
    <>
      {[[4, 250, 17, 0, 13, 0], [20, 330, 20, 1, 20, 7], [44, 320, 14, 2, 16, 3], [-4, 130, 15, 1, 18, 11], [62, 330, 18, 0, 15, 5], [30, 200, 12, 2, 21, 15], [76, 260, 15, 1, 17, 9], [10, 330, 13, 0, 19, 13]].map(([x, y, w, how, seconds, late]) => (
        <It key={`${x}${y}`} x={x} y={y} w={w} rest={`translate3d(${40 + how * 22}px, ${-60 - how * 34}px, 0) rotate(${14 - how * 9}deg)`} go={run(`seed-${how}`, seconds, late)}><Seed /></It>
      ))}
    </>
  ),
  birds: (
    <>
      <It x={6} y={30} w={72} tone="cloud" go={run("float", 25, 6, "ease-in-out")}><Cloud /></It>
      <It x={80} y={64} w={58} tone="cloud" go={run("float", 29, 16, "ease-in-out")}><Cloud /></It>
      <It x={41} y={176} w={64} tone="cloud" go={run("float", 27, 11, "ease-in-out")}><Cloud /></It>
      {/* Far away, two more. */}
      {[[0, 0], [1, 1.3]].map(([tone, late]) => (
        <It key={tone} way w={15 - tone * 2} tone="far" className="us-sc-far" rest={`translate3d(${44 + tone * 7}%, ${60 - tone * 8}px, 0)`} go={run("far", 24, 13 + late)}>
          {["left", "right"].map((side) => (
            <b key={side} data-side={side}>{svg("0 0 10 6", <path fill="none" stroke="var(--us-sc-far)" strokeWidth="1.7" strokeLinecap="round" d={side === "left" ? "M9.4 4.8C7.4 1.4 4 .6 1 1.8" : "M.6 4.8C2.6 1.4 6 .6 9 1.8"} />)}</b>
          ))}
        </It>
      ))}
    </>
  ),
  paws: (
    <>
      {[1, -1].flatMap((side) =>
        STEPS.map((i) => {
          const at = step(i, side);
          return (
            <It key={`${side}${i}`} x={`calc(50% + ${(at.x - (side > 0 ? 7 : 6)).toFixed(1)}px)`} y={Math.round(at.y)} w={side > 0 ? 14 : 12} tone={side > 0 ? 0 : 1} className="us-sc-paw" go={`us-sc-paw 18s linear ${(i * 0.42 + (side > 0 ? 0 : 0.21) - 1).toFixed(2)}s infinite backwards`}>
              <b style={{ rotate: `${at.turn}deg` }}><Paw /></b>
            </It>
          );
        }),
      )}
    </>
  ),
  planets: (
    <>
      <It x="calc(50% - 170px)" y={34} w={340} className="us-sc-orbit">{svg("0 0 340 300", <path fill="none" stroke="var(--us-sc-line)" strokeWidth="1.2" strokeLinecap="round" strokeDasharray=".1 7" d="M8 132C70 20 250-24 326 62S236 268 146 284" />)}</It>
      {[[5, 52, 9, 3.8], [30, 26, 7, 0], [57, 62, 11, 4.6], [93, 44, 8, 0], [70, 18, 9, 5.2], [3, 200, 8, 0], [50, 128, 8, 4.2], [95, 292, 10, 3.6], [46, 310, 7, 0]].map(([x, y, w, blink], i) => (
        <It key={x} x={x} y={y} w={w} go={blink ? run("glimmer", blink, i * 0.7, "ease-in-out") : undefined}><Star /></It>
      ))}
      <It x="calc(50% - 224px)" y={176} w={86} tone="0" className="us-sc-ringed" go={run("float", 26, 5, "ease-in-out")}><Ringed /></It>
      <It x="calc(50% - 24px)" y={56} w={40} tone="1" className="us-sc-small" go={run("float", 22, 15, "ease-in-out")}>
        <Little />
        <b className="us-sc-moon"><u /></b>
      </It>
      <It x="calc(50% + 172px)" y={214} w={30} tone="2" className="us-sc-small" go={run("float", 24, 2, "ease-in-out")}><Little /></It>
    </>
  ),
  jellyfish: (
    <>
      {[[46, 330, 40, 26, 9, 2.8, 0, 254], [3, 340, 30, 31, 22, 2.4, 1, 220], [87, 345, 34, 29, 3, 2.6, 2, 262], [55, 340, 22, 35, 27, 2.2, 1, 288]].map(([x, y, w, seconds, late, pulse, tone, up]) => (
        <It key={x} x={x} y={y} w={w} tone={tone} rest={`translate3d(0, -${up}px, 0)`} go={run(`lift-${tone % 2}`, seconds, late)}><Jelly pulse={pulse} /></It>
      ))}
      {[[24, 5, 15, 2, 270], [70, 6, 18, 11, 280], [94, 4, 16, 7, 300], [8, 4, 17, 12, 60], [51, 5, 14, 5, 130], [38, 4, 19, 16, 300]].map(([x, w, seconds, late, up]) => (
        <It key={x} x={x} y={330} w={w} className="us-sc-air" rest={`translate3d(0, -${up}px, 0)`} go={run("lift-1", seconds, late)} />
      ))}
    </>
  ),
  ghosts: (
    <>
      <It x="calc(50% - 121px)" y={122} w={42} rest="translate3d(-40px, -56px, 0) rotate(-26deg)" go={run("peek-a", 15, 1, "ease-in-out")}><Ghost look={run("eyes", 15, 1)} /></It>
      <It x="calc(50% + 78px)" y={122} w={36} rest="translate3d(0, 0, 0)" go={run("peek-b", 17, 9, "ease-in-out")}><Ghost look={run("eyes", 17, 9)} /></It>
      <It x="calc(50% - 17px)" y={250} w={34} rest="translate3d(0, -146px, 0)" go={run("stroll", 23, 5)}><Ghost shy /></It>
      {[[4, 44, 5, 4], [90, 60, 6, 5], [60, 40, 4, 0], [2, 250, 5, 4.6], [95, 214, 4, 0], [48, 292, 5, 3.8]].map(([x, y, w, blink], i) => (
        <It key={x} x={x} y={y} w={w} className="us-sc-mote" go={blink ? run("glimmer", blink, i * 0.8, "ease-in-out") : undefined} />
      ))}
    </>
  ),
};

/** What sits on the edge of the card: some of it only came to rest there, some of it lives there. */
export const MORE_SETTLED = {
  planes: <i className="us-sc-still" style={{ left: 32, bottom: 0, width: 31, rotate: "9deg" }}><Plane trail={false} /></i>,
  koi: <i className="us-sc-still us-sc-floats" style={{ left: 30, bottom: -10, width: 40 }}><Pad lotus /></i>,
  lanterns: <i className="us-sc-still us-sc-lit" data-tone="0" style={{ left: 167, bottom: -1, width: 20 }}><Lantern tag /></i>,
  rain: (
    <>
      <i className="us-sc-still" style={{ left: 153, bottom: -5, width: 48, rotate: "44deg" }}><Umbrella /></i> {/* (put down open: it rests on its rim and its handle) */}
      <i className="us-sc-still" style={{ left: 34, bottom: 0, width: 41 }}><Boots /></i>
    </>
  ),
  dandelion: (
    <>
      <i className="us-sc-still us-sc-sways" style={{ left: 164, bottom: -3, width: 33 }}><Clock /></i>
      <i className="us-sc-still us-sc-sways" style={{ left: 192, bottom: -3, width: 24, animationDelay: "-2.3s" }}><Clock bald /></i>
      {[0, 1].map((i) => (
        <i key={i} className="us-sc-still us-sc-leaves" style={{ left: 200, bottom: 34, width: 13, animationDelay: `${i * 6.5 + 2}s` }}><Seed /></i>
      ))}
    </>
  ),
  birds: (
    <>
      {[0, 1].map((tone) => (
        <i key={tone} className="us-sc-still us-sc-bird" data-tone={tone} style={{ left: tone ? 182 : 143, bottom: -1, width: tone ? 27 : 30, animation: run(`bird-${tone}`, 24, tone ? 0.4 : 1) }}>
          <b className="us-sc-bird__turn"><Bird life={{ fold: run("fold", 24, tone ? 0.4 : 1), beat: run("beat", 24, tone ? 0.4 : 1) }} /></b>
        </i>
      ))}
      <i className="us-sc-still us-sc-says" style={{ left: 171, bottom: 27, width: 13, animation: run("says", 24, 1) }}><SmallHeart /></i>
    </>
  ),
  paws: <i className="us-sc-still us-sc-cat" style={{ left: 153, bottom: -1, width: 48 }}><TwoCats /></i>,
  planets: <i className="us-sc-still us-sc-rocket" style={{ left: 166, bottom: -1, width: 22 }}><Rocket /></i>,
  jellyfish: <i className="us-sc-still" data-tone="0" style={{ left: 38, bottom: -4, width: 27, rotate: "-9deg" }}><Starfish /></i>,
  ghosts: <i className="us-sc-still us-sc-boo" style={{ right: 58, bottom: -11, width: 28 }}><Ghost look={run("eyes", 16, 0)} /></i>,
};

/** The same things, large and still, to choose a scene by (a card of 119 by 78, as the picker draws it). */
const At = ({ x, y, w, turn = 0, tone, className = "", children }) => (
  <i className={`us-sc-it ${className}`} data-tone={tone} style={{ left: `${x}%`, top: `${y}%`, width: w, ...(turn ? { rotate: `${turn}deg` } : {}) }}>
    {children}
  </i>
);
export const MORE_SAMPLES = {
  planes: (
    <>
      <At x={-7} y={14} w={44} tone="cloud"><Cloud /></At>
      <At x={66} y={62} w={50} tone="cloud"><Cloud /></At>
      <At x={44} y={22} w={44} turn={-14}><Plane /></At>
    </>
  ),
  koi: (
    <>
      <At x={82} y={-6} w={34}><Pad /></At>
      <At x={13} y={22} w={52} turn={24} tone="0" className="us-sc-koi"><Koi spots={SPOTS[0]} /></At>
      <At x={48} y={56} w={44} turn={204} tone="1" className="us-sc-koi"><Koi spots={SPOTS[1]} /></At>
    </>
  ),
  lanterns: (
    <>
      <At x={38} y={16} w={25} tone="0" className="us-sc-lit"><Lantern tag /></At>
      <At x={72} y={40} w={18} tone="1" className="us-sc-lit"><Lantern /></At>
      <At x={14} y={46} w={14} tone="2" className="us-sc-lit"><Lantern /></At>
      <At x={60} y={8} w={9} tone="1" className="us-sc-lit"><Lantern /></At>
    </>
  ),
  rain: (
    <>
      <At x={32} y={24} w={42} turn={-8}><Umbrella /></At>
      {[[12, 12], [22, 52], [78, 14], [88, 48], [8, 70], [50, 4], [70, 66]].map(([x, y]) => <At key={x} x={x} y={y} w={1.8} tone="far" className="us-sc-drop" />)}
    </>
  ),
  dandelion: (
    <>
      <At x={12} y={26} w={34}><Clock /></At>
      <At x={50} y={38} w={14} turn={24}><Seed /></At>
      <At x={68} y={14} w={17} turn={34}><Seed /></At>
      <At x={82} y={52} w={11} turn={12}><Seed /></At>
    </>
  ),
  birds: (
    <>
      <At x={62} y={8} w={42} tone="cloud"><Cloud /></At>
      <At x={18} y={46} w={33} tone="0" className="us-sc-bird"><Bird /></At>
      <At x={54} y={48} w={30} tone="1" className="us-sc-bird us-sc-back"><Bird /></At>
      <At x={44.5} y={24} w={13}><SmallHeart /></At>
      <At x={0} y={83} w="100%" className="us-sc-perch" />
    </>
  ),
  paws: (
    <>
      {[[8, 62, 62], [22, 34, 52], [40, 46, 72], [56, 18, 62], [74, 30, 78]].map(([x, y, turn]) => <At key={x} x={x} y={y} w={19} turn={turn} tone="0"><Paw /></At>)}
    </>
  ),
  planets: (
    <>
      <At x={12} y={24} w={64} tone="0" className="us-sc-ringed"><Ringed /></At>
      <At x={74} y={14} w={20} tone="1" className="us-sc-small"><Little /></At>
      {[[8, 12, 9], [64, 66, 11], [88, 60, 8], [48, 8, 7]].map(([x, y, w]) => <At key={x} x={x} y={y} w={w}><Star /></At>)}
    </>
  ),
  jellyfish: (
    <>
      <At x={18} y={16} w={34} tone="0"><Jelly /></At>
      <At x={62} y={34} w={24} tone="1"><Jelly /></At>
      <At x={56} y={14} w={5} className="us-sc-air" />
      <At x={88} y={24} w={4} className="us-sc-air" />
    </>
  ),
  ghosts: (
    <>
      <At x={22} y={22} w={36} turn={-6}><Ghost /></At>
      <At x={62} y={42} w={26} turn={8}><Ghost shy /></At>
    </>
  ),
};
