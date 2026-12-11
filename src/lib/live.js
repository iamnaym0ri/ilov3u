// The app's one live connection (phase 5a; 2d Unresolved 3): a single subscription to the space's
// channel ("space:<id>", server/lib/realtime.js), opened once while the app is open in a space, that
// wakes everything that reads the core: the chat, the cards, the widgets and the shrine. The phone
// only listens and is present there; whatever is said comes from the server:
//   sync     something changed for the core: sync it (inbox, then item changes), then every screen
//            that reads the core reads again
//   typing   { from, stop? } the partner typing in the chat
//   look     the chat's look changed      space   the space's life (pairing, closing, reopening)
//   duo, here, live   play together (src/world/play/together/live.js listens through here)
// Presence ("here now") is Ably's: each device enters with its own id; `people` maps it to a person.
// Without Ably (local development, a dropped connection) screens fall back to polling.
import { openSpaceChannel } from "./realtime.js";

const listeners = new Set();
const statusListeners = new Set();
const presenceListeners = new Set();
let client = null;
let channel = null;
let people = {};
let users = 0;
let connected = false;
let closeTimer = 0;
let here = [];

function setConnected(value) {
  if (connected === value) return;
  connected = value;
  statusListeners.forEach((listener) => listener(value));
}

function refreshPresence() {
  if (!channel) return;
  channel.presence
    .get()
    .then((members) => {
      here = members.map((member) => people[member.clientId] ?? member.clientId);
      presenceListeners.forEach((listener) => listener(here));
    })
    .catch(() => {});
}

function open() {
  clearTimeout(closeTimer);
  if (client) return;
  client = "opening";
  openSpaceChannel()
    .then((opened) => {
      if (users === 0) {
        opened.client.close();
        client = null;
        return;
      }
      client = opened.client;
      channel = opened.channel;
      people = opened.people ?? {};
      channel.subscribe((message) => listeners.forEach((listener) => listener(message.name, message.data, message.clientId))).catch(() => {});
      channel.presence.subscribe(refreshPresence).catch(() => {});
      channel.presence.enter().then(refreshPresence).catch(() => {});
      client.connection.on("connected", () => {
        setConnected(true);
        // Whatever was said while the connection was down: one sync catches it.
        listeners.forEach((listener) => listener("sync", {}, null));
      });
      client.connection.on(["disconnected", "suspended", "failed", "closed"], () => setConnected(false));
    })
    .catch(() => {
      client = null;
    });
}

function closeSoon(after = 4000) {
  clearTimeout(closeTimer);
  closeTimer = setTimeout(() => {
    if (users > 0 || !client || client === "opening") return;
    client.close();
    client = null;
    channel = null;
    here = [];
    setConnected(false);
  }, after);
}

/**
 * Listens on the space's channel until the returned function is called: `onEvent(name, data,
 * clientId)` for every event, `onStatus(connected)` as the connection comes and goes, `onPresence(
 * userIds)` with who is here now. The connection is shared: the first listener opens it, and it
 * closes a few seconds after the last one leaves.
 */
export function joinLive({ onEvent, onStatus, onPresence } = {}) {
  users += 1;
  if (onEvent) listeners.add(onEvent);
  if (onStatus) {
    statusListeners.add(onStatus);
    onStatus(connected);
  }
  if (onPresence) {
    presenceListeners.add(onPresence);
    onPresence(here);
  }
  open();
  return () => {
    users -= 1;
    if (onEvent) listeners.delete(onEvent);
    if (onStatus) statusListeners.delete(onStatus);
    if (onPresence) presenceListeners.delete(onPresence);
    if (users <= 0) {
      users = 0;
      closeSoon();
    }
  };
}

/** Whether the live connection is up right now. */
export const liveConnected = () => connected;
