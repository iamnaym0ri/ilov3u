// The end of the road (round 6): a day of their own to add, and the little victories, things they did and not days that passed,
// as small trophies on a wooden shelf. Each grows richer with every step (its foot goes from wood over silver to gold, then
// laurels), what isn't won yet stands there dotted, and the one they're nearest to says how little is missing. A new one is
// celebrated once, when it's first seen; what was won stays won, also when a streak begins anew (this phone remembers it).
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { localStore } from "../../../lib/deviceUser.js";
import { haptic } from "../../../lib/native.js";
import { still } from "../../../shared/edit/motion.js";
import { Burst } from "./celebrate.jsx";
import { Charm } from "./charms.jsx";
import KeepDaysSheet from "./KeepDaysSheet.jsx";
import { nearestWin, newWins, victories } from "./milestones.js";
import { Num, heartAt } from "./stopParts.jsx";

const INK = "#46152a";
const line = { stroke: INK, strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" };
const thin = { ...line, strokeWidth: 1.3 };
// ---------- the trophies, each standing on 0 0 ----------
const WON = {
  talk: ({ s }) => (
    <>
      <path d="M-17-37C-17-43 17-43 17-37V-17C17-12 9-11 2-11L-6-3-6-11C-12-11-17-12-17-17Z" fill="#a9c8ee" {...line} />
      <path d="M11-41C15-40.500 17-39 17-37V-17C17-12 9-11 2-11 9-16 13-28 11-41Z" fill="#7aa7d9" />
      <path d="M-17-37C-17-43 17-43 17-37V-17C17-12 9-11 2-11L-6-3-6-11C-12-11-17-12-17-17Z" fill="none" {...line} />
      <path d={heartAt(0, -26.500, 1.25)} fill="#fffaf2" {...thin} />
      <path d="M-12.500-34C-11-36.500-8-37-6-37" fill="none" stroke="#fff" strokeWidth="2.200" strokeLinecap="round" />
      {s > 1 && <path d="M12-24C12-28 27-28 27-24V-14C27-11 24-10.500 22-10.500L23-5 17-10.500C13-10.500 12-12 12-14Z" fill="#ffd3da" {...line} />}
      {s > 1 && <path d="M17-17.500h.01M20-17.500h.01M23-17.500h.01" stroke={INK} strokeWidth="2.200" strokeLinecap="round" />}
    </>
  ),
  letter: ({ s }) => (
    <>
      {s > 1 && <path d="M-15-32 9-41 22-14-3-4Z" fill="#cbbcf0" {...line} />}
      {s > 2 && <path d="M15-33-9-42-21-15 4-5Z" fill="#f7ca75" {...line} />}
      <path d="M-20-31H20V-4H-20Z" fill="#fffaf2" {...line} />
      <path d="M-20-4-5-19M20-4 5-19" fill="none" {...thin} />
      <path d="M-20-31 0-13 20-31Z" fill="#ffe9d9" {...line} />
      <path d={heartAt(0, -17, 1.05)} fill="#d6304f" {...thin} />
    </>
  ),
  // A crane, folded from a note.
  note: ({ s }) => (
    <>
      <path d="M-3-12-25-33-9-31Z" fill="#f4a5b4" {...line} />
      <path d="M1-12 3-44-13-27Z" fill="#ffd3da" {...line} />
      <path d="M1-12 3-44 14-24Z" fill="#f4738b" {...line} />
      <path d="M6-13 26-33 24-38 29-31 11-7Z" fill="#ffd3da" {...line} />
      <path d="M-11-18 13-20 5-3-3-4Z" fill="#fffaf2" {...line} />
      <path d="M1-12 5-3M-11-18 5-3" fill="none" {...thin} />
      {s > 1 && <path d={heartAt(-19, -11, 0.72)} fill="#d6304f" {...thin} />}
    </>
  ),
  // A heart somebody holds with both arms.
  hug: ({ s }) => (
    <>
      <path d={heartAt(0, -22, 3.45)} fill="#e0405e" {...line} />
      <path d="M-19-30C-18-36-14-38-10-37" fill="none" stroke="#ff9aa8" strokeWidth="3" strokeLinecap="round" />
      <path d="M-7-26h.01M7-26h.01" stroke={INK} strokeWidth="3.200" strokeLinecap="round" />
      <path d="M-2.500-22.500q2.500 2.400 5 0" fill="none" {...thin} strokeWidth="1.700" />
      <path d="M-25-16C-20-9-12-9-6-12M25-16C20-9 12-9 6-12" fill="none" stroke={INK} strokeWidth="8.600" strokeLinecap="round" />
      <path d="M-25-16C-20-9-12-9-6-12M25-16C20-9 12-9 6-12" fill="none" stroke="#f0c79a" strokeWidth="5.200" strokeLinecap="round" />
      {s > 1 && <path d={`${heartAt(-23, -40, 0.6)}${heartAt(24, -37, 0.72)}`} fill="#f4a5b4" {...thin} />}
    </>
  ),
  // A small machine from an arcade.
  play: ({ s }) => (
    <>
      <path d="M-14-2V-40C-14-46 14-46 14-40V-24L19-17V-2Z" fill="#8f78c9" {...line} />
      <path d="M14-24 19-17V-2H12V-20Z" fill="#6c569f" />
      <path d="M-10-37C-10-40 10-40 10-37V-25H-10Z" fill="#3a2d4f" {...thin} />
      <path d={heartAt(0, -31, 0.75)} fill="#ff8fa3" />
      <path d="M-14-20H17L19-15H-14Z" fill="#f7ca75" {...line} />
      <path d="M-7-17V-25" {...line} strokeWidth="2.200" />
      <path d="M-7-25h.01" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <path d="M-7-25h.01" stroke="#e0405e" strokeWidth="3.600" strokeLinecap="round" />
      <path d="M4-17.500h.01M10-17.500h.01" stroke="#c32344" strokeWidth="3.600" strokeLinecap="round" />
      {s > 1 && <path d="M-22-2V-13H-14M-22-13C-22-17-14-17-14-13" fill="#7fb37a" {...thin} />}
    </>
  ),
  flame: ({ s }) => (
    <>
      <path d="M0-46C2-38 14-33 14-20 14-10 7-7 0-7S-14-10-14-20C-14-26-11-30-8-33-7-29-5-27-3-26-6-34-3-41 0-46Z" fill="#ff9a2e" {...line} />
      <path d="M0-29C1-24 7-22 7-16 7-11 3-9 0-9S-7-11-7-16C-7-21-1-23 0-29Z" fill="#fff0b3" />
      <path d="M-17-10H17C16-3 10 0 5 0H-5C-10 0-16-3-17-10Z" fill={s > 2 ? "#f0b84c" : "#c98f5c"} {...line} />
      <path d="M-12-6C-10-3-7-2-4-2" fill="none" stroke="#fff" strokeWidth="1.800" strokeLinecap="round" opacity=".6" />
    </>
  ),
};
const FEET = [["#c98f5c", "#a3714a"], ["#e6e0ee", "#b9adc9"], ["#f7ca75", "#d99a35"], ["#f4a5b4", "#d6637c"], ["#d6304f", "#a81e3b"]];
/** One trophy. `level`: how many steps are won (0: only its shape, dotted). `n`: the number on its foot. */
export function Trophy({ icon, level, n }) {
  const One = WON[icon];
  const [foot, deep] = FEET[Math.min(FEET.length, Math.max(1, level)) - 1];
  return (
    <svg viewBox="-34 -52 68 68" aria-hidden="true" focusable="false" data-none={!level || undefined}>
      {level > 2 && (
        <g fill="none" strokeLinecap="round">
          <path d="M-12 1C-32-6-35-28-24-43M12 1C32-6 35-28 24-43" stroke="#5a9f66" strokeWidth="1.800" />
          {[[-22, -5, 40], [-28, -14, 62], [-30, -24, 84], [-28, -34, 106]].map(([x, y, turn]) => <g key={y}><path d="M0 0C3-4 8-4 11-1 8 3 3 3 0 0Z" fill="#7fb37a" stroke={INK} strokeWidth="1" transform={`translate(${x} ${y}) rotate(${turn + 80})`} /><path d="M0 0C3-4 8-4 11-1 8 3 3 3 0 0Z" fill="#7fb37a" stroke={INK} strokeWidth="1" transform={`translate(${-x} ${y}) scale(-1 1) rotate(${turn + 80})`} /></g>)}
        </g>
      )}
      <g transform={level > 2 ? "translate(0 1) scale(.86)" : "translate(0 1)"} data-top="">
        <One s={Math.max(1, level)} />
      </g>
      <path d="M-20 1H20L22 14H-22Z" fill={foot} {...line} />
      <path d="M13 1H20L22 14H14Z" fill={deep} opacity=".55" />
      <Num text={String(n)} x={0} y={12} h={8.600} most={36} fill={level === 5 ? "#fffaf2" : INK} />
    </svg>
  );
}

const MARK = "road-wins"; // { key: level }: what this phone has seen won
const had = () => {
  try {
    return JSON.parse(localStore.getItem(MARK));
  } catch {
    return null;
  }
};
const short = (n) => n.toLocaleString("en-GB");

/** `numbers`: what they've done (milestones.js victories); `onAdd`: a day of their own. */
const VictoryShelf = memo(function VictoryShelf({ numbers, onAdd }) {
  const [before] = useState(had);
  const wins = useMemo(() => victories(numbers, before ?? {}), [numbers, before]);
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
        localStore.setItem(MARK, JSON.stringify(Object.fromEntries(wins.map((win) => [win.key, win.level]))));
        if (fresh.size) setTimeout(() => haptic("success"), 500);
      },
      { threshold: 0.35 },
    );
    watch.observe(shelf.current);
    return () => watch.disconnect();
  }, [wins, fresh]);
  const near = nearestWin(wins);
  const touch = (win) => (haptic(win.level ? "medium" : "light"), setTouched((now) => ({ ...now, [win.key]: (now[win.key] ?? 0) + 1 })));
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
