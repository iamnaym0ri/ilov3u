// A query over this phone's own store (request 470): it's read once and then only when something it
// shows changed (`kinds`: the item kinds it reads; lib/appLive.js reread), never on a timer, a tab
// or a focus of its own, and it never asks the server. A read that brings the same gives the same
// objects back, and a screen hears only of what it draws, so nothing is drawn again for nothing.
//
// `next(data, readAt)`: what it shows also depends on the clock (a letter that opens tonight, today's check-in): when it stops
// being true (lib/moments.js: one timer for all of them).
// `calm`: a total over everything (the stats): read once the moment is over, not with every message.
// `asleep`: a page of its own, seldom open: while nobody looks at it, nothing is read for it (it opens with what it had).
// `holds(id)`: single things it shows besides those kinds (a kept message on the shelf): news of one of them count too.
import { useRef } from "react";
import { replaceEqualDeep } from "@tanstack/react-query";

const DRAWN = ["data", "error", "isPending", "isError", "isSuccess", "isLoading"];

export const fromStore = (kinds = null, { next = null, calm = false, asleep = false, holds = null } = {}) => ({
  staleTime: Infinity,
  notifyOnChangeProps: DRAWN,
  // Opened words: never in the app's general cache on the device (lib/persist.js).
  meta: { persist: false, ...(kinds ? { kinds: [...kinds] } : {}), ...(calm ? { calm } : {}), ...(asleep ? { asleep } : {}), ...(holds ? { holds } : {}), ...(next ? { next } : {}) },
});

/** A worked-out value that stays the same object for as long as it says the same. */
export function useSame(value) {
  const kept = useRef(value);
  kept.current = replaceEqualDeep(kept.current, value);
  return kept.current;
}
