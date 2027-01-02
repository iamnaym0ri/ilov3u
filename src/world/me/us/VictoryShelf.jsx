// The end of the road (round 6): a day of their own to add, and the little victories, things they did and not days that passed,
// as small trophies on a wooden shelf. Each grows richer with every step (its foot goes from wood over silver to gold, then
// laurels), what isn't won yet stands there dotted, and the one they're nearest to says how little is missing. A new one is
// celebrated once, when it's first seen; what was won stays won, also when a streak begins anew (this phone remembers it). Tapped, one
// that's won opens, to be celebrated with the other one (round 15: WinSheet.jsx; the trophies themselves: trophies.jsx).
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { haptic } from "../../../lib/native.js";
import { still } from "../../../shared/edit/motion.js";
import { Burst } from "./celebrate.jsx";
import { Charm } from "./charms.jsx";
import KeepDaysSheet from "./KeepDaysSheet.jsx";
import { nearestWin, newWins } from "./milestones.js";
import { Trophy } from "./trophies.jsx";
import { nameOf } from "./wins.js";
import { hadWins, sawWins } from "./winsKept.js";

const short = (n) => n.toLocaleString("en-GB");

/** `wins`: milestones.js victories; `flags`: those that stand by the road; `onAdd`: a day of their own; `onOpen([flag])`: one of them, to look at. */
const VictoryShelf = memo(function VictoryShelf({ wins, flags, onAdd, onOpen }) {
  const [before] = useState(hadWins);
  const [keeping, setKeeping] = useState(false);
  const [seen, setSeen] = useState(false); // the shelf is in sight
  const [touched, setTouched] = useState({});
  const shelf = useRef(null);
  const fresh = useMemo(() => new Set(newWins(wins, before)), [wins, before]);
  useEffect(() => {
    if (!shelf.current) return undefined;
    const watch = new IntersectionObserver(
      (reports) => {
        if (!reports.at(-1).isIntersecting) return;
        watch.disconnect();
        setSeen(true);
        sawWins(wins);
        if (fresh.size) setTimeout(() => haptic("success"), 500);
      },
      { threshold: 0.35 },
    );
    watch.observe(shelf.current);
    return () => watch.disconnect();
  }, [wins, fresh]);
  const near = nearestWin(wins);
  const touch = (win) => {
    haptic(win.level ? "medium" : "light");
    setTouched((now) => ({ ...now, [win.key]: (now[win.key] ?? 0) + 1 }));
    if (!win.level) return;
    // (It hops first; then it can be looked at, and celebrated. One from before this phone counted has no day.)
    const name = nameOf(win.key, win.level);
    const flag = flags.find((one) => one.name === name) ?? { name, key: win.key, icon: win.icon, level: win.level, n: win.at, words: win.won.at(-1), on: null, cheer: null };
    setTimeout(() => onOpen([flag]), still() ? 0 : 420);
  };
  return (
    <section className="road-end" data-row="">
      <button type="button" className="road-end__add" onClick={onAdd}>
        <Charm name="star" size={30} ghost /> add a day of your own
      </button>
      <button type="button" className="st-end__keep" onClick={() => (haptic("light"), setKeeping(true))}>
        choose which days are on your road
      </button>
      <h3>little victories</h3>
      {near && (
        <div className="st-near">
          <span className="st-near__cup" aria-hidden="true"><Trophy icon={near.icon} level={0} n={short(near.next.at)} /></span>
          <span className="st-near__words">
            <b>only {near.next.more}</b>
            <span>and you have {near.next.words}</span>
            <i className="st-near__way" aria-hidden="true"><i style={{ transform: `scaleX(${Math.max(0.03, near.next.share).toFixed(3)})` }} /></i>
          </span>
        </div>
      )}
      <ul ref={shelf} className="st-shelf" data-seen={seen || undefined}>
        {wins.map((win, i) => {
          const isNew = fresh.has(win.key);
          const words = win.level ? win.won.at(-1) : win.next.words;
          const more = !win.next ? "all of them, wow" : win.level ? `next: ${short(win.next.at)}` : "waiting for you two";
          return (
            <li key={win.key} style={{ "--i": i }} data-none={!win.level || undefined} data-new={(isNew && seen) || undefined}>
              <button type="button" onClick={() => touch(win)} aria-label={`${words}. ${isNew ? "new. " : ""}${more}`}>
                <span key={touched[win.key] ?? 0} className="st-shelf__cup" data-touched={(touched[win.key] > 0 && !still()) || undefined}>
                  <Trophy icon={win.icon} level={win.level} n={short(win.at || win.next.at)} />
                </span>
                <Burst kind={win.level ? "stars" : "sparks"} n={(touched[win.key] ?? 0) + (isNew && seen ? 1 : 0)} many={win.level ? 9 : 4} wide={0.8} />
                {isNew && <em>new</em>}
              </button>
              <span className="st-shelf__words" aria-hidden="true">
                <b>{words}</b>
                <small>{more}</small>
              </span>
            </li>
          );
        })}
      </ul>
      <KeepDaysSheet open={keeping} onClose={() => setKeeping(false)} />
    </section>
  );
});
export default VictoryShelf;
