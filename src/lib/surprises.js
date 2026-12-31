import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api.js";
import { useSession } from "./session.js";
import { currentSurpriseState, disableSurprises, enableSurprises, isIos, isStandalone, pushSupported } from "./pwa.js";
import { isNativeApp, nativePushState, registerForPush, turnOffNativePush } from "./native.js";
import { mayI } from "../shared/ask/index.js";

// Inside the iPhone app, notifications are native: the same switch, backed by the app's permission.
const nativeSurprises = {
  current: () => nativePushState(),
  // iOS's own question, or the way into Settings for somebody who said no back then (shared/ask).
  enable: async () => ({ state: (await mayI("notifications")) === "off" ? "denied" : await registerForPush({ ask: true }) }),
  disable: async () => ({ state: await turnOffNativePush() }),
};

export const pushStatusKey = ["push", "status"];

/** Whether this device can get notifications, and if not, why. */
export function surpriseSupport() {
  if (isNativeApp()) return "ok";
  if (isIos() && !isStandalone()) return "install";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window))
    return isIos() ? "update-ios" : "unsupported";
  if (!pushSupported()) return "not-configured";
  return "ok";
}

/**
 * This device's notification switch. Turning on must start straight from a tap: iOS only shows its
 * permission prompt inside the gesture. The surprise hours are the space's: either of them may change
 * them (PUT /push/settings), and each gets their surprises in their own time zone and quiet hours. (They have a switch of
 * their own on the notifications page: this one never changes anything on the partner's phone.)
 */
export function useSurprises() {
  const queryClient = useQueryClient();
  const role = useSession().data?.me ? "signed-in" : null;
  const support = surpriseSupport();
  // (The hours are both of theirs, and nothing tells when the other one moves them: looked up again after a minute, behind what's known.)
  const status = useQuery({ queryKey: pushStatusKey, queryFn: () => api("/push/status"), enabled: Boolean(role), staleTime: 60_000 });
  const [state, setState] = useState(support === "ok" ? "checking" : "unavailable");
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);
  const settings = status.data?.settings;
  // The notification hours are the space's, and both of them may change them.
  const ownsSettings = Boolean(role);

  useEffect(() => {
    if (support !== "ok") return;
    let live = true;
    (isNativeApp() ? nativeSurprises.current() : currentSurpriseState())
      .then((next) => live && setState(next))
      .catch(() => live && setState("off"));
    return () => {
      live = false;
    };
  }, [support]);

  const saveSettings = useMutation({
    mutationFn: (body) => api("/push/settings", { method: "PUT", body }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: pushStatusKey }),
  });

  async function turnOn() {
    setMessage(null);
    setBusy(true);
    try {
      const result = await (isNativeApp() ? nativeSurprises.enable() : enableSurprises());
      setState(result.state === "error" ? "off" : result.state);
      if (result.state === "error") setMessage(`that didn’t work: ${result.message}`);
      queryClient.invalidateQueries({ queryKey: pushStatusKey });
      return result.state;
    } catch (error) {
      setMessage(error.message);
      return "error";
    } finally {
      setBusy(false);
    }
  }

  async function turnOff() {
    setMessage(null);
    setBusy(true);
    try {
      setState((await (isNativeApp() ? nativeSurprises.disable() : disableSurprises())).state);
      queryClient.invalidateQueries({ queryKey: pushStatusKey });
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  return { role, support, state, settings, ownsSettings, saveSettings, message, setMessage, busy, turnOn, turnOff };
}
