// "Together since" and "next meeting" (phase 4b): two small sealed items the Con widget reads on
// each phone (ilov3u-core items.rs space_value). Either person sets them; the newest `setAt` wins
// for both, and each person edits their own item rather than piling up new ones. Clearing is a
// new version `{ cleared: true, setAt }`. Pure: no React, no core; scripts/test-widget-values.mjs.
//
//   together  { since: "YYYY-MM-DD", setAt }
//   meeting   { at: ISO 8601 instant, zone: IANA zone it was set in, place?, setAt }
//             (+ since?, start: the meet card's countdown bar, phase 5c)

export const TOGETHER = "together";
export const MEETING = "meeting";
/** The kinds the widgets screen reads (core.items({ kinds })). */
export const WIDGET_KINDS = Object.freeze([TOGETHER, MEETING]);

const seconds = (now) => Math.floor(now / 1000);
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * The space's value of `kind` (phase 5c, as ilov3u-core items.rs space_value): the newest `setAt`
 * among both people's open items; null when there's none or it was cleared.
 */
export function spaceValue(items = [], kind) {
  return spaceItem(items, kind)?.body ?? null;
}
/** The same, with the item it stands in (whose it is). */
export function spaceItem(items = [], kind) {
  let best = null;
  for (const item of items) {
    if (item?.kind !== kind || item.state !== "open" || !item.body || typeof item.body !== "object") continue;
    const at = Number(item.body.setAt) || Number(item.createdAt) || 0;
    const bestAt = best ? Number(best.body.setAt) || Number(best.createdAt) || 0 : -Infinity;
    if (!best || at > bestAt || (at === bestAt && (item.updatedAt ?? 0) > (best.updatedAt ?? 0))) best = item;
  }
  return best && best.body.cleared !== true ? best : null;
}

/** This person's own open item of `kind`, to edit (not a second one). */
export const ownItem = (items = [], kind) => items.find((item) => item?.mine && item.kind === kind && item.state === "open") ?? null;

export const STORY_MAX = 120;

/**
 * The body for "together since" (a day, not in the future), or null when it isn't one. `story`
 * (us-profile v2's "our story": one line, up to 120) rides in the same shared, quiet item; with a
 * story the day may be left out.
 */
export function togetherBody(since, { now = Date.now(), story } = {}) {
  const line = typeof story === "string" ? story.trim().slice(0, STORY_MAX) : "";
  const day = DAY.test(String(since ?? "")) && !Number.isNaN(Date.parse(`${since}T00:00:00Z`)) ? since : null;
  if (!day && !line) return null;
  return { ...(day ? { since: day } : {}), ...(line ? { story: line } : {}), setAt: seconds(now) };
}

/**
 * The body for the next meeting from a `datetime-local` value (read in `zone`, this phone's own),
 * with an optional place; null when the time doesn't parse.
 */
export function meetingBody(local, { place = "", zone = Intl.DateTimeFormat().resolvedOptions().timeZone, now = Date.now() } = {}) {
  const at = new Date(String(local ?? ""));
  if (!local || Number.isNaN(at.getTime())) return null;
  const where = String(place ?? "").trim().slice(0, 80);
  return { at: at.toISOString(), zone: zone || "UTC", ...(where ? { place: where } : {}), setAt: seconds(now) };
}

/**
 * The meet card's meeting (phase 5c; the rules the old PUT /write/hub/meet kept): `atMs` still to
 * come, `sinceMs` (the last time together, optional) already past and before it. The countdown's
 * bar starts at `since`, else where it started before when the moment is the same, else now.
 * `place`: where (up to 80); left out, the one it had stays. null when a rule isn't met.
 *
 *   meeting   { at, zone, since?, start, place?, setAt }
 */
export function countdownBody({ atMs, zone, sinceMs = null, place, previous = null, now = Date.now() } = {}) {
  if (!Number.isFinite(atMs) || atMs <= now || typeof zone !== "string" || !zone) return null;
  if (sinceMs != null && (!Number.isFinite(sinceMs) || sinceMs >= now || sinceMs >= atMs)) return null;
  const at = new Date(atMs).toISOString();
  const since = sinceMs != null ? new Date(sinceMs).toISOString() : null;
  const start = since ?? (previous?.at === at && previous?.start ? previous.start : new Date(now).toISOString());
  const where = typeof place === "string" ? place.trim().slice(0, 80) : previous?.place;
  return { at, zone, ...(since ? { since } : {}), start, ...(where ? { place: where } : {}), setAt: seconds(now) };
}

/** Takes the value away for both phones. */
export const clearedBody = ({ now = Date.now() } = {}) => ({ cleared: true, setAt: seconds(now) });

/** Which day together `now`'s local day is: `since` (YYYY-MM-DD) is day 1, as in the core's stats; null before it or when unset. */
export function daysTogether(since, { now = Date.now() } = {}) {
  if (!DAY.test(String(since ?? ""))) return null;
  const [y, m, d] = since.split("-").map(Number);
  const today = new Date(now);
  const days = Math.round((Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) - Date.UTC(y, m - 1, d)) / 86_400_000);
  return days >= 0 ? days + 1 : null;
}

/** Whole local days until a meeting's instant (0 on the day); null once it's past or unset. */
export function daysUntil(at, { now = Date.now() } = {}) {
  const when = Date.parse(String(at ?? ""));
  if (Number.isNaN(when) || when < now) return null;
  const a = new Date(now);
  const b = new Date(when);
  return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86_400_000);
}

/** Tomorrow at 18:00 on this phone: where a first meeting's editor starts. */
export function tomorrowEvening(now = Date.now()) {
  const day = new Date(now);
  return new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1, 18, 0).toISOString();
}

/** A meeting's instant as a `datetime-local` value on this phone, for the editor. */
export function localInput(at) {
  const when = new Date(String(at ?? ""));
  if (Number.isNaN(when.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${when.getFullYear()}-${pad(when.getMonth() + 1)}-${pad(when.getDate())}T${pad(when.getHours())}:${pad(when.getMinutes())}`;
}
