import { useState } from "react";
import { failureText } from "../../useDuo.js";
import "./made.css";

// The made games' shared screens (phase 7b): the maker's frame with its send button, the wrapped
// gift the receiver opens, and the maker's "sent ♡" while it waits.

/** The maker: a title line, the game's own making, and the send button (with the partner's name). */
export function MakerFrame({ duo, title, hint, canSend, sendLabel, onSend, children }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const them = duo.names?.[duo.them] || "them";
  async function send() {
    if (busy || !canSend) return;
    setBusy(true);
    setError(null);
    try {
      await onSend();
    } catch (failure) {
      setError(failureText(failure, "that didn’t send, try again? ♡"));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="made-maker">
      <header className="made-maker__head">
        <h3 className="made-maker__title">{title}</h3>
        {hint && <p className="made-maker__hint">{hint}</p>}
      </header>
      <div className="made-maker__body">{children}</div>
      {error && (
        <p className="made-maker__error" role="alert">
          {error}
        </p>
      )}
      <div className="made-maker__foot">
        {duo.match && duo.done && (
          <button type="button" className="duo-button duo-button--soft" onClick={() => duo.make?.(false)}>
            back
          </button>
        )}
        <button type="button" className="duo-button duo-button--big" disabled={!canSend || busy || duo.pending} onClick={send}>
          {busy ? "sending…" : (sendLabel ?? `send to ${them} ♡`)}
        </button>
      </div>
    </div>
  );
}

/** What the receiver sees first: a wrapped gift from the partner, to open. */
export function Wrapped({ duo, what = "something", onOpen, label = "open it ♡", children }) {
  const [busy, setBusy] = useState(false);
  const from = duo.names?.[duo.them] || "your partner";
  async function open() {
    if (busy) return;
    setBusy(true);
    try {
      await onOpen();
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="made-wrapped">
      <button type="button" className="made-wrapped__box" onClick={open} disabled={busy || duo.pending} aria-label={`${label} ${what} from ${from}`}>
        <GiftBox />
      </button>
      <p className="made-wrapped__line">
        {what} from {from} ♡
      </p>
      {children}
      <button type="button" className="duo-button duo-button--big" onClick={open} disabled={busy || duo.pending}>
        {busy ? "opening…" : label}
      </button>
    </div>
  );
}

/** The maker's view while it waits to be opened (or played). */
export function Sent({ duo, line, children }) {
  const them = duo.names?.[duo.them] || "they";
  return (
    <div className="made-sent">
      {children}
      <p className="made-sent__line">{line ?? `sent ♡ ${them} gets a little ping`}</p>
    </div>
  );
}

/** Our own gift box: a lilac box, a pink ribbon, a tag. */
export function GiftBox() {
  return (
    <svg viewBox="0 0 120 120" className="made-giftbox" aria-hidden="true">
      <path d="M22 52h76v52a6 6 0 0 1-6 6H28a6 6 0 0 1-6-6z" fill="#e7dcf7" stroke="#4a2f57" strokeWidth="3" strokeLinejoin="round" />
      <rect x="16" y="38" width="88" height="18" rx="5" fill="#d6c4f2" stroke="#4a2f57" strokeWidth="3" />
      <path d="M54 38h12v72H54z" fill="#ff9fc6" stroke="#4a2f57" strokeWidth="3" strokeLinejoin="round" />
      <path d="M60 37C49 20 30 20 33 31c2 8 17 7 27 6zM60 37c11-17 30-17 27-6-2 8-17 7-27 6z" fill="#ffb8d5" stroke="#4a2f57" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="60" cy="37" r="5" fill="#ff9fc6" stroke="#4a2f57" strokeWidth="3" />
      <path d="M86 66l12 6-5 12-12-6z" fill="#fffaf3" stroke="#4a2f57" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M90 74l3 1.5" stroke="#4a2f57" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
