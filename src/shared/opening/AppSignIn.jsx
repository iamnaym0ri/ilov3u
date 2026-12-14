import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { onSessionPaused, sessionEndReason, sessionPaused } from "../../lib/api.js";
import { adoptSignIn } from "../../lib/session.js";
import { appleButtonImage, canSignInNatively, devSignIn, isCancelled, signInWithApple, signInWithPasskey, signUpWithPasskey } from "../../lib/auth.js";
import { usePagesPublished } from "../../lib/sitePages.js";
import LegalSheet from "../../world/legal/LegalSheet.jsx";
import SiteFooter from "./SiteFooter.jsx";
import { heroNextOpen } from "./index.js";
import "./AppSignIn.css";

/** The sign-up gate's answer (server/auth/signupGate.js): sign-up waits for the legal pages. */
export const SIGNUP_SOON = "sign-up opens soon ♡";
/** The same, for a new passkey in the app: Sign in with Apple from the app still makes accounts. */
export const SIGNUP_WITH_APPLE = "for now, start with Sign in with Apple ♡";

/** What went wrong with a sign-in (`method`: which button), in plain words. */
export function unlockErrorMessage(error, method = null) {
  if (!error) return null;
  if (error.code === "signup_closed") return method === "new-passkey" && canSignInNatively() ? SIGNUP_WITH_APPLE : SIGNUP_SOON;
  if (error.status === 404) return "Signing in here isn't available in this version.";
  if (error.code === "under_age") return error.message;
  if (error.code === "account_closed") return "This account was closed.";
  // #344 B3: an Apple account whose account we closed can't start again: our words, how to appeal.
  if (error.code === "account_closed_by_us") return error.message || CLOSED_BY_US;
  // lists/100 A4: moderation paused it; the server sends the words it left (lib/moderation.js).
  if (error.code === "account_suspended") return error.message || "This account is paused after a report.";
  if (error.status === 429) return "Too many tries. Please wait a minute, then try again.";
  if (error.code === "unavailable") return "Signing in isn't available on this phone right now.";
  if (!error.status && !error.code) return "Couldn't connect. Check your internet connection and try again.";
  return "We couldn't sign you in right now. Please try again in a moment.";
}

/**
 * The server's words for a closed Apple account, if its answer had none (server/lib/account.js):
 * without them this can't know whether the help page is published, so it doesn't name it (#359).
 */
export const CLOSED_BY_US = "this apple account’s ilov3u account was closed for breaking our terms, so it can’t start a new one.";

/**
 * #352: moderation paused the account (no erase). Nothing ended: the phone keeps what it holds and
 * asks again each time ilov3u opens (lib/api.js); our words show under it.
 */
export const PAUSED = {
  title: "your account is paused",
  line: "what this phone kept stays here, just as it was, and opens again once the pause is lifted. ilov3u checks each time you open it.",
};

/** How a session that ended on its own is explained (lib/api.js sessionEndReason). */
export const ENDED = {
  // #344 B4 (finding 8): this phone's own words when moderation paused the account and erased its
  // phones (act.mjs suspend --erase).
  suspended: {
    title: "your account is paused",
    line: "ilov3u paused this account after a report, so this phone was signed out and what it kept here was removed. sign in to read our message.",
  },
  revoked: {
    title: "This phone was signed out",
    line: "That happens when it's signed out from another of your devices, or when something about the sign-in looked unsafe. What it kept was removed. Sign in to carry on.",
  },
  expired: {
    title: "Welcome back",
    line: "It's been a while, so this phone signed out. Sign in to carry on; everything here is as you left it.",
  },
};

/** Our messages ("a message from ilov3u"): a pause's words, and any breach notice since. */
function Notices({ notices }) {
  return notices.map((notice, index) => (
    <div key={notice.at ?? index} className="app-signin__notice" role="note">
      <p className="app-signin__notice-title">a message from ilov3u</p>
      <p className="app-signin__notice-text">{notice.text}</p>
    </div>
  ));
}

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
  // #359 (lists/113): a paused phone shows the sign-in only after "use another account".
  const [another, setAnother] = useState(false);
  // #359: our words on a paused phone name the help & contact page once it's published; it opens here.
  const [help, setHelp] = useState(false);
  const pages = usePagesPublished();
  // #344 B4 (finding 7): a breach notice reaches a suspended account here, under the pause's words.
  const [notices, setNotices] = useState([]);
  // #352: paused, our words with it (each answer brings them again).
  const [paused, setPaused] = useState(() => sessionPaused());
  useEffect(() => onSessionPaused(setPaused), []);
  const ended = paused ? PAUSED : (ENDED[sessionEndReason()] ?? null);
  const shown = paused
    ? [...(paused.message ? [{ at: "paused", text: paused.message }] : []), ...paused.notices.filter((n) => typeof n?.text === "string")]
    : notices;

  // Asks again now (the request itself asks the server first, lib/api.js); still paused, it stays.
  async function checkAgain() {
    if (busy) return;
    setBusy("check");
    try {
      await adoptSignIn(queryClient);
      setPaused(sessionPaused());
      onUnlocked?.();
    } catch {
      setPaused(sessionPaused());
    } finally {
      setBusy(null);
    }
  }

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
    setNotices([]);
    try {
      const data = await start(replace ? { replace } : {});
      await adoptSignIn(queryClient);
      heroNextOpen();
      onUnlocked?.(data);
    } catch (problem) {
      if (isCancelled(problem)) return;
      if (problem?.code === "too_many_devices") setFull({ method, start, devices: problem.body?.devices ?? [] });
      else {
        setError(unlockErrorMessage(problem, method));
        if (problem?.code === "account_suspended" && Array.isArray(problem.body?.notices)) setNotices(problem.body.notices.filter((n) => typeof n?.text === "string"));
      }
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
        {paused && <Notices notices={shown} />}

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
            {/* #359 (lists/113): on a paused phone "check again" is the main button; signing in as
                someone else waits behind "use another account". */}
            {paused && (
              <button type="button" className="app-signin__go app-signin__check" onClick={checkAgain} disabled={Boolean(busy)}>
                {busy === "check" ? "checking…" : "check again"}
              </button>
            )}
            {paused && !another && (
              <button type="button" className="app-signin__link" onClick={() => setAnother(true)} disabled={Boolean(busy)}>
                use another account
              </button>
            )}
            {paused && pages.support && (
              <>
                <button type="button" className="app-signin__link" onClick={() => setHelp(true)}>
                  help &amp; contact
                </button>
                <LegalSheet name={help ? "support" : null} onClose={() => setHelp(false)} />
              </>
            )}
            {(!paused || another) && <LegalLinks />}
            {native && (!paused || another) && (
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
            {dev && (!paused || another) && (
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
        {!paused && <Notices notices={shown} />}
        {native && !full && <p className="app-signin__fine">No password, no email. Your name and pictures stay between the two of you.</p>}
      </div>
      {!native && !dev && <SiteFooter />}
    </div>
  );
}

/** The line while the pages aren't published (lists/110 fix 2): no terms nobody can read, no links. */
export const TEST_VERSION_LINE = "this is a test version of ilov3u. the terms and privacy policy arrive before launch ♡";

/**
 * The line by the sign-in buttons (lists/100 B; LEGAL-IN-APP.md section 4), in its exact words at
 * body size: continuing agrees to the terms and confirms the age; the privacy policy is told, not
 * agreed to. "Terms" and "Privacy Policy" open the pages here, in the app, before any sign-in.
 * Until the server says the pages are published (GET /api/pages), it says this is a test version
 * instead, and the server stores no terms version for an account made then (lib/account.js
 * agreedTerms): the app asks once they're published (src/world/legal/TermsSheet.jsx).
 */
export function LegalLinks() {
  const [page, setPage] = useState(null);
  const pages = usePagesPublished();
  if (!pages.terms || !pages.privacy) return <p className="app-signin__legal app-signin__legal--test">{TEST_VERSION_LINE}</p>;
  return (
    <>
      <p className="app-signin__legal">
        By continuing, you agree to the{" "}
        {/* A button is one box on the line: the comma kept with it, so a line never starts with ",". */}
        <span className="app-signin__legal-keep">
          <button type="button" className="app-signin__legal-link" onClick={() => setPage("terms")}>
            Terms
          </button>
          ,
        </span>{" "}
        which have no tolerance for abuse, and confirm you’re 18 or older. The{" "}
        <button type="button" className="app-signin__legal-link" onClick={() => setPage("privacy")}>
          Privacy Policy
        </button>{" "}
        says what we can and can’t see.
      </p>
      <LegalSheet name={page} onClose={() => setPage(null)} />
    </>
  );
}
