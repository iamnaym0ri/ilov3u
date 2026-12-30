import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api.js";

// The app-written day bundle and drawer (decision M9): this person's own, in their own day.
export const todayKey = ["me", "today"];

export function useToday() {
  return useQuery({
    queryKey: todayKey,
    queryFn: () => api("/me/today"),
    staleTime: Infinity,
  });
}

// The check-in is a sealed `mood` item in this person's own day since phase 5c (lib/days.js).
export { useSetMood } from "./days.js";

export function useOpenDrawer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api("/me/drawer", { method: "POST", body: {} }),
    onSuccess: (data) => {
      queryClient.setQueryData(todayKey, (old) =>
        old ? { ...old, drawer: { opened: true, reward: data.reward } } : old,
      );
      queryClient.invalidateQueries({ queryKey: ["me", "games"], exact: true }); // (the sticker book under it: playKey, world/play/together/kept.js)
    },
  });
}


