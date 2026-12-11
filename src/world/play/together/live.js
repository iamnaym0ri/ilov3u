// Play together on the app's one live connection (src/lib/live.js, the space's channel), shared by
// whatever is open (the section's list, a game). The server says "something changed" there after
// every move; phones can also pass quick, unsaved signals to each other (a finger hovering, a stroke
// being drawn), through the server (POST /space/live), which says them on the channel.
// Without Ably (local dev, or a dropped connection) callers fall back to polling.
import { api } from "../../../lib/api.js";
import { joinLive, liveConnected } from "../../../lib/live.js";

/** Listens on the live channel until the returned function is called. `onStatus(connected)` follows the connection. */
export function joinDuoLive({ onEvent, onStatus }) {
  return joinLive({ onEvent, onStatus });
}

/**
 * A quick signal to the other phone in `game` (not saved; dropped quietly without a live
 * connection). The server says it on the channel with this phone's seat as `from`.
 */
export function sendDuoLive({ game, kind, data }) {
  if (!liveConnected()) return false;
  api("/space/live", { method: "POST", body: { game, kind, data: data ?? null } }).catch(() => {});
  return true;
}
