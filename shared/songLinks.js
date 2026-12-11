// Song links (MIGRATION-MAP §5): Apple Music, Spotify, YouTube, SoundCloud and niconico links, and
// plain audio files. The server's song routes and the phone's chat song cards both read links
// through here; a chat song card holds the link only, and the phone fetches its preview.
// Unknown links are rejected with a message that says which kinds of links work.

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

export function parseSongUrl(input) {
  let url;
  try {
    url = new URL(String(input).trim());
  } catch {
    return { error: "That doesn't look like a link. Paste the full address, starting with https://" };
  }
  // Apple Music (MIGRATION-MAP §5): a song (…/album/<name>/<id>?i=<song>, …/song/<name>/<id>) or an album.
  if (url.hostname === "music.apple.com" || url.hostname === "geo.music.apple.com") {
    const song = url.searchParams.get("i") ?? url.pathname.match(/\/song\/(?:[^/]+\/)?(\d+)/)?.[1];
    const album = url.pathname.match(/\/album\/(?:[^/]+\/)?(\d+)/)?.[1];
    const id = song ?? album;
    if (!id || !/^\d+$/.test(id)) return { error: "Use an Apple Music song or album link." };
    return { provider: "apple", embedId: id, url: url.href, kind: song ? "song" : "album" };
  }
  const host = url.hostname.replace(/^(www|m|music)\./, "");

  if (host === "youtu.be" || host === "youtube.com" || host === "youtube-nocookie.com") {
    let id = host === "youtu.be" ? url.pathname.slice(1) : url.searchParams.get("v");
    if (!id) {
      const match = url.pathname.match(/^\/(?:shorts|embed|live)\/([^/?#]+)/);
      id = match?.[1];
    }
    if (!id || !YOUTUBE_ID.test(id)) return { error: "That YouTube link is missing the video part." };
    return { provider: "youtube", embedId: id, url: `https://www.youtube.com/watch?v=${id}` };
  }

  if (host === "open.spotify.com") {
    const match = url.pathname.match(/^\/(?:intl-[a-z-]+\/)?(track|album|playlist|episode)\/([A-Za-z0-9]+)/);
    if (!match) return { error: "Use a Spotify track, album or playlist link." };
    return { provider: "spotify", embedId: `${match[1]}/${match[2]}`, url: `https://open.spotify.com/${match[1]}/${match[2]}` };
  }

  if (host === "soundcloud.com" || host === "on.soundcloud.com") {
    return { provider: "soundcloud", embedId: url.href, url: url.href };
  }

  if (host === "nicovideo.jp" || host === "nico.ms" || host === "sp.nicovideo.jp") {
    const match = url.pathname.match(/((?:sm|nm|so)\d+)/);
    if (!match) return { error: "That niconico link is missing the video number (like sm15630734)." };
    return { provider: "niconico", embedId: match[1], url: `https://www.nicovideo.jp/watch/${match[1]}` };
  }

  if (/\.(mp3|m4a|aac|wav|ogg|opus)(\?|$)/i.test(url.pathname)) {
    return { provider: "audio", embedId: url.href, url: url.href };
  }

  return { error: "Paste a YouTube, Spotify, SoundCloud or niconico link." };
}


/** The link when a message is one music link and nothing else (it goes as a song card), else null. */
export function lonelySongLink(text) {
  const value = String(text ?? "").trim();
  if (!/^https:\/\/\S+$/.test(value)) return null;
  const parsed = parseSongUrl(value);
  return parsed.error || parsed.provider === "audio" ? null : { ...parsed, url: parsed.provider === "apple" ? value : parsed.url };
}
