// The core's items for the page (phase 4a): the mail kinds are one query several screens share
// (the notes & letters section, the tab bar's count, home's glance, the website's notes and
// letters pages); another screen asks for its own kinds (`kinds`, its own key under
// ["core", "items"]). The core reads only those kinds through its per-kind index (phase 4c), so a
// screen never opens every item. Each read syncs first (the inbox, item changes). Never persisted:
// these are the opened words (`meta.persist: false`; lib/persist.js leaves them out).
//
// Without the core (the website, until the WebAssembly core) the query stays off and `available`
// is false: the screens say these open in the app.
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { coreAvailable, defaultCore } from "./core.js";

export const itemsKey = ["core", "items"];
/** The kinds the notes & letters section reads (world/mail/mailItems.js KIND). */
export const MAIL_KINDS = Object.freeze(["note", "letter", "jar", "reaction", "opened"]);
/** The jar's summary on this phone (world/mail/useMail.js useJarSummary). */
export const jarKey = ["core", "jar"];

/** `kinds`: the mail kinds unless a screen asks for its own (then under its own key). */
export function useCoreItems({ enabled = true, kinds = MAIL_KINDS } = {}) {
  const available = coreAvailable();
  const query = useQuery({
    queryKey: kinds === MAIL_KINDS ? itemsKey : [...itemsKey, ...kinds],
    enabled: enabled && available,
    meta: { persist: false },
    queryFn: async () => {
      const core = defaultCore();
      await core.sync().catch(() => null);
      return core.items({ kinds: [...kinds] });
    },
    staleTime: 15_000,
    refetchOnWindowFocus: true,
    refetchInterval: 60_000,
  });
  return { ...query, available };
}

/** After a change made here: the items again, without a sync (the change already went out). */
export function useRefreshItems() {
  const queryClient = useQueryClient();
  return async () => {
    if (!coreAvailable()) return;
    const items = await defaultCore().items({ kinds: [...MAIL_KINDS] }).catch(() => null);
    if (items) queryClient.setQueryData(itemsKey, items);
    else await queryClient.invalidateQueries({ queryKey: itemsKey });
    await queryClient.invalidateQueries({ queryKey: jarKey });
  };
}
