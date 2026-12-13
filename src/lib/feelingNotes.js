// Feeling notes (the Us v2 SPEC section 7): when this person's feeling or social battery changes,
// their partner's phone gets a short line built from it ("bun is feeling a bit down"). This phone
// waits until both have stayed the same for 60 s, then sends one sealed `feeling_note` for the final
// state: while they're still tapping tiles or dragging cells the final state wins, and setting things
// back to how they were sends nothing. The server carries it like any other sealed item, with the
// wordless push; the partner's phone words it (core notify.rs, feelings.rs).
//
// Two switches, both on unless turned off: this person's "tell {name} when it changes" (their half of
// the card, `notify`), and the partner's "feeling notes from {name}" (their status, `feelingNotes`).
import { usFeeling, isBattery } from "../../shared/feelings.js";

export const FEELING_NOTE = "feeling_note";
export const SETTLE_MS = 60_000;

/** The Us tab's reading of a day's `mood` body: one of the 16 (an older key mapped) and the battery. */
export function todayState(body) {
  if (!body) return { feeling: null, battery: null };
  const cells = Object.hasOwn(body, "battery") ? body.battery : null;
  return { feeling: usFeeling(body.feeling)?.key ?? null, battery: isBattery(cells) ? cells : null };
}

/**
 * What a settled change tells, from the state before the window to the final one: the feeling when it
 * changed to one (the battery rides along for its band), else the battery when it changed to a level;
 * null when nothing is left to tell (the same as before, or only cleared).
 */
export function noteFor(before, after, { setAt } = {}) {
  const was = { feeling: before?.feeling ?? null, battery: before?.battery ?? null };
  const now = { feeling: after?.feeling ?? null, battery: after?.battery ?? null };
  const at = setAt != null ? { setAt } : {};
  if (now.feeling !== null && now.feeling !== was.feeling) return { feeling: now.feeling, battery: now.battery, changed: "feeling", ...at };
  if (now.battery !== null && now.battery !== was.battery) return { feeling: now.feeling, battery: now.battery, changed: "battery", ...at };
  return null;
}

/** Whether a note may go: this person's own switch and the partner's, from their status item. */
export function mayTell({ card, partnerStatus }) {
  return card?.notify !== false && partnerStatus?.feelingNotes !== false;
}

/**
 * The settle window. `send(kind, body)` seals and sends; `allowed()` reads both switches at send time.
 * `changed(before, after)` after each save; `flush()` sends now what's waiting (the app going to the
 * background: a phone may not run a 60 s timer there).
 */
export function createFeelingNotes({ send, allowed = async () => true, now = () => Date.now(), timers = globalThis, settleMs = SETTLE_MS } = {}) {
  let baseline;
  let latest = null;
  let timer = null;
  const fire = async () => {
    timer = null;
    const before = baseline;
    baseline = undefined;
    const note = noteFor(before, latest, { setAt: Math.floor(now() / 1000) });
    if (!note || !(await allowed())) return null;
    await send(FEELING_NOTE, note);
    return note;
  };
  return {
    changed(before, after) {
      if (baseline === undefined) baseline = before;
      latest = after;
      if (timer) timers.clearTimeout(timer);
      timer = timers.setTimeout(() => {
        fire().catch(() => {});
      }, settleMs);
    },
    async flush() {
      if (!timer) return null;
      timers.clearTimeout(timer);
      return fire();
    },
    get waiting() {
      return timer !== null;
    },
  };
}

let shared = null;
/** This app's one window, sending through the core; flushed when the app goes to the background. */
export function feelingNotes({ core, readCard, partnerStatus }) {
  if (shared) return shared;
  shared = createFeelingNotes({
    send: (kind, body) => core().send(kind, body),
    allowed: async () => mayTell({ card: readCard(), partnerStatus: await partnerStatus() }),
  });
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") shared.flush().catch(() => {});
    });
  }
  return shared;
}
