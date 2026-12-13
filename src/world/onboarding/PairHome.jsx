import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { api } from "../../lib/api.js";
import { coreAvailable, defaultCore } from "../../lib/core.js";
import { dropInviteLink, heldInviteLink, holdInviteLink, inviteLinkOf, onInviteLink, takeLinkFromAddress, timeLeft } from "../../lib/pairLink.js";
import { qrImage, scanQr, share, toolsAvailable } from "../../lib/tools.js";
import { haptic } from "../../lib/native.js";
import { Screen } from "./AccountGate.jsx";

// The invite this phone made, kept in memory only: its link holds the secret, so it's never stored
// and can't be shown again after the app closes (a new invite is one tap).
let madeHere = null;

const messageOf = (error) => (error?.status ? error.message : error?.code === "crypto" ? "This invite link doesn’t look right. Ask for a new one." : "Couldn’t connect. Check your internet connection and try again.");

/**
 * Pairing (ACCOUNTS.md section 3), for someone signed in and between spaces: make an invite (the
 * link, its QR code, the share sheet, a 24-hour countdown, cancel), or open one (a link from
 * Messages or the camera, a pasted link, or a scanned code), see who sent it, then Join.
 */
/**
 * #344 B1 (finding 1): the quiet way to settings without a space (GateSettings.jsx): you, devices,
 * your data, delete account, people you've blocked, privacy, terms & help, and sign out.
 */
function SettingsLink() {
  const navigate = useNavigate();
  return (
    <nav className="onboard__links" aria-label="your account">
      <button type="button" className="onboard__quiet" onClick={() => navigate("/world/me/settings")}>
        settings
      </button>
    </nav>
  );
}

export default function PairHome({ card, onPaired }) {
  const [held, setHeld] = useState(() => heldInviteLink());
  const [mode, setMode] = useState(() => (madeHere ? "invite" : null));
  useEffect(() => {
    const stop = onInviteLink(setHeld);
    // A universal link opened inside the app's web view, or the address bar: the fragment is held
    // and taken off the address.
    if (window.location.pathname.endsWith("/pair") && takeLinkFromAddress()) setHeld(heldInviteLink());
    return stop;
  }, []);

  if (!coreAvailable())
    return (
      <Screen title="Pair with your partner" line="Pairing happens in the ilov3u app on your iPhone. Your keys are made there and never leave your phones.">
        <SettingsLink />
      </Screen>
    );
  if (held || mode === "join") return <Join link={held} onBack={() => (dropInviteLink(), setMode(null))} onPaired={onPaired} />;
  if (mode === "invite") return <Invite card={card} onBack={() => setMode(null)} onPaired={onPaired} />;
  return (
    <Screen title="Pair with your partner" line="One of you makes an invite and sends it. The other opens it and joins. It takes a minute.">
      <div className="app-signin__form">
        <button type="button" className="app-signin__go" onClick={() => setMode("invite")}>
          Make an invite
        </button>
        <button type="button" className="app-signin__passkey" onClick={() => setMode("join")}>
          I have an invite
        </button>
      </div>
      <SettingsLink />
    </Screen>
  );
}

function Invite({ card, onBack, onPaired }) {
  const [made, setMade] = useState(madeHere);
  const [earlier, setEarlier] = useState([]);
  const [qr, setQr] = useState(null);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const [now, setNow] = useState(() => Date.now());

  // Open invites from before (their links aren't kept; they can be cancelled).
  const loadEarlier = () =>
    api("/invites")
      .then(({ invites }) => setEarlier(invites.filter((invite) => invite.id !== madeHere?.inviteId)))
      .catch(() => {});
  useEffect(() => {
    loadEarlier();
  }, []);

  useEffect(() => {
    if (!made) return undefined;
    let live = true;
    qrImage({ text: made.link, size: 480 }).then((image) => live && setQr(image)).catch(() => {});
    return () => {
      live = false;
    };
  }, [made]);

  // The countdown, and the check for the partner having joined (the space exists then).
  useEffect(() => {
    if (!made) return undefined;
    const clock = setInterval(() => setNow(Date.now()), 15_000);
    const check = setInterval(async () => {
      const { space } = await api("/space").catch(() => ({ space: null }));
      if (space?.id) {
        madeHere = null;
        haptic("success");
        onPaired();
      }
    }, 3000);
    return () => {
      clearInterval(clock);
      clearInterval(check);
    };
  }, [made, onPaired]);

  async function make() {
    setBusy("make");
    setError(null);
    try {
      madeHere = await defaultCore().createInvite(card ?? { name: "" });
      setMade(madeHere);
      setNow(Date.now());
    } catch (problem) {
      setError(messageOf(problem));
    } finally {
      setBusy(null);
    }
  }

  async function cancel(id) {
    setBusy(`cancel-${id}`);
    setError(null);
    try {
      await api(`/invites/${id}`, { method: "DELETE" });
      if (madeHere?.inviteId === id) {
        madeHere = null;
        setMade(null);
        setQr(null);
      }
      await loadEarlier();
    } catch (problem) {
      setError(messageOf(problem));
    } finally {
      setBusy(null);
    }
  }

  const left = made?.expiresAt ? timeLeft(made.expiresAt, now) : null;
  const expired = left === "expired";
  return (
    <Screen
      title={made ? "Send this to your partner" : "Make an invite"}
      line={made ? "It works once, for 24 hours. When they join, this screen moves on by itself." : "Your partner opens the invite on their phone and joins your space."}
    >
      {made ? (
        <div className="app-signin__form">
          {qr && <img className="onboard__qr" src={qr} alt="The invite as a QR code" width="240" height="240" />}
          <p className="onboard__link" data-testid="invite-link">
            {made.link}
          </p>
          <p className="onboard__count" role="timer" aria-live="off">
            {expired ? "This invite has expired." : `Expires in ${left}`}
          </p>
          {!expired && toolsAvailable() && (
            <button type="button" className="app-signin__go" onClick={() => share({ text: "Join me on ilov3u:", url: made.link }).catch(() => {})}>
              Share the invite
            </button>
          )}
          {expired ? (
            <button type="button" className="app-signin__go" onClick={make} disabled={Boolean(busy)}>
              Make a new invite
            </button>
          ) : (
            <button type="button" className="app-signin__passkey" onClick={() => cancel(made.inviteId)} disabled={Boolean(busy)}>
              {busy === `cancel-${made.inviteId}` ? "Cancelling…" : "Cancel this invite"}
            </button>
          )}
        </div>
      ) : (
        <div className="app-signin__form">
          <button type="button" className="app-signin__go" onClick={make} disabled={Boolean(busy)}>
            {busy === "make" ? "Making it…" : "Make the invite"}
          </button>
        </div>
      )}
      {earlier.length > 0 && (
        <div className="onboard__earlier" role="group" aria-label="Invites from before">
          <p className="app-signin__fine">{earlier.length === 1 ? "An invite from before is still open." : `${earlier.length} invites from before are still open.`} Their links aren’t kept on this phone.</p>
          {earlier.map((invite) => (
            <button key={invite.id} type="button" className="app-signin__choice" onClick={() => cancel(invite.id)} disabled={Boolean(busy)}>
              Cancel it
              <small>expires in {timeLeft(invite.expiresAt, now)}</small>
            </button>
          ))}
        </div>
      )}
      <p className="app-signin__error" role="alert">
        {error}
      </p>
      <button type="button" className="app-signin__link" onClick={onBack}>
        Back
      </button>
    </Screen>
  );
}

function Join({ link, onBack, onPaired }) {
  const [pasted, setPasted] = useState("");
  const [found, setFound] = useState(null);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);

  // A link (opened, pasted or scanned): who sent it.
  useEffect(() => {
    if (!link) return undefined;
    let live = true;
    setBusy("open");
    setError(null);
    defaultCore()
      .openInvite(link)
      .then((invite) => live && setFound(invite))
      .catch((problem) => live && setError(messageOf(problem)))
      .finally(() => live && setBusy(null));
    return () => {
      live = false;
    };
  }, [link]);

  async function scan() {
    setError(null);
    try {
      const seen = await scanQr("Scan your partner’s invite");
      if (!seen) return;
      const clean = inviteLinkOf(seen.text);
      if (clean) holdInviteLink(clean);
      else setError("That code isn’t an ilov3u invite.");
    } catch (problem) {
      setError(problem?.message || "The camera didn’t open.");
    }
  }

  async function join() {
    setBusy("join");
    setError(null);
    try {
      await defaultCore().acceptInvite(link, found);
      dropInviteLink();
      haptic("success");
      await onPaired();
    } catch (problem) {
      setError(messageOf(problem));
      setBusy(null);
    }
  }

  if (link && found) {
    const name = found.card?.name || "Someone";
    return (
      <Screen title={`${name} invited you`} line="Join to make your space together. Only the two of you can ever read what’s in it.">
        <div className="onboard__card-preview">
          {typeof found.card?.picture === "string" && found.card.picture.startsWith("data:image/") ? (
            <img src={found.card.picture} alt="" />
          ) : (
            <span aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>
          )}
          <strong>{name}</strong>
        </div>
        <div className="app-signin__form">
          <button type="button" className="app-signin__go" onClick={join} disabled={Boolean(busy)}>
            {busy === "join" ? "Joining…" : `Join ${name}`}
          </button>
          <button type="button" className="app-signin__link" onClick={onBack} disabled={Boolean(busy)}>
            Not now
          </button>
        </div>
        <p className="app-signin__error" role="alert">
          {error}
        </p>
      </Screen>
    );
  }

  return (
    <Screen title="Open an invite" line="Tap the link your partner sent, scan their code, or paste the link here.">
      <form
        className="app-signin__form"
        onSubmit={(event) => {
          event.preventDefault();
          const clean = inviteLinkOf(pasted);
          if (clean) holdInviteLink(clean);
          else setError("That isn’t an ilov3u invite link.");
        }}
      >
        {toolsAvailable() && (
          <button type="button" className="app-signin__go" onClick={scan} disabled={Boolean(busy)}>
            Scan the code
          </button>
        )}
        <label className="onboard__label" htmlFor="onboard-invite">
          The invite link
        </label>
        <input
          id="onboard-invite"
          className="app-signin__field"
          inputMode="url"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          value={pasted}
          onChange={(event) => setPasted(event.target.value)}
          placeholder="https://ilov3u.love/pair#…"
        />
        <button type="submit" className="app-signin__passkey" disabled={Boolean(busy) || !pasted.trim()}>
          {busy === "open" ? "Opening…" : "Open the invite"}
        </button>
      </form>
      <p className="app-signin__error" role="alert">
        {error}
      </p>
      <button type="button" className="app-signin__link" onClick={onBack}>
        Back
      </button>
    </Screen>
  );
}
