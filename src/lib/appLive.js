// The app's live side (phase 5a; request 470): every screen draws from this phone's own store, and
// this brings the store what changed and tells the screens which of them it touches.
//
// - "changed" (the core, through CorePlugin): what the store just took, by kind. Only the queries that
//   read those kinds read again, on the phone, and what's the same stays the same object.
// - "sync" on the space's channel (lib/live.js): handed to the core as it was heard. It has the sealed
//   message in it or a number to fetch by; the core sees a gap itself.
// - opening, coming back, a connection that was away too long: one catch-up (lib/comeBack.js).
//
// The look and the space's life have their own events. The icon's badge comes from this phone's own
// unread counts (the core's `badge`): the server can't count what it can't read.
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { coreAvailable, defaultCore } from "./core.js";
import { joinLive, liveConnected, renewLive, wakeLive } from "./live.js";
import { chatKey, refreshLatest, showSending } from "./chat.js";
import { spaceLifeKey } from "./account.js";
import { REWIND_COVERS_MS, caughtUpWithin, comeBack } from "./comeBack.js";
import { keepCurrent } from "./firstFrame.js";
import { watchMoments } from "./moments.js";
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

/**
 * Whether a query reads something of `kinds` (its `meta.kinds`; without them, it reads them all). A
 * kind "" is an item not opened yet (a letter that waits): it may be anyone's. `meta.holds(id)`: single things it shows besides.
 */
export const readsAny = (query, { all = false, ids = [], kinds = [] } = {}) => {
  const own = query.meta?.kinds;
  if (own && !own.length) return false;
  return all || !own || kinds.some((kind) => !kind || own.includes(kind)) || Boolean(query.meta.holds && ids.some(query.meta.holds));
};

/**
 * The store changed: what reads those kinds reads again, the screens that aren't showing too, so a
 * tab opens with them in its first frame. The chat's pages have their own way (what's loaded stays,
 * the change is folded in).
 */
export async function reread(queryClient, news = { all: true, ids: [], kinds: [] }) {
  const touched = (query) => query.queryKey[0] === "core" && readsAny(query, news);
  const chat = queryClient.getQueryCache().find({ queryKey: chatKey, exact: true });
  // What's on the screen first. The rest (hidden tabs, counts that may lag a moment: `meta.calm`) is
  // marked now, so it's read if it's opened, and read anyway in the next quiet moment.
  await Promise.all([
    chat && touched(chat) ? refreshLatest(queryClient, news).catch(() => {}) : null,
    queryClient.invalidateQueries({ predicate: (query) => query !== chat && touched(query) && !query.meta?.calm, refetchType: "active" }),
    queryClient.invalidateQueries({ predicate: (query) => query !== chat && touched(query) && Boolean(query.meta?.calm), refetchType: "none" }),
  ]);
  restSoon(queryClient);
  moments?.look(); // (a letter that just came may open in a minute)
}
/** The clock's news (lib/moments.js), while the app runs. */
let moments = null;

const REST_MS = 700;
/** A total nobody looks at (`meta.calm`: all their messages, counted) waits for a real pause: it goes through everything. */
const PAUSE_MS = 5000;
let resting = 0;
let pausing = 0;
function restSoon(queryClient) {
  // (`meta.asleep`: a page that isn't open reads again when it opens.)
  const again = (some) => queryClient.refetchQueries({ predicate: (query) => query.queryKey[0] === "core" && query.state.isInvalidated && (query.isActive() || (!query.meta?.asleep && some(query))), type: "all" }).catch(() => {});
  clearTimeout(resting);
  clearTimeout(pausing);
  resting = setTimeout(again, REST_MS, (query) => !query.meta?.calm);
  pausing = setTimeout(again, PAUSE_MS, () => true);
}

/** How often the app catches up while there's no live connection. */
export const POLL_MS = 4000;

/**
 * While a screen that shows the two of them is open and there is no live connection (local
 * development, it dropped, Ably is down), the phone asks for news every 4 s instead; what it brings
 * goes the same way ("changed"). Returns whether the connection is up. Coming back to the app is
 * the one catch-up's (useAppLive), not asked here too.
 */
export function useLiveOrPoll({ enabled = true, every = POLL_MS } = {}) {
  const [connected, setConnected] = useState(liveConnected());
  useEffect(() => (enabled ? joinLive({ onStatus: setConnected }) : undefined), [enabled]);
  useEffect(() => {
    if (!enabled || connected || !coreAvailable()) return undefined;
    let running = false;
    const tick = async () => {
      if (running || document.visibilityState !== "visible") return;
      running = true;
      await defaultCore()
        .sync({ fresh: true })
        .then(wakeLive, () => null);
      running = false;
    };
    const poll = setInterval(tick, every);
    return () => clearInterval(poll);
  }, [enabled, connected, every]);
  return connected;
}

/** Away this long, the old connection is taken for dead (iOS stops the page a few seconds after). */
const AWAY_MS = 15_000;

/**
 * The store's own news, for as long as the app runs: the screens read again what changed, then the
 * badge and the widgets follow. What's on its way, and what didn't get through, the chat shows on
 * the message itself.
 */
function useStoreNews() {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!coreAvailable()) return undefined;
    const core = defaultCore();
    let timer = 0;
    const stopChanged = core.onChanged((news) => {
      reread(queryClient, news);
      clearTimeout(timer);
      timer = setTimeout(() => {
        refreshWidgets({ force: true });
        updateBadge();
      }, 1000);
    });
    const stopSending = core.onSending((items) => showSending(queryClient, items));
    const clock = (moments = watchMoments(queryClient, (due) => {
      queryClient.invalidateQueries({ predicate: (query) => due.includes(query) }).catch(() => {});
      restSoon(queryClient);
    }));
    return () => {
      clearTimeout(timer);
      clock.stop();
      if (moments === clock) moments = null;
      stopChanged();
      stopSending();
    };
  }, [queryClient]);
}

/** The one live connection and the one catch-up, while `enabled` (signed in, in a space). */
export function useAppLive({ enabled }) {
  const queryClient = useQueryClient();
  useStoreNews();
  useEffect(() => {
    if (!enabled || !coreAvailable()) return undefined;
    const current = keepCurrent();
    comeBack(queryClient);
    const leave = joinLive({
      onEvent: (name, data) => {
        if (name === "sync") {
          // The core takes what the event carries and fetches what it misses (CoreTraffic.live).
          defaultCore()
            .live(data)
            .catch(() => comeBack(queryClient));
        } else if (name === "back") {
          // On the channel again. What was said in the last 2 minutes comes by itself: only a phone
          // whose last catch-up is older than that asks.
          if (!data?.resumed && !caughtUpWithin(REWIND_COVERS_MS)) comeBack(queryClient);
        } else if (name === "space") queryClient.invalidateQueries({ queryKey: spaceLifeKey });
      },
    });
    let listening = null;
    let gone = false;
    let leftAt = 0;
    import("@capacitor/app")
      .then(({ App }) =>
        App.addListener("appStateChange", ({ isActive }) => {
          if (!isActive) {
            leftAt = Date.now();
            return;
          }
          const away = Date.now() - leftAt;
          // A glance at the notification centre isn't leaving: the connection heard everything.
          if (away < AWAY_MS && liveConnected()) return;
          comeBack(queryClient);
          if (away >= AWAY_MS) renewLive();
        }),
      )
      .then((handle) => (gone ? handle.remove() : (listening = handle)))
      .catch(() => {});
    // The network is back: what waited goes, and what was missed comes.
    const online = () => {
      comeBack(queryClient);
      if (!liveConnected()) renewLive();
    };
    window.addEventListener("online", online);
    // Without a connection, a screen that isn't the two of them (useLiveOrPoll) still hears within a minute.
    const slow = setInterval(() => !liveConnected() && document.visibilityState === "visible" && defaultCore().sync().catch(() => null), 60_000);
    const badge = () => updateBadge();
    const widgets = () => refreshWidgets({ force: true });
    window.addEventListener("ilov3u:badge", badge);
    window.addEventListener("ilov3u:widgets", widgets);
    return () => {
      gone = true;
      current();
      leave();
      listening?.remove();
      clearInterval(slow);
      window.removeEventListener("online", online);
      window.removeEventListener("ilov3u:badge", badge);
      window.removeEventListener("ilov3u:widgets", widgets);
    };
  }, [enabled, queryClient]);
}
