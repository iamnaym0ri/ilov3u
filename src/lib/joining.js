// request 445 A2: "i have an invite", at the top left of every screen from the first intro page until the
// person is in a space. Tapped, this phone is "joining": the sign-in, then only the age, then the
// invite (pasted, scanned, or the link already opened), then the space. The recovery code and the
// rest come after, as the space's "finish setting up" card (world/me/FinishSetup.jsx).
//
// Only the choice is kept (one flag, no link and nothing personal), so an app closed halfway comes
// back on the same path. It goes once they're in a space, or when they go back from the invite.
import { useSyncExternalStore } from "react";
import { heldInviteLink, onInviteLink } from "./pairLink.js";

const KEY = "ilov3u:joining";
const listeners = new Set();
const storage = () => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};
let joining = storage()?.getItem(KEY) === "1";

/** Whether this phone is on the invite's path: chosen, or an invite link already opened. */
export const isJoining = () => joining || Boolean(heldInviteLink());

export function setJoining(on) {
  joining = Boolean(on);
  try {
    if (joining) storage()?.setItem(KEY, "1");
    else storage()?.removeItem(KEY);
  } catch {
    // Storage refused: kept in memory for this run.
  }
  listeners.forEach((listener) => listener());
}

const subscribe = (listener) => {
  listeners.add(listener);
  const stop = onInviteLink(listener);
  return () => {
    listeners.delete(listener);
    stop();
  };
};

/** The choice, for a screen (it changes the moment the button is tapped). */
export const useJoining = () => useSyncExternalStore(subscribe, isJoining, isJoining);
