// How far they've come, over all of it: a little path with a stone for each thing, and the logo's two walking along it to their house.
import { useEffect, useRef, useState } from "react";
import { still } from "../../shared/edit/motion.js";
import { One } from "./Duo.jsx";
import { HEART, Strokes } from "./things.jsx";

const [WIDE, TALL] = [360, 74];
const [FROM, TO] = [30, 304];
const wave = (x) => 55 + Math.sin((x - FROM) / 31) * 4.5;
const round = (v) => Math.round(v * 100) / 100;

const way = (a, b) => {
  const steps = Math.max(2, Math.round((b - a) / 6));
  return `M${Array.from({ length: steps + 1 }, (_, i) => a + ((b - a) * i) / steps).map((x) => `${round(x)} ${round(wave(x))}`).join("L")}`;
};

/** `done` of `of`; `home`: they're in (the lights in the house go on, and nobody's on the path any more); `tone`: "more" for the second box. */
export default function Trail({ done, of, home = false, tone }) {
  const at = (n) => FROM + ((TO - FROM) * n) / of;
  const [walks, setWalks] = useState(false);
  const was = useRef(done);
  useEffect(() => {
    if (was.current === done) return undefined;
    was.current = done;
    setWalks(true);
    const timer = setTimeout(() => setWalks(false), still() ? 0 : 1150);
    return () => clearTimeout(timer);
  }, [done]);
  const x = at(done);
  return (
    <div className="fs-trail" data-tone={tone} data-home={home || undefined} aria-hidden="true">
      <svg viewBox={`0 0 ${WIDE} ${TALL}`} focusable="false">
        <path d={way(8, 322)} className="fs-trail__way" />
        {Array.from({ length: of }, (_, i) => (
          <path key={i} d={way(i ? at(i) : 8, at(i + 1))} className="fs-trail__done" data-on={i < done || undefined} />
        ))}
        {Array.from({ length: of }, (_, i) => (
          <g key={`s${i}`} transform={`translate(${round(at(i + 1))} ${round(wave(at(i + 1)))})`}>
            <circle r="3.7" className="fs-trail__stone" />
            <path d={HEART} transform="scale(.66)" className="fs-trail__heart" data-on={i < done || undefined} />
          </g>
        ))}
        {/* the house at the end of it */}
        <g transform="translate(312 15)">
          <Strokes
            of={[
              ["w-", "w_", 1, "M28 5h5v10l-5-4Z"],
              ["c", "c_", 1.4, "M5 20h29v22a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2Z"],
              ["c-", "", 0, "M33.3 20v22c0 .8-.5 1.3-1.3 1.300h-5c3-6 4-14 3.5-23.300Z"],
              ["r", "r_", 1.4, "M19.5 3 1.5 19.500c-1 1-.3 2.5 1 2.500h34c1.3 0 2-1.5 1-2.500Z"],
              ["r-", "", 0, "M23 6.2 36.7 19.600c.7.7.3 1.6-.7 1.600H27c0-6-1-11-4-15Z"],
              ["", "r+", 1.5, "M7 17.3 17 8"],
              ["w", "w_", 1.1, "M15.5 44V33a4 4 0 0 1 8 0v11Z"],
              ["g", "", 0, "M21.3 39v.1a.9.9 0 1 1 0-.1Z"],
              ["s+", "c_", 1, "M8.5 27h5v5h-5zM26 27h5v5h-5z"],
              ["r", "", 0, HEART, "translate(19.5 15.7) scale(.55)"],
            ]}
          />
          <path d="M8.5 27h5v5h-5zM26 27h5v5h-5z" fill="#ffd978" stroke="#99591d" strokeWidth="1" className="fs-trail__light" />
        </g>
      </svg>
      <span className="fs-trail__duo" data-walks={walks || undefined} style={{ transform: `translate3d(${round((x / WIDE) * 100)}cqw, ${round(((wave(x) - 55) / WIDE) * 100)}cqw, 0)` }}>
        <One who="lt" look={walks || home ? "happy" : "open"} act={walks ? "walk" : "sway"} />
        <One who="three" look={walks || home ? "happy" : "open"} act={walks ? "walk" : "sway"} />
      </span>
    </div>
  );
}

/** A box's own bar: a small piece for each thing in it. */
export const Bar = ({ done, of, tone }) => (
  <span className="fs-bar" data-tone={tone} aria-hidden="true">
    {Array.from({ length: of }, (_, i) => (
      <i key={i} data-on={i < done || undefined} />
    ))}
  </span>
);
