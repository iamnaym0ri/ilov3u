import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useLocation, useNavigate } from "react-router";
import { focusManager, useQueryClient } from "@tanstack/react-query";
import { checkForUpdate, markAppReady, onNewerBuild } from "../lib/appUpdates.js";
import { useSession } from "../lib/session.js";
import { useAccount } from "../lib/account.js";
import AppLock from "./AppLock.jsx";
import ScreenArrivals from "../world/draw/ScreenArrivals.jsx";
import { setNativeCover } from "../lib/appChat.js";
import { updateBadge, useAppLive } from "../lib/appLive.js";
import { useDistanceRegion, useShareLocationOnOpen } from "../lib/days.js";
import { useShareWeather } from "../lib/weather.js";
import { onSessionTokens, sessionDevice } from "../lib/api.js";
import { appPath } from "../lib/appLinks.js";
import { defaultCore } from "../lib/core.js";
import { useIncomingNews } from "../lib/incoming.js";
import { backFromSettings } from "./ask/index.js";
import { pushAtLaunch } from "../lib/pushQuestion.js";
import { useMorningQuiet } from "../lib/morningQuiet.js";
import { useOwnZone } from "../lib/ownZone.js";
import { usePresence } from "../lib/presence.js";
import { refreshPhoneUnits } from "../lib/region.js";
import {
  ensureWidgetKey,
  haptic,
  listenForDeepLinks,
  listenForNotifications,
  refreshWidgets,
  setupQuickActions,
  trackKeyboard,
} from "../lib/native.js";
import "./NativeApp.css";

// Queries whose changes can move the icon badge or what the widgets show: the core's (the chat,
// notes, letters and the jar are all items since phase 5a).
const watched = (key) => key[0] === "core";

/**
 * Runs only inside the ilov3u iPhone app (loaded lazily from main.jsx). The session comes back from
 * the Keychain by itself (lib/api.js), so there's no lock screen to pass. It:
 * - opens the right page from a notification, a widget (ilov3u:// links), an icon shortcut or an
 *   invite link (`https://ilov3u.love/pair#…`, held in memory by lib/pairLink.js until the
 *   person is signed in),
 * - registers for notifications at every launch (asking iOS only once, never undoing "off"), and in a
 *   space gives the widgets their key,
 * - keeps the icon's red badge and the Home Screen widgets in step while the app is open.
 */
export default function NativeApp() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const session = useSession();
  const me = session.data?.me ?? null;
  const open = Boolean(me?.id);
  const paired = open && Boolean(session.data?.space?.id);
  // The app's one live connection (lib/appLive.js): "sync" wakes the chat, the cards, the widgets.
  useAppLive({ enabled: paired });
  // Whether the app is open here, for the partner, and theirs for this phone (lib/presence.js).
  usePresence({ enabled: paired, partner: session.data?.partner?.id ?? null });
  // What arrives while the app is open somewhere else than the chat (the message island).
  useIncomingNews({ enabled: paired });
  // Distance (phase 5c): with it on, one approximate location when the app opens or comes back; never in the background.
  useDistanceRegion(paired);
  useShareLocationOnOpen(paired);
  // And, with it, the weather over this phone (round 4), sealed into the same item.
  useShareWeather(paired);
  // "Lock with Face ID" (Settings → privacy): the account's, so every phone of theirs follows.
  const account = useAccount({ enabled: open });
  // Their time zone, saved by itself: quiet hours and "your day" go by it.
  useOwnZone(me?.id ?? null, account.data);
  useMorningQuiet(account.data);
  // Where a notification, widget, shortcut or link asked to go, held until someone is signed in.
  const [pending, setPending] = useState(null);
  const [locked, setLocked] = useState(true); // until the app's own lock has said it isn't
  const [newerBuild, setNewerBuild] = useState(null);
  const [later, setLater] = useState(null); // the store build the note was dismissed for
  useEffect(() => onNewerBuild(setNewerBuild), []);

  useEffect(() => {
    markAppReady();
    // Units and the clock as the phone has them (lists/125): now, and whenever the app comes back.
    refreshPhoneUnits();
    const cleanups = [];
    const keep = (promise) => promise.then((cleanup) => cleanups.push(cleanup)).catch(() => {});
    // iOS starts the app again when its microphone, camera or photos are switched in Settings: on where they were.
    backFromSettings().then((back) => back && setPending({ to: back.to })).catch(() => {});
    listenForNotifications((to) => setPending({ to })).catch(() => {});
    keep(listenForDeepLinks((to) => setPending({ to })));
    keep(setupQuickActions((id) => setPending({ action: id })));
    keep(trackKeyboard());
    keep(
      import("@capacitor/app").then(({ App }) =>
        App.addListener("appStateChange", ({ isActive }) => {
          // The web view doesn't reliably say when the app comes back to the front, so React Query's
          // "window focus" follows the app's own state: queries that ask again on focus (the space's
          // state, the home page, mail) do so whenever the app returns.
          focusManager.setFocused(isActive);
          if (isActive) {
            checkForUpdate();
            refreshPhoneUnits();
          }
        }).then((listener) => () => listener.remove()),
      ),
    );
    return () => cleanups.forEach((cleanup) => cleanup?.());
  }, []);

  // The app switcher's cover (native, so it's up before iOS takes its picture): on while the app
  // lock or locked notifications are. Until the account has loaded, the phone's own copy holds.
  const covered = account.data ? Boolean(account.data.appLock || account.data.lockedNotifications) : session.isSuccess && !open ? false : undefined;
  useEffect(() => {
    if (covered !== undefined) setNativeCover(covered);
  }, [covered]);

  // Signed in: notifications, registered again at every launch (Apple can change the token), for someone
  // still waiting for their partner too, and never undoing "off" in settings (lib/pushQuestion.js).
  // iOS's question comes once: when the first invite is sent (PairHome.jsx), or at launch once they're
  // in the app together. In a space: the widgets' key.
  // Request 559: a phone that became a new device while it restored registers as that one.
  const device = useSyncExternalStore(onSessionTokens, sessionDevice, () => null);
  useEffect(() => {
    if (!me?.id) return;
    (async () => {
      if (paired) await ensureWidgetKey(me).catch(() => {});
      await pushAtLaunch({ paired });
    })();
    if (paired) checkForUpdate();
  }, [paired, me?.id, device]); // eslint-disable-line react-hooks/exhaustive-deps

  // The red badge and the widgets follow what's unread: on opening, on every return, and whenever
  // chat, notes or the jar change on screen.
  useEffect(() => {
    if (!paired) return;
    let timer;
    const sync = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        // Counted on this phone (the core's unread chat, notes, letters and jar notes): the
        // server can't count what it can't read, and no push carries a number.
        updateBadge();
        refreshWidgets();
        // request 491: the Love note widgets' sealed picture follows the newest drawing.
        defaultCore()
          .loveNote()
          .catch(() => {});
      }, 1200);
    };
    sync();
    const unsubscribe = queryClient.getQueryCache().subscribe((event) => {
      const key = event.query.queryKey;
      if (event.type === "updated" && event.action?.type === "success" && watched(key)) sync();
    });
    let listener;
    import("@capacitor/app")
      // Leaving the app refreshes the widgets at once (a note just opened shows open on the Home Screen).
      .then(({ App }) => App.addListener("appStateChange", ({ isActive }) => (isActive ? sync() : refreshWidgets({ force: true }))))
      .then((handle) => (listener = handle))
      .catch(() => {});
    return () => {
      clearTimeout(timer);
      unsubscribe();
      listener?.remove();
    };
  }, [paired, queryClient]);

  // Follow the notification, widget, shortcut or link once someone is signed in. On a cold start the
  // app begins on the front page, which sends a signed-in person to /world; wait for that, or it
  // would win over the link's page.
  const onFrontPage = location.pathname === "/";
  const here = location.pathname;
  useEffect(() => {
    if (!open || !pending || onFrontPage) return;
    const next = pending;
    setPending(null);
    // A link to the screen already open takes its place rather than stacking a second copy, so its
    // back button still goes (and says it goes) where it did (#299 A3).
    const go = (to) => navigate(to, { replace: String(to).split(/[?#]/)[0] === here });
    // Old website paths land on the right tab (lib/appLinks.js).
    if (next.to) {
      go(next.to === "/world/pair" ? next.to : appPath(next.to));
      return;
    }
    if (next.action === "chat") go("/world/chat");
    else if (next.action === "pull-note") go(appPath("/world/mail?jar=pull"));
    else if (next.action === "heart") {
      // A signal item through the core, sealed on the phone like the widgets' and Siri's (phase 4b):
      // the server never learns which one it was.
      defaultCore()
        .send("signal", { signal: "thinking" })
        .then(() => {
          haptic("success");
          queryClient.invalidateQueries({ queryKey: itemsKey });
        })
        .catch(() => haptic("warning"));
      go("/world/chat");
    }
  }, [open, pending, onFrontPage, here, navigate, queryClient]);

  const hours = account.data?.quietHours;
  const person = useMemo(() => (hours ? { tz: account.data?.tz ?? null, quietStart: hours.start, quietEnd: hours.end } : null), [hours, account.data?.tz]);
  return (
    <>
      <AppLock enabled={account.data ? Boolean(account.data.appLock) : undefined} onChange={setLocked} />
      {/* Request 503: drawings on this person's screen. */}
      {paired && account.data ? <ScreenArrivals locked={locked} person={person} /> : null}
      {paired && newerBuild && later !== newerBuild ? <NewBuildNote onLater={() => setLater(newerBuild)} /> : null}
    </>
  );
}

// A newer store build of the app is out (src/lib/appUpdates.js, `appBuild`/`minBuild`): changes to
// the app's native parts arrive only that way. "later" hides the note until the app next starts.
function NewBuildNote({ onLater }) {
  return (
    <div className="native-newbuild" role="status">
      <p className="native-newbuild__line">a new version of ilov3u is ready in the App Store ♡</p>
      <div className="native-newbuild__actions">
        <button type="button" className="native-newbuild__later" onClick={onLater}>
          later
        </button>
      </div>
    </div>
  );
}
