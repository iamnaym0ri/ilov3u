import { Navigate, useLocation, useNavigate } from "react-router";
import { useSession } from "../../lib/session.js";
import { heldInviteLink, takeLinkFromAddress } from "../../lib/pairLink.js";
import AppSignIn from "./AppSignIn.jsx";

/**
 * The app's front door ("/" inside the app). Signed in, it goes straight to the world; signed out,
 * it's the sign-in screen. An invite link (`/pair#…`) is held in memory first (lib/pairLink.js),
 * and the world's pairing screen picks it up after the sign-in.
 */
export default function AppEntry() {
  const session = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  // Before anything navigates away (and drops the fragment): idempotent, so safe during render.
  if (location.pathname === "/pair") takeLinkFromAddress();
  const signedIn = Boolean(session.data?.me);
  const next = () => (heldInviteLink() ? "/world/pair" : "/world");
  if (session.isPending) return <div className="app-signin app-signin--blank" />;
  if (signedIn) return <Navigate to={next()} replace />;
  return <AppSignIn onUnlocked={() => navigate(next(), { replace: true })} />;
}
