// The studio: finished pictures hang in frames on the wall, the sketches lie in the plan chest under it. A sketch goes from its drawer
// onto the board, and comes back into it; a finished one comes home to its nail.
import { memo, useLayoutEffect, useRef } from "react";
import { feel } from "../../_solo/feel.js";
import { fly, spring, squash, stillness } from "../../_solo/motion.js";
import { Little } from "../../_solo/Solo.jsx";
import { PICTURES } from "./pictures.js";
import PictureArt from "./PictureArt.jsx";
import { FRAMED, Finished, SHEET } from "./Painting.jsx";
import { progress } from "./logic.js";

const all = (picture) => picture.regions.map((_, i) => i);
// What each frame is made of: its wood or paint, lit, in its shade, deepest; and the slip next to the picture.
const WOODS = [["#b9743f", "#e8b077", "#8a4f28", "#4e2814"], ["#c23a5c", "#f08ba1", "#8c1f40", "#4d0f28"], ["#e3ab3a", "#ffe9a0", "#a8701a", "#5e3a0c"], ["#7f66bd", "#bda9ec", "#574392", "#2c2058"], ["#5d9a78", "#a5d5b8", "#3b6e56", "#1d3f34"], ["#f3e5d6", "#ffffff", "#d3b9a2", "#7f5f55"]];
export const frameOf = (id) => WOODS[Math.max(0, PICTURES.findIndex((each) => each.id === id)) % WOODS.length];
const B = 25; // (how wide a frame is, in the picture's own units)
const GILT = ["#f0bf55", "#fff3bd", "#b47a20", "#6e430f"];

/**
 * The four sides of a frame, mitred: a bead outside, a hollow with a row of pearls in it, a step, and a gilt slip next to the picture;
 * the light is on them from above left. Each is a group of its own, so they can come one by one. `uid`: before the names of its paints.
 */
export function Bars({ picture, wood, uid = "bars" }) {
  const { width: w, height: h } = picture;
  // A strip of one side, from `a` to `b` (0: the outer edge, B: the picture).
  const strip = { top: (a, b) => `M${a - B} ${a - B}H${w + B - a}L${w + B - b} ${b - B}H${b - B}Z`, bottom: (a, b) => `M${a - B} ${h + B - a}H${w + B - a}L${w + B - b} ${h + B - b}H${b - B}Z`, left: (a, b) => `M${a - B} ${a - B}V${h + B - a}L${b - B} ${h + B - b}V${b - B}Z`, right: (a, b) => `M${w + B - a} ${a - B}V${h + B - a}L${w + B - b} ${h + B - b}V${b - B}Z` };
  const run = { top: (t) => `M${t - B} ${t - B}H${w + B - t}`, bottom: (t) => `M${t - B} ${h + B - t}H${w + B - t}`, left: (t) => `M${t - B} ${t - B}V${h + B - t}`, right: (t) => `M${w + B - t} ${t - B}V${h + B - t}` };
  const across = { top: [0, -B, 0, 0], bottom: [0, h + B, 0, h], left: [-B, 0, 0, 0], right: [w + B, 0, w, 0] };
  const [c, light, dark, deep] = wood;
  const corner = (x, y) => (
    <g key={`${x} ${y}`} transform={`translate(${x} ${y})`}>
      <circle cx="1.200" cy="1.800" r="9" fill={deep} opacity="0.4" />
      <circle r="8.600" fill={GILT[0]} stroke={GILT[3]} strokeWidth="1.300" />
      {[0, 60, 120, 180, 240, 300].map((a) => <ellipse key={a} cy="-4.700" rx="2.300" ry="3.300" transform={`rotate(${a})`} fill={a < 90 || a > 250 ? GILT[1] : GILT[2]} stroke={GILT[3]} strokeWidth="0.500" />)}
      <circle r="2.300" fill={GILT[1]} stroke={GILT[3]} strokeWidth="0.500" />
    </g>
  );
  return ["left", "right", "top", "bottom"].map((side) => {
    const lit = side === "top" || side === "left", id = `${uid}-${side}`, [x1, y1, x2, y2] = across[side];
    return (
      <g key={side} data-bar={side}>
        <defs>
          <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={x1} y1={y1} x2={x2} y2={y2}>
            {(lit ? [[0, c], [0.08, light], [0.2, c], [0.26, dark], [0.34, dark], [0.6, c], [0.76, light], [0.8, dark], [1, dark]] : [[0, deep], [0.08, c], [0.2, dark], [0.26, light], [0.34, c], [0.6, dark], [0.76, dark], [0.8, deep], [1, deep]]).map(([o, stop]) => <stop key={o} offset={o} stopColor={stop} />)}
          </linearGradient>
        </defs>
        <path d={strip[side](0, B)} fill={`url(#${id})`} stroke={deep} strokeWidth="2" strokeLinejoin="round" />
        <path d={run[side](6.6)} stroke={deep} strokeOpacity="0.6" strokeWidth="1.100" />
        <path d={run[side](11.4)} transform="translate(.7 1)" stroke={deep} strokeOpacity="0.7" strokeWidth="4.600" strokeLinecap="round" strokeDasharray="0 7.200" strokeDashoffset="-5" />
        <path d={run[side](11.4)} stroke={GILT[0]} strokeWidth="4.200" strokeLinecap="round" strokeDasharray="0 7.200" strokeDashoffset="-5" />
        <path d={run[side](11.4)} transform="translate(-.7 -.8)" stroke={GILT[1]} strokeWidth="1.500" strokeLinecap="round" strokeDasharray="0 7.200" strokeDashoffset="-5" />
        <path d={strip[side](19.4, 24)} fill={lit ? GILT[2] : GILT[1]} stroke={GILT[3]} strokeWidth="0.900" strokeLinejoin="round" />
        <path d={run[side](21)} stroke={lit ? GILT[0] : "#fffbe6"} strokeWidth="1.200" />
        {side === "top" && [corner(11.4 - B, 11.4 - B), corner(w + B - 11.4, 11.4 - B)]}
        {side === "bottom" && [corner(11.4 - B, h + B - 11.4), corner(w + B - 11.4, h + B - 11.4)]}
      </g>
    );
  });
}
const Nail = ({ x }) => (
  <>
    <circle cx={x + 2.5} cy="-82" r="10" fill="#4a2214" opacity="0.28" />
    <circle cx={x} cy="-86" r="9.500" fill={GILT[0]} stroke={GILT[3]} strokeWidth="2.200" />
    <path d={`M${x - 6} -86.500A6 6 0 0 1 ${x} -92.500`} fill="none" stroke={GILT[1]} strokeWidth="3" strokeLinecap="round" />
  </>
);
const HANGS = 118; // (px: about as wide as a painting is on the wall)
/** `wide`: how large it's seen at first (it may come from the board). */
const Framed = memo(function Framed({ picture, wide = HANGS }) {
  const { width: w, height: h } = picture, cord = `M${w * 0.18} ${-B}L${w / 2} -86L${w * 0.82} ${-B}`;
  return (
    <svg className="cbn-framed" viewBox={`${-B - 4} -100 ${w + 2 * B + 8} ${h + B + 108}`} aria-hidden="true">
      <path d={cord} transform="translate(3 6)" fill="none" stroke="#4a2214" strokeOpacity="0.16" strokeWidth="6" />
      <path d={cord} fill="none" stroke="#7a1230" strokeWidth="6.400" strokeLinejoin="round" />
      <path d={cord} fill="none" stroke="#e24a6c" strokeWidth="4.200" strokeLinejoin="round" />
      <path d={cord} fill="none" stroke="#ffc2cf" strokeWidth="3.200" strokeDasharray="3 5" />
      <Nail x={w / 2} />
      {[[6, 11, 12, 0.1], [5, 9, 6, 0.12], [4, 7, 0, 0.14]].map(([x, y, soft, o]) => <rect key={soft} x={-B + x} y={-B + y} width={w + 2 * B} height={h + 2 * B} fill="#4a2214" stroke="#4a2214" strokeWidth={soft} strokeLinejoin="round" opacity={o} />)}
      <rect className="cbn-framed__art" width={w} height={h} fill="#fffdfd" />
      <Finished picture={picture} width={wide}>
        {(url) => (url ? <image href={url} width={w} height={h} preserveAspectRatio="none" /> : <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}><PictureArt picture={picture} filled={all(picture)} strokeWidth={1} uid={`wall-${picture.id}`} label={picture.name} /></svg>)}
      </Finished>
      <path d={`M0 0H${w}V9H9V${h}H0Z`} fill="#3a1430" opacity="0.26" />
      <path d={`M0 0H${w}V4H4V${h}H0Z`} fill="#3a1430" opacity="0.3" />
      <path d={`M0 ${h * 0.6}L${w * 0.62} 0H${w * 0.86}L0 ${h * 0.83}ZM0 ${h * 0.9}L${w * 0.93} 0H${w}V${h * 0.015}L0 ${h * 0.98}Z`} fill="#fff" opacity="0.1" />
      <Bars picture={picture} wood={frameOf(picture.id)} uid={`wall-${picture.id}`} />
    </svg>
  );
});
/** Its place before it's there: a nail, and the lighter patch it leaves on the wall. */
const Empty = memo(({ picture: { width: w, height: h } }) => (
  <svg className="cbn-framed" viewBox={`${-B - 4} -100 ${w + 2 * B + 8} ${h + B + 108}`} aria-hidden="true">
    <rect x={-B + 6} y={-B + 6} width={w + 2 * B - 12} height={h + 2 * B - 12} rx="16" className="cbn-patch" />
    <Nail x={w / 2} />
  </svg>
));

/**
 * `came`: where something comes from: { id, rect, hung } (hung: framed, to its nail; else back into its drawer).
 */
export default function Wall({ saved, came, onOpen, onView }) {
  const rootRef = useRef(null), rowRef = useRef(null);
  const finished = (id) => saved.finished?.[id]?.length ?? 0;
  const hangs = PICTURES.filter((each) => finished(each.id)).length;
  useLayoutEffect(() => {
    // The one that's being painted lies in sight.
    const now = came?.id ?? saved.current;
    const sheet = now && rowRef.current.querySelector(`[data-sheet="${now}"]`);
    if (sheet) rowRef.current.scrollLeft = sheet.offsetLeft - (rowRef.current.clientWidth - sheet.offsetWidth) / 2;
    if (!came || stillness()) return;
    if (came.hung) {
      const spot = rootRef.current.querySelector(`[data-spot="${came.id}"]`);
      const art = spot?.querySelector(".cbn-framed__art")?.getBoundingClientRect(), box = spot?.getBoundingClientRect();
      if (!art) return;
      spot.style.zIndex = 5;
      const scale = came.rect.width / art.width;
      // (from the picture's own middle, although the spot turns about its nail)
      const pivot = { x: box.left + box.width / 2, y: box.top + box.height * 0.03 };
      const mid = { x: art.left + art.width / 2, y: art.top + art.height / 2 };
      const from = { x: came.rect.left + came.rect.width / 2 - pivot.x - (mid.x - pivot.x) * scale, y: came.rect.top + came.rect.height / 2 - pivot.y - (mid.y - pivot.y) * scale };
      spring(spot, { ...from, scale }, {}, { kind: "soft", delay: 80 }).then(() => {
        spot.style.zIndex = "";
        feel("set");
      });
      setTimeout(() => spring(spot.firstElementChild, { rotate: 7 }, {}, { kind: [60, 3.4] }), 330);
      return;
    }
    const paper = sheet?.querySelector(".cbn-sheet__art");
    if (!paper) return;
    // (measured where the chest will stand: it's still on its way up)
    const chest = paper.closest(".cbn-chest");
    chest.style.animation = "none";
    const root = rootRef.current.getBoundingClientRect(), to = paper.getBoundingClientRect();
    chest.style.animation = "";
    const node = document.createElement("span");
    node.className = "cbn-flying";
    node.style.cssText = `left:${came.rect.left - root.left}px;top:${came.rect.top - root.top}px;width:${came.rect.width}px;height:${came.rect.height}px`;
    node.append(paper.firstElementChild.cloneNode(true));
    rootRef.current.append(node);
    paper.style.opacity = 0;
    fly(node, came.rect, to, { arc: 24, ms: 330, scale: [1, to.width / came.rect.width], hold: true }).then(() => {
      paper.style.opacity = "";
      node.remove();
      squash(sheet, { hard: 0.6 });
      feel("set");
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="solo-col cbn-studio" ref={rootRef}>
      <div className="cbn-wall" role="group" aria-label="finished pictures">
        {PICTURES.map((picture, i) =>
          finished(picture.id) ? (
            <button key={picture.id} type="button" className="cbn-spot solo-touch" data-spot={picture.id} style={{ "--i": i }} aria-label={`${picture.name}, finished`} onClick={(event) => { spring(event.currentTarget.firstElementChild, { rotate: 5 }, {}, { kind: [60, 3.4] }); feel("tap"); onView(picture); }}>
              <span><Framed picture={picture} wide={came?.hung && came.id === picture.id ? Math.round(came.rect.width / FRAMED) : HANGS} /></span>
            </button>
          ) : (
            <span key={picture.id} className="cbn-spot" style={{ "--i": i }}><Empty picture={picture} /></span>
          ),
        )}
      </div>
      <div className="cbn-us" aria-hidden="true">
        <Little who="them" size={50} mood={came?.hung ? "happy" : "awake"} sit />
        <Little who="me" size={50} mood={came?.hung ? "happy" : "awake"} sit flip />
      </div>
      <div className="solo-table cbn-chest">
        <p className="cbn-chest__say">
          <b>pick a sketch</b>
          <span>{hangs ? `${hangs} of ${PICTURES.length} on the wall` : "finished ones hang up there"}</span>
        </p>
        <div className="cbn-drawer">
          <div className="cbn-sheets" ref={rowRef}>
            {PICTURES.map((picture) => {
              const filled = saved.fills?.[picture.id] ?? [];
              const state = progress(picture, filled);
              return (
                <button
                  key={picture.id}
                  type="button"
                  data-sheet={picture.id}
                  className="cbn-sheet"
                  onClick={(event) => {
                    feel("lift");
                    if (state.complete) onView(picture);
                    else onOpen(picture.id, event.currentTarget.querySelector(".cbn-sheet__art").getBoundingClientRect());
                  }}
                >
                  <span className="cbn-sheet__art">
                    <Finished picture={picture} filled={filled} width={SHEET} lines={2.6} uid={`card-${picture.id}`} />
                  </span>
                  <b>{picture.name}</b>
                  <small>{state.complete ? "finished" : state.done ? `${state.done} of ${state.total} painted` : `${state.total} little shapes`}</small>
                  {state.done > 0 && !state.complete && <i aria-hidden="true"><i style={{ transform: `scaleX(${state.done / state.total})` }} /></i>}
                </button>
              );
            })}
          </div>
          <i className="cbn-front" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
