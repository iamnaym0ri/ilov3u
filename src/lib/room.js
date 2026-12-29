// How full the two of them are (round 7): the server counts the sealed bytes it stores for them (GET /media/usage), the
// phone asks before a photo or a film goes up (world/plus/room.jsx). Behind LIMITS_ON: off, nothing here is asked.
import { api } from "./api.js";
import { LIMITS_ON } from "../../shared/limits.js";

export const roomKey = ["room"];
/** The query everybody shares. A minute old is good enough: the server has the last word about anything big. */
export const roomQuery = { queryKey: roomKey, queryFn: ({ signal }) => api("/media/usage", { signal }), staleTime: 60_000, refetchOnWindowFocus: true, retry: 1, meta: { persist: false } };

/** What was sent or deleted changes it: read again (what's deleted reaches the server a moment later). */
export function roomChanged(queryClient, freed = 0) {
  if (!LIMITS_ON) return;
  if (!freed) return void queryClient.invalidateQueries({ queryKey: roomKey });
  queryClient.setQueryData(roomKey, (use) => use && { ...use, bytes: Math.max(0, use.bytes - freed) });
  setTimeout(() => queryClient.invalidateQueries({ queryKey: roomKey }), 4000);
}

/** A photo or film didn't go up: was it for want of room? (The app hears only that it failed, so the page asks.) */
export async function wasFull(queryClient) {
  if (!LIMITS_ON) return false;
  const use = await queryClient.fetchQuery({ ...roomQuery, staleTime: 0, retry: 0 }).catch(() => null);
  return Boolean(use?.blocked);
}
