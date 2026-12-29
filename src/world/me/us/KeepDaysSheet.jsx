// Which of the days everybody has are on their road (round 6): one switch for each kind, the same for both of them.
import { EditSheet } from "../../../shared/edit/EditPencil.jsx";
import { useBirthdayWords } from "../../../lib/birthday.js";
import { useRoadDays, useSaveRoadDays } from "../../../lib/milestones.js";
import { haptic } from "../../../lib/native.js";
import { Charm } from "./charms.jsx";
import { OCCASIONS } from "./occasions.js";
import "./sheets.css";
import "./stops.css";

export default function KeepDaysSheet({ open, onClose }) {
  const kept = useRoadDays();
  const save = useSaveRoadDays();
  const { mine, theirs } = useBirthdayWords().birthdays;
  const born = mine && theirs ? "both of them" : mine ? "yours. theirs comes when it’s on their profile" : theirs ? "theirs. yours comes when it’s on your profile" : "once they’re on your profiles";
  const change = (key, on) => (haptic("light"), save(OCCASIONS.map((one) => one.key).filter((one) => (one === key ? on : kept.includes(one)))));
  return (
    <EditSheet open={open} title="days on your road" subtitle="the road is the same for both of you" onClose={onClose} doneOnly>
      <div className="st-keep">
        {OCCASIONS.map((one) => {
          const on = kept.includes(one.key);
          const hint = one.key === "birthday" ? born : one.when;
          return (
            <button key={one.key} type="button" className="us-switch-row" role="switch" aria-checked={on} aria-label={`${one.name}. ${hint}`} onClick={() => change(one.key, !on)}>
              <Charm name={one.charm} size={34} />
              <span className="us-switch-row__words" aria-hidden="true">
                <b>{one.name}</b>
                <span>{hint}</span>
              </span>
              <span className={`us-switch${on ? " is-on" : ""}`} aria-hidden="true" />
            </button>
          );
        })}
      </div>
    </EditSheet>
  );
}
