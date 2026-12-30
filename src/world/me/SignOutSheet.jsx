import { useNavigate } from "react-router";
import { useLock } from "../../lib/session.js";
import { isNativeApp } from "../../lib/native.js";
import { EditSheet } from "../../shared/edit/EditPencil.jsx";

/**
 * "sign out?" (Us → Settings, and #344 B1: the settings without a space and the steps before
 * pairing). In the app only the session ends and this phone keeps its copy (lib/account.js signOutHere),
 * and the sheet says so; in a browser the copy goes.
 */
export default function SignOutSheet({ open, onClose }) {
  const lock = useLock();
  const navigate = useNavigate();
  return (
    <EditSheet open={open} title="sign out?" variant="set-ask" onClose={onClose} saveLabel="sign out" onSave={() => lock.mutateAsync().then(() => navigate("/"))}>
      <p className="me-sheet-text">
        {isNativeApp() ? "what you two shared stays on this phone, locked away in ilov3u, and opens again when you sign in." : "you’ll be signed out on this device until you sign in again."}
      </p>
    </EditSheet>
  );
}
