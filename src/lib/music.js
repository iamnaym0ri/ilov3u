// Music (phase 5b; MIGRATION-MAP section 5, decision M1). Songs are links inside sealed items: the
// shrine's `song` items and the chat's song cards. The phone looks up each link's title, artist,
// cover and preview straight from the music service (lib/songCard.js), so the server never learns
// the song. In the app:
//   - Apple Music through MusicKit (the app's `Music` plugin, ios/App/App/MusicPlugin.swift):
//     catalogue search and artwork for everyone, 30-second previews for everyone, and the full
//     song for Apple Music subscribers, played inside the app;
//   - Spotify and YouTube open their own apps (their SDKs need approvals and accounts);
//   - without MusicKit (the website, or before the owner turns it on for the app) a song plays its
//     preview from the lookup, when there is one.
// Uploads are gone: no files, no `kind: upload` (hosting copyrighted files would need a copyright
// agent and takedowns, even encrypted).
import { registerPlugin } from "@capacitor/core";
import { isNativeApp } from "./native.js";
import { parseSongUrl } from "../../shared/songLinks.js";
import { songPreview } from "./songCard.js";
import { noteWhole } from "./shrineAudio.js";

/** The links a song item may hold (an https link to one of these). */
export const SONG_PROVIDERS = Object.freeze(["apple", "spotify", "youtube", "soundcloud"]);
export const PROVIDER_NAMES = Object.freeze({ apple: "Apple Music", spotify: "Spotify", youtube: "YouTube", soundcloud: "SoundCloud" });

let plugin = null;
/** The app's MusicKit plugin, or null outside the app. */
function musicKit() {
  if (!isNativeApp()) return null;
  plugin ??= registerPlugin("Music");
  return plugin;
}

/**
 * A pasted link as a song item's body (`{ url, title, artist, cover, preview }`), looked up on the
 * phone; `{ error }` for a link we don't take.
 */
export async function songFromLink(link) {
  const parsed = parseSongUrl(link);
  if (parsed.error) return { error: parsed.error };
  if (!SONG_PROVIDERS.includes(parsed.provider)) return { error: "Paste an Apple Music, Spotify or YouTube link." };
  const url = parsed.provider === "apple" ? String(link).trim() : parsed.url;
  const found = (await songPreview(url).catch(() => null)) ?? {};
  const https = (value) => (typeof value === "string" && value.startsWith("https://") ? value : null);
  return { url, title: found.title ?? null, artist: found.artist ?? null, cover: https(found.cover), preview: https(found.preview) };
}

/** What MusicKit can do on this phone: `{ available, authorized, subscriber }`. */
export async function musicStatus() {
  const kit = musicKit();
  if (!kit) return { available: false, authorized: false, subscriber: false };
  try {
    return { available: true, ...(await kit.status()) };
  } catch {
    return { available: false, authorized: false, subscriber: false };
  }
}

/** Asks for Apple Music access (the system's own prompt), once. */
export async function askForMusic() {
  const kit = musicKit();
  if (!kit) return { authorized: false, subscriber: false };
  return kit.authorize();
}

/**
 * Apple Music catalogue search through MusicKit: `[{ id, title, artist, album, artwork, preview,
 * url, duration }]` (at most `limit`). Empty outside the app.
 */
export async function searchCatalog(term, { limit = 12 } = {}) {
  const kit = musicKit();
  const words = String(term ?? "").trim();
  if (!kit || !words) return [];
  const { songs } = await kit.search({ term: words.slice(0, 80), limit });
  return Array.isArray(songs) ? songs : [];
}

/**
 * What's played most on Apple Music in this phone's country today (its own chart), in `searchCatalog`'s
 * shape. Empty outside the app, before the app has the plugin's `charts` (an older build), and when it fails.
 */
export async function popularSongs({ limit = 20 } = {}) {
  const kit = musicKit();
  if (!kit) return [];
  try {
    const { songs } = await kit.charts({ limit });
    return Array.isArray(songs) ? songs : [];
  } catch {
    return [];
  }
}

/** A catalogue result as a song item's body. */
export const songFromCatalog = (song) => ({ url: song.url, title: song.title ?? null, artist: song.artist ?? null, cover: song.artwork ?? null, preview: song.preview ?? null, catalogId: song.id ?? null, ...(Number.isFinite(song.duration) && song.duration > 0 ? { duration: Math.round(song.duration) } : {}) });

/** The Apple Music catalogue id in a link (`…?i=<id>` or `/song/<name>/<id>`), or null. */
export function appleSongId(url) {
  const parsed = parseSongUrl(url ?? "");
  return parsed.provider === "apple" && parsed.kind === "song" ? parsed.embedId : null;
}

/** Plays the whole song inside the app (Apple Music subscribers): true if it started. */
export async function playFull(song) {
  const kit = musicKit();
  const id = song?.catalogId ?? appleSongId(song?.url);
  if (!kit || !id) return false;
  try {
    // request 445 B1: `start` (seconds) plays the whole song from there (the shrine's chosen part).
    const { playing } = await kit.play({ id, ...(Number.isFinite(song?.start) && song.start > 0 ? { start: song.start } : {}) });
    noteWhole(playing);
    return Boolean(playing);
  } catch {
    return false;
  }
}

/** Whether something plays on the phone. Ours counts too, so it's asked only while ours is quiet (songPlayer.js). */
export async function otherAudioPlaying() {
  const kit = musicKit();
  if (!kit?.otherAudio) return false;
  try {
    return Boolean((await kit.otherAudio()).playing);
  } catch {
    return false;
  }
}

/** The whole song's own state: "playing", "paused", "interrupted" (a call) or "stopped"; null when it can't be told (build 20 and older). */
export async function fullState() {
  try {
    return (await musicKit()?.playback())?.state ?? null;
  } catch {
    return null;
  }
}

export async function pauseFull() {
  noteWhole(false);
  await musicKit()?.pause().catch(() => {});
}

/** Opens the song in its own app (Spotify, YouTube, Apple Music). */
export function openSong(url) {
  if (url) window.open(url, "_blank", "noopener");
}
