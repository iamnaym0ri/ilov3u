// The thumb kiss, for the screens: one line for the whole app (lib/thumbLine.js has how it works, shared/thumbs.js the
// rules), joined to the app's live connection and to the phone's own buzz. A thumb goes through the server (POST
// /space/thumb), which keeps it in memory for seconds; nothing is written down, here or there.
import { useEffect, useState, useSyncExternalStore } from "react";
import { DUB_MS } from "../../shared/thumbs.js";
import { api } from "./api.js";
import { defaultCore } from "./core.js";
import { itemsKey } from "./coreItems.js";
import { localStore } from "./deviceUser.js";
import { joinLive, liveConnected } from "./live.js";
import { haptic } from "./native.js";
import { tellTrouble } from "./optimistic.js";
import { makeThumbLine } from "./thumbLine.js";

const onBeats = new Set();

const line = makeThumbLine({
  post: (down, { signal }) => api("/space/thumb", { method: "POST", body: { down }, signal, keepalive: !down }),
  clock: () => performance.now(),
  beat(n) {
    // A heartbeat: a firmer one and a soft one after it.
    haptic("medium");
    setTimeout(() => haptic("light"), DUB_MS);
    onBeats.forEach((fn) => fn(n));
  },
});

export const thumbDown = () => line.down();
export const thumbUp = () => line.up();
export const clearThumb = () => line.clear();

/** `{ phase: "idle" | "coming" | "kiss" | "after", holding, theirs, touchAt, close, trouble, rested }` (touchAt by performance.now()). */
export const useThumb = () => useSyncExternalStore(line.watch, line.get, line.get);

/** Calls `fn(n)` on every heartbeat, at the moment this phone buzzes (0: they touch). */
export function onThumbBeat(fn) {
  onBeats.add(fn);
  return () => onBeats.delete(fn);
}

/** Listens for the partner's thumb (`partner`: their user id). Once, for the whole app (me/us/thumb/ThumbHost.jsx). */
export function useThumbLine(partner) {
  useEffect(() => {
    if (!partner) return undefined;
    const leave = joinLive({ onEvent: (name, data) => (name === "thumb" || name === "thumbs") && line.hear(name, data, partner) });
    // Out of the app, the thumb is off the glass.
    const away = () => document.hidden && line.up();
    document.addEventListener("visibilitychange", away);
    return () => {
      document.removeEventListener("visibilitychange", away);
      leave();
      line.reset();
    };
  }, [partner]);
}

/** Whether this phone hears the other one at once. A connection that only blinked doesn't count as gone. */
export function useThumbLive() {
  const [live, setLive] = useState(true);
  useEffect(() => {
    let timer = 0;
    const said = (up) => {
      clearTimeout(timer);
      if (up) setLive(true);
      else timer = setTimeout(() => setLive(liveConnected()), 4000);
    };
    const leave = joinLive({ onStatus: said });
    return () => {
      clearTimeout(timer);
      leave();
    };
  }, []);
  return live;
}

// ---------- opening the place ----------

const OPEN = "ilov3u:thumb";
/** Opens the place for the thumb over whatever is on the screen; `from`: what was tapped, if it grows out of it. */
export const openThumb = (from = null) => window.dispatchEvent(new CustomEvent(OPEN, { detail: { from } }));
export function onOpenThumb(fn) {
  const hear = (event) => fn(event.detail?.from ?? null);
  window.addEventListener(OPEN, hear);
  return () => window.removeEventListener(OPEN, hear);
}

// ---------- calling them ----------

/** They're called once in this long at most. This phone keeps when that was, nobody else. */
export const CALL_EVERY_MS = 10 * 60_000;
const CALLED = "thumb-called";
export function mayCall(now = Date.now()) {
  const at = Number(localStore.getItem(CALLED));
  return !(at > 0 && at <= now && now - at < CALL_EVERY_MS);
}

/** An ordinary signal, the kiss of the chat's own (sealed on this phone, as every one of them). Only ever by a tap.
 *  `onBack`: it didn't get out, and they may be called again; true when the screen says so itself. */
export function callThem(queryClient, onBack = () => false) {
  if (!mayCall()) return false;
  try {
    localStore.setItem(CALLED, String(Date.now()));
  } catch {
    // No storage: it's only counted while the place is open.
  }
  defaultCore()
    .send("signal", { signal: "kiss" })
    .then(
      () => queryClient.invalidateQueries({ queryKey: itemsKey }),
      () => {
        localStore.removeItem(CALLED);
        if (!onBack()) tellTrouble({ words: "that didn’t reach them", retry: () => callThem(queryClient) });
      },
    );
  return true;
}
