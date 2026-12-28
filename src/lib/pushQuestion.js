// Has iOS asked this person about notifications yet? It only ever asks once, so the first run asks at
// the moment it’s worth something: right after the invite is sent (world/onboarding/PairHome.jsx), or
// else once they’re in the app together (shared/NativeApp.jsx).
import { isNativeApp, registerForPush } from "./native.js";

/** True when asking would show iOS's own question (nothing has been answered on this phone). */
export async function pushNotAskedYet() {
  if (!isNativeApp()) return false;
  const { PushNotifications } = await import("@capacitor/push-notifications");
  const { receive } = await PushNotifications.checkPermissions();
  return receive.startsWith("prompt");
}

/** Resolves once no step of the first run is on screen, so iOS's question never covers one. */
export const stepsDone = () =>
  new Promise((resolve) => {
    const look = () => (document.querySelector(".jy") ? setTimeout(look, 500) : resolve());
    look();
  });

/** #403: how long someone sees their new home before iOS's question covers it. */
export const LOOK_FIRST = 3000;

/**
 * At every launch, signed in: registers with Apple again (the token can change) without asking, so
 * notifications turned off in settings stay off (`registerForPush({ ask: false })` keeps "off"). iOS's
 * question comes only when nothing has been answered on this phone and they're in a space together, and
 * then only once no step of the first run is on screen, and LOOK_FIRST after the last one went: the one
 * who joins sees the app first (#403). "Don't Allow" is final: nothing asks again.
 */
export async function pushAtLaunch({ paired, lookFirst = LOOK_FIRST }) {
  const ask = Boolean(paired) && (await pushNotAskedYet().catch(() => false));
  if (ask) {
    await stepsDone();
    await new Promise((resolve) => setTimeout(resolve, lookFirst));
    // (A step that came back meanwhile is still never covered.)
    await stepsDone();
  }
  return registerForPush({ ask }).catch(() => "off");
}

/** request 568: iOS's own question, only if it never came: as the sketchbook opens, or once a first drawing has come. */
export async function askPushOnce() {
  if (await pushNotAskedYet().catch(() => false)) await registerForPush({ ask: true }).catch(() => {});
}
