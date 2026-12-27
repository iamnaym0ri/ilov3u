// The ways a song can be heard on this phone (round 4). A song is chosen once, but the two of them may listen in
// different services: whoever listens hears it in theirs, whatever it was chosen in. No React and no phone in here.
//
// A song's links (`links: { apple, spotify, youtube }` on its item, all optional) stand beside its own `url`; a
// YouTube link carries its own start (`&t=83s`), so the same link starts there in YouTube too.
import { YOUTUBE_ID, parseSongUrl, startIn } from "../../../shared/songLinks.js";

export const SERVICES = Object.freeze(["apple", "spotify", "youtube"]);
export const SERVICE_NAMES = Object.freeze({ apple: "Apple Music", spotify: "Spotify", youtube: "YouTube", soundcloud: "SoundCloud", niconico: "niconico" });
export const serviceOr = (value, other = null) => (SERVICES.includes(value) ? value : other);

/** A YouTube link as it's kept: the video, and where it starts when that isn't its beginning. */
export const tubeLink = (id, from = 0) => `https://www.youtube.com/watch?v=${id}${from > 0 ? `&t=${Math.round(from)}s` : ""}`;

/** Every link a song has, its own `url` among them: `{ apple, spotify, youtube }`, any of them. */
export function linksFor(song) {
  if (!song) return {};
  const own = parseSongUrl(song.url ?? "");
  const links = {};
  for (const key of SERVICES) {
    const url = song.links?.[key] ?? (own.provider === key ? song.url : null);
    if (url) links[key] = url;
  }
  return links;
}

/** The song in Apple's catalogue, or null: its id as chosen there, or the one in its link. */
export function appleIdOf(song) {
  if (song?.catalogId) return String(song.catalogId);
  const parsed = parseSongUrl(linksFor(song).apple ?? "");
  return parsed.provider === "apple" && parsed.kind === "song" ? parsed.embedId : null;
}

/** One name for a song wherever it plays. */
export const keyOf = (song) => (song ? JSON.stringify([song.id ?? null, song.url, song.links ?? null, song.clip ?? null]) : null);

/**
 * The ways to hear `song`, the best one first: the listener's own service, then YouTube, then Apple's 30 seconds,
 * then a button that opens it somewhere. Never empty for a song that has a link.
 *   `listens`  "apple", "spotify", "youtube", or null while they haven't been asked
 *   `member`   whether this phone has an Apple Music membership (null: not known yet, so it's tried)
 *   `spotify`  whether songs can play through the Spotify app (lib/music.js spotifyReady)
 *   `broken`   the ways that turned out not to work, by `wayKey`
 * Each: `{ by, whole, service, url, from, id? }`. `by`: "apple", "spotify", "youtube", "part" (Apple's 30 seconds)
 * or "open" (it only opens there).
 */
export function waysOf(song, { listens = null, member = null, spotify = false, broken = null } = {}) {
  if (!song) return [];
  const links = linksFor(song);
  const from = song.clip?.whole ? song.clip.start : 0;
  const ways = [];
  const add = (way) => !broken?.has(wayKey(song, way.by)) && ways.push(way);
  const apple = appleIdOf(song);
  if (listens === "apple" && apple && member !== false) add({ by: "apple", whole: true, service: "apple", id: apple, url: links.apple ?? song.url, from });
  if (listens === "spotify" && links.spotify) {
    const parsed = parseSongUrl(links.spotify);
    const track = /^track\/(\w+)$/.exec(parsed.embedId ?? "")?.[1];
    if (spotify && track) add({ by: "spotify", whole: true, service: "spotify", id: `spotify:track:${track}`, url: links.spotify, from });
    else add({ by: "open", whole: true, service: "spotify", url: links.spotify });
  }
  if (links.youtube) {
    const { embedId } = parseSongUrl(links.youtube);
    if (YOUTUBE_ID.test(embedId ?? "")) add({ by: "youtube", whole: true, service: "youtube", id: embedId, url: links.youtube, from: startIn(links.youtube) ?? from });
  }
  if (song.preview) add({ by: "part", whole: false, service: "apple", url: links.apple ?? song.url });
  const open = [listens, "youtube", "apple", "spotify"].find((key) => links[key]);
  const service = open ?? parseSongUrl(song.url ?? "").provider ?? null;
  if (service && !ways.some((way) => way.by === "open")) ways.push({ by: "open", whole: true, service, url: links[open] ?? song.url });
  return ways;
}
export const wayKey = (song, by) => `${by}:${song?.url}:${song?.links?.[by] ?? ""}`;

const seconds = (n) => `${n} second${n === 1 ? "" : "s"}`;
/** How much of it that is, in a few words: what's said before "from YouTube". */
export function muchOf(way, song) {
  if (!way) return "";
  if (way.by === "open") return "opens in";
  if (way.whole) return "the whole song";
  return seconds(Math.min(30, song?.clip && !song.clip.whole ? song.clip.length : 30));
}
