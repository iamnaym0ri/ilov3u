// What this phone reminds its person of by itself: their pet, and the daily question at an hour of their own. Kept on this
// phone only; the partner's phone and the server never hear of it. (The switches: Us → settings → notifications.)
import { useSyncExternalStore } from "react";
import { localStore, onDeviceUser } from "./deviceUser.js";
import { REMINDER_DEFAULTS, cleanReminders } from "./reminderPlan.js";

export { QUESTION_HOURS, REMINDER_DEFAULTS, cleanReminders } from "./reminderPlan.js";

const KEY = "ilov3u:reminders";
let now = null;
const heard = new Set();
const tell = () => heard.forEach((listener) => listener());
onDeviceUser(() => {
  now = null;
  tell();
});

/** { pet, question, questionAt } */
export function reminderPrefs() {
  if (now) return now;
  let kept = null;
  try {
    kept = JSON.parse(localStore.getItem(KEY) ?? "null");
  } catch {
    // Nothing that can be read: as if nobody chose yet.
  }
  return (now = cleanReminders(kept));
}

export function setReminderPrefs(patch) {
  now = cleanReminders({ ...reminderPrefs(), ...patch });
  try {
    localStore.setItem(KEY, JSON.stringify(now));
  } catch {
    // The phone keeps nothing: until the app closes.
  }
  tell();
}

const listen = (listener) => {
  heard.add(listener);
  return () => heard.delete(listener);
};
export const useReminderPrefs = () => useSyncExternalStore(listen, reminderPrefs, () => REMINDER_DEFAULTS);
