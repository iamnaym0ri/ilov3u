// Stand-ins for src/lib/native.js's and src/lib/pushQuestion.js's imports (push-question-hooks.mjs).
// globalThis.__push = { receive, answer, asked, registered } is the phone: what iOS says now, what it
// answers when asked, and what the app did.
export const Capacitor = { isNativePlatform: () => true, isPluginAvailable: () => true };
export const SystemBars = { setStyle: async () => {} };
export const PushNotifications = {
  checkPermissions: async () => ({ receive: globalThis.__push.receive }),
  requestPermissions: async () => {
    globalThis.__push.asked += 1;
    globalThis.__push.receive = globalThis.__push.answer;
    return { receive: globalThis.__push.receive };
  },
  register: async () => {
    globalThis.__push.registered += 1;
  },
  unregister: async () => {},
  addListener: async () => ({ remove: () => {} }),
};
// The icon's badge, as @capawesome/capacitor-badge does it on iOS: set and clear ask for permission
// first (requestAuthorization(.badge)), which is iOS's question while nothing has been answered.
const badgeAsks = async () => {
  if (globalThis.__push.receive.startsWith("prompt")) {
    globalThis.__push.asked += 1;
    globalThis.__push.receive = globalThis.__push.answer;
  }
};
export const Badge = {
  checkPermissions: async () => ({ display: globalThis.__push.receive.startsWith("prompt") ? "prompt" : globalThis.__push.receive }),
  set: async ({ count }) => {
    await badgeAsks();
    globalThis.__push.badge = count;
  },
  clear: async () => {
    await badgeAsks();
    globalThis.__push.badge = 0;
  },
};
// The session: signed in on a device the server knows.
export const API_ORIGIN = "";
export const api = async () => ({});
export const onSessionPaused = () => {};
export const sessionDevice = () => globalThis.__push?.device ?? null;
export const keepExtensionKey = async () => {};
export const setScheme = () => {};
export const holdInviteLink = () => {};
export const pushEnvironment = async () => "production";
