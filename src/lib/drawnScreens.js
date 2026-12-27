// Drawing on each other's phones (request 503, round 4). Three doors lead onto a real phone, each opened by the person
// whose phone it is (world/draw/setup/Setup.jsx, world/draw/ScreenSettings.jsx):
//   lock    the card on the lock screen (a Live Activity), by itself, no tap;
//   wall    the real wallpaper, set by Apple's Shortcuts app when ilov3u's notification comes;
//   widget  the widget on the home screen.
// Here: the wallpapers they gave each other to draw on (sealed `screen` items), what this phone allows (`screenDoors`, the
// app's CorePlugin), and what it tells the partner's phone about that (`doors` on the sealed card, lib/account.js). What
// follows from it is worked out in world/draw/doors.js.
//
// A `screen` item: { which: "lock" | "home", width, height, setAt } with the picture as its file. Since round 4 it's the
// wallpaper itself, cut to the phone's screen: `wall: true`, and `tone`, how bright it is behind the clock. Without
// `wall` it's a screenshot from before: shown as it is. One wallpaper stands for both screens until they choose another.
import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { coreAvailable, defaultCore } from "./core.js";
import { readCard, saveCard, shareCardInSpace, usePartnerCard } from "./account.js";
import { fromStore } from "./fromStore.js";
import { itemFileUrl, uploadFile } from "./media.js";
import { localStore } from "./deviceUser.js";
import { allowance, onReturn } from "../shared/ask/phone.js";
import { cutOf, openDoors, screensOf } from "../world/draw/doors.js";

export { openPhoneSettings } from "../shared/ask/phone.js";

export const SCREEN = "screen";
const screensKey = ["core", "items", "screens"];
const prefsKey = ["drawn-prefs"];
const doorsKey = ["screen-doors"];

// ---------- the pictures they draw on ----------

export const readScreens = async () => screensOf(await defaultCore().items({ kinds: [SCREEN] }), itemFileUrl);

export function useScreens({ enabled = true } = {}) {
  return useQuery({ queryKey: screensKey, enabled: enabled && coreAvailable(), ...fromStore([SCREEN]), queryFn: readScreens });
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
 * (a fresh canvas has none).
 */
export async function wallpaperOf(file, { at = 0.5, screen = screenSize() } = {}) {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) throw new Error("that picture couldn’t be read. try another?");
  const cut = cutOf(bitmap, screen, at);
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

/** A JPEG into the app's own keeping, for the wallpaper Shortcut and the widget: it stays on this phone. */
async function keepHere(blob, which) {
  const core = defaultCore();
  const stage = await core.mediaStage();
  const bytes = new Uint8Array(await blob.arrayBuffer());
  try {
    for (let at = 0; at < bytes.length; at += 384 * 1024) {
      let text = "";
      for (const byte of bytes.subarray(at, at + 384 * 1024)) text += String.fromCharCode(byte);
      await core.mediaAppend(stage, btoa(text));
    }
    await core.wallpaperPhoto({ stage, which });
  } catch (error) {
    await core.mediaDiscard(stage).catch(() => {});
    throw error;
  }
}

/**
 * Gives the partner this person's wallpaper to draw on, and keeps it on this phone for the real one. `which`: "lock" (both
 * screens, until a second one is given) or "home". `at`: how far along the photo the screen's piece is (doors.js cutOf).
 * `file: null` takes it back.
 */
export function useGiveWallpaper() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ which = "lock", file, at = 0.5 }) => {
      const core = defaultCore();
      if (!file) {
        await takeBack(which);
        if (which === "lock") {
          await takeBack("home");
          await core.wallpaperPhoto().catch(() => {});
        }
      } else {
        const { blob, width, height, tone } = await wallpaperOf(file, { at });
        const { upload } = await uploadFile(blob, { mime: "image/jpeg", width, height, thumbEdge: 960 });
        try {
          await takeBack(which);
          await core.send(SCREEN, { which, width, height, wall: true, tone, setAt: Date.now() }, { uploads: [upload] });
        } catch (error) {
          await core.uploadDiscard(upload).catch(() => {});
          throw error;
        }
        await keepHere(blob, which).catch(() => {}); // (the partner has it; this phone's own copy is only for the Shortcut)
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

/** iOS has no word for "they tapped Allow". When it stays silent, this person's own word counts (kept on this phone). */
const ALLOWED = "screen-allowed";
export const sayAllowed = () => localStore.setItem(ALLOWED, "1");
const saidAllowed = () => localStore.getItem(ALLOWED) === "1";

/**
 * Our ready-made Shortcut's iCloud address (https://www.icloud.com/shortcuts/…), made once by hand on an iPhone. Until it's
 * here there's nothing to add, so the setup leaves Apple's Shortcuts out; a phone where ours has already run keeps its door.
 */
export const SHORTCUT_LINK = "";

const SHUT = { available: false, ios: 0, on: null, push: "none", card: "none", shortcut: "none", ranAt: null, widget: false, wallpaper: false };
/**
 * What this phone allows: { available, ios (its big number), on (the switch), push, card, shortcut, ranAt, widget, wallpaper }.
 * `push` (notifications) and `card` (the lock screen's) are "on", "off" (refused), "ask" (never asked) or "none"; the card
 * also "waiting": iOS's question about it stands on the lock screen. `shortcut`: "on" once Apple's Shortcuts has run ours
 * (`ranAt`, ms), "off" before, "none" when this app can't. `wallpaper`: their photo for it is kept here. An app from before
 * round 4 can't say: then only the switch and the notifications are known, and nothing is promised.
 */
export async function screenDoors() {
  const prefs = await readDrawnPrefs();
  if (!prefs.available) return SHUT;
  const [said, push] = await Promise.all([defaultCore().screenDoors().catch(() => null), allowance("notifications")]);
  const known = { available: true, on: prefs.on, push, wallpaper: prefs.wallpaper };
  if (!said?.card) return { ...SHUT, ...known };
  const shortcut = said.shortcut === "off" && !SHORTCUT_LINK ? "none" : said.shortcut;
  return { ...SHUT, ...said, ...known, shortcut, card: said.card === "waiting" && saidAllowed() ? "on" : said.card };
}

/** The doors, looked at again whenever somebody comes back to the app. `watch`: every second too, while an answer is awaited. */
export function useDoors({ watch = false } = {}) {
  const queryClient = useQueryClient();
  useEffect(() => onReturn(() => queryClient.invalidateQueries({ queryKey: doorsKey })), [queryClient]);
  return useQuery({ queryKey: doorsKey, queryFn: screenDoors, staleTime: 0, refetchInterval: watch ? 1000 : false, meta: { persist: false } });
}

/** Puts a small hello on this phone's lock screen, so iOS asks there whether ilov3u may (the setup's second step). */
export const askLockScreen = () => defaultCore().askLockScreen();
/** A made-up drawing onto this phone in a few seconds, the whole way a real one takes: to see that it works. */
export const testDrawing = () => defaultCore().testDrawing();
/** Apple's Shortcuts app: "add" our shortcut, or "automation" to let it start by itself. */
export const openShortcuts = (step) => defaultCore().openShortcuts({ step, link: SHORTCUT_LINK });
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
  const now = doors?.available && doors.on !== null ? JSON.stringify(openDoors(doors, { locked })) : null;
  useEffect(() => {
    const card = readCard();
    if (!enabled || now === null || !card || JSON.stringify(card.doors ?? null) === now) return;
    saveCard({ ...card, doors: JSON.parse(now), skipName: Boolean(card.unnamed) });
    shareCardInSpace().catch(() => {});
  }, [enabled, now]);
}

/** Which doors are open on the partner's phone: { lock, wall, widget }, or null when their phone never said. */
export const useTheirDoors = () => usePartnerCard().data?.doors ?? null;
