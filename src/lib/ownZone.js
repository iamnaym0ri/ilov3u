// This person's time zone, saved by itself (request 498): quiet hours, "your day" and the jar's
// mornings go by it, and nobody should have to find it in Settings first. The phone says it when the
// account has none, and again when it has moved since it last said so (a trip). A zone picked by hand
// stays: this phone then keeps "picked" where it kept the zone it saved.
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { accountKey } from "./account.js";
import { api } from "./api.js";
import { deviceUser, localStore } from "./deviceUser.js";
import { zoneStep } from "../../shared/timeZone.js";

const KEY = "zone:saved";
const PICKED = "picked";

/** The phone's zone, or null when it can't say (never the fallback: a guess isn't saved). */
const phoneNow = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch {
    return null;
  }
};

const kept = () => {
  try {
    return localStore.getItem(KEY);
  } catch {
    return null;
  }
};
const keep = (value) => {
  try {
    if (value) localStore.setItem(KEY, value);
  } catch {
    // Not kept: the zone is asked again, never changed by a guess.
  }
};

/** A zone was picked in Settings: this phone no longer changes it. */
export const zonePicked = () => keep(PICKED);

let saving = false;
async function follow(queryClient, user) {
  const account = queryClient.getQueryData(accountKey);
  if (!user || saving || deviceUser() !== user || account?.tz === undefined) return;
  const last = kept();
  const step = zoneStep({ saved: account.tz, last, phone: phoneNow() });
  if (!step.save) {
    if (step.keep !== last) keep(step.keep);
    return;
  }
  saving = true;
  try {
    const next = await api("/account", { method: "PATCH", body: { tz: step.save } });
    if (deviceUser() !== user) return;
    keep(step.keep);
    queryClient.setQueryData(accountKey, (old) => (old ? { ...old, tz: next?.tz ?? step.save } : old));
  } catch {
    // No connection, or refused: the next opening tries again.
  } finally {
    saving = false;
  }
}

/** Keeps the account's zone right: after sign-in and whenever the app opens or comes back. */
export function useOwnZone(user, account) {
  const queryClient = useQueryClient();
  const tz = account?.tz;
  useEffect(() => {
    if (!user || tz === undefined) return undefined;
    const now = () => document.visibilityState === "visible" && follow(queryClient, user);
    now();
    document.addEventListener("visibilitychange", now);
    window.addEventListener("online", now);
    return () => {
      document.removeEventListener("visibilitychange", now);
      window.removeEventListener("online", now);
    };
  }, [user, tz, queryClient]);
}
