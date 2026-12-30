import { useEffect, useId, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { api } from "../../lib/api.js";
import { useSurprises } from "../../lib/surprises.js";
import { useAccount, useNames, useSpaceLife } from "../../lib/account.js";
import { useQuestionReady } from "../../lib/dayQuestion.js";
import { usePrefs, useSetPrefs } from "../../lib/prefs.js";
import { QUESTION_HOURS, setReminderPrefs, useReminderPrefs } from "../../lib/reminders.js";
import { useSession } from "../../lib/session.js";
import { APP_ICONS, appIconState, chooseAppIcon, haptic, isNativeApp } from "../../lib/native.js";
import { usePet } from "../pet/usePet.js";
import { QuietHours, messageOf } from "./AccountScreens.jsx";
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
    <Screen title="app icon" subtitle="always us, dressed for the day. your iPhone shows a little note when it changes." artOver={<img className="set-easel" src={APP_ICONS[at].preview} alt="" width="58" height="58" />}>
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

function HourSelect({ label, value, hours, disabled = false, onChange }) {
  const id = useId();
  return (
    <li className="app-row me-row">
      <label className="app-row__text" htmlFor={id}>
        <span className="me-row__label">{label}</span>
      </label>
      <select id={id} className="me-select" value={value} disabled={disabled} onChange={(event) => onChange(Number(event.target.value))}>
        {hours.map((h) => (
          <option key={h} value={h}>
            {hourText(h)}
          </option>
        ))}
      </select>
    </li>
  );
}

/**
 * What comes from the partner. Only the feeling notes ask this person first (their phone reads the switch before it sends
 * one); the others have no switch, and the page says so instead of pretending.
 */
function FromPartner({ partner }) {
  const prefs = usePrefs();
  const setPrefs = useSetPrefs();
  return (
    <Group title={`from ${partner}`} note="what has no switch comes whenever notifications are on.">
      <Row icon="chat" tone="pink" label="messages and signals" hint="each one, the moment it’s sent" />
      <Row icon="letter" tone="lilac" label="notes and letters" hint={`when one comes, and once when ${partner} opens yours`} />
      <Row icon="home" tone="sky" label="your shrine" hint={`when ${partner} leaves something there. once a visit, not for every little thing`} />
      <SwitchRow
        icon="heart"
        tone="peach"
        label="feeling notes"
        hint={`when ${partner}’s feeling or battery changes, a minute after it settles`}
        checked={prefs.data?.feelingNotes !== false}
        disabled={!prefs.data || setPrefs.isPending}
        onChange={(feelingNotes) => setPrefs.mutate({ feelingNotes })}
      />
      <Row icon="jar" tone="butter" label="the jar" hint="never when it’s filled. one soft word in the evening, if a note has waited a whole day" />
    </Group>
  );
}

/** What this phone says by itself (lib/reminders.js): the pet, and the day's question. */
function PetReminders() {
  const { ready, pet, name } = usePet();
  const { pet: on } = useReminderPrefs();
  if (!ready) return null;
  return (
    <Group title="your pet">
      <SwitchRow
        icon="paw"
        tone="peach"
        label={pet ? `when ${name} needs you` : "when your pet needs you"}
        hint={pet ? "a meal, a cuddle, some company. only when it’s been a while, and never at night" : "once one lives with you two. only when it’s been a while, and never at night"}
        checked={on}
        onChange={(next) => setReminderPrefs({ pet: next })}
      />
    </Group>
  );
}

function QuestionReminders({ partner }) {
  const ready = useQuestionReady();
  const { question, questionAt } = useReminderPrefs();
  if (!ready) return null;
  return (
    <Group title="the daily question">
      <SwitchRow icon="question" tone="mint" label="today’s question" hint="once a day, and only if you haven’t answered yet" checked={question} onChange={(next) => setReminderPrefs({ question: next })} />
      {question && <HourSelect label="at" value={questionAt} hours={QUESTION_HOURS} onChange={(at) => setReminderPrefs({ questionAt: at })} />}
      <Row icon="speech" tone="lilac" label={`${partner} answered`} hint="never what they wrote: that opens when you’ve both answered" />
    </Group>
  );
}

/** The day's planned surprises: the space's, so one switch for both of them (PUT /push/settings). */
function LittleSurprises({ settings, saveSettings, partner }) {
  const save = (patch) => saveSettings.mutate({ ...settings, ...patch });
  const busy = saveSettings.isPending;
  return (
    <Group title="little surprises" note={`these are for both of you: what you change here, ${partner} gets too.`}>
      <SwitchRow icon="sparkle" tone="butter" label="little surprises" hint="a nudge from us to write, draw or play something together" checked={settings.enabled} disabled={busy} onChange={(enabled) => save({ enabled })} />
      {settings.enabled && (
        <>
          <li className="app-row me-row">
            <span className="app-row__text">
              <span className="me-row__label">how many a day</span>
            </span>
            <Seg className="me-count" label="surprises a day" value={settings.perDay} options={[1, 2, 3].map((n) => [n, n])} onChange={(perDay) => save({ perDay })} />
          </li>
          <HourSelect label="not before" value={settings.startHour} hours={hoursWith([7, 8, 9, 10, 11, 12], settings.startHour)} disabled={busy} onChange={(startHour) => save({ startHour })} />
          <HourSelect label="not after" value={settings.endHour} hours={hoursWith([18, 19, 20, 21, 22, 23], settings.endHour)} disabled={busy} onChange={(endHour) => save({ endHour })} />
        </>
      )}
    </Group>
  );
}
/** The hours to pick from, with the one that's chosen among them. */
const hoursWith = (hours, now) => (hours.includes(now) ? hours : [...hours, now].sort((a, b) => a - b));

/**
 * One page for all that comes, in the order it matters: this phone, the partner, the pet, the question, games, surprises,
 * quiet hours. Off on this phone, only what counts everywhere stays: the quiet hours.
 */
export function NotificationsScreen() {
  const { support, state, settings, ownsSettings, saveSettings, message, setMessage, busy, turnOn, turnOff } = useSurprises();
  const [wrong, setWrong] = useState(null);
  const test = useMutation({
    mutationFn: () => api("/push/test", { method: "POST", body: {} }),
    onSuccess: () => setMessage("sent ♡ it should be here in a few seconds."),
    onError: (error) => setMessage(messageOf(error)),
  });
  const on = state === "on";
  const session = useSession().data;
  // Once somebody left, nothing new comes: only this phone and the quiet hours stay.
  const closed = useSpaceLife().data?.space?.status === "closing" || session?.space?.readOnly === true;
  const paired = Boolean(session?.partner) && !closed;
  const { partner } = useNames();
  const locked = useAccount().data?.lockedNotifications === true;

  return (
    <Screen title="notifications" short="notifications" subtitle="what comes, and how often. all of it also waits in the app, so nothing gets lost.">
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
        <Group title="on this phone">
          <SwitchRow
            icon="bell"
            tone="pink"
            label="notifications"
            hint={state === "checking" ? "one moment…" : on ? "on ♡" : state === "denied" ? "off in your iPhone’s Settings. tap, and we go there" : "off. nothing rings here"}
            checked={on}
            disabled={busy || state === "checking"}
            onChange={(next) => (next ? turnOn() : turnOff())}
          />
          {on && <Row to="/world/me/private" icon="lock" tone="lilac" label="what they say" hint={locked ? "only “something new ♡”" : "who it’s from, and what they wrote"} />}
          {on && <Row onClick={() => test.mutate()} icon="ring" tone="sky" label={test.isPending ? "sending…" : "send me a test"} />}
        </Group>
      )}
      <Note>{message}</Note>

      {on && paired && <FromPartner partner={partner} />}
      {on && paired && <PetReminders />}
      {on && paired && <QuestionReminders partner={partner} />}
      {on && paired && (
        <Group title="games">
          <Row icon="game" tone="sky" label="your move" hint={`when it’s your turn, once more after three quiet days, and when ${partner} nudges you`} />
        </Group>
      )}
      {on && paired && ownsSettings && settings && <LittleSurprises settings={settings} saveSettings={saveSettings} partner={partner} />}
      {saveSettings.error && <Note tone="error">{messageOf(saveSettings.error)}</Note>}
      <QuietHours onNote={setWrong} />
      <Note tone="error">{wrong}</Note>
    </Screen>
  );
}
