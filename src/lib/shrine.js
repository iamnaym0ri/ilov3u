// The shrine on the page (phase 5b): the space's shrine items, read from the core and folded
// (shared/shrine.js), and every change either of them makes. Each change is its own sealed item (the
// newest hero, look and bio win, each pin and song is an item). The partner hears of them in one
// notice per decorating session (`shrine_notice`, a content push the core words; NOTIFICATIONS.md
// section 1): this phone gathers the changes and sends when the editor leaves the shrine, after 3
// minutes with no change, or when the app goes to the background. One change names its type (the
// core picks its line), two or more only how many. Notices take reactions. Photos are sealed `media`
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

/** A session ends after this long with no change (NOTIFICATIONS.md section 1). */
export const SHRINE_IDLE_MS = 3 * 60_000;

/**
 * One decorating session's changes, sent as one notice. `add({ part, action, ref?, type? })` for
 * each change; the same thing changed again counts once (the newest wins), and a pin taken down in
 * the session it went up in is no news at all. `flush()` sends what's gathered: one change as its
 * own notice, two or more as `{ part: "shrine", count }`.
 */
export function createShrineBatch({ send, timers = globalThis, idleMs = SHRINE_IDLE_MS, clock = now } = {}) {
  const changes = new Map();
  let timer = null;
  const keyOf = (change) => `${change.type ?? change.part}:${change.ref ?? ""}:${change.ref ? "" : changes.size}`;
  async function flush() {
    if (timer) timers.clearTimeout(timer);
    timer = null;
    const list = [...changes.values()];
    changes.clear();
    if (!list.length) return null;
    const body = list.length === 1 ? { ...list[0], setAt: clock() } : { part: "shrine", action: "changed", count: list.length, setAt: clock() };
    await send(NOTICE, body);
    return body;
  }
  return {
    add(change) {
      const clean = Object.fromEntries(Object.entries(change).filter(([, value]) => value != null));
      if (clean.action === "removed" || clean.action === "cleared") {
        let added = false;
        for (const [key, pending] of changes)
          if (clean.ref && pending.ref === clean.ref) {
            added ||= pending.action === "added";
            changes.delete(key);
          }
        // A pin that went up and came down in one session: nothing changed for the partner.
        if (!(added && clean.part === "pin")) changes.set(keyOf(clean), clean);
      } else {
        // Put back up in the same session: what's told is the new one, not that it came down.
        for (const [key, pending] of changes) if (clean.ref && pending.ref === clean.ref && (pending.action === "removed" || pending.action === "cleared")) changes.delete(key);
        changes.set(keyOf(clean), clean);
      }
      if (timer) timers.clearTimeout(timer);
      timer = changes.size
        ? timers.setTimeout(() => {
            flush().catch(() => {});
          }, idleMs)
        : null;
    },
    flush,
    get size() {
      return changes.size;
    },
  };
}

const batches = new Map();
/** This phone's batch for `core` (one for the app, whichever screen made the change). */
function batchFor(core) {
  let batch = batches.get(core);
  if (!batch) {
    batch = createShrineBatch({ send: (kind, body) => core.send(kind, body) });
    batches.set(core, batch);
    if (batches.size === 1 && typeof document !== "undefined")
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden") flushShrineNotices();
      });
  }
  return batch;
}
/** Sends every waiting session now (the editor left the shrine; the app went to the background). */
export function flushShrineNotices() {
  return Promise.all([...batches.values()].map((batch) => batch.flush().catch(() => null)));
}

const mineOf = (items, kind) => items.filter((item) => item.kind === kind && item.mine && item.state === "open");

/**
 * A pin's line: a photo is a polaroid. The board's own kinds (reasons, favourites…) come with the
 * shrine's next step; until then the other pins keep the plain "something new on the pinboard".
 */
const pinType = (body) => (body?.type === "photo" ? "polaroid" : null);

/** The shrine's changes. Each resolves once the item is sent; the shrine reads again after. */
export function useShrineActions({ core = defaultCore() } = {}) {
  const queryClient = useQueryClient();
  const items = () => queryClient.getQueryData(shrineKey) ?? [];
  const refresh = async () => {
    const fresh = await readShrine(core, { sync: false }).catch(() => null);
    if (fresh) queryClient.setQueryData(shrineKey, fresh);
    else await queryClient.invalidateQueries({ queryKey: shrineKey });
  };
  const batch = batchFor(core);
  /** A change for the partner's notice: `type` names its line (NOTIFICATIONS.md section 1). */
  const notice = (part, action, ref = null, type = null) => batch.add({ part, action, ref, type });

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
      if (before.photo !== ref) notice("hero", "swapped", id, "photo");
      if (before.frame !== frame && before.photo) notice("hero", "framed", id, "frame");
      await refresh();
      return id;
    },
    async clearHero() {
      const { id, before } = await setOwn(HERO, { cleared: true });
      if (before.photo) await refresh().then(() => dropPhoto(before.photo));
      notice("hero", "cleared", id);
      await refresh();
    },
    async setLook(look) {
      const current = foldShrine(items()).look;
      const next = { background: current.background, font: current.font, colour: current.colour, animation: current.animation, ...look };
      const { id } = await setOwn(SHRINE_LOOK, next);
      // The backdrop (its animation with it), and the names' font and colour: each its own line.
      const scenery = next.background !== current.background || next.animation !== current.animation;
      const name = next.font !== current.font || next.colour !== current.colour;
      if (scenery) notice("look", "changed", id, "background");
      if (name) notice("look", "changed", id, "name");
      await refresh();
    },
    async setBio(lines) {
      const clean = (Array.isArray(lines) ? lines : String(lines ?? "").split("\n"))
        .map((line) => String(line).trim().slice(0, BIO_LINE_MAX))
        .filter(Boolean)
        .slice(0, BIO_LINES_MAX);
      const { id } = await setOwn(BIO, { lines: clean });
      notice("bio", "changed", id, "caption");
      await refresh();
    },
    /** A pin: `{ type, text?, file?, url?, ref?, colour?, style?, sticker? }`. Counted past 12, never refused. */
    async addPin({ file, size, ...pin }) {
      const photo = file ? await sendFile(file, { body: {}, ...(size ?? {}) }) : pin.photo;
      const body = { ...cleanPin({ ...pin, photo }), tilt: Math.round((Math.random() * 6 - 3) * 10) / 10, setAt: now() };
      for (const key of Object.keys(body)) if (body[key] === null) delete body[key];
      const id = await core.send(PIN, body);
      if (body.board !== false) notice("pin", "added", id, pinType(body));
      await refresh();
      return id;
    },
    async editPin(id, change) {
      const pin = items().find((item) => item.id === id && item.mine);
      if (!pin) throw new Error("Only who pinned it can change it.");
      const body = { ...pin.body, ...change, setAt: now() };
      await core.edit(id, body);
      if (change.board === true && pin.body?.board === false) notice("pin", "added", id, pinType(body));
      await refresh();
    },
    async removePin(id) {
      const pin = items().find((item) => item.id === id && item.mine);
      if (!pin) throw new Error("Only who pinned it can take it down.");
      await core.delete(id);
      if (pin.body?.photo) await refresh().then(() => dropPhoto(pin.body.photo));
      if (pin.body?.board !== false) notice("pin", "removed", id);
      await refresh();
    },
    /** A song (a looked-up link or a catalogue pick): the newest plays; more make the playlist. */
    async addSong(song) {
      const body = { url: song.url, setAt: now() };
      for (const key of ["title", "artist", "cover", "preview", "catalogId"]) if (song[key]) body[key] = song[key];
      const id = await core.send(SONG, body);
      notice("song", "changed", id, "song");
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
