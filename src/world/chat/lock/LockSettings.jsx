import { haptic } from "../../../lib/native.js";
import { DEFAULT_LOCK, lockPrefs, markUnlocked, rememberLockLocally } from "./lockState.js";

const AFTER = [
  [0, "right away"],
  [60, "after a minute"],
  [300, "after 5 minutes"],
];

function Switch({ on, onChange, label, detail, disabled }) {
  return (
    <button type="button" role="switch" aria-checked={on} className="look-switch" onClick={() => onChange(!on)} disabled={disabled}>
      <span className="look-switch__text">
        <strong>{label}</strong>
        {detail && <small>{detail}</small>}
      </span>
      <span className="look-switch__track" aria-hidden="true">
        <span />
      </span>
    </button>
  );
}

/** How sealed the messages are: always, by the core (phase 5a). The safety code lives in Settings → space. */
function SealedStatus({ name }) {
  return (
    <p className="look-sealed">
      <svg className="lock-settings__lock" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
        <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
      </svg> sealed end to end. your messages, photos, videos and voice notes are scrambled on your phones before they go, so only the two of you can read them. the safety code in settings → space is the same on {name}’s phone when nobody is in between ♡
    </p>
  );
}

/** The design sheet's privacy part: the chat lock, and how sealed the messages are. */
export function LockSettings({ prefs, set, name, faceId }) {
  const lock = lockPrefs(prefs);
  const change = (next) => {
    const value = { ...DEFAULT_LOCK, ...lock, ...next };
    haptic("light");
    rememberLockLocally(value);
    // Partner A is looking at the chat as partner A turns it on: it stays open until partner A leaves.
    if (value.on && !lock.on) markUnlocked();
    set({ lock: value });
  };
  return (
    <div className="look-privacy">
      <section className="look-box">
        <Switch
          on={lock.on}
          onChange={(on) => change({ on })}
          label="lock our chat"
          detail={faceId ? "ask for Face ID before it opens (your passcode works too)" : "cover it until you tap to open"}
        />
        {lock.on && (
          <>
            <p className="look-box__label">lock again</p>
            <div className="look-chips" role="radiogroup" aria-label="Lock again">
              {AFTER.map(([seconds, label]) => (
                <button key={seconds} type="button" role="radio" aria-checked={lock.after === seconds} onClick={() => change({ after: seconds })}>
                  {label}
                </button>
              ))}
            </div>
            <Switch on={lock.previews} onChange={(previews) => change({ previews })} label="show words in notifications" detail={lock.previews ? "notifications show what was said" : "notifications just say “a new message ♡”"} />
          </>
        )}
      </section>
      <section className="look-box">
        <SealedStatus name={name} />
      </section>
    </div>
  );
}
