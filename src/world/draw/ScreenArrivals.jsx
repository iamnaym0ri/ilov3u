// A drawing on this person's screen, as it arrives or as the app opens (request 503): over whatever page
// they're on (rules: arrivals.js). Rendered by NativeApp for someone in a space. It just comes: nothing is asked or shown
// first (request 568). And from here this phone tells the partner's which of its doors are open (lib/drawnScreens.js useTellDoors).
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { useAccount, useNames } from "../../lib/account.js";
import { defaultCore } from "../../lib/core.js";
import { localStore } from "../../lib/deviceUser.js";
import { findWallpaper, useDoors, useDrawnPrefs, useScreens, useTellDoors, wipe } from "../../lib/drawnScreens.js";
import { askPushOnce } from "../../lib/pushQuestion.js";
import { inQuietHours } from "../../../shared/quietHours.js";
import { lockPrefs } from "../chat/lock/lockState.js";
import { comesNow, nextArrival, withSeen } from "./arrivals.js";
import ScreenDrawing from "./ScreenDrawing.jsx";
import WholeScreen from "./WholeScreen.jsx";
import { wholeOffered, wholeOn } from "./wholeScreen.js";
import "./doors.css";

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

// Once, after a drawing was looked at (here, or opened from its notification): one quiet line about the whole screen (request 579).
const OFFERED = "wall:offered";
const LOOKED = "ilov3u:drawing-looked-at";
export const lookedAt = () => window.dispatchEvent(new Event(LOOKED));
function WholeOffer({ locked }) {
  const doors = useDoors().data;
  const navigate = useNavigate();
  const [shown, setShown] = useState(false);
  const may = wholeOffered(doors, { locked }) && !wholeOn(doors);
  useEffect(() => {
    const offer = () => {
      if (!may || localStore.getItem(OFFERED)) return;
      try {
        localStore.setItem(OFFERED, "1");
      } catch {
        return; // (it couldn't be only once)
      }
      setShown(true);
    };
    window.addEventListener(LOOKED, offer);
    return () => window.removeEventListener(LOOKED, offer);
  }, [may]);
  useEffect(() => {
    if (!shown) return undefined;
    const timer = setTimeout(() => setShown(false), 9000);
    return () => clearTimeout(timer);
  }, [shown]);
  if (!shown) return null;
  return (
    <button type="button" className="whole-offer" onClick={() => (setShown(false), navigate("/world/me/drawings?whole=1"))}>
      drawings can fill your whole screen <u>show me</u>
    </button>
  );
}

/**
 * request 590: their lock screen shows another picture than the one they said yes to, so the shortcut left it alone. The new
 * photo is looked for quietly (iOS isn't asked for anything here), and "is that it?" comes once; not found, nothing is said.
 */
function NewWallpaper({ name, still }) {
  const asks = useDoors().data?.asks === true;
  const [found, setFound] = useState(null);
  const over = () => defaultCore().wallAsked().catch(() => {});
  useEffect(() => {
    if (!asks) return undefined;
    let gone = false;
    findWallpaper().then((x) => {
      if (gone || x.state === "stopped") return;
      if (x.state === "found") setFound(x);
      else over();
    });
    return () => {
      gone = true;
    };
  }, [asks]);
  if (!found || still) return null;
  return <WholeScreen name={name} changed={found} onClose={() => (over(), setFound(null))} />;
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

  const name = partner === "your partner" ? "your person" : partner;
  if (!showing || locked || onCanvas)
    return locked ? null : (
      <>
        <WholeOffer locked={Boolean(account?.lockedNotifications)} />
        <NewWallpaper name={name} still={/^\/world\/(draw|chat|play)(\/|$)/.test(pathname)} />
      </>
    );
  const { id, drawing } = showing;
  const away = () => {
    markSeen(id);
    setShowing(null);
    // The first one has come: the next should be heard with the app closed. iOS's own question, if it never came.
    askPushOnce();
    setTimeout(lookedAt, 600);
  };
  return (
    <ScreenDrawing
      key={id}
      id={id}
      drawing={drawing}
      name={name}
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
