// The app page's Content-Security-Policy for pictures, video and sound (phase 6d, QC6 F3): what an
// <img>, <video> or <audio> (or a CSS background) may load. Sealed content can't name an address of
// its own choosing and have the phone fetch it (that gives away its IP address and acts as a read
// receipt); the checks in src/lib/chatItems.js refuse such items, and this is the backstop.
// vite.config.js writes it into index.html's meta tag, with the API's origin of the build.
//
// - the page itself, data: and blob: (previews made on the phone), and the app's media scheme
//   (sealed files the app opens itself, ios/App/App/MediaScheme.swift);
// - the API's origin;
// - KLIPY's media host (GIFs in direct mode, phase 6c);
// - the music services' cover hosts (song cards and the music player: Apple Music, Spotify,
//   YouTube, SoundCloud), and Apple's 30-second previews for sound;
// - Openverse's thumbnails, in the quiz photo picker only before a photo is picked (a picked one is
//   copied into our own storage: src/world/play/quizzes/openverse.js).

export const MEDIA_SCHEME = "ilov3u-media";
export const GIF_HOSTS = ["https://static.klipy.com"];
export const MUSIC_COVER_HOSTS = ["https://*.mzstatic.com", "https://i.scdn.co", "https://*.spotifycdn.com", "https://i.ytimg.com", "https://*.sndcdn.com"];
export const MUSIC_PREVIEW_HOSTS = ["https://audio-ssl.itunes.apple.com"];
export const STOCK_PHOTO_HOSTS = ["https://api.openverse.org"];

/** The policy for a build whose API is at `apiOrigin` ("" when the page and the API share one). */
export function appContentPolicy({ apiOrigin = "" } = {}) {
  const base = ["'self'", "data:", "blob:", `${MEDIA_SCHEME}:`, ...(apiOrigin ? [new URL(apiOrigin).origin] : []), ...GIF_HOSTS];
  return [`img-src ${[...base, ...MUSIC_COVER_HOSTS, ...STOCK_PHOTO_HOSTS].join(" ")}`, `media-src ${[...base, ...MUSIC_PREVIEW_HOSTS].join(" ")}`].join("; ");
}
