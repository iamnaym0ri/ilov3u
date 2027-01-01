// Your days, stats and distance (phase 5c), on the core: each person's check-ins and status are
// sealed `mood` and `status` items (shared/checkin.js), "together since" and the next meeting are
// 4b's `together` and `meeting` items, distance is each person's `distance` item plus the
// short-lived location items (ilov3u-core location.rs), and the stats are counted on this phone
// (ilov3u-core stats.rs). Nothing here asks the server about any of them. The day bundle and the
// drawer stay app-written server content (/me/today, /me/drawer; decision M9).
import { useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { coreAvailable, defaultCore } from "./core.js";
import { refreshWidgets } from "./native.js";
import { location } from "./location.js";
import { mayI } from "../shared/ask/index.js";
import { CHECKIN_KINDS, MOOD, STATUS, checkinBodies, checkinFrom, latestStatus, moodOfDay, patchStatus, resolvePrefs, onceEach, tidyMoods, todayBody } from "../../shared/checkin.js";
import { DISTANCE, distanceBody, offForRegion } from "../../shared/distance.js";
import { applyDistanceRegion, onRegionChange, regionState } from "./region.js";
import { localDay } from "../../shared/time.js";
import { phoneZone } from "../../shared/timeZone.js";
import { MEETING, TOGETHER, WIDGET_KINDS, ownItem, spaceValue } from "../world/me/widgetValues.js";
import { feelingNotes, todayState } from "./feelingNotes.js";
import { readCard, useCoreIsTheirs } from "./account.js";
import { fromStore } from "./fromStore.js";
import { recentCheckins } from "./recentMoods.js";
import { midnight, soonest } from "./moments.js";
import { tellTrouble } from "./optimistic.js";

/** This phone's own day and zone: a check-in belongs to its author's day. */
export const phoneDay = (now = new Date()) => localDay(now, phoneZone());

export const checkinKey = ["core", "checkin"];
export const prefsKey = ["core", "status"];
export const spaceValuesKey = ["core", "space-values"];
export const distanceKey = ["core", "distance"];
export const statsKey = ["core", "stats"];

const read = (kinds) => defaultCore().items({ kinds: [...kinds] });

/** Edits this person's own item when there is one (`existing`), else sends a first one. */
async function saveOwn(kind, body, existing) {
  const core = defaultCore();
  if (existing) await core.edit(existing.id, body);
  else await core.send(kind, body);
}

// ---------- the check-in ----------

/**
 * Deletes this person's superseded same-day moods (shared/checkin.js `tidyMoods`) through the core,
 * each once even when reads overlap.
 */
const removeMood = onceEach((id) => defaultCore().delete(id));
const tidy = (items) => tidyMoods(items, removeMood);

/** `whose` ("mine" | "theirs") check-in as the corner shows it (the old GET /me/mood answer). */
export function useCheckin(whose = "mine", { enabled = true } = {}) {
  // #354: read outside the gate too (shared/DailyStyle.jsx): not on someone else's kept store.
  const theirs = useCoreIsTheirs();
  return useQuery({
    queryKey: [...checkinKey, whose],
    enabled: enabled && coreAvailable() && theirs,
    // A new day is a new check-in.
    ...fromStore(CHECKIN_KINDS, { next: midnight }),
    queryFn: async () => {
      const items = await recentCheckins(defaultCore());
      return checkinFrom(whose === "mine" ? await tidy(items) : items, phoneDay(), whose);
    },
  });
}

/** Saves today's check-in: today's own `mood` item (edited when there is one) and, with a form of address, the status. */
export function useSetMood() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (choice) => {
      const items = await tidy(await recentCheckins(defaultCore()));
      const day = phoneDay();
      const today = moodOfDay(items, day, "mine");
      const status = latestStatus(items, "mine");
      const bodies = checkinBodies(choice, { day, zone: phoneZone(), status: status?.body ?? null, previous: today?.body ?? null });
      await saveOwn(MOOD, bodies.mood, today);
      if (bodies.status) await saveOwn(STATUS, bodies.status, status);
      return checkinFrom(await recentCheckins(defaultCore()), day, "mine");
    },
    onSuccess: (data) => {
      queryClient.setQueryData([...checkinKey, "mine"], data);
      queryClient.invalidateQueries({ queryKey: prefsKey });
    },
  });
}

/**
 * The Us tab's today (us-profile v2): `{ feeling }` (one of shared/feelings.js's 16, or null to clear)
 * and/or `{ battery }` (0-8), saved as they're chosen into today's own `mood` item. It shows on
 * this phone at once and is rolled back if the save fails.
 */
export function useSetToday() {
  const queryClient = useQueryClient();
  const key = [...checkinKey, "mine"];
  return useMutation({
    mutationFn: async (choice) => {
      const items = await tidy(await recentCheckins(defaultCore()));
      const day = phoneDay();
      const today = moodOfDay(items, day, "mine");
      const body = todayBody(choice, { day, zone: phoneZone(), previous: today?.body ?? null });
      await saveOwn(MOOD, body, today);
      // The partner hears of it once it settles (the Us v2 SPEC section 7, src/lib/feelingNotes.js).
      tellPartner().changed(todayState(today?.body), todayState(body));
      return checkinFrom(await recentCheckins(defaultCore()), day, "mine");
    },
    onMutate: async (choice) => {
      await queryClient.cancelQueries({ queryKey: key });
      const before = queryClient.getQueryData(key);
      const current = before?.current;
      const day = phoneDay();
      const base = current?.setDay === day ? current : { setDay: day, zone: phoneZone(), usFeeling: null, battery: null };
      queryClient.setQueryData(key, {
        ...(before ?? {}),
        current: {
          ...base,
          ...(choice.feeling !== undefined ? { usFeeling: choice.feeling } : {}),
          ...(choice.battery !== undefined ? { battery: choice.battery } : {}),
          setAt: new Date().toISOString(),
        },
      });
      return { before };
    },
    onError: (_error, _choice, context) => {
      queryClient.setQueryData(key, context?.before);
      tellTrouble({ words: "that didn’t save" });
    },
    onSuccess: (data, choice) => {
      queryClient.setQueryData(key, data);
      refreshWidgets().catch(() => {});
      // An open-when letter for this feeling says hello (world/mail/OpenWhenNudge.jsx), as from the corner.
      if (choice?.feeling && typeof window !== "undefined") window.dispatchEvent(new CustomEvent("ilov3u:feeling", { detail: { feeling: choice.feeling } }));
    },
  });
}

/** The feeling notes' settle window, through the core; it reads both switches when it sends. */
const tellPartner = () =>
  feelingNotes({
    core: defaultCore,
    readCard,
    partnerStatus: async () => latestStatus(await read([STATUS]), "theirs")?.body ?? null,
  });

// ---------- settings (the old person_state prefs) ----------

/** This person's settings from their own `status` item (the old GET /me/prefs answer). */
export function usePrefs({ enabled = true } = {}) {
  // #354: read outside the gate too (DailyStyle, PlayfulWorld): not on someone else's kept store.
  const theirs = useCoreIsTheirs();
  return useQuery({
    queryKey: prefsKey,
    enabled: enabled && coreAvailable() && theirs,
    ...fromStore([STATUS]),
    queryFn: async () => resolvePrefs(latestStatus(await read([STATUS]), "mine")?.body ?? {}),
  });
}

/** Saves a partial change to this person's status, showing it straight away (rolled back if it fails). */
export function useSetPrefs() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (patch) => {
      const status = latestStatus(await read([STATUS]), "mine");
      const body = patchStatus(status?.body ?? null, patch);
      await saveOwn(STATUS, body, status);
      return resolvePrefs(body);
    },
    onMutate: async (patch) => {
      await queryClient.cancelQueries({ queryKey: prefsKey });
      const previous = queryClient.getQueryData(prefsKey);
      if (previous)
        queryClient.setQueryData(prefsKey, {
          ...previous,
          ...patch,
          sharing: { ...previous.sharing, ...patch.sharing },
          hints: { ...previous.hints, ...patch.hints },
        });
      return { previous };
    },
    onError: (_error, _patch, context) => {
      if (context?.previous) queryClient.setQueryData(prefsKey, context.previous);
    },
    onSuccess: (data) => {
      queryClient.setQueryData(prefsKey, data);
      queryClient.invalidateQueries({ queryKey: checkinKey });
    },
  });
}

// ---------- "together since" and the next meeting ----------

/** `{ together, meeting, items }`: the space's two dates (the newest `setAt` of both people's). */
export function useSpaceValues({ enabled = true } = {}) {
  return useQuery({
    queryKey: spaceValuesKey,
    enabled: enabled && coreAvailable(),
    ...fromStore(WIDGET_KINDS),
    queryFn: async () => {
      const items = await read(WIDGET_KINDS);
      return { together: spaceValue(items, TOGETHER), meeting: spaceValue(items, MEETING), items };
    },
  });
}

/** Saves "together since" or the next meeting: a new version of this person's own item, or a first one. */
export function useSaveSpaceValue(kind) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body) => saveOwn(kind, body, ownItem(await read([kind]), kind)),
    // request 445 A5: shown at once (the next hug's ticket, "together since"); undone if it didn't save.
    onMutate: async (body) => {
      await queryClient.cancelQueries({ queryKey: spaceValuesKey });
      const before = queryClient.getQueryData(spaceValuesKey);
      if (before?.items) {
        const own = ownItem(before.items, kind);
        const items = own
          ? before.items.map((item) => (item === own ? { ...item, body } : item))
          : [...before.items, { id: `local-${kind}`, kind, body, mine: true, state: "open", version: 1, createdAt: Math.floor(Date.now() / 1000) }];
        queryClient.setQueryData(spaceValuesKey, { ...before, together: spaceValue(items, TOGETHER), meeting: spaceValue(items, MEETING), items });
      }
      return { before };
    },
    onError: (_error, body, context) => {
      queryClient.setQueryData(spaceValuesKey, context?.before);
      tellTrouble({ words: "that didn’t save" });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: spaceValuesKey });
      await queryClient.invalidateQueries({ queryKey: ["core", "widget"] });
      await refreshWidgets({ force: true }).catch(() => {});
    },
  });
}

// ---------- distance ----------

/**
 * `{ mine, theirs, km, mineAt, theirsAt }` (ilov3u-core location.rs): km once both have it on; plus
 * (phase 6c) `allowed`, whether distance is available in this phone's App Store region, and
 * `theirsRegionOff`, whether the partner's is off for theirs.
 */
export function useDistance({ enabled = true } = {}) {
  return useQuery({
    queryKey: distanceKey,
    enabled: enabled && coreAvailable(),
    // A location is a day's (the core drops an older one).
    ...fromStore([DISTANCE], { next: (state, at) => soonest([state.mineAt, state.theirsAt].map((time) => (time ? time * 1000 + 86_400_000 : 0)), at) }),
    queryFn: async () => {
      const core = defaultCore();
      const [state, region, items] = await Promise.all([core.distance(), regionState(), core.items({ kinds: [DISTANCE] }).catch(() => [])]);
      return { ...state, allowed: region.distanceAllowed, theirsRegionOff: offForRegion(items, "theirs") };
    },
  });
}

/** A place this old is found again when the app comes to the front (request 519). */
export const PLACE_OLD_MS = 30 * 60_000;
/** Whether `at` (the core's seconds) is missing or too old. */
export const placeIsOld = (at, now = Date.now()) => !at || now - at * 1000 > PLACE_OLD_MS;

/** Shares this phone's reduced-accuracy location when distance is on for both. */
export async function shareLocationNow({ ask = false } = {}) {
  if (!(await regionState()).distanceAllowed) return { shared: false, reason: "region" };
  const core = defaultCore();
  const state = await core.distance().catch(() => null);
  if (!state?.mine) return { shared: false, reason: "off" };
  // Only once both have turned it on (decision M6; the core refuses otherwise).
  if (!state.theirs) return { shared: false, reason: "waiting" };
  const fix = await location.current({ ask }).catch((error) => ({ error: error?.code ?? "unavailable" }));
  if (!fix?.lat && fix?.lat !== 0) return { shared: false, reason: fix?.error ?? "unavailable" };
  await core.shareLocation({ lat: fix.lat, lon: fix.lon });
  await core.refreshLocations().catch(() => {});
  return { shared: true };
}

/** The app is in front, with distance on for both: a place that's old (or was never shared) goes again, and theirs is asked for. */
export async function freshenPlaces() {
  const core = defaultCore();
  const state = await core.distance().catch(() => null);
  if (!state?.mine || !state.theirs) return { shared: false, reason: "off" };
  if (placeIsOld(state.mineAt)) return shareLocationNow();
  if (placeIsOld(state.theirsAt)) await core.refreshLocations().catch(() => {});
  return { shared: false, reason: "fresh" };
}

/** Turns distance on (asking for "when in use" approximate location) or off (deleting this person's locations everywhere). */
export function useDistanceSwitch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (on) => {
      const core = defaultCore();
      if (on && !(await regionState()).distanceAllowed) {
        const error = new Error("Distance isn’t available in your region.");
        error.code = "region";
        throw error;
      }
      if (on) {
        const allowed = await mayI("location");
        if (allowed !== "on") {
          const error = new Error(allowed === "off" ? "okay, your location stays off." : "Location isn’t available on this phone.");
          error.code = "location_denied";
          throw error;
        }
      }
      const mine = ownItem(await read([DISTANCE]), DISTANCE);
      await saveOwn(DISTANCE, distanceBody(on), mine);
      // The switch answers at once; finding the place (iOS may take seconds) goes on behind it. When the
      // partner's is on already, useShareLocationOnOpen shares as soon as it sees both are.
      if (!on) await core.forgetLocations();
      return core.distance();
    },
    onSuccess: (data) => {
      queryClient.setQueryData(distanceKey, (before) => ({ ...before, ...data }));
      refreshWidgets({ force: true }).catch(() => {});
    },
  });
}

/**
 * Distance follows the App Store region (phase 6c, lib/region.js): checked when the app opens and
 * whenever the storefront changes. In South Korea's it's off, says so to the partner, and this
 * person's locations go; elsewhere again, it's a plain "off" until they turn it on.
 */
export function useDistanceRegion(active) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!active || !coreAvailable()) return undefined;
    let stopped = false;
    const apply = async (state) => {
      const core = defaultCore();
      const items = await read([DISTANCE]);
      await applyDistanceRegion(state.distanceAllowed, { core, items });
      if (!stopped) await queryClient.invalidateQueries({ queryKey: distanceKey });
    };
    regionState()
      .then((state) => !stopped && apply(state))
      .catch(() => {});
    const stop = onRegionChange((state) => apply(state).catch(() => {}));
    return () => {
      stopped = true;
      stop();
    };
  }, [active, queryClient]);
}

/**
 * The moment distance is on for both (the partner's `distance` item arrives, or this person says yes),
 * this phone shares its place, which tells the other's. After that only when the app opens or comes
 * back and the place is over 30 minutes old. Never in the background. A place that arrives is news of
 * its own (the core says "distance" changed), so the number shows without waiting for anything here.
 */
export function useShareLocationOnOpen(active) {
  const queryClient = useQueryClient();
  const { data } = useDistance({ enabled: active });
  const both = data ? Boolean(data.mine && data.theirs) : null;
  const was = useRef(null);
  useEffect(() => {
    if (!active || both === null || !coreAvailable()) return undefined;
    const justBoth = both && was.current === false;
    was.current = both;
    if (!both) return undefined;
    let stopped = false;
    const run = (now) => {
      if (document.hidden) return;
      (now === true ? shareLocationNow() : freshenPlaces()).catch(() => null).then((done) => {
        if (!stopped && done?.shared) queryClient.invalidateQueries({ queryKey: distanceKey });
      });
    };
    run(justBoth);
    document.addEventListener("visibilitychange", run);
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", run);
    };
  }, [active, both, queryClient]);
}

// ---------- stats ----------

/** The counts (ilov3u-core stats.rs) on this phone's day and offset. */
export function useStats({ enabled = true } = {}) {
  return useQuery({
    queryKey: statsKey,
    enabled: enabled && coreAvailable(),
    // (What it counts: ilov3u-core stats.rs COUNTED, the mended days and since when.)
    ...fromStore(["chat", "signal", "letter", "note", "jar", "streak_fix", TOGETHER], { next: midnight, calm: true }),
    queryFn: () => defaultCore().stats(phoneDay(), -new Date().getTimezoneOffset()),
  });
}
