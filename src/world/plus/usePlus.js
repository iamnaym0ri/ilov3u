// Plus as this person has it (lists/83): GET /plus, read again whenever the server says "plus" on the
// space's live channel (a purchase, a renewal, an expiry, a partner's purchase), and when the app comes
// back to the front. Before the first answer, and without a connection, it's what this phone last heard (kept.js).
// Everything here is behind PLUS_ON: off, nothing is fetched and nobody is plus.
import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api.js";
import { joinLive } from "../../lib/live.js";
import { LIMITS_ON, PLUS_ON } from "../../../shared/limits.js";
import { grantAge, lastSaid, withGrant } from "./kept.js";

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

const ask = async ({ signal }) => {
  const plus = withGrant(await api("/plus", { signal }));
  // Bought a moment ago and the store's word hasn't reached the server: it asks the store itself.
  return plus.unheard && grantAge() < 600_000 ? withGrant(await api("/plus/sync", { method: "POST", signal }).catch(() => api("/plus", { signal }))) : plus;
};
/** Just bought, and the server hasn't heard yet: asked again every few seconds, for ten minutes. */
const soon = (query) => (query.state.data?.unheard && grantAge() < 600_000 ? 4_000 : false);

/** { data, isLoading, unknown, refetch }; `data` is NONE while plus isn't offered. `unknown`: nobody has ever said. */
export function usePlus({ enabled = true } = {}) {
  if (!PLUS_ON) return { data: NONE, isLoading: false, refetch: async () => ({ data: NONE }) }; // a constant per build
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const query = useQuery({ queryKey: plusKey, queryFn: ask, enabled, staleTime: 30_000, refetchOnWindowFocus: true, refetchInterval: soon, retry: 1, meta: { persist: false } });
  const said = query.data ?? lastSaid();
  return { ...query, data: said ?? NONE, unknown: !said };
}

/** Whether a plus thing is theirs: always while limits are off; with them on, while plus is (and as long as nobody
    could say yet: somebody who pays is never stopped by a slow start). */
export function usePaid() {
  if (!LIMITS_ON) return true; // a constant per build: every screen without plus asks nothing
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const plus = usePlus();
  return plus.unknown || Boolean(plus.data.on);
}
