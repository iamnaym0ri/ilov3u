// The capsule machine's pictures: the capsules, the machine in its layers, the corner of the shop it stands in. Drawn for this game.
import { memo } from "react";
import { Painted, Still } from "../../_solo/paint.jsx";
import { BackArt, BallArt, BarArt, DialArt, FlapArt, FrontArt, LowHalf, TopHalf } from "./machine.jsx";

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
const FREE = { width: null, height: null }; // (its place says how large it is: capsule.css)
const night = () => document.documentElement.dataset.scheme === "dark";

/** One capsule in the dome: a clear half and a coloured half. */
export const Ball = memo(function Ball({ colour }) {
  return <Painted now id={`ball:${colour}`} box={[-21.500, -21.500, 43, 43]} width={46} style={FREE}><BallArt c={colours(colour)} heart={colour === "heart"} /></Painted>;
});

/** The capsule that has rolled out, big, its halves separate so it can be pulled open. */
export const Capsule = memo(function Capsule({ colour = "lilac" }) {
  const c = colours(colour), all = { box: [-46, -46, 92, 92], width: 200, style: FREE, now: true };
  return (
    <>
      <Painted {...all} id={`half:${colour}:low`} className="bo-cap-half bo-cap-half--low"><LowHalf c={c} heart={colour === "heart"} /></Painted>
      <Painted {...all} id={`half:${colour}:top`} className="bo-cap-half bo-cap-half--top"><TopHalf c={c} /></Painted>
    </>
  );
});

// ---------- the machine ----------
// Its own space: 300 wide, from -18 (the heart on top) down to 440. Dome centred on (150, 132), crank on (150, 318), the chute's mouth at (150, 387).
export const MACHINE = { top: -18, width: 300, height: 458, dome: { cx: 150, cy: 132, r: 106 }, crank: { cx: 150, cy: 318, r: 40 }, chute: { x: 150, y: 387 } };
const BOX = [0, MACHINE.top - 4, MACHINE.width, MACHINE.height + 4];
const PLACE = { ...FREE, width: "100%", top: `${(-4 / MACHINE.height) * 100}%` };

/** Behind the capsules: the glass and the dark throat they drop into. */
export const MachineBack = memo(function MachineBack() {
  const dark = night();
  return <Still id={`machine:back:${dark}`} box={BOX} width={300} className="bo-cap-layer" style={PLACE}><BackArt dark={dark} /></Still>;
});

/** In front of them: the shine on the glass, the collar, the body. (What's written on it is real text: a picture has none of our letters.) */
export const MachineFront = memo(function MachineFront() {
  const dark = night();
  return (
    <>
      <Still id={`machine:front:${dark}`} box={BOX} width={300} className="bo-cap-layer" style={PLACE}><FrontArt dark={dark} /></Still>
      <svg className="bo-cap-layer" viewBox={`0 ${MACHINE.top} ${MACHINE.width} ${MACHINE.height}`} aria-hidden="true">
        <text className="bo-cm-word" x="150" y="263.500" textAnchor="middle">charms</text>
      </svg>
    </>
  );
});
export const Flap = memo(function Flap() {
  return <Painted now id="machine:flap" box={[0, 0, 76, 34]} width={90} className="bo-cap-flap" style={FREE}><FlapArt /></Painted>;
});

/** The crank's plate with its twelve notches, and the bar that turns on it. */
export const CrankPlate = memo(function CrankPlate() {
  const dark = night();
  return <Painted now id={`machine:dial:${dark}`} box={[-52, -52, 104, 104]} width={130} className="bo-cap-crank__part" style={FREE}><DialArt dark={dark} /></Painted>;
});
export const CrankBar = memo(function CrankBar() {
  return <Painted now id="machine:bar" box={[-52, -52, 104, 104]} width={130} className="bo-cap-crank__part" style={FREE}><BarArt /></Painted>;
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
