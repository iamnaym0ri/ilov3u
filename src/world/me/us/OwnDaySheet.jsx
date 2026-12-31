// A day of their own on the road (round 6): what it is, in their words or one of the ideas, the day on a small calendar with
// everything that's already on their road, its charm, and whether it comes back every year.
import { useEffect, useRef, useState } from "react";
import { EditField, EditSheet } from "../../../shared/edit/EditPencil.jsx";
import { still } from "../../../shared/edit/motion.js";
import { phoneDay } from "../../../lib/days.js";
import { TITLE_MAX, milestoneBody, useSaveMilestone } from "../../../lib/milestones.js";
import { haptic } from "../../../lib/native.js";
import { CHARM_KEYS, Charm } from "./charms.jsx";
import KeepDaysSheet from "./KeepDaysSheet.jsx";
import MonthCalendar, { said } from "./MonthCalendar.jsx";
import { dayOfDate } from "./milestones.js";
import "./sheets.css";

/** [its words, its charm, whether one keeps it every year] */
const IDEAS = [
  ["our first kiss", "heart", true],
  ["our first date", "teapot", true],
  ["moved in", "house", false],
  ["first trip", "plane", false],
  ["we got the cat", "paw", false],
  ["said “i love you”", "swans", true],
  ["our song", "record", false],
  ["first concert", "guitar", false],
  ["we got engaged", "ring", true],
  ["we see each other again", "balloon", false],
];
const CHARMS = ["heart", "star", ...CHARM_KEYS.filter((key) => !["heart", "star"].includes(key))];
const NONE = { title: "", date: "", charm: "star", yearly: false };

/** A row with a switch. */
export const SwitchRow = ({ checked, onChange, label, hint, children = null }) => (
  <button type="button" className="us-switch-row" role="switch" aria-checked={checked} aria-label={hint ? `${label}. ${hint}` : label} onClick={() => (haptic("light"), onChange(!checked))}>
    {children}
    <span className="us-switch-row__words" aria-hidden="true">
      <b>{label}</b>
      {hint && <span>{hint}</span>}
    </span>
    <span className={`us-switch${checked ? " is-on" : ""}`} aria-hidden="true" />
  </button>
);

/** `draft`: null (closed), {} (a new one) or its place on the road; `since`; `list`: their road, for the calendar's marks. */
export default function OwnDaySheet({ draft, since, list, them = null, onClose }) {
  const [now, setNow] = useState(NONE);
  const [keeping, setKeeping] = useState(false);
  const save = useSaveMilestone();
  const today = phoneDay();
  const start = useRef(NONE);
  const row = useRef(null);
  const name = useRef(null);
  const calendar = useRef(null);
  // (The kept day itself: on the road it may share its hill with another, or be there again every year.)
  const kept = draft?.of ?? (draft?.id ? { ...draft, title: draft.title ?? draft.label } : null);
  // (Only whoever wrote a thing can change it, here as everywhere: the other one looks at it.)
  const theirs = kept?.mine === false;
  useEffect(() => {
    if (!draft) return;
    start.current = kept ? { title: kept.title, date: kept.date, charm: kept.charm ?? "star", yearly: Boolean(kept.yearly) } : { ...NONE, date: today };
    setNow(start.current);
  }, [draft]); // eslint-disable-line react-hooks/exhaustive-deps
  const change = (more) => setNow((had) => ({ ...had, ...more }));
  // The charm that's chosen is in sight.
  useEffect(() => {
    const [box, one] = [row.current, row.current?.querySelector('[aria-checked="true"]')];
    if (one) box.scrollTo({ left: one.offsetLeft - (box.offsetWidth - one.offsetWidth) / 2, behavior: still() ? "auto" : "smooth" });
  }, [now.charm, draft]);
  const body = milestoneBody(now);
  const there = now.date && list.find((m) => m.date === now.date && !(kept && m.of?.id === kept.id));
  const ahead = now.date > today;
  return (
    <>
      <EditSheet
        open={Boolean(draft)}
        title={theirs ? "a day from " + (them?.trim() || "them") : kept ? "your day" : "a day of your own"}
        subtitle={theirs ? `only ${them?.trim() || "they"} can change this one` : undefined}
        doneOnly={theirs}
        onClose={onClose}
        dirty={["title", "charm", "yearly"].some((key) => now[key] !== start.current[key]) || Boolean(kept && now.date !== kept.date)}
        needs={[
          !now.title.trim() && { at: name, say: "what happened" },
          (!now.date || now.date < since) && { at: calendar, say: now.date ? "a day since you two" : "its day" },
          now.title.trim() && now.date && now.date >= since && !body && { at: name, say: "other words for it" },
        ]}
        so="it’s on your road"
        saving={save.isPending}
        error={save.error?.message ?? null}
        onSave={theirs ? undefined : () => save.mutateAsync({ id: kept?.id, ...now }).then(() => haptic("success"))}
        onDelete={kept && !theirs ? () => save.mutateAsync({ id: kept.id, remove: true }) : undefined}
        deleteLabel="Take it off the road"
      >
        <div className={`st-own__all${theirs ? " is-theirs" : ""}`} inert={theirs}>
        <div className="st-own__words">
          <EditField label="what happened, or will">
            <input ref={name} type="text" value={now.title} maxLength={TITLE_MAX} enterKeyHint="done" autoComplete="off" onChange={(event) => change({ title: event.target.value })} onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()} />
          </EditField>
          {!kept && (
            <div className="st-own__row" data-sheet-no-drag="" role="group" aria-label="ideas">
              {IDEAS.map(([title, charm, yearly]) => (
                <button key={title} type="button" className="st-own__idea" aria-pressed={now.title === title} onClick={() => (haptic("light"), document.activeElement?.blur?.(), change({ title, charm, yearly }))}>
                  <Charm name={charm} size={26} />
                  {title}
                </button>
              ))}
            </div>
          )}
        </div>
        <div ref={calendar} className="st-own__day">
          <MonthCalendar value={now.date} today={today} since={since} list={list} onChange={(date) => (document.activeElement?.matches?.("input") && document.activeElement.blur(), change({ date }))} />
          {now.date && (
            <p className="st-own__said" aria-live="polite">
              <b>{said(now.date)}</b>
              <span>
                day {dayOfDate(since, now.date).toLocaleString("en-GB")}
                {there ? `, ${there.label}` : now.date === today ? ", today" : ahead ? ", still to come" : ""}
              </span>
            </p>
          )}
        </div>
        <div className="edit-field">
          <span className="edit-field__label" id="st-charm-label">its charm</span>
          <div ref={row} className="st-own__row st-own__charms" data-sheet-no-drag="" role="radiogroup" aria-labelledby="st-charm-label">
            {CHARMS.map((key) => (
              <button key={key} type="button" role="radio" aria-checked={now.charm === key} aria-label={key} onClick={() => (haptic("light"), change({ charm: key }))}>
                <Charm name={key} size={36} />
              </button>
            ))}
          </div>
        </div>
        <SwitchRow checked={now.yearly} onChange={(yearly) => change({ yearly })} label="every year" hint="it comes back on your road, one year on and two and three" />
        </div>
        <button type="button" className="st-own__more" onClick={() => (haptic("light"), setKeeping(true))}>
          choose which other days are on your road
        </button>
      </EditSheet>
      <KeepDaysSheet open={keeping} onClose={() => setKeeping(false)} />
    </>
  );
}
