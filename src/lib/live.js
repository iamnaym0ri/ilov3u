// The app's one live connection (phase 5a; 2d Unresolved 3): a single subscription to the space's
// channel ("space:<id>", server/lib/realtime.js), opened once while the app is open in a space, that
// wakes everything that reads the core: the chat, the cards, the widgets and the shrine. The phone
// only listens and is present there; whatever is said comes from the server:
//   sync     something changed for the core: the event names it (its numbers, and the sealed message
//            itself when it carries one; request 470), and the core takes it from there
//   back     said here, not on the channel: the phone has (re)joined it. { resumed }: nothing was
//            missed; otherwise what was said in the last 2 minutes comes again (lib/realtime.js)
//   typing   { from, stop? } the partner typing in the chat
//   thumb    { from, down, now } and thumbs { at, now }: the thumb kiss (lib/thumb.js)
//   pet      { from, what, mark?, x?, y?, act?, now }: with whom the pet is (lib/usePetTwo.js)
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
let joinedAt = 0;

// What's only true for a moment: not listened to while the channel says the last 2 minutes again.
// (Not "pet": its words carry the server's time, and whoever was away for a moment has to know who called it meanwhile.)
const PASSING = new Set(["typing", "live", "here", "thumb", "thumbs"]);
const AGAIN_MS = 1000;
// What's told again to somebody who only begins to listen now, on a channel that has long been open (the pet's layer comes later than
// the connection): the last words of these.
const KEEPS = new Set(["pet"]);
const KEPT = 80;
let kept = [];

const tell = (name, data, clientId = null, again = false) => listeners.forEach((listener) => listener(name, data, clientId, again));

/** On the channel (again): what's said now is heard. */
function joined({ resumed = false } = {}) {
  if (!resumed) joinedAt = Date.now();
  setConnected(true);
  tell("back", { resumed });
}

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

const AGAIN_AFTER = [5_000, 15_000, 60_000];
let failures = 0;
let againTimer = 0;
let openedAt = 0;
const WAKE_AFTER = 10_000;

function open() {
  clearTimeout(closeTimer);
  clearTimeout(againTimer);
  if (client) return;
  client = "opening";
  openedAt = Date.now();
  openSpaceChannel()
    .then((opened) => {
      if (users === 0) {
        opened.client.close();
        client = null;
        return;
      }
      failures = 0;
      const mine = opened.client;
      client = mine;
      channel = opened.channel;
      people = opened.people ?? {};
      const current = (fn) => (value) => client === mine && fn(value);
      // Attached, and told so again ("update") if Ably lost count of what it was saying.
      channel.on("attached", current(joined));
      channel.on("update", current(joined));
      channel
        .subscribe(
          current((message) => {
            const again = Date.now() - joinedAt < AGAIN_MS;
            if (again && PASSING.has(message.name)) return;
            if (KEEPS.has(message.name)) kept = [...kept.slice(1 - KEPT), message];
            tell(message.name, message.data, message.clientId, again);
          }),
        )
        .catch(() => {});
      channel.presence.subscribe(refreshPresence).catch(() => {});
      channel.presence.enter().then(refreshPresence).catch(() => {});
      // Back within Ably's own 2 minutes the channel never left: it says so ("update" or "attached",
      // resumed); this is for the connection's own sign.
      client.connection.on("connected", current(() => channel?.state === "attached" && setConnected(true)));
      client.connection.on(["disconnected", "suspended", "failed", "closed"], current(() => setConnected(false)));
    })
    .catch(() => {
      // No connection, or none set up: the screens ask every few seconds meanwhile, and this is tried
      // again by itself.
      client = null;
      clearTimeout(againTimer);
      againTimer = setTimeout(() => users > 0 && open(), AGAIN_AFTER[Math.min(failures, AGAIN_AFTER.length - 1)]);
      failures += 1;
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
 * clientId, again)` for every event (`again`: it may be one of those said before this phone was there), `onStatus(connected)` as the connection comes and goes, `onPresence(
 * userIds)` with who is here now. The connection is shared: the first listener opens it, and it
 * closes a few seconds after the last one leaves. `kept`: the last words of that name come first (again: true).
 */
export function joinLive({ onEvent, onStatus, onPresence, kept: name = null } = {}) {
  users += 1;
  if (onEvent) listeners.add(onEvent);
  if (onEvent && name) kept.forEach((one) => one.name === name && onEvent(one.name, one.data, one.clientId, true));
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

/**
 * The app is back after a while: iOS let the old connection die, and Ably would take its time to
 * notice. A new one joins the channel afresh, so what was said meanwhile comes with it.
 */
export function renewLive() {
  if (client === "opening") return;
  client?.close();
  client = null;
  channel = null;
  here = [];
  setConnected(false);
  if (users > 0) open();
}

/** The server answered just now: a connection still waiting for its next try needn't wait longer. */
export function wakeLive() {
  if (!client && users > 0 && Date.now() - openedAt >= WAKE_AFTER) open();
}

/** Whether the live connection is up right now. */
export const liveConnected = () => connected;
