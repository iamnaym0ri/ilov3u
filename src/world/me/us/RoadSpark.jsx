// The hint of love on the whole road (round 6): every now and then a small light sets out on their line, from wherever
// one is looking, and runs along it towards today. One element, one motion the phone does by itself; none while the road is
// being scrolled, and none with Reduce Motion.
import { useEffect, useRef } from "react";
import { still } from "../../../shared/edit/motion.js";
import { pointsOf, WIDE } from "./roadWay.js";
import { sideIn, spotIn } from "./roadRows.js";

const REST = [5200, 13500]; // the first one, and between two
export default function RoadSpark({ rows, on, night, behind, scroll }) {
  const node = useRef(null);
  useEffect(() => {
    if (!on || still()) return undefined;
    let [timer, was, motion] = [0, -1, null];
    /** Their line over the hills that can be seen now, from the lowest up to today, in points of the page. */
    const trail = () => {
      const [list, k] = [behind.current, behind.current.offsetWidth / WIDE];
      const [from, to] = [scroll.current.scrollTop - 30, scroll.current.scrollTop + scroll.current.offsetHeight + 30];
      const found = [];
      for (let i = 1; i < rows.length - 1; i += 1) {
        const hill = list.children[i];
        const top = list.offsetTop + hill.offsetTop;
        if (top + hill.offsetHeight < from || top > to) continue;
        const spot = spotIn(rows, i);
        for (const [x, y] of pointsOf(sideIn(rows, i), rows[i].h, spot.low, spotIn(rows, i - 1), spotIn(rows, i + 1), 24, -14, spot.high)) {
          const at = top + y * k;
          if (y >= 0 && y < rows[i].h && at > from && at < to) found.push([x * k + list.offsetLeft, at]);
        }
      }
      return found.reverse();
    };
    const go = () => {
      const now = scroll.current?.scrollTop;
      if (now == null) return;
      const quiet = now === was && !document.hidden;
      was = now;
      const way = quiet ? trail() : [];
      if (way.length > 8) {
        let far = 0;
        const gone = way.map(([x, y], i) => (far += i ? Math.hypot(x - way[i - 1][0], y - way[i - 1][1]) : 0));
        motion = node.current.animate(way.map(([x, y], i) => ({ transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`, opacity: Math.min(1, gone[i] / 70, (far - gone[i]) / 50), offset: gone[i] / far })), { duration: 900 + far * 4.4, easing: "cubic-bezier(.35, 0, .55, 1)" });
      }
      timer = setTimeout(go, quiet ? REST[1] : 1600);
    };
    timer = setTimeout(() => ((was = scroll.current?.scrollTop), go()), REST[0]);
    return () => (clearTimeout(timer), motion?.cancel());
  }, [rows, on, behind, scroll]);
  return (
    <span ref={node} className="rd-spark" aria-hidden="true">
      <svg viewBox="-17 -17 34 34" focusable="false">
        <circle r="17" fill={night ? "url(#rd-lampff9db0)" : "#fff"} opacity={night ? 1 : 0.35} />
        <circle r="9.500" fill={night ? "url(#rd-lamp)" : "#fff"} opacity={night ? 1 : 0.8} />
        <path d="M0 4.800C-2.400 2.900-5.600.7-5.600-2.400-5.600-5.300-1.600-6.300 0-3.200 1.600-6.300 5.600-5.300 5.600-2.400 5.600.7 2.400 2.900 0 4.800Z" fill={night ? "#fff8ec" : "#e8455f"} />
      </svg>
    </span>
  );
}
