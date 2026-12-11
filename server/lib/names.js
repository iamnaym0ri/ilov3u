import { DISPLAY } from "../content/names.js";

/**
 * What each of them is called, by user id: "your partner" for both, whatever their seat, because
 * the server never holds a name (ACCOUNTS.md decision 1). The phones fill in the real names from
 * the sealed profile items (src/lib/account.js useNamesById); this placeholder is only for worded
 * pushes of features still on the server (play together, quizzes) and the website without a core.
 * (Phase 5a: moved here from the old plain chat, which is gone.)
 */
export async function names(db, me) {
  return Object.fromEntries([me.userId, me.partnerId].filter(Boolean).map((id) => [id, DISPLAY.partner]));
}
