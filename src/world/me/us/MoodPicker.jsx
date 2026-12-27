// How are you today: the sixteen feelings, and the social battery. One picker for the whole app (round 4): inside "your
// half" in Us (HalfSheet.jsx) and in the sheet the jar opens (shared/DailyStyle.jsx). It saves as it's chosen, into the
// day's own sealed `mood` item (lib/days.js useSetToday), and both places read that same day, so what's chosen in one is
// chosen in the other at once.
import { useRef } from "react";
import { useSetToday } from "../../../lib/days.js";
import { haptic } from "../../../lib/native.js";
import { US_FEELINGS } from "../../../../shared/feelings.js";
import { FeelingMark, feelVars } from "./Feeling.jsx";
import BatteryPicker from "./BatteryPicker.jsx";
import "./moodPicker.css";

/** The sixteen, four by four, and one ring that goes to the chosen one, in that feeling's own colour. */
export function MoodTiles({ chosen, onChoose }) {
  const at = US_FEELINGS.findIndex((feeling) => feeling.key === chosen);
  const last = useRef(0);
  if (at >= 0) last.current = at;
  return (
    <div className="us-tiles" role="group" aria-label="how are you feeling?">
      <span className="us-tiles__ring" data-none={at < 0 || undefined} aria-hidden="true" style={{ ...feelVars(US_FEELINGS[last.current].key), "--col": last.current % 4, "--row": Math.floor(last.current / 4) }} />
      {US_FEELINGS.map((feeling) => {
        const on = chosen === feeling.key;
        return (
          <button key={feeling.key} type="button" className={`us-tile${on ? " is-on" : ""}`} style={feelVars(feeling.key)} aria-pressed={on} onClick={() => onChoose(on ? null : feeling.key)}>
            <span className="us-tile__face" aria-hidden="true">
              {/* (The chosen one plays its whole act; of the others one at a time does, now and then.) */}
              <FeelingMark feeling={feeling.key} size={40} life={on ? "full" : "soft"} />
            </span>
            <span className="us-tile__label">{feeling.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/** `today`: `{ feeling, battery }` (shared/feelings.js todayOf); `them`: the partner's name; `offline`: said by the sheet round it. */
export default function MoodPicker({ today, them = "your person", offline = false }) {
  const setToday = useSetToday();
  return (
    <>
      <section className="us-field">
        <p className="us-field__label">
          <span>how are you feeling?</span>
          <span className="us-field__aside">resets at midnight</span>
        </p>
        <MoodTiles
          chosen={today.feeling}
          onChoose={(feeling) => {
            haptic("selection");
            setToday.mutate({ feeling });
          }}
        />
      </section>
      <section className="us-field">
        <p className="us-field__label">
          <span>social battery</span>
          <span className="us-field__aside">drag across</span>
        </p>
        <BatteryPicker value={today.battery ?? 0} onChange={(battery) => setToday.mutate({ battery })} />
      </section>
      {(setToday.isError || offline) && <p className="us-picker__quiet">saved on this phone. it reaches {them} when you’re back online.</p>}
    </>
  );
}
