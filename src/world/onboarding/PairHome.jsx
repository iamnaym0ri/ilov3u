import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { api } from "../../lib/api.js";
import { coreAvailable, defaultCore } from "../../lib/core.js";
import { dropInviteLink, heldInviteLink, holdInviteLink, inviteLinkOf, onInviteLink, takeLinkFromAddress, timeLeft } from "../../lib/pairLink.js";
import { qrImage, scanQr, share, toolsAvailable } from "../../lib/tools.js";
import { haptic, registerForPush } from "../../lib/native.js";
import { pushNotAskedYet } from "../../lib/pushQuestion.js";
import { Screen } from "./AccountGate.jsx";
import { goingBack, tellStage } from "./journey/journey.js";
import { Go, InviteCornerContext, putKeyboardAway, Soft, Wrong } from "./journey/ui.jsx";
import { setJoining } from "../../lib/joining.js";

// The invite this phone made, kept in memory only: its link holds the secret, so it's never stored
// and can't be shown again after the app closes (a new invite is one tap). `sent`: it has been shared.
let madeHere = null;

/** The server's refusals (server/routes/invites.js MESSAGES), in this screen's voice. */
const REFUSED = {
  invite_gone: "this invite doesn’t work any more. ask for a new one.",
  in_space: "you’re already in a space. leave it first.",
  too_many_open: "you have three invites open. cancel one first.",
  too_many_today: "that’s enough invites for today. try again tomorrow.",
  rate_limited: "that’s a lot of tries. wait a little and try again.",
  own_invite: "that’s your own invite. send it to your partner.",
};
// "crypto": it didn't open; "format": it isn't the right shape (cut short when it was copied).
const notALink = (error) => error?.code === "crypto" || error?.code === "format";
const messageOf = (error) => (error?.status ? (REFUSED[error.code] ?? error.message) : notALink(error) ? "this invite link doesn’t look right. ask for a new one." : "couldn’t connect. check your internet connection and try again.");
const DAY = 24 * 3600_000;

/**
 * #344 B1 (finding 1): the quiet way to settings without a space (GateSettings.jsx): you, devices,
 * your data, delete account, people you've blocked, privacy, terms & help, and sign out.
 */
function SettingsLink({ children }) {
  const navigate = useNavigate();
  return (
    <nav className="onboard__links" aria-label="your account">
      {children}
      <button type="button" className="onboard__quiet" onClick={() => navigate("/world/me/settings")}>
        settings
      </button>
    </nav>
  );
}

/**
 * Pairing (ACCOUNTS.md section 3), for someone signed in and between spaces: make an invite (sent
 * from the share sheet, or its QR code), or open one (a link from Messages or the camera, a pasted
 * link, or a scanned code), see who sent it, then join.
 *
 * Once an invite is out, this is the waiting screen, whichever way the person comes back to it: the
 * bench, their person's place kept, and the letter on its way. It moves on by itself when they join.
 */
export default function PairHome({ card, onPaired, joining = false }) {
  const [held, setHeld] = useState(() => heldInviteLink());
  // "home" | "send" | "code" | "ask" | "wait" | "join"; null until we know whether an invite is out.
  // request 445 A2: "i have an invite" was tapped on the way here: the invite is the first thing.
  const [mode, setMode] = useState(() => (joining ? "join" : madeHere ? (madeHere.sent ? "wait" : "send") : coreAvailable() ? null : "home"));
  // Tapped on this screen (its corner): the same.
  useEffect(() => {
    if (joining) setMode("join");
  }, [joining]);
  const [made, setMade] = useState(madeHere);
  const [earlier, setEarlier] = useState([]);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  // Whether this server sends a notification when they join (GET /invites, `joinPush`). One that
  // doesn't, or hasn't said: the ask, and its promise, are left out.
  const tells = useRef(false);
  const now = useNow(Boolean(made || earlier.length));
  useEffect(() => {
    const stop = onInviteLink(setHeld);
    // A universal link opened inside the app's web view, or the address bar: the fragment is held
    // and taken off the address.
    if (window.location.pathname.endsWith("/pair") && takeLinkFromAddress()) setHeld(heldInviteLink());
    return stop;
  }, []);

  // Open invites from before (their links aren't kept; they can be cancelled).
  const loadEarlier = useCallback(
    () =>
      api("/invites").then(({ invites, joinPush }) => {
        tells.current = Boolean(joinPush);
        const others = invites.filter((invite) => invite.id !== madeHere?.inviteId);
        setEarlier(others);
        return others;
      }),
    [],
  );
  useEffect(() => {
    if (!coreAvailable()) return undefined;
    let live = true;
    const settle = (to) => live && setMode((mode) => mode ?? to);
    loadEarlier().then(
      (others) => settle(others.length ? "wait" : "home"),
      () => settle("home"),
    );
    // Offline, or slow: pairing's first screen, rather than a wait.
    const giveUp = setTimeout(() => settle("home"), 4000);
    return () => {
      live = false;
      clearTimeout(giveUp);
    };
  }, [loadEarlier]);

  // The check for the partner having joined (the space exists then), while an invite is out.
  const out = Boolean(made || earlier.length);
  useEffect(() => {
    if (!out) return undefined;
    let done = false;
    const check = setInterval(async () => {
      const { space } = await api("/space").catch(() => ({ space: null }));
      if (done || !space?.id) return;
      done = true;
      madeHere = null;
      haptic("success");
      onPaired();
    }, 3000);
    return () => {
      done = true;
      clearInterval(check);
    };
  }, [out, onPaired]);

  const show = (to, { back = false } = {}) => {
    setError(null);
    if (back) goingBack();
    setMode(to);
  };

  async function make() {
    setBusy("make");
    setError(null);
    try {
      madeHere = await defaultCore().createInvite(card ?? { name: "" });
      haptic("success");
      setMade(madeHere);
      setMode("send");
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
      }
      const others = await loadEarlier().catch(() => earlier.filter((invite) => invite.id !== id));
      setEarlier(others);
      if (!madeHere && !others.length) show("home", { back: true });
    } catch (problem) {
      setError(messageOf(problem));
    } finally {
      setBusy(null);
    }
  }

  /** The share sheet. Sent from there, we ask about notifications once, then wait. */
  async function send() {
    const sent = await share({ text: "Join me on ilov3u:", url: made.link }).catch(() => false);
    if (sent) onward();
  }
  async function onward() {
    if (madeHere) madeHere.sent = true;
    show(tells.current && (await pushNotAskedYet().catch(() => false)) ? "ask" : "wait");
  }

  if (!coreAvailable())
    return (
      <Screen act="bench" at={5} title="pairing happens [on your iPhone]" line="open the ilov3u app there. your keys are made on it and never leave your phones." foot={<SettingsLink />} />
    );
  if (held || mode === "join")
    return (
      <InviteCornerContext.Provider value={null}>
        <Join link={held} onBack={() => (dropInviteLink(), setJoining(false), show(out ? "wait" : "home", { back: true }))} onJoined={() => setMode("join")} onPaired={onPaired} />
      </InviteCornerContext.Provider>
    );
  if (!mode) return <Screen act="bench" at={5} title="one moment" how="rise" wait />;

  const left = made?.expiresAt ? timeLeft(made.expiresAt, now) : null;
  const expired = left === "expired";
  if (mode === "send" && made && !expired)
    return (
      <Screen
        key="send"
        act="letter"
        detail={{ made: true }}
        at={5}
        title="your [invite] is ready"
        how="sticker"
        line="send it to your person. it works once, for 24 hours, and whoever opens it sees your name and picture."
        onSkip={onward}
        skip="done"
        foot={
          <>
            {toolsAvailable() && <Go onClick={send}>send it</Go>}
            <Soft onClick={() => show("code")}>show the code</Soft>
            <button type="button" className="app-signin__link" onClick={() => cancel(made.inviteId)} disabled={Boolean(busy)}>
              {busy === `cancel-${made.inviteId}` ? "cancelling…" : "cancel this invite"}
            </button>
          </>
        }
      >
        <p className="onboard__link" data-testid="invite-link">
          {made.link}
        </p>
        <Wrong>{error}</Wrong>
      </Screen>
    );
  if (mode === "code" && made && !expired) return <Code made={made} left={left} onBack={() => show(madeHere?.sent ? "wait" : "send", { back: true })} onDone={madeHere?.sent ? undefined : onward} />;
  if (mode === "ask") return <AskPush onDone={() => show("wait")} />;
  if (mode !== "home" && out)
    return (
      <Waiting
        made={made}
        left={left}
        expired={expired}
        earlier={earlier}
        now={now}
        busy={busy}
        error={error}
        onShare={() => share({ text: "Join me on ilov3u:", url: made.link }).catch(() => {})}
        onCode={() => show("code")}
        onMake={make}
        onCancel={cancel}
        onJoin={() => show("join")}
      />
    );
  return (
    <Screen
      key="home"
      act="bench"
      at={5}
      corner={false}
      title="now for [your person]"
      line="one of you makes an invite and sends it, the other opens it and joins. it takes a minute."
      busy={Boolean(busy)}
      foot={
        <>
          <Go onClick={make} busy={busy === "make"} said="making it…" disabled={Boolean(busy)}>
            make an invite
          </Go>
          <Soft onClick={() => show("join")} disabled={Boolean(busy)}>
            i have an invite
          </Soft>
          <SettingsLink />
        </>
      }
    >
      <Wrong>{error}</Wrong>
    </Screen>
  );
}

/** The time, every 15 seconds while an invite is out, and at once when the app comes back. */
function useNow(running) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return undefined;
    const tick = () => setNow(Date.now());
    const back = () => document.visibilityState === "visible" && tick();
    tick();
    const clock = setInterval(tick, 15_000);
    document.addEventListener("visibilitychange", back);
    return () => {
      clearInterval(clock);
      document.removeEventListener("visibilitychange", back);
    };
  }, [running]);
  return now;
}

/**
 * Asked once, right after the first invite is sent: that's when a notification is worth something.
 * One button, and iOS's own question does the asking. (Guideline 4.5.4 and 5.1.1: no second button.)
 */
function AskPush({ onDone }) {
  const [busy, setBusy] = useState(false);
  return (
    <Screen
      key="ask"
      act="sent"
      at={5}
      title="off it [goes]!"
      line="they might take a while. with notifications on, you’ll know the moment they join."
      busy={busy}
      foot={
        <>
          <Go
          busy={busy}
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await registerForPush({ ask: true }).catch(() => {});
            onDone();
          }}
        >
          continue
        </Go>
        {/* The links' place on the other steps: the button stays where the thumb left it. */}
        <div className="onboard__under" />
        </>
      }
    />
  );
}

/** The invite as a code, for a person in the same room. */
function Code({ made, left, onBack, onDone }) {
  const [qr, setQr] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    qrImage({ text: made.link, size: 480 })
      .then((image) => live && (image ? setQr(image) : setFailed(true)))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [made]);
  return (
    <Screen
      key="code"
      act="peek"
      at={5}
      className="jy--code"
      title="right [next to you]?"
      how="sticker"
      line="point their iPhone’s camera at this, or scan it from “i have an invite” in ilov3u."
      onBack={onBack}
      onSkip={onDone}
      skip="done"
    >
      <div className="jy-code">
        {qr ? <img className="onboard__qr" src={qr} alt="The invite as a QR code" width="240" height="240" /> : <span className="onboard__qr" aria-hidden="true" />}
        <p className="onboard__count">
          <span role="timer" aria-live="off">
            expires in {left}
          </span>
        </p>
      </div>
      <Wrong>{failed && "the code didn’t show. go back and send the link instead."}</Wrong>
    </Screen>
  );
}

/** How far the letter is (0 to 1 over its 24 hours), and how big the plant has grown meanwhile. */
const journeyOf = (expiresAt, now) => {
  const way = expiresAt ? Math.min(1, Math.max(0, 1 - (new Date(expiresAt).getTime() - now) / DAY)) : 0;
  return { way: Math.round((0.04 + way * 0.94) * 1000) / 1000, grown: 4 };
};

/**
 * The invite is out. It may be minutes or a day: something to come back to, not a spinner. The sky is
 * the hour it is here, the letter's place on its route is the time it has left, and the bud by the
 * bench opens when they arrive.
 */
function Waiting({ made, left, expired, earlier, now, busy, error, onShare, onCode, onMake, onCancel, onJoin }) {
  const first = earlier[0];
  const expiresAt = made?.expiresAt ?? first?.expiresAt;
  const over = expired && !first;
  const { way, grown } = journeyOf(expiresAt, now);
  const told = useRef(way);
  useEffect(() => {
    if (Math.abs(told.current - way) < 0.002) return;
    told.current = way;
    tellStage("time", { way, grown });
  }, [way, grown]);
  // Back in the app after a while: it's glad to see you.
  useEffect(() => {
    let away = 0;
    const turn = () => {
      if (document.visibilityState === "hidden") away = Date.now();
      else if (away && Date.now() - away > 5000) tellStage("back");
    };
    document.addEventListener("visibilitychange", turn);
    return () => document.removeEventListener("visibilitychange", turn);
  }, []);

  return (
    <Screen
      key={over ? "over" : "waiting"}
      act="waiting"
      detail={{ hour: new Date().getHours(), way, grown, over }}
      at={5}
      title={over ? "that one [ran out]" : "saving [their spot]"}
      how={over ? "rise" : "ink"}
      line={over ? "invites last 24 hours. make a new one and send it again: their spot is still here." : "the moment they join, your space opens by itself."}
      busy={Boolean(busy)}
      foot={
        <>
          {over && (
            <Go onClick={onMake} busy={busy === "make"} said="making it…" disabled={Boolean(busy)}>
              make a new invite
            </Go>
          )}
          <SettingsLink>
            <button type="button" className="onboard__quiet" onClick={onJoin} disabled={Boolean(busy)}>
              i have an invite
            </button>
            <span className="onboard__dot" aria-hidden="true">
              ·
            </span>
          </SettingsLink>
        </>
      }
    >
      {made && !expired && (
        <div className="jy-card">
          <div className="jy-invite">
            <Envelope />
            <p className="jy-invite__words">
              your invite is out
              <small role="timer" aria-live="off">
                expires in {left}
              </small>
            </p>
            <button type="button" className="jy-text" onClick={() => onCancel(made.inviteId)} disabled={Boolean(busy)} aria-label="cancel this invite">
              {busy === `cancel-${made.inviteId}` ? "…" : "cancel"}
            </button>
          </div>
          <div className="jy-pair">
            {toolsAvailable() && (
              <button type="button" className="jy-pill" onClick={onShare} disabled={Boolean(busy)}>
                send it again
              </button>
            )}
            <button type="button" className="jy-pill jy-pill--soft" onClick={onCode} disabled={Boolean(busy)}>
              show the code
            </button>
          </div>
        </div>
      )}
      {earlier.length > 0 && (
        <div className="jy-card" role="group" aria-label="invites from before">
          {earlier.map((invite) => (
            <div className="jy-invite" key={invite.id}>
              <Envelope />
              <p className="jy-invite__words">
                {made ? "an invite from before" : "your invite is out"}
                <small>expires in {timeLeft(invite.expiresAt, now)}</small>
              </p>
              <button type="button" className="jy-text" onClick={() => onCancel(invite.id)} disabled={Boolean(busy)} aria-label={made ? "cancel the invite from before" : "cancel this invite"}>
                {busy === `cancel-${invite.id}` ? "…" : "cancel"}
              </button>
            </div>
          ))}
          <p className="app-signin__fine">{earlier.length === 1 ? "its link isn’t kept on this phone." : "their links aren’t kept on this phone."} {made ? "cancel it if you don’t need it." : "if they haven’t got it, make a new one."}</p>
          {!made && (
            <div className="jy-pair">
              <button type="button" className="jy-pill jy-pill--soft" onClick={onMake} disabled={Boolean(busy)}>
                {busy === "make" ? "making it…" : "make a new one"}
              </button>
            </div>
          )}
        </div>
      )}
      <Wrong>{error}</Wrong>
    </Screen>
  );
}

/** The sealed letter, small (the same one as on the stage, things.js). */
const Envelope = () => (
  <svg viewBox="0 0 44 44" aria-hidden="true" focusable="false">
    <rect x="3" y="9" width="38" height="27" rx="6" fill="var(--mat-paper, #fffcf8)" stroke="var(--mat-paper-line, #805d6d)" strokeWidth="1.6" />
    <path d="M4.500 12.500 20 24.500c1.300 1 2.700 1 4 0l15.500-12" fill="none" stroke="var(--mat-paper-line, #805d6d)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="22" cy="26" r="7.500" fill="var(--mat-ruby, #be2e4d)" />
    <path d="M22 29.600c-2.500-1.800-3.800-3.200-3.800-4.700a1.950 1.950 0 0 1 3.800-.7 1.950 1.950 0 0 1 3.800.7c0 1.500-1.300 2.900-3.800 4.700Z" fill="#fff6f6" />
  </svg>
);

/** Opening an invite: pasted, scanned, or a link tapped outside the app; who it's from; then joining. */
function Join({ link, onBack, onJoined, onPaired }) {
  const [pasted, setPasted] = useState("");
  const [found, setFound] = useState(null);
  // Joined: the link is done with, and this stays up until the space is there.
  const [joined, setJoined] = useState(false);
  // Opened by its link: it's being looked up from the first moment. From this screen, its button says so.
  const [asked, setAsked] = useState(!link);
  const [busy, setBusy] = useState(link ? "open" : null);
  const [error, setError] = useState(null);
  // The same link may work in a moment (no connection): that one is worth a "try again".
  const [retry, setRetry] = useState(false);
  const [again, setAgain] = useState(0);

  // A link (opened, pasted or scanned): who sent it.
  useEffect(() => {
    if (!link) return undefined;
    let live = true;
    setBusy("open");
    setError(null);
    defaultCore()
      .openInvite(link)
      .then((invite) => live && setFound(invite))
      .catch((problem) => {
        if (!live) return;
        setAsked(true);
        setRetry(!problem?.status && !notALink(problem));
        setError(messageOf(problem));
      })
      .finally(() => live && setBusy(null));
    return () => {
      live = false;
    };
  }, [link, again]);
  /** The same link again (no connection the first time, say) is looked up again too. */
  const look = (clean) => {
    haptic("light");
    setFound(null);
    setAgain((n) => n + 1);
    holdInviteLink(clean);
  };

  async function scan() {
    setError(null);
    try {
      const seen = await scanQr("Scan your partner’s invite");
      if (!seen) return;
      const clean = inviteLinkOf(seen.text);
      if (clean) look(clean);
      else setError("that code isn’t an ilov3u invite.");
    } catch (problem) {
      setError(problem?.message || "the camera didn’t open.");
    }
  }

  async function join() {
    setBusy("join");
    setError(null);
    try {
      if (!joined) {
        await defaultCore().acceptInvite(link, found);
        setJoined(true);
        onJoined();
        dropInviteLink();
        haptic("success");
      }
      await onPaired();
    } catch (problem) {
      setError(messageOf(problem));
      setBusy(null);
    }
  }

  if ((link || joined) && found) {
    const name = found.card?.name || "Someone";
    const picture = typeof found.card?.picture === "string" && found.card.picture.startsWith("data:image/") ? found.card.picture : null;
    return (
      <Screen
        key="found"
        act="found"
        detail={{ words: { theirs: name, initial: name.slice(0, 1).toUpperCase(), theirPicture: picture } }}
        at={5}
        title={`[${name}] invited you`}
        how="sticker"
        line="join to make your space together. only the two of you can ever read what’s in it."
        busy={Boolean(busy)}
        foot={
          <>
            <Go onClick={join} busy={busy === "join"} said="joining…" disabled={Boolean(busy)}>{`join ${name}`}</Go>
            {(!joined || busy) && (
              <button type="button" className="app-signin__link" onClick={onBack} disabled={Boolean(busy)}>
                not now
              </button>
            )}
          </>
        }
      >
        <Wrong>{error}</Wrong>
      </Screen>
    );
  }
  if (link && !asked) return <Screen key="opening" act="open" at={5} title="opening [your invite]" how="rise" wait />;

  const same = link && retry && !pasted.trim();
  return (
    <Screen
      key="open"
      act="open"
      at={5}
      title="you’ve got [an invite]?"
      line="tap the link your partner sent, scan their code, or paste the link here."
      busy={Boolean(busy)}
      onBack={onBack}
      foot={
        <>
          <Go {...(same ? { onClick: () => look(link) } : { type: "submit", form: "onboard-open" })} busy={busy === "open"} said="opening…" disabled={Boolean(busy) || !(same || pasted.trim())}>
            {same ? "try again" : "open the invite"}
          </Go>
          {toolsAvailable() && (
            <Soft onClick={scan} disabled={Boolean(busy)}>
              scan the code
            </Soft>
          )}
        </>
      }
    >
      <form
        id="onboard-open"
        className="jy-field"
        onSubmit={(event) => {
          event.preventDefault();
          if (busy) return;
          const clean = inviteLinkOf(pasted);
          if (!clean) {
            setError("that isn’t an ilov3u invite link.");
            return;
          }
          putKeyboardAway();
          look(clean);
        }}
      >
        <label className="jy-field__label" htmlFor="onboard-invite">
          the invite link
        </label>
        <input
          id="onboard-invite"
          className="app-signin__field"
          inputMode="url"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          value={pasted}
          onFocus={() => tellStage("focus")}
          onChange={(event) => {
            setPasted(event.target.value);
            tellStage("type", event.target.value);
          }}
          placeholder="https://ilov3u.love/pair#…"
        />
      </form>
      <Wrong>{error}</Wrong>
    </Screen>
  );
}
