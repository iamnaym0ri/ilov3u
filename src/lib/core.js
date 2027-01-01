// The Rust core (docs/design/ENCRYPTION.md §10) for the page: one interface, whatever runs it.
// Inside the iPhone app that's CorePlugin (ios/App/App/CorePlugin.swift) over Ilov3uCore.framework;
// on the website the same core built for WebAssembly comes later, behind this same interface.
// Until then `coreAvailable()` is false there and every call rejects with code "unavailable".
//
// What crosses here is content and status only: items, the safety code, and the opaque pairing and
// linking payloads (base64), which go through the server's /invites and /devices/link routes. No key
// ever does: the keys stay in the Keychain, and the recovery code is shown by the phone itself. Only
// the invite link (its secret in the fragment) and the linking QR code travel between people and
// phones themselves.
//
//   const core = defaultCore();
//   await core.connect({ apiBase: apiUrl(""), token: appToken(), deviceId: sessionDevice() });
//   await core.start(user.id);
//   const id = await core.send("note", { text: "hi" });
//   const item = await core.open(id);   // { id, version, kind, body, files, teaser, state, mine, ... }
import { Capacitor, registerPlugin } from "@capacitor/core";
import { createItemMemory } from "./itemMemory.js";

export class CoreError extends Error {
  constructor(code, message) {
    super(message || code);
    this.code = code;
  }
}

/**
 * An item's states: open, waiting (fetching or the key hasn't come), held (visible_at), deleted,
 * viewed, and hidden (the partner's item, hidden on this person's phones only; phase 5a).
 */
export const ITEM_STATES = ["open", "waiting", "held", "deleted", "viewed", "hidden"];

/** distance()'s `sky`: on since the owner's yes to its privacy words (request 509); off, Us uses the time zone's own city. */
const SKY = true;

/** Too many to be read whole: the chat goes in pages. */
const WIDE = new Set(["chat", "signal"]);
/** After these the store is another person's or another space's, or empty: nothing from before counts. */
const ANOTHER_STORE = new Set(["wipe", "linkFinish", "restore", "restoreTyped", "startOver", "signOut", "leave", "reopen"]);

const unavailable = new Proxy({}, { get: () => () => Promise.reject(new CoreError("unavailable", "The core isn't available here yet")) });

let plugin = null;
const nativeAvailable = () => Capacitor.isNativePlatform() && Capacitor.isPluginAvailable("AppCore");

/** True when this build can run the core (the iPhone app now; the website once the wasm core lands). */
export const coreAvailable = () => nativeAvailable();

const toBase64 = (text) => btoa(String.fromCharCode(...new TextEncoder().encode(text)));
const fromBase64 = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));
// The app's own API calls: lib/api.js hands its `api` over when it loads (setAppRequest), so this
// file never imports it (the core's tests run without it, and a dynamic import of a module the app
// loads anyway only made the build warn; phase 6a). The app loads api.js before anything pairs.
let appRequest = null;
/** lib/api.js's `api`, for the server calls pairing and linking make. */
export const setAppRequest = (request) => {
  appRequest = request;
};
const appApi = (path, options) => (appRequest ? appRequest(path, options) : Promise.reject(new CoreError("unavailable", "The app's connection isn't ready yet")));

/**
 * The interface over `backend` (an object with CorePlugin's methods); tests pass their own, and
 * their own `request` (lib/api.js's `api` by default) for the server calls pairing and linking make.
 */
export function createCore(backend, { request = appApi } = {}) {
  const call = async (method, args = {}) => {
    try {
      return await backend[method](args);
    } catch (error) {
      throw error instanceof CoreError ? error : new CoreError(error?.code || "core", error?.message);
    } finally {
      if (ANOTHER_STORE.has(method)) memory.forget();
    }
  };
  const status = (s) => s && { ...s, epoch: s.epoch ?? null, startOverReauth: Boolean(s.startOverReauth) };
  const parse = (text) => (typeof text === "string" ? JSON.parse(text) : (text ?? null));
  // One sync at a time for the whole app (phase 5a): whoever asks shares whichever is running or
  // just finished. `fresh` (a poll, a pull to refresh) always gets one that started after it asked,
  // and so does `app` (opening, coming back: request 470), whose answer also carries what the page
  // itself asks then (the server's lib/comingBack.js) as `app`.
  let running = null;
  let queued = null;
  let queuedApp = false;
  let known = null;
  let lastAt = 0;
  let last = null;
  const runSync = (app = false) => {
    running = call("sync", app ? { app: true } : {})
      .then(status)
      .then((s) => {
        lastAt = Date.now();
        const { app: _app, ...rest } = s ?? {}; // eslint-disable-line no-unused-vars
        last = s && rest;
        return s;
      })
      .finally(() => {
        running = null;
      });
    return running;
  };
  // The app's own news (CorePlugin `tell`): called with each until the returned function is.
  const listen = (event, fn) => {
    let handle = null;
    let off = false;
    Promise.resolve()
      .then(() => backend.addListener?.(event, fn))
      .then((added) => {
        if (off) added?.remove?.();
        else handle = added;
      })
      .catch(() => {});
    return () => {
      off = true;
      handle?.remove?.();
    };
  };
  // What the core already said, by kind (lib/itemMemory.js, round 12). It hears the store's news before any screen does: one
  // listener for the whole app, which passes them on.
  const readItems = async (filter) => (await call("items", filter)).items ?? [];
  const openOne = async (id) => (await call("open", { id })).item ?? null;
  const told = new Set();
  let hearing = null;
  const hear = () => {
    hearing ??= Promise.resolve()
      .then(() =>
        backend.addListener("changed", (raw) => {
          const news = { all: Boolean(raw?.all), ids: raw?.ids ?? [], kinds: raw?.kinds ?? [] };
          memory.hear(news);
          for (const fn of [...told]) {
            try {
              fn(news);
            } catch (error) {
              console.error(error);
            }
          }
        }),
      )
      .then((handle) => Boolean(handle), () => false);
    return hearing;
  };
  const memory = createItemMemory({ read: readItems, open: openOne, ready: hear, catchUp: () => (running ? running.catch(() => {}).then(() => runSync()) : runSync()) });
  globalThis.window?.addEventListener?.("ilov3u:locked", memory.forget);
  // A write of this page's own: whoever reads next sees it, whether or not its news came round yet.
  const wrote = async (work, kinds, how) => {
    const made = await work;
    memory.wrote(typeof made === "string" ? made : made?.id, kinds, how);
    return made;
  };
  return {
    /** The API root, the session's access token and its device; again whenever the token is refreshed. */
    connect: ({ apiBase, token, deviceId }) => call("configure", { apiBase, token, ...(deviceId ? { deviceId } : {}) }),
    /**
     * This device signed in as `accountId` (a user id): the first time, keys are made and the device
     * registered. `mayCreate: false` for an account whose keys exist elsewhere: a phone without them
     * then rejects "needs_restore" (the recovery code, or another of the person's devices).
     */
    start: async (accountId, { mayCreate = true } = {}) => status(await call("start", { accountId, mayCreate })),
    /** Whether this phone holds the account's keys. */
    hasKeys: async (accountId) => Boolean((await call("hasKeys", { accountId })).keys),
    /** Erases this phone's store (signing out); with `accountId`, that account's keys too (deleting it). */
    wipe: ({ accountId } = {}) => call("wipe", accountId ? { accountId } : {}),
    status: async () => status(await call("status")),
    /**
     * Whether this phone's core has a newer thing, by name: `await core.knows("pin-kinds")` (the seven pins, a
     * used coupon, and notes with gifts and candles; build 21). False on an older build, and where there's no core.
     */
    knows: async (what) => {
      known ??= call("knows").then((answer) => answer?.knows ?? [], () => []);
      return (await known).includes(what);
    },
    /** A fresh leaf for this phone in the space's group (an MLS Update commit); the status after it. */
    updateKeys: async () => status(await call("updateKeys")),
    /**
     * One catch-up: the inbox, item changes and anything waiting, in one request. Shared: one running
     * (or done within the last 2 s) answers everyone; `fresh` waits for one that starts after the ask.
     * `app`: with what the page asks when it opens or comes back, as the status's `app`.
     */
    sync: ({ fresh = false, app = false } = {}) => {
      if (running) {
        if (!fresh && !app) return running;
        queuedApp ||= app;
        queued ??= running
          .catch(() => {})
          .then(() => {
            const withApp = queuedApp;
            queued = null;
            queuedApp = false;
            return runSync(withApp);
          });
        return queued;
      }
      if (!fresh && !app && last && Date.now() - lastAt < 2000) return Promise.resolve(last);
      return runSync(app);
    },

    // The phone first (request 470; CorePlugin and ios/Core CoreTraffic.swift). Reads and writes
    // answer from the phone's own store; what goes out and what comes in is the app's, behind them.
    /**
     * A live event's data as it was heard ("sync", lib/live.js): the store has it once this
     * resolves ({ applied, waits, gap }); a gap is caught up by the app itself.
     */
    live: (event) => call("live", { event: event ?? {} }),
    /** What changed in the store: `fn({ all, ids, kinds })`; a kind is "" for an item not opened yet. */
    onChanged: (fn) => {
      const one = (news) => fn(news); // (each its own, should the same function listen twice)
      told.add(one);
      hear();
      return () => told.delete(one);
    },
    /** This person's items still on their way, each time that changes: `fn([{ id, failed }])`. */
    onSending: (fn) => listen("sending", (news) => fn(news?.items ?? [])),
    /** The same list now. */
    sending: async () => (await call("sending")).items ?? [],
    /** "Try again" for an item that didn't go, or (without an id) for everything that waits. */
    sendAgain: (id) => call("sendAgain", id ? { id } : {}),

    /**
     * Seals an item into the store and sends it: resolves with its id as soon as this phone has it
     * (request 470; `onSending` says when it's gone). `visibleAt` is a Date or seconds since 1970.
     * `uploads`: files already sealed and uploaded with `upload` (phase 5a): the item names them
     * itself (a chat photo, an album, a voice note), and the app adds their references.
     */
    send: async (kind, body, { visibleAt, viewOnce = false, uploads } = {}) => {
      const at = visibleAt instanceof Date ? Math.floor(visibleAt.getTime() / 1000) : visibleAt;
      const { id } = await wrote(call("send", { kind, body, viewOnce, ...(at != null ? { visibleAt: at } : {}), ...(uploads?.length ? { uploads } : {}) }), [kind]);
      return id;
    },
    open: openOne,
    /** The same for what's only shown (a kept memory, the jar's next note): from this page's memory when it's known already. */
    known: (id) => memory.known(id),
    /** The few among the chat's messages that `wanted` picks, read back as far as needed and only once: { read(want) }. */
    trail: (kind, wanted) => memory.trail(kind, wanted),
    /** What the news named (`ids`, of `kinds`), as it is now: Map(id → item, or null when it's gone). */
    named: (ids, kinds) => memory.named(ids, kinds),
    /**
     * The items a screen shows, in the order this phone learned them (phase 4c: read through a
     * per-kind index, so a screen opens only its own kinds). `kinds`: left out for all; `since`: a
     * Date or seconds, only items changed at or after it; `limit`: the last ones learned. Whole kinds come from what
     * the core said before and what changed since (lib/itemMemory.js); the newest messages too (the older ones are always asked for).
     */
    items: async ({ kinds, since, limit, before } = {}) => {
      const at = since instanceof Date ? Math.floor(since.getTime() / 1000) : since;
      // `before` (phase 5a): only items learned before that place (an item's `place`): the page before.
      const filter = { ...(kinds?.length ? { kinds } : {}), ...(at != null ? { since: at } : {}), ...(limit != null ? { limit } : {}), ...(before != null ? { before } : {}) };
      if (Object.keys(filter).length === 1 && filter.kinds && !filter.kinds.some((kind) => WIDE.has(kind))) return memory.get(filter.kinds);
      if (Object.keys(filter).length === 2 && filter.limit && filter.kinds?.every((kind) => WIDE.has(kind) || kind === "mood")) return memory.last(filter.kinds, filter.limit);
      return readItems(filter);
    },
    /**
     * A new version of one of this person's items. `visibleAt` (a Date or seconds) moves its
     * release time; 0 or a past time releases it now ("skip the wait"); left out, it stays.
     */
    edit: (id, body, { visibleAt } = {}) => {
      const at = visibleAt instanceof Date ? Math.floor(visibleAt.getTime() / 1000) : visibleAt;
      return call("edit", { id, body, ...(at != null ? { visibleAt: at } : {}) }).finally(() => memory.wrote(id));
    },
    /** Deletes one of this person's items for both of them, with its reactions and opened marks. */
    delete: (id) => call("delete", { id }).finally(() => memory.wrote(id, null, { family: true })),
    markViewed: (id) => call("markViewed", { id }).finally(() => memory.wrote(id, null, { family: true })),
    /** A heart or one emoji on an item (null takes it back): its own small item. Resolves with its id. */
    react: async (parent, reaction) => {
      const { id } = await wrote(call("react", { parent, ...(reaction ? { reaction } : {}) }), ["reaction"]);
      memory.wrote(parent, null, { family: true }); // (one taken back has no id to go by)
      return id ?? null;
    },
    /** Marks the partner's item opened, once (the writer sees it was read). */
    markOpened: async (parent) => (await wrote(call("markOpened", { parent }), ["opened"])).id ?? null,

    // The chat (phase 5a; ilov3u-core items.rs).
    /** Hides the partner's item on this person's phones only ("hide for me"); its children go too. */
    hide: (id) => call("hide", { id }).finally(() => memory.wrote(id, null, { family: true })),
    /** Read through `through` (an item id): this person's read receipt, moved forward only. Its id, or null. */
    markRead: async (through) => (await wrote(call("markRead", { through }), ["read"])).id ?? null,
    /** Keeps `parent` in our memories (`keep` false lets it go): the memory's id, or null. */
    remember: async (parent, keep = true) => {
      const { id } = await wrote(call("remember", { parent, keep: Boolean(keep) }), ["memory"]);
      memory.wrote(parent, null, { family: true });
      return id ?? null;
    },
    /** How the partner's item reads as a notification: { title, subtitle, body, category, picture, locked }, or null when it would have been none. */
    words: async (id) => (await call("words", { id })).words ?? null,
    /** The partner's chat messages and signals since this person's read receipt (99 at most). */
    unread: async () => (await call("unread")).count ?? 0,
    /** The icon's badge on `day` (YYYY-MM-DD): unread chat, unopened notes and letters. */
    badge: async (day) => (await call("badge", { day })).count ?? 0,

    // Distance and stats (phase 5c; ilov3u-core location.rs and stats.rs).
    /** This device's reduced-accuracy location `{ lat, lon }`: rounded, sealed, the server's one row replaced. */
    shareLocation: ({ lat, lon }) => call("shareLocation", { lat, lon }),
    /** Fetches the partner's newest locations. */
    refreshLocations: () => call("refreshLocations"),
    /** Distance turned off: this person's locations go, here and on the server. */
    forgetLocations: () => call("forgetLocations"),
    /**
     * { mine, theirs, km, sky, mineAt, theirsAt }: km, and `sky` ({ mine: { lat, lon }, theirs: { lat, lon } }
     * in whole degrees, to colour each side by its sunrise and sunset; never shown as a place), once both
     * have distance on and a location from the last day; null until then. `sky` is null while SKY is off.
     */
    distance: async () => {
      const state = parse((await call("distance")).distance);
      return state && !SKY ? { ...state, sky: null } : state;
    },
    /** The counts on `today` (YYYY-MM-DD, this phone's) at `offsetMinutes` from UTC (crate::stats). */
    stats: async (today, offsetMinutes) => parse((await call("stats", { today, offsetMinutes })).stats),
    /** { policy: "off" | "on", blur } for one of the item's files (phase 6b, src/lib/sensitive.js). */
    mediaSensitivity: async ({ item, role = "full", part = 0 }) => {
      const answer = await call("mediaSensitivity", { item, role, part });
      return { policy: answer?.policy === "on" ? "on" : "off", blur: Boolean(answer?.blur) };
    },

    // The jar (ilov3u-core items.rs): this person's own, filled by their partner; the draw happens here.
    /** What the next pull would bring: { noteId, fresh, revisited }, or null for an empty jar. */
    jarPeek: async ({ feeling = null, energy = 2 } = {}) => parse((await call("jarPeek", { energy, ...(feeling ? { feeling } : {}) })).peek),
    /** { total, fresh, pulled, daily, last } on `day` (YYYY-MM-DD, this person's). */
    jarSummary: async (day) => parse((await call("jarSummary", { day })).summary),
    /** Takes a note out (idempotent by `requestId`): { id, noteId, ordinal, fresh, revisited, at, openedId? }, or null. */
    jarPull: async ({ requestId, day, feeling = null, energy = 2, prefer = null }) =>
      call("jarPull", { requestId, day, energy, ...(feeling ? { feeling } : {}), ...(prefer ? { prefer } : {}) }).then(({ pull }) => {
        const made = parse(pull);
        memory.wrote(made?.openedId, ["opened"]);
        return made;
      }),
    /** The pulls, newest first: { items, next }. */
    jarHistory: async ({ before = null, savedOnly = false } = {}) => parse((await call("jarHistory", { savedOnly, ...(before != null ? { before } : {}) })).history),
    jarKeep: async (pullId, saved) => parse((await call("jarKeep", { pullId, saved: Boolean(saved) })).pull),

    // Pairing (ACCOUNTS.md §3): createInvite (A) → openInvite, acceptInvite (B) → finishPairing (A).
    /** A: makes the invite, sends it up (POST /invites) and resolves with the link to send and when it expires. `card` is { name, … }. */
    createInvite: async (card) => {
      const made = await call("invite", { card: toBase64(JSON.stringify(card)) });
      const posted = await request("/invites", { method: "POST", body: { id: made.inviteId, card: made.card, offer: made.offer } });
      return { link: made.link, inviteId: made.inviteId, expiresAt: posted?.expiresAt ?? null };
    },
    /** B: what a link holds: the inviter's card, opened here, and the offer to accept. */
    openInvite: async (link) => {
      const { inviteId } = await call("inviteIdOf", { link });
      const found = await request(`/invites/${inviteId}`);
      const { card } = await call("openInviteCard", { link, card: found.card });
      return { inviteId, card: JSON.parse(fromBase64(card)), offer: found.offer, expiresAt: found.expiresAt };
    },
    /** B: checks the offer, pins A's account key and accepts (POST /invites/:id/accept): the space exists after this. */
    acceptInvite: async (link, { inviteId, offer }) => {
      const { reply } = await call("acceptInvite", { link, offer });
      return request(`/invites/${inviteId}/accept`, { method: "POST", body: { reply } });
    },
    /** A: once B has accepted (GET /space carries the reply), checks it and founds the group; null while waiting. */
    finishPairing: async () => {
      const { pairing } = await request("/space");
      return pairing?.reply ? status(await call("finishPairing", { reply: pairing.reply })) : null;
    },
    // Linking another device of the same account: the old one shows a QR code; the reply and the
    // sealed keys go through /devices/link/:id. Then addDevice on the old one.
    /** The old device: the QR code (base64) to show; the channel is open once this resolves. */
    linkOffer: async () => {
      const { qr } = await call("linkOffer");
      const { offerId } = await call("linkOfferId", { qr });
      await request("/devices/link", { method: "POST", body: { id: offerId } });
      return { qr, offerId };
    },
    /** The new device, after scanning: leaves its reply. */
    linkAccept: async (qr) => {
      const { offerId } = await call("linkOfferId", { qr });
      const { reply } = await call("linkAccept", { qr });
      await request(`/devices/link/${offerId}/reply`, { method: "PUT", body: { reply } });
      return { offerId };
    },
    /** The old device: seals the keys to the reply once it's there; false while waiting. */
    linkSendKeys: async (offerId) => {
      const channel = await request(`/devices/link/${offerId}`);
      if (!channel.reply) return false;
      const { sealed } = await call("linkSendKeys", { reply: channel.reply });
      await request(`/devices/link/${offerId}/keys`, { method: "PUT", body: { sealedKeys: sealed } });
      return true;
    },
    /** The new device: takes the account once the keys are there; null while waiting. */
    linkFinish: async (offerId) => {
      const channel = await request(`/devices/link/${offerId}`);
      if (!channel.sealedKeys) return null;
      const done = status(await call("linkFinish", { sealed: channel.sealedKeys }));
      await request(`/devices/link/${offerId}`, { method: "DELETE" }).catch(() => {});
      return done;
    },
    addDevice: async (deviceId) => status(await call("addDevice", { deviceId })),
    removeDevice: async (deviceId) => status(await call("removeDevice", { deviceId })),
    devices: async () => (await call("devices")).devices ?? [],

    safetyCode: async () => (await call("safetyCode")).code,
    safetyQr: async () => (await call("safetyQr")).qr,
    /** { result: "match" } or { result: "mismatch", theirKey, myKey }. */
    verifyScan: (qr) => call("verifyScan", { qr }),

    /** Makes the recovery code and shows it natively; kept in iCloud Keychain unless `keepMyself`. */
    setUpRecovery: ({ keepMyself = false } = {}) => call("setUpRecovery", { keepMyself }),
    showRecoveryCode: () => call("showRecoveryCode"),
    /** No old device: the code in iCloud Keychain brings this device back with the history. */
    restore: async (accountId) => status(await call("restore", { accountId })),
    /**
     * The same with a code the person types: into the app's own sheet, never this page (QC F7).
     * Rejects "cancelled" when they close it.
     */
    restoreTyped: async (accountId) => status(await call("restoreTyped", { accountId })),
    /**
     * No recovery code and no old device (ENCRYPTION.md §4): new keys on this phone. The partner
     * brings the space back once the two have checked each other's safety codes again; until then
     * the status says `restoring` and `safetyChanged`.
     */
    startOver: async (accountId) => status(await call("startOver", { accountId })),
    /** The partner started over and their new safety code was checked here (`canHelpRestore`). */
    helpRestore: async () => status(await call("helpRestore")),
    /** What this person calls their partner, for notification titles (stays on the phone). */
    setPartnerName: (name) => call("setPartnerName", { name: String(name ?? "") }),
    /**
     * The partner's picture for their notifications (N1): the card's `data:` address, or null
     * when they removed it. The app keeps a small copy in the App Group; nothing is sent.
     */
    setPartnerPhoto: (picture) => call("setPartnerPhoto", { picture: typeof picture === "string" ? picture : null }),
    /** The partner is gone from this phone: their picture's copy and what iOS was given go. */
    forgetPartner: () => call("forgetPartner"),
    /** Locked notifications: "something new ♡" and neutral widgets, whatever arrives. */
    setLockedNotifications: async (locked) => Boolean((await call("setLockedNotifications", { locked: Boolean(locked) })).locked),
    /** What the notification extension showed lately, and how the last push went (no content). */
    notified: async () => (await call("notified")) ?? { items: [] },
    signOut: () => call("signOut"),
    /** Leaves the space for both (ENCRYPTION.md §8); `block` stops the partner inviting again. */
    leave: async ({ block = false } = {}) => status(await call("leave", { block })),
    /** After the partner accepted a reopen: this device founds the new group. */
    reopen: async () => status(await call("reopen")),
    widgetSnapshot: async () => (await call("widgetSnapshot")).snapshot ?? null,

    // Sealed files (lib/media.js): the page hands a file over in pieces; the app seals, uploads and
    // sends it. No key comes back: items list their files as { object, role, mime, … } only.
    /** A staging file for one upload: its id. */
    mediaStage: async () => (await call("mediaStage")).stage,
    /** One piece (base64) more of it. */
    mediaAppend: (stage, data) => call("mediaAppend", { stage, data }),
    mediaDiscard: (stage) => call("mediaDiscard", { stage }),
    /** Seals, uploads and sends it (with a thumbnail for a picture or video): the item's id. */
    sendMedia: async (stage, { kind = "media", body = {}, mime, width, height, duration, viewOnce = false, visibleAt } = {}) => {
      const at = visibleAt instanceof Date ? Math.floor(visibleAt.getTime() / 1000) : visibleAt;
      const { id } = await wrote(call("sendMedia", { stage, kind, body, mime, viewOnce, ...(width ? { width } : {}), ...(height ? { height } : {}), ...(duration ? { duration } : {}), ...(at != null ? { visibleAt: at } : {}) }), [kind]);
      return id;
    },
    /**
     * Seals and uploads a staged file now, outside the core's queue (phase 5a): nothing is sent
     * until an item names it (`send(kind, body, { uploads })`). `part` places it in a message (an
     * album's photo, a voice note); `role` is "full" (a thumbnail of a picture, or a video's first
     * frame, comes with it as "thumb") or "thumb" for a poster the page made. Resolves with
     * `{ upload, files }`: the upload's id and its files as the page may know them (no key).
     */
    upload: async (stage, { mime, width, height, duration, part = 0, role = "full", thumbEdge } = {}) =>
      call("mediaUpload", { stage, mime, part, role, ...(width ? { width } : {}), ...(height ? { height } : {}), ...(duration ? { duration } : {}), ...(thumbEdge ? { thumbEdge } : {}) }),
    /** Lets go of an upload no item will name (the server sweeps its file within a day). */
    uploadDiscard: (upload) => call("mediaUploadDiscard", { upload }),
    /** Forgets this phone's opened copies of an item's files (a view-once photo once seen). */
    mediaForget: (id) => call("mediaForget", { id }),
    /**
     * The Love note widgets (requests 491, 503): after the store changed, this person's own screenshots
     * are kept sealed for them, and they draw again when what they show changed.
     */
    loveNote: () => call("loveNote"),
    /**
     * Drawings on this person's screen (request 503): the switch, set with `on`: { on: true | false |
     * null (never touched: a yes), live: iOS allows Live Activities, wallpaper: a photo was chosen }.
     */
    drawnPrefs: ({ on } = {}) => call("drawnPrefs", typeof on === "boolean" ? { on } : {}),
    /** The drawing `id` was wiped off (without it: all so far): it leaves the lock screen, and stays in the sketchbook. */
    drawnWiped: ({ id } = {}) => call("drawnWiped", id ? { id } : {}),
    /** The photo behind the widget that lies on the wallpaper ("home": of that screen), a staged JPEG kept on this phone only; null lets it go. `which`: "lock" | "home", else both. */
    wallpaperPhoto: ({ stage, which } = {}) => call("wallpaperPhoto", { ...(stage ? { stage } : {}), ...(which ? { which } : {}) }),
    /**
     * Build 22: what this phone lets through: { ios: 27, card: "none" | "off" | "wait" | "on",
     * shortcut: "none" | "off" | "on", ranAt: ms or null, widget: bool }.
     */
    screenDoors: () => call("screenDoors"),
    /** Build 22: one of their drawings on this person's screen again: { lock, wall, widget }, what took it. */
    putOnMyScreen: ({ id }) => call("putOnMyScreen", { id }),
    /**
     * lists/100 A7: everything this phone has opened as one zip, with its photos, videos and voice
     * notes, made natively and offered in the share sheet. Resolves `{ completed, files, missing }`.
     */
    exportOpened: () => call("exportOpened"),
    /**
     * A report (ACCOUNTS.md §6): the chosen items' keys and content are sealed on the phone to the
     * moderation key (`publicKey`, base64url); resolves with the sealed bytes (base64) for POST /reports.
     */
    // The sealed report, and the object ids of the items' files the phone sealed again for it and
    // uploaded (phase 6a), for POST /reports.
    sealReport: async ({ publicKey, reportedId, reason, note, itemIds = [] }) => {
      const { sealed, files = [] } = await call("sealReport", { publicKey, reportedId, reason, itemIds, ...(note ? { note } : {}) });
      return { sealed, files };
    },
  };
}

/**
 * lists/83: the limits the lock screen's own buttons keep ("light one back": one candle a day without
 * plus), told to the app's native side. Only while limits are on; nothing to tell otherwise.
 */
export async function tellNativeLimits({ on = false, plus = false, candleDay = undefined } = {}) {
  if (!nativeAvailable()) return;
  plugin ??= registerPlugin("AppCore");
  await plugin.setLimits({ on: Boolean(on), plus: Boolean(plus), ...(candleDay ? { candleDay } : {}) }).catch(() => {});
}

let shared = null;
/** The app's core: the plugin inside the iPhone app, otherwise one that rejects "unavailable". */
export function defaultCore() {
  if (!shared) {
    if (nativeAvailable()) plugin ??= registerPlugin("AppCore");
    shared = createCore(plugin ?? unavailable);
  }
  return shared;
}
