// Sending a note or a letter is when notifications are worth something: their answer comes back to this phone.
//
// It always goes, whatever is answered. Before it goes: iOS's own question, if it never came on this phone. Once it's away:
// the small sheet with the way to Settings (AskSheet.jsx), if somebody said no back then, and not more than every few weeks.
import { registerForPush } from "../../lib/native.js";
import { allowance, mayI } from "./index.js";

const KEPT = "ilov3u:hear-back";
export const AGAIN = 21 * 86_400_000;
const lately = () => {
  try {
    return Date.now() - Number(localStorage.getItem(KEPT) ?? 0) < AGAIN;
  } catch {
    return true; // (nothing can be remembered: rather never than every time)
  }
};
const remember = () => {
  try {
    localStorage.setItem(KEPT, String(Date.now()));
  } catch {
    /* see above */
  }
};

/** Right at the tap on "send". */
export async function beforeItGoes() {
  try {
    if ((await allowance("notifications")) !== "ask") return;
    remember(); // (a "Don't Allow" just now isn't asked about again as the note lands)
    await registerForPush({ ask: true });
  } catch {
    /* the note matters more */
  }
}

/** Once it's away and its little film is over. */
export async function onceItIsAway() {
  try {
    if (lately() || (await allowance("notifications")) !== "off") return;
    remember();
    if ((await mayI("notifications")) === "on") await registerForPush({ ask: true });
  } catch {
    /* it's in Settings too */
  }
}
