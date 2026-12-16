// The shrine's air: what falls (or, round the hearts, rises) through the whole scene, in three depths, as
// alive as weather. The far ones are small and many, the near ones few, large and soft; each kind keeps
// its own pace and sway. Far and middle pass behind the portrait; near ones pass in front of its edges
// and stay in the margins, so nothing ever crosses a face. They enter and leave the screen whole.
// It stands in for the app's own drifting charms while a shrine is open (scene.css hides those) and
// keeps the day's mood: its pace comes from the same html[data-feeling].
import { useEffect, useRef } from "react";
import { FRAME_AIR, Mote } from "./frames.jsx";

// [x % of the width, size px, share of a fall already done, share of the fall's time, sway px, sway s]
const FAR = [[6, 13, 0.1, 1.5, 9, 6.2], [21, 11, 0.64, 1.62, 12, 7.4], [33, 14, 0.36, 1.46, 8, 5.6], [49, 12, 0.86, 1.56, 13, 8.2], [62, 14, 0.22, 1.5, 9, 6.6], [78, 11, 0.5, 1.66, 11, 7.8], [91, 13, 0.76, 1.48, 8, 5.9]];
const MIDDLE = [[14, 20, 0.44, 1.18, 16, 6.8], [41, 18, 0.08, 1.24, 18, 7.9], [57, 21, 0.7, 1.16, 14, 6.1], [72, 19, 0.3, 1.22, 19, 8.4], [95, 21, 0.9, 1.14, 13, 6.5]];
const NEAR = [[-2.5, 31, 0.18, 0.94, 10, 7.2], [94, 35, 0.56, 0.9, 10, 8.1], [3, 26, 0.72, 0.98, 12, 6.3], [91, 27, 0.04, 0.96, 9, 7.5], [0.5, 23, 0.42, 1, 8, 5.7], [95.5, 24, 0.32, 1.02, 8, 6.8]];

function Flakes({ list, kinds, depth, from }) {
  return list.map(([x, size, done, pace, sway, time], i) => (
    <i key={`${depth}${i}`} data-depth={depth} style={{ left: `${x}%`, width: size, height: size, "--done": done, "--pace": pace, "--sway": `${sway}px`, "--time": `${time}s`, "--lean": i % 2 ? 1 : -1 }}>
      <Mote kind={kinds[(i + from) % kinds.length]} />
    </i>
  ));
}

/** The words nothing drifts over: the name, and the name of each part. */
const HEADINGS = ".shrine-name h1, .shrine-switch, .shrine-stage h2";
const LOOK_MS = 220;
/** A flake this near a heading is already on its way out (it falls about 10 px between two looks). */
const NEAR_PX = 22;

/** Flakes fade out before they reach a heading and come back below it. */
function useClearHeadings(ref) {
  useEffect(() => {
    const air = ref.current;
    const stage = air?.closest(".shrine");
    if (!stage || matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const flakes = [...air.children];
    const look = () => {
      if (document.visibilityState === "hidden") return;
      const words = [...stage.querySelectorAll(HEADINGS)].map((node) => node.getBoundingClientRect()).filter((box) => box.width && box.bottom > -40 && box.top < window.innerHeight + 40);
      const boxes = words.length ? flakes.map((flake) => flake.getBoundingClientRect()) : [];
      flakes.forEach((flake, i) => {
        const at = boxes[i];
        const near = Boolean(at) && words.some((word) => at.right > word.left - 6 && at.left < word.right + 6 && at.bottom > word.top - NEAR_PX && at.top < word.bottom + NEAR_PX);
        if ((flake.dataset.away === "true") !== near) flake.dataset.away = String(near);
      });
    };
    const timer = setInterval(look, LOOK_MS);
    look();
    return () => clearInterval(timer);
  }, [ref]);
}

/** `where`: "behind" (the far and middle ones) or "front" (the near ones, in the margins). */
export function Air({ frame = "plain", where = "behind" }) {
  const kinds = FRAME_AIR[frame] ?? FRAME_AIR.plain;
  const air = useRef(null);
  useClearHeadings(air);
  return (
    <div ref={air} className="shrine-air" data-where={where} data-rise={frame === "hearts" || undefined} aria-hidden="true">
      {where === "front" ? (
        <Flakes list={NEAR} kinds={kinds} depth="near" from={0} />
      ) : (
        <>
          <Flakes list={FAR} kinds={kinds} depth="far" from={1} />
          <Flakes list={MIDDLE} kinds={kinds} depth="middle" from={2} />
        </>
      )}
    </div>
  );
}
