// The ilov3u iPhone app (Capacitor). Everything here
// runs only inside it: on the web, `isNativeApp()` is false and nothing else in this file is
// reached. Plugins load on demand, so browsers never download them, and each one is checked with
// isPluginAvailable first, so an older app build without a plugin simply skips that feature.
import { setScheme } from "./scheme.js";
import { Capacitor, SystemBars } from "@capacitor/core";
import { API_ORIGIN, api, onSessionPaused, sessionDevice } from "./api.js";
import { keepExtensionKey } from "./auth.js";
import { BRAND } from "../../shared/brand.js";
import { holdInviteLink } from "./pairLink.js";
import { pushEnvironment } from "./tools.js";
import { touchesOn } from "./touches.js";

const SERVER = BRAND.keychainServer; // the old Face ID Keychain entry's name (cleared on sign-out)
const PUSH_OFF = "ilov3u:app-push-off"; // partner A turned notifications off inside the app
// The device whose extension key is in the Keychain (asked for once per device).
const EXTENSION_KEY_FOR = "ilov3u:extension-key-for";

export const isNativeApp = () => Capacitor.isNativePlatform();

/**
 * The app's own layout: five sections under a tab bar. True inside
 * the iPhone app. On the website it stays false, so the site keeps its look, except in local
 * development: open any page with `?app=1` (remembered for the tab, `?app=0` turns it off) to build
 * and test the app layout in a browser or the iOS Simulator's Safari. Native-only features (push,
 * haptics, widgets) still check isNativeApp().
 */
export const isAppShell = () => isNativeApp() || (import.meta.env.DEV && devAppPreview());

function devAppPreview() {
  try {
    const flag = new URLSearchParams(window.location.search).get("app");
    if (flag === "1") sessionStorage.setItem("ilov3u:dev-app", "1");
    if (flag === "0") sessionStorage.removeItem("ilov3u:dev-app");
    return sessionStorage.getItem("ilov3u:dev-app") === "1";
  } catch {
    return false;
  }
}

const read = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key, value) => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Private storage unavailable: the app asks for the passphrase next time instead.
  }
};

/** This phone's device id on the server: its session's (every sign-in is a device). */
export const enrolledDevice = () => (isNativeApp() ? sessionDevice() : null);

const biometric = () => import("@capgo/capacitor-native-biometric");

// Opening the app with Face ID isn't built: the session in the Keychain (lib/api.js) is this
// phone's alone. Face ID confirms leaving and deleting (lib/auth.js confirmItsYou). The biometric
// plugin stays only to clear what older builds stored with it (forgetThisPhoneLocally).

/** What this phone keeps for the widgets, and any secret an older build left behind. */
export async function forgetThisPhoneLocally() {
  write("ilov3u:app-device", null);
  write(EXTENSION_KEY_FOR, null);
  await saveWidgetKey(null).catch(() => {});
  const { NativeBiometric } = await biometric();
  await NativeBiometric.deleteCredentials({ server: SERVER }).catch(() => {});
}

/**
 * #352: while moderation has paused the account, nothing of the couple's shows outside the app:
 * the widgets, Siri, the lock screen's and Control Center's buttons and the notification buttons
 * lose this phone's extension key (each finds nothing and says it isn't set up), the delivered
 * notifications go, and the badge clears. The device itself stays enrolled (ilov3u:app-device), so
 * once it's lifted the same device asks for a new key (ensureWidgetKey) and all of it comes back.
 */
export async function hideWhilePaused() {
  if (!isNativeApp()) return;
  write(EXTENSION_KEY_FOR, null);
  await saveWidgetKey(null).catch(() => {});
  const { PushNotifications } = await pushModule();
  await PushNotifications.removeAllDeliveredNotifications().catch(() => {});
  await setBadge(0).catch(() => {});
}
onSessionPaused(() => {
  hideWhilePaused().catch(() => {});
});

/** Signing out on this phone (the session itself ends in lib/account.js signOutHere). */
export async function forgetThisPhone() {
  await forgetThisPhoneLocally();
}

// ---------- notifications ----------

// A Capacitor plugin object answers *every* property as a native method, `then` included, so it must
// never be the result of an async function or an `await`: the promise machinery would call
// `plugin.then()` and fail with "….then() is not implemented on ios". These return the module, and
// each caller takes the plugin off it.
const pushModule = () => import("@capacitor/push-notifications");
let listening = false;

/** Taps on a notification open the page it was about. Registered once, as early as possible. */
export async function listenForNotifications(open) {
  if (!isNativeApp() || listening) return;
  listening = true;
  const { PushNotifications } = await pushModule();
  await PushNotifications.addListener("registration", ({ value }) => {
    const id = enrolledDevice();
    if (!id || !value) return;
    pushEnvironment()
      .then((env) => api(`/devices/${id}/push`, { method: "PUT", body: { token: value, env: env ?? (import.meta.env.DEV ? "development" : "production") } }))
      .catch(() => {});
  });
  // A notification arriving while the app is open shows nothing (AppNotifications.swift willPresent),
  // but the screens that care still hear of it: play together's turn counts refresh at once.
  await PushNotifications.addListener("pushNotificationReceived", (notification) => {
    const data = notification?.data ?? {};
    window.dispatchEvent(new CustomEvent("app:push", { detail: { kind: data.kind ?? null, navigate: data.navigate ?? null } }));
  });
  await PushNotifications.addListener("pushNotificationActionPerformed", ({ actionId, notification }) => {
    // "♡ back" and Reply are sent by the app's Swift code in the background (AppDelegate), so the
    // app never has to open for them; only a tap on the notification or "Open" lands here.
    // "Open ✉" and "Pull one" happen inside the notification itself (ios/App/AppNotificationContent).
    if (["HEART", "REPLY", "OPEN_HERE", "PULL"].includes(actionId)) return;
    const to = notification?.data?.navigate;
    if (typeof to === "string" && to.startsWith("/")) open(to);
  });
}

/** "on" | "off" | "denied" for this install. */
export async function nativePushState() {
  const { PushNotifications } = await pushModule();
  const { receive } = await PushNotifications.checkPermissions();
  if (receive === "denied") return "denied";
  if (receive !== "granted" || read(PUSH_OFF) || !enrolledDevice()) return "off";
  return "on";
}

/** Asks for permission (from a tap, or right after setup) and registers with Apple. */
export async function registerForPush({ ask = true } = {}) {
  if (!enrolledDevice()) return "off";
  if (!ask && read(PUSH_OFF)) return "off";
  const { PushNotifications } = await pushModule();
  let { receive } = await PushNotifications.checkPermissions();
  if (receive.startsWith("prompt") && ask) ({ receive } = await PushNotifications.requestPermissions());
  if (receive !== "granted") return receive === "denied" ? "denied" : "off";
  write(PUSH_OFF, null);
  await PushNotifications.register();
  return "on";
}

export async function turnOffNativePush() {
  write(PUSH_OFF, "1");
  const id = enrolledDevice();
  if (id) await api(`/devices/${id}/push`, { method: "DELETE" }).catch(() => {});
  const { PushNotifications } = await pushModule();
  await PushNotifications.unregister().catch(() => {});
  return "off";
}

export async function tapFeedback() {
  if (!isNativeApp() || !touchesOn()) return;
  const { Haptics, ImpactStyle } = await import("@capacitor/haptics");
  await Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
}

export async function haptic(kind = "light", { always = false } = {}) {
  if (!isNativeApp() || (!always && !touchesOn())) return;
  const { Haptics, ImpactStyle, NotificationType } = await import("@capacitor/haptics");
  const run =
    kind === "success" ? Haptics.notification({ type: NotificationType.Success })
    : kind === "warning" ? Haptics.notification({ type: NotificationType.Warning })
    : kind === "medium" ? Haptics.impact({ style: ImpactStyle.Medium })
    : kind === "selection" ? Haptics.selectionStart().then(() => Haptics.selectionChanged()).then(() => Haptics.selectionEnd())
    : Haptics.impact({ style: ImpactStyle.Light });
  await run.catch(() => {});
}

const has = (plugin) => isNativeApp() && Capacitor.isPluginAvailable(plugin);

/** The status bar's words for what's behind them: white on a "dark" page, dark on a "light" one. */
export function setBarText(side) {
  if (has("SystemBars")) SystemBars.setStyle({ style: side === "dark" ? "DARK" : "LIGHT" }).catch(() => {});
}

// ---------- widgets, notification buttons, Siri (the App Group the Swift side reads) ----------

export const APP_GROUP = BRAND.appGroup;
const bridgeModule = () => import("capacitor-widget-bridge"); // see the note above pushModule

/** Who this phone is, for the widgets: `me` is the session's { id } (shared/people.js). */
async function saveWidgetPerson(widgets, me) {
  // Whose extension key the Keychain holds (Shared.swift AppGroup.userId).
  if (me?.id) await widgets.setItem({ group: APP_GROUP, key: "userId", value: me.id });
}

/**
 * The extension key (ACCOUNTS.md section 2) goes into the Keychain group the widgets and the
 * notification extension share (lib/auth.js keepExtensionKey); the API's address and who this phone
 * is go into the App Group. `null` clears them all.
 */
export async function saveWidgetKey(key, me = null) {
  await keepExtensionKey(key ?? null).catch(() => {});
  if (!has("WidgetBridgePlugin")) return;
  const { WidgetBridgePlugin: widgets } = await bridgeModule();
  const group = APP_GROUP;
  if (key) {
    await widgets.setItem({ group, key: "apiBase", value: API_ORIGIN || BRAND.siteUrl });
    await saveWidgetPerson(widgets, me);
  } else {
    for (const item of ["widgetKey", "seat", "userId", "role", "snapshot"]) await widgets.removeItem({ group, key: item }).catch(() => {});
  }
  await widgets.reloadAllTimelines().catch(() => {});
}

/**
 * The signals' words where the notification extension reads them (App Group "signalWords"), so
 * sealed signals are worded from this version's shared/taps.js, not only the build's own copy.
 */
async function saveSignalWords(widgets) {
  const { signalWordsTable } = await import("../../shared/taps.js");
  await widgets.setItem({ group: APP_GROUP, key: "signalWords", value: JSON.stringify(signalWordsTable()) }).catch(() => {});
}

/** The widgets' and extensions' key for this device: asked for once per device, kept in the Keychain. */
export async function ensureWidgetKey(me) {
  const id = enrolledDevice();
  if (!id || !has("WidgetBridgePlugin")) return;
  const { WidgetBridgePlugin: widgets } = await bridgeModule();
  await saveSignalWords(widgets);
  if (read(EXTENSION_KEY_FOR) === id) return saveWidgetPerson(widgets, me);
  const { key } = await api(`/devices/${id}/extension-key`, { method: "POST", body: {} });
  if (key) {
    await saveWidgetKey(key, me);
    write(EXTENSION_KEY_FOR, id);
  }
}

let lastWidgetReload = 0;
/** Something the widgets show changed (a note opened, the jar drawn, a message read). */
export async function refreshWidgets({ force = false } = {}) {
  if (!has("WidgetBridgePlugin") || (!force && Date.now() - lastWidgetReload < 20_000)) return;
  lastWidgetReload = Date.now();
  const { WidgetBridgePlugin: widgets } = await bridgeModule();
  await widgets.reloadAllTimelines().catch(() => {});
}

// ---------- the icon: badge, quick actions, alternate icons ----------

export async function setBadge(count) {
  if (!has("Badge")) return;
  const { Badge } = await import("@capawesome/capacitor-badge");
  // The badge plugin asks iOS for permission on every set and clear. Before notifications have been
  // answered that is iOS's own question, over whatever is on screen (the joiner's safety code, as the
  // badge first follows what's unread: lists/125). A badge needs the permission anyway, so until
  // it's granted there's nothing to set, and the question keeps its own moment (lib/pushQuestion.js).
  const { display } = await Badge.checkPermissions().catch(() => ({ display: "denied" }));
  if (display !== "granted") return;
  await (count > 0 ? Badge.set({ count }) : Badge.clear()).catch(() => {});
}

/** Long-press on the icon. Each id is routed by NativeApp. */
export const QUICK_ACTIONS = [
  { id: "heart", title: "Send a ♡", description: "thinking of you", iosIcon: "heart.fill" },
  { id: "chat", title: "Open chat", iosIcon: "bubble.left.and.bubble.right.fill" },
  { id: "pull-note", title: "Pull a note", description: "from the jar", iosIcon: "sparkles" },
];

export async function setupQuickActions(onAction) {
  if (!has("AppShortcuts")) return () => {};
  const { AppShortcuts } = await import("@capawesome/capacitor-app-shortcuts");
  await AppShortcuts.set({ shortcuts: QUICK_ACTIONS }).catch(() => {});
  const listener = await AppShortcuts.addListener("click", ({ shortcutId }) => onAction(shortcutId));
  return () => listener.remove();
}

/**
 * The icons to pick from (Settings): always the logo, each time made of something else (brand/logo/themes).
 * `null` is the original. Names match the Xcode icon sets.
 */
export const APP_ICONS = [
  { name: null, label: "original", preview: "/app-icons/original.png" },
  { name: "Blush", label: "blush", preview: "/app-icons/blush.png" },
  { name: "Ruby", label: "love letter", preview: "/app-icons/ruby.png" },
  { name: "Sunset", label: "golden hour", preview: "/app-icons/sunset.png" },
  { name: "Sky", label: "up, up", preview: "/app-icons/sky.png" },
  { name: "Mint", label: "picnic", preview: "/app-icons/mint.png" },
  { name: "Paper", label: "crayon", preview: "/app-icons/paper.png" },
  { name: "Cookie", label: "biscuit", preview: "/app-icons/cookie.png" },
  { name: "Cosy", label: "jumper", preview: "/app-icons/cosy.png" },
  { name: "Night", label: "night sky", preview: "/app-icons/night.png" },
  { name: "Neon", label: "open late", preview: "/app-icons/neon.png" },
  { name: "Gold", label: "gold leaf", preview: "/app-icons/gold.png" },
];

export async function appIconState() {
  if (!has("AppIcon")) return { available: false, current: null };
  const { AppIcon } = await import("@capawesome/capacitor-app-icon");
  const { available } = await AppIcon.isAvailable().catch(() => ({ available: false }));
  if (!available) return { available: false, current: null };
  const { icon } = await AppIcon.getCurrentIcon().catch(() => ({ icon: null }));
  return { available: true, current: icon ?? null };
}

export async function chooseAppIcon(name) {
  const { AppIcon } = await import("@capawesome/capacitor-app-icon");
  if (name) await AppIcon.setIcon({ icon: name });
  else await AppIcon.resetIcon();
}

// ---------- keyboard and deep links ----------

/** Tracks the keyboard so the chat composer can ride on top of it (Keyboard resize mode "none"). */
export async function trackKeyboard() {
  if (!has("Keyboard")) return () => {};
  const { Keyboard } = await import("@capacitor/keyboard");
  const root = document.documentElement;
  const shown = await Keyboard.addListener("keyboardWillShow", ({ keyboardHeight }) => {
    root.style.setProperty("--kb", `${keyboardHeight}px`);
    document.body.classList.add("keyboard-open");
  });
  const hidden = await Keyboard.addListener("keyboardWillHide", () => {
    root.style.setProperty("--kb", "0px");
    document.body.classList.remove("keyboard-open");
  });
  await Keyboard.setAccessoryBarVisible({ isVisible: false }).catch(() => {});
  return () => {
    shown.remove();
    hidden.remove();
  };
}

/** ilov3u://open/world/chat → "/world/chat" (widgets and Siri open the app this way). */
/**
 * Where an opened link goes: `ilov3u://open/world/…` (widgets, shortcuts) to that page; an invite
 * (`https://ilov3u.love/pair#…` as a universal link, or `ilov3u://pair#…`) to "/pair", its secret
 * held in memory by lib/pairLink.js (never put in the address or sent anywhere).
 */
export function deepLinkPath(url) {
  if (holdInviteLink(url)) return "/world/pair";
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== `${BRAND.urlScheme}:` || parsed.host !== "open") return null;
    const path = `${parsed.pathname || "/world"}${parsed.search}${parsed.hash}`;
    return path.startsWith("/world") ? path : null;
  } catch {
    return null;
  }
}

export async function listenForDeepLinks(open) {
  const { App } = await import("@capacitor/app");
  const listener = await App.addListener("appUrlOpen", ({ url }) => {
    const path = deepLinkPath(url);
    // A link may carry the light or dark preview (lib/scheme.js), e.g. for the two-simulator photos.
    const scheme = path ? new URLSearchParams(path.split("?")[1]?.split("#")[0] ?? "").get("scheme") : null;
    if (scheme) setScheme(scheme);
    if (path) open(path);
  });
  return () => listener.remove();
}
