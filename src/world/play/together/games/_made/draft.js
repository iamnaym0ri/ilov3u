import { useCallback, useState } from "react";

// What's being written or picked and not sent yet: words and photos stay in memory only (never in
// web storage), so leaving the page and coming back finds them, and locking the app forgets them.
const drafts = new Map();
globalThis.window?.addEventListener?.("ilov3u:locked", () => drafts.clear());

/** useState that's still there when this game is opened again. `clear` once it's sent. */
export function useDraft(game, initial) {
  const [value, setValue] = useState(() => drafts.get(game) ?? (typeof initial === "function" ? initial() : initial));
  const set = useCallback(
    (next) =>
      setValue((before) => {
        const now = typeof next === "function" ? next(before) : next;
        drafts.set(game, now);
        return now;
      }),
    [game],
  );
  const clear = useCallback(() => drafts.delete(game), [game]);
  return [value, set, clear];
}
