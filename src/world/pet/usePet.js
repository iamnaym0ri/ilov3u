// The couple's pet on this phone: read from its own store, and cared for (what it all means: src/lib/pet.js).
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Capacitor, registerPlugin } from "@capacitor/core";
import { coreAvailable, defaultCore } from "../../lib/core.js";
import { localStore, onDeviceUser } from "../../lib/deviceUser.js";
import { fromStore } from "../../lib/fromStore.js";
import { tellTrouble } from "../../lib/optimistic.js";
import { ownItem } from "../me/widgetValues.js";
import { PET, PET_CARE, PET_KINDS, careBody, caresOf, cleanName, collarKeyOf, howIsIt, nameOf, remindersFor, thePet } from "../../lib/pet.js";

/**
 * The one place that says whether this app can have a pet at all: its core knows the two kinds (an older one would send the
 * partner a push for each, so there the pet doesn't show anywhere). The coordinator connects it.
 */
export async function petReady() {
  if (!coreAvailable()) return false;
  try {
    return (await defaultCore().knows?.("pet")) === true;
  } catch {
    return false;
  }
}

const key = ["core", "pet"];
const NOBODY = { ready: false, pet: null, cares: { mine: null, theirs: null }, items: [], sure: true };

async function petNow() {
  if (!(await petReady())) return NOBODY;
  const items = await defaultCore().items({ kinds: [...PET_KINDS] });
  return { ready: true, items };
}

/** The clock, looked at once a minute while the app is in front (nothing here needs to be quicker). */
export function useMinute() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const look = () => !document.hidden && setNow(Date.now());
    const timer = setInterval(look, 60_000);
    document.addEventListener("visibilitychange", look);
    return () => (clearInterval(timer), document.removeEventListener("visibilitychange", look));
  }, []);
  return now;
}

/** { ready, pet, cares, how, name, collar, now }: `ready` false: this app can't have one; `pet` null: nobody lives here yet. */
export function usePet() {
  const query = useQuery({ queryKey: key, enabled: coreAvailable(), ...fromStore([...PET_KINDS]), queryFn: petNow });
  const now = useMinute();
  const data = query.data;
  return useMemo(() => {
    if (!data?.ready) return { ...NOBODY, now };
    const pet = thePet(data.items);
    if (!pet) return { ...NOBODY, ready: true, now };
    const cares = caresOf(data.items, pet, now);
    // (Something of it can't be opened on this phone yet: then it never seems worse than curled up.)
    const sure = !data.items.some((item) => item.kind === PET_CARE && item.state !== "open");
    return { ready: true, pet, cares, how: howIsIt(pet, cares, now, { sure }), name: nameOf(pet, cares), collar: collarKeyOf(pet, cares), now, sure };
  }, [data, now]);
}

/** `adopt({ species, breed, name, collar })`: once, for both. */
export function useAdopt() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ species, breed, name, collar }) => {
      const items = await defaultCore().items({ kinds: [...PET_KINDS] });
      if (thePet(items)) return null; // the other one was quicker
      return defaultCore().send(PET, { species, breed, name: cleanName(name), collar, setAt: Math.floor(Date.now() / 1000) });
    },
    onError: () => tellTrouble({ words: "that didn’t work. try again in a moment" }),
    onSettled: () => client.invalidateQueries({ queryKey: key }),
  });
}

let turn = Promise.resolve();
/** `care("fed")`, `care("name", "bean")`: on this phone at once; true if there was something to save. */
export function useCare() {
  const client = useQueryClient();
  return useCallback(
    (did, value) => {
      const data = client.getQueryData(key);
      const pet = data?.ready ? thePet(data.items) : null;
      if (!pet) return false;
      const now = Date.now();
      const body = careBody(pet, caresOf(data.items, pet, now), did, now, value);
      if (!body) return false;
      const own = ownItem(data.items, PET_CARE);
      const at = Math.floor(now / 1000);
      const shown = own ? data.items.map((item) => (item === own ? { ...own, body, updatedAt: at } : item)) : [...data.items, { id: "soon", kind: PET_CARE, body, mine: true, state: "open", createdAt: at, updatedAt: at }];
      client.setQueryData(key, { ...data, items: shown });
      // One after the other, each from what's really there by then.
      turn = turn.then(async () => {
        try {
          const items = await defaultCore().items({ kinds: [PET_CARE] });
          const mine = ownItem(items, PET_CARE);
          const next = { ...(mine?.body ?? {}), ...body };
          if (!body.left) delete next.left;
          await (mine ? defaultCore().edit(mine.id, next) : defaultCore().send(PET_CARE, next));
        } catch {
          tellTrouble({ words: "that didn’t save" });
        }
        await client.invalidateQueries({ queryKey: key });
      });
      return true;
    },
    [client],
  );
}

// ---------- this phone's own ----------
const HOME = "ilov3u:pet";
const heard = new Set();
let kept = null;
const read = () => {
  if (kept) return kept;
  try {
    kept = JSON.parse(localStore.getItem(HOME) ?? "{}") ?? {};
  } catch {
    kept = {};
  }
  return kept;
};
onDeviceUser(() => {
  kept = null;
  heard.forEach((fn) => fn());
});
/** What only this phone knows: { basket: it stays in its basket here, x, stays, seen: what was already shown }. */
export const petHere = () => read();
export function setPetHere(next) {
  kept = { ...read(), ...next };
  try {
    localStore.setItem(HOME, JSON.stringify(kept));
  } catch {
    /* a private window: for this visit only */
  }
  heard.forEach((fn) => fn());
}
/** Which leaving it is (each is told once on each phone). */
export const leavingKey = (how) => (how?.gone ? Math.floor(how.where.at / 3600) : 0);
const listen = (fn) => (heard.add(fn), () => heard.delete(fn));
export const usePetHere = () => useSyncExternalStore(listen, read, read);

// ---------- its reminders ----------
let plugin = null;
const list = (value) => JSON.stringify(value);
let planned = "";
/** As the iPhone's plugin takes them (PetReminders.swift): the pet counts in seconds, the plugin in milliseconds. */
export const forThePhone = (reminders) => reminders.map((one) => ({ ...one, at: one.at * 1000 }));
/** The phone's own reminders, planned again whenever something changed; nothing where the app can't. */
export function useReminders({ pet, cares, sure }) {
  const plan = pet && sure !== false ? list(remindersFor(pet, cares)) : "";
  useEffect(() => {
    if (!plan || plan === planned || !Capacitor.isNativePlatform() || !Capacitor.isPluginAvailable("AppTools")) return;
    planned = plan;
    Promise.resolve((plugin ??= registerPlugin("AppTools")).petReminders?.({ list: forThePhone(JSON.parse(plan)) })).catch(() => {});
  }, [plan]);
}

// ---------- asked from elsewhere (its card, the menu) ----------
const asked = new Set();
/** `askPet("fed")`: whoever shows it on the screen does it. */
export const askPet = (what, more) => asked.forEach((fn) => fn(what, more));
export const onAsk = (fn) => (asked.add(fn), () => asked.delete(fn));

// ---------- its sheets, from anywhere ----------
const doors = new Set();
/** `openPet("care")`, `openPet("adopt")`, `openPet("film")` (PetSheets.jsx, mounted once by CompanionHost.jsx). */
export const openPet = (what) => doors.forEach((fn) => fn(what));
export const onOpenPet = (fn) => (doors.add(fn), () => doors.delete(fn));
