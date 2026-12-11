import { isAppShell } from "../lib/native.js";
import { Modal } from "./WorldPrimitives.jsx";
import AppSignIn from "./opening/AppSignIn.jsx";

/** The sign-in: a dialog on the website; in the app, the app's own sign-in screen. */
export default function UnlockSheet({ open, onClose, onUnlocked, title = "Sign in to your little world" }) {
  if (!open) return null;
  if (isAppShell()) return <AppSignIn onUnlocked={onUnlocked} />;
  return (
    <Modal title={title} onClose={onClose} className="unlock-dialog">
      <AppSignIn onUnlocked={onUnlocked} title={title} />
    </Modal>
  );
}
