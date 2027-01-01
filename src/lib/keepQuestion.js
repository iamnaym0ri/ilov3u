// A question of theirs in our memories (round 14): a card of the question game, or a day of the daily question, with both answers. By itself, so
// the daily question doesn't load the game for it. What's kept is the older of the two answers (`parent`), the same on both phones:
// whoever keeps it, it's one memory. What the shelf makes of it: world/chat/memories/shelf.js questionSnapshot.
import { useSaveMemory, useSavedMessages } from "./chat.js";
import { isKept } from "./kept.js";
import { tellTrouble } from "./optimistic.js";

/** `mutate({ card, keep }, { onSuccess })`: an open card, or an open day (question.js bookOf), goes into our memories or comes out again. */
export function useKeepQuestion() {
  const save = useSaveMemory();
  const saved = useSavedMessages().data;
  return {
    ...save,
    async mutate({ card, keep = true }, options) {
      const failed = { onError: () => tellTrouble({ words: keep ? "that couldn’t be kept" : "that didn’t save" }), ...options };
      // (Tapped in the same moment as it was answered: its own answer is still on its way into the store.)
      const now = card.parent || !card.key ? card : await import("./useAsk.js").then(({ savedCard }) => savedCard(card.key));
      if (!now?.parent) return;
      const had = now.ids.filter((id) => isKept(saved?.get(id)));
      if (!keep) for (const id of had) save.mutate({ sourceId: id, keep: false }, failed);
      else if (!had.length) save.mutate({ sourceId: now.parent, keep: true }, failed);
    },
  };
}
/** Whether an open day of the daily question is in our memories. (A card of the game says so itself: `kept`.) */
export function useIsKept(day) {
  const saved = useSavedMessages({ enabled: Boolean(day?.parent) }).data;
  return Boolean(day?.ids?.some((id) => isKept(saved?.get(id))));
}
