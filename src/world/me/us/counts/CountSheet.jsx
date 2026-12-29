// "the countdown": how the days until they meet are drawn, for both of them (round 6). The one they have runs at the top as
// it will on the page; under it every design, with their own numbers. A tap is the choice: the other phone has it too.
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSavePageTitle } from "../../../../lib/pageTitle.js";
import { haptic } from "../../../../lib/native.js";
import Sheet from "../../../chat/theme/Sheet.jsx";
import { PlusMark, TryingOn, plusSaid, stays, usePlusGate, useStays } from "../../../plus/gate.jsx";
import { Countdown, Strip } from "../ApartCard.jsx";
import Count from "./Count.jsx";
import { COUNTS, countOf, isFreeCount } from "./list.js";
import "./countSheet.css";

const SHELVES = [["quiet", "simple"], ["alive", "with a little life"]];

const labelOf = (key) => COUNTS.find((one) => one.key === key)?.label ?? "";

const Choice = memo(function Choice({ one, on, mark, left, share, onPick }) {
  return (
    <button type="button" role="radio" aria-checked={on} className="mcs-one" aria-label={mark ? `${one.label}${plusSaid(mark)}` : undefined} onClick={() => onPick(one.key)}>
      <span className="mcs-one__plate"><span>{one.key === "strip" ? <Strip parts={left} drawn={share} /> : <Count design={one.key} left={left} share={share} still />}</span></span>
      <span className="mcs-one__name">{one.label}</span>
      {mark && <PlusMark />}
    </button>
  );
});

function Body({ design, target, zone, share }) {
  const save = useSavePageTitle();
  const gate = usePlusGate();
  const [pick, setPick] = useState(countOf(design) ?? "strip");
  // The small ones stand still at the moment the sheet was opened.
  const left = useMemo(() => {
    const ms = Math.max(0, target - Date.now());
    return { days: Math.floor(ms / 86_400_000), hours: Math.floor(ms / 3_600_000) % 24, minutes: Math.floor(ms / 60_000) % 60, seconds: Math.floor(ms / 1000) % 60 };
  }, [target]);
  // Kept once the finger has settled (trying six on is one change for the other phone, not six), or as the sheet goes.
  const kept = useRef(pick);
  const now = useRef(pick);
  const keep = useRef(null);
  // A plus one runs at the top as soon as it's tapped; it's only kept with "keep it".
  const [had, setHad] = useState(pick);
  const marks = (key) => gate.marks(isFreeCount(key) || key === had);
  keep.current = () => {
    if (now.current === kept.current) return;
    kept.current = now.current;
    setHad(now.current);
    save.mutate({ count: countOf(now.current) });
  };
  useEffect(() => {
    if (marks(pick)) return undefined;
    now.current = pick;
    const timer = setTimeout(() => keep.current(), 900);
    return () => clearTimeout(timer);
  }, [pick]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => keep.current(), []);
  // It opens where the one they have is.
  const all = useRef(null);
  useEffect(() => {
    // (a frame later: the sheet itself is only open then)
    const frame = requestAnimationFrame(() => {
      const box = all.current, on = box?.querySelector('[aria-checked="true"]');
      if (on) box.scrollTop = Math.max(0, on.offsetTop - 60);
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  const choose = useCallback((key) => {
    haptic("selection");
    setPick(key);
  }, []);
  useStays(gate.on, () => pick !== had && put(pick));
  const put = (key) => {
    now.current = key;
    setPick(key);
    keep.current();
  };
  return (
    <>
      <div className="mcs-now"><div key={pick} className="mcs-now__in"><Countdown target={target} zone={zone} share={share} design={pick} /></div></div>
      <div ref={all} className="mcs-all">
        {SHELVES.map(([kind, label]) => (
          <div key={kind} className="mcs-shelf" role="radiogroup" aria-label={label}>
            <p aria-hidden="true">{label}</p>
            <div>{COUNTS.filter((one) => one.kind === kind).map((one) => <Choice key={one.key} one={one} on={pick === one.key} mark={marks(one.key)} left={left} share={share} onPick={choose} />)}</div>
          </div>
        ))}
      </div>
      {marks(pick) && (
        <TryingOn
          name={labelOf(pick)}
          onBack={() => put(had)}
          onKeep={() => gate.may({ ok: false, reason: "count", name: `“${labelOf(pick)}”`, art: <span className="pl-count"><Count design={pick} left={left} share={share} still /></span>, free: { words: `keep ${labelOf(had)}`, act: () => put(had) }, kept: stays })}
        />
      )}
    </>
  );
}

/** `at`: { target, zone, share } of the countdown on the page, null while the sheet is closed. */
export default function CountSheet({ at, design, onClose }) {
  if (!at) return null;
  return (
    <Sheet title="the countdown" className="mcs" onClose={onClose}>
      <Body design={design} {...at} />
    </Sheet>
  );
}
