// The countdown's designs (round 6; list.js names them). Each is drawn from the same few facts: `left` { days, hours, minutes,
// seconds }, `share` (0 to 1, how much of the wait is over) and `soon` (it's less than a day). The numbers are the point: they
// stand still and roll (Roll.jsx); round them is one thing that tells how far the wait is, and one or two that live. The
// clock itself, and that nothing runs off the screen, is ApartCard.jsx.
import { memo, useState } from "react";
import Roll from "../../../../shared/Roll.jsx";
import { countOf } from "./list.js";
import "./counts.css";

const WORDS = { days: ["day", "days"], hours: ["hour", "hours"], minutes: ["min", "min"], seconds: ["sec", "sec"] };
const word = (left, of) => WORDS[of][left[of] === 1 ? 0 : 1];
const REST = ["hours", "minutes", "seconds"];

const Unit = ({ left, of }) => (
  <span className={`mc-u mc-u--${of}`}>
    <b><Roll value={left[of]} pad={of === "days" ? 1 : 2} /></b>
    <small>{word(left, of)}</small>
  </span>
);
const Rest = ({ left }) => <span className="mc-rest">{REST.map((of) => <Unit key={of} left={left} of={of} />)}</span>;
const HEART = "M0 7.600S-9 2.400-9-3.300A4.700 4.700 0 0 1 0-5.400 4.700 4.700 0 0 1 9-3.300C9 2.400 0 7.600 0 7.600Z";
const Art = ({ h, children, ...rest }) => (
  <svg className="mc-art" viewBox={`0 0 320 ${h}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true" {...rest}>{children}</svg>
);
const lit = (share, n) => Math.min(n, Math.floor(share * n + 0.0001));

// ---------- quiet ----------

/** A hairline that closes round the days; a heart rides at its end. */
const Ring = ({ left, share }) => (
  <>
    <span className="mc-ring">
      <svg viewBox="-54 -54 108 108" aria-hidden="true">
        <circle r="48" className="mc-ring__all" />
        <circle r="48" className="mc-ring__gone" pathLength="1" strokeDasharray={`${share} 2`} transform="rotate(-90)" />
        <g transform={`rotate(${share * 360}) translate(0 -48) rotate(${-share * 360}) scale(.82)`}><path d={HEART} className="mc-ring__heart" /></g>
      </svg>
      <Unit left={left} of="days" />
    </span>
    <Rest left={left} />
  </>
);

/** Letters of a book, and one line that a heart walks along. */
const Serif = ({ left, share }) => (
  <>
    <span className="mc-serif__days"><b><Roll value={left.days} /></b><em>{word(left, "days")}</em></span>
    <span className="mc-serif__rest">
      {REST.map((of) => <span key={of}><b><Roll value={left[of]} pad={of === "hours" ? 1 : 2} /></b> {word(left, of)}</span>)}
    </span>
    <span className="mc-serif__line" style={{ "--mc-p": share }}>
      <i /><span><svg width="14" height="13" viewBox="-10 -8.500 20 17" aria-hidden="true"><path d={HEART} /></svg></span>
    </span>
  </>
);

/** Four smooth stones; the first one fills, as the wait goes by. */
const Pebbles = ({ left, share }) => (
  <>
    {["days", ...REST].map((of, i) => (
      <span key={of} className="mc-pebble" data-at={i}>
        {of === "days" && <i style={{ transform: `translateY(${((1 - share) * 100).toFixed(1)}%)` }} />}
        <Unit left={left} of={of} />
      </span>
    ))}
  </>
);

/** A ticket for two; a hole is punched for every tenth of the wait, the last one is a heart. */
const Ticket = ({ left, share }) => (
  <>
    <span className="mc-ticket__stub"><Unit left={left} of="days" /></span>
    <span className="mc-ticket__body">
      <span className="mc-ticket__words">admit two <i /></span>
      <Rest left={left} />
      <svg className="mc-ticket__holes" viewBox="0 0 182 14" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => {
          const on = i < lit(share, 10), last = i === lit(share, 10) - 1;
          const at = `translate(${8 + i * 18.4} 7)`;
          return <g key={i} transform={at}>{i === 9 ? <path d={HEART} transform="scale(.72)" data-on={on || undefined} /> : <circle r="4.300" data-on={on || undefined} className={last ? "mc-punch" : undefined} />}</g>;
        })}
      </svg>
    </span>
  </>
);

const WOBBLE = "M4 13c14-5 22 3 38 1s22-6 40-3 26 5 44 2 24-5 42-2 28 5 46 1 20-4 34-2";
/** A page out of a notebook: the line to the heart is still being drawn. */
const Pencil = ({ left, share }) => (
  <>
    <span className="mc-pencil__holes" aria-hidden="true" />
    <span className="mc-pencil__row"><Unit left={left} of="days" /><Rest left={left} /></span>
    <svg className="mc-pencil__line" viewBox="0 0 276 26" aria-hidden="true">
      <path d={WOBBLE} pathLength="1" className="mc-pencil__faint" />
      <path d={WOBBLE} pathLength="1" className="mc-pencil__drawn" strokeDasharray={`${share} 2`} />
      <path d="M263 20c-5-3.500-9-6.500-9-10.500 0-5.500 7-6 9-1.500 2-4.500 9-4 9 1.500 0 4-4.500 7-9 10.500Z" className="mc-pencil__heart" />
      <g className="mc-go" style={{ transform: `translate(${(4 + share * 244).toFixed(1)}px, 12px)` }}>
        <g className="mc-scribble">
          <path d="M0 0 3-7 20-24l6 5.500L9-2Z" fill="#f4b740" stroke="#5a3a22" strokeWidth="1.300" strokeLinejoin="round" />
          <path d="M0 0 3-7l6 5Z" fill="#fbe3bd" stroke="#5a3a22" strokeWidth="1.300" strokeLinejoin="round" />
          <path d="m0 0 1.200-2.800L3.500-1Z" fill="#3b2a33" />
          <path d="m17-21 6 5.500 3-3L20-24Z" fill="#ef8f9d" stroke="#5a3a22" strokeWidth="1.300" strokeLinejoin="round" />
        </g>
      </g>
    </svg>
  </>
);

/** Red thread on linen: a cross for every bit of the wait, the needle where they are. */
const Linen = ({ left, share }) => {
  const n = 17, at = share * n;
  return (
    <>
      <span className="mc-linen__seam" aria-hidden="true" />
      <span className="mc-linen__row"><Unit left={left} of="days" /><Rest left={left} /></span>
      <svg className="mc-linen__line" viewBox="0 0 270 24" aria-hidden="true">
        {Array.from({ length: n }, (_, i) => <path key={i} d={`M${6 + i * 14} 8l8 8m0-8-8 8`} data-on={i < lit(share, n) || undefined} />)}
        <path className="mc-linen__heart" d="M251 9h.010M254 6h.010M260 6h.010M263 9h.010M257 9h.010M254 12h.010M260 12h.010M257 15h.010M254 9h.010M260 9h.010M257 12h.010" />
        <g className="mc-go" style={{ transform: `translate(${(8 + at * 14).toFixed(1)}px, 14px)` }}>
          <g className="mc-needle">
            <path d="M0 0c3-6 9-3 13-7" className="mc-linen__thread" />
            <path d="M10-3 27-17c1.500-1 2.500 0 1.500 1.500Z" fill="#c9ced8" stroke="#6d7384" strokeWidth=".9" strokeLinejoin="round" />
          </g>
        </g>
      </svg>
    </>
  );
};

const BEADS = ["ruby", "butter", "sky", "blush", "mint"];
const Digits = ({ value, pad = 1 }) => Array.from(String(value).padStart(pad, "0")).map((d, i, all) => <span key={all.length - i} className="mc-bead mc-bead--word" data-lean={(all.length - i) % 3}>{d}</span>);
/** Letter beads on a string, the way one makes them for somebody. */
const Beads = ({ left, share }) => {
  const on = lit(share, 10);
  const side = (from) => Array.from({ length: 5 }, (_, i) => <i key={i} className="mc-bead" data-c={from + i < on ? BEADS[(from + i) % 5] : "none"} />);
  return (
    <>
      <span className="mc-string mc-string--days">{side(0)}<Digits value={left.days} /><svg width="22" height="20" viewBox="-11 -9.500 22 19" aria-hidden="true"><path d={HEART} /></svg>{side(5)}</span>
      <small className="mc-beads__days">{word(left, "days")}</small>
      <span className="mc-string">
        {REST.map((of) => <span key={of} className="mc-beads__unit"><span><Digits value={left[of]} pad={2} /></span><small>{word(left, of)}</small></span>)}
      </span>
    </>
  );
};

// ---------- alive ----------

/** One leaf of a station's board: the old number falls, the new one comes down after it. */
const Flap = ({ d }) => {
  const [pair, setPair] = useState([d, d]);
  if (pair[1] !== d) setPair([pair[1], d]);
  const [was, now] = pair;
  return (
    <span className="mc-flap">
      <i>{now}</i>
      {was !== now && <span key={now} className="mc-flap__turn"><i data-part="under">{was}</i><i data-part="over">{was}</i><i data-part="next">{now}</i></span>}
    </span>
  );
};
const Flaps = ({ left, of }) => {
  const text = String(left[of]).padStart(of === "days" ? 1 : 2, "0");
  return (
    <span className="mc-flaps">
      <span>{Array.from(text).map((d, i) => <Flap key={text.length - i} d={d} />)}</span>
      <small>{word(left, of)}</small>
    </span>
  );
};
const Train = ({ left, share }) => (
  <>
    <Art h={142}>
      <path d="M0 104c40-18 74-14 112-2s70 6 104-6 74-12 104 2v44H0Z" fill="var(--mc-far)" />
      <path d="M0 116c50-10 96-6 150-3s110-7 170 0v29H0Z" fill="var(--mc-near)" />
      <path d="M0 133.500h320" stroke="var(--mc-rail)" strokeWidth="2" />
      <path d="M4 137h312" stroke="var(--mc-sleeper)" strokeWidth="3.500" strokeDasharray="6 7" />
      <g transform="translate(262 133)" stroke="var(--mc-line)" strokeWidth="1.500" strokeLinejoin="round">
        <path d="M-12 0h58v-5h-58Z" fill="#b99a84" />
        <path d="M0-5h34v-24H0Z" fill="#fff1dc" />
        <path d="M-6-28 5-41h24l11 13Z" fill="#d6304f" />
        <path d="M13-5v-12a4.500 4.500 0 0 1 9 0v12Z" fill="#8a4a3a" />
        <path d="M4-22h6v7H4ZM25-22h6v7h-6Z" fill="#ffd98a" />
        <path d="M17-41v-13" fill="none" />
        <g className="mc-flag"><path d="M17-54c5-2.500 8 2 14 0v9c-6 2-9-2.500-14 0Z" fill="#fff7ef" /><path d={HEART} transform="translate(24 -49) scale(.34)" fill="#d6304f" stroke="none" /></g>
      </g>
      <g className="mc-go" style={{ transform: `translate(${(4 + share * 182).toFixed(1)}px, 133px)` }}>
        <g className="mc-chug" stroke="var(--mc-line)" strokeWidth="1.500" strokeLinejoin="round">
          <g fill="#fff" stroke="none" className="mc-steam">{[0, 1, 2].map((i) => <circle key={i} cx="55" cy="-33" r={4 + i} style={{ animationDelay: `${i * -1.100}s` }} />)}</g>
          <path d="M1-5h23v-15H1Z" fill="#f3b85a" /><path d="M-1-20h27v-3H-1Z" fill="#fff1dc" />
          <path d="M4-17h7v6H4ZM14-17h7v6h-7Z" fill="#fff7e4" />
          <path d="M24-6h5" fill="none" />
          <path d="M29-5h34v-11c0-3-2-4-4-4H45v-7H29Z" fill="#d6304f" /><path d="M27-27h20v-3H27Z" fill="#fff1dc" />
          <path d="M33-23h8v7h-8Z" fill="#fff7e4" /><path d="M52-20h6v-9h-6Z" fill="#6a2136" /><path d="M50.500-29h9v-3h-9Z" fill="#fff1dc" />
          <path d="m63-5 5 3v2h-5Z" fill="#6a2136" />
          <path d={HEART} transform="translate(53 -12.500) scale(.36)" fill="#fff1dc" stroke="none" />
          <g fill="#4a3550">{[6, 18, 35, 46, 57].map((x) => <circle key={x} cx={x} cy="-3.600" r="3.600" />)}</g>
        </g>
      </g>
    </Art>
    <span className="mc-board">{["days", ...REST].map((of) => <Flaps key={of} left={left} of={of} />)}</span>
  </>
);

const Snail = ({ shell, ring, line = "#6b4030" }) => (
  <g stroke={line} strokeWidth="1.600" strokeLinejoin="round" strokeLinecap="round">
    <path d="M18-20c-1-4-2-7-3-10M24-20c1-4 2.500-6 4.500-9" fill="none" />
    <circle cx="14.700" cy="-31" r="2" fill={line} /><circle cx="29" cy="-30" r="2" fill={line} />
    <path d="M-31 0c7-1 11-5 17-6h22c6-1 6-7 7-12 1-6 12-6 12 1C27-7 22 0 12 0Z" fill="#f8dcb2" />
    <path d="M-20-16a16 16 0 1 1 32 0c0 5-2 9-5 11h-22c-3-2-5-6-5-11Z" fill={shell} />
    <path d="M-2-14c-3 1-5-1-5-4 0-4 4-6 8-5 5 1 7 5 6 9-1 5-6 8-11 7" fill="none" stroke={ring} strokeWidth="2.400" />
    <path d="M22-12.500c1.300 1.200 2.800 1 3.600-.4" fill="none" /><circle cx="19.500" cy="-12" r="1.700" fill="#f3a08f" stroke="none" />
  </g>
);
/** They take their time, but they're on their way. */
const Snails = ({ left, share }) => {
  const off = 30 + (1 - share) * 92;
  return (
    <>
      <Art h={140}>
        <path d="M0 112c54-13 104-9 160-6s108-7 160 2v32H0Z" fill="var(--mc-near)" />
        <g fill="none" stroke="var(--mc-blade)" strokeWidth="2.200" strokeLinecap="round">
          {[14, 64, 118, 204, 262, 304].map((x, i) => <path key={x} d={`M${x} ${127 + (i % 3) * 3}c0-5-1-8-3-10m3 10c0-6 1-8 4-11m-4 11c1-3 4-5 7-5`} />)}
        </g>
        <g transform="translate(160 118)" className="mc-sway">
          <path d="M0 0c1-8 0-14 0-19" fill="none" stroke="var(--mc-blade)" strokeWidth="2.600" strokeLinecap="round" />
          <path d="M0-5c-5 0-8-3-9-7 5 0 9 2 9 7Z" fill="var(--mc-blade)" />
          <path d={HEART} transform="translate(0 -27)" fill="#d6304f" stroke="#8c1b36" strokeWidth="1.400" />
          <path d="M-5.500-29.500c.6-1.800 2-2.400 3.400-2" fill="none" stroke="#ffb7bd" strokeWidth="1.600" strokeLinecap="round" />
        </g>
        <g className="mc-go" style={{ transform: `translate(${(160 - off).toFixed(1)}px, 122px)` }}><g className="mc-crawl"><Snail shell="#e0506a" ring="#a52443" /></g></g>
        <g className="mc-go" style={{ transform: `translate(${(160 + off).toFixed(1)}px, 122px) scaleX(-1)` }}><g className="mc-crawl" data-late=""><Snail shell="#a99be0" ring="#6f5fb4" /></g></g>
      </Art>
      <span className="mc-top"><Unit left={left} of="days" /><Rest left={left} /></span>
    </>
  );
};

const STAR = "M0-6.200c1 0 1.500 3 2.400 3.700s3.700.3 4 1.300-2.200 2.400-2.500 3.500.9 3.500 0 4.100S1 5 0 5s-3 2-3.900 1.400.3-3 0-4.100-2.900-2.500-2.500-3.500 3.100-.6 4-1.300S-1-6.200 0-6.200Z";
const STARS = Array.from({ length: 30 }, (_, i) => {
  const row = Math.floor(i / 5), at = i % 5;
  return [34 + at * 12.600 + (row % 2 ? 5 : 0) + ((i * 7) % 3) - 1, 113 - row * 11 - ((i * 5) % 3), (i * 47) % 72, ["#f6c453", "#f08a9a", "#8fc4e8", "#fbe3a2", "#b7a6ea"][(i * 3 + row) % 5]];
});
/** A folded star for every bit that's behind them; one more falls in as a minute ends. */
const Jar = ({ left, share }) => {
  const n = Math.max(1, lit(share, 30));
  return (
    <>
      <Art h={136} style={{ width: "auto" }} preserveAspectRatio="xMinYMax meet">
        <path d="M0 122h320v14H0Z" fill="var(--mc-shelf)" /><path d="M0 122h320" stroke="var(--mc-line)" strokeWidth="1.500" opacity=".5" />
        <path d="M24 42c-3 3-5 6-5 11v58c0 6 4 10 10 10h62c6 0 10-4 10-10V53c0-5-2-8-5-11Z" fill="var(--mc-glass)" />
        {STARS.slice(0, n).map(([x, y, turn, tone], i) => (
          <path key={i} d={STAR} transform={`translate(${x} ${y}) rotate(${turn}) scale(.98)`} fill={tone} stroke="#6b4030" strokeWidth=".9" strokeLinejoin="round" />
        ))}
        <g key={left.minutes} className="mc-drop"><path d={STAR} transform="translate(60 100)" fill="#f6c453" stroke="#6b4030" strokeWidth=".9" /></g>
        <path d="M24 42c-3 3-5 6-5 11v58c0 6 4 10 10 10h62c6 0 10-4 10-10V53c0-5-2-8-5-11Z" fill="none" stroke="var(--mc-line)" strokeWidth="1.800" />
        <path d="M22 36h76v7H22Z" fill="var(--mc-glass)" stroke="var(--mc-line)" strokeWidth="1.800" strokeLinejoin="round" />
        <path d="M30 24h60l-3 12H33Z" fill="#d9a066" stroke="#6b4030" strokeWidth="1.600" strokeLinejoin="round" /><path d="M40 28h9M58 31h7M72 28h6" stroke="#a8703c" strokeWidth="1.600" strokeLinecap="round" />
        <path d="M27 58v30M27 95v6" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".85" />
        <g className="mc-sway mc-sway--tag"><path d="M88 43c4 3 6 6 7 9" fill="none" stroke="#d6304f" strokeWidth="1.500" /><path d="M89 53l12-2 4 16-13 3Z" fill="#fff4dc" stroke="#6b4030" strokeWidth="1.300" strokeLinejoin="round" /><path d={HEART} transform="translate(97.500 61) rotate(-10) scale(.42)" fill="#d6304f" /></g>
        <g className="mc-twinkle" fill="#f6c453"><path d="M110 40c.6 4 1.500 5 5.500 5.500-4 .6-5 1.500-5.500 5.500-.6-4-1.500-5-5.500-5.500 4-.6 5-1.500 5.500-5.500Z" /></g>
      </Art>
      <span className="mc-side"><Unit left={left} of="days" /><Rest left={left} /></span>
    </>
  );
};

const Reel = ({ x, tape }) => (
  <g transform={`translate(${x} 97)`}>
    <circle r={(11.500 + tape * 7).toFixed(1)} fill="#7a4a60" />
    <g className="mc-spin"><circle r="9" fill="#fff6e6" /><path d="M0-9V-4.700M7.800-4.500 4.100-2.400M7.800 4.500 4.100 2.400M0 9V4.700M-7.800 4.500l3.700-2.100M-7.800-4.500l3.700 2.100" stroke="#4a2336" strokeWidth="2.400" /></g>
  </g>
);
/** Side a is the wait: it winds from one reel onto the other. */
const Tape = ({ left, share }) => (
  <>
    <Art h={152} preserveAspectRatio="none">
      <path d="M10 1h300a9 9 0 0 1 9 9v132a9 9 0 0 1-9 9H10a9 9 0 0 1-9-9V10a9 9 0 0 1 9-9Z" fill="var(--mc-shell)" />
      <path d="M21 9h278a7 7 0 0 1 7 7v104a7 7 0 0 1-7 7H21a7 7 0 0 1-7-7V16a7 7 0 0 1 7-7Z" fill="#fff6e6" />
      <path d="M14 83h292v10H14Z" fill="#f3b85a" /><path d="M14 93h292v10H14Z" fill="#ee8a6b" /><path d="M14 103h292v10H14Z" fill="#d6304f" />
      <path d="M72 151l8-17h160l8 17Z" fill="var(--mc-deep)" />
    </Art>
    <Art h={152} preserveAspectRatio="xMidYMid meet">
      <path d="M100 77h120a20 20 0 0 1 0 40H100a20 20 0 0 1 0-40Z" fill="#4a2336" />
      <path d="M136 84h48v26h-48Z" fill="#6d3d52" />
      <Reel x={104} tape={1 - share} /><Reel x={216} tape={share} />
      <path d="M142 104c7-13 17-17 33-17" stroke="#fff" strokeWidth="4.500" opacity=".16" fill="none" />
      <g fill="#fff6e6" opacity=".85"><circle cx="106" cy="143" r="2.800" /><circle cx="214" cy="143" r="2.800" /></g>
    </Art>
    <span className="mc-tape__row"><Unit left={left} of="days" /><Rest left={left} /></span>
  </>
);

const PETALS = 8;
/** It opens petal by petal, and it's in full bloom on the day. */
const Flower = ({ left, share }) => {
  const open = 0.6 + share * (PETALS - 0.6);
  return (
    <>
      <Art h={140} preserveAspectRatio="xMaxYMax meet" style={{ left: "auto" }}>
        <path d="M0 122h320v18H0Z" fill="var(--mc-shelf)" /><path d="M0 122h320" stroke="var(--mc-line)" strokeWidth="1.500" opacity=".45" />
        <g transform="translate(262 122)">
          <g className="mc-sway">
            <path d="M0-24c-2-16 3-26 0-44" fill="none" stroke="#5f9a63" strokeWidth="4" strokeLinecap="round" />
            <path d="M0-34c-13 2-20-4-23-13 12-1 21 3 23 13ZM1-44c11 0 17-6 19-14-11 0-18 5-19 14Z" fill="#7db87c" stroke="#3f7347" strokeWidth="1.400" strokeLinejoin="round" />
            <g transform="translate(0 -78)">
              {Array.from({ length: PETALS }, (_, i) => {
                const mine = Math.max(0, Math.min(1, open - ((i * 3) % PETALS)));
                return <g key={i} transform={`rotate(${(i * 360) / PETALS})`}><path d="M0-6c-9-5-12-17-6-24 3-3 9-3 12 0 6 7 3 19-6 24Z" className="mc-petal" style={{ transform: `scale(${(0.2 + mine * 0.8).toFixed(3)})` }} fill={i % 2 ? "#f492a2" : "#ee7288"} stroke="#a52b4a" strokeWidth="1.400" strokeLinejoin="round" /></g>;
              })}
              {share < 0.12 && <path d="M-9 7C-15-3-9-15 0-20 9-15 15-3 9 7Z" fill="#7db87c" stroke="#3f7347" strokeWidth="1.400" strokeLinejoin="round" />}
              {share >= 0.12 && <><circle r="9.500" fill="#f8c95a" stroke="#a8703c" strokeWidth="1.400" /><path d="M-3.500-1h.010M3.500-1h.010" stroke="#6b4030" strokeWidth="2.600" strokeLinecap="round" /><path d="M-2.500 2.500c1.500 1.600 3.500 1.600 5 0" fill="none" stroke="#6b4030" strokeWidth="1.400" strokeLinecap="round" /></>}
            </g>
          </g>
          <path d="M-21-24h42l-5 24h-32Z" fill="#e08a5b" stroke="#7c3f26" strokeWidth="1.600" strokeLinejoin="round" /><path d="M-24-31h48v9h-48Z" fill="#eda274" stroke="#7c3f26" strokeWidth="1.600" strokeLinejoin="round" />
          <path d={HEART} transform="translate(0 -11) scale(.5)" fill="#fff1dc" />
        </g>
        <g className="mc-visit"><g className="mc-wings" fill="#8fb8ec" stroke="#3f5f98" strokeWidth="1.200" strokeLinejoin="round"><path d="M0 0c-3-8-11-9-11-3 0 4 5 5 11 3ZM0 0c-5 0-9 3-7 6 2 2 6-1 7-6Z" /><path d="M0 0c3-8 11-9 11-3 0 4-5 5-11 3ZM0 0c5 0 9 3 7 6-2 2-6-1-7-6Z" /></g></g>
      </Art>
      <span className="mc-side"><Unit left={left} of="days" /><Rest left={left} /></span>
    </>
  );
};

/** The part of the moon that's lit: from a thin new one to the full one. */
const moonPath = (r, lit) => {
  const k = (1 - 2 * lit) * r;
  return `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${Math.abs(k).toFixed(2)} ${r} 0 0 ${k > 0 ? 0 : 1} 0 ${-r}Z`;
};
const RoofCat = ({ tone, ...rest }) => (
  <g {...rest}>
    <path className="mc-tail" d="M-8-3c-9 1-11-6-7-10" fill="none" stroke={tone} strokeWidth="3.600" strokeLinecap="round" />
    <path d="M-9 1c-1-9 2-14 6-17-2-3-2-6-1-12l5 4h5l5-4c1 6 1 9-2 12 3 4 4 9 3 17Z" fill={tone} />
  </g>
);
/** Two cats on a roof, and the moon that's full the night they meet. */
const Moon = ({ left, share }) => (
  <>
    <Art h={136}>
      <g fill="#fff6d8">{[[24, 22, 1.300], [70, 44, 1], [132, 16, 1.200], [176, 34, 1], [196, 12, 1.400], [306, 20, 1.200], [298, 66, 1], [12, 70, 1]].map(([x, y, r], i) => <circle key={x} cx={x} cy={y} r={r} className={i % 3 ? undefined : "mc-twinkle"} />)}</g>
      <g transform="translate(250 44)"><circle r="40" fill="#fff0bf" opacity=".08" /><circle r="26" fill="#3d3a6e" /><path d={moonPath(26, 0.04 + share * 0.96)} fill="#ffeab0" /><g fill="#eecf86" opacity=".55">{share > 0.4 && <path d="M10-13a4 4 0 1 1-.010 0ZM13 5a3 3 0 1 1-.010 0Z" />}{share > 0.7 && <circle cx="-9" cy="4" r="4.500" />}</g></g>
      <path d="M96 136 236 100l84 21v15Z" fill="#1a1838" /><path d="M96 136 236 100l84 21" fill="none" stroke="#4d4888" strokeWidth="2.500" strokeLinejoin="round" />
      <path d="M284 112v-20h13v23Z" fill="#1a1838" /><path d="M281 92h19v-4h-19Z" fill="#4d4888" />
      <RoofCat tone="#0f0d26" transform="translate(218 104.500) rotate(-4)" /><RoofCat tone="#0f0d26" transform="translate(250 104.500) scale(-1 1) rotate(-4)" />
      <path d={HEART} transform="translate(234 74) scale(.42)" fill="#f2788c" className="mc-float" />
    </Art>
    <span className="mc-side"><Unit left={left} of="days" /><Rest left={left} /></span>
  </>
);

/** It lies on the clock and minds the seconds with its tail; the wool is what's left of the wait. */
const Cat = ({ left, share }) => (
  <>
    <span className="mc-cat__box"><Unit left={left} of="days" /><Rest left={left} />
      <span className="mc-cat__wool" style={{ "--mc-p": share }}><i /><span><svg width="24" height="24" viewBox="-12 -12 24 24" aria-hidden="true"><circle r="10.500" fill="#e0506a" stroke="#8c1b36" strokeWidth="1.400" /><path d="M-9-4c6-1 12 3 15 10M-6-8c7 0 13 5 15 11M-10 2c4 0 8 3 9 8M4-10C-1-6-5 1-5 9" fill="none" stroke="#ffc2c8" strokeWidth="1.300" strokeLinecap="round" /></svg></span></span>
    </span>
    <svg className="mc-cat__cat" viewBox="0 0 120 92" aria-hidden="true">
      <g className="mc-tail mc-tail--clock"><path d="M97 36c9 6 8 16 5 26-2 8 1 13 6 14" fill="none" stroke="#6b3b22" strokeWidth="11" strokeLinecap="round" /><path d="M97 36c9 6 8 16 5 26-2 8 1 13 6 14" fill="none" stroke="#f0a35c" strokeWidth="8" strokeLinecap="round" /><path d="M103 60l-.500 3M102.500 68c.500 3 2.500 6.500 5.500 7.500" stroke="#c9713a" strokeWidth="8" strokeLinecap="round" fill="none" opacity=".55" /></g>
      <g stroke="#6b3b22" strokeWidth="1.600" strokeLinejoin="round" strokeLinecap="round">
        <path d="M30 42c2-16 18-22 38-22s36 8 36 22Z" fill="#f0a35c" />
        <path d="M66 21c1 4 1 6 0 9M76 21.500c1 4 1 6 0 9M86 24c.500 3 .500 5-.500 8" stroke="#c9713a" strokeWidth="3" fill="none" />
        <g className="mc-nod">
          <path d="M12 32c-3-6-2-13 1-18L11 3l10 6c4-1 9-1 13 0l10-6-1 11c3 5 4 12 1 18-3 6-9 9-16 9s-13-3-16-9Z" fill="#f6b06c" />
          <path d="M28 9v6M22.500 10l1 4.500M33.500 10l-1 4.500" stroke="#c9713a" strokeWidth="2.600" fill="none" />
          <g className="mc-blink"><path d="M20 23c1.500 2 4.500 2 6 0M31 23c1.500 2 4.500 2 6 0" fill="none" /></g>
          <path d="M28.500 28v1.500m0 0c-1.500 2-4 1.500-4.500 0m4.500 0c1.500 2 4 1.500 4.500 0" fill="none" /><path d="M27 26.500h3l-1.500 1.800Z" fill="#d6304f" stroke="none" />
          <circle cx="17" cy="28.500" r="2.400" fill="#f28d7d" stroke="none" /><circle cx="40" cy="28.500" r="2.400" fill="#f28d7d" stroke="none" />
        </g>
        <g key={left.minutes} className="mc-paw"><path d="M44 38c0 8-1 12 2 14s7 1 8-2 0-8 0-12Z" fill="#f6b06c" /><path d="M48 50v2.500M51 50v2.500" fill="none" strokeWidth="1.300" /></g>
      </g>
    </svg>
  </>
);

const PIXEL_HEART = "M1 0h2v1h1V0h2v1h1v2H6v1H5v1H4v1H3V5H2V4H1V3H0V1h1Z";
/** Player one, player two, and a bar that's nearly there. */
const Pixel = ({ left, share }) => {
  const n = 10, on = lit(share, n);
  return (
    <span className="mc-pixel__glass">
      <span className="mc-pixel__top"><span>loading you<i>.</i><i>.</i><i>.</i></span><span>{Math.floor(share * 100)}%</span></span>
      <span className="mc-pixel__row">{["days", ...REST].map((of) => <span key={of} className="mc-u"><b>{String(left[of]).padStart(of === "days" ? 1 : 2, "0")}</b><small>{word(left, of)}</small></span>)}</span>
      <svg className="mc-pixel__bar" viewBox="0 0 98 9" shapeRendering="crispEdges" aria-hidden="true">
        {Array.from({ length: n }, (_, i) => <g key={i} transform={`translate(${1 + i * 9.900} 1.500)`}><path d={PIXEL_HEART} data-on={i < on || undefined} className={i === on ? "mc-next" : undefined} /></g>)}
      </svg>
    </span>
  );
};

const DESIGNS = { ring: Ring, serif: Serif, pebbles: Pebbles, ticket: Ticket, pencil: Pencil, linen: Linen, beads: Beads, train: Train, snails: Snails, jar: Jar, tape: Tape, flower: Flower, moon: Moon, cat: Cat, pixel: Pixel };

/** One countdown in the design `design` (never the strip: that's ApartCard's own). `still`: a sample, nothing in it moves by itself. */
const Count = memo(function Count({ design, left, share, soon = false, still = false }) {
  const Drawn = DESIGNS[countOf(design)];
  return Drawn ? (
    <div className={`mc mc--${design}`} data-soon={soon || undefined} data-long={left.days > 999 || undefined} data-still={still || undefined} aria-hidden="true">
      <Drawn left={left} share={share} />
    </div>
  ) : null;
});
export default Count;
