// What this iPhone lets ilov3u do, and iOS's own questions about it (round 4). One place for the microphone, the camera,
// photos, the location, Apple Music, notifications and the card on the lock screen.
//
// An answer is one word: "on"; "ask" (never asked: asking shows iOS's question); "off" (somebody said no, or switched it
// off: only the iPhone's Settings can change it); "none" (not on this phone); "unknown" (an app from before round 4 that
// can't say: try it and see). The app's part is AppTools (ios/App/App/ToolsPlugin.swift): allows(), ask({ what }) and
// openSettings({ what }); without them the older plugins answer as well as they can.
import { Capacitor, registerPlugin } from "@capacitor/core";
import { location } from "../../lib/location.js";
import { isNativeApp } from "../../lib/native.js";

let plugin = null;
// Never returned from an async function or awaited itself (a plugin object answers `then`).
const tools = () => (plugin ??= registerPlugin("AppTools"));
const native = () => isNativeApp() && Capacitor.isPluginAvailable("AppTools");
const WORDS = new Set(["on", "off", "ask", "none"]);

/** An older app: what its own plugins say. */
const before = {
  async notifications() {
    const { PushNotifications } = await import("@capacitor/push-notifications");
    const { receive } = await PushNotifications.checkPermissions();
    return receive === "granted" ? "on" : receive === "denied" ? "off" : "ask";
  },
  async location() {
    const { status } = await location.status();
    return status === "whenInUse" ? "on" : status === "notDetermined" ? "ask" : "off";
  },
};
const askBefore = {
  async notifications() {
    const { PushNotifications } = await import("@capacitor/push-notifications");
    const { receive } = await PushNotifications.requestPermissions();
    return receive === "granted" ? "on" : "off";
  },
  async location() {
    return (await location.request()).granted ? "on" : "off";
  },
};

/** What the iPhone says about `what` now. */
export async function allowance(what) {
  if (!isNativeApp()) return "unknown";
  if (native()) {
    const all = await tools().allows().catch(() => null);
    if (WORDS.has(all?.[what])) return all[what];
  }
  return (await before[what]?.().catch(() => null)) ?? "unknown";
}

/** iOS's own question, now. It comes once in an app's life, so only when `allowance` says "ask". */
export async function askNow(what) {
  if (native()) {
    const answer = await tools().ask({ what }).catch(() => null);
    if (WORDS.has(answer?.state)) return answer.state;
  }
  return (await askBefore[what]?.().catch(() => null)) ?? "unknown";
}

/** ilov3u's own page in the iPhone's Settings (for notifications, the one with their switch). False when this app can't. */
export const openPhoneSettings = (what = null) =>
  native()
    ? tools()
        .openSettings(what ? { what } : {})
        .then(() => true, () => false)
    : Promise.resolve(false);

/** `fn` each time somebody comes back to the app (from Settings, from the lock screen). Answers how to stop. */
export function onReturn(fn) {
  const back = () => document.visibilityState === "visible" && fn();
  document.addEventListener("visibilitychange", back);
  window.addEventListener("focus", back);
  return () => {
    document.removeEventListener("visibilitychange", back);
    window.removeEventListener("focus", back);
  };
}
