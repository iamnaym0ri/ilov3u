// A chat song card (phase 5a; MIGRATION-MAP §5): the message item holds the link only. The phone
// fetches the title, the artist, the cover and (Apple Music) a 30-second preview straight from the
// music service, so the server never learns the song. In the app the request goes natively
// (CapacitorHttp: no browser CORS); the answer is kept in memory only, under ["core"] like the
// opened words (lib/persist.js leaves it out).
import { useQuery } from "@tanstack/react-query";
import { Capacitor, CapacitorHttp } from "@capacitor/core";
import { parseSongUrl } from "../../shared/songLinks.js";

const PROVIDER_NAMES = { apple: "Apple Music", spotify: "Spotify", youtube: "YouTube", soundcloud: "SoundCloud", niconico: "niconico" };

async function getJson(url) {
  if (Capacitor.isNativePlatform()) {
    const response = await CapacitorHttp.get({ url, responseType: "json", connectTimeout: 6000, readTimeout: 6000 });
    if (response.status < 200 || response.status >= 300) throw new Error(`song ${response.status}`);
    return typeof response.data === "string" ? JSON.parse(response.data) : response.data;
  }
  const response = await fetch(url, { signal: AbortSignal.timeout(6000) });
  if (!response.ok) throw new Error(`song ${response.status}`);
  return response.json();
}

/**
 * A song link's preview: { provider, providerName, url, title, artist, cover, preview }. Whatever
 * the service won't say stays null; the card still opens the link.
 */
export async function songPreview(link) {
  const parsed = parseSongUrl(link);
  if (parsed.error) return null;
  const base = { provider: parsed.provider, providerName: PROVIDER_NAMES[parsed.provider] ?? "", url: parsed.provider === "apple" ? link : parsed.url, title: null, artist: null, cover: null, preview: null };
  try {
    if (parsed.provider === "apple") {
      const country = /music\.apple\.com\/([a-z]{2})\//.exec(link)?.[1] ?? "us";
      const data = await getJson(`https://itunes.apple.com/lookup?id=${parsed.embedId}&country=${country}`);
      const hit = data?.results?.[0];
      if (!hit) return base;
      return {
        ...base,
        title: hit.trackName ?? hit.collectionName ?? null,
        artist: hit.artistName ?? null,
        cover: typeof hit.artworkUrl100 === "string" ? hit.artworkUrl100.replace(/100x100bb/, "600x600bb") : null,
        preview: typeof hit.previewUrl === "string" ? hit.previewUrl : null,
      };
    }
    const oembed = {
      youtube: `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(parsed.url)}`,
      spotify: `https://open.spotify.com/oembed?url=${encodeURIComponent(parsed.url)}`,
      soundcloud: `https://soundcloud.com/oembed?format=json&url=${encodeURIComponent(parsed.url)}`,
    }[parsed.provider];
    if (!oembed) return base;
    const data = await getJson(oembed);
    return { ...base, title: data?.title ?? null, artist: data?.author_name ?? null, cover: data?.thumbnail_url ?? null };
  } catch {
    return base;
  }
}

/** The card's preview, fetched once per link while the app is open. */
export function useSongPreview(link) {
  return useQuery({
    queryKey: ["core", "song", link],
    queryFn: () => songPreview(link),
    enabled: Boolean(link),
    staleTime: Infinity,
    gcTime: 30 * 60_000,
    retry: false,
    meta: { persist: false, kinds: [] },
  });
}
