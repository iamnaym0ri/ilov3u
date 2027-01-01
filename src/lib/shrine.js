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
// `setAt` makes it the newest). A replaced photo of one's own goes with its media item.
//
// lists/72: each person has a shrine made for them by their partner. What this phone makes is the
// partner's shrine ("theirs"); the partner's items make this person's own ("mine"), a gift they visit,
// light candles back on and say thank you in. `useShrine` folds both. The gestures (a candle, an
// offering) notify at once, on their own; edits wait for the session's one notice.
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import { coreAvailable, defaultCore } from "./core.js";
import { itemOf, sendFile, stageUrl } from "./media.js";
import { filmKept, filmWaiting, sendFilm } from "./ownFilm.js";
import { begin, filmJobs, heardOf, letJobGo } from "./sendJobs.js";
import { BIO, BIO_LINES_MAX, BIO_LINE_MAX, COMMENT, COMMENT_MAX, HERO, NOTICE, PIN, PIN_ABOUT, REACTION, SHRINE_KINDS, SHRINE_LOOK, SONG, THING_NOTE_MAX, TICK, USED, WISH, cleanCrop, cleanPin, focusOf, foldShrine, nameWords } from "../../shared/shrine.js";
import { plainLetters } from "../../shared/plainLetters.js";
import { fromStore, useSame } from "./fromStore.js";
import { createOptimistic, keyOf } from "./optimistic.js";
import { countShrine } from "../../shared/limits.js";

export const shrineKey = ["core", "shrine"];
const NONE = Object.freeze([]);

const readShrine = (core = defaultCore()) => core.items({ kinds: [...SHRINE_KINDS] });

// request 445 A5: the shrine's list is the core's last read with this phone's changes still on their way
// laid over it (lib/optimistic.js): one per core, whichever screen made the change.
const overlays = new Map();
function overlayFor(core, queryClient) {
  let o = overlays.get(core);
  if (!o) {
    o = createOptimistic({
      read: () => readShrine(core),
      put: (list) => o.queryClient?.setQueryData(shrineKey, list),
      current: () => o.queryClient?.getQueryData(shrineKey) ?? null,
      words: "that didn’t save",
    });
    overlays.set(core, o);
  }
  if (queryClient) o.queryClient = queryClient;
  return o;
}

/**
 * The shrine (`foldShrine`'s result) plus its counts against the free plan, and the raw items. Read
 * from this phone and nowhere else (request 470): opening it again asks for nothing, and as long as
 * nothing in it changed every part stays the same object, so nothing on the page is drawn again.
 */
export function useShrine({ enabled = true } = {}) {
  const available = coreAvailable();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: shrineKey,
    enabled: enabled && available,
    ...fromStore(SHRINE_KINDS),
    // request 445 A5: with what's on its way laid over it.
    queryFn: () => overlayFor(defaultCore(), queryClient).read(),
  });
  const items = query.data ?? NONE;
  const shrine = useSame(useMemo(() => foldShrine(items), [items]));
  // lists/72: the partner's shrine (this phone designs it) and this person's own (the partner's gift).
  // A minute's clock is enough for a candle's 24 hours.
  const minute = Math.floor(Date.now() / 60_000);
  const theirs = useSame(useMemo(() => foldShrine(items, { whose: "theirs" }), [items, minute])); // eslint-disable-line react-hooks/exhaustive-deps
  const mine = useSame(useMemo(() => foldShrine(items, { whose: "mine" }), [items, minute])); // eslint-disable-line react-hooks/exhaustive-deps
  const counts = useMemo(() => countShrine(theirs), [theirs]);
  return { ...query, shrine, theirs, mine, counts, items, available };
}

const now = () => Date.now();
/** The words left with a thing (round 3), as they're kept: plain letters, lines and all. */
const noteOf = (text) => String(text ?? "").split("\n").map((line) => plainLetters(line)).join("\n").trim().slice(0, THING_NOTE_MAX);
/** A ledge thing's chosen place, saved with it the first time: one item, one notice. */
const placeOf = (slot) => (Number.isInteger(slot) ? { slot } : {});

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
 * A pin's line (NOTIFICATIONS.md 1.2): its `about` (reasons, favourites, amazing, says, cheer,
 * wishlist, firsts), a photo's is a polaroid. A wish of the person's own, the ledge's gestures and the older
 * generic pins have none (the ledge notifies on its own; the rest keep "something new on the pinboard"), and
 * neither have round 3's seven on a phone whose core has no words for them yet (`more`).
 */
const TOLD = ["reasons", "favourites", "amazing", "says", "cheer", "wishlist", "firsts"];
const pinType = (body, more = false) => (body?.type === "photo" ? "polaroid" : TOLD.includes(body?.about) || (more && PIN_ABOUT.includes(body?.about)) ? body.about : null);
/** Whether this phone's core has the words for round 3 (1.0 (21) on): the new pins, a gift with a note, a used coupon. An older one refuses them. */
const knowsMore = async (core) => Boolean(await Promise.resolve(core.knows?.("pin-kinds")).catch(() => false));
/** Every photo a pin names. */
const photosOf = (body) => [body?.photo, ...(Array.isArray(body?.photos) ? body.photos : [])].filter((ref) => typeof ref === "string");

// request 445 A5: how each change looks on the shrine at once (pure: the list in, the list out).
const at = () => Math.floor(Date.now() / 1000);
const addItem = (kind, body) => (list, temp) => [...list, { id: temp, kind, body, mine: true, state: "open", createdAt: at(), place: Number.MAX_SAFE_INTEGER, pending: true }];
const editItem = (id, body) => (list) => list.map((item) => (item.id === id ? { ...item, body } : item));
const dropItem = (id) => (list) => list.filter((item) => item.id !== id);
const newestMine = (list, kind) => mineOf(list, kind).sort((a, b) => (b.body?.setAt ?? 0) - (a.body?.setAt ?? 0))[0] ?? null;
const setOwnNow = (kind, body) => (list, temp) => {
  const own = newestMine(list, kind);
  return own ? editItem(own.id, body)(list) : addItem(kind, body)(list, temp);
};
/**
 * A look as it's saved. A backdrop that's still on its way up is only on this phone (its address there means nothing to
 * anybody else): what is saved meanwhile keeps the backdrop that's really there.
 */
function lookToSave(body, list) {
  if (!body.backdrop?.media || itemOf(body.backdrop.media)) return body;
  const { backdrop: _going, ...rest } = body;
  const there = newestMine(list, SHRINE_LOOK)?.body ?? {};
  if (rest.background === "custom") delete rest.background;
  return { ...(there.background ? { background: there.background } : {}), ...rest, ...(there.backdrop ? { backdrop: there.backdrop } : {}) };
}
/** Films for the backdrop that something chosen later has taken the place of, by their job. */
const unwanted = new Set();
let resumed = false;

const reactNow = (parent, reaction) => (list, temp) => {
  const rest = list.filter((item) => !(item.kind === REACTION && item.mine && item.body?.parent === parent));
  return reaction ? [...rest, { id: temp, kind: REACTION, body: { parent, reaction }, mine: true, state: "open", createdAt: at() }] : rest;
};

/**
 * The shrine's changes (request 445 A5). Each shows on the shrine in the same frame and resolves at once
 * (with a temporary id); the core sends it behind, in order. A failure is undone and told (the
 * app's UndoNote), with a retry. The same change twice while it's on its way is one.
 */
export function useShrineActions({ core = defaultCore() } = {}) {
  const queryClient = useQueryClient();
  const o = overlayFor(core, queryClient);
  /** What the screen shows now (the work reads the real list: `o.base()`). */
  const items = () => queryClient.getQueryData(shrineKey) ?? [];
  const refresh = async () => {
    const fresh = await o.refresh().catch(() => null);
    if (fresh) queryClient.setQueryData(shrineKey, fresh);
    else await queryClient.invalidateQueries({ queryKey: shrineKey });
  };
  const batch = batchFor(core);
  /** A change for the partner's notice: `type` names its line (NOTIFICATIONS.md section 1). */
  const notice = (part, action, ref = null, type = null) => batch.add({ part, action, ref, type });

  /** One of my own "newest wins" items (hero, look, bio): edited forward, or made. */
  async function setOwn(kind, next) {
    const own = mineOf(o.base(), kind).sort((a, b) => (b.body?.setAt ?? 0) - (a.body?.setAt ?? 0));
    if (own[0]) {
      // What it was, read before the edit (a cache that updates in place would otherwise say "the same").
      const before = { ...(own[0].body ?? {}) };
      await core.edit(own[0].id, next);
      // Two of mine (two phones each made one): the older goes.
      for (const extra of own.slice(1)) await core.delete(extra.id).catch(() => {});
      return { id: own[0].id, before };
    }
    return { id: await core.send(kind, next), before: {} };
  }
  /** A media item of mine no longer named by anything: it goes. */
  async function dropPhoto(ref) {
    const id = itemOf(ref);
    if (!id) return;
    const stillNamed = o.base().some((item) => item.state === "open" && item.body && JSON.stringify(item.body).includes(ref));
    if (!stillNamed) await core.delete(id).catch(() => {});
  }
  /** Every film for the backdrop still on its way, but `clientId`: what was chosen last counts. */
  function letFilmsGo(clientId = null) {
    for (const job of filmJobs()) {
      if (job.clientId === clientId) continue;
      unwanted.add(job.clientId);
      letJobGo(job.clientId);
    }
  }
  /**
   * Their own film as the backdrop, in the app (round 13): the phone makes it small, seals it and puts it up by itself, also
   * while the app is closed (lib/ownFilm.js). It shows at once; the look names it once it's there. It waits beside the other
   * changes of the shrine, never in front of them.
   */
  function filmBackdrop({ clientId, pick, isThere = false, isShown = true }) {
    const setAt = now();
    const { font, colour, animation } = foldShrine(items(), { whose: "theirs" }).look;
    const withIt = (list, media, at = setAt) => ({ font, colour, animation, ...newestMine(list, SHRINE_LOOK)?.body, background: "custom", backdrop: { media, kind: "video" }, setAt: at });
    const itemRef = sendFilm(clientId, { pick, isThere });
    let ref = null;
    return o.act({
      what: "backdrop",
      failWords: "the video didn’t save",
      apply: (list, temp) => (!isShown || unwanted.has(clientId) ? list : setOwnNow(SHRINE_LOOK, withIt(list, stageUrl(pick)))(list, temp)),
      before: async () => (ref = await itemRef()),
      work: async () => {
        if (!ref) return null;
        if (unwanted.has(clientId)) {
          await core.delete(itemOf(ref)).catch(() => {});
          heardOf(clientId);
          return null;
        }
        const { id, before } = await setOwn(SHRINE_LOOK, withIt(o.base(), ref, now()));
        filmKept(clientId, pick, ref);
        if (before.backdrop?.media && before.backdrop.media !== ref) await o.refresh().then(() => dropPhoto(before.backdrop.media));
        notice("look", "changed", id, "background");
        return id;
      },
    });
  }
  /** One that was still on its way when the app was closed goes on, and the look hears of it. Once, as the app starts. */
  async function filmGoesOn() {
    if (resumed) return;
    resumed = true;
    await begin();
    const last = filmJobs().at(-1);
    if (!last) return;
    await o.refresh();
    // (The page's own first read may be ending at this moment: its answer, made before this, would be put over it.)
    for (let n = 0; n < 50 && queryClient.isFetching({ queryKey: shrineKey }); n += 1) await new Promise((r) => setTimeout(r, 40));
    letFilmsGo(last.clientId);
    // (It didn't go, and nobody has asked for it again since yesterday.)
    if (last.state === "failed" && now() - last.at > 86_400_000) return letJobGo(last.clientId);
    // (Gone already: there's nothing to show in between, only the look to write.)
    return filmBackdrop({ clientId: last.clientId, pick: filmWaiting(last), isThere: true, isShown: !last.id });
  }
  useEffect(() => void filmGoesOn().catch(() => {}), []); // eslint-disable-line react-hooks/exhaustive-deps
  /** A photo chosen on this phone, shown at once from the phone's own copy while it's sealed and sent. */
  const localPhoto = (file) => (file && typeof URL !== "undefined" && URL.createObjectURL ? URL.createObjectURL(file) : null);
  const letGo = (url) => url && setTimeout(() => URL.revokeObjectURL?.(url), 30_000);
  /**
   * A photo strip's photos, in their order: `shots`: `[{ file, size } or { ref }]`. `shown` is what the shrine shows
   * meanwhile, `send()` seals and sends the new ones and resolves with every ref; one that fails takes the
   * others that went up with it back.
   */
  function stripOf(shots) {
    const shown = shots.map((shot) => shot.ref ?? localPhoto(shot.file));
    return {
      shown,
      async send() {
        const refs = [];
        try {
          for (const shot of shots) refs.push(shot.ref ?? (await sendFile(shot.file, { body: {}, ...(shot.size ?? {}) })));
        } catch (error) {
          for (const [i, ref] of refs.entries()) if (!shots[i].ref) await core.delete(itemOf(ref)).catch(() => {});
          throw error;
        }
        shots.forEach((shot, i) => !shot.ref && letGo(shown[i]));
        return refs;
      },
    };
  }
  const mineById = (id) => items().find((item) => item.id === id && item.mine) ?? o.base().find((item) => item.id === id && item.mine);

  return {
    /**
     * A new hero photo (a File) in `frame`, or just a new frame or crop for the photo shown now. `crop`
     * (request 445 B1): where it sits, dragged and pinched; `focus` goes with it for older phones.
     */
    setHero({ file, photo, frame, focus, crop, size } = {}) {
      if (!file && !photo) return Promise.reject(new Error("Choose a photo first."));
      const placed = cleanCrop(crop, focus ?? "center");
      const where = { crop: placed, focus: focusOf(placed) };
      const shown = file ? localPhoto(file) : photo;
      const body = { photo: shown, frame, ...where, setAt: now() };
      return o.act({
        what: "photo",
        key: file ? null : keyOf(HERO, { photo, frame, ...where }),
        failWords: file ? "couldn’t save the photo, try again" : "that didn’t save",
        apply: setOwnNow(HERO, body),
        work: async () => {
          const ref = file ? await sendFile(file, { body: {}, ...(size ?? {}) }) : photo;
          letGo(file && shown);
          const { id, before } = await setOwn(HERO, { photo: ref, frame, ...where, setAt: body.setAt });
          if (before.photo && before.photo !== ref) await o.refresh().then(() => dropPhoto(before.photo));
          if (before.photo !== ref) notice("hero", "swapped", id, "photo");
          if (before.frame !== frame && before.photo) notice("hero", "framed", id, "frame");
          return id;
        },
      });
    },
    clearHero() {
      const body = { cleared: true, setAt: now() };
      return o.act({
        what: "photo-down",
        key: keyOf(HERO, { cleared: true }),
        apply: setOwnNow(HERO, body),
        work: async () => {
          const { id, before } = await setOwn(HERO, body);
          if (before.photo) await o.refresh().then(() => dropPhoto(before.photo));
          notice("hero", "cleared", id);
          return id;
        },
      });
    },
    setLook(look) {
      const elsewhere = "background" in look && look.background !== "custom";
      if (elsewhere) letFilmsGo();
      const current = foldShrine(items(), { whose: "theirs" }).look;
      const next = { background: current.background, font: current.font, colour: current.colour, animation: current.animation, effect: current.effect, ...(current.backdrop ? { backdrop: current.backdrop } : {}), ...look };
      // The line under the name and the words under that: written down only once they aren't the first ones.
      for (const key of ["nameLine", "story", "storyText"]) delete next[key];
      Object.assign(next, nameWords({ ...current, ...look }));
      if (!next.effect || next.effect === "plain") delete next.effect;
      if (!next.backdrop) delete next.backdrop;
      // The name as the designer writes it: plain letters only (lists/71: fancy letters are fonts).
      if ("name" in look) next.name = plainLetters(look.name ?? "").trim().slice(0, 40) || null;
      else if (current.name) next.name = current.name;
      if (!next.name) delete next.name;
      const whole = { ...next, setAt: now() };
      const body = elsewhere ? lookToSave(whole, o.base()) : whole;
      return o.act({
        what: "look",
        key: keyOf(SHRINE_LOOK, next),
        apply: setOwnNow(SHRINE_LOOK, body),
        work: async () => {
          const { id } = await setOwn(SHRINE_LOOK, lookToSave(body, o.base()));
          // The backdrop (its animation with it), and the names' font and colour: each its own line.
          const scenery = next.background !== current.background || next.animation !== current.animation;
          const name = next.font !== current.font || next.colour !== current.colour || (next.effect ?? "plain") !== (current.effect ?? "plain") || (next.name ?? null) !== (current.name ?? null) || keyOf("words", nameWords(next)) !== keyOf("words", nameWords(current));
          if (scenery) notice("look", "changed", id, "background");
          if (name) notice("look", "changed", id, "name");
          return id;
        },
      });
    },
    /** The caption under the portrait: its lines (one shows at a time), and a place and date. */
    setBio(lines, { place, date } = {}) {
      const clean = (Array.isArray(lines) ? lines : String(lines ?? "").split("\n"))
        .map((line) => plainLetters(String(line)).trim().slice(0, BIO_LINE_MAX))
        .filter(Boolean)
        .slice(0, BIO_LINES_MAX);
      const next = { lines: clean };
      const where = plainLetters(place ?? "").trim().slice(0, 60);
      if (where) next.place = where;
      if (typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)) next.date = date;
      const body = { ...next, setAt: now() };
      return o.act({
        what: "caption",
        key: keyOf(BIO, next),
        apply: setOwnNow(BIO, body),
        work: async () => {
          const { id } = await setOwn(BIO, body);
          notice("bio", "changed", id, "caption");
          return id;
        },
      });
    },
    /**
     * A pin: `{ type, text?, file?, url?, ref?, colour?, style?, sticker? }`, a photo strip's photos as `shots` (stripOf).
     * Counted past 12, never refused.
     */
    addPin({ file, size, shots = null, ...pin }) {
      const shown = file ? localPhoto(file) : pin.photo;
      const strip = shots ? stripOf(shots) : null;
      const words = { text: plainLetters(pin.text ?? ""), items: (pin.items ?? []).map((line) => plainLetters(String(line))) };
      const body = { ...cleanPin({ ...pin, ...words, photo: shown, ...(strip ? { photos: strip.shown } : {}) }), tilt: Math.round((Math.random() * 6 - 3) * 10) / 10, setAt: now() };
      for (const key of Object.keys(body)) if (body[key] === null || (Array.isArray(body[key]) && !body[key].length)) delete body[key];
      return o.act({
        what: "pin",
        // The same pin again while the first is on its way (the wishlist pinned seven times): one.
        key: file || strip ? null : keyOf(PIN, body),
        failWords: strip ? "couldn’t save the photos, try again" : file ? "couldn’t save the photo, try again" : "that didn’t pin",
        apply: addItem(PIN, body),
        work: async () => {
          const sent = { ...body };
          if (file) {
            sent.photo = await sendFile(file, { body: {}, ...(size ?? {}) });
            letGo(shown);
          }
          if (strip) sent.photos = await strip.send();
          const id = await core.send(PIN, sent);
          if (sent.board !== false) notice("pin", "added", id, pinType(sent, await knowsMore(core)));
          return id;
        },
      });
    },
    /** `shots`: a photo strip's photos as they should be now (stripOf); those left out go. */
    editPin(id, { shots = null, ...change }) {
      const pin = mineById(id);
      if (!pin) return Promise.reject(new Error("Only who pinned it can change it."));
      const strip = shots ? stripOf(shots) : null;
      const body = { ...pin.body, ...change, ...(strip ? { photos: strip.shown } : {}), setAt: now() };
      const before = photosOf(pin.body);
      return o.act({
        what: "pin-edit",
        key: strip ? null : `edit:${id}:${keyOf(PIN, body)}`,
        ...(strip ? { failWords: "couldn’t save the photos, try again" } : {}),
        apply: editItem(id, body),
        work: async (real) => {
          const sent = strip ? { ...body, photos: await strip.send() } : body;
          await core.edit(real(id), sent);
          const gone = strip ? before.filter((ref) => !sent.photos.includes(ref)) : [];
          if (gone.length) await o.refresh();
          for (const ref of gone) await dropPhoto(ref);
          if (change.board === true && pin.body?.board === false) notice("pin", "added", real(id), pinType(body, await knowsMore(core)));
          return real(id);
        },
      });
    },
    removePin(id) {
      const pin = mineById(id);
      if (!pin) return Promise.reject(new Error("Only who pinned it can take it down."));
      return o.act({
        what: "pin-down",
        key: `remove:${id}`,
        apply: dropItem(id),
        work: async (real) => {
          await core.delete(real(id));
          const photos = photosOf(pin.body);
          if (photos.length) await o.refresh();
          for (const ref of photos) await dropPhoto(ref);
          if (pin.body?.board !== false) notice("pin", "removed", real(id));
        },
      });
    },
    /**
     * Their own backdrop (request 445 B1): a photo or a short video, sealed like any photo, then the look
     * pointing at it. Shown at once from this phone's copy while it goes up.
     */
    setBackdrop({ file, kind, size } = {}) {
      if (!file) return Promise.reject(new Error("Choose a photo or a video first."));
      letFilmsGo();
      if (file.pick) return filmBackdrop({ clientId: crypto.randomUUID(), pick: file.pick });
      const shown = localPhoto(file);
      const current = foldShrine(items(), { whose: "theirs" }).look;
      const body = { background: "custom", font: current.font, colour: current.colour, animation: current.animation, ...(current.effect && current.effect !== "plain" ? { effect: current.effect } : {}), ...(current.name ? { name: current.name } : {}), ...nameWords(current), backdrop: { media: shown, kind }, setAt: now() };
      return o.act({
        what: "backdrop",
        failWords: kind === "video" ? "couldn’t save the video, try again" : "couldn’t save the photo, try again",
        apply: setOwnNow(SHRINE_LOOK, body),
        work: async () => {
          const ref = await sendFile(file, { body: {}, ...(size ?? {}) });
          letGo(shown);
          const { id, before } = await setOwn(SHRINE_LOOK, { ...body, backdrop: { media: ref, kind } });
          if (before.backdrop?.media && before.backdrop.media !== ref) await o.refresh().then(() => dropPhoto(before.backdrop.media));
          notice("look", "changed", id, "background");
          return id;
        },
      });
    },
    filmGoesOn,
    /** Which part of a song plays on the shrine (request 445 B1). */
    setSongClip(id, clip) {
      const song = mineById(id);
      if (!song) return Promise.reject(new Error("Only who added it can change it."));
      const body = { ...song.body, setAt: now() };
      if (clip) body.clip = clip;
      else delete body.clip;
      return o.act({
        what: "song-clip",
        key: `clip:${id}:${keyOf(SONG, body)}`,
        apply: editItem(id, body),
        work: async (real) => {
          await core.edit(real(id), body);
          return real(id);
        },
      });
    },
    /** The same song in the other services (round 4): `{ apple, spotify, youtube }`, any of them. */
    setSongLinks(id, links) {
      const song = mineById(id);
      if (!song) return Promise.reject(new Error("Only who added it can change it."));
      const body = { ...song.body, setAt: now() };
      if (links && Object.keys(links).length) body.links = links;
      else delete body.links;
      return o.act({
        what: "song-links",
        key: `links:${id}:${keyOf(SONG, body)}`,
        apply: editItem(id, body),
        work: async (real) => {
          await core.edit(real(id), body);
          return real(id);
        },
      });
    },
    /** A song (a looked-up link or a catalogue pick): the newest plays; more make the playlist. */
    addSong(song) {
      const body = { url: song.url, setAt: now() };
      for (const key of ["title", "artist", "cover", "preview", "catalogId", "duration", "clip", "links"]) if (song[key]) body[key] = song[key];
      return o.act({
        what: "song",
        key: keyOf(SONG, body),
        apply: addItem(SONG, body),
        work: async () => {
          const id = await core.send(SONG, body);
          notice("song", "changed", id, "song");
          return id;
        },
      });
    },
    removeSong(id) {
      return o.act({ what: "song-down", key: `remove:${id}`, apply: dropItem(id), work: (real) => core.delete(real(id)) });
    },
    /** A heart or one emoji on a notice or a pin (null takes it back). */
    react(parent, reaction) {
      return o.act({ what: "reaction", key: `react:${parent}:${reaction}`, apply: reactNow(parent, reaction), work: (real) => core.react(real(parent), reaction) });
    },
    comment(parent, text) {
      const words = String(text ?? "").trim().slice(0, COMMENT_MAX);
      if (!words) return Promise.resolve(null);
      const body = { parent, text: words };
      return o.act({ what: "comment", key: keyOf(COMMENT, body), apply: addItem(COMMENT, body), work: (real) => core.send(COMMENT, { parent: real(parent), text: words }) });
    },
    uncomment(id) {
      return o.act({ what: "comment-down", key: `remove:${id}`, apply: dropItem(id), work: (real) => core.delete(real(id)) });
    },
    /**
     * lists/72: light a candle in the partner's shrine. It flickers for 24 hours; the partner hears
     * at once ("{name} lit a candle for you", worded by their phone; the server sees a push).
     */
    lightCandle({ candle = "cream", slot, text = "" } = {}) {
      const words = noteOf(text);
      const body = { type: "note", ledge: "candle", candle, board: false, ...(words ? { text: words } : {}), ...placeOf(slot), setAt: now() };
      return o.act({
        what: "candle",
        apply: addItem(PIN, body),
        failWords: "the candle didn’t light",
        work: async () => {
          const id = await core.send(PIN, body);
          await core.send(NOTICE, { part: "pin", action: "lit", ref: id, type: "candle", ...(words && (await knowsMore(core)) ? { gift: candle, noted: true } : {}), setAt: now() });
          return id;
        },
      });
    },
    /** Leave an offering on the partner's ledge, with a few words if there are any. At once, too. */
    leaveOffering({ offering = "flower", text = "", spot = "ledge", slot } = {}) {
      const body = { type: "note", ledge: "offering", offering, board: false, ...(spot === "frame" ? { spot: "frame" } : {}), ...placeOf(slot), setAt: now() };
      const words = noteOf(text);
      if (words) body.text = words;
      return o.act({
        what: "offering",
        key: words ? keyOf(PIN, body) : null,
        apply: addItem(PIN, body),
        failWords: "that didn’t reach the ledge",
        work: async () => {
          const id = await core.send(PIN, body);
          await core.send(NOTICE, { part: "pin", action: "left", ref: id, type: "offering", ...(words && (await knowsMore(core)) ? { gift: offering, noted: true } : {}), setAt: now() });
          return id;
        },
      });
    },
    /** The note with a thing one left: written later, changed, or taken off (""). `since` keeps when it was left. */
    async noteThing(id, text, since) {
      const before = mineById(id)?.body;
      const words = noteOf(text);
      const done = await this.editPin(id, { text: words, since });
      // The first words on something they've seen already: they hear of it, once. (Never the words themselves.)
      if (words && before && !before.text && (await knowsMore(core))) {
        await o.settled();
        const ref = mineById(id)?.id ?? id;
        await core.send(NOTICE, { part: "pin", action: "noted", ref, type: before.ledge === "candle" ? "candle" : "offering", gift: before.candle ?? before.offering, noted: true, setAt: now() }).catch(() => {});
      }
      return done;
    },
    /** On one's own shrine: a heart back on a candle (thank you) or an offering (accepted). */
    thank(id, on = true) {
      const reaction = on ? "heart" : null;
      return o.act({ what: "thanks", key: `react:${id}:${reaction}`, apply: reactNow(id, reaction), work: (real) => core.react(real(id), reaction) });
    },
    /** On one's own shrine: a wish of one's own on the wishlist (no notice: it's theirs to tick). */
    addWish(text) {
      const words = plainLetters(String(text ?? "")).trim().slice(0, 140);
      if (!words) return Promise.resolve(null);
      const body = { type: "note", about: WISH, text: words, board: false, setAt: now() };
      return o.act({ what: "wish", key: keyOf(PIN, body), apply: addItem(PIN, body), work: () => core.send(PIN, body) });
    },
    /**
     * On one's own shrine: a coupon torn out of the partner's book (round 3): a small pin of one's own that says which.
     * Once and for good, as with paper. (They hear that one was used, from 1.0 (21) on; not which.)
     */
    useCoupon(pinId, index) {
      const pin = items().find((item) => item.id === pinId) ?? o.base().find((item) => item.id === pinId);
      const words = cleanPin(pin?.body).items[index];
      if (!pin || pin.mine || !words) return Promise.reject(new Error("That coupon isn’t there any more."));
      const body = { type: "note", about: USED, ref: pinId, index, items: [words], board: false, setAt: now() };
      return o.act({ what: "coupon", key: `used:${pinId}:${index}`, apply: addItem(PIN, body), failWords: "the coupon didn’t tear, try again", work: async (real) => {
        const id = await core.send(PIN, { ...body, ref: real(pinId) });
        if (await knowsMore(core)) await core.send(NOTICE, { part: "pin", action: "used", type: "coupon", ref: real(pinId), setAt: now() }).catch(() => {});
        return id;
      } });
    },
    /** In the partner's shrine: tick (or untick) one of their wishes, a ✓ of the designer's on it. */
    tickWish(id, on = true) {
      const reaction = on ? TICK : null;
      return o.act({ what: "tick", key: `react:${id}:${reaction}`, apply: reactNow(id, reaction), work: (real) => core.react(real(id), reaction) });
    },
    /** A line of one of the designer's own lists ticked or not (the cheer-up list, the wishlist). */
    tickLine(id, index, on = true) {
      const pin = mineById(id);
      if (!pin) return Promise.reject(new Error("Only who pinned it can tick it."));
      const done = new Set(pin.body?.done ?? []);
      if (on) done.add(index);
      else done.delete(index);
      const body = { ...pin.body, done: [...done].sort((a, b) => a - b), setAt: now() };
      return o.act({ what: "tick-line", key: `line:${id}:${index}:${on}`, apply: editItem(id, body), work: (real) => core.edit(real(id), body) });
    },
    refresh,
    /** Once everything asked for so far has reached the core (the tests, and a flush before leaving). */
    settled: () => o.settled(),
  };
}
