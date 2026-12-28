// A drawing on this person's screen, as it arrives or as the app opens (request 503): over whatever page
// they're on (rules: arrivals.js). Rendered by NativeApp for someone in a space. It just comes: nothing is asked or shown
// first (request 568). And from here this phone tells the partner's which of its doors are open (lib/drawnScreens.js useTellDoors).
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { useAccount, useNames } from "../../lib/account.js";
import { defaultCore } from "../../lib/core.js";
import { localStore } from "../../lib/deviceUser.js";
import { useDrawnPrefs, useScreens, useTellDoors, wipe } from "../../lib/drawnScreens.js";
import { askPushOnce } from "../../lib/pushQuestion.js";
import { inQuietHours } from "../../../shared/quietHours.js";
import { lockPrefs } from "../chat/lock/lockState.js";
import { comesNow, nextArrival, withSeen } from "./arrivals.js";
import ScreenDrawing from "./ScreenDrawing.jsx";

const SEEN = "drawn:seen";
const seen = () => {
  try {
    const list = JSON.parse(localStore.getItem(SEEN) ?? "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};
/** Shown on this phone, here or from its notification: it doesn't come by itself again. */
export function markSeen(id) {
  try {
    localStore.setItem(SEEN, JSON.stringify(withSeen(seen(), id)));
  } catch {
    // Private storage off: it may come once more.
  }
}

export default function ScreenArrivals({ locked, person }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { partner } = useNames();
  const prefs = useDrawnPrefs();
  const screens = useScreens().data;
  const account = useAccount().data;
  useTellDoors({ enabled: Boolean(account), locked: Boolean(account?.lockedNotifications) });
  const [arrival, setArrival] = useState(null);
  const [showing, setShowing] = useState(null);
  const [tick, setTick] = useState(0);
  const reading = useRef(0);

  const look = useCallback(async () => {
    const turn = ++reading.current;
    const items = await defaultCore().items({ kinds: ["chat"], limit: 60 }).catch(() => []);
    if (turn === reading.current) setArrival(nextArrival(items, seen()));
    setTick((n) => n + 1);
  }, []);
  useEffect(() => {
    look();
    const stop = defaultCore().onChanged(({ all, kinds }) => (all || !kinds.length || kinds.some((kind) => kind === "" || kind === "chat")) && look());
    const back = () => document.visibilityState === "visible" && look();
    document.addEventListener("visibilitychange", back);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", back);
    };
  }, [look]);

  const available = prefs.data?.available;
  const on = prefs.data?.on ?? null;
  useEffect(() => {
    if (!available || showing) return;
    const next = arrival && seen().includes(arrival.id) ? null : arrival;
    if (comesNow({ arrival: next, on, path: pathname, locked, chatLocked: lockPrefs().on, quiet: inQuietHours(person), visible: document.visibilityState === "visible" })) setShowing(next);
  }, [available, on, arrival, pathname, locked, person, showing, tick]); // eslint-disable-line react-hooks/exhaustive-deps

  // Off to the canvas (a widget, a link, the notification) with one still up: it steps aside. Not swiped up
  // or answered, it comes again on the next page; opened there, it's seen.
  const onCanvas = /^\/world\/draw(\/|$)/.test(pathname);
  useEffect(() => {
    if (onCanvas) setShowing(null);
  }, [onCanvas]);

  if (!showing || locked || onCanvas) return null;
  const { id, drawing } = showing;
  const away = () => {
    markSeen(id);
    setShowing(null);
    // The first one has come: the next should be heard with the app closed. iOS's own question, if it never came.
    askPushOnce();
  };
  return (
    <ScreenDrawing
      key={id}
      id={id}
      drawing={drawing}
      name={partner === "your partner" ? "your person" : partner}
      screen={screens?.mine[drawing.on] ?? null}
      onGone={away}
      onDrawBack={() => {
        away();
        wipe(id);
        navigate(`/world/draw?back=${id}`);
      }}
    />
  );
}
