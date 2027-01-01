// The message island's data (request 498): something from the partner that arrived while the app is open
// but not on the chat. The rules and the shape are in lib/incomingItems.js; here they meet the core:
// the live event goes into this phone's store (lib/appLive.js), the store says what changed, and the
// words are the core's own notification words. Nothing is asked of the server.
//
//   const it = useIncoming();   // null, or { id, kind, name, picture, title, text, thumb, navigate, at, count }
//   dismiss(it.id);             // shown, tapped or swiped away
import { useEffect, useSyncExternalStore } from "react";
import { useLocation } from "react-router";
import { lockPrefs } from "../world/chat/lock/lockState.js";
import { partnerCard } from "./account.js";
import { ASK } from "./askItems.js";
import { atAsk } from "./askTurn.js";
import { coreAvailable, defaultCore } from "./core.js";
import { doodleOf, lineOf, makeIncoming } from "./incomingItems.js";
import { itemFileUrl } from "./media.js";

const onChat = (path) => /^\/world\/chat(\/|$)/.test(path);
let path = globalThis.location?.pathname ?? "/";

const list = makeIncoming({
  read: (id) => defaultCore().known(id),
  line: async (item) => {
    // In the question game already: it turns up there by itself.
    if (item.kind === ASK && atAsk()) return null;
    const words = await defaultCore()
      .words(item.id)
      // A build from before the core could say (19 and older): that something came, not what.
      .catch(() => ({ title: null, body: null }));
    // The core knows it wouldn't have been a notification.
    if (!words) return null;
    const card = await partnerCard().catch(() => null);
    const doodle = await doodleOf(item, (id) => defaultCore().known(id));
    return lineOf(item, { words, doodle, chatLocked: lockPrefs().on, card, thumbUrl: (id) => itemFileUrl(id, "thumb") });
  },
  showing: () => document.visibilityState === "visible" && !onChat(path),
});

/** Listens, while `enabled` (signed in, in a space). Once, for the whole app (NativeApp.jsx). */
export function useIncomingNews({ enabled }) {
  const { pathname } = useLocation();
  useEffect(() => {
    path = pathname;
    if (onChat(pathname)) list.clear();
  }, [pathname]);
  useEffect(() => {
    if (!enabled || !coreAvailable()) return undefined;
    const stop = defaultCore().onChanged((news) => list.news(news));
    return () => {
      stop();
      list.clear();
    };
  }, [enabled]);
}

// What the flow reads on the Simulator (scripts/ios-flow.mjs); a production build has none of it.
if (import.meta.env.DEV) list.watch(() => list.newest() && console.info("[incoming]", JSON.stringify({ ...list.newest(), picture: Boolean(list.newest().picture) })));

/** The newest thing not put away yet, or null. */
export const useIncoming = () => useSyncExternalStore(list.watch, list.newest, () => null);
/** Puts it away, with everything that came before it. */
export const dismiss = (id) => list.dismiss(id);
