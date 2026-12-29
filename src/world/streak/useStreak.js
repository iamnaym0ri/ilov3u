// The streak as Us and the chat's header draw it (round 7): the days, whether it's broken and can be mended, and "mochi
// mended our streak", once. From this phone's own store; a core that doesn't know mending is never asked about it.
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { coreAvailable, defaultCore } from "../../lib/core.js";
import { statsKey, useStats } from "../../lib/days.js";
import { fromStore } from "../../lib/fromStore.js";
import { MENDS_FOR_SALE } from "../../../shared/limits.js";
import { FIX, brokenOf, freeLeft, knowsMending, mendBody, mendFor, theirMend } from "./mends.js";
import { LOOKED_EVENT, lookedAt } from "./open.js";

const mendsKey = ["core", "streak-mends"];
const NONE = [];
const readMends = () => defaultCore().items({ kinds: [FIX] });

export function useMends({ enabled = true } = {}) {
  return useQuery({ queryKey: mendsKey, enabled: enabled && coreAvailable(), ...fromStore([FIX]), queryFn: readMends }).data ?? null;
}

/** { days, today, broken, dot, mended }: `broken` { days, before, whole }, `dot`: not looked at yet, `mended`: the partner's mend, not said yet. */
export function useStreak() {
  const stats = useStats().data;
  const broken = brokenOf(stats);
  const items = useMends({ enabled: knowsMending(stats) });
  const [looked, setLooked] = useState(lookedAt);
  useEffect(() => {
    const again = () => setLooked(lookedAt());
    window.addEventListener(LOOKED_EVENT, again);
    return () => window.removeEventListener(LOOKED_EVENT, again);
  }, []);
  const theirs = broken ? null : theirMend(items ?? NONE);
  return {
    days: stats?.streak ?? null,
    today: Boolean(stats?.streakToday),
    broken,
    dot: Boolean(broken && items) && looked.broken !== broken.days.join() && (freeLeft(items) > 0 || MENDS_FOR_SALE),
    mended: theirs && looked.mended !== theirs.id ? theirs.id : null,
  };
}

/** Saves a mend and reads the streak again. `true` when it's mended (also when the other one was just quicker), `false`: no free one left. */
export function useSaveMend() {
  const queryClient = useQueryClient();
  return async (days, { paid = false } = {}) => {
    const items = await readMends();
    const there = mendFor(items, days);
    // (A paid one is written even beside the other one's: it counts as one more free one then. Never twice by the same person.)
    const same = paid ? items.some((item) => item.mine && item.body?.paid && item.body.days?.join() === days.join()) : there;
    if (!same) {
      if (!paid && freeLeft(items) === 0) return false;
      await defaultCore().send(FIX, mendBody(days, { paid }));
    }
    await Promise.all([queryClient.invalidateQueries({ queryKey: mendsKey }), queryClient.invalidateQueries({ queryKey: statsKey })]);
    return true;
  };
}
