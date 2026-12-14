import { Navigate, useNavigate } from "react-router";
import { dropInviteLink, heldInviteLink } from "../../lib/pairLink.js";
import { Screen } from "./AccountGate.jsx";
import { Go } from "./journey/ui.jsx";

/**
 * /world/pair in a space. An invite link opened by someone already in a space (it's still held): it's
 * dropped, and they're told why. No link held: they've just joined by it (the join drops it,
 * PairHome.jsx), so this is the end of the first run, not a refused invite: straight into the app.
 */
export default function AlreadyPaired() {
  const navigate = useNavigate();
  if (!heldInviteLink()) return <Navigate to="/world" replace />;
  return (
    <Screen
      act="pair"
      title="you’re [already] in a space"
      line="an invite only works for someone between spaces. to join another, leave this one first in settings → space."
      foot={
        <Go
          onClick={() => {
            dropInviteLink();
            navigate("/world", { replace: true });
          }}
        >
          ok
        </Go>
      }
    />
  );
}
