// Hands the phone what it may say by itself (lib/reminderPlan.js), anew whenever something changed: somebody cared for the pet,
// answered the question, moved a switch in the settings, or a new day began.
import { useEffect, useState } from "react";
import { Capacitor, registerPlugin } from "@capacitor/core";
import { useAccount, usePartnerCard } from "../../lib/account.js";
import { otherDay, useAnswers, useQuestionReady, useToday } from "../../lib/dayQuestion.js";
import { planOf } from "../../lib/reminderPlan.js";
import { useReminderPrefs } from "../../lib/reminders.js";

let plugin = null;
let planned = "";
/** As the iPhone's plugin takes them (PetReminders.swift): we count in seconds, the plugin in milliseconds. */
export const forThePhone = (reminders) => reminders.map((one) => ({ ...one, at: one.at * 1000 }));

/** All the answers they ever gave are opened for this, and it's in no hurry: first the screen stands (round 14). */
const FIRST_MS = 2000;
function useSettled() {
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(true), FIRST_MS);
    return () => clearTimeout(timer);
  }, []);
  return settled;
}

/** `it`: usePet(). Until everything it needs is known, what was planned before stays. */
export function useReminders({ ready, pet, cares, sure }) {
  const prefs = useReminderPrefs();
  const today = useToday();
  const asks = useQuestionReady();
  const book = useAnswers({ enabled: useSettled() }).data ?? null;
  const account = useAccount().data;
  const name = usePartnerCard().data?.name ?? "";
  const known = ready && sure !== false && account && (book || !asks);
  const plan = known ? JSON.stringify(planOf({ pet, cares, book, today, prefs, locked: Boolean(account.lockedNotifications), name, other: otherDay() })) : null;
  useEffect(() => {
    if (plan === null || plan === planned || !Capacitor.isNativePlatform() || !Capacitor.isPluginAvailable("AppTools")) return;
    planned = plan;
    Promise.resolve((plugin ??= registerPlugin("AppTools")).petReminders?.({ list: forThePhone(JSON.parse(plan)) })).catch(() => {});
  }, [plan]);
}
