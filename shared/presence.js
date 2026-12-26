// Presence in three states (request 498, the owner's words): "active", the app is open in front;
// "idle", it's in the background, not closed; "inactive", it's closed. iOS never says that a suspended
// app was swiped away, so idle becomes inactive by itself after an hour. Shared by the server, which
// remembers each phone's last word in its memory only (server/lib/presence.js), and the phones, which
// let it age the same way.

export const PRESENCE = Object.freeze(["active", "idle", "inactive"]);
/** An open app says so again this often... */
export const SAY_AGAIN_MS = 4 * 60_000;
/** ...so one not heard from for this long isn't in front any more (it crashed, or lost its connection). */
export const ACTIVE_FOR_MS = 6 * 60_000;
export const IDLE_FOR_MS = 60 * 60_000;

/** What `word` ({ state, at }) means at `now`. */
export function presenceAt(word, now = Date.now()) {
  if (!word || word.state === "inactive") return "inactive";
  const age = now - word.at;
  if (word.state === "active" && age < ACTIVE_FOR_MS) return "active";
  return age < IDLE_FOR_MS ? "idle" : "inactive";
}

/** How long until that changes by itself, or null when it won't. */
export function changesIn(word, now = Date.now()) {
  const state = presenceAt(word, now);
  if (state === "inactive") return null;
  return Math.max(0, word.at + (state === "active" ? ACTIVE_FOR_MS : IDLE_FOR_MS) - now);
}

/** Several phones of one person as one: in front on any of them is active; the latest word counts. */
export function together(words, now = Date.now()) {
  const alive = words.map((word) => ({ word, rank: PRESENCE.indexOf(presenceAt(word, now)) }));
  alive.sort((a, b) => a.rank - b.rank || b.word.at - a.word.at);
  return alive[0]?.word ?? null;
}

// ---------- on the partner's phone ----------

/** The state to show: `word` is the partner's last ({ state, at }), `here` whether they're on the channel. */
export function partnerState({ typing = false, here = false, word = null }, now = Date.now()) {
  if (typing) return "typing";
  // No word from their phone: an app from before this, or a server that just started.
  if (!word || (here && word.state === "active")) return here ? "active" : "inactive";
  return presenceAt(word, now);
}

/** The newer of two words; `heard` is { state, at, now } by the server's clock, `kept` as this gives it back. */
export function newerWord(kept, heard, now = Date.now()) {
  if (!heard?.state || !Number.isFinite(heard.at)) return kept;
  if (kept && heard.at < kept.said) return kept;
  return { state: heard.state, said: heard.at, at: now - Math.max(0, (heard.now ?? heard.at) - heard.at) };
}
