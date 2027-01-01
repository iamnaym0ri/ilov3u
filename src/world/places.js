// Which page an address is, for the app's kept pages (KeptTabs.jsx): a section ("play"), or one of its own pages over it
// ("me/settings", "play/book": the whole sketchbook). Pure, for the tests.
import { tabOf } from "../lib/appLinks.js";

export const isOver = (place) => place.includes("/");
export const sectionOf = (place) => place.split("/")[0];
export function placeOf({ pathname, search = "" }) {
  const tab = tabOf(pathname);
  if (tab !== "play" || !search) return pathname.match(/^\/world\/(me\/[^/]+)/)?.[1] ?? tab;
  // (The same question as PlaySection asks: a game lies over the page, these are pages of their own.)
  const has = new URLSearchParams(search);
  if (has.has("game") || has.has("duo")) return tab;
  return has.get("gallery") === "1" || has.has("doodle") ? "play/book" : has.get("drawings") === "1" ? "play/drawings" : tab;
}
