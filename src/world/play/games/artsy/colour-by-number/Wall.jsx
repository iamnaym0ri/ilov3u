// The studio: finished pictures hang in frames on the wall, the sketches lie in the plan chest under it. A sketch goes from its drawer
// onto the board, and comes back into it; a finished one comes home to its nail.
import { memo, useLayoutEffect, useRef } from "react";
import { feel } from "../../_solo/feel.js";
import { fly, spring, squash, stillness } from "../../_solo/motion.js";
import { Little } from "../../_solo/Solo.jsx";
import { PICTURES } from "./pictures.js";
import PictureArt, { INK } from "./PictureArt.jsx";
import { progress } from "./logic.js";

const all = (picture) => picture.regions.map((_, i) => i);
const WOODS = [["#d99a5b", "#f3c48c", "#b0733d"], ["#d7506e", "#f28ba0", "#a32e4c"], ["#f0bd4c", "#fbdc8e", "#c4902a"], ["#8f78c9", "#b9a5e6", "#66519b"], ["#6fa886", "#a3cfb2", "#4b7d61"], ["#f7ece0", "#ffffff", "#d6bfa9"]];
export const frameOf = (id) => WOODS[Math.max(0, PICTURES.findIndex((each) => each.id === id)) % WOODS.length];
const B = 25; // (how wide a frame is, in the picture's own units)

/** The four sides of a frame, mitred, light on them from above left. Each is a group of its own, so they can come one by one. */
export function Bars({ picture, wood }) {
  const { width: w, height: h } = picture;
  const [c, light, dark] = wood;
  const sides = [
    ["top", `M${-B} ${-B}H${w + B}L${w} 0H0Z`, light, `M${-B + 9} ${-B + 7}H${w + B - 9}`],
    ["left", `M${-B} ${-B}L0 0V${h}L${-B} ${h + B}Z`, c, `M${-B + 7} ${-B + 12}V${h + B - 12}`],
    ["right", `M${w + B} ${-B}L${w} 0V${h}L${w + B} ${h + B}Z`, dark, null],
    ["bottom", `M${-B} ${h + B}L0 ${h}H${w}L${w + B} ${h + B}Z`, dark, null],
  ];
  return sides.map(([side, d, fill, shine]) => (
    <g key={side} data-bar={side}>
      <path d={d} fill={fill} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      {shine && <path d={shine} fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="4" strokeLinecap="round" />}
    </g>
  ));
}
const Framed = memo(function Framed({ picture }) {
  const { width: w, height: h } = picture;
  return (
    <svg className="cbn-framed" viewBox={`${-B - 4} -100 ${w + 2 * B + 8} ${h + B + 108}`} aria-hidden="true">
      <path d={`M${w * 0.18} ${-B}L${w / 2} -84L${w * 0.82} ${-B}`} fill="none" stroke="#dc2f51" strokeWidth="6" strokeLinejoin="round" />
      <circle cx={w / 2} cy="-86" r="9" fill="#f0bd4c" stroke={INK} strokeWidth="5" />
      <path d={`M${-B + 7} ${h + B + 6}H${w + B}`} stroke="#5a3222" strokeOpacity="0.2" strokeWidth="9" />
      <svg x="0" y="0" width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        <PictureArt picture={picture} filled={all(picture)} strokeWidth={1} uid={`wall-${picture.id}`} label={picture.name} />
      </svg>
      <Bars picture={picture} wood={frameOf(picture.id)} />
    </svg>
  );
});
/** Its place before it's there: a nail, and the lighter patch it leaves on the wall. */
const Empty = memo(({ picture: { width: w, height: h } }) => (
  <svg className="cbn-framed" viewBox={`${-B - 4} -100 ${w + 2 * B + 8} ${h + B + 108}`} aria-hidden="true">
    <rect x={-B + 6} y={-B + 6} width={w + 2 * B - 12} height={h + 2 * B - 12} rx="16" className="cbn-patch" />
    <circle cx={w / 2} cy="-86" r="9" fill="#f0bd4c" stroke={INK} strokeWidth="5" />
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
      const art = spot?.querySelector(".cbn-framed > svg")?.getBoundingClientRect(), box = spot?.getBoundingClientRect();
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
              <span><Framed picture={picture} /></span>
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
                    <PictureArt picture={picture} filled={filled} strokeWidth={1.1} uid={`card-${picture.id}`} label={picture.name} />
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
