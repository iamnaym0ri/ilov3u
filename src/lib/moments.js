// The clock, for what a query shows of it (round 12). Most of what's on this phone changes only when something comes in, and then
// the news say so. A few things change by themselves: a letter opens tonight, today's check-in ends at midnight, a place is too old
// after a day. Before, those were read again every minute, all of them; now each says when that will be, and one timer for the whole
// app waits for the next such moment.
//
// `meta.next(data, readAt)`: when what was read at `readAt` stops being true (ms; Infinity: only by news).

/** The soonest of `times` (ms) after `at`. */
export const soonest = (times, at) => times.reduce((next, time) => (time > at && time < next ? time : next), Infinity);
/** The end of the day it was read on, by this phone's clock (one that travelled is in another day at once). */
export const midnight = (_data, at) => {
  const day = new Date(at);
  return new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1).getTime();
};
/** When the next letter or note that waits opens. */
export const opening = (items, at) => soonest((items ?? []).map((item) => (item.state === "held" && item.visibleAt ? item.visibleAt * 1000 : 0)), at);

const AFTER_MS = 500; // (the core counts whole seconds)
/** An iPhone's timers stand still while the app sleeps: never waited for longer than this at once. A look compares a few numbers. */
const LOOK_MS = 60_000;

export const nextOf = ({ meta, state }) => (typeof meta?.next === "function" && state.data !== undefined && !state.isInvalidated ? meta.next(state.data, state.dataUpdatedAt) : Infinity);

/** Watches for the next moment; `onDue(queries)` gets those that aren't true any more. Returns { look, stop }. */
export function watchMoments(queryClient, onDue, { now = Date.now, doc = globalThis.document } = {}) {
  let timer = 0;
  const look = () => {
    clearTimeout(timer);
    if (doc && doc.visibilityState !== "visible") return; // (coming back looks again)
    const at = now();
    const due = [];
    let next = at + LOOK_MS;
    for (const query of queryClient.getQueryCache().getAll()) {
      const moment = nextOf(query) + AFTER_MS;
      if (moment <= at) due.push(query);
      else if (moment < next) next = moment;
    }
    timer = setTimeout(look, next - at);
    if (due.length) onDue(due);
  };
  doc?.addEventListener("visibilitychange", look);
  look();
  return {
    look,
    stop: () => {
      clearTimeout(timer);
      doc?.removeEventListener("visibilitychange", look);
    },
  };
}
