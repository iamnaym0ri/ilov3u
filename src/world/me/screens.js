// The screens of the us tab (#299 A3): the name a back link shows for each, and where each one sits:
// its parent, where its back button goes when it opened on its own (a notification, a link). Pure, so
// scripts/test-fixes-299.mjs checks it. (The back links said "me", the tab's old name.)

const US = "/world/me";
const SETTINGS = "/world/me/settings";
const SPACE = "/world/me/space";

const SCREEN_NAMES = {
  [US]: "us",
  [SETTINGS]: "settings",
  [SPACE]: "our space",
  "/world/me/meet": "next hug",
  "/world/me/icon": "app icon",
  "/world/me/companion": "companion",
  "/world/me/notifications": "notifications",
  "/world/me/look": "how it looks",
  "/world/me/private": "privacy & lock",
  "/world/me/widgets": "widgets",
  "/world/me/drawings": "drawings",
  "/world/me/stats": "our stats",
  "/world/me/you": "time zone",
  "/world/me/blocked": "people you’ve blocked",
  "/world/me/legal": "privacy, terms & help",
  "/world/me/devices": "devices",
  "/world/me/safety": "safety code",
  "/world/me/recovery": "recovery code",
  "/world/me/report": "report",
  "/world/me/data": "your data",
  "/world/me/room": "photos & videos",
  "/world/me/delete": "delete account",
};
const PARENTS = { [SETTINGS]: US, "/world/me/meet": US, "/world/me/safety": SPACE, "/world/me/recovery": SPACE };

const clean = (path) => String(path ?? "").replace(/[?#].*$/, "").replace(/\/+$/, "") || US;

/** The screen a path shows, by the name its back links use ("us" for the tab's first screen). */
export function screenName(path) {
  return SCREEN_NAMES[clean(path)] ?? "us";
}

/** The screen above `path` in the us tab: settings for most, space for its two codes, us for settings. */
export function parentPath(path) {
  const at = clean(path);
  if (at === US) return US;
  return PARENTS[at] ?? SETTINGS;
}
