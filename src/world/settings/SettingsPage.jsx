import { useEffect } from "react";
import AppIconPicker from "./AppIconPicker.jsx";
import { useLocation, useNavigate } from "react-router";
import { useMutation } from "@tanstack/react-query";
import { api } from "../../lib/api.js";
import { useLock } from "../../lib/session.js";
import { useCheckin, useSetAddress } from "../../lib/days.js";
import { useSurprises } from "../../lib/surprises.js";
import MascotMascot from "../mascot/MascotMascot.jsx";
import "./SettingsPage.css";
import { BRAND } from "../../../shared/brand.js";
import { DEFAULT_TZ } from "../../../shared/timeZone.js";

function InstallGuide() {
  return (
    <ol className="install">
      <li>
        <span className="install__icon" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M12 3v12M7.5 7.5 12 3l4.5 4.5" />
            <path d="M8 10H6a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1h-2" />
          </svg>
        </span>
        Open this page in Safari and tap the <strong>Share</strong> button.
      </li>
      <li>
        <span className="install__icon" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <rect x="4" y="4" width="16" height="16" rx="4" />
            <path d="M12 8v8M8 12h8" />
          </svg>
        </span>
        Scroll down and choose <strong>Add to Home Screen</strong>. Keep “Open
        as Web App” switched on.
      </li>
      <li>
        <span className="install__icon install__icon--app" aria-hidden="true">
          <img src="/icons/icon-192.png" alt="" />
        </span>
        Open <strong>ilov3u</strong> from your Home Screen, unlock it, and
        come back to this page.
      </li>
    </ol>
  );
}

function copyText(text) {
  return navigator.clipboard?.writeText(text) ?? Promise.reject(new Error("Copying isn’t available here."));
}

function Steps({ items }) {
  return (
    <ol className="widget-steps">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ol>
  );
}

const UNAVAILABLE = {
  "update-ios": "Notifications need iOS 16.4 or newer. Update your iPhone in Settings → General → Software Update, then open ilov3u from your Home Screen again.",
  unsupported: "This browser can’t receive notifications. Your world works without them.",
  "not-configured": "Notifications aren’t set up on the server yet. Your world works without them.",
};

export function Surprises() {
  const surprises = useSurprises();
  const { support, state, settings, ownsSettings, saveSettings, message, setMessage, busy } = surprises;
  const test = useMutation({
    mutationFn: () => api("/push/test", { method: "POST", body: {} }),
    onSuccess: () => setMessage("Sent. It should arrive in a few seconds."),
    onError: (error) => setMessage(error.message),
  });

  return (
    <section className="settings-card" id="surprises" aria-labelledby="surprises-title">
      <div className="settings-card__head">
        <MascotMascot
          expression={state === "on" ? "happy" : "sparkle"}
          size={64}
        />
        <div>
          <h2 id="surprises-title">Notes & surprises on your phone</h2>
          <p className="settings-card__hint">
            Little notes, new letters and discoveries from your collections. Every
            note also waits in your world, so nothing gets lost.
          </p>
        </div>
      </div>

      {support === "install" ? (
        <>
          <p className="settings-card__lead">
            On iPhone, notifications work once ilov3u lives on your Home Screen:
          </p>
          <InstallGuide />
        </>
      ) : UNAVAILABLE[support] ? (
        <p className="settings-card__lead">{UNAVAILABLE[support]}</p>
      ) : state === "denied" ? (
        <p className="settings-card__lead">
          Notifications are blocked for ilov3u. Turn them back on in your
          iPhone’s Settings → Notifications → ilov3u, then reopen the app.
        </p>
      ) : state === "on" ? (
        <div className="settings-card__row">
          <span className="status-pill status-pill--on">On for this phone</span>
          <button
            type="button"
            className="btn btn--soft btn--small"
            onClick={() => test.mutate()}
            disabled={test.isPending}
          >
            {test.isPending ? "Sending…" : "Send a test"}
          </button>
          <button
            type="button"
            className="btn btn--ghost btn--small"
            onClick={surprises.turnOff}
            disabled={busy}
          >
            Turn off
          </button>
        </div>
      ) : (
        <>
          <p className="settings-card__lead">
            Tap below, then choose <strong>Allow</strong>. Your iPhone only lists ilov3u
            under Settings → Notifications after this.
          </p>
          <button
            type="button"
            className="btn btn--primary"
            onClick={surprises.turnOn}
            disabled={busy}
          >
            {busy ? "Asking your phone…" : "Turn on notifications"}
          </button>
        </>
      )}
      {message && <p className="settings-card__message" role="alert">{message}</p>}

      {state === "on" && !ownsSettings && (
        <p className="settings-card__hint">
          This is a test phone: it gets notes sent to “my test devices”, never your partner’s.
          Their notification hours stay theirs.
        </p>
      )}
      {state === "on" && ownsSettings && (
        <p className="settings-card__hint">This phone gets your notes, new letters and surprises.</p>
      )}
      {settings && state === "on" && ownsSettings && (
        <div className="settings-grid">
          <label>
            <span>Surprises a day</span>
            <select
              className="field"
              value={settings.perDay}
              onChange={(e) =>
                saveSettings.mutate({
                  ...settings,
                  perDay: Number(e.target.value),
                })
              }
            >
              <option value={1}>1</option>
              <option value={2}>2</option>
              <option value={3}>3</option>
            </select>
          </label>
          <label>
            <span>Not before</span>
            <select
              className="field"
              value={settings.startHour}
              onChange={(e) =>
                saveSettings.mutate({
                  ...settings,
                  startHour: Number(e.target.value),
                })
              }
            >
              {[7, 8, 9, 10, 11, 12].map((h) => (
                <option key={h} value={h}>
                  {h}:00
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Not after</span>
            <select
              className="field"
              value={settings.endHour}
              onChange={(e) =>
                saveSettings.mutate({
                  ...settings,
                  endHour: Number(e.target.value),
                })
              }
            >
              {[18, 19, 20, 21, 22, 23].map((h) => (
                <option key={h} value={h}>
                  {h}:00
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      {saveSettings.error && (
        <p className="settings-card__message">{saveSettings.error.message}</p>
      )}
    </section>
  );
}

export function Address() {
  // Forms of address live in this person's sealed `status` item since phase 5c (lib/days.js).
  const checkin = useCheckin("mine");
  const save = useSetAddress();
  const data = checkin.data;
  const address = { data: data?.identity ? { moods: data.choices.map((m) => ({ key: m.key, label: m.label, current: m.address?.label })), options: data.addressOptions } : null };
  if (!address.data) return null;
  return (
    <section className="settings-card" aria-labelledby="address-title">
      <h2 id="address-title">How the site talks about you</h2>
      <p className="settings-card__hint">
        Your saved address preferences. Only you see these.
      </p>
      <div className="settings-grid settings-grid--two">
        {address.data.moods.map((mood) => (
          <label key={mood.key}>
            <span>{mood.label}</span>
            <select
              className="field"
              value={mood.current}
              onChange={(e) =>
                save.mutate({ mood: mood.key, address: e.target.value })
              }
            >
              {address.data.options.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
    </section>
  );
}

const lines = (text) => text.split("\n").map((line) => line.trim()).filter(Boolean);

export default function SettingsPage() {
  const lock = useLock();
  const navigate = useNavigate();
  const location = useLocation();
  // Links like /world/settings#surprises land after this lazy page has rendered.
  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [location.hash]);
  return (
    <div className="settings">
      <h1 className="settings__title">Settings</h1>
      <AppIconPicker />
      <Surprises />
      <Address />
      <section className="settings-card">
        <h2>This device</h2>
        <p className="settings-card__hint">
          Each device stays signed in until it's signed out. Signing out
          hides everything right away.
        </p>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={() =>
            lock.mutate(undefined, { onSuccess: () => navigate("/") })
          }
        >
          Lock ilov3u on this device
        </button>
      </section>
    </div>
  );
}
