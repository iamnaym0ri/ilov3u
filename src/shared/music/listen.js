// Which service this person listens in (round 4): asked once, the first time they press play on a song, and changed
// from any song's card or in settings (HowSheet.jsx). Kept on this phone. The partner's phone is told in the sealed
// card (`listens`), so the songs chosen for this person come with the link they need.
import { useEffect, useState, useSyncExternalStore } from "react";
import { usePartnerCard, readCard, saveCard, shareCardInSpace } from "../../lib/account.js";
import { localStore, onDeviceUser } from "../../lib/deviceUser.js";
import { musicStatus } from "../../lib/music.js";
import { serviceOr } from "./ways.js";

const KEY = "listens";
const ASKED = "listens-asked";
const listeners = new Set();
const told = () => listeners.forEach((listener) => listener());
const watch = (listener) => {
  listeners.add(listener);
  const stop = onDeviceUser(listener);
  return () => (listeners.delete(listener), stop());
};
const read = (key) => {
  try {
    return localStore.getItem(key);
  } catch {
    return null;
  }
};
const write = (key, value) => {
  try {
    localStore.setItem(key, value);
  } catch {
    // Refused: this run only.
  }
};

let chosen = null; // (when the phone keeps nothing)
/** "apple", "spotify", "youtube", or null: not said yet. */
export const listensNow = () => serviceOr(read(KEY), chosen);
export const useListens = () => useSyncExternalStore(watch, listensNow, () => null);
/** Whether the question has been up before. It never comes up by itself twice. */
export const wasAsked = () => read(ASKED) === "1" || Boolean(listensNow());
export const noteAsked = () => write(ASKED, "1");

export function setListens(service) {
  chosen = serviceOr(service);
  if (!chosen) return;
  write(KEY, chosen);
  noteAsked();
  told();
  // Their partner's phone hears of it with the card, sealed; offline it goes the next time the card does.
  try {
    const card = readCard();
    if (!card || card.listens === chosen) return;
    saveCard({ ...card, skipName: !card.name, listens: chosen });
    shareCardInSpace().catch(() => {});
  } catch {
    // No card yet: it goes with the first one.
  }
}

/** What the partner listens in, or null while they haven't said (or their phone is older). */
export const usePartnerListens = () => serviceOr(usePartnerCard().data?.listens);

// ---------- the membership ----------
let member = null; // null: not known yet
const members = new Set();
export function noteMember(status) {
  const next = Boolean(status?.subscriber);
  if (next === member) return;
  member = next;
  members.forEach((listener) => listener());
}
export const memberNow = () => member;
const watchMember = (listener) => (members.add(listener), () => members.delete(listener));
/** Whether this phone has an Apple Music membership (null: not known yet); looked up while `wanted`. Never asks. */
export function useMember(wanted) {
  const is = useSyncExternalStore(watchMember, memberNow, () => null);
  const [asked] = useState({ at: 0 });
  useEffect(() => {
    if (!wanted) return undefined;
    const look = () => {
      if (document.hidden || Date.now() - asked.at < 20_000) return;
      asked.at = Date.now();
      // (Not allowed yet is not the same as not a member: that's known once they were asked.)
      musicStatus().then((status) => (status.authorized || !status.available ? noteMember(status) : null));
    };
    look();
    document.addEventListener("visibilitychange", look);
    return () => document.removeEventListener("visibilitychange", look);
  }, [wanted, asked]);
  return is;
}
