// The couple's own days on their thread (round 2): "our first trip", "moved in". Each is a small sealed
// `milestone` item { title, date: "YYYY-MM-DD", charm, setAt, yearly? }, made and changed by whoever wrote it
// and shown to both; the server learns nothing of it. A phone that doesn't know the kind leaves it out, and one that
// doesn't know `yearly` shows that day once. Which of the days everybody has are on their road (round 6) is part of the
// page's look, the same for both of them. `won` (round 15, "signals.1"): a little victory one of them sent to be celebrated
// (world/me/us/wins.js). It stands as a flag by the road; a phone that doesn't know `won` shows it as a day of their own.
import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { keptOf, roadFor } from "../world/me/us/occasions.js";
import { coreAvailable, defaultCore } from "./core.js";
import { fromStore } from "./fromStore.js";
import { usePageTitle, useSavePageTitle } from "./pageTitle.js";

export const MILESTONE = "milestone";
export const TITLE_MAX = 40;
const key = ["core", "milestones"];
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const WON = /^[a-z]{2,16}\.\d{1,2}$/;

/** The body, or null when it has no words or no real day. */
export function milestoneBody({ title, date, charm, yearly, won }, now = Date.now()) {
  const words = String(title ?? "").trim().slice(0, TITLE_MAX);
  if (!words || !DAY.test(date ?? "") || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) return null;
  return { title: words, date, charm: String(charm ?? "star").slice(0, 20), setAt: Math.floor(now / 1000), ...(yearly ? { yearly: true } : {}), ...(WON.test(won ?? "") ? { won } : {}) };
}
export const useMilestones = () =>
  useQuery({
    queryKey: key,
    enabled: coreAvailable(),
    ...fromStore([MILESTONE]),
    queryFn: async () => (await defaultCore().items({ kinds: [MILESTONE] })).filter((i) => i.state === "open" && milestoneBody(i.body ?? {})).map((i) => ({ id: i.id, mine: i.mine, title: i.body.title.slice(0, TITLE_MAX), date: i.body.date, charm: i.body.charm, yearly: i.body.yearly === true, ...(WON.test(i.body.won ?? "") ? { won: i.body.won, at: Number(i.body.setAt) || 0 } : {}) })),
  });
export function useSaveMilestone() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, remove, ...draft }) => {
      if (remove) return defaultCore().delete(id);
      const body = milestoneBody(draft);
      if (!body) throw new Error("a few words and a day, please.");
      return id ? defaultCore().edit(id, body) : defaultCore().send(MILESTONE, body);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}

// ---------- which days are on their road ----------
/** The kinds of days they keep (occasions.js), both of them the same: part of the page's look (pageLook.js `road`). */
export function useRoadDays() {
  const road = usePageTitle().data?.road ?? null;
  return useMemo(() => keptOf(road), [road]);
}
/** Keeps exactly these, for both; on this phone at once, and as it was if it couldn't be. */
export function useSaveRoadDays() {
  const save = useSavePageTitle();
  return (kept) => save.mutate({ road: roadFor(kept) });
}
