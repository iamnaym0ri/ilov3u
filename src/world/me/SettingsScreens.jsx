import { useEffect, useId, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { api } from "../../lib/api.js";
import { useSurprises } from "../../lib/surprises.js";
import { usePrefs, useSetPrefs } from "../../lib/prefs.js";
import { useNames } from "../../lib/account.js";
import { APP_ICONS, appIconState, chooseAppIcon, haptic, isNativeApp } from "../../lib/native.js";
import { Group, Note, Row, Screen, SwitchRow } from "./parts.jsx";
import { Seg } from "../mail/soft.jsx";
import { hourText } from "../../../shared/phoneUnits.js";

// Partner A's settings, one pushed screen each.

/* ---------- app icon ---------- */

export function IconScreen() {
  const [state, setState] = useState({ available: false, current: null, loaded: false });
  const [message, setMessage] = useState(null);
  useEffect(() => {
    appIconState().then(
      (next) => setState({ ...next, loaded: true }),
      () => setState((s) => ({ ...s, loaded: true })),
    );
  }, []);

  const isChosen = (icon) => (state.available ? (state.current ?? null) === icon.name : icon.name === null);

  const at = Math.max(0, APP_ICONS.findIndex(isChosen));

  async function pick(name) {
    if (!state.available) {
      setMessage("this one changes inside the app on your iPhone ♡");
      return;
    }
    if (name === state.current) return;
    try {
      await chooseAppIcon(name);
      haptic("success");
      setState((s) => ({ ...s, current: name }));
      setMessage("done ♡ your Home Screen has the new one");
    } catch {
      setMessage("that icon couldn’t be set just now. try again?");
    }
  }

  return (
    <Screen title="app icon" subtitle="always us, dressed for the day. your iPhone shows a little note when it changes.">
      <div className="app-card me-icons" role="radiogroup" aria-label="App icon" style={{ "--col": at % 4, "--row": Math.floor(at / 4) }}>
        <span className="me-icons__ring" aria-hidden="true" />
        {APP_ICONS.map((icon) => {
          const checked = isChosen(icon);
          return (
            <button key={icon.label} type="button" role="radio" aria-checked={checked} className="me-icons__choice" onClick={() => pick(icon.name)}>
              <img src={icon.preview} alt="" width="64" height="64" draggable="false" />
              <span>{icon.label}</span>
            </button>
          );
        })}
      </div>
      <Note>{message}</Note>
    </Screen>
  );
}

/* ---------- notifications ---------- */

const UNAVAILABLE = {
  install: "on iPhone, notifications work once ilov3u lives on your Home Screen (Safari → Share → Add to Home Screen).",
  "update-ios": "notifications need iOS 16.4 or newer.",
  unsupported: "this browser can’t get notifications. your world works without them.",
  "not-configured": "notifications aren’t set up on the server yet.",
};

function HourSelect({ label, value, hours, onChange }) {
  const id = useId();
  return (
    <li className="app-row me-row">
      <label className="app-row__text" htmlFor={id}>
        <span className="me-row__label">{label}</span>
      </label>
      <select id={id} className="me-select" value={value} onChange={(event) => onChange(Number(event.target.value))}>
        {hours.map((h) => (
          <option key={h} value={h}>
            {hourText(h)}
          </option>
        ))}
      </select>
    </li>
  );
}

export function NotificationsScreen() {
  const surprises = useSurprises();
  const { support, state, settings, ownsSettings, saveSettings, message, setMessage, busy } = surprises;
  const test = useMutation({
    mutationFn: () => api("/push/test", { method: "POST", body: {} }),
    onSuccess: () => setMessage("sent ♡ it should arrive in a few seconds."),
    onError: (error) => setMessage(error.message),
  });
  const on = state === "on";
  const save = (patch) => saveSettings.mutate({ ...settings, ...patch });
  // The partner's phone reads this from this person's sealed status before it sends a feeling note
  // (the Us v2 SPEC section 7; src/lib/feelingNotes.js).
  const prefs = usePrefs({ enabled: on });
  const setPrefs = useSetPrefs();
  const { partner } = useNames();

  return (
    <Screen
      title="notifications"
      short="notifications"
      subtitle="little notes, letters, your partner’s taps and, now and then, the jar. every one also waits in the app, so nothing gets lost."
    >
      {support !== "ok" ? (
        <div className="app-card">
          <p className="me-card-text">{UNAVAILABLE[support] ?? "notifications aren’t available here."}</p>
        </div>
      ) : state === "denied" && !isNativeApp() ? (
        <div className="app-card">
          <p className="me-card-text">
            notifications are turned off for ilov3u.love in your iPhone’s Settings. open <strong>Settings → Notifications → ilov3u.love</strong>, switch on
            Allow Notifications, then come back.
          </p>
        </div>
      ) : (
        <Group note={on && !ownsSettings ? "this is a test phone: it gets the test notes, never your partner’s. their hours stay theirs." : null}>
          <SwitchRow
            icon="bell"
            tone="pink"
            label="notifications on this phone"
            hint={state === "checking" ? "checking…" : on ? "on ♡" : state === "denied" ? "off in your iPhone’s Settings. tap, and we go there" : "off"}
            checked={on}
            disabled={busy || state === "checking"}
            onChange={(next) => (next ? surprises.turnOn() : surprises.turnOff())}
          />
          {on && (
            <Row onClick={() => test.mutate()} icon="ring" tone="lilac" label={test.isPending ? "sending…" : "send me a test"} />
          )}
        </Group>
      )}

      {on && prefs.data && (
        <Group note={`a little line when ${partner}’s feeling or social battery changes, with one way to answer when they need care.`}>
          <SwitchRow
            icon="heart"
            tone="pink"
            label={`feeling notes from ${partner}`}
            checked={prefs.data.feelingNotes}
            disabled={setPrefs.isPending}
            onChange={(feelingNotes) => setPrefs.mutate({ feelingNotes })}
          />
        </Group>
      )}

      {on && ownsSettings && settings && (
        <Group title="little surprises" note="surprises are the extra little finds. notes and letters from your partner always come straight away.">
          <li className="app-row me-row">
            <span className="app-row__text">
              <span className="me-row__label">a day</span>
            </span>
            <Seg className="me-count" label="Surprises a day" value={settings.perDay} options={[1, 2, 3].map((n) => [n, n])} onChange={(perDay) => save({ perDay })} />
          </li>
          <HourSelect label="not before" value={settings.startHour} hours={[7, 8, 9, 10, 11, 12]} onChange={(startHour) => save({ startHour })} />
          <HourSelect label="not after" value={settings.endHour} hours={[18, 19, 20, 21, 22, 23]} onChange={(endHour) => save({ endHour })} />
        </Group>
      )}
      <Note tone={saveSettings.error ? "error" : "soft"}>{saveSettings.error?.message ?? message}</Note>
    </Screen>
  );
}

