// Drawing on each other's screens (request 503): the screenshots each person gave their partner to draw
// over (sealed `screen` items: { which: "lock" | "home", width, height, setAt } with the picture as the
// item's own file), and this phone's switch for letting drawings onto its screen (App Group, so the
// notification extension and the widgets read it: CorePlugin drawnPrefs).
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { coreAvailable, defaultCore } from "./core.js";
import { fromStore } from "./fromStore.js";
import { itemFileUrl, uploadFile } from "./media.js";
import { SCREENS } from "../world/draw/ink.js";

export const SCREEN = "screen";
const screensKey = ["core", "items", "screens"];
const prefsKey = ["drawn-prefs"];

/** { mine: { lock, home }, theirs: { lock, home } }: the newest of each, { id, url, tall } or null. Pure. */
export function screensOf(items, fileUrl = itemFileUrl) {
  const pick = (mine, which) => {
    const [newest] = items
      .filter((x) => x.kind === SCREEN && x.state === "open" && Boolean(x.mine) === mine && x.body?.which === which)
      .sort((a, b) => b.createdAt - a.createdAt || (b.place ?? 0) - (a.place ?? 0));
    if (!newest) return null;
    const { width, height } = newest.body;
    return { id: newest.id, url: fileUrl(newest.id, "full"), tall: width > 0 && height > 0 ? Math.min(3000, Math.max(1000, Math.round((height / width) * 1000))) : null };
  };
  const both = (mine) => Object.fromEntries(SCREENS.map((which) => [which, pick(mine, which)]));
  return { mine: both(true), theirs: both(false) };
}

export const readScreens = async () => screensOf(await defaultCore().items({ kinds: [SCREEN] }));

export function useScreens({ enabled = true } = {}) {
  return useQuery({ queryKey: screensKey, enabled: enabled && coreAvailable(), ...fromStore([SCREEN]), queryFn: readScreens });
}

/** A picked picture as a JPEG at most `edge` long, without its hidden details (a fresh canvas has none). */
export async function plainJpeg(file, edge = 2868) {
  const bitmap = await createImageBitmap(file);
  const k = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * k);
  canvas.height = Math.round(bitmap.height * k);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
  const size = { width: canvas.width, height: canvas.height };
  canvas.width = canvas.height = 0;
  if (!blob) throw new Error("that picture couldn’t be read, try another?");
  return { blob, ...size };
}

const without = async (which) => {
  const core = defaultCore();
  const items = await core.items({ kinds: [SCREEN] });
  for (const old of items) if (old.mine && old.state === "open" && old.body?.which === which) await core.delete(old.id);
};

/** Gives the partner a screenshot of this person's `which` screen (`file`), or takes it back (null). */
export function useGiveScreen() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ which, file }) => {
      const core = defaultCore();
      if (!file) await without(which);
      else {
        const { blob, width, height } = await plainJpeg(file);
        if (height <= width) throw new Error("a screenshot of your phone is taller than wide ♡");
        const { upload } = await uploadFile(blob, { mime: "image/jpeg", width, height, thumbEdge: 960 });
        try {
          await without(which);
          await core.send(SCREEN, { which, width, height, setAt: Date.now() }, { uploads: [upload] });
        } catch (error) {
          await core.uploadDiscard(upload).catch(() => {});
          throw error;
        }
      }
      await core.loveNote().catch(() => {});
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: screensKey }),
  });
}

const NONE = { on: null, live: false, lock: false, wallpapers: false, wallpaper: false, available: false };
/** This phone's switch; `lock` and `wallpapers`: what this build can do (request 506: neither yet); `available: false` on the website and on builds before 20. */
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

export function useSetDrawnPrefs() {
  const queryClient = useQueryClient();
  return useMutation({
    /** `{ on }`, or `{ wallpaper: file | null }`. */
    mutationFn: async ({ on, wallpaper }) => {
      const core = defaultCore();
      if (typeof on === "boolean") await core.drawnPrefs({ on });
      if (wallpaper === null) await core.wallpaperPhoto(null);
      else if (wallpaper) {
        const { blob } = await plainJpeg(wallpaper);
        const stage = await core.mediaStage();
        const bytes = new Uint8Array(await blob.arrayBuffer());
        try {
          for (let at = 0; at < bytes.length; at += 384 * 1024) {
            let text = "";
            for (const byte of bytes.subarray(at, at + 384 * 1024)) text += String.fromCharCode(byte);
            await core.mediaAppend(stage, btoa(text));
          }
          await core.wallpaperPhoto(stage);
        } catch (error) {
          await core.mediaDiscard(stage).catch(() => {});
          throw error;
        }
      }
      return readDrawnPrefs();
    },
    onSuccess: (data) => queryClient.setQueryData(prefsKey, data),
  });
}
