// Plus as this person has it (lists/83): GET /plus, read again whenever the server says "plus" on the
// space's live channel (a purchase, a renewal, an expiry, a partner's purchase), and when the app comes
// back to the front. Everything here is behind PLUS_ON: off, nothing is fetched and nobody is plus.
import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api.js";
import { joinLive } from "../../lib/live.js";
import { LIMITS_ON, PLUS_ON } from "../../../shared/limits.js";

export const plusKey = ["plus"];
const NONE = Object.freeze({ on: false, by: null, until: null, willRenew: false, billingIssue: false, trialEndsAt: null, endsSoon: false, both: false, storeKey: null });

/** The live channel's "plus" reads it again; one listener for the whole app (PlusHost). */
export function usePlusLive({ enabled = PLUS_ON } = {}) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!enabled) return undefined;
    return joinLive({ onEvent: (name) => name === "plus" && queryClient.invalidateQueries({ queryKey: plusKey }) });
  }, [enabled, queryClient]);
}

/** { data, isLoading, refetch }; `data` is NONE while plus isn't offered. */
export function usePlus({ enabled = true } = {}) {
  if (!PLUS_ON) return { data: NONE, isLoading: false, refetch: async () => ({ data: NONE }) }; // a constant per build
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const query = useQuery({ queryKey: plusKey, queryFn: ({ signal }) => api("/plus", { signal }), enabled, staleTime: 30_000, refetchOnWindowFocus: true, retry: 1, meta: { persist: false } });
  return { ...query, data: query.data ?? NONE };
}

/** Whether a plus thing is theirs: always while limits are off; with them on, while plus is. */
export function usePaid() {
  if (!LIMITS_ON) return true; // a constant per build: every screen without plus asks nothing
  // eslint-disable-next-line react-hooks/rules-of-hooks
  return Boolean(usePlus().data.on);
}
