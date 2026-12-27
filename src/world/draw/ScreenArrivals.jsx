// A drawing on this person's screen, as it arrives or as the app opens (request 503): over whatever page
// they're on (rules: arrivals.js). Rendered by NativeApp for someone in a space. The first one ever brings the
// setup with it (round 4, setup/Setup.jsx): permissions first, then the drawing. And from here this phone tells
// the partner's which of its doors are open (lib/drawnScreens.js useTellDoors).
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { useAccount, useNames } from "../../lib/account.js";
import { defaultCore } from "../../lib/core.js";
import { localStore } from "../../lib/deviceUser.js";
import { readDrawnPrefs, useDrawnPrefs, useScreens, useSetDrawnPrefs, useTellDoors, wipe } from "../../lib/drawnScreens.js";
import { inQuietHours } from "../../../shared/quietHours.js";
import { lockPrefs } from "../chat/lock/lockState.js";
import { arrivalStep, nextArrival, withSeen } from "./arrivals.js";
import ScreenDrawing from "./ScreenDrawing.jsx";
import { useSetup } from "./setup/useSetup.jsx";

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
  const screens = useScreens().data;
  const setup = useSetup();
  const account = useAccount().data;
  useTellDoors({ enabled: Boolean(account), locked: Boolean(account?.lockedNotifications) });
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

  /** The first one: the setup, with their drawing on the phone in it. After a yes it's shown; after a no it waits in the chat, and nothing asks again. */
  const ask = (first) => {
    setShowing({ step: "ask", arrival: first });
    setup.show({
      strokes: first?.drawing.strokes ?? null,
      arrived: Boolean(first),
      then: async () => {
        const { on } = await readDrawnPrefs();
        if (on === null) await setPrefs.mutateAsync({ on: false }).catch(() => {});
        if (!on && first) markSeen(first.id);
        setShowing(on && first ? { step: "show", arrival: first } : null);
      },
    });
  };
  const available = prefs.data?.available;
  const on = prefs.data?.on ?? null;
  useEffect(() => {
    if (!available || showing) return;
    // Another setup is up already (the sketchbook's): this one waits for it.
    if (document.documentElement.classList.contains("setup-open")) return;
    const next = arrival && seen().includes(arrival.id) ? null : arrival;
    const step = arrivalStep({ arrival: next, on, askedBefore: seen().length > 0, path: pathname, locked, chatLocked: lockPrefs().on, quiet: inQuietHours(person), visible: document.visibilityState === "visible" });
    if (step === "ask") ask(next);
    else if (step) setShowing({ step, arrival: next });
  }, [available, on, arrival, pathname, locked, person, showing, tick]); // eslint-disable-line react-hooks/exhaustive-deps

  // Off to the canvas (a widget, a link, the notification) with one still up: it steps aside. Not swiped up
  // or answered, it comes again on the next page; opened there, it's seen.
  const onCanvas = /^\/world\/draw(\/|$)/.test(pathname);
  useEffect(() => {
    if (onCanvas) setShowing(null);
  }, [onCanvas]);

  if (!showing || locked || onCanvas) return null;
  if (showing.step === "ask") return setup.inFront;
  const { id, drawing } = showing.arrival;
  const away = () => {
    markSeen(id);
    setShowing(null);
  };
  return (
    <>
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
        onSetup={() => setup.show({})}
      />
      {setup.inFront}
    </>
  );
}
