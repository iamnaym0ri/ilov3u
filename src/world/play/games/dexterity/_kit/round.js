// A round in progress, kept on this phone (request 481 A): the engine's plain state, written every
// couple of seconds and whenever the app is left, so a round the phone closed comes back paused,
// exactly where it was. An engine's `snapshot()` and `restore(kept)` use these two.

/** The state as plain data: typed arrays as lists (without their empty tail), functions left out. */
export function packState(state) {
  if (ArrayBuffer.isView(state)) {
    let end = state.length;
    while (end > 0 && !state[end - 1]) end -= 1;
    return Array.from(state.slice(0, end), (n) => Math.round(n * 1000) / 1000);
  }
  if (Array.isArray(state)) return state.map(packState);
  if (state && typeof state === "object") return Object.fromEntries(Object.entries(state).filter(([, value]) => typeof value !== "function").map(([key, value]) => [key, packState(value)]));
  return state;
}

/** Puts what was kept onto a fresh state: only what it has, and only where the kinds agree. */
export function unpackState(fresh, kept) {
  if (!kept || typeof kept !== "object") return fresh;
  for (const [key, now] of Object.entries(fresh)) {
    const was = kept[key];
    if (was === undefined || typeof now === "function") continue;
    if (ArrayBuffer.isView(now)) {
      if (Array.isArray(was) && was.length <= now.length) now.set(was);
    } else if (now && typeof now === "object") unpackState(now, was);
    else if (now === null || typeof was === typeof now) fresh[key] = was;
  }
  return fresh;
}
