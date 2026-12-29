// The Us page's look, read from this phone's store and changed for both (what it is: pageLook.js).
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ownItem, spaceItem } from "../world/me/widgetValues.js";
import { coreAvailable, defaultCore } from "./core.js";
import { fromStore } from "./fromStore.js";
import { tellTrouble } from "./optimistic.js";
import { PAGE_TITLE, PLAIN_PAGE, changed, pageOf, titleBody } from "./pageLook.js";

export * from "./pageLook.js";

const key = ["core", "us-title"];

async function pageNow() {
  const item = spaceItem(await defaultCore().items({ kinds: [PAGE_TITLE] }), PAGE_TITLE);
  return item ? pageOf(item.body, Boolean(item.mine)) : PLAIN_PAGE;
}
export const usePageTitle = () => useQuery({ queryKey: key, enabled: coreAvailable(), ...fromStore([PAGE_TITLE]), queryFn: pageNow });

/** Changes a part of the page's look for both (`next`: only what changes); on this phone at once, and back as it was if it couldn't be. */
export function useSavePageTitle() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (next) => {
      const items = await defaultCore().items({ kinds: [PAGE_TITLE] });
      const mine = ownItem(items, PAGE_TITLE);
      const now = spaceItem(items, PAGE_TITLE);
      const body = titleBody(changed(now ? pageOf(now.body, Boolean(now.mine)) : PLAIN_PAGE, next));
      return mine ? defaultCore().edit(mine.id, body) : defaultCore().send(PAGE_TITLE, body);
    },
    onMutate: async (next) => {
      await queryClient.cancelQueries({ queryKey: key });
      const before = queryClient.getQueryData(key);
      queryClient.setQueryData(key, changed(before ?? PLAIN_PAGE, next));
      return { before };
    },
    onError: (_error, _title, context) => {
      queryClient.setQueryData(key, context?.before);
      tellTrouble({ words: "that didn’t save" });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}
