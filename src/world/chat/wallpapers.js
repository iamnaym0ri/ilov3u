// Wallpapers for the chat background: none yet. The source app's were third-party art and stay
// behind; original wallpapers can be added here (key -> { label, url, credit }).
export const WALLPAPERS = {};
/** The link to show: the server's copy when it sent one (signed inside the iPhone app), else ours. */
export const wallpaperUrl = (key, prefs) => prefs?.wallpapers?.[key] ?? WALLPAPERS[key]?.url;
