import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { sessionEndReason } from "../../lib/api.js";
import { adoptSignIn } from "../../lib/session.js";
import { appleButtonImage, canSignInNatively, devSignIn, isCancelled, signInWithApple, signInWithPasskey, signUpWithPasskey } from "../../lib/auth.js";
import { pageUrl } from "../../lib/sitePages.js";
import "./AppSignIn.css";

/** What went wrong with a sign-in, in plain words. */
export function unlockErrorMessage(error) {
  if (!error) return null;
  if (error.status === 404) return "Signing in here isn't available in this version.";
  if (error.code === "under_age") return error.message;
  if (error.code === "account_closed") return "This account was closed.";
  if (error.status === 429) return "Too many tries. Please wait a minute, then try again.";
  if (error.code === "unavailable") return "Signing in isn't available on this phone right now.";
  if (!error.status && !error.code) return "Couldn't connect. Check your internet connection and try again.";
  return "We couldn't sign you in right now. Please try again in a moment.";
}

/** How a session that ended on its own is explained (lib/api.js sessionEndReason). */
const ENDED = {
  revoked: {
    title: "This phone was signed out",
    line: "That happens when it's signed out from another of your devices, or when something about the sign-in looked unsafe. What it kept was removed. Sign in to carry on.",
  },
  expired: {
    title: "Welcome back",
    line: "It's been a while, so this phone signed out. Sign in to carry on; everything here is as you left it.",
  },
};

/** A key glyph for the passkey button (original). */
function KeyGlyph() {
  return (
    <svg className="app-signin__glyph" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M8.6 14.9a3.9 3.9 0 1 1 2.9-6.5 3.9 3.9 0 0 1-2.9 6.5zM11.6 12.5l7.9-.1M16.6 12.4v2.6M19.2 12.4v2" />
    </svg>
  );
}

/**
 * The sign-in screen (ACCOUNTS.md section 1): Sign in with Apple (Apple's own button, drawn by iOS),
 * and passkeys ("Use a passkey", or make one). No passwords, no email. A session that ended on its
 * own is explained calmly. Development builds add the development sign-in (seat a, seat b, a new
 * person); release builds leave it out entirely. `?dev-seat=a` signs straight in (development).
 */
export default function AppSignIn({ onUnlocked, title, line }) {
  const queryClient = useQueryClient();
  const dev = import.meta.env.DEV;
  const native = canSignInNatively();
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const [apple, setApple] = useState(null);
  const [full, setFull] = useState(null);
  const ended = ENDED[sessionEndReason()] ?? null;

  useEffect(() => {
    let live = true;
    appleButtonImage({ width: 300, height: 52, radius: 16 }).then((image) => live && setApple(image));
    return () => {
      live = false;
    };
  }, []);

  async function run(method, start, replace) {
    if (busy) return;
    setBusy(method);
    setError(null);
    setFull(null);
    try {
      const data = await start(replace ? { replace } : {});
      await adoptSignIn(queryClient);
      onUnlocked?.(data);
    } catch (problem) {
      if (isCancelled(problem)) return;
      if (problem?.code === "too_many_devices") setFull({ method, start, devices: problem.body?.devices ?? [] });
      else setError(unlockErrorMessage(problem));
    } finally {
      setBusy(null);
    }
  }

  const devSeat = dev ? new URLSearchParams(window.location.search).get("dev-seat") : null;
  useEffect(() => {
    if (devSeat === "a" || devSeat === "b") run(`dev-${devSeat}`, (extra) => devSignIn({ seat: devSeat, ...extra }));
  }, [devSeat]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="app-signin" data-ready="true">
      <div className="app-signin__card">
        <p className="app-signin__word" aria-hidden="true">
          ilov3u<span>✦</span>
        </p>
        <h1 className="app-signin__title">{ended?.title ?? title ?? "a little world for two"}</h1>
        {(ended?.line ?? line) && <p className="app-signin__line">{ended?.line ?? line}</p>}

        {full ? (
          <div className="app-signin__form" role="group" aria-label="Choose a device to sign out">
            <p className="app-signin__line">You're signed in on five devices already. Choose one to sign out, and this phone takes its place.</p>
            {full.devices.map((device) => (
              <button key={device.id} type="button" className="app-signin__choice" onClick={() => run(full.method, full.start, device.id)} disabled={Boolean(busy)}>
                {device.label || "A device"}
                <small>last used {new Date(device.lastSeenAt).toLocaleDateString()}</small>
              </button>
            ))}
            <button type="button" className="app-signin__link" onClick={() => setFull(null)}>
              Keep them all
            </button>
          </div>
        ) : (
          <div className="app-signin__form">
            {native && (
              <>
                <button type="button" className="app-signin__apple" onClick={() => run("apple", signInWithApple)} disabled={Boolean(busy)} aria-label="Sign in with Apple">
                  {apple ? <img src={apple} alt="" width="300" height="52" /> : <span>Sign in with Apple</span>}
                </button>
                <button type="button" className="app-signin__passkey" onClick={() => run("passkey", signInWithPasskey)} disabled={Boolean(busy)}>
                  <KeyGlyph />
                  {busy === "passkey" ? "opening…" : "Use a passkey"}
                </button>
                <button type="button" className="app-signin__link" onClick={() => run("new-passkey", () => signUpWithPasskey())} disabled={Boolean(busy)}>
                  New here? Make a passkey
                </button>
              </>
            )}
            {!native && !dev && <p className="app-signin__line">Open ilov3u on your iPhone to sign in.</p>}
            {dev && (
              <div className="app-signin__dev" aria-label="Development sign-in">
                <button type="button" className="app-signin__go" onClick={() => run("dev-a", (extra) => devSignIn({ seat: "a", ...extra }))} disabled={Boolean(busy)}>
                  {busy === "dev-a" ? "opening…" : "seat a (development)"}
                </button>
                <button type="button" className="app-signin__go" onClick={() => run("dev-b", (extra) => devSignIn({ seat: "b", ...extra }))} disabled={Boolean(busy)}>
                  seat b (development)
                </button>
                <button type="button" className="app-signin__go" onClick={() => run("dev-new", (extra) => devSignIn({ adult: false, ...extra }))} disabled={Boolean(busy)}>
                  {busy === "dev-new" ? "opening…" : "new person (development)"}
                </button>
              </div>
            )}
          </div>
        )}
        <p className="app-signin__error" role="alert" aria-atomic="true">
          {error ?? ""}
        </p>
        {native && !full && <p className="app-signin__fine">No password, no email. Your name and pictures stay between the two of you.</p>}
        {!full && <LegalLinks />}
      </div>
    </div>
  );
}

/**
 * The Terms of Use and the Privacy Policy, linked where an account is made (phase 6c): each opens
 * the page on the website, in Safari from the app.
 */
export function LegalLinks() {
  return (
    <p className="app-signin__fine app-signin__legal">
      By signing in you agree to the{" "}
      <a href={pageUrl("terms")} target="_blank" rel="noopener noreferrer">
        Terms of Use
      </a>
      . How your data is handled:{" "}
      <a href={pageUrl("privacy")} target="_blank" rel="noopener noreferrer">
        Privacy Policy
      </a>
      .
    </p>
  );
}
