// The chat's look on sealed items (phase 5b; 5a Unresolved 6: /me/looks and chat_prefs go). Each
// person keeps one `look` item of their own and edits it forward (a newer `setAt` wins): their
// theme, bubbles, typing indicator, font, sound, background (a pattern, or their own photo: a sealed
// media item named `media:<id>`) and, on the paid plan, a theme of their own colours.
// lists/68 (the source app's rule, ported): the theme and the background are theirs together.
// Either of them changes them for both, right away: a change to one of them stamps `sharedAt` and
// carries the whole shared set (theme, custom colours, background, photo, wallpaper) into that
// person's item, and both phones draw the shared set from whichever item's `sharedAt` is newer.
// Bubbles, typing and font stay each person's own (how their own messages are drawn, on both
// phones), and so does the sound (it plays on their phone). The chat lock stays on this phone
// (lock/lockState.js), never in an item.
//
// The page reads it in the shape the look sheet always had: { theme, bubble, typing, font, sound,
// background, backgroundUrl, photo, custom, lock, theirs: { bubble, typing, font } }.
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { coreAvailable, defaultCore } from "./core.js";
import { itemOf } from "./media.js";
import { LOOK } from "../../shared/shrine.js";
import { countLook } from "../../shared/limits.js";
import { readLocalLock, rememberLockLocally } from "../world/chat/lock/lockState.js";

export const lookKey = ["core", "look"];
/** The stand-in a preview puts in the cache until the first look item is sent. */
export const LOCAL_LOOK = "local-look";

// request 445 A6: `header`, the font of the name at the top (each person's own, like the shrine's).
const LOOK_FIELDS = ["theme", "bubble", "typing", "font", "header", "sound", "background", "photo", "custom"];
const DEFAULTS = { theme: "lilac", bubble: "lilac", typing: "hearts", font: "default", header: "roundhand", sound: "default", background: "theme", backgroundUrl: null, photo: null, custom: null };
const setAtOf = (item) => Number(item?.body?.setAt) || 0;
/** The look's parts the two of them share (lists/68): the theme and the background. */
export const SHARED_FIELDS = Object.freeze(["theme", "custom", "background", "photo"]);
const sharedAtOf = (item) => Number(item?.body?.sharedAt) || 0;
const touchesShared = (look) => SHARED_FIELDS.some((key) => key in look) || "backgroundUrl" in look;
/** Of the two look items, the one whose theme and background both phones draw (newer `sharedAt`; mine on a tie). */
export const sharedOf = ({ mine, theirs }) => (sharedAtOf(theirs) > sharedAtOf(mine) ? theirs : mine);
const newestOf = (items) => [...items].sort((a, b) => setAtOf(b) - setAtOf(a) || (b.updatedAt ?? 0) - (a.updatedAt ?? 0))[0] ?? null;

/** One look item's body as the page reads it. */
export function lookFrom(body) {
  const out = { ...DEFAULTS };
  if (!body || typeof body !== "object") return out;
  for (const key of LOOK_FIELDS) if (body[key] !== undefined && body[key] !== null) out[key] = body[key];
  out.backgroundUrl = typeof body.wallpaper === "string" && itemOf(body.wallpaper) ? body.wallpaper : null;
  if (out.background === "photo" && !out.backgroundUrl) out.background = "theme";
  return out;
}

/** Both looks from the space's `look` items: this person's (`mine`) and the partner's (`theirs`). */
export function foldLooks(items = []) {
  const open = items.filter((item) => item.kind === LOOK && item.state === "open");
  const mine = newestOf(open.filter((item) => item.mine));
  const theirs = newestOf(open.filter((item) => !item.mine));
  return { mine, theirs };
}

/** The look sheet's prefs from both items, with the lock from this phone: the shared theme and background, my own bubbles, typing, font and sound. */
export function prefsFrom({ mine, theirs }, lock = null) {
  const own = lookFrom(mine?.body);
  const other = lookFrom(theirs?.body);
  const together = lookFrom(sharedOf({ mine, theirs })?.body);
  const shared = { theme: together.theme, custom: together.custom, background: together.background, photo: together.photo, backgroundUrl: together.backgroundUrl };
  return { ...own, ...shared, lock: lock ?? undefined, theirs: { bubble: other.bubble, typing: other.typing, font: other.font } };
}

/** The shared set as an item body carries it (`wallpaper`, not `backgroundUrl`). */
function sharedBody(items) {
  const { theme, custom, background, photo, backgroundUrl } = prefsFrom(foldLooks(items));
  return { theme, custom, background, photo, wallpaper: backgroundUrl };
}

async function readLooks(core = defaultCore()) {
  return core.items({ kinds: [LOOK] });
}

/** The chat's look for this person (the shared theme and background), and the partner's bubbles and typing. */
export function useChatPrefs() {
  const query = useQuery({
    queryKey: lookKey,
    enabled: coreAvailable(),
    meta: { persist: false },
    queryFn: () => readLooks(),
    staleTime: 15_000,
    refetchOnWindowFocus: true,
  });
  const data = useMemo(() => prefsFrom(foldLooks(query.data ?? []), readLocalLock()), [query.data]);
  const counts = useMemo(() => countLook({ ...data, wallpaper: data.backgroundUrl }), [data]);
  return { ...query, data, counts, items: query.data ?? [] };
}

/**
 * Saves a change to this person's look on the core: their own look item, edited forward (sent the
 * first time; any extras deleted, and a photo that's no longer the wallpaper with them). Reads the
 * phone's own items, never the cache: the sheet's preview puts a stand-in (`local-look`) there
 * before the first look is sent, and editing that failed (the 5b flow's run 3). Returns the item's
 * id and the looks as they are now.
 */
export async function saveLook(core, look) {
  const all = await readLooks(core);
  const own = all.filter((item) => item.kind === LOOK && item.mine && item.state === "open").sort((a, b) => setAtOf(b) - setAtOf(a));
  const before = own[0]?.body ?? {};
  const now = Date.now();
  // A change to the theme or background carries the shared set as both phones see it now.
  const next = touchesShared(look) ? { ...before, ...sharedBody(all), setAt: now, sharedAt: now } : { ...before, setAt: now };
  for (const key of LOOK_FIELDS) if (key in look) next[key] = look[key];
  if ("backgroundUrl" in look) next.wallpaper = look.backgroundUrl ?? null;
  delete next.backgroundUrl;
  const id = own[0] ? (await core.edit(own[0].id, next), own[0].id) : await core.send(LOOK, next);
  for (const extra of own.slice(1)) await core.delete(extra.id).catch(() => {});
  // A photo that's no longer the background goes with its media item, if it's mine: one of theirs
  // (carried in with the shared set) is theirs to remove (the server only lets its sender delete it).
  const theirsPhoto = foldLooks(all).theirs?.body?.wallpaper ?? null;
  if (before.wallpaper && before.wallpaper !== next.wallpaper && before.wallpaper !== theirsPhoto) await core.delete(itemOf(before.wallpaper)).catch(() => {});
  return { id, items: await readLooks(core) };
}

/**
 * Saves a change to this person's look (`saveLook`). A change to the lock stays on this phone.
 * Resolves when the item is sent.
 */
export function useSaveLook({ core = defaultCore() } = {}) {
  const queryClient = useQueryClient();
  return useCallback(
    async (change) => {
      const { lock, ...look } = change ?? {};
      if (lock) rememberLockLocally(lock);
      if (!Object.keys(look).length) {
        queryClient.setQueryData(lookKey, (items) => (items ? [...items] : items));
        return null;
      }
      const { id, items } = await saveLook(core, look);
      queryClient.setQueryData(lookKey, items);
      return id;
    },
    [core, queryClient],
  );
}

/** Applies a change to the cached look at once (the sheet and the chat behind it redraw), before it's sent. */
export function previewLook(queryClient, change) {
  queryClient.setQueryData(lookKey, (items) => {
    if (!items) return items;
    const own = items.filter((item) => item.kind === LOOK && item.mine && item.state === "open").sort((a, b) => setAtOf(b) - setAtOf(a))[0];
    const { lock: _lock, backgroundUrl, ...rest } = change ?? {};
    const patch = { ...rest, ...(backgroundUrl !== undefined ? { wallpaper: backgroundUrl } : {}) };
    // Only the lock changed: nothing of the item, just a redraw (the lock is read from this phone).
    if (!Object.keys(patch).length) return [...items];
    patch.setAt = Date.now();
    if (touchesShared(change ?? {})) Object.assign(patch, { ...sharedBody(items), ...patch, sharedAt: patch.setAt });
    if (own) return items.map((item) => (item.id === own.id ? { ...item, body: { ...item.body, ...patch } } : item));
    return [...items, { id: LOCAL_LOOK, kind: LOOK, mine: true, state: "open", body: patch }];
  });
}
