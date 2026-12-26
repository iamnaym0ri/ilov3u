// The couple's own days on their thread (round 2): "our first trip", "moved in". Each is a small sealed
// `milestone` item { title, date: "YYYY-MM-DD", charm, setAt }, made and changed by whoever wrote it
// and shown to both; the server learns nothing of it. A phone that doesn't know the kind leaves it out.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { coreAvailable, defaultCore } from "./core.js";
import { fromStore } from "./fromStore.js";

export const MILESTONE = "milestone";
export const TITLE_MAX = 40;
const key = ["core", "milestones"];
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** The body, or null when it has no words or no real day. */
export function milestoneBody({ title, date, charm }, now = Date.now()) {
  const words = String(title ?? "").trim().slice(0, TITLE_MAX);
  if (!words || !DAY.test(date ?? "") || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) return null;
  return { title: words, date, charm: String(charm ?? "star").slice(0, 20), setAt: Math.floor(now / 1000) };
}
export const useMilestones = () =>
  useQuery({
    queryKey: key,
    enabled: coreAvailable(),
    ...fromStore([MILESTONE]),
    queryFn: async () => (await defaultCore().items({ kinds: [MILESTONE] })).filter((i) => i.state === "open" && milestoneBody(i.body ?? {})).map((i) => ({ id: i.id, mine: i.mine, title: i.body.title.slice(0, TITLE_MAX), date: i.body.date, charm: i.body.charm })),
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
