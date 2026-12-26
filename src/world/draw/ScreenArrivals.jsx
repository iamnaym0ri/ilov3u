// A drawing on this person's screen, as it arrives or as the app opens (request 503): over whatever page
// they're on (rules: arrivals.js). Rendered by NativeApp for someone in a space.
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { useNames } from "../../lib/account.js";
import { defaultCore } from "../../lib/core.js";
import { localStore } from "../../lib/deviceUser.js";
import { useDrawnPrefs, useSetDrawnPrefs } from "../../lib/drawnScreens.js";
import { inQuietHours } from "../../../shared/quietHours.js";
import { lockPrefs } from "../chat/lock/lockState.js";
import { arrivalStep, nextArrival, withSeen } from "./arrivals.js";
import ScreenDrawing, { AskScreens } from "./ScreenDrawing.jsx";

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
  const setPrefs = useSetDrawnPrefs();
  const [arrival, setArrival] = useState(null);
  const [showing, setShowing] = useState(null); // { step: "ask" | "show", arrival }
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
    const step = arrivalStep({ arrival: next, on, askedBefore: seen().length > 0, path: pathname, locked, chatLocked: lockPrefs().on, quiet: inQuietHours(person), visible: document.visibilityState === "visible" });
    if (step) setShowing({ step, arrival: next });
  }, [available, on, arrival, pathname, locked, person, showing, tick]);

  // Off to the canvas (a widget, a link, the notification) with one still up: it steps aside. Not wiped
  // or answered, it comes again on the next page; opened there, it's seen.
  const onCanvas = /^\/world\/draw(\/|$)/.test(pathname);
  useEffect(() => {
    if (onCanvas) setShowing(null);
  }, [onCanvas]);

  if (!showing || locked || onCanvas) return null;
  const name = partner === "your partner" ? "your person" : partner;
  if (showing.step === "ask")
    return (
      <AskScreens
        name={name}
        lock={Boolean(prefs.data?.lock)}
        onAnswer={async (yes) => {
          // "no": it stays in the chat, and doesn't come back.
          if (!yes && showing.arrival) markSeen(showing.arrival.id);
          await setPrefs.mutateAsync({ on: yes }).catch(() => {});
          setShowing(yes && showing.arrival ? { step: "show", arrival: showing.arrival } : null);
        }}
      />
    );
  const { id, drawing } = showing.arrival;
  const away = () => {
    markSeen(id);
    setShowing(null);
  };
  return (
    <ScreenDrawing
      key={id}
      id={id}
      drawing={drawing}
      name={name}
      onGone={away}
      onDrawBack={() => {
        away();
        defaultCore().drawnWiped().catch(() => {});
        navigate(`/world/draw?back=${id}`);
      }}
    />
  );
}
