import { useCallback, useEffect, useState } from "react";
import { confirmItsYou } from "../lib/auth.js";
import { holdOpening, lockStands } from "./opening/index.js";
import { LOCK_KEY as KEY, lockKept as stored } from "./lockKept.js";
import "./AppLock.css";

// "Lock with Face ID" (phase 4a, decision 5's companion): each person's own setting, off by
// default (GET/PATCH /account appLock). When it's on, the app opens behind this cover and asks for
// Face ID (or the passcode) on every launch and every return. The app switcher's picture is the
// native cover's job (ChatPlugin setCover, from NativeApp): this page can't redraw before iOS takes
// it. The flag is also kept on this phone (not a secret: only whether to ask), so a cold launch is
// covered before the account has loaded.

/** Keeps this phone's copy of the setting (Settings, and each time the account loads). */
export function rememberAppLock(on) {
  try {
    if (on) globalThis.localStorage?.setItem(KEY, "1");
    else globalThis.localStorage?.removeItem(KEY);
  } catch {}
}

/** `onChange(locked)`: whether it's in front of everything now (a drawing on the screen waits behind it). */
export default function AppLock({ enabled, onChange }) {
  const on = enabled ?? stored();
  const [locked, setLocked] = useState(on);
  useEffect(() => onChange?.(Boolean(locked && on)), [locked, on]); // eslint-disable-line react-hooks/exhaustive-deps
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);
  // Face ID is asked for only with the app in front: asked on the way out, it fails at once.
  const [active, setActive] = useState(true);

  useEffect(() => {
    if (enabled === undefined) return;
    rememberAppLock(enabled);
    if (!enabled) setLocked(false);
  }, [enabled]);

  const unlock = useCallback(async () => {
    if (asking) return;
    setAsking(true);
    // On a launch, the opening stays up under Face ID's own prompt, then leaves onto the app.
    const release = holdOpening("face id");
    try {
      const ok = await confirmItsYou("Unlock ilov3u", { overLock: true });
      setFailed(!ok);
      if (ok) setLocked(false);
    } catch {
      setFailed(true);
    } finally {
      release();
      setAsking(false);
    }
  }, [asking]);

  // Leaving locks it; coming back asks again.
  useEffect(() => {
    if (!on) return undefined;
    let handle;
    import("@capacitor/app")
      .then(({ App }) =>
        App.addListener("appStateChange", ({ isActive }) => {
          setActive(isActive);
          if (!isActive) setLocked(true);
        }),
      )
      .then((h) => (handle = h))
      .catch(() => {});
    return () => handle?.remove();
  }, [on]);

  useEffect(() => {
    if (locked && on && active) unlock();
  }, [locked, on, active]); // eslint-disable-line react-hooks/exhaustive-deps

  // (After the line above has asked: from here on the lock itself is in front, and the start's cover may go.)
  useEffect(() => lockStands(), []);

  if (!locked || !on) return null;
  return (
    <div className="app-lock" role="dialog" aria-modal="true" aria-label="ilov3u is locked">
      <span className="app-lock__heart" aria-hidden="true">♡</span>
      <p className="app-lock__title">ilov3u is locked</p>
      {failed && <p className="app-lock__note">that didn’t unlock it. try again?</p>}
      <button type="button" className="app-lock__button" onClick={unlock} disabled={asking}>
        unlock with Face ID
      </button>
    </div>
  );
}
