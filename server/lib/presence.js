// Whether someone has the app open (request 498; shared/presence.js has the three states). Each
// phone's last word is kept in this process's memory and nowhere else: no table, no log, no list of
// earlier ones. It's dropped an hour after it was said, and a restart forgets them all (an open app
// says it again within minutes). Only the partner is told, on their space's channel or in the answer
// to their own word.
import { later } from "../push/content.js";
import { ablyConfigured, publish } from "./realtime.js";
import { IDLE_FOR_MS, presenceAt, together } from "../../shared/presence.js";

const people = new Map(); // user id -> Map(device id -> { state, at })
const PEOPLE_MAX = 5000;

function sweep(now) {
  for (const [user, devices] of people) {
    for (const [device, word] of devices) if (now - word.at >= IDLE_FOR_MS) devices.delete(device);
    if (!devices.size) people.delete(user);
  }
}
let timer = null;

/** Keeps a phone's word. Returns whether the person's own state changed with it. */
export function saidPresence({ userId, deviceId, state }, now = Date.now()) {
  const devices = people.get(userId) ?? new Map();
  const before = presenceAt(together([...devices.values()], now), now);
  // "in the background" that lost the race to "closed": the app is gone, and nothing says otherwise later.
  if (state === "idle" && devices.get(deviceId)?.state === "inactive") return false;
  devices.set(deviceId, { state, at: now });
  people.set(userId, devices);
  if (people.size > PEOPLE_MAX) sweep(now);
  if (!timer) {
    timer = setInterval(() => sweep(Date.now()), 5 * 60_000);
    timer.unref?.();
  }
  return presenceAt(together([...devices.values()], now), now) !== before;
}

/** A person's presence as their partner may see it: { state, at, now }, or null when nothing is known. */
export function presenceOf(userId, now = Date.now()) {
  const word = together([...(people.get(userId)?.values() ?? [])], now);
  return word && now - word.at < IDLE_FOR_MS ? { state: word.state, at: word.at, now } : null;
}

/** The same for a signed-in phone, and the partner hears it when it changed something. */
export function sayPresence({ userId, deviceId, spaceId }, state) {
  if (!saidPresence({ userId, deviceId: deviceId ?? userId, state })) return;
  if (spaceId && ablyConfigured()) later(publish(spaceId, "presence", { from: userId, ...presenceOf(userId) }));
}

/** Forgets a person (their account is gone, or a test starts afresh with no id). */
export function forgetPresence(userId = null) {
  if (userId) people.delete(userId);
  else people.clear();
}
