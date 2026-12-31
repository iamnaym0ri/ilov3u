// The account's life on this device (ACCOUNTS.md sections 2, 3, 5–8): the core started for the
// signed-in person, the name and picture they show their partner, signing out, leaving, reopening
// and deleting. The screens are src/world/onboarding/ and src/world/me/AccountScreens.jsx.
//
// What each one wipes on this device:
// - signing out (signOutHere): nothing. The session is set aside and the core's store stays, locked,
//   and opens again at this person's next sign-in here. (On the web, without the core, all of it goes.)
// - removed from another device, or paused with --erase (lib/session.js): this person's own store goes;
// - leaving: the user-named stores. The core keeps what was opened, read-only (ACCOUNTS.md section 7:
//   "each of you keeps what's on your own phone"); a reopen within 7 days carries on from it, and
//   "Delete what's on this phone" (Your data) erases it;
// - deleting the account: everything, the account keys too.
import { useMemo, useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { accessExpiring, api, apiUrl, appToken, forgetKeptSession, forgetLastSignIn, onSessionTokens, refresh, sessionDevice, sessionTokens, setSessionTokens } from "./api.js";
import { coreAvailable, defaultCore } from "./core.js";
import { deviceUser, localStore, wipeDeviceUser } from "./deviceUser.js";
import { keepExtensionKey } from "./auth.js";
import { keptForSomeoneElse } from "./keptStore.js";
import { keptCurrent, keptFirst, staleAfter } from "./firstFrame.js";
import { fromStore } from "./fromStore.js";
import { CARD, CARD_SENT, cardIn, cardIsWhole, keepCard, knowsCard, takeSealedCard } from "./ownCard.js";
import { cleanBirthday } from "../../shared/birthday.js";
import { cleanNameLook } from "../../shared/nameLook.js";
import { dressed, usePageTitle } from "./pageTitle.js";

export const accountKey = ["account"];
export const spaceLifeKey = ["space-life"];
/** The core's own state (`status()`). (["core", "status"] is this person's settings, lib/days.js: under one name each took the other's place.) */
export const coreStateKey = ["core", "state"];

// In a space the app opens with what this phone last heard (lib/firstFrame.js), and the one catch-up
// keeps both current (lib/comeBack.js).
const readAccount = keptFirst("account", () => api("/account"));
const readSpaceLife = keptFirst("space-life", () => api("/space"));

/** GET /account: time zone, quiet hours, the age answer, how one signs in, whether keys exist. */
export const useAccount = ({ enabled = true } = {}) => useQuery({ queryKey: accountKey, queryFn: readAccount, enabled, staleTime: staleAfter(30_000), meta: { persist: false } });

/**
 * GET /space: the space (null between spaces), its closing state, and a pairing to finish. The
 * partner can change it (leaving, asking to reopen), so it's asked again whenever the app comes to
 * the front; the app's live connection hears the server's "space" event too (lib/appLive.js). `poll`: true asks
 * every 3 s (a pairing being finished), a number every that many ms (Settings → Space while open).
 */
export const useSpaceLife = ({ enabled = true, poll = false } = {}) =>
  useQuery({
    queryKey: spaceLifeKey,
    queryFn: readSpaceLife,
    enabled,
    staleTime: staleAfter(5_000),
    refetchInterval: poll === true ? 3_000 : poll || false,
    refetchOnWindowFocus: () => !keptCurrent(),
    meta: { persist: false },
  });

// ---------- the core for this session ----------

const core = () => defaultCore();

/** Hands the core the current token (refreshed first when it's about to run out). */
export async function connectCore() {
  if (!coreAvailable()) return false;
  if (accessExpiring()) await refresh();
  if (!appToken()) return false;
  await core().connect({ apiBase: apiUrl(""), token: appToken(), deviceId: sessionDevice() });
  return true;
}

// The core follows every new token (a refresh, a new sign-in).
onSessionTokens((tokens) => {
  if (tokens && coreAvailable()) core().connect({ apiBase: apiUrl(""), token: tokens.accessToken, deviceId: tokens.deviceId }).catch(() => {});
});

let started = null;
/**
 * Starts the core for `userId` once per sign-in. `hasKeys` (GET /account) says whether the account's
 * keys already exist: if they do and this phone hasn't got them, it restores instead of making new
 * ones. Resolves { state: "ready" | "needs_restore" | "unavailable", status, created }.
 */
export function startCore({ userId, hasKeys, inSpace = false }) {
  if (!coreAvailable()) return Promise.resolve({ state: "unavailable", status: null, created: false });
  if (started?.userId === userId) return started.promise;
  const promise = (async () => {
    await connectCore();
    const hadKeys = await core().hasKeys(userId);
    // request 445 A1: an empty store (a reinstall, or an older build's sign-out) for someone already in a
    // space is brought back with the recovery code ("welcome back"): the keys left in the Keychain
    // alone would only make a new device the space's group never adds, and the space would look new.
    if (hasKeys && inSpace && !(await core().status().catch(() => null))?.accountId) return { state: "needs_restore", status: null, created: false };
    try {
      const status = await core().start(userId, { mayCreate: !hasKeys });
      return { state: "ready", status, created: !hadKeys && !hasKeys };
    } catch (error) {
      if (error?.code === "needs_restore") return { state: "needs_restore", status: null, created: false };
      // #352 item 6, #354: the store is someone else's, kept after their session ran out or while
      // their account is paused. Nothing of it goes unasked: the gate asks (lib/keptStore.js), and
      // only "erase it and carry on" erases it (eraseSomeoneElsesStore) before this starts again.
      if (isOtherPersonsStore(error)) return { state: "someone_else", status: null, created: false };
      throw error;
    }
  })();
  started = { userId, promise };
  promise.catch(() => {
    if (started?.promise === promise) started = null;
  });
  return promise;
}

/** Once the core's start for this sign-in is over, however it went (nothing is started here). */
export const coreStarted = () => Promise.resolve(started?.promise).catch(() => null);

/** The core's refusal to open a store kept for another account (core lib.rs unlock). */
export const isOtherPersonsStore = (error) => error?.code === "not_allowed" && /belongs to another account/.test(String(error?.message ?? ""));

/**
 * #354: whether this phone's store is kept for another account than `userId`'s (lib/keptStore.js).
 * False without the core, without a store, or when it's theirs.
 */
export async function storeKeptForSomeoneElse(userId) {
  if (!coreAvailable()) return false;
  return keptForSomeoneElse(await core().status().catch(() => null), userId);
}

/** #354: the question's key, one per sign-in (the gate and DailyStyle share its answer). */
export const keptKeyFor = (userId) => ["core", "kept-for-someone-else", userId ?? null];

/**
 * #354: whether this phone's store is kept for someone else than `userId`, asked once per sign-in.
 * The gate asks about it; nothing reads or syncs the core for this person before it's answered
 * false (useCoreIsTheirs), so another person's kept store never hears their token.
 */
export const useKeptForSomeoneElse = (userId, { enabled = true } = {}) =>
  useQuery({ queryKey: keptKeyFor(userId), enabled: enabled && Boolean(userId), meta: { persist: false, kinds: [] }, staleTime: Infinity, queryFn: () => storeKeptForSomeoneElse(userId) });

/**
 * #354: whether the core may be read now (each read syncs first) for whoever is signed in: nobody
 * is, or this phone's store is known to be theirs. The reads that run outside the gate (the app's
 * own settings and the check-in, lib/days.js usePrefs and useCheckin) wait on it.
 */
export function useCoreIsTheirs() {
  // The session as lib/session.js keeps it (its key, ["session"]), watched without fetching.
  const user = useQuery({ queryKey: ["session"], enabled: false, select: (data) => data?.me?.id ?? null }).data ?? null;
  const kept = useKeptForSomeoneElse(user);
  return !user || kept.data === false;
}

/**
 * "erase it and carry on" (#354, only after asking): what this phone kept for whoever was here
 * before goes (their store, extension key and own storage), as their own erase would; their account
 * keys stay in the Keychain. The next start is this person's.
 */
export async function eraseSomeoneElsesStore() {
  started = null;
  keptPhoto = undefined;
  // Whose it was: the store says (the new sign-in has replaced the tokens that did).
  const other = (await core().status().catch(() => null))?.accountId ?? null;
  await core().wipe({}).catch(() => {});
  // #359 2b: their session set aside on this phone goes with their store.
  await forgetKeptSession();
  await keepExtensionKey(null).catch(() => {});
  try {
    localStorage.removeItem("ilov3u:extension-key-for");
  } catch {
    // Storage refused: nothing was kept there either.
  }
  if (other) await wipeDeviceUser(other).catch(() => {});
}

/** After a restore, the next start uses the keys it brought back. */
export function forgetCoreStart() {
  started = null;
}

/**
 * Request 559: ilov3u was deleted and installed again, and the Keychain still had its session: this phone is a new
 * device from here (server/auth/tokens.js renewDevice), or it could never join the space's group again. Only while
 * there's no store. A server without it (an older one): on as before.
 */
async function renewDevice() {
  if ((await core().status().catch(() => null))?.accountId) return;
  if (accessExpiring()) await refresh();
  const refreshToken = sessionTokens()?.refreshToken;
  if (!refreshToken) return;
  try {
    const answer = await api("/auth/renew-device", { method: "POST", body: { refreshToken } });
    if (answer?.accessToken) await setSessionTokens(answer);
  } catch (error) {
    if (error?.status !== 404) throw error;
  }
}

/**
 * The recovery code brings this phone back with the history: the synced one, or (`typed`) one the
 * person types into the app's own sheet. The page never sees the code either way.
 */
export async function restoreKeys(userId, { typed = false } = {}) {
  await renewDevice();
  await connectCore();
  const status = typed ? await core().restoreTyped(userId) : await core().restore(userId);
  started = { userId, promise: Promise.resolve({ state: "ready", status, created: false }) };
  return status;
}

/**
 * No recovery code and no other device (ENCRYPTION.md §4): new keys on this phone; the old devices
 * are signed out and the old key backups go. The partner brings the space back after the two check
 * each other's safety codes again. `proof` is a fresh sign-in (auth.js freshProof(…, "start-over")):
 * the server lets this device start over once, within 5 minutes of it.
 */
export async function startOverKeys(userId, proof) {
  await api("/account/start-over", { method: "POST", body: proof });
  await connectCore();
  const status = await core().startOver(userId);
  started = { userId, promise: Promise.resolve({ state: "ready", status, created: true }) };
  return status;
}

/**
 * A start over the server refused because it waited too long (more than 5 minutes after the fresh
 * sign-in, say offline): the core says so (`status.startOverReauth`) and holds what depends on it.
 * A new fresh sign-in (`proof`, lib/auth.js freshProof) grants it again; the next sync sends it.
 */
export async function finishStartOver(proof) {
  await api("/account/start-over", { method: "POST", body: proof });
  await connectCore();
  return core().sync();
}

// ---------- the name and picture one shows one's partner (ACCOUNTS.md decision 1) ----------

/**
 * { name, picture, signature, birthday } as this person chose them (picture: a small JPEG data URL,
 * or null; signature: how they sign letters and notes, "" for their name; birthday: "MM-DD", left
 * out for none, phase 5d). The profile item carries the same, sealed: the server never sees any.
 */
export function readCard() {
  try {
    return cardIn(localStore);
  } catch {
    return null;
  }
}

const cardWatchers = new Set();
const watchCard = (fn) => (cardWatchers.add(fn), () => cardWatchers.delete(fn));
const cardText = () => {
  try {
    return localStore.getItem(CARD);
  } catch {
    return null;
  }
};
/**
 * This person's card, drawn again the moment it's saved (request 519: a screen that only read it once
 * showed the old little character until something else made it draw, up to a minute later).
 */
export function useCard() {
  const text = useSyncExternalStore(watchCard, cardText, cardText);
  // As it shows: with the ring and the lettering the partner may have picked for it (lib/pageTitle.js).
  const page = usePageTitle().data;
  return useMemo(() => dressed(readCard(), page, "mine"), [text, page]); // eslint-disable-line react-hooks/exhaustive-deps
}

/**
 * This person's card. `skipName` (phase 6b, after Sign in with Apple): no name for now; the partner
 * sees "your partner" until one is set (the card is kept as `unnamed` so the step isn't asked again).
 */
export function saveCard({ name, picture = null, signature = "", birthday = null, skipName = false, ...half }) {
  const clean = String(name ?? "").trim().slice(0, 40);
  if (!clean && !skipName) throw new Error("A name, please.");
  const signs = String(signature ?? "").trim().slice(0, 40);
  const day = cleanBirthday(birthday);
  const card = { ...(clean ? { name: clean } : { unnamed: true }), picture, ...(signs ? { signature: signs } : {}), ...(day ? { birthday: day } : {}), ...cleanHalf(half) };
  keepCard(localStore, card);
  cardWatchers.forEach((watcher) => watcher());
  return card;
}

// The rings round their picture. The first four are coloured edges; the others are drawings (round 4:
// src/world/me/us/rings/, whose list.js says how they're called). Kept as `ring` in their card, plain left out.
export const RINGS = Object.freeze([
  ..."plain crochet satin gold".split(" "),
  ..."knot steel sun moon key lock koi carp cat fox octopus dragon ghost blossom".split(" "),
  ..."ivy meadow raincloud comet tide pearls doughnut noodles headphones snake crown snow".split(" "),
  ..."bow wings lights strawberry frog nightcap halo horns kitten bunny toast jam".split(" "),
]);
export const LISTENS = Object.freeze(["apple", "spotify", "youtube"]);
export const ADDRESS_PRESETS = Object.freeze(["she/her", "he/him", "they/them"]);
export const NAME_MAX = 20;
export const ADDRESS_MAX = 16;
export const LINE_MAX = 60;

/**
 * The Us tab's half of the card (us-profile v2, SPEC section 9), cleaned: `address` (their form of address: a
 * preset or their own, up to 16), `line` (up to 60), `ring` (plain unless plus), `critter` (their little one on the map),
 * `stance` ("sit" or "stand": how it waits), `listens` (their music service), `doors` (where drawings really land on this
 * phone: { lock, wall, widget }, only what's true; lib/drawnScreens.js), `nameLook` (how their name is written,
 * shared/nameLook.js) and `notify` (tell the partner when the feeling or battery changes; on unless
 * turned off, so only `false` is kept).
 */
export function cleanHalf(body = {}) {
  const address = typeof body.address === "string" ? body.address.trim().slice(0, ADDRESS_MAX) : "";
  const line = typeof body.line === "string" ? body.line.trim().slice(0, LINE_MAX) : "";
  const ring = RINGS.includes(body.ring) && body.ring !== "plain" ? body.ring : null;
  // Round 2: who they are on the map (src/world/me/us/critters.jsx); a name nobody knows shows the usual one.
  const critter = typeof body.critter === "string" && /^[a-z]{2,20}$/.test(body.critter) ? body.critter : null;
  // Round 4: how their little one waits (src/world/me/us/critters.jsx stanceOf), which service they listen in, and the doors
  // their drawings come through.
  const stance = body.stance === "sit" || body.stance === "stand" ? body.stance : null;
  const listens = LISTENS.includes(body.listens) ? body.listens : null;
  const doors = body.doors && typeof body.doors === "object" ? Object.fromEntries(["lock", "wall", "widget"].filter((door) => body.doors[door] === true).map((door) => [door, true])) : null;
  const nameLook = body.nameLook ? cleanNameLook(body.nameLook) : null;
  return {
    ...(address ? { address } : {}),
    ...(line ? { line } : {}),
    ...(ring ? { ring } : {}),
    ...(critter ? { critter } : {}),
    ...(stance ? { stance } : {}),
    ...(nameLook ? { nameLook } : {}),
    ...(listens ? { listens } : {}),
    ...(doors ? { doors } : {}),
    ...(body.notify === false ? { notify: false } : {}),
  };
}

/**
 * Once paired, the card goes into the space as an encrypted item (the server never sees it). A
 * changed card is a new version of the same item (`ownProfile`), so the partner reads the latest.
 */
export async function shareCardInSpace() {
  if (!readCard() || !coreAvailable() || localStore.getItem(CARD_SENT)) return false;
  await connectCore();
  // Request 559: a card changed on a phone that hasn't read the sealed one goes on top of that one.
  await bringCardBack();
  const card = readCard();
  if (!card || localStore.getItem(CARD_SENT)) return false;
  const mine = await ownProfile();
  // Not found, but something here can't be opened yet: it may be the sealed card. A nameless one waits.
  if (!mine && !card.name && !knowsCard(localStore) && (await stillOpening())) return false;
  const text = cardText();
  // `unnamed` stays on this phone: the partner's phones just find no name.
  const { unnamed: _unnamed, ...shared } = card;
  if (mine) await core().edit(mine.id, shared);
  else await core().send("profile", shared);
  // Changed again while it went: that change's own sending says when it's there.
  if (cardText() !== text) return true;
  localStore.setItem(CARD_SENT, "1");
  cardIsWhole(localStore);
  return true;
}

/**
 * Request 559: a phone in a space whose card is gone, or lost its name, takes its own sealed one back (lib/ownCard.js),
 * with whatever was changed here meanwhile on top, and every screen that draws it hears. Whether it did.
 */
export async function bringCardBack() {
  if (!coreAvailable() || knowsCard(localStore)) return false;
  const user = deviceUser();
  const mine = await ownProfile();
  if (!user || !mine?.body || typeof mine.body !== "object" || deviceUser() !== user || knowsCard(localStore)) return false;
  takeSealedCard(localStore, cardOfBody(mine.body));
  cardWatchers.forEach((watcher) => watcher());
  return true;
}

/** Whether this phone holds items it can't open yet (their keys are still on their way). */
const stillOpening = async () => (await core().items({}).catch(() => [])).some((item) => item.state === "waiting");

/** A profile item's body as a card, cleaned. */
function cardOfBody(body) {
  const signature = typeof body.signature === "string" ? body.signature.trim().slice(0, 40) : "";
  const birthday = cleanBirthday(body.birthday);
  const name = typeof body.name === "string" && body.name.trim() ? body.name.slice(0, 40) : null;
  return { name, picture: typeof body.picture === "string" ? body.picture : null, ...(signature ? { signature } : {}), ...(birthday ? { birthday } : {}), ...cleanHalf(body) };
}

/** This person's own latest profile item on this phone, or null. */
async function ownProfile() {
  const items = await core().items({ kinds: [PROFILE] }).catch(() => []);
  return items.filter((item) => item.mine && item.state === "open").sort((a, b) => b.updatedAt - a.updatedAt)[0] ?? null;
}

const PROFILE = "profile";
/** A card's sign-off: its signature, else its name; null for neither. */
export const signOf = (card) => String(card?.signature || card?.name || "").trim() || null;

/** The partner's name and picture, from their profile item (null until it arrives). `fresh`: sync first. */
export async function partnerCard({ fresh = false } = {}) {
  if (!coreAvailable()) return null;
  if (fresh && (await connectCore().catch(() => false))) await core().sync().catch(() => {});
  const items = await core().items({ kinds: [PROFILE] }).catch(() => []);
  // A profile without a name (skipped, phase 6b) still brings its picture; the name stays "your partner".
  const theirs = items.filter((item) => item.kind === PROFILE && !item.mine && item.state === "open" && item.body && typeof item.body === "object");
  const latest = theirs.sort((a, b) => b.updatedAt - a.updatedAt)[0];
  if (!latest) return null;
  const card = cardOfBody(latest.body);
  // The notification extension titles what they send with the name they chose (it stays on this phone).
  if (card.name) await core().setPartnerName(card.name).catch(() => {});
  await keepPartnerPhoto(card.picture);
  return card;
}

let keptPhoto;
/**
 * Their picture on their notifications (N1): the app keeps a small copy for the notification
 * extension, replaced when they change it and deleted when they remove it. Only on a change.
 */
async function keepPartnerPhoto(picture) {
  const next = typeof picture === "string" && picture.startsWith("data:image/") ? picture : null;
  if (keptPhoto === next) return;
  // A closed space's profile items stay readable here, but its partner's picture isn't kept again.
  if (next && !(await core().status().catch(() => null))?.joined) return;
  keptPhoto = next;
  await core()
    .setPartnerPhoto(next)
    .catch(() => {
      keptPhoto = undefined;
    });
}

/** The partner is gone from this phone (the space closed): their picture's copy goes (N1). */
export async function forgetPartnerPhoto() {
  keptPhoto = undefined;
  if (coreAvailable()) await core().forgetPartner().catch(() => {});
}

export const partnerCardKey = ["core", "partner-card"];
/** The partner's card (name, picture…) for the chat header's photo (#270); not persisted (a picture). */
export function usePartnerCard() {
  const card = useQuery({ queryKey: partnerCardKey, enabled: coreAvailable(), ...fromStore([PROFILE]), queryFn: () => partnerCard() });
  // As it shows: with what this person picked for it (lib/pageTitle.js).
  const page = usePageTitle().data;
  const data = useMemo(() => dressed(card.data, page, "theirs"), [card.data, page]);
  return useMemo(() => ({ ...card, data }), [card, data]);
}

export const namesKey = ["core", "names"];
/**
 * How the two of them read on this phone, from the sealed profile items (phase 4c; the server holds
 * no name, ACCOUNTS.md decision 1): `partner` (their name, else "your partner"), `signature` (how
 * they sign, else their name), and this person's own `myName` and `mySignature` ("you" until set).
 */
export function useNames() {
  const partner = useQuery({
    queryKey: namesKey,
    enabled: coreAvailable(),
    ...fromStore([PROFILE]),
    queryFn: async () => {
      // (One's own sealed card may be what just arrived: request 559.)
      await bringCardBack().catch(() => {});
      return (await partnerCard().catch(() => null)) ?? null;
    },
  });
  const own = useCard();
  return {
    partner: partner.data?.name ?? "your partner",
    signature: signOf(partner.data) ?? "your partner",
    myName: own?.name ?? null,
    mySignature: signOf(own) ?? "you",
    refetch: partner.refetch,
  };
}

/**
 * A names map from the server (`{ [userId]: "your partner" }`: it holds no name) with the names from
 * the sealed profile items filled in (phase 4c): the partner's (`partnerId`), and this person's own
 * (`myId`) once they've set one. The server's placeholder stays only where this phone has no core.
 */
export function useNamesById(serverNames, { myId, partnerId } = {}) {
  const { partner, myName } = useNames();
  return useMemo(() => {
    const out = { ...(serverNames ?? {}) };
    if (partnerId && coreAvailable()) out[partnerId] = partner;
    if (myId && myName) out[myId] = myName;
    return out;
  }, [serverNames, myId, partnerId, partner, myName]);
}

/** Makes a small square JPEG (data URL) of a picked photo, for the card (at most ~60 KB). */
export async function smallPicture(file, size = 256) {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  canvas.getContext("2d").drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size);
  for (const quality of [0.8, 0.6, 0.4]) {
    const url = canvas.toDataURL("image/jpeg", quality);
    if (url.length < 80_000) return url;
  }
  return null;
}

// ---------- this device's own wipe ----------

/** Erases what this phone keeps for `user` (see the top of this file). `keys`: the account keys too. */
export async function wipeThisPhone(user = deviceUser(), { keys = false, coreStore = true } = {}) {
  started = null;
  keptPhoto = undefined;
  if (coreAvailable() && coreStore) await core().wipe(keys && user ? { accountId: user } : {}).catch(() => {});
  await keepExtensionKey(null).catch(() => {});
  try {
    localStorage.removeItem("ilov3u:extension-key-for");
  } catch {
    // Storage refused: nothing was kept there either.
  }
  await wipeDeviceUser(user);
}

/**
 * Signing out on purpose. request 445 A1, in the app: only the session ends (POST /auth/signout { keep }).
 * The device, its keys, its place in the space's group and what this phone holds all stay, and the
 * session is set aside ("signout", lib/keptSession.js), so signing in again on this phone carries on
 * as the same device, back in the same space with everything there. Someone else signing in here is
 * asked first (#354). On the web the core leaves the group and the browser's copy goes, as before.
 */
export async function signOutHere() {
  const user = deviceUser();
  if (coreAvailable()) {
    // Unreached, the session just stays live on the server until it runs out: set aside all the
    // same, it still names this device at the next sign-in.
    await api("/auth/signout", { method: "POST", body: { keep: true } }).catch(() => {});
    started = null;
    return setSessionTokens(null, { reason: "signout" });
  }
  if (await connectCore().catch(() => false)) await core().signOut().catch(() => {});
  await api("/auth/signout", { method: "POST", body: {} }).catch(() => {});
  await wipeThisPhone(user);
  await setSessionTokens(null);
}

// ---------- the space's life (ACCOUNTS.md sections 3 and 6) ----------

/** Leaves the space for both. `block`: the partner can't invite again. */
export async function leaveTheSpace({ block = false } = {}) {
  const user = deviceUser();
  if (await connectCore().catch(() => false)) await core().leave({ block });
  else await api("/space/leave", { method: "POST", body: { block } });
  // The user-named stores go; the core keeps what was opened, read-only. The name and picture stay
  // for the next invite (they were this person's own choice, not the space's).
  const card = readCard();
  // The partner's picture copy went with the core's leave (CorePlugin.leave); this page forgets it too.
  keptPhoto = undefined;
  await wipeDeviceUser(user);
  if (card) {
    saveCard(card);
    cardIsWhole(localStore);
  }
}

/** Whoever left asks to undo it (within the 7 days). */
export const askToReopen = () => api("/space/reopen", { method: "POST", body: {} });

/** The partner accepts: the space opens again and this phone founds its new group. */
export async function acceptReopen() {
  const answer = await api("/space/reopen/accept", { method: "POST", body: {} });
  if (await connectCore().catch(() => false)) {
    // The leaver's final message first (this phone may not have read it yet), then the new group.
    await core().sync().catch(() => {});
    await core().reopen();
  }
  return answer;
}

export const declineReopen = () => api("/space/reopen/decline", { method: "POST", body: {} });

/** Deletes the account (after the fresh sign-in `proof`), then everything on this phone. */
export async function deleteAccount(proof) {
  const user = deviceUser();
  const answer = await api("/account/delete", { method: "POST", body: proof });
  await wipeThisPhone(user, { keys: true });
  await setSessionTokens(null);
  await forgetLastSignIn();
  return answer;
}

/** Keeps this phone's opened copies out of reach: erases the core's store (Your data). */
export async function deleteThisPhonesCopy() {
  started = null;
  if (coreAvailable()) await core().wipe();
}
