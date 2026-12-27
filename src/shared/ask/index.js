// "may I?" (round 4), the one way the app asks the iPhone for something: `if ((await mayI("microphone")) !== "on") return;`
//
// A tap on the thing makes iOS's own question come at once. iOS asks once in an app's life: when somebody said no back
// then, one small sheet says what it's for and opens ilov3u's page in Settings, and what they were doing goes on by
// itself when they come back with it switched on (AskSheet.jsx).
//
// iOS starts an app again when its microphone, camera or photos are switched in Settings. So where they were is kept for
// a few minutes, and the app opens there again (`backFromSettings`, asked by shared/NativeApp.jsx at launch).
import { allowance, askNow } from "./phone.js";

export { allowance, askNow, onReturn, openPhoneSettings } from "./phone.js";
export { THINGS } from "./things.js";

const KEPT = "ilov3u:asked";
const MINUTES = 5;
const store = {
  read() {
    try {
      return JSON.parse(localStorage.getItem(KEPT) ?? "null");
    } catch {
      return null;
    }
  },
  write(value) {
    try {
      if (value) localStorage.setItem(KEPT, JSON.stringify(value));
      else localStorage.removeItem(KEPT);
    } catch {
      // Private storage off: the app opens on its first page, that's all.
    }
  },
};
/** Off to Settings for `what`: where to come back to if iOS starts the app again. */
export const leaveFor = (what) => store.write({ what, to: `${location.pathname}${location.search}`, at: Date.now() });
export const cameBack = () => store.write(null);

let sheet = null; // one at a time: { what, answer: a promise }
async function said(what) {
  if (sheet?.what === what) return sheet.answer;
  const { showAsk } = await import("./AskSheet.jsx");
  const answer = showAsk(what).finally(() => {
    if (sheet?.answer === answer) sheet = null;
  });
  sheet = { what, answer };
  return answer;
}

/** Asks for `what` (phone.js) and answers "on", "off", "none" or "unknown" (an older app: try it, then `refused`). */
export async function mayI(what) {
  const now = await allowance(what);
  if (now === "ask") return askNow(what); // their answer just now stands: no sheet after a "Don't Allow"
  return now === "off" ? said(what) : now;
}

/** It turned out to be off as it was used (an older app, or switched off meanwhile): the sheet. "on" once it is. */
export const refused = (what) => said(what);

/**
 * Does `work`, which needs `what`, once the iPhone allows it: `await withIt("photos", () => save(it), (error) => error.code === "denied")`.
 * `isNo`: the error that means the iPhone said no. Answers what `work` answered, or null when it may not.
 */
export async function withIt(what, work, isNo) {
  if ((await mayI(what)) === "off") return null;
  const began = Date.now();
  try {
    return await work();
  } catch (error) {
    if (!isNo(error)) throw error;
    // An older app can't say so before. Whoever took a moment has just answered iOS's own question: that stands.
    if (Date.now() - began > 900 || (await refused(what)) !== "on") return null;
    return work();
  }
}

/** At launch: where they were when they went to Settings, if it's on now: { what, to }, or null. Asked once. */
export async function backFromSettings() {
  const kept = store.read();
  store.write(null);
  if (!kept?.what || typeof kept.to !== "string" || !kept.to.startsWith("/world") || Date.now() - kept.at > MINUTES * 60_000) return null;
  if ((await allowance(kept.what)) !== "on") return null;
  import("./AskSheet.jsx").then(({ sayOn }) => sayOn(kept.what)).catch(() => {});
  return { what: kept.what, to: kept.to };
}
