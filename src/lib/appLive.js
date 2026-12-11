// The app's live side (phase 5a): one subscription to the space's channel (lib/live.js) for the
// whole app while it's open in a space. "sync" (said by the server after a commit, a message, a
// deletion, a view-once opened or expired) syncs the core once, then every screen that reads the
// core reads again: the chat, the cards (notes, letters, the jar), the widgets and the shrine. The
// look and the space's life have their own events. Coming back to the front syncs the same way (a
// connection that was asleep, or none at all, missed what was said meanwhile). The icon's badge
// comes from this phone's own unread counts (the core's `badge`): the server can't count what it
// can't read.
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { coreAvailable, defaultCore } from "./core.js";
import { joinLive, liveConnected } from "./live.js";
import { refreshLatest } from "./chat.js";
import { spaceLifeKey } from "./account.js";
import { refreshWidgets, setBadge } from "./native.js";

/** This person's day (YYYY-MM-DD, their own zone): the jar's "fresh today" counts by it. */
export const today = (now = new Date()) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

/** The icon's red badge, from what's unread on this phone. */
export async function updateBadge() {
  if (!coreAvailable()) return;
  const count = await defaultCore()
    .badge(today())
    .catch(() => null);
  if (count != null) await setBadge(count);
}

// After a sync: every core query reads again, except the chat's pages (refreshLatest folds the
// change in, keeping what's loaded) and song previews (the music service's, not the core's).
const rereads = (query) => {
  const [, what, which] = query.queryKey;
  if (what === "song") return false;
  return what !== "chat" || which !== "messages";
};

/**
 * Syncs the core once (a fresh one), then reads everything again: the chat folds in what changed,
 * every other core query refetches without syncing again (core.js shares the sync), the widgets
 * reload, the badge follows.
 */
export async function syncEverything(queryClient) {
  if (!coreAvailable()) return;
  await defaultCore()
    .sync({ fresh: true })
    .catch(() => null);
  await Promise.all([
    refreshLatest(queryClient).catch(() => {}),
    queryClient.invalidateQueries({ queryKey: ["core"], predicate: rereads }),
  ]);
  await refreshWidgets({ force: true });
  await updateBadge();
}

/** How often a screen catches up while there's no live connection (the chat's own poll too). */
export const POLL_MS = 4000;

/**
 * One fresh sync, then every core query reads again (the chat's pages aside: they have their own
 * catch-up). No widget reload, no badge: what a screen's poll needs and no more.
 */
export async function catchUpCore(queryClient, core = defaultCore()) {
  await core.sync({ fresh: true }).catch(() => null);
  await queryClient.invalidateQueries({ queryKey: ["core"], predicate: rereads });
}

/**
 * A screen with no chat on it (the Me tab: the check-ins, the meet card, the drawer, stats and
 * distance; phase 5d, 5c Unresolved 6) updates as the chat does: from the one live connection
 * (useAppLive's "sync"), or, while there is none (local development, or it dropped) and the screen
 * is visible, a catch-up every 4 s. Returns whether the connection is up.
 */
export function useLiveOrPoll({ enabled = true, every = POLL_MS } = {}) {
  const queryClient = useQueryClient();
  const [connected, setConnected] = useState(liveConnected());
  useEffect(() => (enabled ? joinLive({ onStatus: setConnected }) : undefined), [enabled]);
  useEffect(() => {
    if (!enabled || connected || !coreAvailable()) return undefined;
    let running = false;
    const tick = async () => {
      if (running || document.visibilityState !== "visible") return;
      running = true;
      await catchUpCore(queryClient).finally(() => {
        running = false;
      });
    };
    const poll = setInterval(tick, every);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(poll);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [enabled, connected, every, queryClient]);
  return connected;
}

/** The one live connection, while `enabled` (signed in, in a space). */
export function useAppLive({ enabled }) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!enabled) return undefined;
    let timer = 0;
    // A burst of changes (an album, a delete with its children) is one sync.
    const soon = () => {
      clearTimeout(timer);
      timer = setTimeout(() => syncEverything(queryClient), 250);
    };
    const leave = joinLive({
      onEvent: (name) => {
        if (name === "sync") soon();
        else if (name === "space") queryClient.invalidateQueries({ queryKey: spaceLifeKey });
      },
    });
    let resumed = null;
    let gone = false;
    import("@capacitor/app")
      .then(({ App }) => App.addListener("appStateChange", ({ isActive }) => isActive && soon()))
      .then((handle) => (gone ? handle.remove() : (resumed = handle)))
      .catch(() => {});
    const badge = () => updateBadge();
    const widgets = () => refreshWidgets({ force: true });
    window.addEventListener("ilov3u:badge", badge);
    window.addEventListener("ilov3u:widgets", widgets);
    return () => {
      gone = true;
      clearTimeout(timer);
      leave();
      resumed?.remove();
      window.removeEventListener("ilov3u:badge", badge);
      window.removeEventListener("ilov3u:widgets", widgets);
    };
  }, [enabled, queryClient]);
}

