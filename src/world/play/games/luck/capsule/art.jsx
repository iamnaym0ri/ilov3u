// The capsule machine's pictures: the capsules, the machine in its layers, the corner of the shop it stands in. Drawn for this game.
import { memo } from "react";

export const CAPSULE_COLOURS = {
  lilac: { base: "#c9a8f5", deep: "#a983e0", line: "#59408c", dots: null },
  pink: { base: "#f9a3b9", deep: "#e97c98", line: "#8d2f4c", dots: null },
  mint: { base: "#97dcc0", deep: "#6cc2a0", line: "#2c6b52", dots: null },
  butter: { base: "#ffdc7d", deep: "#eebb48", line: "#8a5c12", dots: null },
  berry: { base: "#d77bc0", deep: "#b85aa2", line: "#6d2a5e", dots: "#ffe3f2" },
  gold: { base: "#ffcf4d", deep: "#e7a92a", line: "#87550a", dots: "#fff6c9" },
  heart: { base: "#ee4863", deep: "#c8284a", line: "#8d1f3a", dots: "#fff" },
};
const colours = (colour) => CAPSULE_COLOURS[colour] ?? CAPSULE_COLOURS.lilac;
const HEART = "M0 3c-2.500-1.800-4.400-3.400-4.400-5 0-1.300 1-2.200 2.200-2.200.9 0 1.700.5 2.200 1.200.5-.7 1.300-1.200 2.200-1.200 1.200 0 2.200.9 2.200 2.200 0 1.600-1.900 3.200-4.400 5z";

/** One capsule in the dome: a clear half and a coloured half. */
export const Ball = memo(function Ball({ colour }) {
  const c = colours(colour);
  return (
    <svg viewBox="-21.500 -21.500 43 43" aria-hidden="true">
      <path d="M-19.800 0a19.800 19.800 0 0 1 39.600 0z" fill="#fbf7ff" />
      <path d="M-19.800 0h39.600a19.800 19.800 0 0 1-39.600 0z" fill={c.base} />
      {colour === "heart" ? (
        <path d={HEART} transform="translate(0 9.500) scale(1.300)" fill="#fff" />
      ) : (
        c.dots && <path d="M-9 7.500v.1M3 12.500v.1M10 6v.1" stroke={c.dots} strokeWidth="4" strokeLinecap="round" />
      )}
      <path d="M-15.500 4.500a16 16 0 0 0 10 10.500" stroke={c.deep} strokeWidth="2.600" fill="none" strokeLinecap="round" />
      <circle r="19.800" fill="none" stroke={c.line} strokeWidth="2.200" />
      <path d="M-19.800 0h39.600" stroke={c.line} strokeWidth="2.600" />
      <path d="M-11-9.500a14 14 0 0 1 9-5" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" />
    </svg>
  );
});

/** The capsule that has rolled out, big, its halves separate so it can be pulled open. */
export const Capsule = memo(function Capsule({ colour = "lilac" }) {
  const c = colours(colour);
  return (
    <>
      <svg className="bo-cap-half bo-cap-half--low" viewBox="-46 -46 92 92" aria-hidden="true">
        <path d="M-40 0a40 9 0 0 1 80 0" fill={c.deep} stroke={c.line} strokeWidth="3" />
        <path d="M-40 0c0 7 80 7 80 0a40 40 0 0 1-80 0z" fill={c.base} stroke={c.line} strokeWidth="3" strokeLinejoin="round" />
        {colour === "heart" ? (
          <g fill="#fff">
            {[[-18, 17], [7, 27], [22, 13]].map(([x, y]) => (
              <path key={x} transform={`translate(${x} ${y}) scale(1.300)`} d={HEART} />
            ))}
          </g>
        ) : (
          c.dots && <path d="M-18 18v.1M6 28v.1M22 14v.1" stroke={c.dots} strokeWidth="8" strokeLinecap="round" />
        )}
        <path d="M-32 12a33 33 0 0 0 19 20" stroke={c.deep} strokeWidth="5" fill="none" strokeLinecap="round" />
      </svg>
      <svg className="bo-cap-half bo-cap-half--top" viewBox="-46 -46 92 92" aria-hidden="true">
        <path d="M-40 0a40 40 0 0 1 80 0c0 7-80 7-80 0z" fill="#fbf7ff" stroke={c.line} strokeWidth="3" strokeLinejoin="round" />
        <path d="M-40 0c0 7 80 7 80 0" fill="none" stroke={c.line} strokeWidth="5" />
        <path d={HEART} transform="translate(1 -14) scale(2.300)" fill={c.base} opacity=".5" />
        <path d="M-26-14a30 30 0 0 1 17-16" stroke="#fff" strokeWidth="6" strokeLinecap="round" fill="none" />
        <path d="M31-10a33 33 0 0 0-9-14" stroke="#e6daf7" strokeWidth="4" strokeLinecap="round" fill="none" />
      </svg>
    </>
  );
});

// ---------- the machine ----------
// Its own space: 300 wide, from -18 (the heart on top) down to 440. Dome centred on (150, 132), crank on (150, 318), the chute's mouth at (150, 387).
export const MACHINE = { top: -18, width: 300, height: 458, dome: { cx: 150, cy: 132, r: 106 }, crank: { cx: 150, cy: 318, r: 40 }, chute: { x: 150, y: 387 } };
const BOX = `0 ${MACHINE.top} ${MACHINE.width} ${MACHINE.height}`;

/** Behind the capsules: the glass and the dark throat they drop into. */
export const MachineBack = memo(function MachineBack() {
  return (
    <svg className="bo-cap-layer" viewBox={BOX} aria-hidden="true">
      <ellipse className="bo-cm-shade" cx="150" cy="431" rx="126" ry="9" />
      <circle className="bo-cm-glass" cx="150" cy="132" r="112" />
      <path className="bo-cm-glass bo-cm-glass--deep" d="M42 152a109 109 0 0 0 216 0c-30 30-70 44-108 44s-78-14-108-44Z" />
      <ellipse className="bo-cm-throat" cx="150" cy="229" rx="34" ry="9" />
    </svg>
  );
});

/** In front of them: the shine on the glass, the collar, the body. */
export const MachineFront = memo(function MachineFront() {
  return (
    <svg className="bo-cap-layer" viewBox={BOX} aria-hidden="true">
      <path className="bo-cm-shine" d="M66 102a88 88 0 0 1 56-54" />
      <path className="bo-cm-shine bo-cm-shine--small" d="M58 134a94 94 0 0 1 2-13" />
      <path className="bo-cm-shine bo-cm-shine--low" d="M240 166a94 94 0 0 1-20 30" />
      <circle className="bo-cm-ring" cx="150" cy="132" r="112" />
      <rect className="bo-cm-trim" x="126" y="12" width="48" height="14" rx="7" />
      <path className="bo-cm-heart" d="M150 12c-11-7.500-16-12-16-18.500 0-4.500 3.500-7.500 7.500-7.500 3.500 0 6.500 2 8.500 5 2-3 5-5 8.500-5 4 0 7.500 3 7.500 7.500 0 6.500-5 11-16 18.500Z" />
      <path className="bo-cm-shine bo-cm-shine--dot" d="M140-6v.1" />
      <path className="bo-cm-foot" d="M62 404h40v20a5 5 0 0 1-5 5H67a5 5 0 0 1-5-5ZM198 404h40v20a5 5 0 0 1-5 5h-30a5 5 0 0 1-5-5Z" />
      <path className="bo-cm-body" d="M50 252h200c4 0 7 3 7.500 7l8 142c.5 9-6 16-15 16H49.500c-9 0-15.500-7-15-16l8-142c.5-4 3.500-7 7.500-7Z" />
      <path className="bo-cm-side" d="M226 253h24c4 0 6.500 3 7 7l7.500 141c.5 9-6 15-14.500 15h-24c10-52 10-112 0-163Z" />
      <path className="bo-cm-light" d="M58 268c-4 40-6 78-8 118" />
      <path className="bo-cm-seam" d="M36 374h228" />
      {[[72, 298], [228, 298], [66, 348], [234, 348]].map(([x, y]) => (
        <circle key={`${x}${y}`} className="bo-cm-rivet" cx={x} cy={y} r="4.500" />
      ))}
      <path className="bo-cm-collar" d="M50 224c50 20 150 20 200 0 6 0 9 4 9 9v12c0 6-4 10-10 10H51c-6 0-10-4-10-10v-12c0-5 3-9 9-9Z" />
      <path className="bo-cm-collar__light" d="M52 233c50 17 146 17 196 0" />
      <rect className="bo-cm-plate" x="95" y="246" width="110" height="24" rx="12" />
      <text className="bo-cm-word" x="150" y="263.500" textAnchor="middle">
        charms
      </text>
      <rect className="bo-cm-chute" x="104" y="364" width="92" height="46" rx="16" />
      <path className="bo-cm-mouth" d="M114 384c0-8 5-12 12-12h48c7 0 12 4 12 12v14c0 3-2 5-5 5h-62c-3 0-5-2-5-5Z" />
    </svg>
  );
});
export const Flap = memo(function Flap() {
  return (
    <svg className="bo-cap-flap" viewBox="0 0 76 34" aria-hidden="true">
      <path className="bo-cm-flap" d="M2 13C2 6 7 2 14 2h48c7 0 12 4 12 11v14c0 3-2 5-5 5H7c-3 0-5-2-5-5Z" />
      <path className="bo-cm-flap__light" d="M10 13c0-3 2-4 5-4h22" />
      <path className="bo-cm-flap__grip" d="M29 24h18" />
    </svg>
  );
});

/** The crank's plate with its twelve notches, and the bar that turns on it. */
export const CrankPlate = memo(function CrankPlate() {
  return (
    <svg viewBox="-52 -52 104 104" aria-hidden="true">
      <circle className="bo-cm-dial" r="47" />
      <circle className="bo-cm-dial bo-cm-dial--in" r="33.500" />
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} className="bo-cm-notch" d="M0-43.500v5" transform={`rotate(${i * 30})`} />
      ))}
    </svg>
  );
});
export const CrankBar = memo(function CrankBar() {
  return (
    <svg viewBox="-52 -52 104 104" aria-hidden="true">
      <path className="bo-cm-bar bo-cm-bar--under" d="M-33-9c-9 0-12 6-12 13s3 13 12 13c8 0 11-5 20-6h26c9 1 12 6 20 6 9 0 12-6 12-13s-3-13-12-13c-8 0-11 5-20 6h-26c-9-1-12-6-20-6Z" />
      <path className="bo-cm-bar" d="M-33-13c-9 0-12 6-12 13s3 13 12 13c8 0 11-5 20-6h26c9 1 12 6 20 6 9 0 12-6 12-13s-3-13-12-13c-8 0-11 5-20 6h-26c-9-1-12-6-20-6Z" />
      <path className="bo-cm-bar__light" d="M-37-5c2-3 6-3 9-2M18-3h8" />
      <circle className="bo-cm-hub" r="9.500" />
      <path className="bo-cm-hub__light" d="M-4-3a5.500 5.500 0 0 1 4-2.500" />
    </svg>
  );
});
/** An arrow curling round the crank: this way. */
export const CrankHint = memo(function CrankHint() {
  return (
    <svg className="bo-cap-hint" viewBox="-72 -72 144 144" aria-hidden="true">
      <path d="M45-41A61 61 0 0 1 59 16" />
      <path d="m48 10 10.500 9.500 9-11" />
    </svg>
  );
});

/** Nothing left today: a little sign on a thread, over the glass. */
export const NapSign = memo(function NapSign() {
  return (
    <svg className="bo-cap-nap" viewBox="0 0 132 104" aria-hidden="true">
      <path className="bo-cn-thread" d="M22 46 66 6l44 40" />
      <rect className="bo-cn-board" x="6" y="44" width="120" height="54" rx="13" />
      <text className="bo-cn-word" x="66" y="69" textAnchor="middle">
        asleep
      </text>
      <text className="bo-cn-word bo-cn-word--small" x="66" y="87" textAnchor="middle">
        back tomorrow
      </text>
    </svg>
  );
});

// ---------- the shop's corner ----------
/** On the wall: two framed pictures and a row of little flags. */
export const Wall = memo(function Wall() {
  return (
    <svg className="bo-cap-wall" viewBox="0 0 414 896" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <path className="bo-cw-string" d="M-6 112C90 168 324 168 420 112" />
      {[[26, 128, -20], [82, 145, -11], [140, 153, -4], [207, 156, 0], [274, 153, 4], [332, 145, 11], [388, 128, 20]].map(([x, y, turn], i) => (
        <path key={x} className="bo-cw-flag" data-tone={i % 3} d="M-15-1H15L0 27Z" transform={`translate(${x} ${y}) rotate(${turn})`} />
      ))}
      <g className="bo-cw-picture">
        <rect className="bo-cw-frame" x="14" y="222" width="62" height="74" rx="6" />
        <rect className="bo-cw-paper" x="21" y="229" width="48" height="60" rx="3" />
        <path className="bo-cw-star" d="m45 243 5 10.500 11.500 1.500-8.500 8 2 11.500-10-5.500-10 5.500 2-11.500-8.500-8 11.500-1.500Z" />
      </g>
      <g className="bo-cw-picture">
        <rect className="bo-cw-frame" x="342" y="204" width="58" height="66" rx="6" />
        <rect className="bo-cw-paper" x="349" y="211" width="44" height="52" rx="3" />
        <path className="bo-cw-moon" d="M376 223a15 15 0 1 0 8 24 13 13 0 0 1-8-24Z" />
      </g>
    </svg>
  );
});

/** Behind what came out: rays, flat. */
export const Rays = memo(function Rays() {
  return (
    <svg className="bo-cap-rays" viewBox="-160 -160 320 320" aria-hidden="true">
      {Array.from({ length: 14 }, (_, i) => (
        <path key={i} d={i % 2 ? "M0 0-13-128Q0-136 13-128Z" : "M0 0-17-154Q0-164 17-154Z"} transform={`rotate(${(i * 360) / 14})`} />
      ))}
    </svg>
  );
});
export const Peg = memo(function Peg() {
  return (
    <svg className="bo-cap-peg" viewBox="0 0 22 40" aria-hidden="true">
      <path d="M5 3h12l-1.500 16L18 36h-5l-2-9-2 9H4l2.500-17Z" />
      <path d="M5 17h12" />
    </svg>
  );
});
