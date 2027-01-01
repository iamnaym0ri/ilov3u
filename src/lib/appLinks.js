// Where an old link lands in the iPhone app's five sections. Notifications, widgets, Siri, quick actions and links inside the content were
// written for the website's one long home page; inside the app each of those places is a tab or a
// pushed screen. Pure, so NativeApp (before navigating) and the shell (for any link) share it, and
// scripts/test-app-links.mjs checks the whole list.

const parse = (to) => {
  if (typeof to !== "string") return { pathname: to.pathname ?? "/world", search: to.search ?? "", hash: to.hash ?? "" };
  const url = new URL(to, "https://app.invalid");
  return { pathname: url.pathname, search: url.search, hash: url.hash };
};

const join = ({ pathname, search, hash }) => `${pathname}${search && search !== "?" ? search : ""}${hash && hash !== "#" ? hash : ""}`;

/**
 * The app's path for a website path (string or { pathname, search, hash }). Returns the same path
 * when nothing needs to change.
 */
export function appPath(to) {
  const { pathname: rawPath, search, hash } = parse(to);
  const pathname = rawPath.length > 1 ? rawPath.replace(/\/+$/, "") : rawPath;
  const params = new URLSearchParams(search);
  const anchor = hash.replace(/^#/, "");

  if (pathname === "/world") {
    // An event's notification: /world?event=<id>#events → that event's own page (events-ui).
    const event = params.get("event");
    if (event) return `/world/events/${encodeURIComponent(event)}`;
    // A note on one of partner A's doodles: /world?gallery=1&doodle=<id>#play-desk → play, doodle open. The question game: /world?ask=1.
    if (anchor === "play-desk" || params.has("doodle") || params.has("gallery") || params.has("paint") || params.has("ask")) {
      const next = new URLSearchParams();
      for (const key of ["doodle", "gallery", "paint", "ask"]) if (params.has(key)) next.set(key, params.get(key));
      const query = next.toString();
      return `/world/play${query ? `?${query}` : ""}`;
    }
    if (anchor === "letters-hub") return "/world/mail";
    if (anchor === "note-jar") return "/world/mail#note-jar";
    if (anchor === "events") return "/world/events";
  }
  // The mail section also redirects these from its own pages; doing it here first avoids a flash.
  if (pathname === "/world/notes" && params.get("open")) return `/world/mail?note=${encodeURIComponent(params.get("open"))}`;
  if (pathname === "/world/letters" && params.get("open")) return `/world/mail?letter=${encodeURIComponent(params.get("open"))}`;
  if (pathname === "/world/settings" || pathname.startsWith("/world/settings/")) return join({ pathname: "/world/me", search, hash });
  return join({ pathname, search, hash });
}

/** The five tabs, in order (2k: shrine, notes & letters, chat, play, us). `match` decides which tab a
 *  path belongs to (pushed screens included). Keys and paths stay what links, widgets and
 *  notifications already use: "home" is the shrine at /world, "me" is Us at /world/me. */
export const APP_TABS = [
  { key: "home", to: "/world" },
  { key: "mail", to: "/world/mail", match: /^\/world\/(mail|letters|notes)(\/|$)/ },
  { key: "chat", to: "/world/chat", match: /^\/world\/(chat|memories)(\/|$)/ },
  { key: "play", to: "/world/play", match: /^\/world\/(play|studio|art|game-lab)(\/|$)/ },
  { key: "me", to: "/world/me", match: /^\/world\/(me|settings)(\/|$)/ },
];

/** Which tab a path is in. Anything else under /world (events, saves, merch) is pushed from home. */
export function tabOf(pathname) {
  return APP_TABS.find((tab) => tab.match?.test(pathname))?.key ?? "home";
}

export const tabRoot = (key) => APP_TABS.find((tab) => tab.key === key)?.to ?? "/world";

/**
 * The history entry a pushed screen goes back to (the one before it in its tab's stack), read while
 * the screen renders: a fresh push or replace isn't in the stack yet, so it is predicted the way the
 * frame's layout effect will file it (shared/AppFrame.jsx, #299 A3). Null when the screen opened on its own.
 */
export function previousEntry(stack, key, type, sameTab) {
  const at = stack.indexOf(key);
  if (at > 0) return stack[at - 1];
  if (at === 0 || !sameTab) return null;
  if (type === "PUSH") return stack[stack.length - 1] ?? null;
  if (type === "REPLACE") return stack[stack.length - 2] ?? null;
  return null;
}
