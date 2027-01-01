// Light or dark. The palette has a dark mode (src/styles/palette.css, under :root[data-scheme="dark"]); every screen has been
// gone through in both (round 8). Light unless somebody chooses otherwise on this phone (Us → settings → how it looks).
// `?scheme=dark|light|system` on any address sets it (the two-simulator flow photographs each screen in both); "system"
// follows the phone's setting.

const KEY = "ilov3u.scheme";
export const SCHEMES = Object.freeze(["light", "dark", "system"]);

/** The chosen scheme: "light" unless this phone chose another. */
export function chosenScheme(storage = globalThis.localStorage) {
  try {
    const value = storage?.getItem(KEY);
    return SCHEMES.includes(value) ? value : "light";
  } catch {
    return "light";
  }
}

/** "light" or "dark", for a choice and whether the phone is dark. */
export const resolveScheme = (choice, systemDark = false) => (choice === "system" ? (systemDark ? "dark" : "light") : choice === "dark" ? "dark" : "light");

/** Saves a choice (ignored unless it's one of SCHEMES) and paints with it. */
export function setScheme(choice, { storage = globalThis.localStorage, root = globalThis.document?.documentElement } = {}) {
  if (!SCHEMES.includes(choice)) return chosenScheme(storage);
  try {
    storage?.setItem(KEY, choice);
  } catch {
    // private mode: this visit only
  }
  paint(choice, root);
  return choice;
}

function systemDark() {
  return Boolean(globalThis.matchMedia?.("(prefers-color-scheme: dark)").matches);
}

/** Who colours the clock and the battery above the page (lib/native.js setBarText; main.jsx hands it over). */
let bars = null;

function paint(choice, root) {
  if (!root) return;
  const scheme = resolveScheme(choice, systemDark());
  if (scheme === "dark") root.dataset.scheme = "dark";
  else delete root.dataset.scheme;
  // An open shrine colours them itself, by its scene (shrine/stage/Scene.jsx).
  if (root.dataset.shrine === undefined) bars?.(root.dataset.chatTone ?? scheme);
}

/** Whether a colour ("#rgb", "#rrggbb", with or without its alpha) is a dark one; null when it isn't such a colour. */
export function isDark(colour) {
  const hex = /^#([0-9a-f]{3,8})$/i.exec(String(colour ?? "").trim())?.[1];
  if (!hex) return null;
  const [r, g, b] = (hex.length < 6 ? [...hex].map((c) => c + c) : hex.match(/../g)).map((c) => parseInt(c, 16));
  return 0.299 * r + 0.587 * g + 0.114 * b < 128;
}

/**
 * The open chat's own look over the app's: with a look they chose, the clock and the battery above it
 * and the tab bar under it go with the chat (a night chat in the light app, and the other way round).
 * `colour` is the chat's ground; null: the app's own again.
 */
export function wearChat(colour, root = globalThis.document?.documentElement) {
  if (!root) return;
  const dark = isDark(colour);
  if (dark === null) {
    // (Its colour stays written there, and nobody reads it: taking it off would make the browser go through the whole page.)
    delete root.dataset.chatTone;
  } else {
    root.dataset.chatTone = dark ? "dark" : "light";
    const tabs = String(colour).trim();
    if (root.style.getPropertyValue?.("--chat-tabs") !== tabs) root.style.setProperty("--chat-tabs", tabs);
  }
}

/** The clock and the battery again, for what's under them now. */
export function barsAgain(root = globalThis.document?.documentElement) {
  if (root && root.dataset.shrine === undefined) bars?.(root.dataset.chatTone ?? (root.dataset.scheme === "dark" ? "dark" : "light"));
}

/** At start: reads `?scheme=` (then saves it) or the saved choice, paints, and follows the phone for "system". */
export function startScheme({ location = globalThis.location, root = globalThis.document?.documentElement, onBars = null } = {}) {
  bars = onBars;
  const asked = location?.search ? new URLSearchParams(location.search).get("scheme") : null;
  const choice = asked && SCHEMES.includes(asked) ? setScheme(asked, { root }) : chosenScheme();
  paint(choice, root);
  globalThis.matchMedia?.("(prefers-color-scheme: dark)").addEventListener?.("change", () => {
    if (chosenScheme() === "system") paint("system", root);
  });
  return choice;
}
