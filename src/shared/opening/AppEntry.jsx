import { Navigate, useLocation, useNavigate } from "react-router";
import { useSession } from "../../lib/session.js";
import { heldInviteLink, takeLinkFromAddress } from "../../lib/pairLink.js";
import { isAppShell } from "../../lib/native.js";
import AppSignIn from "./AppSignIn.jsx";
import InvitePage from "./InvitePage.jsx";
import PageLoader from "../PageLoader.jsx";

/**
 * The app's front door ("/" inside the app). Signed in, it goes straight to the world; signed out,
 * it's the sign-in screen. An invite link (`/pair#…`) is held in memory first (lib/pairLink.js),
 * and the world's pairing screen picks it up after the sign-in. In a browser there's nothing to sign
 * in to: the invite has its own page (InvitePage.jsx).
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
  // Still asking who this is: the pink stand-in, with the page loader once the opening has gone
  // (a slow network; lists/123). The opening doesn't count it as a first screen.
  if (session.isPending)
    return (
      <div className="app-signin app-signin--blank">
        <PageLoader />
      </div>
    );
  if (signedIn) return <Navigate to={next()} replace />;
  return <AppSignIn onUnlocked={() => navigate(next(), { replace: true })} />;
}
