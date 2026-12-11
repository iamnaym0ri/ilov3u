// The shrine on the page (phase 5b): the space's shrine items, read from the core and folded
// (shared/shrine.js), and every change either of them makes. Each change is its own sealed item (the
// newest hero, look and bio win, each pin and song is an item), and posts a notice to the partner
// (`shrine_notice`, a content push the core words) that takes reactions. Photos are sealed `media`
// items (lib/media.js `sendFile`), named by reference. Never persisted: these are opened words
// (`meta.persist: false`).
//
// Each person keeps one hero, one look and one bio item of their own and edits it forward (a new
// `setAt` makes it the newest); a partner "swaps" the hero by setting theirs. A replaced photo of
// one's own goes with its media item.
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { coreAvailable, defaultCore } from "./core.js";
import { itemOf, sendFile } from "./media.js";
import { BIO, BIO_LINES_MAX, BIO_LINE_MAX, COMMENT, COMMENT_MAX, HERO, NOTICE, PIN, SHRINE_KINDS, SHRINE_LOOK, SONG, cleanPin, foldShrine } from "../../shared/shrine.js";
import { countShrine } from "../../shared/limits.js";

export const shrineKey = ["core", "shrine"];

async function readShrine(core = defaultCore(), { sync = true } = {}) {
  if (sync) await core.sync().catch(() => null);
  return core.items({ kinds: [...SHRINE_KINDS] });
}

/** The shrine (`foldShrine`'s result) plus its counts against the free plan, and the raw items. */
export function useShrine({ enabled = true } = {}) {
  const available = coreAvailable();
  const query = useQuery({
    queryKey: shrineKey,
    enabled: enabled && available,
    meta: { persist: false },
    queryFn: () => readShrine(),
    staleTime: 15_000,
    refetchOnWindowFocus: true,
    refetchInterval: 60_000,
  });
  const shrine = useMemo(() => foldShrine(query.data ?? []), [query.data]);
  const counts = useMemo(() => countShrine(shrine), [shrine]);
  return { ...query, shrine, counts, items: query.data ?? [], available };
}

const now = () => Date.now();
const mineOf = (items, kind) => items.filter((item) => item.kind === kind && item.mine && item.state === "open");

/** The shrine's changes. Each resolves once the item is sent; the shrine reads again after. */
export function useShrineActions({ core = defaultCore() } = {}) {
  const queryClient = useQueryClient();
  const items = () => queryClient.getQueryData(shrineKey) ?? [];
  const refresh = async () => {
    const fresh = await readShrine(core, { sync: false }).catch(() => null);
    if (fresh) queryClient.setQueryData(shrineKey, fresh);
    else await queryClient.invalidateQueries({ queryKey: shrineKey });
  };
  const notice = (part, action, ref = null) => core.send(NOTICE, { part, action, ...(ref ? { ref } : {}), setAt: now() });

  /** One of my own "newest wins" items (hero, look, bio): edited forward, or made. */
  async function setOwn(kind, body) {
    const own = mineOf(items(), kind).sort((a, b) => (b.body?.setAt ?? 0) - (a.body?.setAt ?? 0));
    const next = { ...body, setAt: now() };
    if (own[0]) {
      await core.edit(own[0].id, next);
      // Two of mine (two phones each made one): the older goes.
      for (const extra of own.slice(1)) await core.delete(extra.id).catch(() => {});
      return { id: own[0].id, before: own[0].body ?? {} };
    }
    return { id: await core.send(kind, next), before: {} };
  }
  /** A media item of mine no longer named by anything: it goes. */
  async function dropPhoto(ref) {
    const id = itemOf(ref);
    if (!id) return;
    const stillNamed = items().some((item) => item.state === "open" && item.body && JSON.stringify(item.body).includes(ref));
    if (!stillNamed) await core.delete(id).catch(() => {});
  }

  return {
    /** A new hero photo (a File) in `frame`, or just a new frame for the photo shown now. */
    async setHero({ file, photo, frame, focus = "center", size } = {}) {
      const ref = file ? await sendFile(file, { body: {}, ...(size ?? {}) }) : photo;
      if (!ref) throw new Error("Choose a photo first.");
      const { id, before } = await setOwn(HERO, { photo: ref, frame, focus });
      if (before.photo && before.photo !== ref) await refresh().then(() => dropPhoto(before.photo));
      await notice("hero", "swapped", id);
      await refresh();
      return id;
    },
    async clearHero() {
      const { id, before } = await setOwn(HERO, { cleared: true });
      if (before.photo) await refresh().then(() => dropPhoto(before.photo));
      await notice("hero", "cleared", id);
      await refresh();
    },
    async setLook(look) {
      const current = foldShrine(items()).look;
      const { id } = await setOwn(SHRINE_LOOK, { background: current.background, font: current.font, colour: current.colour, animation: current.animation, ...look });
      await notice("look", "changed", id);
      await refresh();
    },
    async setBio(lines) {
      const clean = (Array.isArray(lines) ? lines : String(lines ?? "").split("\n"))
        .map((line) => String(line).trim().slice(0, BIO_LINE_MAX))
        .filter(Boolean)
        .slice(0, BIO_LINES_MAX);
      const { id } = await setOwn(BIO, { lines: clean });
      await notice("bio", "changed", id);
      await refresh();
    },
    /** A pin: `{ type, text?, file?, url?, ref?, colour?, style?, sticker? }`. Counted past 12, never refused. */
    async addPin({ file, size, ...pin }) {
      const photo = file ? await sendFile(file, { body: {}, ...(size ?? {}) }) : pin.photo;
      const body = { ...cleanPin({ ...pin, photo }), tilt: Math.round((Math.random() * 6 - 3) * 10) / 10, setAt: now() };
      for (const key of Object.keys(body)) if (body[key] === null) delete body[key];
      const id = await core.send(PIN, body);
      if (body.board !== false) await notice("pin", "added", id);
      await refresh();
      return id;
    },
    async editPin(id, change) {
      const pin = items().find((item) => item.id === id && item.mine);
      if (!pin) throw new Error("Only who pinned it can change it.");
      const body = { ...pin.body, ...change, setAt: now() };
      await core.edit(id, body);
      if (change.board === true && pin.body?.board === false) await notice("pin", "added", id);
      await refresh();
    },
    async removePin(id) {
      const pin = items().find((item) => item.id === id && item.mine);
      if (!pin) throw new Error("Only who pinned it can take it down.");
      await core.delete(id);
      if (pin.body?.photo) await refresh().then(() => dropPhoto(pin.body.photo));
      if (pin.body?.board !== false) await notice("pin", "removed");
      await refresh();
    },
    /** A song (a looked-up link or a catalogue pick): the newest plays; more make the playlist. */
    async addSong(song) {
      const body = { url: song.url, setAt: now() };
      for (const key of ["title", "artist", "cover", "preview", "catalogId"]) if (song[key]) body[key] = song[key];
      const id = await core.send(SONG, body);
      await notice("song", "changed", id);
      await refresh();
      return id;
    },
    async removeSong(id) {
      await core.delete(id);
      await refresh();
    },
    /** A heart or one emoji on a notice or a pin (null takes it back). */
    async react(parent, reaction) {
      await core.react(parent, reaction);
      await refresh();
    },
    async comment(parent, text) {
      const words = String(text ?? "").trim().slice(0, COMMENT_MAX);
      if (!words) return null;
      const id = await core.send(COMMENT, { parent, text: words });
      await refresh();
      return id;
    },
    async uncomment(id) {
      await core.delete(id);
      await refresh();
    },
    refresh,
  };
}
