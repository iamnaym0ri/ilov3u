// Each person's settings live in their own sealed `status` item since phase 5c (was the plain
// person_state row and GET/PATCH /me/prefs): lib/days.js reads and saves them through the core.
export { prefsKey, usePrefs, useSetPrefs } from "./days.js";
