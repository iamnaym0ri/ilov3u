import { useEffect, useRef, useState } from "react";

/**
 * A cover over the whole chat, in the top layer (a modal <dialog> opened last), so it sits above
 * anything that was open (a menu, the design sheet) and nothing behind it can be reached.
 */
function Cover({ labelledBy, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} className="chat-lock" aria-labelledby={labelledBy} onCancel={(event) => event.preventDefault()}>
      <div className="chat-lock__backdrop" aria-hidden="true" />
      {children}
    </dialog>
  );
}
import { checkFaceId, faceIdAvailable } from "./faceId.js";

function LockHeart() {
  return (
    <svg className="chat-lock__icon" width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
      <rect x="12" y="27" width="40" height="30" rx="10" fill="var(--chat-accent)" />
      <path d="M21 27v-6a11 11 0 0 1 22 0v6" fill="none" stroke="var(--chat-accent)" strokeWidth="5" strokeLinecap="round" />
      <path d="M32 50s-8-5-8-10a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 5-8 10-8 10Z" fill="var(--chat-accent-ink)" />
    </svg>
  );
}

/**
 * The chat with its lock on: a soft cover in their theme that hides every message until Face ID
 * (or the phone's own passcode, iOS's fallback) opens it. Face ID is asked for straight away, once.
 * A phone with neither (the website, the Simulator) just has "open": the cover is for privacy, the
 * words are sealed by the core either way.
 */
export function LockScreen({ onOpen }) {
  const [faceId, setFaceId] = useState(null); // null = checking, true/false
  const [note, setNote] = useState("");
  const asked = useRef(false);
  async function tryFaceId() {
    setNote("");
    try {
      await checkFaceId();
      onOpen();
    } catch {
      setNote("that didn’t open it. try again ♡");
    }
  }
  useEffect(() => {
    let alive = true;
    faceIdAvailable().then((available) => {
      if (!alive) return;
      setFaceId(available);
      if (available && !asked.current) {
        asked.current = true;
        tryFaceId();
      }
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Cover labelledBy="chat-lock-title">
      <div className="chat-lock__card">
        <LockHeart />
        <h1 id="chat-lock-title">our chat is tucked away</h1>
        <p>{faceId === false ? "tap to open it ♡" : "just you, and your face ♡"}</p>
        <button type="button" className="look-pill look-pill--strong chat-lock__main" onClick={faceId === false ? onOpen : tryFaceId}>
          {faceId === false ? "open our chat" : "open with Face ID"}
        </button>
        {note && (
          <p className="chat-lock__note" role="status">
            {note}
          </p>
        )}
      </div>
    </Cover>
  );
}
