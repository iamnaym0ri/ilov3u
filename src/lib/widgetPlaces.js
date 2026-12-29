// The places on the signals widget, without the phone (lib/widgetSignals.js keeps them).
import { SIGNALS } from "../../shared/taps.js";

export const WIDGET_SIZES = Object.freeze({ four: 4, six: 6 });
/** Ids only, none twice. */
export const listOf = (list, count) => [...new Set(Array.isArray(list) ? list.filter((id) => typeof id === "string" && id) : [])].slice(0, count);

/**
 * What stands in each place, as the widget itself fills them (SignalsWidgetCatalog.swift): the chosen ones; whatever isn't
 * there now (deleted, hidden) gives its place to the next free one of the seven.
 */
export function placesOf(chosen, count, ours = []) {
  const known = new Set([...SIGNALS.map((s) => s.key), ...ours]);
  const picks = chosen?.length ? listOf(chosen, count) : [];
  const free = SIGNALS.map((s) => s.key).filter((key) => !picks.includes(key));
  return Array.from({ length: count }, (_, i) => (known.has(picks[i]) ? picks[i] : free.shift()));
}

/** `id` into place `at`; if it stands somewhere else already, the two change places. */
export function putIn(places, at, id) {
  const next = [...places];
  const was = next.indexOf(id);
  if (was >= 0) next[was] = next[at];
  next[at] = id;
  return next;
}
