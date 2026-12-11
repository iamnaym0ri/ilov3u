// Which planned pushes may go out: only the current bundle version, a known category, and a link
// into the app's own screens.
import { DAY_VERSION } from "../engine/day.js";

const CATEGORIES = new Set(["note", "play", "art"]);

export const isApprovedPush = (p) =>
  p?.version === DAY_VERSION && CATEGORIES.has(p.category) && /^\/world(?:\/(?:art|letters|play))?$/.test(p.navigate ?? "");
