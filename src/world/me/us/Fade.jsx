// One picture that turns into the next (round 5, the distance card): nothing in the scene is ever swapped at once. The new
// one comes up over the old one; the old one stays until it's covered and then goes too, so nothing between them shines
// through. With another `shape` (the land itself is another) the old one goes while the new one comes, so nothing of it
// stands there twice for long. With `cross` both go at the same time (what falls, what's worn: there's nothing to cover).
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { still as calm } from "../../../shared/edit/motion.js";

const run = (node, from, to, ms) => node?.animate?.([{ opacity: from }, { opacity: to }], { duration: ms, easing: "cubic-bezier(.4, 0, .4, 1)", fill: "both" });

/** `by`: what the picture is of; as it changes, the new `children` take over. `by` null: nothing (what was there goes). */
export default function Fade({ by, shape = "", children, ms = 1500, cross = false, first = false, className = "" }) {
  const nodes = useRef(new Map());
  const [list, setList] = useState(() => (by == null ? [] : [{ by, shape, n: 0, first: true }]));
  const count = useRef(0);
  const drawn = useRef(new Map()); // what each one looked like when it was the newest
  const newest = list.at(-1);
  if ((newest && !newest.leaving ? newest.by : null) !== (by ?? null)) {
    const kept = list.slice(-2).map((one) => (one.leaving ? one : { ...one, leaving: true }));
    setList(by == null ? kept : [...kept, { by, shape, n: (count.current += 1) }]);
  } else if (newest && !newest.leaving) drawn.current.set(newest.n, children);
  const started = useRef(new Set());
  useLayoutEffect(() => {
    for (const one of list) {
      const node = nodes.current.get(one.n);
      const come = `in ${one.n}`;
      const go = `out ${one.n}`;
      if (!started.current.has(come)) {
        started.current.add(come);
        if ((!one.first || first) && !calm()) {
          const comes = run(node, 0, 1, ms);
          comes?.finished.then(() => comes.cancel(), () => {}); // (it's there: no layer kept for nothing)
        }
      }
      if (one.leaving && !started.current.has(go)) {
        started.current.add(go);
        const now = getComputedStyle(node).opacity;
        const covered = !cross && list.at(-1) !== one;
        const other = covered && list.at(-1).shape !== one.shape;
        setTimeout(() => {
          const leave = calm() ? null : run(node, covered ? 1 : now, 0, other ? ms * 0.62 : covered ? 420 : ms * 0.7);
          const done = () => setList((all) => all.filter((other) => other.n !== one.n));
          if (leave) leave.finished.then(done, done);
          else done();
        }, covered && !calm() ? (other ? ms * 0.3 : ms) : 0);
      }
    }
  }, [list]); // eslint-disable-line react-hooks/exhaustive-deps
  // A tab that was put away comes back with what's true now, and nothing half gone.
  useEffect(() => () => setList((all) => all.filter((one) => !one.leaving)), []);
  return list.map((one) => (
    <div key={one.n} ref={(node) => void (node ? nodes.current.set(one.n, node) : nodes.current.delete(one.n))} className={`fade ${className}`.trim()}>
      {one === newest && !one.leaving ? children : drawn.current.get(one.n)}
    </div>
  ));
}
