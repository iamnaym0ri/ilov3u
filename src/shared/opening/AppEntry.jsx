import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import { useSession } from "../../lib/session.js";
import { heldInviteLink, onInviteLink, takeLinkFromAddress } from "../../lib/pairLink.js";
import { lastSignIn, sessionEndReason, sessionPaused } from "../../lib/api.js";
import { isAppShell } from "../../lib/native.js";
import { INTRO_PAGES, introSeen, keepIntroSeen, wantsIntro } from "../../world/onboarding/intro/introSeen.js";
import { InviteCornerContext } from "../../world/onboarding/journey/ui.jsx";
import { setJoining, useJoining } from "../../lib/joining.js";
import { useClearTop } from "./clearTop.js";
import AppSignIn from "./AppSignIn.jsx";
import FrontPage from "./FrontPage.jsx";
import InvitePage from "./InvitePage.jsx";
import PageLoader from "../PageLoader.jsx";

// The slideshow is its own chunk: only a phone that hasn't seen it loads it. If it can't be loaded,
// the sign-in is there instead.
const Intro = lazy(() => import("../../world/onboarding/intro/Intro.jsx").catch(() => ({ default: NoIntro })));
function NoIntro({ onDone }) {
  useEffect(() => onDone(), []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/** The pink, while something is being decided (the builder's own "still loading" block, lists/123). */
function Blank() {
  useClearTop();
  return (
    <div className="app-signin app-signin--blank">
      <PageLoader />
    </div>
  );
}

/**
 * The app's front door ("/" inside the app). Signed in, it goes straight to the world; signed out,
 * it's the sign-in screen, with the slideshow before it the first time. An invite link (`/pair#…`) is
 * held in memory first (lib/pairLink.js), and the world's pairing screen picks it up after the sign-in.
 * In a browser there's nothing to sign in to: the invite has its own page (InvitePage.jsx), and so has
 * everybody else (FrontPage.jsx). Development keeps the sign-in, for its own seats.
 */
export default function AppEntry() {
  const session = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  // Before anything navigates away (and drops the fragment): idempotent, so safe during render.
  const invited = location.pathname === "/pair";
  if (invited) takeLinkFromAddress();
  const signedIn = Boolean(session.data?.me);
  const next = () => (heldInviteLink() ? "/world/pair" : "/world");
  if (invited && !isAppShell()) return <InvitePage />;
  if (!isAppShell() && !import.meta.env.DEV && !signedIn) return <FrontPage />;
  // Still asking who this is: the pink stand-in, with the page loader once the opening has gone
  // (a slow network; lists/123). The opening doesn't count it as a first screen.
  if (session.isPending) return <Blank />;
  if (signedIn) return <Navigate to={next()} replace />;
  return <SignedOut onUnlocked={() => navigate(next(), { replace: true })} />;
}

/**
 * Nobody is signed in. The slideshow (if this phone still has it to see) and the sign-in are one
 * piece: the sign-in is mounted behind the slideshow's last page (`ready`), so the page turns to it like
 * any other and nothing is ever swapped. Back from the sign-in is the last page again.
 */
function SignedOut({ onUnlocked }) {
  const explains = () => Boolean(sessionEndReason() || sessionPaused());
  const [intro, setIntro] = useState(() => wantsIntro({ app: isAppShell(), seen: introSeen(), invited: Boolean(heldInviteLink()), ended: sessionEndReason(), paused: sessionPaused(), back: Boolean(lastSignIn()) }));
  const [ready, setReady] = useState(false);
  const pages = useRef(null);
  // They've reached the sign-in without it (an invite, or they saw it before): that was the first time.
  useEffect(() => {
    if (!intro && isAppShell() && !explains()) keepIntroSeen();
  }, [intro]); // eslint-disable-line react-hooks/exhaustive-deps
  // An invite opened while it plays: on to the sign-in at once.
  useEffect(() => onInviteLink((link) => link && (pages.current ? pages.current.leave() : setIntro(false))), []);
  // request 445 A2: "i have an invite" on every page; tapped, on to the sign-in, then the invite.
  const joining = useJoining();
  const corner = joining
    ? null
    : {
        onTap: () => {
          setJoining(true);
          if (intro && pages.current) pages.current.leave();
          else setIntro(false);
        },
      };
  return (
    <InviteCornerContext.Provider value={corner}>
      {(ready || !intro) && (
        <AppSignIn
          onUnlocked={onUnlocked}
          {...(joining ? { line: "no password, no email. sign in, then you open their invite." } : {})}
          {...(intro ? { title: "all of it, [for two]", at: INTRO_PAGES + 1, steps: INTRO_PAGES, atSays: "the last page: sign in", onBack: () => pages.current?.back() } : {})}
        />
      )}
      {intro && (
        <Suspense fallback={<Blank />}>
          <Intro pages={pages} onReady={() => setReady(true)} onSeen={keepIntroSeen} onDone={() => setIntro(false)} />
        </Suspense>
      )}
    </InviteCornerContext.Provider>
  );
}
