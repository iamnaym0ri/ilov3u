import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api.js";
import { playKey, reportFinish } from "./together/kept.js";

// The play hub's data (server/routes/games.js, phase 7a): the space's sticker collection, the
// catalogue, the games whoever is signed in has opened (for the "new" marks), and each one's
// progress (finished counts and bests, kept per space).
export { playKey };
export const popularKey = ["me", "games", "popular"];

export function usePlayState() {
  return useQuery({ queryKey: playKey, queryFn: () => api("/me/games"), staleTime: 60_000 });
}

/** How often each game is played across the app lately (no space, no person): for "similar games". */
export function usePopularGames({ enabled = true } = {}) {
  return useQuery({ queryKey: popularKey, queryFn: () => api("/me/games/popular"), staleTime: 6 * 3600_000, enabled });
}

/** Opening a game takes its "new" mark away at once, and tells the server. */
export function useMarkPlayed() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (game) => api(`/me/games/${encodeURIComponent(game)}/opened`, { method: "POST" }),
    onMutate: (game) => {
      queryClient.setQueryData(playKey, (old) => (old && !old.played.includes(game) ? { ...old, played: [...old.played, game] } : old));
    },
    onSuccess: ({ played }) => queryClient.setQueryData(playKey, (old) => (old ? { ...old, played } : old)),
  });
}

/**
 * A finished solo game: its report (`result`, the few fields shared/games/catalogue.js lists for
 * it). It's kept on this phone and sent (together/kept.js), so a round finished without a connection
 * counts too, once. The server keeps the best and answers with the stickers it earned (the phone
 * never names one): { progress, rewards: [card] }, or null while it waits for a connection.
 */
export const finishGame = reportFinish;
