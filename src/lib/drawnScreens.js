// Drawing on each other's phones (request 503, round 4). It just works (request 568): nobody is asked or shown anything
// first. Where a drawing lands on a real phone:
//   lock    the card on the lock screen (a Live Activity), by itself; iOS puts its own Allow under the first one;
//   wall    the real wallpaper, where somebody made Apple's Shortcuts app do that;
//   widget  the widget on the home screen.
// Here: the wallpapers they gave each other to draw on (sealed `screen` items), what this phone allows (`screenDoors`, the
// app's CorePlugin), and what it tells the partner's phone about that (`doors` on the sealed card, lib/account.js). What
// follows from it is worked out in world/draw/doors.js.
//
// A `screen` item: { which: "lock" | "home", width, height, setAt } with the picture as its file. Since round 4 it's the
// wallpaper itself, cut to the phone's screen: `wall: true`, and `tone`, how bright it is behind the clock. Without
// `wall` it's shown as it is: a screenshot from before. (What the lock screen really looks like, with its widgets, never leaves
// this phone: request 590.) One wallpaper stands for both screens until they choose another.
import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { coreAvailable, defaultCore } from "./core.js";
import { readCard, saveCard, shareCardInSpace, usePartnerCard } from "./account.js";
import { fromStore } from "./fromStore.js";
import { itemFileUrl, uploadFile } from "./media.js";
import { allowance, onReturn } from "../shared/ask/phone.js";
import { cutOf, MIDDLE, openDoors, screensOf, spotOf } from "../world/draw/doors.js";
import { SCREEN_WISH, wished } from "./screenWish.js";

export { openPhoneSettings } from "../shared/ask/phone.js";

export const SCREEN = "screen";
const screensKey = ["core", "items", "screens"];
const prefsKey = ["drawn-prefs"];
export const doorsKey = ["screen-doors"];

// ---------- the pictures they draw on ----------

export const readScreens = async () => screensOf(await defaultCore().items({ kinds: [SCREEN] }), itemFileUrl);

export function useScreens({ enabled = true } = {}) {
  return useQuery({ queryKey: screensKey, enabled: enabled && coreAvailable(), ...fromStore([SCREEN]), queryFn: readScreens });
}

/** The partner wishes for this phone's wallpaper, and hasn't been given one since. */
export function useWished() {
  const { data: items } = useQuery({ queryKey: ["core", "items", "screen-wish"], enabled: coreAvailable(), ...fromStore([SCREEN_WISH]), queryFn: () => defaultCore().items({ kinds: [SCREEN_WISH] }) });
  const screens = useScreens().data;
  return Boolean(items && screens && wished(items, screens.mine.lock?.at));
}

/** This phone's screen in its own pixels, upright. */
export function screenSize() {
  const sharp = Math.min(3, globalThis.devicePixelRatio || 1);
  const { width = 0, height = 0 } = globalThis.screen ?? {};
  const [w, h] = height > width && width >= 320 && width <= 500 ? [width, height] : [innerWidth, innerHeight];
  return { width: Math.round(w * sharp), height: Math.round(h * sharp) };
}

/** How bright a picture is where a lock screen's clock stands: "light" (the clock is dark on it) or "dark". `cut`: the screen's piece of it. */
export function toneOf(picture, { x, y, w, h }) {
  const small = document.createElement("canvas");
  Object.assign(small, { width: 12, height: 6 });
  const look = small.getContext("2d", { willReadFrequently: true });
  look.drawImage(picture, x + w * 0.15, y + h * 0.09, w * 0.7, h * 0.17, 0, 0, 12, 6);
  const { data } = look.getImageData(0, 0, 12, 6);
  let light = 0;
  for (let i = 0; i < data.length; i += 4) light += (data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11) / (data.length / 4);
  small.width = 0;
  return light > 176 ? "light" : "dark";
}

/**
 * The picked photo as the wallpaper it is on this phone: a JPEG as big as the screen, without the photo's hidden details
 * (a fresh canvas has none). `whole`: it's a wallpaper already, all of it is the screen.
 */
export async function wallpaperOf(file, { spot = MIDDLE, screen: glass = screenSize(), whole = false } = {}) {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) throw new Error("that picture couldn’t be read. try another?");
  const screen = whole ? { width: bitmap.width, height: bitmap.height } : glass;
  const cut = cutOf(bitmap, screen, spot);
  const k = Math.min(1, 2868 / screen.height);
  const canvas = document.createElement("canvas");
  Object.assign(canvas, { width: Math.round(screen.width * k), height: Math.round(screen.height * k) });
  canvas.getContext("2d").drawImage(bitmap, cut.x, cut.y, cut.w, cut.h, 0, 0, canvas.width, canvas.height);
  const tone = toneOf(bitmap, cut);
  bitmap.close?.();
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
  const size = { width: canvas.width, height: canvas.height };
  canvas.width = canvas.height = 0;
  if (!blob) throw new Error("that picture couldn’t be read. try another?");
  return { blob, ...size, tone };
}

const takeBack = async (which) => {
  const core = defaultCore();
  const items = await core.items({ kinds: [SCREEN] });
  for (const old of items) if (old.mine && old.state === "open" && old.body?.which === which) await core.delete(old.id);
};

/** A picture into the app's own hands, in pieces: its stage. `use(stage)` takes it; if that fails it's let go. */
async function staged(blob, use) {
  const core = defaultCore();
  const stage = await core.mediaStage();
  const bytes = new Uint8Array(await blob.arrayBuffer());
  try {
    for (let at = 0; at < bytes.length; at += 384 * 1024) {
      let text = "";
      for (const byte of bytes.subarray(at, at + 384 * 1024)) text += String.fromCharCode(byte);
      await core.mediaAppend(stage, btoa(text));
    }
    return await use(stage);
  } catch (error) {
    await core.mediaDiscard(stage).catch(() => {});
    throw error;
  }
}
/** A JPEG for the wallpaper Shortcut and the widget: it stays on this phone. */
const keepHere = (blob, which, yes = false) => staged(blob, (stage) => defaultCore().wallpaperPhoto({ stage, which, yes }));

/** Where a photo picked by hand sits on this lock screen, as the phone sees it: a spot (doors.js), or null when it can't tell. */
export async function placedOnLook(bitmap) {
  const k = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  Object.assign(canvas, { width: Math.round(bitmap.width * k), height: Math.round(bitmap.height * k) });
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
  canvas.width = canvas.height = 0;
  const piece = blob && (await staged(blob, (stage) => defaultCore().wallPlace({ stage })).catch(() => null));
  return piece?.h > 0 ? spotOf(bitmap, screenSize(), piece) : null;
}

/** The photo that's on this lock screen, looked for on this phone: { state, screen, file } (core.js wallFind), `screen` as Phone shows one, with their lock screen's filter. */
export async function findWallpaper({ ask = false } = {}) {
  const { state = "none", data, shown } = await defaultCore().wallFind({ ask }).catch(() => ({}));
  if (state !== "found" || !data) return { state: state === "found" ? "none" : state };
  const jpeg = (text) => new Blob([Uint8Array.from(atob(text), (c) => c.charCodeAt(0))], { type: "image/jpeg" });
  const file = jpeg(data);
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return { state: "none" };
  const tone = toneOf(bitmap, { x: 0, y: 0, w: bitmap.width, h: bitmap.height });
  bitmap.close?.();
  return { state, file, screen: { url: URL.createObjectURL(shown ? jpeg(shown) : file), wall: true, tone } };
}

/** A picture of this person's screen, sealed, to the partner: the one before goes. */
async function giveScreen({ which, blob, width, height, tone }) {
  const core = defaultCore();
  const { upload } = await uploadFile(blob, { mime: "image/jpeg", width, height, thumbEdge: 960, core });
  try {
    await takeBack(which);
    await core.send(SCREEN, { which, width, height, wall: true, tone, setAt: Date.now() }, { uploads: [upload] });
  } catch (error) {
    await core.uploadDiscard(upload).catch(() => {});
    throw error;
  }
}

/**
 * Gives the partner this person's wallpaper to draw on, and keeps it on this phone for the real one. `which`: "lock" (both
 * screens, until a second one is given) or "home". `spot`: which piece of the photo the screen shows (doors.js cutOf).
 * `file: null` takes it back. `yes`: it's surely what's on their lock screen, so the shortcut may set it there again.
 */
export function useGiveWallpaper() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ which = "lock", file, spot = MIDDLE, yes = false }) => {
      const core = defaultCore();
      if (!file) {
        await takeBack(which);
        if (which === "lock") {
          await takeBack("home");
          await core.wallpaperPhoto().catch(() => {});
        }
      } else {
        const { blob, width, height, tone } = await wallpaperOf(file, { spot });
        await giveScreen({ which, blob, width, height, tone });
        await keepHere(blob, which, yes).catch(() => {}); // (the partner has it; this phone's own copy is only for the Shortcut)
      }
      await core.loveNote().catch(() => {});
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: screensKey });
      queryClient.invalidateQueries({ queryKey: doorsKey });
    },
  });
}

// ---------- this phone's switch ----------

const NONE = { on: null, live: false, lock: false, wallpapers: false, wallpaper: false, available: false };
/** This phone's switch; `lock` and `wallpapers`: what this build can do; `available: false` on the website and on builds before 20. */
export const readDrawnPrefs = () =>
  coreAvailable()
    ? defaultCore()
        .drawnPrefs()
        .then((x) => ({ on: x?.on ?? null, live: Boolean(x?.live), lock: Boolean(x?.lock), wallpapers: Boolean(x?.wallpapers), wallpaper: Boolean(x?.wallpaper), available: true }))
        .catch(() => NONE)
    : Promise.resolve(NONE);

export function useDrawnPrefs() {
  return useQuery({ queryKey: prefsKey, queryFn: readDrawnPrefs, staleTime: 0, meta: { persist: false } });
}

/** `mutate({ on })`: may the partner's drawings land on this phone. */
export function useSetDrawnPrefs() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ on }) => {
      if (typeof on === "boolean") await defaultCore().drawnPrefs({ on });
      return readDrawnPrefs();
    },
    onSuccess: (data) => {
      queryClient.setQueryData(prefsKey, data);
      queryClient.invalidateQueries({ queryKey: doorsKey });
    },
  });
}

// ---------- the three doors ----------

const SHUT = { available: false, ios: 0, on: null, push: "none", card: "none", shortcut: "none", ranAt: null, widget: false, wallpaper: false, hello: false, debug: false, short: false, seenAt: null, ready: false, wallOff: false, asks: false, style: "none" };
/**
 * What this phone allows: { available, ios (its big number), on (the switch: null, never touched, is a yes), push, card,
 * shortcut, ranAt, widget, wallpaper, hello, debug }. `push` (notifications): "on", "off" (refused) or "ask" (never asked). `card` (the
 * lock screen's): "on", "off" (Live Activities are off), "wait" (Apple hasn't given this phone its token yet) or "none".
 * `shortcut`: "on" once Apple's Shortcuts has run ours (`ranAt`, ms). `wallpaper`: their photo for it is kept here. `hello` (build 26): the
 * whole screen can be set up here (world/draw/wholeScreen.js); `debug`: a debug app. Build 27 (`short`): `seenAt`, the ready-made
 * shortcut asked us, with or without getting a picture; `ready`: they said yes to the photo that's on their lock screen; `wallOff`:
 * put back; `asks`: their lock screen shows another picture; `style`: iOS's filter over it: "offer" (they weren't asked yet),
 * "on", "ours" (it's in the photo, the ink in colour) or "none".
 */
export async function screenDoors() {
  const prefs = await readDrawnPrefs();
  if (!prefs.available) return SHUT;
  const [said, push] = await Promise.all([defaultCore().screenDoors().catch(() => null), allowance("notifications")]);
  const known = { available: true, on: prefs.on, push, wallpaper: prefs.wallpaper };
  if (!said?.card) return { ...SHUT, ...known };
  return { ...SHUT, ...said, ...known };
}

/** The doors, looked at again whenever somebody comes back to the app. */
export function useDoors() {
  const queryClient = useQueryClient();
  useEffect(() => onReturn(() => queryClient.invalidateQueries({ queryKey: doorsKey })), [queryClient]);
  return useQuery({ queryKey: doorsKey, queryFn: screenDoors, staleTime: 0, refetchInterval: (query) => (query.state.data?.card === "wait" ? 5000 : false), meta: { persist: false } });
}

/** Does Apple's Shortcuts run ours by a notification? The app tries it, silently: true within 20 seconds, or false. */
export const wallAnswers = () => defaultCore().screenHello().then((x) => Boolean(x?.ran), () => false);

/** "put everything back": true when their clean photo is there again; false: Shortcuts has to be opened for it. */
export const putBack = () => defaultCore().wallPutBack().then((x) => Boolean(x?.back), () => false);

/** One of the drawings on this phone again, through every open door. Answers { lock, wall, widget }: where it is now. */
export async function putOnMyScreen(id) {
  const where = await defaultCore().putOnMyScreen({ id });
  return { lock: Boolean(where?.lock), wall: Boolean(where?.wall), widget: Boolean(where?.widget) };
}
/** Off it goes: the card leaves the lock screen and their own wallpaper comes back. The drawing stays in the sketchbook. */
export const wipe = (id) => (coreAvailable() ? defaultCore().drawnWiped({ id }).catch(() => {}) : Promise.resolve());

// ---------- what each phone tells the other ----------

/** Tells the partner's phone which doors are open here, whenever that changes (the sealed card's `doors`). `locked`: notifications are locked here, so nothing of a drawing shows outside the app. */
export function useTellDoors({ enabled = true, locked = false } = {}) {
  const doors = useDoors().data;
  const now = doors?.available ? JSON.stringify(openDoors(doors, { locked })) : null;
  useEffect(() => {
    const card = readCard();
    if (!enabled || now === null || !card || JSON.stringify(card.doors ?? null) === now) return;
    saveCard({ ...card, doors: JSON.parse(now), skipName: Boolean(card.unnamed) });
    shareCardInSpace().catch(() => {});
  }, [enabled, now]);
}

/** Which doors are open on the partner's phone: { lock, wall, widget }, or null when their phone never said. */
export const useTheirDoors = () => usePartnerCard().data?.doors ?? null;
