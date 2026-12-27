// Signing in and out (ACCOUNTS.md sections 1, 2, 7 and 8), over the app's own AuthPlugin
// (ios/App/App/AuthPlugin.swift). No third-party sign-in plugin.
//
//   Sign in with Apple   POST /auth/apple/nonce → the Apple sheet (nonce hashed) → POST /auth/apple
//   Passkeys             POST /auth/passkey/{login|register}/options → the passkey sheet → …/verify
//   Development          POST /auth/dev/sign-in (development builds only; production answers 404)
//
// Every sign-in answers the session (lib/api.js keeps it). `needsAge` sends the person to the
// birth-year step; `newAccount` tells the core to make keys rather than restore them.
import { Capacitor } from "@capacitor/core";
import { appleNameOf, askDeclaredAge } from "./age.js";
import { ApiError, api, appAuthPlugin, lastSignIn, previousSession, rememberSignIn, setSessionTokens } from "./api.js";

/* global __APP_BUNDLE_VERSION__ */
const VERSION = typeof __APP_BUNDLE_VERSION__ === "string" ? __APP_BUNDLE_VERSION__ : "dev";

const native = () => Capacitor.isNativePlatform() && Capacitor.isPluginAvailable("AppAuth");
// Never returned from an async function or awaited itself (a plugin object answers `then`).
const auth = () => appAuthPlugin();

/** A sign-in the person cancelled (closing Apple's or the passkey sheet). */
export const isCancelled = (error) => error?.code === "cancelled";

/** Whether this build can sign in with Apple and passkeys (the iPhone app). */
export const canSignInNatively = () => native();

/**
 * What the server is told about this device. `replace`: at the 5-device cap, the one this replaces.
 * `previous` (#359 2b): the session this phone set aside (it ran out, or someone else signed in over
 * it): the same person's sign-in carries on as that device (server/auth/tokens.js deviceForSignIn).
 */
export function deviceInfo({ replace } = {}) {
  const ios = Capacitor.isNativePlatform();
  const previous = previousSession();
  return { platform: ios ? "ios" : "web", label: ios ? "iPhone" : "Browser", appVersion: VERSION.slice(0, 40), ...(replace ? { replace } : {}), ...(previous ? { previous } : {}) };
}

/** `method` (and `passkey`, its id): remembered for "welcome back" the next time (request 559). */
const signedIn = async (data, method, passkey = null) => {
  await setSessionTokens(data);
  if (data?.userId) await rememberSignIn({ method, userId: data.userId, passkey });
  return data;
};

let appleName = null;
/** The given name Apple shared on this sign-in (phase 6b): for the name step to prefill; never sent. */
export const appleNameForCard = () => appleName;

/** Apple's Declared Age Range on this phone: { declared } for POST /account/age, or null to ask the birth year. */
export const declaredAge = () => askDeclaredAge(native() ? () => auth().ageRange() : null);

/** Sign in with Apple: a new account the first time, the same one after. */
export async function signInWithApple({ replace } = {}) {
  const { nonce } = await api("/auth/apple/nonce", { method: "POST", body: {} });
  const answer = await auth().appleSignIn({ nonce });
  appleName = appleNameOf(answer) ?? appleName;
  return signedIn(await api("/auth/apple", { method: "POST", body: { identityToken: answer.identityToken, ...(answer.authorizationCode ? { authorizationCode: answer.authorizationCode } : {}), device: deviceInfo({ replace }) } }), "apple");
}

/**
 * Sign in with a passkey already on this phone (or another, through iCloud Keychain). `passkey`: only that
 * one is offered (request 559: the one they last used; a phone may still hold a deleted account's).
 */
export async function signInWithPasskey({ replace, passkey = null } = {}) {
  const options = await api("/auth/passkey/login/options", { method: "POST", body: {} });
  const { response } = await auth().passkeyLogin({ options: passkey ? { ...options, allowCredentials: [{ type: "public-key", id: passkey }] } : options });
  return signedIn(await api("/auth/passkey/login/verify", { method: "POST", body: { response, device: deviceInfo({ replace }) } }), "passkey", response?.id);
}

/** A new account with a new passkey. */
export async function signUpWithPasskey() {
  const options = await api("/auth/passkey/register/options", { method: "POST", body: {} });
  const { response } = await auth().passkeyRegister({ options });
  return signedIn(await api("/auth/passkey/register/verify", { method: "POST", body: { response, device: deviceInfo() } }), "passkey", response?.id);
}

/** Request 559, "welcome back": the way they last signed in on this phone, with exactly that passkey. */
export function signInAsBefore({ replace } = {}) {
  const last = lastSignIn();
  if (last?.method === "apple") return signInWithApple({ replace });
  if (last?.method === "dev" && import.meta.env.DEV) return devSignIn({ userId: last.userId, replace });
  return signInWithPasskey({ replace, passkey: last?.passkey });
}

/** Adds a passkey to the signed-in account (so it can sign in without Apple too). */
export async function addPasskey() {
  const options = await api("/auth/passkey/register/options", { method: "POST", body: {} });
  const { response } = await auth().passkeyRegister({ options });
  return api("/auth/passkey/register/verify", { method: "POST", body: { response, device: deviceInfo() } });
}

/** The development sign-in: seat "a" or "b" of the development space, or a brand-new person. */
export async function devSignIn({ seat, userId, adult, replace } = {}) {
  return signedIn(
    await api("/auth/dev/sign-in", { method: "POST", body: { ...(seat ? { seat } : {}), ...(userId ? { userId } : {}), ...(adult === false ? { adult } : {}), device: deviceInfo({ replace }) } }),
    "dev",
  );
}

/**
 * The fresh sign-in deletion and starting over ask for (ACCOUNTS.md section 7): the same Apple ID or
 * one of this account's passkeys, just now. `method` is "apple", "passkey" or, in development,
 * "dev"; `purpose` is "delete" or "start-over". Returns the body for POST /account/<purpose>.
 */
export async function freshProof(method, purpose = "delete") {
  if (method === "dev" && import.meta.env.DEV) return { dev: true };
  if (method === "passkey") {
    const options = await api(`/account/${purpose === "start-over" ? "start-over" : "delete"}/options`, { method: "POST", body: {} });
    const { response } = await auth().passkeyLogin({ options });
    return { passkey: response };
  }
  const { nonce } = await api("/auth/apple/nonce", { method: "POST", body: {} });
  const answer = await auth().appleSignIn({ nonce });
  if (!answer.authorizationCode) throw new ApiError(400, { error: "no_code", message: "Apple didn't give a code. Try again." });
  return { apple: { identityToken: answer.identityToken, authorizationCode: answer.authorizationCode } };
}

/**
 * Face ID (or the passcode) before leaving or deleting. Resolves true when confirmed; on the
 * website, or on a phone with no passcode, the sheet's own confirm button is the confirmation.
 * `overLock`: asked by the app lock, over its own locked screen (or the opening), so the app
 * switcher's cover stays down while the prompt is up (lists/123): nothing private is under it.
 */
export async function confirmItsYou(reason, { overLock = false } = {}) {
  if (!native()) return true;
  try {
    const { confirmed } = await auth().confirmItsYou({ reason, overLock });
    return Boolean(confirmed);
  } catch (error) {
    if (isCancelled(error) || error?.code === "not_confirmed") return false;
    throw error;
  }
}

let appleButton = null;
/** Apple's own button, drawn by iOS (a PNG data URL), or null off the phone. */
export function appleButtonImage({ width = 300, height = 50, radius = 14, style = "black" } = {}) {
  if (!native()) return Promise.resolve(null);
  appleButton ??= auth()
    .appleButton({ width, height, radius, style, type: "signIn" })
    .then(({ image }) => image ?? null)
    .catch(() => null);
  return appleButton;
}

/** The extension key in the Keychain group the widgets and the notification extension share. */
export async function keepExtensionKey(key) {
  if (!native()) return;
  if (key) await auth().setExtensionKey({ key });
  else await auth().clearExtensionKey().catch(() => {});
}
