// The check-ins a screen needs: how each of the two feels now. That's their newest `mood`, one of the last this phone learned, so
// not every mood since the beginning is opened for it (there's one a day and person: hundreds after a year). Only when one of them
// has none among the last ones (they haven't checked in for a month) all are read. Pure: no React.
import { CHECKIN_KINDS, MOOD, STATUS, latestMood } from "../../shared/checkin.js";

export const RECENT_MOODS = 60;

export async function recentCheckins(core) {
  const [moods, statuses] = await Promise.all([core.items({ kinds: [MOOD], limit: RECENT_MOODS }), core.items({ kinds: [STATUS] })]);
  if (moods.length < RECENT_MOODS || (latestMood(moods, "mine") && latestMood(moods, "theirs"))) return [...moods, ...statuses];
  return core.items({ kinds: [...CHECKIN_KINDS] });
}
