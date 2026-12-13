import { useNavigate } from "react-router";
import { useLock } from "../../lib/session.js";
import { isNativeApp } from "../../lib/native.js";
import { EditSheet } from "../../shared/edit/EditPencil.jsx";

/**
 * "sign out?" (Us → Settings, and #344 B1: the settings without a space and the steps before
 * pairing): the core leaves the group, this device's session ends, and this phone's copy goes.
 */
export default function SignOutSheet({ open, onClose }) {
  const lock = useLock();
  const navigate = useNavigate();
  return (
    <EditSheet open={open} title="sign out?" onClose={onClose} saveLabel="Sign out" onSave={() => lock.mutateAsync().then(() => navigate("/"))}>
      <p className="me-sheet-text">
        {isNativeApp() ? "you’ll be signed out on this phone until you sign in again." : "you’ll be signed out on this device until you sign in again."}
      </p>
    </EditSheet>
  );
}
