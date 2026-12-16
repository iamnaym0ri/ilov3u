import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { setNativePrivacy } from "../../../lib/appChat.js";
import { useChatLook } from "../theme/useChatLook.js";
import "../theme/index.js";
import "./lock.css";
import { LockScreen } from "./LockScreen.jsx";
import { lockPrefs, markBack, markLeft, markUnlocked, relock, rememberLockLocally, stillOpen } from "./lockState.js";

/**
 * Everything the chat room adds around the chat: its look, the Face ID lock and the app-switcher
 * cover. ChatPage spreads `look` onto the .chat root (with `data-locked` while `screen` is set) and
 * renders `screen` inside it. Sealing is the core's (phase 5a): no passphrase, no keyring here.
 */
export function useChatRoom(prefs) {
  const look = useChatLook(prefs);
  // The partner's look item (their bubbles, typing and font) arrives with a sync like any item.
  const lock = lockPrefs(prefs);
  const lockOn = lock.on;
  const [open, setOpen] = useState(() => !lockOn || stillOpen(lock.after));

  // The lock was turned on (on this phone, in the look sheet): lock now unless it counts as opened
  // (turning it on in the design sheet does, lockState.turnedOnHere). Coming back to the chat's tab asks
  // the same, before a word of it is drawn: the tab is kept as it was (world/KeptTabs.jsx).
  useLayoutEffect(() => {
    if (prefs?.lock) rememberLockLocally(prefs.lock);
    if (lockOn && open && !stillOpen(lock.after)) setOpen(false);
  }, [lockOn, open, lock.after, prefs?.lock]);

  // Leaving the chat, or the app, starts the clock; coming back checks it.
  useEffect(() => {
    if (!lockOn) return undefined;
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        markLeft();
        if (lock.after === 0) setOpen(false);
      } else if (!markBack(lock.after)) setOpen(false);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      markLeft();
    };
  }, [lockOn, lock.after]);

  // The app switcher's snapshot shows a soft cover instead of messages, and notification previews
  // stay hidden, while the lock is on.
  useEffect(() => {
    setNativePrivacy({ cover: lockOn, hidePreviews: lockOn && !lock.previews });
    return () => {
      if (lockOn) setNativePrivacy({ cover: false, hidePreviews: !lock.previews });
    };
  }, [lockOn, lock.previews]);

  const unlock = () => {
    markUnlocked();
    setOpen(true);
  };

  const screen = lockOn && !open ? <LockScreen onOpen={unlock} /> : null;
  // Each person's bubbles are drawn their way on both phones, and "typing…" in the style
  // the person typing chose.
  const mine = prefs?.bubble ?? "lilac";
  const theirs = prefs?.theirs?.bubble ?? "lilac";
  const designs = useMemo(() => ({ mine, theirs }), [mine, theirs]);
  const theirTyping = prefs?.theirs?.typing ?? "hearts";
  return { look, screen, designs, theirTyping, lock: relock };
}
