import { useEffect, useMemo, useRef, useState } from "react";
import { EditPencil, EditField, EditSheet } from "../../shared/edit/EditPencil.jsx";
import { countdown, formatLocal, parseLocal, progress } from "../../../shared/meetCountdown.js";
import { OWN_REGION_TEXT, PARTNER_REGION_TEXT, roundDistance } from "../../../shared/distance.js";
import { clockFormat, clockText, milesHere } from "../../../shared/phoneUnits.js";
import { phoneZone } from "../../../shared/timeZone.js";
import { usePartnerClock } from "../../lib/session.js";
import { useDistance, useDistanceSwitch, useSaveSpaceValue, useSpaceValues } from "../../lib/days.js";
import { MEETING, clearedBody, countdownBody } from "./widgetValues.js";

// "Until we meet" on both their tabs: a countdown to when they next see each other and a bar that
// fills as the wait passes. Either of them sets it from the pencil. Since phase 5c it reads the
// space's sealed `meeting` item (4b's, the Con widget's too) on the phone, each of them on their own
// clock, and once both have turned distance on it says how far apart they are ("about 120 km",
// "close by"), never on a map (decision M6). The date maths lives in shared/meetCountdown.js.

/** Now, ticking once a second while the tab is on screen (and not at all while it's hidden). */
function useNow(active) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return undefined;
    let timer = 0;
    const tick = () => {
      setNow(Date.now());
      timer = setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
    };
    const start = () => {
      clearTimeout(timer);
      if (!document.hidden) tick();
    };
    start();
    document.addEventListener("visibilitychange", start);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", start);
    };
  }, [active]);
  return now;
}

// The clock as the phone has it (12 or 24 hours; shared/phoneUnits.js).
const clock = (now, timeZone) => clockText(now, { timeZone });
const when = (instant, timeZone) =>
  clockFormat({ timeZone, weekday: "short", day: "numeric", month: "short" }).format(instant).toLowerCase();
const day = (instant, timeZone) => new Intl.DateTimeFormat("en-GB", { timeZone, day: "numeric", month: "short", year: "numeric" }).format(instant).toLowerCase();

/**
 * How far apart, once both have distance on; or where the switch stands. Phase 6c: where this
 * phone's App Store region has distance off (South Korea) there's no switch, only a line saying so;
 * where the partner's does, this phone says that instead (and offers only to stop sharing).
 */
function Distance({ state }) {
  const toggle = useDistanceSwitch();
  if (!state) return null;
  if (state.allowed === false)
    return (
      <div className="me-meet__distance-row">
        <p className="me-meet__distance me-meet__distance--quiet">{OWN_REGION_TEXT}</p>
      </div>
    );
  if (state.theirsRegionOff)
    return (
      <div className="me-meet__distance-row">
        <p className="me-meet__distance me-meet__distance--quiet">{PARTNER_REGION_TEXT}</p>
        {state.mine && (
          <button type="button" className="me-link-button" role="switch" aria-checked disabled={toggle.isPending} onClick={() => toggle.mutate(false)}>
            stop sharing
          </button>
        )}
      </div>
    );
  const words = state.km != null ? roundDistance(state.km, { miles: milesHere() }) : null;
  const waiting = state.mine && !state.theirs;
  return (
    <div className="me-meet__distance-row">
      {words ? (
        <p className="me-meet__distance" data-close={words.close ? "" : undefined}>
          <span aria-hidden="true">{words.close ? "♡" : "↔"}</span> {words.text}
        </p>
      ) : (
        <p className="me-meet__distance me-meet__distance--quiet">
          {waiting ? "distance shows once they turn it on too" : state.mine ? "finding where you both are…" : state.theirs ? "they’d like to see how far apart you are" : "see how far apart you are?"}
        </p>
      )}
      <button
        type="button"
        className="me-link-button"
        role="switch"
        aria-checked={Boolean(state.mine)}
        disabled={toggle.isPending}
        onClick={() => toggle.mutate(!state.mine)}
      >
        {state.mine ? "stop sharing" : "share roughly where I am"}
      </button>
      {toggle.error && <p className="me-meet__note" role="alert">{toggle.error.message}</p>}
      {!state.mine && <p className="me-meet__note">only roughly, only while the app is open, and only once you both say yes. it’s gone after a day.</p>}
    </div>
  );
}

const UNITS = [
  ["years", "year", "years"],
  ["months", "month", "months"],
  ["days", "day", "days"],
  ["hours", "hour", "hours"],
  ["minutes", "min", "mins"],
  ["seconds", "sec", "secs"],
];

function Countdown({ left }) {
  const first = UNITS.findIndex(([key]) => left[key] > 0);
  return (
    <div className="me-meet__count" role="timer" aria-live="off">
      {UNITS.map(([key, one, many], index) => (
        <span key={key} className="me-meet__unit" data-quiet={first === -1 || index < first ? "" : undefined}>
          <strong>{String(left[key]).padStart(2, "0")}</strong>
          <small>{left[key] === 1 ? one : many}</small>
        </span>
      ))}
    </div>
  );
}

/** Either of them sets when they meet (on either one's clock), and optionally when they were last together. */
export function MeetSheet({ open, onClose, meeting, mine, theirs, distance = null }) {
  const zones = { [mine]: "your clock", ...(theirs !== mine ? { [theirs]: "their clock" } : {}) };
  const [zone, setZone] = useState(meeting?.zone ?? mine);
  const [at, setAt] = useState("");
  const [since, setSince] = useState("");
  const [place, setPlace] = useState("");
  useEffect(() => {
    if (!open) return;
    const z = meeting?.zone && zones[meeting.zone] ? meeting.zone : mine;
    setZone(z);
    setAt(meeting ? formatLocal(Date.parse(meeting.at), z) : "");
    setSince(meeting?.since ? formatLocal(Date.parse(meeting.since), z) : "");
    setPlace(meeting?.place ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, meeting, mine]);
  const save = useSaveSpaceValue(MEETING);
  const whenField = useRef(null);
  const sinceField = useRef(null);
  const atInstant = parseLocal(at, zone);
  const sinceInstant = since ? parseLocal(since, zone) : null;
  const other = zone === mine ? theirs : mine;
  const nowLocal = formatLocal(Date.now(), zone);
  // Why it can't be saved, said at the field itself.
  const gone = atInstant != null && atInstant <= Date.now();
  const ahead = sinceInstant != null && sinceInstant >= Date.now();
  const original = meeting ? [meeting.zone, formatLocal(Date.parse(meeting.at), meeting.zone), meeting.since ? formatLocal(Date.parse(meeting.since), meeting.zone) : ""].join("|") : "||";
  // Saving the same moment again (or moving only "the last time") keeps where the bar starts.
  const body = () => countdownBody({ atMs: atInstant, zone, sinceMs: sinceInstant, place, previous: meeting });
  return (
    <EditSheet
      open={open}
      title="our next meeting"
      subtitle="it counts down on both your phones"
      onClose={onClose}
      dirty={([zone, at, since].join("|") !== original && Boolean(at || since)) || place.trim() !== (meeting?.place ?? "")}
      needs={[
        (atInstant == null || gone) && { at: whenField, say: gone ? "a day that’s still to come" : "the day you meet" },
        ahead && { at: sinceField, say: "a day that’s been" },
        atInstant != null && !gone && !ahead && !countdownBody({ atMs: atInstant, zone, sinceMs: sinceInstant, previous: meeting }) && { at: whenField, say: "another day" },
      ]}
      so="it counts down"
      saving={save.isPending}
      error={save.error?.message ?? null}
      onSave={() => (save.mutate(body()), Promise.resolve())}
      onDelete={meeting ? () => (save.mutate(clearedBody()), Promise.resolve()) : undefined}
      deleteLabel="Clear the countdown"
    >
      {Object.keys(zones).length > 1 && (
        <div className="edit-field">
          <span className="edit-field__label" id="meet-zone-label">whose clock</span>
          <div className="me-segments me-segments--wide" role="radiogroup" aria-labelledby="meet-zone-label">
            {Object.entries(zones).map(([id, label]) => (
              <button key={id} type="button" role="radio" aria-checked={zone === id} onClick={() => setZone(id)}>
                {label} <small>({id.split("/").pop().replaceAll("_", " ")})</small>
              </button>
            ))}
          </div>
        </div>
      )}
      <EditField
        label="when we meet"
        hint={gone ? "that’s already been. pick a day and time still to come." : atInstant ? (other !== zone ? `that’s ${when(atInstant, zone)} on ${zones[zone]}, ${when(atInstant, other)} on ${zones[other]}` : `that’s ${when(atInstant, zone)}`) : `on ${zones[zone]}`}
      >
        <input ref={whenField} type="datetime-local" value={at} min={nowLocal} aria-invalid={gone || undefined} onChange={(event) => setAt(event.target.value)} />
      </EditField>
      <EditField label="where (optional)">
        <input type="text" value={place} maxLength={80} onChange={(event) => setPlace(event.target.value)} />
      </EditField>
      <EditField label="the last time we were together (optional)" hint={ahead ? "that hasn’t happened yet. pick a day that’s been, or leave it empty." : "the bar fills from here. leave it empty and it fills from today."}>
        <input ref={sinceField} type="datetime-local" value={since} max={nowLocal} aria-invalid={ahead || undefined} onChange={(event) => setSince(event.target.value)} />
      </EditField>
      {since && (
        <button type="button" className="me-link-button" onClick={() => setSince("")}>
          leave the last time empty
        </button>
      )}
      {distance && (
        <div className="edit-field">
          <span className="edit-field__label">how far apart</span>
          <Distance state={distance} />
        </div>
      )}
    </EditSheet>
  );
}

export default function MeetCard() {
  const values = useSpaceValues();
  const distance = useDistance();
  const mine = phoneZone();
  const theirs = usePartnerClock().tz;
  const raw = values.data?.meeting ?? null;
  const meeting = raw && !Number.isNaN(Date.parse(raw.at)) ? { ...raw, zone: raw.zone || mine } : null;
  const target = meeting ? Date.parse(meeting.at) : 0;
  const start = meeting ? Date.parse(meeting.since ?? meeting.start ?? "") || (meeting.setAt ? meeting.setAt * 1000 : target) : 0;
  const now = useNow(Boolean(meeting));
  const [editing, setEditing] = useState(false);
  const left = useMemo(() => (meeting ? countdown(now, target, meeting.zone) : null), [meeting, now, target]);

  if (!values.data) return null;
  const pct = meeting ? progress(now, start, target) : 0;
  const together = Boolean(left?.done);

  return (
    <section className={`app-card me-meet${together ? " me-meet--together" : ""}`} aria-labelledby="me-meet-title">
      <header className="app-card__head">
        <h2 className="app-card__title" id="me-meet-title">
          {together ? "together ♡" : "until we meet"}
        </h2>
        {meeting && (
          <div className="app-card__action">
            <EditPencil compact label="our next meeting" onClick={() => setEditing(true)} />
          </div>
        )}
      </header>

      {meeting ? (
        together ? (
          <p className="me-meet__together">
            the countdown rests while you’re together. set the next one whenever you know it ✎
          </p>
        ) : (
          <>
            <Countdown left={left} />
            <Distance state={distance.data} />
            <div className="me-meet__progress">
              <div className="me-meet__track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="How much of the wait is behind you">
                <span className="me-meet__fill" style={{ transform: `scaleX(${pct / 100})` }} />
              </div>
              <div className="me-meet__legend">
                <span>since {day(start, mine)}</span>
                <strong>{pct.toFixed(1)}%</strong>
              </div>
            </div>
            <p className="me-meet__when">
              <span>you: {when(target, mine)} · {clock(now, mine)} now</span>
              {theirs !== mine && <span>them: {when(target, theirs)} · {clock(now, theirs)} now</span>}
            </p>
          </>
        )
      ) : (
        <div className="me-meet__empty">
          <p>set the day you next see each other, and it counts down on both your phones.</p>
          <button type="button" className="me-button me-button--soft" onClick={() => setEditing(true)}>
            set our next meeting
          </button>
          <Distance state={distance.data} />
        </div>
      )}
      <MeetSheet open={editing} onClose={() => setEditing(false)} meeting={meeting} mine={mine} theirs={theirs} />
    </section>
  );
}
