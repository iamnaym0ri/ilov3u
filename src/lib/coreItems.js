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
import { createOptimistic } from "./optimistic.js";

export const itemsKey = ["core", "items"];
/** The kinds the notes & letters section reads (world/mail/mailItems.js KIND). */
export const MAIL_KINDS = Object.freeze(["note", "letter", "jar", "reaction", "opened"]);
/** The jar's summary on this phone (world/mail/useMail.js useJarSummary). */
export const jarKey = ["core", "jar"];

// request 445 A5: the mail kinds' list is the core's last read with this phone's notes, letters and jar
// notes still on their way laid over it (lib/optimistic.js): each shows at once.
let mailClient = null;
export const mailOverlay = createOptimistic({
  read: () => defaultCore().items({ kinds: [...MAIL_KINDS] }),
  put: (list) => mailClient?.setQueryData(itemsKey, list),
  current: () => mailClient?.getQueryData(itemsKey) ?? null,
  words: "that didn’t send",
});
/** The overlay, for a screen's changes (it keeps the screen's query client). */
export function useMailOverlay() {
  mailClient = useQueryClient();
  return mailOverlay;
}
const secondsOf = (date) => (date ? Math.floor(new Date(date).getTime() / 1000) : null);
/** An item of mine as the mail screens show it at once (`visibleAt`: held until then). */
export const newMailItem = (kind, body, { visibleAt = null } = {}) => (list, temp) => [
  ...list,
  { id: temp, kind, body, mine: true, state: visibleAt && new Date(visibleAt).getTime() > Date.now() ? "held" : "open", version: 1, createdAt: secondsOf(Date.now()), visibleAt: secondsOf(visibleAt), pending: true },
];
export const editMailItem = (id, body, { visibleAt } = {}) => (list) =>
  list.map((item) => (item.id === id ? { ...item, body, ...(visibleAt !== undefined ? { visibleAt: visibleAt ? secondsOf(visibleAt) : null, state: visibleAt && new Date(visibleAt).getTime() > Date.now() ? "held" : "open" } : {}) } : item));
export const dropMailItem = (id) => (list) => list.filter((item) => item.id !== id);

/** `kinds`: the mail kinds unless a screen asks for its own (then under its own key). */
export function useCoreItems({ enabled = true, kinds = MAIL_KINDS } = {}) {
  const available = coreAvailable();
  mailClient = useQueryClient();
  const query = useQuery({
    queryKey: kinds === MAIL_KINDS ? itemsKey : [...itemsKey, ...kinds],
    enabled: enabled && available,
    meta: { persist: false },
    queryFn: async () => {
      const core = defaultCore();
      if (kinds !== MAIL_KINDS) {
        await core.sync().catch(() => null);
        return core.items({ kinds: [...kinds] });
      }
      // request 445 A5: the notes and letters this phone has, at once; the sync goes behind.
      const local = await mailOverlay.read();
      core
        .sync()
        .then(() => mailOverlay.read())
        .then((fresh) => mailClient?.setQueryData(itemsKey, fresh))
        .catch(() => {});
      return local;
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
  mailClient = queryClient;
  return async () => {
    if (!coreAvailable()) return;
    const items = await mailOverlay.read().catch(() => null);
    if (items) queryClient.setQueryData(itemsKey, items);
    else await queryClient.invalidateQueries({ queryKey: itemsKey });
    await queryClient.invalidateQueries({ queryKey: jarKey });
  };
}
