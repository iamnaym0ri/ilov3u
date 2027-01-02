import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { lastSignIn, onSessionPaused, sessionEndReason, sessionPaused } from "../../lib/api.js";
import { adoptSignIn } from "../../lib/session.js";
import { appleButtonImage, canSignInNatively, devSignIn, isCancelled, signInAsBefore, signInWithApple, signInWithPasskey, signUpWithPasskey } from "../../lib/auth.js";
import { usePagesPublished } from "../../lib/sitePages.js";
import LegalSheet from "../../world/legal/LegalSheet.jsx";
import { deviceHint } from "../../world/me/deviceWords.js";
import { carryOn, stayHere, tellStage } from "../../world/onboarding/journey/journey.js";
import { Step, Working } from "../../world/onboarding/journey/ui.jsx";
import { heroNextOpen } from "./index.js";
import SiteFooter from "./SiteFooter.jsx";
import "./AppSignIn.css";

/** The sign-up gate's answer (server/auth/signupGate.js): sign-up waits for the legal pages. */
export const SIGNUP_SOON = "sign-up opens soon ♡";
/** The same, for a new passkey in the app: Sign in with Apple from the app still makes accounts. */
export const SIGNUP_WITH_APPLE = "for now, start with Sign in with Apple ♡";

/** What went wrong with a sign-in (`method`: which button), in plain words. */
export function unlockErrorMessage(error, method = null) {
  if (!error) return null;
  if (error.code === "signup_closed") return method === "new-passkey" && canSignInNatively() ? SIGNUP_WITH_APPLE : SIGNUP_SOON;
  if (error.status === 404) return "signing in here isn’t available in this version.";
  if (error.code === "under_age") return error.message;
  if (error.code === "account_closed") return "this account was closed.";
  // #344 B3: an Apple account whose account we closed can't start again: our words, how to appeal.
  if (error.code === "account_closed_by_us") return error.message || CLOSED_BY_US;
  // lists/100 A4: moderation paused it; the server sends the words it left (lib/moderation.js).
  if (error.code === "account_suspended") return error.message || "this account is paused after a report.";
  // Request 559: the phone still offers passkeys of accounts that are gone.
  if (error.code === "bad_passkey") return "that passkey isn’t one we know. it may belong to an account that was deleted. try another passkey, or another way in.";
  if (error.status === 429) return "too many tries. please wait a minute, then try again.";
  if (error.code === "unavailable") return "signing in isn’t available on this phone right now.";
  if (!error.status && !error.code) return "couldn’t connect. check your internet connection and try again.";
  return "we couldn’t sign you in right now. please try again in a moment.";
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
    title: "this phone was signed out",
    line: "that happens when it’s signed out from another of your devices, or when the account was deleted. what it kept was removed. sign in to carry on.",
  },
  expired: {
    title: "welcome back",
    line: "sign in to carry on. nothing was removed: everything here is just as you left it.",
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

/** Apple's own button, drawn by iOS (its words until the picture is there). */
const AppleButton = ({ image, busy, onClick }) => (
  <button type="button" className="app-signin__apple" onClick={onClick} disabled={Boolean(busy)} aria-busy={busy === "apple" || undefined} aria-label="Sign in with Apple">
    {image ? <img src={image} alt="" width="300" height="52" /> : <span>Sign in with Apple</span>}
  </button>
);

/**
 * The sign-in screen (ACCOUNTS.md section 1): Sign in with Apple (Apple's own button, drawn by iOS),
 * and passkeys ("Use a passkey", or make one). No passwords, no email. A session that ended on its
 * own is explained calmly. Development builds add the development sign-in (seat a, seat b, a new
 * person); release builds leave it out entirely. `?dev-seat=a` signs straight in (development).
 *
 * `title`, `at`, `steps`, `atSays`, `onBack`: it came after the slideshow (AppEntry.jsx): the dots are full, and back is its last page.
 *
 * It's the first screen of the first-run journey (world/onboarding/journey): the two of them on their
 * little world. Signed in, it stays up, its hearts beating, until the next step is ready to take over.
 */
export default function AppSignIn({ onUnlocked, title, line, at, steps, atSays, onBack }) {
  const queryClient = useQueryClient();
  const dev = import.meta.env.DEV;
  const native = canSignInNatively();
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const [apple, setApple] = useState(null);
  const [full, setFull] = useState(null);
  // The device being signed out in this phone's place.
  const [leaving, setLeaving] = useState(null);
  // #359 (lists/113): a paused phone shows the sign-in only after "use another account".
  const [another, setAnother] = useState(false);
  // Request 559: how they last signed in here: one button, and the other ways behind "another way".
  const [before] = useState(() => lastSignIn());
  // #359: our words on a paused phone name the help & contact page once it's published; it opens here.
  const [help, setHelp] = useState(false);
  const pages = usePagesPublished();
  // #344 B4 (finding 7): a breach notice reaches a suspended account here, under the pause's words.
  const [notices, setNotices] = useState([]);
  // #352: paused, our words with it (each answer brings them again).
  const [paused, setPaused] = useState(() => sessionPaused());
  useEffect(() => onSessionPaused(setPaused), []);
  const one = Boolean(before && (native || (dev && before.method === "dev")) && !paused && !another);
  const ended = paused ? PAUSED : (ENDED[sessionEndReason()] ?? null);
  const shown = paused
    ? [...(paused.message ? [{ at: "paused", text: paused.message }] : []), ...paused.notices.filter((n) => typeof n?.text === "string")]
    : notices;

  // A problem shows on the stage too, not only in words.
  const said = useRef(null);
  useEffect(() => {
    if (error && error !== said.current) tellStage("error");
    said.current = error;
  }, [error]);

  // Asks again now (the request itself asks the server first, lib/api.js); still paused, it stays.
  async function checkAgain() {
    if (busy) return;
    setBusy("check");
    carryOn();
    try {
      await adoptSignIn(queryClient);
      setPaused(sessionPaused());
      onUnlocked?.();
    } catch {
      stayHere();
      setPaused(sessionPaused());
    } finally {
      setBusy(null);
    }
  }

  useEffect(() => {
    let live = true;
    appleButtonImage({ width: 300, height: 52, radius: 16, ...(document.documentElement.dataset.scheme === "dark" ? { style: "white" } : {}) }).then((image) => live && setApple(image));
    return () => {
      live = false;
    };
  }, []);

  async function run(method, start, replace) {
    if (busy) return;
    setBusy(method);
    setLeaving(replace ?? null);
    setError(null);
    // Choosing a device, the list stays (its button working) until there's an answer.
    if (!replace) setFull(null);
    setNotices([]);
    try {
      const data = await start(replace ? { replace } : {});
      // This screen holds until the next one is there.
      carryOn();
      await adoptSignIn(queryClient);
      heroNextOpen();
      onUnlocked?.(data);
    } catch (problem) {
      stayHere();
      if (isCancelled(problem)) return;
      if (problem?.code === "too_many_devices") setFull({ method, start, devices: problem.body?.devices ?? [] });
      else {
        setError(unlockErrorMessage(problem, method));
        // That passkey can't open anything now: the other ways are there at once.
        if (problem?.code === "bad_passkey") setAnother(true);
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

  if (full)
    return (
      <Step
        key="full"
        act="quiet"
        title="[five devices] already"
        how="pop"
        line="you’re signed in on five. choose one to sign out, and this phone takes its place."
        onBack={() => setFull(null)}
        busy={Boolean(busy)}
        foot={
          <button type="button" className="app-signin__link" onClick={() => setFull(null)} disabled={Boolean(busy)}>
            keep them all
          </button>
        }
      >
        <div className="app-signin__form jy-devices" role="group" aria-label="Choose a device to sign out">
          {full.devices.map((device) => (
            <button key={device.id} type="button" className="app-signin__choice" onClick={() => run(full.method, full.start, device.id)} disabled={Boolean(busy)} aria-busy={(busy && leaving === device.id) || undefined}>
              <Working busy={busy && leaving === device.id} said="signing it out…">
                <span>{device.label || "A device"}</span>
                {/* The same words as settings → devices ("last used 12/14/2026" before: the web view's own date). */}
                <small>{deviceHint(device)}</small>
              </Working>
            </button>
          ))}
        </div>
        <p className="app-signin__error" role="alert">
          {error}
        </p>
      </Step>
    );

  return (
    <Step
      key={paused ? "paused" : "signin"}
      act={ended ? "quiet" : "world"}
      title={ended?.title ?? (one ? "welcome [back]" : title) ?? "a little world [for two]"}
      how={ended ? "rise" : "pop"}
      line={ended?.line ?? line ?? (one ? "sign in, and everything of yours comes back." : native ? "no password, no email. your name and pictures stay between the two of you." : undefined)}
      className="jy--signin"
      at={at}
      atSays={atSays}
      steps={steps}
      onBack={onBack}
      busy={Boolean(busy)}
      foot={
        <>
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
          {one && (
            <>
              {before.method === "apple" ? (
                <AppleButton image={apple} busy={busy} onClick={() => run("apple", signInAsBefore)} />
              ) : (
                <button type="button" className="app-signin__passkey" onClick={() => run("passkey", signInAsBefore)} disabled={Boolean(busy)} aria-busy={busy === "passkey" || undefined}>
                  <Working busy={busy === "passkey"} said="opening…">
                    <KeyGlyph />
                    {before.method === "dev" ? "continue (development)" : "continue with your passkey"}
                  </Working>
                </button>
              )}
              <button type="button" className="app-signin__link" onClick={() => setAnother(true)} disabled={Boolean(busy)}>
                another way
              </button>
            </>
          )}
          {native && !one && (!paused || another) && (
            <>
              <AppleButton image={apple} busy={busy} onClick={() => run("apple", signInWithApple)} />
              <button type="button" className="app-signin__passkey" onClick={() => run("passkey", signInWithPasskey)} disabled={Boolean(busy)} aria-busy={busy === "passkey" || undefined}>
                <Working busy={busy === "passkey"} said="opening…">
                  <KeyGlyph />
                  Use a passkey
                </Working>
              </button>
              <button type="button" className="app-signin__link" onClick={() => run("new-passkey", () => signUpWithPasskey())} disabled={Boolean(busy)}>
                New here? Make a passkey
              </button>
            </>
          )}
          {!native && !dev && <p className="app-signin__line">Open ilov3u on your iPhone to sign in.</p>}
          {dev && !one && (!paused || another) && (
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
          {!native && !dev && <SiteFooter />}
        </>
      }
    >
      {paused && <Notices notices={shown} />}
      {(!paused || another) && <LegalLinks />}
      <p className="app-signin__error" role="alert" aria-atomic="true">
        {error ?? ""}
      </p>
      {!paused && <Notices notices={shown} />}
    </Step>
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
