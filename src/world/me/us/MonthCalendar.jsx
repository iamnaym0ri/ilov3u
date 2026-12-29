// A small month to choose a day from, with everything that's on their road marked on it (round 6): birthdays, valentine's,
// the hundreds, their own. A swipe or the arrows go from month to month, the month's name opens all the months of a year.
// Always six rows, so nothing jumps under the finger.
import { useMemo, useRef, useState } from "react";
import { haptic } from "../../../lib/native.js";
import { Charm } from "./charms.jsx";
import { moodOf } from "./occasions.js";

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const two = (n) => String(n).padStart(2, "0");
const text = (y, m, d) => `${y}-${two(m + 1)}-${two(d)}`;
/** The day a week begins with where this phone is (0 is sunday). */
function weekStart() {
  try {
    const here = new Intl.Locale(navigator.language);
    return ((here.getWeekInfo?.() ?? here.weekInfo)?.firstDay ?? 1) % 7;
  } catch {
    return 1;
  }
}
/** "sat 14 february 2026" */
export const said = (date) => {
  const [y, m, d] = date.split("-").map(Number);
  return `${DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${d} ${MONTHS[m - 1]} ${y}`;
};

const Arrow = ({ back }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={back ? "M15 5.500 8.500 12 15 18.500" : "M9 5.500 15.500 12 9 18.500"} /></svg>
);
/** What marks a day: the charm of their own and of the days everybody has, a flag for a big one, a bead for a small one. */
function Mark({ m }) {
  const mood = moodOf(m);
  if (m.own) return <Charm name={m.of?.charm ?? m.charm} size={19} />;
  if (m.occasion) return <Charm name={m.charm} size={19} />;
  if (mood === "small") return <i className="st-cal__bead" />;
  return <svg width="15" height="15" viewBox="0 0 15 15" aria-hidden="true"><path d="M3.500 14V1.500" fill="none" stroke="#46152a" strokeWidth="1.700" strokeLinecap="round" /><path d="M3.500 1.500C7 0 9 4 13.500 2.500 12 5 12.500 7 13.500 8.500 9 9.500 7 6.500 3.500 8Z" fill="#d6304f" stroke="#46152a" strokeWidth="1.200" strokeLinejoin="round" /></svg>;
}

/** `value`: the day chosen (YYYY-MM-DD); `today`; `since`: nothing before it can be chosen; `until`: nothing after it; `list`: their road (milestones.js). */
export default function MonthCalendar({ value, onChange, today, since = null, until = null, list = [] }) {
  const [[y, m], setMonth] = useState(() => (value || today).split("-").map((n, i) => (i === 1 ? n - 1 : Number(n))));
  const [way, setWay] = useState(0); // where the month came from
  const [months, setMonths] = useState(false); // all of a year's
  const start = useMemo(weekStart, []);
  const marks = useMemo(() => new Map(list.map((one) => [one.date, one])), [list]);
  // (Chosen somewhere else: the month goes there.)
  const [was, setWas] = useState(value);
  if (value !== was) {
    setWas(value);
    if (value) setMonth(value.split("-").map((n, i) => (i === 1 ? n - 1 : Number(n))));
  }
  const first = new Date(Date.UTC(y, m, 1)).getUTCDay();
  const many = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const lead = (first - start + 7) % 7;
  const [firstMonth, lastMonth] = [since?.slice(0, 7) ?? "0000", until?.slice(0, 7) ?? "9999"];
  const at = `${y}-${two(m + 1)}`;
  const [canBack, canOn] = months ? [String(y) > firstMonth.slice(0, 4), String(y) < lastMonth.slice(0, 4)] : [at > firstMonth, at < lastMonth];
  const turn = (by) => {
    if (by < 0 ? !canBack : !canOn) return;
    haptic("selection");
    setWay(by);
    setMonth(([year, month]) => (months ? [year + by, month] : [year + Math.floor((month + by) / 12), (month + by + 12) % 12]));
  };
  // ---------- a swipe ----------
  const touch = useRef(null);
  const down = (event) => (touch.current = [event.clientX, event.clientY]);
  const up = (event) => {
    const from = touch.current;
    touch.current = null;
    if (!from) return;
    const [dx, dy] = [event.clientX - from[0], event.clientY - from[1]];
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.6) turn(dx < 0 ? 1 : -1);
  };
  const cell = (d) => {
    const date = text(y, m, d);
    const mark = marks.get(date);
    const off = (since && date < since) || (until && date > until);
    return (
      <button key={d} type="button" className="st-cal__day" data-marked={(mark && !off) || undefined} disabled={off || undefined} data-today={date === today || undefined} aria-pressed={date === value} aria-label={`${said(date)}${date === today ? ", today" : ""}${mark ? `, ${mark.label}` : ""}`} onClick={() => (haptic("selection"), onChange(date))}>
        <b>{d}</b>
        {mark && !off && <span className="st-cal__mark" aria-hidden="true"><Mark m={mark} /></span>}
      </button>
    );
  };
  return (
    <div className="st-cal" data-sheet-no-drag="">
      <div className="st-cal__head">
        <button type="button" className="st-cal__name" aria-expanded={months} onClick={() => (haptic("light"), setWay(0), setMonths(!months))} aria-label={months ? `back to ${MONTHS[m]}` : `${MONTHS[m]} ${y}. choose another month`}>
          {months ? y : `${MONTHS[m]} ${y}`}
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 9l7 7 7-7" /></svg>
        </button>
        <button type="button" disabled={!canBack} onClick={() => turn(-1)} aria-label={months ? "the year before" : "the month before"}><Arrow back /></button>
        <button type="button" disabled={!canOn} onClick={() => turn(1)} aria-label={months ? "the next year" : "the next month"}><Arrow /></button>
      </div>
      <div className="st-cal__page" onPointerDown={down} onPointerUp={up} onPointerCancel={() => (touch.current = null)}>
        {months ? (
          <div key={`y${y}`} className="st-cal__months" data-way={way || undefined}>
            {MONTHS.map((name, i) => {
              const key = `${y}-${two(i + 1)}`;
              return (
                <button key={name} type="button" disabled={key < firstMonth || key > lastMonth || undefined} aria-pressed={i === m} onClick={() => (haptic("selection"), setWay(0), setMonth([y, i]), setMonths(false))}>
                  {name}
                </button>
              );
            })}
          </div>
        ) : (
          <>
            <div className="st-cal__week" aria-hidden="true">{DAYS.map((_, i) => <span key={i}>{DAYS[(i + start) % 7].slice(0, 2)}</span>)}</div>
            <div key={at} className="st-cal__days" data-way={way || undefined}>
              {lead > 0 && <span style={{ gridColumn: `span ${lead}` }} />}
              {Array.from({ length: many }, (_, i) => cell(i + 1))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
